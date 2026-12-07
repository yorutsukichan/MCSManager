# Tasks

## 1. Shared Theme Contract & Panel Sanitization

- [x] 1.1 Extend `IPageLayoutConfig["theme"]` in `common/global.d.ts` with optional `pageColor?: string`, `panelColor?: string`, `surfaceCover?: number`, and `glassBlur?: number`. Run `cd common && npm test` and `cd common && npm run build`.
- [x] 1.2 Add default appearance fields (`pageColor: ""`, `panelColor: ""`, `surfaceCover: 40`, `glassBlur: 10`) and input sanitization (strict `#rrggbb` hex validation + clamping `surfaceCover` to `[0, 100]` and `glassBlur` to `[0, 32]`) in `panel/src/app/service/frontend_layout.ts`, and add unit tests in `panel/src/__test__/frontend_layout.test.ts`. Run `cd panel && npm test`.

## 2. Appearance Color & Glass Derivation Engine

- [x] 2.1 Create `frontend/src/tools/appearanceColors.ts` implementing hex validation, clamping, WCAG relative luminance (`0.179` threshold), monochrome palette derivation (`DESIGN.md §9.2`), and glass fill coverage formulas (`DESIGN.md §6.4`), with comprehensive unit tests in `frontend/src/tools/__test__/appearanceColors.test.ts`. Run `cd frontend && npm test`.
- [x] 2.2 Integrate `appearanceColors.ts` into `frontend/src/stores/useAppConfigStore.ts`: load/apply `pageColor`, `panelColor`, `surfaceCover`, `glassBlur` from `__settings__.theme`, expose live preview (`previewAppearance`) and reset helpers, apply the 78% photo veil + radial gradients when a background image is active, and synchronize Ant Design Vue `themeConfig` tokens (`colorPrimary`, `colorTextLightSolid`, `colorError`, `borderRadius`, `borderRadiusLG`, `fontFamily`, `boxShadow`, dark/light algorithm). Update and expand `frontend/src/stores/__test__/useAppConfigStore.test.ts`. Run `cd frontend && npm run type-check && npm test`.

## 3. Global Design Tokens, Typography & AntDV Overrides

- [x] 3.1 Update `frontend/index.html` to include Google Fonts (`Inter` and `JetBrains Mono`, `display=swap`) and restyle `#before-app-mounted` loading/error screen to the monochrome `#ffffff` / `#141414` palette.
- [x] 3.2 Update `frontend/src/assets/base.scss`, `frontend/src/assets/variables.scss`, `frontend/src/assets/variables-dark.scss`, and `frontend/src/assets/bg-extend-theme.scss` to define the full `DESIGN.md` token ladder, map legacy variables, and implement `10px` backdrop blur + derived glass translucencies for background image mode.
- [x] 3.3 Update `frontend/src/assets/global.scss` and `frontend/src/assets/tools.scss` for `DESIGN.md` typography (`1.6` line-height), shadow-free hairline surfaces, borderless `--field` / `--field-strong` inputs, monochrome primary/outline/danger buttons, flat `--scrim` modal/drawer masks, `6px` pill scrollbars, focus/coarse-pointer touch rules, and `prefers-reduced-motion: reduce` (`0.01ms !important`). Run `cd frontend && npm run type-check && npm test`.

## 4. Core Components, Navigation Chrome & Charts

- [x] 4.1 Update `frontend/src/components/CardPanel.vue`, `frontend/src/components/InnerCard.vue`, and `frontend/src/components/Breadcrumbs.vue` to remove card shadows/gradients and use `1px` hairlines, `10px`/`14px` radii, and ink-wash hover states.
- [x] 4.2 Redesign `frontend/src/components/AppHeader.vue`, `frontend/src/components/AppSidebarMenu.vue`, `frontend/src/components/AppBottomNav.vue`, and `frontend/src/widgets/LoginCard.vue` to use `--canvas-soft` panels, `1px` hairlines, `ink/5` hover / `ink/8` active states, and `120ms`/`140ms` transitions (removing `side.png` and wobbling logo animations).
- [x] 4.3 Update `frontend/src/hooks/useOverviewChart.ts` to read `--chart-1`, `--ink`, `--text-muted`, `--hairline`, and `--canvas-soft` CSS tokens for ECharts series, axes, and tooltips instead of hardcoded blue gradients. Run `cd frontend && npm run type-check && npm test`.

## 5. Appearance Customization UI in Settings & i18n

- [x] 5.1 Add i18n keys for appearance customization labels, descriptions, and reset/save actions to `languages/en_US.json` and `languages/zh_CN.json`.
- [x] 5.2 Add Appearance Customization controls (`pageColor` picker + hex input, `panelColor` picker + hex input, `surfaceCover` slider 0–100%, `glassBlur` slider 0–32px, live preview, Save, and Reset) to `frontend/src/widgets/Settings.vue`, and add tests in `frontend/src/widgets/__test__/Settings.test.ts`. Run `cd frontend && npm run type-check && npm run lint && npm test`.

## 6. Final Verification

- [x] 6.1 Run full verification across touched modules: `cd common && npm test`, `cd daemon && npm test`, `cd panel && npm test && npm run build`, and `cd frontend && npm run type-check && npm run lint && npm test && npm run build`.
