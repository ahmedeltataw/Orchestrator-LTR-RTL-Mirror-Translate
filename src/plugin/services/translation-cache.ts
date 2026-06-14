import type { TranslationResult } from './ProxyClient';

export interface LangPair {
  sourceLang: string;
  targetLang: string;
}

/**
 * In-memory translation cache with LRU eviction, dedup, and skip-text logic.
 * Each text lives under a per-text key; the dedup layer groups duplicate texts
 * so the API is called once per unique string.
 */
export class TranslationCache {
  private cache = new Map<string, string>();
  private readonly MAX_CACHE = 500;

  clearCache(): void {
    this.cache.clear();
  }

  getCacheEntries(): [string, string][] {
    return [...this.cache.entries()];
  }

  loadCacheEntries(entries: [string, string][]): void {
    for (const [k, v] of entries) {
      this.cache.set(k, v);
    }
  }

  /** Batch-level cache key (for the old translateBatch path) */
  cacheKey(texts: string[], langs: LangPair): string {
    return `${langs.sourceLang}\x00${langs.targetLang}\x00${texts.join('\x00')}`;
  }

  /** Store a batch result under a batch-level key */
  cachePut(key: string, result: TranslationResult): void {
    this.evictIfFull();
    this.cache.set(key, JSON.stringify(result));
  }

  /** Evict the oldest entry when at capacity */
  private evictIfFull(): void {
    if (this.cache.size < this.MAX_CACHE) return;
    const firstKey = this.cache.keys().next().value;
    if (firstKey !== undefined) this.cache.delete(firstKey);
  }

  /** Per-text cache key — used by the dedup layer to memoize single strings */
  textCacheKey(text: string, langs: LangPair): string {
    return `${langs.sourceLang}\x00${langs.targetLang}\x00t\x00${text}`;
  }

  /** Batch-level get: retrieves a full TranslationResult stored under a batch key */
  getBatchEntry(key: string): TranslationResult | null {
    const cached = this.cache.get(key);
    if (cached === undefined) return null;
    // LRU touch
    this.cache.delete(key);
    this.cache.set(key, cached);
    return JSON.parse(cached) as TranslationResult;
  }

  /** Batch-level set: stores a full TranslationResult under a batch key */
  setBatchEntry(key: string, result: TranslationResult): void {
    this.evictIfFull();
    this.cache.set(key, JSON.stringify(result));
  }

  /** Get cached translation for a single text (LRU touch) */
  getCachedText(text: string, langs: LangPair): string | null {
    const key = this.textCacheKey(text, langs);
    const cached = this.cache.get(key);
    if (cached === undefined) return null;
    const parsed = JSON.parse(cached) as { translation: string };
    // LRU touch — delete then re-insert so the key moves to the end
    this.cache.delete(key);
    this.cache.set(key, cached);
    return parsed.translation;
  }

  /** Cache a single text translation (LRU insert) */
  setCachedText(text: string, translation: string, langs: LangPair): void {
    const key = this.textCacheKey(text, langs);
    this.evictIfFull();
    this.cache.set(key, JSON.stringify({ translation }));
  }

  /**
   * Conservative skip check — true for empty strings or pure numbers/symbols.
   * Does NOT skip short real text like "A" or "OK" — the regex would not match those.
   */
  shouldSkipText(text: string): boolean {
    if (!text) return true;
    return /^[\d\s.,!?;:\-–—()\[\]{}\"'«»‹›/\\|@#$%^&*+=~`<>·•●○□■☆★]+$/.test(text);
  }

  /** Build dedup map (unique text → indices) and skip set (numbers/symbols) */
  buildDedupMap(texts: string[]): { dedupMap: Map<string, number[]>; skipIndices: Set<number> } {
    const dedupMap = new Map<string, number[]>();
    const skipIndices = new Set<number>();
    for (let i = 0; i < texts.length; i++) {
      const text = texts[i];
      if (this.shouldSkipText(text)) {
        skipIndices.add(i);
        continue;
      }
      const existing = dedupMap.get(text);
      if (existing) {
        existing.push(i);
      } else {
        dedupMap.set(text, [i]);
      }
    }
    return { dedupMap, skipIndices };
  }

  /** Split unique texts into those already cached vs those needing API call */
  partitionByCache(
    dedupMap: Map<string, number[]>,
    langs: LangPair,
  ): { cacheResults: Map<string, string>; uncachedTexts: string[] } {
    const cacheResults = new Map<string, string>();
    const uncachedTexts: string[] = [];
    for (const text of dedupMap.keys()) {
      const cached = this.getCachedText(text, langs);
      if (cached !== null) {
        cacheResults.set(text, cached);
      } else {
        uncachedTexts.push(text);
      }
    }
    return { cacheResults, uncachedTexts };
  }

  /** Store a single batch's results into per-text cache */
  absorbBatchResult(
    chunk: string[],
    result: TranslationResult,
    cacheResults: Map<string, string>,
    langs: LangPair,
  ): void {
    for (let k = 0; k < chunk.length; k++) {
      const originalText = chunk[k];
      const translation = result.translations[k];
      if (translation !== null && translation !== undefined) {
        this.setCachedText(originalText, translation, langs);
        cacheResults.set(originalText, translation);
      }
    }
  }

  /** Build the final translations array in the original input order */
  reorderResults(
    texts: string[],
    cacheResults: Map<string, string>,
    skipIndices: Set<number>,
  ): (string | null)[] {
    const result: (string | null)[] = [];
    for (let i = 0; i < texts.length; i++) {
      if (skipIndices.has(i)) {
        result.push(texts[i]);
      } else {
        result.push(cacheResults.get(texts[i]) ?? null);
      }
    }
    return result;
  }
}
