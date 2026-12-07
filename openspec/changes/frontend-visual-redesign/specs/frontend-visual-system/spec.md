# Frontend Visual System Specification

## ADDED Requirements

### Requirement: Monochrome Ink-Ladder Theme Tokens
The frontend SHALL define and apply the monochrome ink-ladder CSS custom properties from `DESIGN.md` for both light and dark modes, replacing blue brand accents with polarity-flipped monochrome primary controls.

#### Scenario: Light and dark default palette
- **WHEN** the application renders in light mode without custom appearance colors
- **THEN** the root surface tokens SHALL resolve to `--canvas: #ffffff`, `--surface-base: #f3f3f3`, `--canvas-soft: var(--surface-base)`, `--field: #f0f0f0`, `--field-strong: #e4e4e4`, `--block-soft: #ececec`, `--hairline: #e0e0e0`, `--hairline-soft: #f0f0f0`, `--ink: #141414`, `--ink-soft: #262626`, `--text-muted: #707070`, `--text-faint: #adadad`, `--primary: #141414`, `--on-primary: #ffffff`, and `--danger: #b3261e`
- **AND** when rendered in dark mode without custom appearance colors, the tokens SHALL resolve to `--canvas: #141414`, `--surface-base: #1e1e1e`, `--field: #232323`, `--field-strong: #2e2e2e`, `--block-soft: #282828`, `--hairline: #333333`, `--hairline-soft: #232323`, `--ink: #f5f5f5`, `--ink-soft: #e6e6e6`, `--text-muted: #a3a3a3`, `--text-faint: #6f6f6f`, `--primary: #f5f5f5`, `--on-primary: #141414`, and `--danger: #e5726a`.

#### Scenario: Ant Design Vue theme synchronization
- **WHEN** `AppConfigProvider` configures Ant Design Vue
- **THEN** `themeConfig.token` SHALL bind `colorPrimary` to the active monochrome `--primary` value, `colorError` to `--danger`, `borderRadius` to `10`, `borderRadiusLG` to `14`, and disable decorative drop shadows on cards and buttons.

#### Scenario: Semantic and chart color rationing
- **WHEN** status indicators, destructive actions, or overview charts render
- **THEN** destructive emphasis SHALL use `--danger`, status indicators SHALL use `--presence-online` / `--presence-idle` / `--presence-dnd` / `--presence-offline`, and ECharts series SHALL use `--chart-1` through `--chart-5` instead of hardcoded blue gradients.

### Requirement: Typography and Offline-Safe Webfont Loading
The frontend SHALL load `Inter` and `JetBrains Mono` from Google Fonts and apply the `DESIGN.md` font stacks and line-height defaults while remaining fully usable when offline.

#### Scenario: Webfont declaration and CJK fallback
- **WHEN** `frontend/index.html` loads
- **THEN** it SHALL include non-blocking Google Fonts stylesheet links for `Inter` and `JetBrains Mono`
- **AND** the UI font stack SHALL declare `'Google Sans', 'Inter', ui-sans-serif, system-ui, -apple-system, 'Helvetica Neue', Arial, 'Noto Sans TC', 'PingFang TC', 'Microsoft JhengHei', sans-serif` with body `line-height: 1.6`
- **AND** code/terminal/monospace surfaces SHALL use `'JetBrains Mono', ui-monospace, SFMono-Regular, 'SF Mono', Menlo, Consolas, 'Noto Sans TC', 'PingFang TC', 'Microsoft JhengHei', monospace`.

### Requirement: Shadow-Free Hairline Surfaces, Geometry, and Interaction Feedback
The frontend SHALL establish hierarchy through fill steps and `1px` hairlines rather than card shadows, enforce `10px`/`14px` radii, and apply `DESIGN.md` interaction and motion rules.

#### Scenario: Cards, panels, and floating overlays
- **WHEN** `CardPanel`, `InnerCard`, navigation chrome, or form controls render
- **THEN** they SHALL have no box shadow at rest or hover and SHALL use `1px` `--hairline` / `--hairline-soft` borders and `10px` (`--radius-sm` / `--control-radius`) or `14px` (`--radius-md`) radii
- **AND** only floating overlays (modals, drawers, dropdown menus, popovers) SHALL elevate with `--shadow-modal` (`0 24px 64px -24px rgb(20 20 20 / 24%)`) over a flat `--scrim` backdrop without backdrop blur on the scrim.

#### Scenario: Focus, touch, scrollbars, and reduced motion
- **WHEN** users interact via keyboard, pointer, or touch
- **THEN** focus outlines SHALL be suppressed globally (`outline: none`) while inputs/textareas/selects indicate hover and `:focus-visible` via `--field-strong` fill
- **AND** coarse-pointer touch targets SHALL apply subtle `scale(0.97)` + `opacity: 0.82` press feedback over `120ms ease-out`
- **AND** scrollbars SHALL render at `6px` with pill-shaped `--scrollbar-thumb` handles
- **AND** `prefers-reduced-motion: reduce` SHALL clamp animation and transition durations to `0.01ms !important`.

### Requirement: Navigation Chrome Monochrome Redesign
The top header (`AppHeader`), left sidebar (`AppSidebarMenu`), mobile floating navigation (`AppBottomNav`), and breadcrumbs SHALL adopt the monochrome panel aesthetic.

#### Scenario: Header and sidebar appearance
- **WHEN** `AppHeader` or `AppSidebarMenu` renders in light or dark mode
- **THEN** it SHALL paint with `--canvas-soft` and `--hairline` borders (without `side.png` or hardcoded dark-only backgrounds in light mode)
- **AND** navigation items SHALL use `10px` control radius, `ink/5` hover wash, and `ink/8` + `--ink` active state without blue/green/orange hover highlights.

### Requirement: Glass Background Mode and Luminance-Derived Custom Appearance
When a background image or custom appearance colors are configured, the frontend SHALL derive a contrast-safe monochrome text and hairline ladder from the panel color's luminance and apply the `DESIGN.md` glass surface formulas.

#### Scenario: Default glass mode with background image
- **WHEN** a background image is active (`backgroundImage` or phone `pBgUrl`) with default appearance parameters (`surfaceCover: 40`, `glassBlur: 10`)
- **THEN** `body` SHALL render the photo beneath a `78%` `--canvas` photo veil plus subtle radial ink gradients (`7%` / `6%`)
- **AND** filled panel/field surfaces SHALL apply `backdrop-filter: blur(10px)` with derived translucencies (`panel` and `field` at `cover * 0.64` = `25.6%`, `field-strong` at `min(100, cover + 15) * 0.64` = `35.2%`, `block-soft` at `max(20, cover - 12) * 0.64` = `17.92%`).

#### Scenario: Luminance-derived contrast ladder for custom colors
- **WHEN** custom `pageColor` or `panelColor` hex values are set
- **THEN** `deriveAppearanceColors()` SHALL compute relative luminance of the panel color against threshold `0.179` to determine light vs dark text polarity and derive `--ink`, `--ink-soft`, `--text-muted`, `--text-faint`, `--hairline`, `--hairline-soft`, `--primary`, `--on-primary`, and `--danger`
- **AND** Ant Design Vue's algorithm (default vs dark) and `color-scheme` SHALL align with the derived polarity so text and controls remain legible regardless of the stored light/dark toggle.

### Requirement: Administrator Appearance Customization Controls and Persistence
Administrators SHALL be able to configure, live-preview, save, and reset page colour, panel colour, glass fill coverage, and glass backdrop blur from the Settings view, persisted in `__settings__.theme`.

#### Scenario: Live preview and persistence in Settings
- **WHEN** an administrator edits `pageColor`, `panelColor`, `surfaceCover` (`0`–`100`), or `glassBlur` (`0`–`32`) in `Settings.vue`
- **THEN** changes SHALL preview immediately on the page without mutating persisted layout config until Save is clicked
- **AND** clicking Save SHALL persist validated values into `__settings__.theme` via the existing layout config API
- **AND** clicking Reset SHALL restore default appearance values (`pageColor: ""`, `panelColor: ""`, `surfaceCover: 40`, `glassBlur: 10`).

#### Scenario: Input validation and backward compatibility
- **WHEN** panel or frontend loads or saves a `layout.json` configuration
- **THEN** missing appearance fields in legacy `layout.json` files SHALL default cleanly (`pageColor: ""`, `panelColor: ""`, `surfaceCover: 40`, `glassBlur: 10`)
- **AND** invalid color strings (not matching `^#[0-9a-fA-F]{6}$`) SHALL be ignored/rejected and numeric values SHALL be clamped (`surfaceCover` in `[0, 100]`, `glassBlur` in `[0, 32]`) to prevent CSS injection or broken layouts.
