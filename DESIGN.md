---
version: 3
name: AnotherCord Visual Design
description: The visual design of the AnotherCord web client — a gallery-white, monochrome chat interface structured by a ladder of ink washes and 1px hairlines instead of shadows or brand colour. The page and panels can carry a photo and turn into glass; that state is specified here with fixed values (40% fill coverage, 10px backdrop blur), not as a range.

colors:                          # the specified appearance (§9.2); the un-customised theme ladder is §2.1
  canvas: { light: "#ffffff", dark: "#141414" }
  surface: { light: "#f3f3f3", dark: "#1e1e1e" }
  ink: { light: "#141414", dark: "#f5f5f5" }
  ink-soft: { light: "#2f2f2f", dark: "#dbdbdb" }
  text-muted: { light: "#414141", dark: "#cacaca" }
  text-faint: { light: "#626262", dark: "#aaaaaa" }
  hairline: { light: "#d6d6d6", dark: "#3a3a3a" }
  hairline-soft: { light: "#eaeaea", dark: "#272727" }
  primary: { light: "#141414", dark: "#f5f5f5" }
  on-primary: { light: "#ffffff", dark: "#141414" }
  danger: { light: "#b3261e", dark: "#e5726a" }
  presence-online: { light: "#1a9e5c", dark: "#4ade80" }
  presence-idle: { light: "#b7791f", dark: "#facc15" }
  presence-dnd: { light: "#c0392b", dark: "#f87171" }
  presence-offline: { light: "#8b8b8b", dark: "#8b8b8b" }
  chart-1: { light: "#5b8def", dark: "#7aa2f7" }
  chart-2: { light: "#e0a458", dark: "#f0b96b" }
  chart-3: { light: "#4fb286", dark: "#6fd3a3" }
  chart-4: { light: "#c76f9b", dark: "#e690b8" }
  chart-5: { light: "#8b7ae0", dark: "#a99bf0" }
  scrim: { light: "rgb(20 20 20 / 32%)", dark: "rgb(0 0 0 / 56%)" }
  overlay-pill: "rgb(115 115 115 / 56%)"
  on-overlay: "#ffffff"

appearance:                      # the specified custom appearance — values, not ranges
  background-mode: image         # a photo the user supplies from their own /cdn uploads
  page-colour: { light: "#ffffff", dark: "#141414" }
  panel-colour: { light: "#f3f3f3", dark: "#1e1e1e" }
  fill-coverage: 40%             # --surface-cover
  backdrop-blur: 10px            # --glass-blur
  photo-veil: 78%                # --canvas over the photo, fixed
  fills:                         # resolved from the two values above
    panel: "color-mix(in srgb, #f3f3f3 25.6%, transparent)"        # 40% × 0.64
    field: "color-mix(in srgb, #f3f3f3 25.6%, transparent)"        # max(30%,40%) × 0.64
    field-strong: "color-mix(in srgb, #f3f3f3 35.2%, transparent)" # 55% × 0.64
    block-soft: "color-mix(in srgb, #f3f3f3 17.92%, transparent)"  # max(20%,28%) × 0.64

typography:
  ui-sans: "'Google Sans', 'Inter', ui-sans-serif, system-ui, -apple-system, 'Helvetica Neue', Arial, 'Noto Sans TC', 'PingFang TC', 'Microsoft JhengHei', sans-serif"
  ui-mono: "'JetBrains Mono', ui-monospace, SFMono-Regular, 'SF Mono', Menlo, Consolas, 'Noto Sans TC', 'PingFang TC', 'Microsoft JhengHei', sans-serif"
  weights: { display: 652, label: 600, text: 456, light: 300 }
  message: { fontSize: 15.5px, lineHeight: 19px }
  body-copy: { fontSize: 14px, lineHeight: 1.6 }
  meta: { fontSize: 12px, lineHeight: 1.33 }

rounded:
  card: 10px                     # --radius-sm: inputs, message rows, cards, attachments, code blocks
  sheet: 14px                    # --radius-md: panels, dialogs, menus, profile card, invite card
  control: 10px                  # --control-radius: buttons, badges, chips, nav tabs
  pill: 9999px                   # avatars, presence dots, switches, colour swatches, unread counts
  squircle: 30%                  # app icons in the server rail

spacing:
  xxs: 4px
  xs: 8px
  sm: 12px
  md: 16px
  lg: 24px
  xl: 32px
  xxl: 48px
  section: 80px
  section-lg: 120px

elevation:
  flat: "no shadow — the default for every surface"
  modal: "0 24px 64px -24px rgb(20 20 20 / 24%)"
  toast: "0 12px 32px -16px rgb(20 20 20 / 20%)"   # defined, unused: there are no in-app toasts

motion:
  presence: "140ms ease-out — rows, panels, backdrops entering or leaving"
  state: "120ms cubic-bezier(0, 0, 0.2, 1) — colour, hover, toggles"
  menus: "120ms ease-out — a menu has to beat the click"
  offsets: { row: 4px, menu: 2px, panel: 8px, sheet: 3px }
  reduced-motion: "0.01ms !important globally (not 0s — animationend must still fire)"
---

# AnotherCord Visual Design

The visual specification of the web client in `web/`. It describes what the interface
**is** — palette, type, space, shape, surface, motion, layout, components — and the
reasoning that keeps a new screen or a new state coherent with the rest.

Two rules for reading it:

- **The code is the source of truth.** Every value below exists as a token in
  `web/src/app/globals.css`, as a formula in `web/src/lib/appearanceColors.ts`, or as a
  utility in a component. When this document and the code disagree, read the code, then
  fix whichever one is wrong here. Each section names the file that owns its values.
- **The customisable layer is specified with values.** §9 pins the glass appearance at
  **40% fill coverage and 10px backdrop blur**; it is not a slider range in this document.
  A component either works at those values or it does not belong in the system.

## 1. Design intent

AnotherCord is a chat client: one long, dense, scrollable log of messages between two
sidebars and a composer. The design problem is the opposite of a marketing page — the
screen is *full* of text and has to stay quiet for hours — so the system is strictly
monochrome: near-black ink on paper white, with structure carried by a ladder of barely
perceptible ink washes and 1px hairlines instead of shadows or colour.

Five ideas do the work:

1. **The ink ladder.** Surfaces step in 4–8% increments of ink (`canvas` → `block-soft` →
   `field` → `field-strong` → `surface` → `hairline`). Hierarchy is a fill difference, not
   an elevation. Nothing floats except dialogs, menus and the profile card.
2. **Round means "alive", rect means "control".** Avatars, presence dots, switches and
   colour swatches are circles; buttons, badges, inputs, cards and panels are rounded
   rectangles (10px / 14px). The old stadium-pill language was retired on user feedback:
   a full-width pill row reads as a toy at this density.
3. **Colour is rationed.** Four jobs and nothing else: danger (red), presence (green /
   amber / red / grey), bot charts (five hues) and *user content* (role colours, identicon
   hues, custom emoji, server-rail tints). There is no brand accent; selected and active
   states are ink at 8%. That is also why a new feature never needs a new colour.
4. **The paper is the user's.** The page colour, the panel colour, a background photo, the
   fill coverage and the blur are part of the theme. The specified appearance (§9) is a
   photo behind 25.6%-opaque glass panels blurred by 10px; every component must survive
   that, which is why components read tokens and never literal colours.
5. **Motion is two rhythms and three offsets.** Everything is `ease-out`, everything
   animates `opacity`/`transform` only, and no height is ever animated (§7).

**Key characteristics**

- Gallery-white monochrome: ink `#141414` on canvas `#ffffff`, zero chroma outside the
  semantic set; dark mode is the same ladder inverted through `light-dark()`.
- Shadow-free by default; only dialogs, menus and the profile card lift (`--shadow-modal`).
- Radii 10px (control/card) and 14px (panel/sheet); circles are reserved for people,
  presence, toggles and counts; the 30% squircle is the app-icon silhouette.
- Google Sans for UI (self-hosted latin subsets), Inter and the system CJK stack
  underneath, JetBrains Mono for code.
- No focus ring anywhere — a deliberate product decision (§8.1) with a field-fill fallback.
- The glass state is specified, not optional: 40% coverage, 10px blur (§6.4, §9).
- Message text is 15.5px with a 19px line box — denser than body copy, easier to scan
  than 13px (the rest of the UI).

## 2. Colour

### 2.1 The theme ladder

Every neutral is an ink-over-paper mix, not an independent hue. `:root` in
`web/src/app/globals.css` is the only place the theme values are defined:

| Token | Light | Dark | Job |
|---|---|---|---|
| `--canvas` | `#ffffff` | `#141414` | Page, chat log, the gutters between panels |
| `--surface-base` | `#f3f3f3` | `#1e1e1e` | Panel fill (sidebars, menus, cards, headers, dialogs) |
| `--canvas-soft` | `var(--surface-base)` | ditto | Alias of the panel fill; the token components use |
| `--field` | `#f0f0f0` | `#232323` | Input and composer fill (borderless) |
| `--field-strong` | `#e4e4e4` | `#2e2e2e` | Input hover **and** keyboard focus |
| `--block-soft` | `#ececec` | `#282828` | Code blocks, bot blocks, message cards |
| `--hairline` | `#e0e0e0` | `#333333` | Control borders, dividers |
| `--hairline-soft` | `#f0f0f0` | `#232323` | The faintest card edge, white-on-white |
| `--ink` | `#141414` | `#f5f5f5` | Headings and body |
| `--ink-soft` | `#262626` | `#e6e6e6` | De-emphasised dark |
| `--text-muted` | `#707070` | `#a3a3a3` | Timestamps, placeholder, secondary copy |
| `--text-faint` | `#adadad` | `#6f6f6f` | Fine print, non-essential |
| `--primary` | `#141414` | `#f5f5f5` | Primary CTA, inverse surface |
| `--on-primary` | `#ffffff` | `#141414` | Text on it |
| `--danger` | `#b3261e` | `#e5726a` | Destructive actions, error text |
| `--scrim` | `rgb(20 20 20 / 32%)` | `rgb(0 0 0 / 56%)` | Overlay wash |
| `--overlay-pill` | `rgb(115 115 115 / 56%)` | same | Pills over photos; text on it is white |
| `--on-overlay` | `#ffffff` | same | Always white, never flipped |

`--primary` is ink itself with `--on-primary` inverted, so a primary CTA is a polarity
flip, not a colour. There is no success colour: success is `--ink`.

> **Not interchangeable.** `--canvas-soft` exists so a user's custom panel colour has
> exactly one place to be overridden (§9). New code fills panels with `bg-canvas-soft`,
> never `--surface-base` directly.

The theme ladder above is the *un-customised* look. When the specified appearance of §9
is applied, five of these tokens are re-derived from the panel colour (§9.2) and take
different, darker values — components must therefore never assume `--hairline` is
`#e0e0e0`, only that it is "one step of ink away from the panel".

### 2.2 No accent colour

There is no brand hue. Active/selected states are `--ink` at 8% (`bg-ink/8` + `text-ink`);
hover is ink at 4–5%; the server rail's active indicator is a solid ink bar. This is a
hard rule, not a preference: with no accent token there is nothing for a contributor to
reach for, and the appearance system can repaint the surface layer without a
"brand colour on a custom background" contrast problem. Do not reintroduce one.

### 2.3 State vocabulary

All states are ink opacity over whatever is behind them, so they work on every fill:

| State | Treatment |
|---|---|
| Message row hover | `bg-ink/4` |
| List / channel row hover | `bg-ink/5` |
| Selected / active toggle | `bg-ink/8` + `text-ink` |
| Pinned message | ink 6% over canvas |
| Multi-select | ink 7% over canvas |
| Mention wash | `--tag-ink` 12% over canvas, 2px left bar at 70% |
| Drag-over | `bg-ink/8`, dashed 2px ink edge, offset −6px |
| Text selection | ink 24% |

### 2.4 Semantic colour

| Group | Tokens | Rule |
|---|---|---|
| Danger | `--danger` `#b3261e` / `#e5726a` | Destructive actions and error text. Never decoration. Survives a custom theme (it is tone-derived, not user-derived). |
| Presence | `--presence-online/idle/dnd/offline` | A 6px dot before a status label only (`UserPill.tsx`). Never a surface, never text, never an avatar ring. |
| Charts | `--chart-1…5` | Bot-message charts only (`MessageCharts.tsx`); one set per theme so series stay separable. |

### 2.5 User content colour

User content is the one place saturation enters, and it is always derived, never chosen
by the designer:

- **Role colour** — a hex from the API, painted on names, role names and role dots.
  `roleInk()` (`web/src/lib/roleInk.ts`) maps the two invisible legacy defaults
  (`#e7e9ef`, `#ffffff`) to `var(--ink)`.
- **Identicon** — `Avatar.tsx` hashes the username to a hue and draws a 5×5 mirrored
  grid: background `hsl(hue 30% 17%)`, cells `hsl(hue 52% 58%)`. Low saturation, so a
  wall of avatars reads as texture, not confetti.
- **Server tint** — the rail icon of a server without an image is
  `color-mix(in srgb, hsl(hue 44% 52%) 30%, var(--canvas))`.
- **Mention ink** — `--tag-ink`, a per-user local preference (default `#141414`), used
  only as the wash behind messages that mention you: 12% fill plus a 2px left bar at 70%.

## 3. Typography

### 3.1 Families

| Role | Family | Notes |
|---|---|---|
| UI | **Google Sans** (self-hosted in `web/public/fonts`, SIL OFL) | Subset to latin + punctuation + symbols, woff2 ≈ 36 KB per weight, weights 400 / 500 / 600 / 700. No CJK. |
| Fallback / latin-ext | **Inter** variable | Reached whenever Google Sans has no glyph. |
| CJK | System stack | Noto Sans TC, PingFang TC, Microsoft JhengHei via the fallback chain. |
| Code | **JetBrains Mono** variable | `code`, `kbd`, `pre` only. No CJK; CJK inside code blocks falls back to the UI stack. |

The `unicode-range` on each `@font-face` is **required**: without it, CJK text inherits the
latin font's metrics and the line boxes drift. Do not add a face without a range.

### 3.2 Weights

| Token | Value | Resolves to | Use |
|---|---|---|---|
| `--wt-display` | 652 | 700 (static face) | Page and dialog titles, section headings |
| `--wt-label` | 600 | 600 | Buttons, names, labels, badges |
| `--wt-text` | 456 | 400 | Body, messages, secondary copy |
| `--wt-light` | 300 | 300 | Landing lead paragraph only |

`body` is `font-weight: var(--wt-text)` and `line-height: 1.6` — deliberately loose: the
interface is mostly Traditional Chinese and CJK at 1.38 collides. Tight leading survives
where it belongs: headings at 1.25 and below, meta at 1.33, message text at 19px.

### 3.3 The scale in practice

Sizes are set with `text-[Npx]` utilities rather than named steps. This table is the set
that recurs across `web/src`; the frequency order (13px > 14px > 13.5px > 12px) is what
tells you which sizes are load-bearing:

| Size | Weight | Use |
|---|---|---|
| 48px / 1.15 | 400 | Jumbo emoji-only messages |
| 32px / −0.02em | 652 | Admin page titles |
| 28px / 1.13 | 652 | Auth page titles (login, register, reset, verify) |
| 24px | 652 | Landing wordmark |
| 20.5px | 652 | Friends-home title; landing lead at ≥720px (weight 300, leading 1.65) |
| 18px / 1.65 | 300 | Landing lead on small screens |
| 16px / 1.25 | 652 | Dialog titles (`Modal`) |
| 15.5px / 19px | 400 | **Message text** (the hot path) |
| 15px | 600 | Large buttons, landing CTAs |
| 14.5px | 400 | Channel and DM list rows |
| 14px / 1.45 | 400 | Composer input, body copy, settings labels |
| 13.5px | 400 / 600 | Author names (role colour), reply context, secondary lines |
| 13px | 400 / 600 | The workhorse: menu items, dense list rows, `md` buttons, pickers |
| 12.5px | 400 / 600 | Small buttons, dense lists |
| 12px / 1.33 | 400 / 600 | Metadata: counts, typing line, forward line, badge tooltip |
| 11.5px | 400 / 600 | Timestamps, badges, replies, invite counts |
| 11px / 10.5px | 600 | Micro-labels: unread counts, "BOT" tags, role chips |

The long tail (10.5, 14.5, 17, 19.5, 21.5px) exists for one-off marketing or dense
headers; do not add another step without a reason a reviewer can read off this table.

### 3.4 Tracking, casing, numerals

- Body and message text: no tracking.
- Micro-labels and eyebrows: `0.04em`–`0.08em`; code-like inputs (OTP, backup codes,
  invite codes) `0.3em` with `--font-mono`, so digits read as separate boxes.
- Large display copy: `-0.02em`.
- No global `text-transform`. English labels are sentence case; Chinese needs no casing,
  which keeps the two dictionaries symmetric.
- Timestamps and counts sit in columns; do not animate their width.

## 4. Space

The base unit is 8px with 4px half-steps — `--sp-xxs` 4 · `--sp-xs` 8 · `--sp-sm` 12 ·
`--sp-md` 16 · `--sp-lg` 24 · `--sp-xl` 32 · `--sp-xxl` 48 · `--sp-section` 80 ·
`--sp-section-lg` 120 (`@theme inline` maps them to `p-xxs`, `gap-lg`, `mt-section`…).

Practical rules, not a grid:

- Panel gutters are **8px** everywhere: the shell paints `bg-canvas` and each column pads
  itself (`p-2` / `py-2 pr-2`), so the exposed canvas *is* the gutter. That is the same
  8px that separates two panels in a dialog stack.
- Message rows: `px-[26px] py-[3px]`, 18px between groups, 0 between continuations.
- Message content is inset to the text column: 36px avatar + 10px gap (`gap-2.5`).
- Cards pad 10–14px (`px-3 py-3`, `px-[10px] py-[7px]`); dialogs pad 20px horizontally,
  18px top, 16px bottom, 10px between blocks.
- Composer card: 6px inner padding (`px-1.5 py-1.5`), 4px gap between stacked rows.
- Density beats air: if a screen needs 24px+ between two pieces of metadata, they belong
  in different groups.

## 5. Shape

| Token | Value | Applies to | Why |
|---|---|---|---|
| `--radius-none` | 0 | Full-bleed media, the lightbox image | |
| `--radius-sm` / `rounded-card` | **10px** | Inputs, message rows, cards, attachments, code blocks, invite card | The workhorse |
| `--radius-md` / `rounded-sheet` | **14px** | Panels, dialogs, menus, profile card | Anything that floats or frames a column |
| `--control-radius` / `rounded-control` | **10px** | Buttons, badges, chips, nav tabs, message rows | Retired from `pill`; a stadium button reads as a toy in a dense list |
| `--radius-pill` | 9999px | Avatars, presence dots, switches, colour swatches, error dots, unread counts | Circles mean "a person or a state" |
| `--radius-squircle` | 30% | App icons | iOS silhouette |

Control geometry that follows from the radii (`globals.css` owns all of it):

- `select` — min-height 34px, padding `6px 34px 6px 12px`, no border, `--field` fill, a
  12px chevron drawn as an inline SVG background at `right 12px center`. Hover and
  `:focus-visible` raise the fill to `--field-strong`.
- `checkbox` — an 18px **circle**, `--field` fill, 1px hairline border; checked fills with
  `--primary` and draws a white check; `:active` scales to 0.92.
- `input[type=color]` — a 32px circle with a 2px inner swatch gap.
- `input[type=range]` — 20px tall, 4px pill track in `--field-strong`, 16px ink thumb.
- `textarea` in the composer — no border, transparent, `14px / 1.45`, grows to
  `max-h-[200px]` then scrolls.
- Icons — `IconButton` is a square (`size-7` 28px / `size-8` 32px / `size-9` 36px); rail
  icons are 44px circles; the lightbox close button is 44px at every size.

## 6. Surface and elevation

### 6.1 The ladder

1 surface (`--canvas`) → 2 panel (`--canvas-soft`) → 3 field (`--field`) → 4 strong field
(`--field-strong`) / block (`--block-soft`) → 5 hairline. Elevation is *fill*, and it
resets when a container sits on a panel: a field inside a panel uses `--field`, not
`--canvas`.

### 6.2 Shadows

Only dialogs, context menus and the profile card lift, all with `--shadow-modal`
(`0 24px 64px -24px rgb(20 20 20 / 24%)`). Cards, panels, buttons and rows never have a
shadow. There are no in-app toasts (notifications are browser-level), so `--shadow-toast`
is defined but unused; a future toast reuses it rather than inventing a blur.

### 6.3 Scrim

Overlays use `--scrim` (`rgb(20 20 20 / 32%)` light, `rgb(0 0 0 / 56%)` dark). It is a
flat wash, not a blur; dialogs and the lightbox rely on it to dim the log behind them.

### 6.4 Glass — the specified appearance

The glass state is what the design is specified in. With the appearance of §9 applied
(a photo on the page, panel colour `#f3f3f3`, coverage 40%, blur 10px) the fill tokens
become translucencies of the panel colour, and `backdrop-filter: blur(10px)` is attached
to every filled surface:

| Token | Value with the specified appearance | Where it is used |
|---|---|---|
| `--canvas-soft` | `color-mix(in srgb, #f3f3f3 25.6%, transparent)` | Sidebars, headers, menus, dialog shells, member list |
| `--field` | `color-mix(in srgb, #f3f3f3 25.6%, transparent)` | Inputs, selects, the composer card |
| `--field-strong` | `color-mix(in srgb, #f3f3f3 35.2%, transparent)` | Hovered / focused inputs |
| `--block-soft` | `color-mix(in srgb, #f3f3f3 17.92%, transparent)` | Code blocks, bot blocks, message cards |

The numbers are not a taste call: coverage 40 is the input, and every fill is derived from
it by the same clamp formulas in `globals.css` and `appearanceColors.ts` — panel and field
`40 × 0.64`, strong `min(100, 40 + 15) × 0.64`, block `max(20, 40 − 12) × 0.64`. The
`0.64` is what keeps blur visible at any coverage: at coverage 100 + blur the fills are
64 / 64 / 74 / 56%, the "blur only, no photo" values, so a photo can never make the glass
invisible.

Under the same state:

- `--bg-image` paints `body` as `linear-gradient(<canvas 78%>, <canvas 78%>), url(<photo>)`
  with `background-size: cover`, plus two fixed radial ink gradients (7% / 6%) so
  translucent panels have something to layer over.
- `.ac-glass-gap` (the gutter wrapper of each desktop column) becomes transparent, so the
  user's own photo shows in the gutters instead of a painted strip.
- A photo that appears **inside** a card is the one layer that is not a fill: the invite
  card's banner becomes the card's own `background-image`, deliberately outside the glass
  system — no surface veil and no backdrop blur over it, because either turns the photo
  into an unreadable smear (§11.9).

### 6.5 Photo scrim

Information laid over a photo cannot trust the photo's brightness, so `.ac-photo-scrim` is
a theme-independent dark gradient — `rgb(0 0 0 / 72%)` → `38%` at 58% → transparent — the
same stance as `--on-overlay` always being white. Used by the invite card's whole-card
banner.

### 6.6 Layering

| Layer | z-index | Contents |
|---|---|---|
| base | — | Panels, log, composer |
| `z-30` | 30 | Composer, emoji picker and its popovers |
| `z-40` | 40 | Member list, DM profile panel, server settings |
| `z-50` | 50 | Mobile nav views, image lightbox |
| `z-[55]` | 55 | Context menus, emoji info card, disconnect banner |
| `z-[60]` | 60 | Dialogs, profile card |
| `z-[70]` | 70 | Badge tooltip (above everything) |

A new overlay slots into this table rather than picking a number, and never shares a layer
with something whose DOM order it can precede.

## 7. Motion

Two rhythms, both `ease-out`, and four offsets. `@theme` in `globals.css` owns the
keyframes; reuse them before adding a fourth "almost the same" one.

| Keyframe | Transform | Duration | Used by |
|---|---|---|---|
| `rowIn` | `translateY(4px)` → 0 | 140ms | New list rows, new messages (once) |
| `rowOut` | → `translateX(-4px)` + fade | 140ms forwards | Removed rows |
| `menuIn` | `translateY(2px)` → 0 | 120ms | Menus, pickers |
| `menuInUp` | `translateY(-2px)` → 0 | 120ms | Menus opening upward |
| `panelIn` | `translateX(8px)` → 0 | 140ms | Member list, side panels |
| `panelInDown` | `translateY(3px)` → 0 | 140ms | Bottom sheets |
| `cardIn` | `scale(0.98)` → 1 | 140ms | Dialogs, profile card |
| `backdropIn` | opacity 0 → 1 | 140ms | Scrims |
| `pageIn` | opacity 0 → 1 | 140ms | Full-screen settings |
| `acPulse` | opacity 1 → 0.45 → 1 | 1.6s infinite | Bot "executing" text, stream caret |

State transitions (colour, hover, toggles) are 120ms `cubic-bezier(0, 0, 0.2, 1)`,
delivered by `--default-transition-duration` / `--default-transition-timing-function`, so a
bare `transition-colors` already lands on the right rhythm.

Rules:

- Animate `opacity` and `transform` only.
- **Never animate `height` / `max-height` / `padding`.** Bottom-pinning in the log reads
  `scrollHeight`; `useReveal` measures height. Use opacity for "before load"
  (`[data-ready]`), never `display: none`, or the measurement is 0.
- Enter/exit pairs use equal specificity and source order (`data-enter` / `data-removing`);
  do not raise one selector's specificity.
- A row replacing one already on screen must not animate: the committed `chat` frame of a
  bot stream carries `draftId` and the client swaps the draft row for the message row in
  the same render.
- Everything new is `motion-safe:`. A global net at `prefers-reduced-motion: reduce` sets
  `0.01ms !important` (deliberately not `0s`: `animationend` would never fire).

## 8. Interaction feedback

### 8.1 Focus

`outline: none` on `:focus` **and** `:focus-visible`, globally. This is a product decision
(the owner asked for no focus frame of any colour anywhere), and it is why there is no ring
token to reach for. Keyboard feedback is the darker input fill: `input` / `textarea` /
`select` on `:focus-visible` move to `--field-strong`. The cost — a keyboard user cannot
see where focus is — is accepted; if it is ever revisited, restore `:focus-visible` only,
never the full `:focus`.

### 8.2 Touch

`-webkit-tap-highlight-color: transparent` on everything. In its place, on
`@media (pointer: coarse)` only, buttons / links / `[role=button]` / `[role=tab]` /
`label[for]` / `summary` press with `scale(0.97)` + `opacity: 0.82` over 120ms `ease-out`
(transform and opacity only, so it never fights a hover fill). Mouse devices get no press
state. Targets grow on coarse pointers: `size-8` → `size-9` (36px), profile-card close
30px → 40px; the lightbox close is 44px at every size.

### 8.3 Selection and scrollbars

- `::selection` is ink at 24%.
- Native scrollbars are off globally (`scrollbar-width: none` + a `::-webkit-scrollbar`
  reset). Every scroll container wraps content in `ScrollArea`
  (`web/src/components/ui/ScrollArea.tsx`), which draws an overlay thumb; containers that
  must stay their own element (`textarea`, `ul`, `pre`, `nav`) put `ScrollBar` beside the
  element with a local ref.
- Thumb geometry is a pure function (`web/src/lib/scrollbar.ts`): length proportional to
  `viewport / content`, floored at a 28px grab size; 6px wide (a 3px transparent border
  with `bg-clip-content`), `rounded-full`, `--scrollbar-thumb` (ink 22% / white 26%) and
  `--scrollbar-thumb-hover` (40% / 44%).

### 8.4 Hover, disabled, loading

- Hover never adds a border to a filled control; it darkens the fill or the text.
- Disabled: `opacity: 0.45`–`0.5`, `cursor: default` / `not-allowed`, no press transform.
- Loading surfaces fade in with `[data-ready]` (opacity 0 → 1 over 120ms) rather than
  appearing half-drawn; the flag flips after rAF with a timeout fallback
  (`web/src/lib/reveal.tsx`).

## 9. Custom appearance — the specified values

The appearance layer is specified as **one configuration**, not a range of settings.
Everything below is a literal value; a screen that cannot be built from these values is
out of the design system.

### 9.1 The configuration

| Setting | Value | Where it lands |
|---|---|---|
| Background mode | **image** — a photo the user uploaded | `html[data-bg-image]`, `--bg-image` |
| Page colour | **`#ffffff`** light / **`#141414`** dark | `--canvas` |
| Panel colour (元素顏色) | **`#f3f3f3`** light / **`#1e1e1e`** dark | `--surface-base`, `--canvas-soft` |
| Fill coverage (元素顏色覆蓋) | **40%** | `--surface-cover` |
| Glass blur (玻璃模糊) | **10px** | `--glass-blur`, `html[data-glass]` |
| Mention colour | **`#141414`** | `--tag-ink` |
| Photo veil | **78%** of `--canvas` over the photo | fixed in `globals.css` |

Coverage only has meaning with a background photo — it is the share of the panel colour
laid over the photo — so the specified appearance includes the photo. The photo is never
blurred or veiled as an image; only the panels in front of it are.

### 9.2 The resulting palette

Setting the two colours makes `deriveColors()` (`web/src/lib/appearanceColors.ts`) write
the whole palette inline from the **panel** colour's luminance (threshold 0.179), so the
text ladder is correct even when the stored light/dark mode points the other way. At
`#ffffff` / `#f3f3f3` the derived values are exactly:

| Token | Light | Dark |
|---|---|---|
| `--canvas` | `#ffffff` | `#141414` |
| `--surface-base` | `#f3f3f3` | `#1e1e1e` |
| `--ink` | `#141414` | `#f5f5f5` |
| `--ink-soft` | `#2f2f2f` | `#dbdbdb` |
| `--text-muted` | `#414141` | `#cacaca` |
| `--text-faint` | `#626262` | `#aaaaaa` |
| `--hairline` | `#d6d6d6` | `#3a3a3a` |
| `--hairline-soft` | `#eaeaea` | `#272727` |
| `--primary` / `--on-primary` | `#141414` / `#ffffff` | `#f5f5f5` / `#141414` |
| `--danger` | `#b3261e` | `#e5726a` |

These are the design's text and line values: `--text-muted` `#414141` on a `#f3f3f3`
panel is 9.2:1, `--text-faint` `#626262` is 5.5:1 — the faint step is therefore safe for
secondary copy here, though it is still never used for text a user must read. The ladder
is denser than the un-customised theme (`#707070` / `#adadad`) on purpose: a translucent
panel loses contrast to the photo behind it, and the derived ladder buys it back.

An inline `color-scheme` matching the tone keeps native controls and presence colours
consistent with the palette. It also makes the theme buttons inert on purpose: a chosen
page colour wins over light/dark.

### 9.3 Layering at 40% / 10px

Four layers, in order, from the back:

1. **The photo** — user upload, own `/cdn/<24hex>.<ext>`, resolved to an absolute API URL
   before it enters CSS `url()`.
2. **The veil** — `color-mix(in srgb, #ffffff 78%, transparent)` over the photo, plus the
   two radial ink gradients (7% top-left, 6% bottom-right, fixed). The photo reaches the
   page at **22%** strength.
3. **The glass panel** — panel colour at **25.6%** (40% × 0.64) with `blur(10px)`. The
   photo reaches a panel's backdrop at **16.4%** (22% × 74.4%).
4. **The content** — ink, hairlines, hairlines' fills.

That is why 40% is a legible value rather than a wash-out: the veil, not the panel, is what
tames the photo. Measured against the panel's own composite:

| Photo under the panel | Light ink on panel | Dark ink on panel |
|---|---|---|
| Black `#000000` | 12.2:1 | 17.0:1 |
| Mid grey `#808080` | 14.9:1 | 13.5:1 |
| White `#ffffff` | 17.9:1 | 10.0:1 |

`--text-muted` stays above 6.6:1 on the composite in both themes, so secondary copy is
safe at the specified coverage.

### 9.4 What does not move

The appearance repaints the surface layer, never the semantics: `--danger`, `--presence-*`,
`--chart-*`, `--scrim`, `--overlay-pill`, `--on-overlay`, `--shadow-*`, the radii, the type
scale and the motion rhythms are the same in every appearance. In particular the glass
never applies to: the lightbox image, a photo inside a card (invite banner), or the scrim
of a dialog.

### 9.5 Storage, boot and sync

| Key | Contents |
|---|---|
| `anothercord:appearance` | `theme`: `light` \| `dark` \| `system` |
| `anothercord:appearance-colors` | one JSON blob: `{ backgroundMode, background, backgroundImage, surface, blur, surfaceCover, scheme, vars }` |
| `anothercord:mention-ink` | mention wash colour |

- The blob stores the derived `scheme` and `vars`, so the pre-paint boot
  (`web/src/app/ThemeBoot.tsx`, `useServerInsertedHTML`) can paste the palette without
  recomputing it in an inline script — no flash of the default theme for a custom page.
- The same set syncs on the account (`PUT /api/users/me/appearance`);
  `AppearanceSync.tsx` reapplies it through the imperative setters
  (`setStoredAppearance` / `setStoredColors` / `setStoredInk`), never through hook setters
  inside an effect.
- Colour pickers and sliders **preview on gesture, persist on commit**: `previewColors()`
  coalesces to one rAF per frame with no storage write; `setStoredColors()` writes once on
  pointer release, hex blur or panel close. A preview must never be persisted by a
  re-render, and the sync must not re-apply an unchanged account copy mid-gesture.

### 9.6 Rules for new surfaces under the specified appearance

- Panels, dialogs, menus and popovers use `ac-glass` + `bg-canvas-soft`; never
  `bg-canvas` for a floating surface.
- Filled elements use the fill tokens (`bg-field`, `bg-field-strong`, `bg-block-soft`) so
  they inherit the same translucency and blur, instead of painting an opaque patch.
- The blur also applies inside the message log (`[data-spoiler-scroll-root]` included).
  Uniform look over scroll cost is an explicit owner decision — do not re-add an exclusion.
- The photo inside a card is not a fill (see §6.4, §11.9).

## 10. Layout

### 10.1 Desktop shell

Three columns on `--canvas` (`ChatShell.tsx`, exact grid
`grid-cols-[80px_244px_minmax(0,1fr)]`), each a floating `rounded-sheet` panel with an 8px
gutter of page colour between them:

| Column | Width | Surface |
|---|---|---|
| Server rail | 80px = 8px gutter + 44px icon + 10px of clearance on each side, so the 9px active bar is not clipped by the panel radius | panel |
| Channel / DM column | 244px | panel |
| Chat log | remaining | `--canvas`, unpainted |
| Member list | 240px (`w-60`), desktop only, `my-2 mr-2 ml-2` | panel |

Panel headers are their own `rounded-card` strip (`mx-2 mt-2 px-md py-sm`,
`bg-canvas-soft`), so the log's header reads as a control strip rather than a titlebar. The
composer is a `rounded-card bg-field` card pinned to the log's bottom edge at `z-30`.

The log itself is unpainted: messages sit directly on `--canvas`, which is what makes the
hover tint readable and keeps long scrolling calm.

### 10.2 Mobile (< 700px)

Content and navigation are two full-screen views, and opening the navigation **pushes the
chat aside instead of covering it**: the two nav wrappers start off-screen left, the chat
column sits at 0, and both translate together during the drag so they stay edge to edge.
Nothing is layered over the chat, so the nav panels sit on the page background (colour or
photo) and their glass shows it — do not turn the drawer back into an overlay, or the
panels become an opaque slab.

- Rail: fixed 80px view; the nav panel takes the rest (`left-[80px]`).
- Member list: `fixed inset-y-2 right-2 z-40`, width `min(320px, 88vw)`.
- The drag follows the finger and only settles on release; the gesture is a pure-function
  decision (`web/src/lib/swipe.ts`: ≥60px, horizontal dominance 1.5, ≤700ms) with
  exceptions for inputs, horizontally scrollable containers, the lightbox and an active
  text selection.
- Message-row left swipe: 72px to reply, 180px to edit (own messages), capped at 200; the
  row eases to at most 80px (`web/src/lib/swipe.ts`) so the icon strip stays readable.

### 10.3 Public pages

Landing, auth, invite and settings share the tokens but not the shell: centred columns,
`--sp-section` between acts, and a local `.landing` scope that neutralises UA margins
(`:where()` at specificity 0, so page utilities still win). The landing page is the only
place where type reaches display scale — a `clamp(38px, 6.2vw, 76px)` hero at weight 652
and a 300-weight lead — and its CTAs are `min-h-[44px] rounded-control` with a 1px
`-translate-y` hover instead of a fill change.

## 11. Components

### 11.1 Buttons

`web/src/components/ui/Button.tsx` is the only button shell.

| Variant | Treatment |
|---|---|
| `soft` (default) | `bg-canvas-soft`, `text-ink`, hover → `bg-field` |
| `primary` | `bg-primary`, `text-on-primary`, hover → `primary/90` |
| `outline` | `bg-canvas`, `border-hairline`, `text-ink`, hover → `border-ink` |
| `danger` | `text-danger`, `border-danger`, hover → `danger/10` |

Sizes: `sm` 12.5px / `px-2 py-[3px]` · `md` 13px / `px-[11px] py-[5px]` · `lg` 15px /
`px-4 py-2.5`. All are `rounded-control`, semibold, `whitespace-nowrap`, 120ms
`transition-colors`, `disabled:opacity-45`. `IconButton` is a square (`size-7/8/9`), no
padding, icon centred, `aria-label` required.

Never stack two primaries side by side: the second action is `outline` or `soft`. A danger
button is an outline with red text, not a solid red slab — the log does not need one.

### 11.2 Inputs and the composer

Borderless `--field` fill with `rounded-card`; focus and hover both raise the fill to
`--field-strong` (never a ring, §8.1). The placeholder is `--text-muted` — one reason the
text tokens are derived from the panel colour: on a custom panel a theme-grey placeholder
disappears.

The composer (`Composer.tsx`) is a `--field` card containing a transparent `textarea`
(14px/1.45, grows to 200px), a Twemoji mirror layer for glyph alignment, a row of 32px
round tool buttons (`pointer-coarse:size-9`) and a 32px round send button filled with
`--primary`. Attachments preview as 56px `rounded-card` thumbnails with a hairline border.

### 11.3 Menus

`ac-glass rounded-sheet border-hairline bg-canvas-soft p-[5px] shadow-[var(--shadow-modal)]
z-[55]`, 210–220px wide, `menuIn` 120ms. Items are `rounded-card px-[9px] py-[7px]` at
12.5–13.5px, hover `bg-ink/5`; destructive items are `text-danger` with a `danger/14` hover
fill. Long-press opens the same menu on touch. A menu is the only floating thing allowed to
be as narrow as its content.

### 11.4 Dialogs and the profile card

`Modal` and the `DialogProvider` primitives (`confirm` / `notify` / `prompt`) share one
shell: `z-[60]`, flat scrim backdrop, `rounded-sheet`, `border-hairline-soft`,
`bg-canvas-soft`, `shadow-[var(--shadow-modal)]`, `cardIn` 140ms, width
`min(420px, 100%)` (wide: `min(680px, 100%)`), height cap `min(88dvh, 760px)`, padding
`px-5 pt-[18px] pb-4`, 10px between blocks, Esc and backdrop click close. The title is
16px/652. Never use native `alert` / `confirm` / `prompt`.

The profile card is the same shell at `min(380px, 100%)` / `max-h-[min(88dvh,620px)]` with
a banner, a 64px avatar overlapping it, and overlay-pill close buttons (30px, 40px on
coarse pointers).

### 11.5 List rows

Channel and DM rows are 14.5px, `--text-muted` at rest and `--text-ink` when active or
hovered, on a `rounded-control` hover fill of ink/5. The server rail's icons are 44px
circles with a 4×32px ink indicator bar on their left edge (scale-y 0 → 1, 0.5625 on
hover) and a 10px danger dot with a 2px panel-coloured border for unread. Row menus are the
§11.3 menu.

### 11.6 Message row

`grid-cols-[36px_minmax(0,1fr)] gap-2.5 px-[26px] py-[3px] rounded-control`, first row of a
group at `mt-[18px]` and continuations at 0. Hover `bg-ink/4`; the row is the swipe target
(§10.2). Head rows carry: a 36px avatar, the author name at 13.5px semibold in the role
colour, an optional bot tag / badge chip, and an 11.5px `--text-muted` timestamp. Body text
is 15.5px / 19px; an emoji-only message renders at 48px / 1.15. Reply and forward context
sit above the body as 12–13.5px muted lines. Pinned rows take the ink 6% tint; mentions
take the `--tag-ink` wash with a 2px bar spanning the group.

Code blocks: `rounded-card border-hairline-soft bg-block-soft px-2.5 py-2`,
`font-mono 12px/1.5`, horizontal scroll inside `ScrollArea`. Bot blocks (16 types, validated
by the API) are `rounded-card bg-block-soft` cards in the same text flow; their inline SVG
is 1em and inherits `currentColor`. Code and charts are the only places `--font-mono` and
`--chart-*` appear.

### 11.7 Media and the lightbox

Clicking a message image zooms in place (1×–6×, `STEP = 1.15`; drag only above 1×) in a
`z-50` full-screen scrim, not a new tab. Close is a 44px overlay-pill button, plus Esc,
backdrop click and X. The wheel listener is non-passive and attached manually (`gesturestart`
blocks iOS page zoom); `setPointerCapture` only starts after 3px of movement, and images are
not clickable until `data-state=ok`.

### 11.8 Invite card, badges, avatars, presence, empty states

- **Invite card** — `rounded-card border-hairline`, max 320px; with a banner the photo is
  the whole card's `background-image` (min 112px tall) and the server info sits over its
  lower edge on `.ac-photo-scrim` in white; without a banner it is an ordinary glass card.
  Avatar 48px, name 13px semibold, member count 11.5px.
- **Badges / chips** — small `rounded-control` fills: `bg-ink/8` + `text-ink`, or the role
  colour for role chips; destructive emphasis is `--danger` text with a `danger/14` hover.
  Badge glyphs are SVG from `Icons.tsx`; the tooltip is a portalled `rounded-sheet` panel
  above `z-[70]`, 12px text, max 190px wide.
- **Avatars** — circles with explicit width/height (never `fill`-stretched, or the radius
  becomes an ellipse). 36px in message rows, 32px default, 30px in dense lists, 24px
  smallest, 64px on the profile card. A missing or broken image becomes a solid black
  circle — never a broken-image glyph.
- **Presence** — a 6px dot before a 12px muted status label (5px gap), coloured by
  `--presence-*`. Never an avatar ring, never a background tint, never text alone.
- **Empty states** — centred ink/muted text on the page colour, no illustration that
  competes with the log.

## 12. Accessibility

- **Contrast** — at the specified appearance: ink on page 18.4:1 (light) / 16.9:1 (dark);
  ink on a panel 12.2:1 minimum (light, black photo) and 10.0:1 minimum (dark, white photo);
  `--text-muted` never below 6.6:1. `--text-faint` is for non-essential fine print only and
  is never placed on a field.
- **Presence is never the only signal** — the dot always sits next to a status label, so
  colour blindness degrades to text, not silence.
- **Reduced motion** — honoured globally (§7); no animation is required to understand a
  state.
- **Touch targets** — 36px minimum on coarse pointers, 44px for the rail icons and the
  lightbox close.
- **Focus** — §8.1, an accepted and documented trade-off: fill change instead of a ring.
- **Text** — all strings come from the zh/en dictionaries; layouts tolerate the longer
  English label and the taller CJK line box. No truncation as a layout strategy unless a
  tooltip exists.
- **Glass legibility** — with a busy photo, the 78% veil plus the 25.6% panel keeps body
  text above 12:1; a surface that cannot reach that at the specified coverage does not use
  glass (photo-in-card, lightbox).

## 13. Do and don't

### Do

- Build hierarchy from the ink ladder (`canvas` → `canvas-soft` → `field` →
  `field-strong`) and 1px hairlines.
- Use `rounded-control` (10px) for anything clickable and `rounded-sheet` (14px) for
  anything that floats and frames.
- Keep circles for people, presence, toggles and counts — nowhere else.
- Read colours from tokens, always; the user may have replaced them.
- Use `--ink` opacity stops for selected / active / hover states.
- Reach for `Button`, `Modal`, `ScrollArea`, `DialogProvider` before writing a new shell.
- Give every new animation a rhythm (120/140ms) and an offset (2/4/8px) from §7.
- Assume the specified appearance: glass panels at 25.6% with 10px blur, on a photo.

### Don't

- Don't add a brand accent, a gradient on UI chrome, or a coloured section band.
- Don't add a shadow to a card, panel, button or row. Only dialogs, menus and the profile
  card lift.
- Don't put a focus ring back on. Feedback is fill, not outline.
- Don't animate `height` / `max-height` / `padding`.
- Don't use `light-dark()` or a literal hex inside a component.
- Don't draw a native scrollbar or put `overflow-y-auto` on a bare `div` without
  `ScrollArea`.
- Don't use emoji as icons; `Icons.tsx` is the icon set.
- Don't use `--text-faint` for anything a user must read.
- Don't duplicate the glass percentages; they are derived once in `globals.css` and
  `appearanceColors.ts`.
- Don't veil or blur a photo that is itself the card's background (invite banner).

## 14. Maintenance and provenance

This document started as an analysis of **Mobbin's** design language (the gallery-white,
monochrome, Saans-set system the first version of this client copied) and is now the
product's own specification. Where it deliberately left the original:

| Original (Mobbin) | AnotherCord | Why |
|---|---|---|
| Saans at 652 / 456 / 300 | Google Sans 400–700 (tokens kept, values resolve) | Saans is commercial; Google Sans is OFL and subsets to ~36 KB |
| 16px / 24px radii | 10px / 14px | Dense chat lists; 24px on a message row wastes vertical rhythm |
| Every control a stadium pill | Pill only for avatars, dots, toggles, counts | User feedback: pill buttons read as toys in a list |
| 2px ink focus ring | No focus ring at all | Explicit product decision (§8.1) |
| Monochrome only, no semantic colour | Danger + presence + chart palette | A chat client must show state and errors |
| 1.38 body line-height | 1.6 body, 19px message line box | The UI is mostly CJK; message text is 15.5px |
| Fixed white canvas | A photo behind 40% glass panels, 10px blur | Appearance settings, specified in §9 |
| No transparency | Glass is part of the design, not an add-on | Uniform surfaces at any coverage (§6.4) |

Keeping it true:

1. Change a token in `web/src/app/globals.css` (or the formulas in
   `web/src/lib/appearanceColors.ts`), then update the matching table here in the same
   commit. Never let the two drift.
2. When adding a component, add its one-line spec to §11. If it needs more than a line, it
   is a new pattern: give it a section and say why it exists.
3. Numbers in this document were read from the code, not estimated. If a size, contrast
   ratio or percentage here disagrees with the running interface, the interface is right.
