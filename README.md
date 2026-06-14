# Ltr ↔ Rtl — Figma Plugin

Mirror and translate text/auto-layout between LTR and RTL directions in Figma. Supports component variants, edit-original mode, and AI-powered translation with multi-provider fallback.

## Features

- **Layout Mirroring** — Flip auto-layout, padding, alignment, constraints, and effects between LTR and RTL
- **AI Translation** — Powered by Groq, Gemini, and NVIDIA with automatic fallback chain
- **Smart Cache** — Per-text dedup with persistent LRU cache via `figma.clientStorage`
- **Variant Components** — Create RTL component variants on the fly (non-destructive)
- **Edit Original** — Modify original instances directly (no clones)
- **Translate Only / Mirror Only** — Independent toggles for each operation
- **Font Mapping** — Map Arabic/English font pairs with automatic resolution

## Quick Start

```bash
npm install
npm run watch    # auto-rebuild on changes
```

Open Figma → Plugins → `Ltr <-> Rtl`. Select nodes in the canvas, configure options in the plugin UI, and execute.

## Build & Verify

```bash
npm run build        # production build
npx tsc --noEmit     # TypeScript type-check
npx jest             # run all tests (212+)
```

## Architecture

```
src/
├── plugin/
│   ├── main.ts                 # UI communication + orchestration
│   ├── services/
│   │   ├── ProxyClient.ts      # Proxy middleware client (Groq/Gemini/NVIDIA)
│   │   ├── TranslationApiService.ts  # Translation with fallback chain
│   │   ├── nvidia-direct.ts    # Direct NVIDIA NIM fallback
│   │   ├── translation-cache.ts# Per-text dedup + LRU cache
│   │   └── FontService.ts      # Font mapping resolution
│   └── utils/
│       ├── layoutMirror.ts     # Layout direction engine
│       ├── variantComponents.ts# Component variant creation
│       └── sceneTraversal.ts   # Async BFS scene node walker
├── ui/
│   ├── App.tsx                 # React UI (message-passing only)
│   └── components/             # UI components
└── shared/
    ├── apiConfig.ts            # API endpoints
    ├── prompts/                # System prompts
    └── types/                  # Shared TypeScript types

worker/                         # Cloudflare Workers proxy
├── src/index.ts                # AI proxy middleware
├── wrangler.toml               # Wrangler configuration
└── src/types.ts                # Env types
```

## Translation Provider Chain

```
Groq API → Gemini API → NVIDIA NIM (Proxy) → NVIDIA Direct (Plugin)
```

Each tier falls through automatically when rate-limited. The cache layer deduplicates identical texts so the API is called once per unique string regardless of how many nodes share it.

## Deploying the AI Proxy

```bash
cd worker
npx wrangler secret put INTERNAL_SECRET
npx wrangler secret put GROQ_API_KEY
npx wrangler secret put GEMINI_API_KEY
npx wrangler secret put NVIDIA_API_KEY
npx wrangler deploy
```

## License

MIT
