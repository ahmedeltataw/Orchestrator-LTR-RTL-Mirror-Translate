<div align="center">

# 🔄 Orchestrator — LTR ↔ RTL Mirror & Translate

**A powerful Figma plugin for bi-directional layout mirroring and AI-powered translation**

[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)
[![TypeScript](https://img.shields.io/badge/TypeScript-97.7%25-3178C6?logo=typescript)](https://www.typescriptlang.org/)
[![Figma Plugin](https://img.shields.io/badge/Figma-Plugin-F24E1E?logo=figma)](https://www.figma.com/plugin-docs/)
[![Tests](https://img.shields.io/badge/Tests-212%20passing-brightgreen)](https://github.com/ahmedeltataw/Orchestrator-LTR-RTL-Mirror-Translate)
[![PRs Welcome](https://img.shields.io/badge/PRs-welcome-brightgreen)](CONTRIBUTING.md)

---

</div>

## ✨ Features

| Feature | Description |
|---------|-------------|
| 🔄 **Layout Mirroring** | Flip auto-layout, padding, alignment, constraints, and effects between LTR and RTL |
| 🤖 **AI Translation** | Auto-detect + translate text via Groq, Gemini, and NVIDIA with automatic fallback |
| 🧩 **Variant Components** | Create RTL component variants on the fly — non-destructive |
| ✏️ **Edit Original** | Modify original instances directly instead of creating clones |
| 🎯 **Independent Toggles** | "Translate Only" and "Mirror Only" modes for precise control |
| 💾 **Smart Cache** | Per-text dedup with persistent LRU cache — API called once per unique string |
| 🔤 **Font Mapping** | Map Arabic/English font pairs with automatic resolution |
| ⚡ **Async Processing** | Non-blocking batch processing with UI yield — handles large selections smoothly |

---

## 📥 Installation Guide (for Friends)

### Step 1: Download the Plugin

**Option A — From GitHub (recommended):**
```bash
git clone https://github.com/ahmedeltataw/Orchestrator-LTR-RTL-Mirror-Translate.git
cd Orchestrator-LTR-RTL-Mirror-Translate
npm install
npm run build
```

**Option B — Direct ZIP:**
1. Go to [GitHub Repo](https://github.com/ahmedeltataw/Orchestrator-LTR-RTL-Mirror-Translate)
2. Click **Code** → **Download ZIP**
3. Extract the ZIP
4. Open terminal in the extracted folder
5. Run:
   ```bash
   npm install
   npm run build
   ```

### Step 2: Add to Figma

1. Open **Figma** → go to **Menu** (top-left) → **Plugins** → **Manage Plugins**
2. Click **Create your own plugin** → **Link existing plugin**
3. **Browse** to the folder you built above — select the `manifest.json` file
4. The plugin should appear: **"Orchestrator — LTR ↔ RTL Mirror & Translate"**

> 💡 **Tip:** Pin the plugin by right-clicking it in the Plugins menu for quick access.

### Step 3: Configure & Use

1. In Figma, select any **text layer(s)**, **frame(s)**, or **instance(s)**
2. Go to **Plugins** → **Orchestrator — LTR ↔ RTL Mirror & Translate**
3. In the plugin window:
   - Choose your **direction**: `LTR → RTL` or `RTL → LTR`
   - Toggle options as needed (explained below)
   - Click **Execute**

### Step 4: First-Time Setup (API Keys)

The plugin uses AI translation via a **Cloudflare Workers proxy**:

1. **Open the plugin** settings by clicking the ⚙️ (gear) icon on the top-right
2. **Enter the proxy URL** and **API key** (ask the project maintainer for these)
3. The plugin will save these automatically via `figma.clientStorage`
4. You'll see a green **"Ready"** badge once connected

> 🔒 **Security:** API keys are stored locally in Figma's `clientStorage` — never hardcoded or sent to third parties directly. All translation requests go through the proxy.

---

## 🎮 Usage Guide

### Mode Toggles

| Toggle | What it Does | When to Use |
|--------|--------------|-------------|
| 🔄 **Mirror Only** | Only flip layout direction (no translation) | When you want to reverse layout without changing text |
| 🌐 **Translate Only** | Only translate text (no layout mirroring) | When you've already mirrored and only need text update |
| ✏️ **Edit Original** | Modify original instances directly | When you don't want duplicate clones |
| 🧩 **Variant Components** | Create RTL component variants automatically | Non-destructive — keeps original component intact |

### What Gets Mirrored

✅ **Auto-layout** direction (column/row)  
✅ **Padding** (left ↔ right swap)  
✅ **Alignment** (start ↔ end)  
✅ **Constraints** (min ↔ max)  
✅ **Item spacing**  
✅ **Child order** (reverse)  
✅ **Absolute position** children  
✅ **Overflow direction**  
✅ **Corner radius** (per-corner swap)  
✅ **Effects** (drop shadow offset)

### What Gets Translated

✅ **Text node characters** (via AI provider chain)  
✅ **Auto-detects source language** based on rendered text  
✅ **Per-text dedup** — same text in 50 nodes = 1 API call  
✅ **Fallback chain**: Groq → Gemini → NVIDIA Proxy → NVIDIA Direct

---

## 🖼️ Screenshots

<table>
  <tr>
    <th>RTL (Arabic) — Before</th>
    <th>LTR (English) — After</th>
  </tr>
  <tr>
    <td><img src="screenshots/before.png" alt="RTL Arabic interface before transformation" width="300"/></td>
    <td><img src="screenshots/after.png" alt="LTR English interface after transformation" width="300"/></td>
  </tr>
</table>

> The plugin reverses layout direction, flips auto-layout, mirrors constraints & effects, and translates all text content from Arabic → English (RTL → LTR) or vice versa.

---

## 🏗️ Project Architecture

```
📁 Orchestrator-LTR-RTL-Mirror-Translate/
│
├── 📂 src/
│   ├── 📂 plugin/               # Figma main thread code
│   │   ├── main.ts              # UI communication + orchestration
│   │   ├── services/
│   │   │   ├── ProxyClient.ts   # AI proxy client (Groq/Gemini/NVIDIA)
│   │   │   ├── TranslationApiService.ts  # Translation with fallback chain
│   │   │   ├── nvidia-direct.ts # Direct NVIDIA NIM fallback
│   │   │   ├── translation-cache.ts  # LRU cache with dedup
│   │   │   └── FontService.ts   # Font mapping resolution
│   │   └── utils/
│   │       ├── layoutMirror.ts  # Layout direction engine
│   │       ├── variantComponents.ts  # Component variant creation
│   │       ├── sceneTraversal.ts  # Async scene node walker
│   │       ├── nodeUtils.ts     # Node validation helpers
│   │       └── RateLimiter.ts   # API rate limiting
│   │
│   ├── 📂 ui/                   # Plugin UI (React)
│   │   ├── App.tsx              # Main UI component
│   │   └── components/          # UI components
│   │       ├── ActionButtons.tsx
│   │       ├── AdvancedOptions.tsx
│   │       ├── FontSettings.tsx
│   │       └── ...
│   │
│   └── 📂 shared/              # Shared types & utilities
│       ├── apiConfig.ts         # API endpoints
│       ├── prompts/             # AI system prompts
│       └── types/               # TypeScript types
│
├── 📂 worker/                   # Cloudflare Workers AI proxy
│   ├── src/index.ts             # Proxy middleware (Groq/Gemini/NVIDIA)
│   ├── wrangler.toml            # Wrangler configuration
│   └── src/types.ts             # Env types
│
├── 📂 tests/                    # Test suite (212+ tests)
├── 📂 assets/                   # Plugin icon
├── 📂 screenshots/              # Before/after examples
│
├── .env.example                 # Environment template
├── .gitignore
├── LICENSE (MIT)
├── manifest.json                # Figma plugin manifest
├── package.json
├── tsconfig.json
└── vite.config.ts
```

---

## 🔧 Translation Provider Chain

```
User Input
    │
    ▼
┌─────────────────────────────────────┐
│       Translation Cache (LRU)       │
│  Dedup + Skip-text detection        │
└─────────────┬───────────────────────┘
              │ (cache miss)
              ▼
┌─────────────────────────────────────┐
│  Tier 1: Groq API (fastest)        │
├─────────────────────────────────────┤
│  Tier 2: Gemini API (fallback)      │
├─────────────────────────────────────┤
│  Tier 3: NVIDIA NIM (via Proxy)     │
├─────────────────────────────────────┤
│  Tier 4: NVIDIA Direct (in-plugin)  │
└─────────────────────────────────────┘
              │
              ▼
        Translated Text
```

Each tier falls through automatically when rate-limited or unavailable. The cache layer ensures identical text strings are only translated once, regardless of how many nodes share them.

---

## 🚀 Deploying the AI Proxy (for maintainers)

If you're hosting your own AI proxy on Cloudflare Workers:

```bash
cd worker
npx wrangler secret put INTERNAL_SECRET    # Your chosen secret
npx wrangler secret put GROQ_API_KEY       # Groq API key
npx wrangler secret put GEMINI_API_KEY     # Google Gemini API key
npx wrangler secret put NVIDIA_API_KEY     # NVIDIA NIM API key
npx wrangler deploy
```

After deployment, share the **Worker URL** and **INTERNAL_SECRET** with plugin users so they can enter them in the plugin settings.

---

## 🧪 Running the Tests

```bash
# TypeScript type-check
npx tsc --noEmit

# Run all tests (212+ passing)
npx jest

# Run specific test file
npx jest layoutMirror

# Build production bundle
npm run build
```

---

## 🛠️ Tech Stack

| Category | Technology |
|----------|-----------|
| **Plugin Runtime** | Figma Plugin API |
| **Language** | TypeScript (97.7%) |
| **Build** | Vite + Webpack + Babel |
| **UI** | React 18 |
| **AI Providers** | Groq, Google Gemini, NVIDIA NIM |
| **Middleware** | Cloudflare Workers |
| **Testing** | Jest (212+ tests) |
| **Package Manager** | npm |

---

## 📄 License

This project is licensed under the **MIT License** — see the [LICENSE](LICENSE) file for details.

---

## 🤝 Contributing

PRs are welcome! If you find a bug or have a feature request:

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing`)
3. Commit your changes (`git commit -m 'Add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing`)
5. Open a Pull Request

Or just [open an issue](https://github.com/ahmedeltataw/Orchestrator-LTR-RTL-Mirror-Translate/issues)!

---

<div align="center">

**Made with ❤️ by [Ahmed Eltatawy](https://github.com/ahmedeltataw)**

</div>
