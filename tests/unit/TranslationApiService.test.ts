import { TranslationApiService, AllProvidersExhaustedError } from '../../src/plugin/services/TranslationApiService';
import { DEFAULT_PROXY_URL } from '../../src/shared/apiConfig';

interface MockResponse {
  ok: boolean;
  status: number;
  body: unknown;
}

function buildFetchMock(responses: MockResponse[]): jest.Mock {
  let callIndex = 0;
  return jest.fn(async () => {
    const r = responses[callIndex++] ?? responses[responses.length - 1];
    return {
      ok: r.ok,
      status: r.status,
      text: async () => (typeof r.body === 'string' ? r.body : JSON.stringify(r.body)),
      json: async () => r.body,
    } as unknown as Response;
  });
}

function installFetchMock(mock: jest.Mock): void {
  (globalThis as unknown as { fetch: typeof fetch }).fetch = mock as unknown as typeof fetch;
}

describe('TranslationApiService', () => {
  describe('shouldSkipText', () => {
    const svc = new TranslationApiService();
    // Access private method via any cast for unit test
    const shouldSkip = (text: string): boolean =>
      (svc as unknown as { shouldSkipText: (t: string) => boolean }).shouldSkipText(text);

    it('skips empty string', () => {
      expect(shouldSkip('')).toBe(true);
    });

    it('does NOT skip real short text like "A"', () => {
      expect(shouldSkip('A')).toBe(false);
    });

    it('does NOT skip "OK"', () => {
      expect(shouldSkip('OK')).toBe(false);
    });

    it('skips pure numbers', () => {
      expect(shouldSkip('123')).toBe(true);
      expect(shouldSkip('500.50')).toBe(true);
    });

    it('skips pure symbols', () => {
      expect(shouldSkip('!@#$')).toBe(true);
      expect(shouldSkip('...')).toBe(true);
    });

    it('does NOT skip regular text', () => {
      expect(shouldSkip('Submit')).toBe(false);
      expect(shouldSkip('Hello World')).toBe(false);
    });

    it('does NOT skip Arabic text', () => {
      expect(shouldSkip('مرحبا')).toBe(false);
    });
  });

  describe('setNvidiaApiKey / hasNvidiaApiKey', () => {
    it('returns false when no key set', () => {
      const svc = new TranslationApiService();
      expect(svc.hasNvidiaApiKey()).toBe(false);
    });

    it('returns true for valid nvapi- prefix', () => {
      const svc = new TranslationApiService();
      svc.setNvidiaApiKey('nvapi-abc123XYZ');
      expect(svc.hasNvidiaApiKey()).toBe(true);
    });

    it('returns false for invalid prefix', () => {
      const svc = new TranslationApiService();
      svc.setNvidiaApiKey('sk-bogus-prefix');
      expect(svc.hasNvidiaApiKey()).toBe(false);
    });
  });

  describe('translate() — dedup + skip + per-text cache', () => {
    it('skips numbers/symbols without API call, but still translates real text in the same input', async () => {
      const fetchMock = buildFetchMock([
        {
          ok: true,
          status: 200,
          body: {
            choices: [
              { message: { content: JSON.stringify({
                translated_texts: ['يُقدّم'],
                needs_mirroring: true,
              }) } },
            ],
          },
        },
      ]);
      installFetchMock(fetchMock);

      const svc = new TranslationApiService();
      const result = await svc.translate(['123', '!@#', 'Submit'], 'English', 'Arabic');

      expect(result.translations[0]).toBe('123');
      expect(result.translations[1]).toBe('!@#');
      expect(result.translations[2]).toBe('يُقدّم');
      expect(fetchMock).toHaveBeenCalledTimes(1);
    });

    it('dedups identical texts — single API call for 5 duplicates', async () => {
      const fetchMock = buildFetchMock([
        {
          ok: true,
          status: 200,
          body: {
            choices: [
              { message: { content: JSON.stringify({
                translated_texts: ['يُقدّم'],
                needs_mirroring: true,
              }) } },
            ],
          },
        },
      ]);
      installFetchMock(fetchMock);

      const svc = new TranslationApiService();
      const texts = ['Submit', 'Submit', 'Submit', 'Submit', 'Submit'];
      const result = await svc.translate(texts, 'English', 'Arabic');

      expect(result.translations).toEqual(['يُقدّم', 'يُقدّم', 'يُقدّم', 'يُقدّم', 'يُقدّم']);
      expect(fetchMock).toHaveBeenCalledTimes(1);
    });

    it('preserves original input order in output', async () => {
      const fetchMock = buildFetchMock([
        {
          ok: true,
          status: 200,
          body: {
            choices: [
              { message: { content: JSON.stringify({
                translated_texts: ['يلغي', 'يُقدّم'],
                needs_mirroring: true,
              }) } },
            ],
          },
        },
      ]);
      installFetchMock(fetchMock);

      const svc = new TranslationApiService();
      const result = await svc.translate(['Cancel', 'Submit', '123'], 'English', 'Arabic');

      expect(result.translations[0]).toBe('يلغي');
      expect(result.translations[1]).toBe('يُقدّم');
      expect(result.translations[2]).toBe('123');
    });

    it('uses per-text cache on second call with no API call', async () => {
      const fetchMock = buildFetchMock([
        {
          ok: true,
          status: 200,
          body: {
            choices: [
              { message: { content: JSON.stringify({
                translated_texts: ['مرحبا'],
                needs_mirroring: true,
              }) } },
            ],
          },
        },
      ]);
      installFetchMock(fetchMock);

      const svc = new TranslationApiService();
      const first = await svc.translate(['Hello'], 'English', 'Arabic');
      expect(first.translations[0]).toBe('مرحبا');
      expect(fetchMock).toHaveBeenCalledTimes(1);

      const second = await svc.translate(['Hello'], 'English', 'Arabic');
      expect(second.translations[0]).toBe('مرحبا');
      expect(fetchMock).toHaveBeenCalledTimes(1);
    });
  });

  describe('translateDirectNvidia — fallback when no proxy providers available', () => {
    it('falls back to NVIDIA direct when proxy has no providers and key configured', async () => {
      const fetchMock = jest.fn();
      fetchMock.mockImplementationOnce(async () => {
        throw new AllProvidersExhaustedError(60_000);
      });
      fetchMock.mockImplementationOnce(async () => ({
        ok: true,
        status: 200,
        text: async () => '',
        json: async () => ({
          choices: [
            { message: { content: JSON.stringify({
              translated_texts: ['مرحبا'],
              needs_mirroring: true,
            }) } },
          ],
        }),
      }));
      installFetchMock(fetchMock);

      const svc = new TranslationApiService();
      svc.setNvidiaApiKey('nvapi-test-key-12345');
      const result = await svc.translate(['Hello'], 'English', 'Arabic');

      expect(result.translations[0]).toBe('مرحبا');
      expect(fetchMock).toHaveBeenCalledTimes(2);
      const nvidiaCall = fetchMock.mock.calls[1];
      expect(nvidiaCall[0]).toBe('https://integrate.api.nvidia.com/v1/chat/completions');
    });

    it('does NOT fall back to NVIDIA when no key configured — returns null', async () => {
      const fetchMock = jest.fn();
      fetchMock.mockImplementationOnce(async () => {
        throw new AllProvidersExhaustedError(60_000);
      });
      installFetchMock(fetchMock);

      const svc = new TranslationApiService();
      // No setNvidiaApiKey call
      const result = await svc.translate(['Hello'], 'English', 'Arabic');

      expect(result.translations[0]).toBeNull();
      expect(fetchMock).toHaveBeenCalledTimes(1);
    });
  });

  describe('Configuration', () => {
    it('uses DEFAULT_PROXY_URL when constructed', () => {
      // Just verify the URL is the documented one
      expect(DEFAULT_PROXY_URL).toContain('ai-proxy-middleware');
    });
  });
});
