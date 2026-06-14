import { buildLiteralTranslatorPrompt } from '../../shared/prompts/literalTranslator';

export type Provider = 'groq' | 'gemini' | 'nvidia' | 'auto';

export class RateLimitError extends Error {
  constructor(public readonly provider: Provider) {
    super(`Rate limit hit: ${provider}`);
    this.name = 'RateLimitError';
  }
}

export interface TranslationResult {
  translations: (string | null)[];
  needsMirroring: boolean;
}

export interface ProxyConfig {
  url: string;
}

function parseTranslatedContent(content: string): TranslationResult {
  const parsed = JSON.parse(content) as { translated_texts: string[]; needs_mirroring: boolean };
  return {
    translations: parsed.translated_texts,
    needsMirroring: parsed.needs_mirroring,
  };
}

export class ProxyClient {
  readonly name = 'proxy';
  private config: ProxyConfig;

  constructor(config: ProxyConfig) {
    this.config = config;
  }

  private buildHeaders(): Record<string, string> {
    return { 'Content-Type': 'application/json' };
  }

  async translate(
    texts: string[],
    sourceLang: string,
    targetLang: string,
    route: 'low-latency' | 'complex' = 'low-latency',
    provider: Provider = 'auto',
  ): Promise<TranslationResult> {
    if (texts.length === 0) return { translations: [], needsMirroring: false };

    const systemPrompt = buildLiteralTranslatorPrompt(sourceLang, targetLang);
    const userContent = JSON.stringify({ original_texts: texts });

    const useModel = provider === 'gemini' ? 'gemini'
      : provider === 'groq' ? 'groq'
      : route === 'complex' ? 'gemini'
      : 'groq';

    const body: Record<string, unknown> = useModel === 'gemini'
      ? this.buildComplexBody(systemPrompt, userContent)
      : this.buildFastBody(systemPrompt, userContent);

    body.internalSecret = 'ahmed-secure-proxy-2026';

    const response = await fetch(this.config.url, {
      method: 'POST',
      headers: this.buildHeaders(),
      body: JSON.stringify(body),
    });

    if (response.status === 429) {
      throw new RateLimitError(useModel as Provider);
    }

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`Proxy error: ${response.status} ${errorText}`);
    }

    const data = await response.json();

    const content = route === 'complex'
      ? this.extractComplexContent(data)
      : this.extractFastContent(data);

    if (!content) {
      throw new Error('Proxy returned empty response');
    }

    return parseTranslatedContent(content);
  }

  private buildFastBody(systemPrompt: string, userContent: string): Record<string, unknown> {
    return {
      model: 'groq',
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: userContent },
      ],
      stream: false,
      temperature: 0.3,
      max_tokens: 4096,
    };
  }

  private buildComplexBody(systemPrompt: string, userContent: string): Record<string, unknown> {
    return {
      model: 'gemini',
      contents: [
        { role: 'user', parts: [{ text: userContent }] },
      ],
      system_instruction: {
        parts: [{ text: systemPrompt }],
      },
      generationConfig: {
        temperature: 0.3,
        maxOutputTokens: 4096,
      },
    };
  }

  private extractFastContent(data: Record<string, unknown>): string | undefined {
    const choices = data.choices as Array<{ message?: { content?: string } }> | undefined;
    return choices?.[0]?.message?.content;
  }

  private extractComplexContent(data: Record<string, unknown>): string | undefined {
    const candidates = data.candidates as Array<{ content?: { parts?: Array<{ text?: string }> } }> | undefined;
    return candidates?.[0]?.content?.parts?.[0]?.text;
  }
}
