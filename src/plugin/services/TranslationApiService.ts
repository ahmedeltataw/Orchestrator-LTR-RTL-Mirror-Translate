import { ProxyClient, RateLimitError } from './ProxyClient';
import type { TranslationResult, Provider } from './ProxyClient';
import { RateLimiter } from '../utils/RateLimiter';
import { TranslationCache, type LangPair } from './translation-cache';
import { translateDirectNvidia } from './nvidia-direct';
import { DEFAULT_PROXY_URL } from '../../shared/apiConfig';

const BATCH_SIZE = 15;
const CONCURRENCY = 2;
const NVIDIA_API_KEY_PREFIX = 'nvapi-';

export class AllProvidersExhaustedError extends Error {
  constructor(public readonly waitMs: number) {
    const mins = Math.ceil(waitMs / 60_000);
    super(`All providers rate limited. Retry in ~${mins} minute(s).`);
    this.name = 'AllProvidersExhaustedError';
  }
}

export class TranslationApiService {
  private proxyClient: ProxyClient;
  private cache: TranslationCache;
  private rateLimiter: RateLimiter;
  private readonly RATE_LIMIT_REQUESTS = 28;
  private readonly RATE_LIMIT_WINDOW_MS = 60_000;
  private groqRateLimitedUntil = 0;
  private geminiRateLimitedUntil = 0;
  private nvidiaApiKey = '';
  private readonly RATE_LIMIT_BACKOFF_MS = 60_000;

  constructor() {
    this.rateLimiter = new RateLimiter(this.RATE_LIMIT_REQUESTS, this.RATE_LIMIT_WINDOW_MS);
    this.proxyClient = new ProxyClient({ url: DEFAULT_PROXY_URL });
    this.cache = new TranslationCache();
  }

  clearCache(): void { this.cache.clearCache(); }
  getCacheEntries(): [string, string][] { return this.cache.getCacheEntries(); }
  loadCacheEntries(entries: [string, string][]): void { this.cache.loadCacheEntries(entries); }
  setNvidiaApiKey(key: string): void { this.nvidiaApiKey = key; }
  hasNvidiaApiKey(): boolean { return this.nvidiaApiKey.startsWith(NVIDIA_API_KEY_PREFIX); }

  /** Exposed for testing: true for empty/pure-number/symbol strings, false for real text */
  shouldSkipText(text: string): boolean { return this.cache.shouldSkipText(text); }

  private getAvailableProvider(): Provider | null {
    const now = Date.now();
    if (now >= this.groqRateLimitedUntil) return 'groq';
    if (now >= this.geminiRateLimitedUntil) return 'gemini';
    return null;
  }

  private async translateBatch(texts: string[], langs: LangPair): Promise<TranslationResult> {
    const key = this.cache.cacheKey(texts, langs);
    const cached = this.cache.getBatchEntry(key);
    if (cached) return cached;

    const provider = this.getAvailableProvider();
    if (provider === null) {
      const waitMs = Math.min(this.groqRateLimitedUntil, this.geminiRateLimitedUntil) - Date.now();
      throw new AllProvidersExhaustedError(Math.max(waitMs, this.RATE_LIMIT_BACKOFF_MS));
    }

    try {
      await this.rateLimiter.waitIfNeeded();
      const result = await this.proxyClient.translate(
        texts, langs.sourceLang, langs.targetLang, 'low-latency', provider,
      );
      this.cache.setBatchEntry(key, result);
      return result;
    } catch (err) {
      if (err instanceof RateLimitError) return this.handleRateLimit(err, texts, langs, key);
      console.warn(`[TranslationApiService] proxy failed:`, err instanceof Error ? err.message : String(err));
      return (await this.tryNvidiaDirectFallback(texts, langs, key))
        ?? { translations: texts.map(() => null), needsMirroring: false };
    }
  }

  private async handleRateLimit(
    err: RateLimitError,
    texts: string[],
    langs: LangPair,
    cacheKey: string,
  ): Promise<TranslationResult> {
    const until = Date.now() + this.RATE_LIMIT_BACKOFF_MS;
    if (err.provider === 'groq') this.groqRateLimitedUntil = until;
    if (err.provider === 'gemini') this.geminiRateLimitedUntil = until;

    const fallback = this.getAvailableProvider();
    if (fallback === null) throw new AllProvidersExhaustedError(this.RATE_LIMIT_BACKOFF_MS);

    try {
      await this.rateLimiter.waitIfNeeded();
      const result = await this.proxyClient.translate(
        texts, langs.sourceLang, langs.targetLang, 'low-latency', fallback,
      );
      this.cache.setBatchEntry(cacheKey, result);
      return result;
    } catch (fallbackErr) {
      if (fallbackErr instanceof RateLimitError) {
        const fbUntil = Date.now() + this.RATE_LIMIT_BACKOFF_MS;
        if (fallbackErr.provider === 'groq') this.groqRateLimitedUntil = fbUntil;
        if (fallbackErr.provider === 'gemini') this.geminiRateLimitedUntil = fbUntil;
        throw new AllProvidersExhaustedError(this.RATE_LIMIT_BACKOFF_MS);
      }
      throw fallbackErr;
    }
  }

  private async tryNvidiaDirectFallback(
    texts: string[],
    langs: LangPair,
    cacheKey: string,
  ): Promise<TranslationResult | null> {
    if (!this.hasNvidiaApiKey()) return null;
    try {
      await this.rateLimiter.waitIfNeeded();
      const result = await translateDirectNvidia(texts, langs, this.nvidiaApiKey);
      this.cache.setBatchEntry(cacheKey, result);
      return result;
    } catch (nvidiaErr) {
      console.warn(`[TranslationApiService] nvidia direct fallback failed:`,
        nvidiaErr instanceof Error ? nvidiaErr.message : String(nvidiaErr));
      return null;
    }
  }

  private async executeApiBatches(
    uncachedTexts: string[],
    langs: LangPair,
    cacheResults: Map<string, string>,
    onProgress: ((current: number, total: number) => void) | undefined,
    totalTextCount: number,
  ): Promise<boolean> {
    let needsMirroring = false;
    let apiCompleted = 0;

    for (let i = 0; i < uncachedTexts.length; i += BATCH_SIZE * CONCURRENCY) {
      const batch = uncachedTexts.slice(i, i + BATCH_SIZE * CONCURRENCY);
      const chunks: string[][] = [];
      for (let j = 0; j < batch.length; j += BATCH_SIZE) {
        chunks.push(batch.slice(j, j + BATCH_SIZE));
      }

      const batchResults = await Promise.all(
        chunks.map(chunk => this.translateBatch(chunk, langs)),
      );

      for (let k = 0; k < batchResults.length; k++) {
        this.cache.absorbBatchResult(chunks[k], batchResults[k], cacheResults, langs);
        if (batchResults[k].needsMirroring) needsMirroring = true;
      }

      apiCompleted += batch.reduce((sum, c) => sum + c.length, 0);
      onProgress?.(totalTextCount - uncachedTexts.length + apiCompleted, totalTextCount);
    }

    return needsMirroring;
  }

  async translate(
    texts: string[],
    sourceLang: string,
    targetLang: string,
    onProgress?: (current: number, total: number) => void,
  ): Promise<TranslationResult> {
    if (texts.length === 0) return { translations: [], needsMirroring: false };
    onProgress?.(0, texts.length);

    const langs: LangPair = { sourceLang, targetLang };
    const { dedupMap, skipIndices } = this.cache.buildDedupMap(texts);
    const { cacheResults, uncachedTexts } = this.cache.partitionByCache(dedupMap, langs);

    let needsMirroring = false;
    if (uncachedTexts.length > 0) {
      needsMirroring = await this.executeApiBatches(uncachedTexts, langs, cacheResults, onProgress, texts.length);
    }

    return {
      translations: this.cache.reorderResults(texts, cacheResults, skipIndices),
      needsMirroring,
    };
  }
}
