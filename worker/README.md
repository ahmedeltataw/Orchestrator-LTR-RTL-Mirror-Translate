# AI Proxy Middleware - Cloudflare Worker

A secure proxy service that acts as an intermediary between your Figma plugin and AI translation providers (Groq, Gemini), eliminating the need for end users to input API keys.

## Features

- **Secure Key Management**: API keys stored as Wrangler secrets (never exposed to clients)
- **Smart Routing**: Automatically routes requests based on complexity
  - Low latency → Groq (fast, efficient)
  - Complex reasoning → Gemini (advanced capabilities)
- **Automatic Fallback**: If primary provider returns 5xx error, automatically tries the other provider
- **Standardized Response**: Consistent JSON format regardless of provider used
- **CORS Support**: Ready for cross-origin requests from Figma plugin

## Architecture

```
┌─────────────────┐
│  Figma Plugin   │
│  (Client)       │
└────────┬────────┘
         │ POST /translate
         │ Authorization: Bearer <internal_key>
         ▼
┌─────────────────────────────────┐
│  Cloudflare Worker              │
│  (AI Proxy Middleware)          │
│                                 │
│  ┌──────────────────────────┐  │
│  │ 1. Verify Auth Header    │  │
│  │ 2. Route Request         │  │
│  │ 3. Call Provider         │  │
│  │ 4. Fallback if 5xx       │  │
│  │ 5. Return Standard JSON  │  │
│  └──────────────────────────┘  │
└────────┬────────────────────────┘
         │
         ├──────────────┬──────────────┐
         ▼              ▼              ▼
    ┌────────┐    ┌──────────┐    ┌──────────┐
    │  Groq  │    │  Gemini  │    │  Fallback│
    │  API   │    │   API    │    │ Provider │
    └────────┘    └──────────┘    └──────────┘
```

## Setup Instructions

### Prerequisites

1. [Node.js](https://nodejs.org/) (v18 or higher)
2. [Wrangler CLI](https://developers.cloudflare.com/workers/wrangler/install-and-update/)
3. Cloudflare account

### Installation

```bash
cd worker
npm install
```

### Configuration

#### 1. Set Wrangler Secrets

Run these commands to securely store your API keys:

```bash
# Groq API Key (get from https://console.groq.com/keys)
wrangler secret put GROQ_API_KEY

# Gemini API Key (get from https://aistudio.google.com/app/apikey)
wrangler secret put GEMINI_API_KEY

# Internal API Key (create a strong random string for your plugin)
wrangler secret put INTERNAL_API_KEY
```

**Generate a strong internal API key:**
```bash
# Generate a random 32-character string
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

#### 2. Configure Routes (Optional)

Edit `wrangler.toml` to customize models:

```toml
[vars]
GROQ_MODEL = "llama-3.3-70b-versatile"
GEMINI_MODEL = "gemini-2.0-flash"
```

### Deployment

```bash
# Deploy to Cloudflare Workers
npm run deploy

# Local development
npm run dev

# View logs
npm run tail
```

After deployment, you'll get a URL like:
```
https://ai-proxy-middleware.your-subdomain.workers.dev
```

## API Usage

### Request Format

```typescript
POST /
Content-Type: application/json
Authorization: Bearer <your-internal-api-key>

{
  "texts": ["Hello", "Settings", "Save"],
  "sourceLang": "English",
  "targetLang": "Arabic",
  "route": "low-latency"  // or "complex"
}
```

### Response Format

```typescript
{
  "success": true,
  "translations": ["مرحبا", "الإعدادات", "حفظ"],
  "needsMirroring": true,
  "provider": "groq",
  "error": null
}
```

### Routing Options

- **`route: "low-latency"`** (default): Uses Groq first, falls back to Gemini
- **`route: "complex"`**: Uses Gemini first, falls back to Groq

## Integration with Figma Plugin

Update your plugin's `TranslationApiService` to use the proxy:

```typescript
// src/plugin/services/TranslationApiService.ts

export class TranslationApiService {
  private proxyUrl: string;
  private internalApiKey: string;

  constructor(config: { proxyUrl: string; internalApiKey: string }) {
    this.proxyUrl = config.proxyUrl;
    this.internalApiKey = config.internalApiKey;
  }

  async translate(
    texts: string[],
    sourceLang: string,
    targetLang: string,
    route: 'low-latency' | 'complex' = 'low-latency'
  ): Promise<TranslationResponse> {
    const response = await fetch(this.proxyUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${this.internalApiKey}`,
      },
      body: JSON.stringify({
        texts,
        sourceLang,
        targetLang,
        route,
      }),
    });

    if (!response.ok) {
      throw new Error(`Proxy error: ${response.status}`);
    }

    return await response.json();
  }
}
```

## Security Best Practices

1. **Never expose API keys in client code** - Always use the proxy
2. **Rotate internal API key periodically** - Use `wrangler secret put INTERNAL_API_KEY`
3. **Monitor usage** - Use `wrangler tail` to view logs
4. **Rate limiting** - Consider adding rate limiting in the worker for production use
5. **IP whitelisting** - Optionally restrict access to known IP ranges

## Error Handling

The worker handles errors gracefully:

- **401 Unauthorized**: Invalid or missing internal API key
- **400 Bad Request**: Missing required fields
- **500 Internal Server Error**: Both providers failed
- **Automatic Fallback**: 5xx errors trigger fallback to secondary provider

## Monitoring

```bash
# View real-time logs
npm run tail

# Check worker status
wrangler whoami
```

## Cost Optimization

- **Groq**: Free tier available, very fast for simple translations
- **Gemini**: Free tier available, better for complex/contextual translations
- **Routing Strategy**: Use `low-latency` for most UI strings, `complex` for marketing copy

## Troubleshooting

### Worker returns 401
- Verify `INTERNAL_API_KEY` secret is set: `wrangler secret list`
- Check plugin is sending correct Authorization header

### Fallback not working
- Check logs with `wrangler tail`
- Verify both `GROQ_API_KEY` and `GEMINI_API_KEY` are set
- Ensure errors are 5xx (server errors), not 4xx (client errors)

### CORS errors in plugin
- Worker includes CORS headers by default
- Ensure plugin URL is allowed (currently set to `*` for all origins)

## License

ISC
