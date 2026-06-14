import type { Env } from './types';

const GROQ_BASE = 'https://api.groq.com/openai/v1/chat/completions';
const GEMINI_BASE = 'https://generativelanguage.googleapis.com/v1beta/models';
const NVIDIA_BASE = 'https://integrate.api.nvidia.com/v1/chat/completions';

const VALID_TARGETS = ['groq', 'gemini', 'nvidia'] as const;
type Target = typeof VALID_TARGETS[number];

function corsHeaders(): Record<string, string> {
  return {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
    'Access-Control-Max-Age': '86400',
  };
}

function jsonResponse(data: Record<string, unknown>, status: number): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: { ...corsHeaders(), 'Content-Type': 'application/json' },
  });
}

/** Parse JSON body or return an error Response */
async function parseJsonBody(request: Request): Promise<Record<string, unknown> | Response> {
  try {
    return await request.json();
  } catch {
    return jsonResponse({ error: 'Invalid JSON body' }, 400);
  }
}

/** Verify internal secret; strips it from body regardless */
function verifySecret(body: Record<string, unknown>, secret: string): boolean {
  const valid = body.internalSecret === secret;
  delete body.internalSecret;
  return valid;
}

/** Extract and validate the target model; strips `model` from body */
function extractTarget(body: Record<string, unknown>): Target | null {
  const model = body.model as string;
  delete body.model;
  return (VALID_TARGETS as readonly string[]).includes(model) ? (model as Target) : null;
}

/** Resolve the upstream URL and API key for a given target */
function getEndpoint(target: Target, env: Env): { url: string; apiKey: string | null } {
  if (target === 'groq') return { url: GROQ_BASE, apiKey: env.GROQ_API_KEY };
  if (target === 'nvidia') return { url: NVIDIA_BASE, apiKey: env.NVIDIA_API_KEY };
  const model = env.GEMINI_MODEL || 'gemini-2.0-flash';
  return { url: `${GEMINI_BASE}/${model}:generateContent?key=${env.GEMINI_API_KEY}`, apiKey: null };
}

/** Set the model field on the body for providers that need it */
function setModelField(body: Record<string, unknown>, target: Target, env: Env): void {
  if (target === 'groq') body.model = env.GROQ_MODEL || 'llama-3.3-70b-versatile';
  if (target === 'nvidia') body.model = env.NVIDIA_MODEL || 'nvidia/llama-3.1-nemotron-70b-instruct';
}

async function proxyStream(
  url: string,
  body: unknown,
  apiKey: string | null,
): Promise<Response> {
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (apiKey) headers['Authorization'] = `Bearer ${apiKey}`;

  const upstream = await fetch(url, {
    method: 'POST',
    headers,
    body: JSON.stringify(body),
  });

  return new Response(upstream.body, {
    status: upstream.status,
    headers: {
      ...corsHeaders(),
      'Content-Type': upstream.headers.get('Content-Type') || 'application/json',
    },
  });
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    if (request.method === 'OPTIONS') return new Response(null, { headers: corsHeaders() });
    if (request.method !== 'POST') return jsonResponse({ error: 'Method Not Allowed' }, 405);

    const parsed = await parseJsonBody(request);
    if (parsed instanceof Response) return parsed;

    if (!verifySecret(parsed, env.INTERNAL_SECRET)) return jsonResponse({ error: 'Unauthorized' }, 401);

    const target = extractTarget(parsed);
    if (!target) return jsonResponse({ error: `model must be one of: ${VALID_TARGETS.join(', ')}` }, 400);

    setModelField(parsed, target, env);
    const { url, apiKey } = getEndpoint(target, env);
    return proxyStream(url, parsed, apiKey);
  },
};
