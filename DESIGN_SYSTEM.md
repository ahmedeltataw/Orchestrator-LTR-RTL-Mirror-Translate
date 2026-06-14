# Design System — Ltr ↔ Rtl Figma Plugin

> تم استخراج هذا التوثيق مباشرة من ملفات المشروع (`globals.css`، ومكونات React، وإعدادات Tailwind v4).

---

## 1. Design Tokens

### 1.1 Colors

#### Base / Background

| Token | Value | Usage |
|-------|-------|-------|
| `body background` | `#020617` (slate-950) | Page / app background |
| `body text` | `#e2e8f0` (slate-200) | Default text color |

#### Glass Morphism

| Token | CSS Variable | Value | Usage |
|-------|-------------|-------|-------|
| Glass BG | `--color-glass-bg` | `rgba(15, 23, 42, 0.6)` | Glass card backgrounds |
| Glass Border | `--color-glass-border` | `rgba(255, 255, 255, 0.08)` | Glass card borders |
| Glass Hover | `--color-glass-hover` | `rgba(255, 255, 255, 0.12)` | Hover state on glass elements |

#### Accent / Semantic

| Token | CSS Variable | Value | Usage |
|-------|-------------|-------|-------|
| Blue (Primary) | `--color-accent-blue` | `#0d99ff` | Primary actions, links, switch checked state |
| Purple | `--color-accent-purple` | `#7c3aed` | Secondary accent, progress gradients |
| Green | `--color-accent-green` | `#059669` | Secondary button variant |
| Success | `--color-accent-success` | `#34d399` | Success states, quality score ≥80 |
| Error | `--color-accent-error` | `#ef4444` | Error states, quality score <50 |
| Warning | `--color-accent-warning` | `#fbbf24` | Warning states, quality score 50–79 |

#### Action Button Active States

| Context | Background | Shadow |
|---------|-----------|--------|
| LTR active | `bg-blue-600` | `rgba(59,130,246,0.5)` |
| RTL active | `bg-teal-600` | `rgba(13,148,136,0.5)` |

---

### 1.2 Typography

| Property | Value | Context |
|----------|-------|---------|
| Font Family | `'Inter', -apple-system, BlinkMacSystemFont, sans-serif` | Body / global |
| Body Size | `14px` (text-sm) | Default |
| Small / Label | `12px` (text-xs) | Labels, selects, status |
| X-Small | `10px` (text-[10px]) | Status text, timestamps, counters |
| Base (lg) | `16px` (text-base) | Large buttons |
| Font Weight Semibold | `600` | Button text, titles |
| Line Height | `leading-tight` / `leading-relaxed` | Status bar / issue messages |
| Tabular Numerals | `tabular-nums` | Progress counters |
| Font Smoothing | `antialiased` (WebKit) / `grayscale` (moz) | Body |

### 1.3 Spacing & Sizing

| Token / Class | Value | Usage |
|---------------|-------|-------|
| `--radius` | `16px` | Default border radius |
| `rounded-xl` | `12px` | Action toolbar, GlassCard, StatusBar, Select trigger |
| `rounded-2xl` | `16px` | GlassCard, Toast notifications |
| `rounded-lg` | `8px` | Select items, buttons (size sm), issue items |
| `rounded-full` | `9999px` | Status dot, Switch thumb, scrollbar thumb |
| `p-3` | `12px` | Default card padding |
| `p-2.5` | `10px` | Header row, Smart Protection row |
| `p-2` | `8px` | Console panel |
| `p-1` | `4px` | Action toolbar inner, Select viewport |
| `gap-2` | `8px` | Default flex gap |
| `gap-1.5` | `6px` | Compact flex gap (issues, action buttons) |
| `space-y-3` | `12px` | Vertical stack spacing |
| `space-y-2` | `8px` | Font settings form groups |
| `space-y-1` | `4px` | Issue list |

### 1.4 Shadows

| Token | Value | Usage |
|-------|-------|-------|
| `shadow-2xl` | Default Tailwind | All cards, panels, toasts |
| `shadow-lg` | Default Tailwind | Buttons (default, destructive, secondary) |
| `shadow-accent-blue/20` | Custom | Default / link button glow |
| `shadow-accent-error/20` | Custom | Destructive button glow |
| `shadow-accent-green/20` | Custom | Secondary button glow |

### 1.5 Animation & Transition

| Token | Value | Usage |
|-------|-------|-------|
| `duration-200` | `200ms` | Quick hovers, console toggle |
| `duration-300` | `300ms` | Standard transitions (buttons, cards, toast) |
| `ease-in-out` | Standard | Most transitions |
| `ease-out` | Standard | Framer Motion entry animations |
| `spring (stiffness: 380, damping: 30)` | Custom | LTR/RTL active indicator |
| `@keyframes fade-in` | `0→1 opacity, -4px→0 translateY` | Generic entrance |
| `@keyframes slide-in-top` | `0→1 opacity, -12px→0 translateY, 0.95→1 scale` | Toast / panel slide-in |

---

## 2. Component Inventory

### 2.1 Primitives (Radix UI)

| Component | Source | Radix Package | Features |
|-----------|--------|---------------|----------|
| `Button` | `ui/button.tsx` | `@radix-ui/react-slot` | 7 variants, 4 sizes, `asChild` support |
| `Switch` | `ui/switch.tsx` | `@radix-ui/react-switch` | `role="switch"`, `aria-checked`, keyboard toggle |
| `Select` | `ui/select.tsx` | `@radix-ui/react-select` | Listbox, arrow nav, typeahead, portal |
| `ScrollArea` | `ui/scroll-area.tsx` | `@radix-ui/react-scroll-area` | Custom scrollbar, touch support |
| `Collapsible` | `ui/collapsible.tsx` | `@radix-ui/react-collapsible` | Expand/collapse with `aria-expanded` |
| `Toast` | `ui/toast.tsx` | `@radix-ui/react-toast` | 4 variants, swipe dismiss, auto-dismiss |

### 2.2 Button Variants

| Variant | Class Composition | Usage |
|---------|-------------------|-------|
| `default` | `bg-accent-blue text-white hover:opacity-85 shadow-lg shadow-accent-blue/20` | Primary CTA |
| `destructive` | `bg-accent-error text-white hover:opacity-85 shadow-lg shadow-accent-error/20` | Destructive actions |
| `outline` | `border border-glass-border bg-glass-bg text-slate-100 hover:bg-glass-hover` | Secondary actions |
| `secondary` | `bg-accent-green text-white hover:opacity-85 shadow-lg shadow-accent-green/20` | Alternative positive |
| `ghost` | `text-slate-400 hover:text-slate-100 hover:bg-glass-hover` | Minimal, settings trigger |
| `link` | `text-accent-blue underline-offset-4 hover:underline` | Inline link style |
| `gradient` | `relative gradient-border bg-glass-bg text-slate-100 hover:bg-glass-hover` | Special chrome |

### 2.3 Button Sizes

| Size | Classes | Usage |
|------|---------|-------|
| `default` | `h-10 px-4 py-2 text-sm` | Standard buttons |
| `sm` | `h-8 px-3 text-xs` | Compact (Font Settings trigger, Save) |
| `lg` | `h-12 px-6 text-base` | Large buttons |
| `icon` | `h-10 w-10` | Icon-only buttons |

### 2.4 Composed Components

| Component | File | Sub-components Used | Description |
|-----------|------|-------------------|-------------|
| `GlassCard` | `GlassCard.tsx` | — | Reusable glass container with `bg-glass-bg backdrop-blur-xl border border-glass-border shadow-2xl rounded-2xl p-3` |
| `ActionButtons` | `ActionButtons.tsx` | `motion` (Framer Motion) | 3-button toolbar: Auto, LTR, RTL + Stop button during loading |
| `StatusBar` | `StatusBar.tsx` | `motion` (Framer Motion) | Animated status text + dual progress bars |
| `FontSettings` | `FontSettings.tsx` | `Collapsible`, `Select`, `Button` | Collapsible panel with Arabic/English font selectors |
| `QualityPanel` | `QualityPanel.tsx` | `Collapsible`, `motion` | Score badge + progress bar + up to 4 issues |
| `ToastArea` | `ToastArea.tsx` | `Toast` (all sub-components) | Centered sticky toast stack |
| `App` | `App.tsx` | All of the above + `ScrollArea`, `Switch` | Main plugin UI orchestrator |

### 2.5 Layout Structure

```
div.h-screen.w-screen.overflow-hidden.bg-slate-950
 └── ScrollArea
      └── div.p-3.space-y-3
           ├── GlassCard (Header: title + dot + count + badge)
           ├── StatusBar
           ├── ActionButtons
           ├── FontSettings (Collapsible)
           ├── QualityPanel (Collapsible, conditional)
           ├── Smart Protection row (Switch)
           └── Console (toggle + AnimatePresence)
```

### 2.6 Icons (lucide-react)

| Icon | Component |
|------|-----------|
| `RotateCw` | Auto-detect spinner |
| `Square` | Stop button |
| `Bug` | Console toggle |
| `ChevronDown` | Expand indicators, rotate animation |
| `Settings2` | Font Settings trigger |
| `CheckCircle2` | Toast success |
| `XCircle` | Toast error |
| `AlertTriangle` | Toast warning, QualityPanel (error/warning) |
| `Info` | Toast default, QualityPanel (info) |
| `Check` | Select item indicator |
| `X` | Toast close |

---

## 3. Accessibility Rules (A11y)

### 3.1 Radix UI Built-in Accessibility

All Radix UI primitives handle keyboard navigation, focus management, and ARIA attributes internally:

| Primitive | ARIA / Keyboard Behavior |
|-----------|--------------------------|
| `Switch` | `role="switch"`, `aria-checked`, Space/Enter toggle |
| `Select` | `role="listbox"`, `aria-expanded`, arrow-key navigation, typeahead search, screen-reader announcements via `aria-live` |
| `Collapsible` | `aria-expanded`, `aria-controls` linking trigger to content, keyboard toggle |
| `ScrollArea` | Keyboard scroll support (arrow keys, PgUp/PgDn), touch-interactive scrollbar |
| `Toast` | `role="alert"`, `aria-live` assertive region for screen readers, focus trap on action buttons, auto-dismiss with `aria-atomic` |
| `Slot` (asChild) | Enables accessibility props forwarding from parent to child element |

### 3.2 Keyboard Focus Indicators

Applied in `button.tsx` and `switch.tsx`:

```css
focus-visible:outline-none
focus-visible:ring-2
focus-visible:ring-slate-400
focus-visible:ring-offset-2
focus-visible:ring-offset-slate-900
```

Also on `ToastAction`:

```css
focus:outline-none focus:ring-2 focus:ring-slate-400
```

And `ToastClose`:

```css
focus:opacity-100 focus:outline-none focus:ring-2
```

### 3.3 Disabled States

| Pattern | Implementation |
|---------|---------------|
| Buttons | `disabled:pointer-events-none disabled:opacity-50` |
| Switch | `disabled:cursor-not-allowed disabled:opacity-50` |
| Select Item | `data-[disabled]:pointer-events-none data-[disabled]:opacity-50` |
| Action Buttons | `disabled:opacity-40 disabled:cursor-not-allowed disabled:active:scale-100` |

### 3.4 Reduced Motion

Framer Motion animations are used throughout (fade, slide, spring). The app currently does not implement `prefers-reduced-motion` media queries — this is a gap to address.

### 3.5 Color Contrast Notes

| Pair | Foreground | Background | Notes |
|------|-----------|------------|-------|
| Body text | `#e2e8f0` (slate-200) | `#020617` (slate-950) | High contrast light-on-dark |
| Glass text | `#e2e8f0` | `rgba(15,23,42,0.6)` | May need contrast testing on varied backdrops |
| Muted text | `#64748b` (slate-400 / `text-slate-400`) | `#020617` | Used for labels, secondary info |
| Dim text | `#475569` (slate-500 / `text-slate-500`) | `#020617` | Console logs, item counts |
| Accent blue | `#0d99ff` | `#020617` | Sufficient contrast ratio |
| Success | `#34d399` | `#020617` | Sufficient contrast ratio |
| Error | `#ef4444` | `#020617` | Sufficient contrast ratio |

### 3.6 Title Attributes for Context

- Smart Protection toggle has a `title` attribute explaining its state (enabled/disabled) as an accessibility fallback.

---

## 4. Key Technologies

| Technology | Version / Package | Role |
|-----------|------------------|------|
| React | ^19.0.0 | UI framework |
| TypeScript | ^5.7.0 | Type safety |
| Tailwind CSS | ^4.3.0 | Utility-first CSS (CSS-first config) |
| Framer Motion | ^12.0.0 | Animations |
| Radix UI | Multiple packages | Accessible headless primitives |
| class-variance-authority | ^0.7.0 | Variant management (Button, Toast) |
| clsx + tailwind-merge | Latest | Class merging (`cn()` utility) |
| lucide-react | Latest | Icon library |
| Vite | ^6.0.0 | Build tool |

---

## 5. CSS Architecture Note

Tailwind v4 uses **CSS-first configuration** — no `tailwind.config.js`. All custom tokens live in the `@theme` block of `globals.css`:

```css
@theme {
  --color-glass-bg: rgba(15, 23, 42, 0.6);
  --color-glass-border: rgba(255, 255, 255, 0.08);
  --color-glass-hover: rgba(255, 255, 255, 0.12);
  --color-accent-blue: #0d99ff;
  --color-accent-purple: #7c3aed;
  --color-accent-green: #059669;
  --color-accent-success: #34d399;
  --color-accent-error: #ef4444;
  --color-accent-warning: #fbbf24;
  --radius: 16px;
}
```

Custom utility `@utility scrollbar-thin` and keyframes `fade-in` / `slide-in-top` are also defined globally.
