# Design: Frontend Visual Redesign (DESIGN.md)

## Context

MCSManager's frontend is a Vue 3 + Vite + Ant Design Vue 4 application using SCSS stylesheets (`frontend/src/assets/*.scss`), Pinia/VueUse global state (`useAppConfigStore.ts`), and panel-persisted layout settings (`__settings__.theme` in `layout.json`).

`DESIGN.md` specifies a gallery-white monochrome visual language (near-black ink `#141414` on `#ffffff` canvas in light mode; `#f5f5f5` on `#141414` in dark mode) structured by a 5-step ink ladder, `1px` hairlines, `10px`/`14px` radii, zero card/control shadows, borderless `--field` inputs, monochrome polarity-flipped primary buttons, and a deterministic glass appearance mode (`40%` fill coverage, `10px` backdrop blur, `78%` photo veil) backed by luminance-derived text/hairline contrast tokens.

## Goals / Non-Goals

**Goals:**
- Translate every visual token and surface rule in `DESIGN.md` into MCSManager's SCSS + Ant Design Vue `ConfigProvider` architecture.
- Add a pure, unit-tested `appearanceColors.ts` module that computes relative luminance, derives the contrast-safe palette, and computes glass fill percentages using the exact `DESIGN.md §6.4 / §9.2` formulas.
- Provide administrator-facing appearance controls (page color, panel color, fill coverage slider, glass blur slider, live preview, save, reset) in `Settings.vue`, persisted in `__settings__.theme`.
- Keep MCSManager's existing layout grid, Ant Design Vue components, xterm terminal, CodeMirror/Monaco editors, and all functional routes intact.

**Non-Goals:**
- Rewriting MCSManager from Vue 3 + Ant Design Vue to Next.js / Tailwind or replacing the dashboard layout with a 3-column chat shell.
- Adding per-user backend appearance endpoints (MCSManager already stores panel-wide theme settings in `__settings__.theme` via `/api/overview/layout`).
- Bundling self-hosted font binary files (the user chose Google Fonts CDN for `Inter` and `JetBrains Mono` with offline system fallback).

## Decisions

### 1. Design Token Architecture (`variables.scss` + `variables-dark.scss` + `base.scss`)
- Define all `DESIGN.md` tokens (`--canvas`, `--surface-base`, `--canvas-soft`, `--field`, `--field-strong`, `--block-soft`, `--hairline`, `--hairline-soft`, `--ink`, `--ink-soft`, `--text-muted`, `--text-faint`, `--primary`, `--on-primary`, `--danger`, `--presence-*`, `--chart-1..5`, `--scrim`, `--overlay-pill`, `--on-overlay`, `--radius-sm: 10px`, `--radius-md: 14px`, `--control-radius: 10px`, `--radius-pill: 9999px`, `--shadow-modal`, `--scrollbar-thumb`, `--scrollbar-thumb-hover`, `--surface-cover: 40%`, `--glass-blur: 10px`).
- Map legacy MCSManager CSS variables (`--background-color`, `--background-color-white`, `--text-color`, `--card-border-color`, `--app-header-bg`, `--app-header-text-color`, `--bottom-nav-background-color`, `--login-panel-bg`, `--color-primary`, `--color-danger`, etc.) to the new token ladder so existing widgets inherit the redesign automatically without breaking component styles.
- Keep `--color-gray-*` and semantic Ant palette variables available for legacy references, aligned to the monochrome neutral steps where appropriate.

### 2. Luminance-Derived Appearance Engine (`frontend/src/tools/appearanceColors.ts`)
- Pure TypeScript module with zero DOM side effects for easy unit testing:
  - `isValidHexColor(value: string): boolean` — strict `/^#[0-9a-fA-F]{6}$/` validation.
  - `clampSurfaceCover(value: unknown, fallback = 40): number` — integer in `[0, 100]`.
  - `clampGlassBlur(value: unknown, fallback = 10): number` — integer in `[0, 32]`.
  - `relativeLuminance(hex: string): number` — WCAG sRGB relative luminance.
  - `deriveAppearancePalette(input: AppearanceConfig, isDarkFallback: boolean)` — returns `{ isDark, colorScheme, vars }`:
    - When `panelColor` or `pageColor` is custom, determines `isDark = relativeLuminance(effectivePanel) < 0.179` (per `DESIGN.md §9.2`).
    - Derives denser contrast tokens when custom colors or background image glass mode are active (`#2f2f2f` / `#414141` / `#626262` / `#d6d6d6` / `#eaeaea` for light; `#dbdbdb` / `#cacaca` / `#aaaaaa` / `#3a3a3a` / `#272727` for dark — or mixed relative to custom panel color).
    - Computes glass fill coverage percentages using `DESIGN.md §6.4`:
      - `panelPct = cover * 0.64`
      - `fieldPct = Math.max(30, cover) * 0.64`
      - `fieldStrongPct = Math.min(100, cover + 15) * 0.64`
      - `blockSoftPct = Math.max(20, cover - 12) * 0.64`
    - Emits CSS `color-mix(in srgb, <panel> <pct>%, transparent)` when glass mode is active (background image present and `glassBlur > 0` or `surfaceCover < 100`).

### 3. Glass Mode & Photo Veil (`useAppConfigStore.ts` + `bg-extend-theme.scss`)
- When `backgroundImage` is set:
  - Apply `body` background as `radial-gradient(circle at 12% 10%, rgba(20,20,20,0.07), transparent 45%), radial-gradient(circle at 88% 90%, rgba(20,20,20,0.06), transparent 45%), linear-gradient(color-mix(in srgb, var(--canvas) 78%, transparent), color-mix(in srgb, var(--canvas) 78%, transparent)), url(...)` (using RGBA veil fallback computed from `--canvas` hex so it works identically in all browsers and tests).
  - Set `data-glass="true"` / `data-bg-image="true"` on `document.documentElement` (in addition to `app-light-extend-theme` / `app-dark-extend-theme` for backward compatibility with existing tests and classes).
  - `bg-extend-theme.scss` applies `backdrop-filter: blur(var(--glass-blur, 10px))` and the derived `--canvas-soft`, `--field`, `--field-strong`, `--block-soft` fills to cards, tables, modals, menus, inputs, and buttons.

### 4. Ant Design Vue Theme & Component Overrides
- In `useAppConfigStore.ts`, reactively update `theme.algorithm` and `theme.token`:
  - `colorPrimary`: `#141414` (light) / `#f5f5f5` (dark)
  - `colorError`: `#b3261e` (light) / `#e5726a` (dark)
  - `colorBgBase` / `colorBgContainer` / `colorBgElevated` / `colorText` / `colorTextSecondary` / `colorBorder` / `colorBorderSecondary` aligned to the active derived palette
  - `borderRadius: 10`, `borderRadiusLG: 14`, `borderRadiusSM: 8`
  - `fontFamily` matching `DESIGN.md` UI sans stack, `fontFamilyCode` matching mono stack
  - `boxShadow: "none"`, `boxShadowSecondary: "0 24px 64px -24px rgb(20 20 20 / 24%)"`
- In `global.scss`, add focused AntDV overrides:
  - Primary button text color (`--on-primary`) so white-on-black in light mode and black-on-white in dark mode stays high contrast.
  - Danger button as outline with `--danger` text and `danger/10` hover (instead of solid red slab).
  - Borderless `--field` inputs/selects raising to `--field-strong` on hover and `:focus-visible`, with `outline: none` and `box-shadow: none`.
  - Flat `--scrim` on `.ant-modal-mask` and `.ant-drawer-mask` (removing `backdrop-filter: blur(4px)` on scrim per `DESIGN.md §6.3`).
  - Rounded `14px` sheets on modals, drawers, dropdowns, popovers with `--shadow-modal` and `1px solid var(--hairline-soft)`.

### 5. Navigation Chrome, Charts & Loading Screen
- `AppHeader.vue`: Replace `side.png` and dark translucent bar with `--canvas-soft`, `1px solid var(--hairline)` bottom border, `--ink` / `--text-muted` text, `10px` nav buttons with `ink/5` hover and `ink/8` active state, and `120ms` transitions.
- `AppSidebarMenu.vue`: Replace `side.png`, wobbling logo animation, and hover width expansion with a calm `--canvas-soft` panel, `1px solid var(--hairline)` right border, `10px` items with `ink/5` hover and `ink/8` active state.
- `AppBottomNav.vue`: Use `--canvas-soft`, `14px` sheet radius, `--shadow-modal`, flat `--scrim`, and `120ms`/`140ms` ease-out transitions.
- `CardPanel.vue` & `InnerCard.vue`: Remove `.global-card-container-shadow` elevation and hover gradients; use `1px solid var(--hairline-soft)` / `--hairline`, `10px` / `14px` radius, and ink-wash hover (`bg-ink/4` or `--field`).
- `useOverviewChart.ts`: Read `--chart-1`, `--text-muted`, `--hairline`, `--canvas-soft`, `--ink` from computed styles instead of hardcoded blue `rgba(67, 145, 250, ...)`.
- `frontend/index.html`: Add Google Fonts `<link>` for `Inter` (300..700) and `JetBrains Mono` (400..600), and update `#before-app-mounted` loading screen to `#ffffff`/`#141414` monochrome palette with monochrome reload button.

### 6. Shared Contract & Persistence (`common/global.d.ts` + `panel/src/app/service/frontend_layout.ts`)
- Extend `IPageLayoutConfig["theme"]` with optional fields:
  ```ts
  pageColor?: string;
  panelColor?: string;
  surfaceCover?: number;
  glassBlur?: number;
  ```
- Include default values (`pageColor: ""`, `panelColor: ""`, `surfaceCover: 40`, `glassBlur: 10`) in `getDefaultFrontendLayoutConfig()` in `panel/src/app/service/frontend_layout.ts`.
- Sanitize `theme` appearance fields inside `setFrontendLayoutConfig()` so invalid hex colors are stripped to `""` and `surfaceCover` / `glassBlur` are clamped to `[0, 100]` / `[0, 32]` before writing `layout.json`.

## Risks / Trade-offs

- **Ant Design Vue primary button contrast in dark mode**: With `colorPrimary: "#f5f5f5"` in dark mode, AntDV's default white text on primary buttons would become invisible unless `colorTextLightSolid: "#141414"` (and CSS `.ant-btn-primary` color `var(--on-primary)`) is explicitly set. We will set both the AntDV token and CSS rule, and cover it in tests.
- **Offline / intranet deployments**: Google Fonts `<link>` requests may time out or fail in air-gapped environments. Using standard `<link rel="stylesheet" ...>` with `display=swap` ensures zero render blocking and instant fallback to `'Google Sans', ui-sans-serif, system-ui, ...` and CJK system fonts.
- **Existing tests asserting `backgroundImage` CSS**: `frontend/src/stores/__test__/useAppConfigStore.test.ts` inspects `document.body.style.backgroundImage`. We will update those assertions to match the new 78% photo veil + radial gradient format while keeping all responsive desktop/phone selection tests passing.
