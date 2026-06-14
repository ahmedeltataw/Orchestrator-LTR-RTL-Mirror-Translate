import { RateLimitError } from './ProxyClient';
import type { TranslationResult } from './ProxyClient';
import type { LangPair } from './translation-cache';
import { buildLiteralTranslatorPrompt } from '../../shared/prompts/literalTranslator';
import { NVIDIA_API_URL, NVIDIA_DEFAULT_MODEL } from '../../shared/apiConfig';

const MAX_LOGGED_NVIDIA_ERROR_LENGTH = 200;

/** Build the OpenAI-compatible chat-completions body for the NVIDIA NIM endpoint */
function buildNvidiaRequestBody(texts: string[], langs: LangPair): Record<string, unknown> {
  return {
    model: NVIDIA_DEFAULT_MODEL,
    messages: [
      { role: 'system', content: buildLiteralTranslatorPrompt(langs.sourceLang, langs.targetLang) },
      { role: 'user', content: JSON.stringify({ original_texts: texts }) },
    ],
    temperature: 0.3,
    max_tokens: 4096,
  };
}

/** OpenAI-compatible chat completion response expected from NVIDIA NIM */
interface NvidiaChatChoice {
  message?: { content?: string };
}

interface NvidiaChatResponse {
  choices?: NvidiaChatChoice[];
}

/** Parse NVIDIA NIM OpenAI-format response into the TranslationResult shape */
function parseNvidiaResponse(data: unknown): TranslationResult {
  const response = data as NvidiaChatResponse;
  const choice = response.choices?.[0]?.message;
  if (!choice?.content) throw new Error('NVIDIA returned empty response');
  const parsed = JSON.parse(choice.content) as { translated_texts: string[]; needs_mirroring: boolean };
  return {
    translations: parsed.translated_texts,
    needsMirroring: parsed.needs_mirroring,
  };
}

/** Direct call to NVIDIA NIM endpoint — returns raw result or throws */
async function translateDirectNvidia(
  texts: string[],
  langs: LangPair,
  apiKey: string,
): Promise<TranslationResult> {
  const body = buildNvidiaRequestBody(texts, langs);
  const response = await fetch(NVIDIA_API_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${apiKey}`,
    },
    body: JSON.stringify(body),
  });

  if (response.status === 429) {
    throw new RateLimitError('nvidia');
  }
  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`NVIDIA API error: ${response.status} ${errorText.slice(0, MAX_LOGGED_NVIDIA_ERROR_LENGTH)}`);
  }

  const data = await response.json();
  return parseNvidiaResponse(data);
}

export {
  buildNvidiaRequestBody,
  parseNvidiaResponse,
  translateDirectNvidia,
};
