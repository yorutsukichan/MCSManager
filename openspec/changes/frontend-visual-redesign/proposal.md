# Proposal

## Why

MCSManager's frontend currently mixes Ant Design's default blue accent palette, multi-layered box shadows, dark-only top/side navigation chrome (`rgba(12,12,12,0.8)` and `side.png`), inconsistent radii (`6px`/`8px`/`16px`), and ad-hoc 3px blurred background overrides. The project now has a concrete visual design specification in `DESIGN.md` defining a gallery-white monochrome ink-ladder design language with a deterministic glass appearance mode (40% fill coverage, 10px backdrop blur, 78% photo veil) and user-customizable page/panel appearance controls. Applying `DESIGN.md` across the frontend will unify visual hierarchy, contrast, legibility over background photos, typography, and motion while preserving MCSManager's existing functional layout and workflows.

## What Changes

- **Design Token & Monochrome Theme Layer**: Introduce the `DESIGN.md` CSS custom property ladder (`--canvas`, `--surface-base`, `--canvas-soft`, `--field`, `--field-strong`, `--block-soft`, `--hairline`, `--hairline-soft`, `--ink`, `--ink-soft`, `--text-muted`, `--text-faint`, `--primary`, `--on-primary`, `--danger`, `--presence-*`, `--chart-1..5`, `--scrim`, `--overlay-pill`, `--on-overlay`, radii, spacing, motion, and modal shadow) for both light and dark themes, and map Ant Design Vue `ConfigProvider` tokens to monochrome polarity-flip primaries (`#141414` / `#f5f5f5`), `10px` control radius, `14px` sheet/modal radius, and zero card/button shadows.
- **Typography & Google Fonts Loading**: Load `Inter` and `JetBrains Mono` via Google Fonts in `frontend/index.html` with graceful offline fallback to the `DESIGN.md` UI sans (`'Google Sans', 'Inter', ...`, CJK system stack) and monospace stacks, `1.6` body line-height, and updated loading screen styling.
- **Shadow-Free Hairline Surfaces & Controls**: Update `CardPanel`, `InnerCard`, Ant Design Vue overrides (`Button`, `Input`, `Select`, `Table`, `Modal`, `Drawer`, `Dropdown`, `Menu`, `Popover`, `Tabs`, `Checkbox`, `Switch`, `Tag`), scrollbars, focus/touch feedback (`outline: none` + `--field-strong` focus fill, coarse-pointer press feedback), and reduced-motion safeguards (`0.01ms !important`).
- **Navigation Chrome & Data Visualizations**: Redesign `AppHeader`, `AppSidebarMenu`, `AppBottomNav`, `Breadcrumbs`, `LoginCard`, and ECharts defaults (`useOverviewChart.ts`) to use the monochrome ink-ladder surfaces, `1px` hairlines, `ink/8` active states, and `--chart-1..5` palette instead of dark/blue gradients or `side.png`.
- **Glass Background Mode & Custom Appearance Engine**: Implement `frontend/src/tools/appearanceColors.ts` (luminance-based palette derivation, 78% photo veil + fixed radial ink gradients, and coverage/blur clamp formulas defaulting to `40%` coverage and `10px` blur) integrated with `useAppConfigStore.ts` and `bg-extend-theme.scss`.
- **Appearance Customization Settings & Persistence**: Extend `IPageLayoutConfig["theme"]` (in `common/global.d.ts` and `panel/src/app/service/frontend_layout.ts`) with optional validated appearance settings (`pageColor`, `panelColor`, `surfaceCover`, `glassBlur`), add live-preview + save/reset controls in `Settings.vue` (with i18n keys in `languages/en_US.json` and `languages/zh_CN.json`), and preserve backward compatibility with existing `layout.json` files.

## Capabilities

### New Capabilities

- `frontend-visual-system`: Gallery-white monochrome ink-ladder visual system, typography, shadow-free hairline component surfaces, glass background rendering, and administrator-configurable appearance controls (page colour, panel colour, fill coverage, and glass blur) with luminance-derived contrast tokens.

### Modified Capabilities

- `internationalized-user-facing-text`: Add English and Simplified Chinese strings for the new appearance customization controls in `Settings.vue`.

## Impact

- **Frontend**: `frontend/index.html`, `frontend/src/assets/{base,variables,variables-dark,bg-extend-theme,global,tools}.scss`, `frontend/src/tools/appearanceColors.ts` (new), `frontend/src/stores/useAppConfigStore.ts`, `frontend/src/components/{AppConfigProvider,CardPanel,InnerCard,AppHeader,AppSidebarMenu,AppBottomNav,Breadcrumbs}.vue`, `frontend/src/hooks/useOverviewChart.ts`, `frontend/src/widgets/{Settings,LoginCard}.vue`, and unit tests.
- **Shared Contract**: Optional appearance fields on `IPageLayoutConfig["theme"]` in `common/global.d.ts`.
- **Panel**: Default layout theme fields and input sanitization/validation on layout persistence in `panel/src/app/service/frontend_layout.ts` and `panel/src/__test__/frontend_layout.test.ts`.
- **Languages**: `languages/en_US.json` and `languages/zh_CN.json`.
- **Verification**: `frontend` type-check, lint, and vitest suite; `common`, `daemon`, and `panel` tests/builds for the shared `common/global.d.ts` contract; no new npm dependencies or daemon protocol changes.
