# AGENTS.md — Ltr ↔ Rtl Figma Plugin

## Build

```
npm run build         # full production build (plugin IIFE + UI HTML + inline)
npm run dev           # Vite dev server (UI-only, hot-reload)
```

`npm run build` runs `node build.js` which:
1. Builds plugin via `vite build --mode plugin` → `dist/main.js` (IIFE, ES2015 target)
2. Builds UI via `vite build` → `dist/index.html` (inlined with `vite-plugin-singlefile`)
3. Runs `post-build.js` which inlines the full UI HTML string into `main.js` (replaces `__UI_HTML__` placeholder), renames `index.html` → `ui.html`, removes `dist/assets/`

**Do not build manually via `vite build` alone** — use `npm run build` or the two-step scripts:
- `npm run build:plugin` — plugin IIFE only
- `npm run build:ui` — UI HTML only

## Test & Typecheck

```
npm test                    # jest (ts-jest preset)
npm run test:watch          # jest --watch
npm run test:coverage       # jest --coverage
npm run typecheck           # tsc --noEmit
```

- Tests live in `tests/` matching `**/*.test.ts` (10 test files). Jest config in `jest.config.js`.
- TypeScript config in `tsconfig.json` — strict mode, ES2019 target, CommonJS modules.
- Tests are pure unit tests (no Figma runtime), run in Node environment.

## Architecture

```
src/
├── plugin/        # Figma main-thread code (entry: main.ts)
│   ├── engines/   # DirectionEngine, MirrorEngine
│   ├── handlers/  # AutoLayoutHandler, ComponentHandler, TextHandler
│   ├── services/  # FontService, TranslationApiService + providers/
│   ├── commands/  # CommandManager (batched undoable ops)
│   ├── quality/   # QualityValidator (post-transform checks)
│   ├── traversal/ # NodeClassifier
│   └── utils/     # layoutMirror, sceneTraversal, nodeUtils, RateLimiter
├── ui/            # React 19 app (entry: index.tsx → App.tsx)
│   ├── components/  # ActionButtons, StatusBar, FontSettings, QualityPanel, etc.
│   └── lib/         # utils.ts
└── shared/        # Types (FigNode, FontTypes, Messages, PluginTypes, QualityTypes) + apiConfig
```

- UI is fully decoupled — never imports plugin logic. Communicates only via `parent.postMessage()`.
- Plugin entry (`plugin/main.ts:179`) shows UI via `figma.showUI("__UI_HTML__", ...)` — the string is replaced at build time.
- All settings/state persisted via `figma.clientStorage`.

## Key Conventions

- **Tailwind v4** uses CSS-first config (`@theme` in `globals.css`), no `tailwind.config.js`. Custom tokens: `--color-glass-bg`, `--color-accent-blue`, etc.
- **Proxy-only**: All AI translation routes through a user-configured proxy (Cloudflare Worker). No direct API keys in the plugin.
- **Radix UI** primitives: Switch, Select, Collapsible, ScrollArea, Toast, Slot. UI components in `src/ui/components/ui/`.
- **CVA** for variant management (`button.tsx`, `toast.tsx`), `clsx` + `tailwind-merge` via `cn()` utility.
- **AI translation** providers: Groq (default) and Gemini. Configurable via `.env` `VITE_TRANSLATION_PROVIDER`.

## Important Files

  - `manifest.json` — plugin ID `1642587200784854994`, main `dist/main.js`, UI `dist/ui.html`, network access to `fonts.googleapis.com`, `fonts.gstatic.com`
- `.env.example` — copy to `.env` and add API keys for translation
- `DESIGN_SYSTEM.md` — comprehensive component/design token reference
- `doc/` — legacy docs (figma-plugin-ar-en-localization-plan, Technical Enhancements)
