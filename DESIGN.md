---
name: Stxck
description: An AI stock analyst on a Charcoal Blue shell, where blue rises, coral falls, and the two meet at one crossover.
colors:
  action: "#0a84ff"
  action-hover: "#3d9aff"
  action-text: "#54a8ff"
  action-ink: "#121212"
  up: "#32c6b7"
  down: "#ff6b35"
  down-strong: "#b83800"
  warn: "#fdb022"
  charcoal-blue: "#1d2d44"
  slate: "#3e5c76"
  ivory: "#f5f7fa"
  charcoal-black: "#121212"
  gray-950: "#070f1a"
  gray-900: "#0c1522"
  gray-875: "#121c2b"
  gray-850: "#162233"
  gray-800: "#1b293e"
  gray-750: "#1d2d44"
  gray-700: "#2b3a4f"
  gray-600: "#435165"
  gray-500: "#667384"
  gray-400: "#939fb1"
  gray-300: "#c2cbd9"
  text-1: "#f5f7fa"
  text-2: "#c2cbd9"
  text-3: "#939fb1"
  text-4: "#8593a7"
typography:
  display:
    fontFamily: "Satoshi, ui-sans-serif, system-ui, -apple-system, Segoe UI, sans-serif"
    fontSize: "56px"
    fontWeight: 500
    lineHeight: 1.15
    letterSpacing: "-0.02em"
  headline:
    fontFamily: "Satoshi, ui-sans-serif, system-ui, -apple-system, Segoe UI, sans-serif"
    fontSize: "32px"
    fontWeight: 500
    lineHeight: 1.15
    letterSpacing: "-0.02em"
  title:
    fontFamily: "Satoshi, ui-sans-serif, system-ui, -apple-system, Segoe UI, sans-serif"
    fontSize: "17px"
    fontWeight: 500
    lineHeight: 1.15
    letterSpacing: "-0.02em"
  body:
    fontFamily: "Satoshi, ui-sans-serif, system-ui, -apple-system, Segoe UI, sans-serif"
    fontSize: "14px"
    fontWeight: 400
    lineHeight: 1.55
  label:
    fontFamily: "Satoshi, ui-sans-serif, system-ui, -apple-system, Segoe UI, sans-serif"
    fontSize: "12px"
    fontWeight: 500
    lineHeight: 1.4
rounded:
  xs: "4px"
  sm: "6px"
  md: "8px"
  lg: "12px"
  xl: "16px"
  full: "999px"
spacing:
  s-1: "4px"
  s-2: "8px"
  s-3: "12px"
  s-4: "16px"
  s-5: "20px"
  s-6: "24px"
  s-8: "32px"
  s-10: "40px"
  s-12: "48px"
  s-16: "64px"
components:
  button-primary:
    backgroundColor: "{colors.action}"
    textColor: "{colors.action-ink}"
    rounded: "{rounded.md}"
    height: "40px"
    padding: "0 16px"
  button-primary-hover:
    backgroundColor: "{colors.action-hover}"
  button-ghost:
    backgroundColor: "{colors.gray-850}"
    textColor: "{colors.text-1}"
    rounded: "{rounded.md}"
    height: "40px"
    padding: "0 16px"
  button-ghost-hover:
    backgroundColor: "{colors.gray-800}"
  button-danger:
    textColor: "{colors.down}"
    rounded: "{rounded.md}"
    height: "40px"
    padding: "0 16px"
  card:
    backgroundColor: "{colors.gray-875}"
    textColor: "{colors.text-1}"
    rounded: "{rounded.lg}"
    padding: "16px 20px"
  input:
    backgroundColor: "{colors.gray-950}"
    textColor: "{colors.text-1}"
    rounded: "{rounded.md}"
    height: "40px"
    padding: "0 12px"
  chip:
    backgroundColor: "{colors.gray-850}"
    textColor: "{colors.text-2}"
    rounded: "{rounded.sm}"
    height: "22px"
    padding: "0 8px"
  modal:
    backgroundColor: "{colors.charcoal-blue}"
    textColor: "{colors.text-1}"
    rounded: "{rounded.xl}"
    padding: "20px 24px"
  popover:
    backgroundColor: "{colors.charcoal-blue}"
    textColor: "{colors.text-1}"
    rounded: "{rounded.lg}"
    padding: "6px"
---

# Design System: Stxck

## Overview

**Creative North Star: "The Crossover"**

Both sides of the trade meet at one point. The x in the logo is two price lines crossing, blue rising and coral falling, and that single move is the only thing the brand owns: it is the logo, the loader, and the only place the two colours touch. Everything else is quiet. A Charcoal Blue shell, a navy ramp tinted from it, Ivory text, flat bordered surfaces, and one blue button per decision.

This is a replacement world pinned by the brand kit (`brand/GUIDELINES.md`, `brand/palette.json`), not a catalog world. The system is dark-first and dense: an icon rail, a 56px top bar, a chat column and an insight rail. Colour carries meaning before any label is read. Teal is up, coral is down and the single highlight, blue is action. Imagery is absent; the product is numbers, cards and a mark.

**Key Characteristics:**
- Navy ramp built in OKLCH at hue 257 from Charcoal Blue; `gray-750` is Charcoal Blue itself.
- Blue is action and selection. Coral is down and the lone highlight, and is never a primary action. Its only filled button is Sell in the trade ticket, paired with a teal Buy, because order side is direction.
- Flat cards with hairline borders; only overlays float.
- Satoshi at 400 and 500, one family for everything.
- The crossover mark is also the loader.

## Colors

A narrow brand palette (Electric Blue, Coral Orange, Teal) on a Charcoal Blue neutral ramp. Components read role tokens (`--action`, `--up`, `--text-1`), never the raw brand hex.

### Primary
- **Electric Blue** (`action`, #0a84ff): fills for the primary button, selected toggles and the rising arm of the mark. Its label is near-black `action-ink` (5.14:1), never white (3.65:1).
- **Lifted Blue** (`action-text`, #54a8ff): small blue text, icons, focus rings, input focus border and info states. The brand blue is only 3.8:1 on Charcoal Blue, so small blue marks use this lighter value. `action-hover` (#3d9aff) is the primary button hover fill.

### Secondary
- **Teal** (`up`, #32c6b7): price up and the Buy side, and nothing else. Confirmations, live and on-states use blue; a flat zero is neutral (`is-flat`), not a gain. Soft fill `rgba(50,198,183,0.12)`.
- **Coral** (`down`, #ff6b35): losses, sell, errors, the falling arm of the mark, and the single highlight on a screen. Soft fill `rgba(255,107,53,0.12)`.
- **Strong coral** (`down-strong` #b83800): for the light Ivory error toast only, where brand coral fails contrast.

### Tertiary
- **Warning Amber** (`warn`, #fdb022): a UI state colour for stale data and cautions. It is outside the brand palette, which has no warning hue; keep it to state tags and notice boxes.

### Neutral
- **Charcoal Blue ramp** (`gray-950` #070f1a through `gray-300` #c2cbd9): `gray-900` page, `gray-950` sunken (inputs, segmented tracks), `gray-875` card surface, `gray-850` raised, `gray-800` hover, `gray-750` (= Charcoal Blue) active and overlay, `gray-700` toggle track.
- **Ivory text tiers:** `text-1` Ivory (#f5f7fa) primary, `text-2` (#c2cbd9) secondary, `text-3` (#939fb1) captions and labels, `text-4` (#8593a7) quietest. `text-4` passes AA on page and cards but drops to 4.45:1 on the overlay; use `text-3` there.
- **Hairlines:** white at 6% (`line`), 10% (`line-2`), 16% (`line-3`).

### Named Rules
**The Blue Is Action Rule.** Blue means a thing can be pressed or is selected. It is never decoration and never a gain.

**The Coral Is Never A Primary Action Rule.** Coral reads as a loss, so no call to action is coral. The only coral-filled button is Sell in the trade ticket (`.btn--down`, a solid fill with a Charcoal Black label), next to a teal Buy (`.btn--up`), because the side of an order is direction and colouring the confirm by side prevents mis-clicks.

**The Two Colours Touch Once Rule.** Blue and coral meet only in the crossover mark. Do not place them as adjacent decorative fills.

**The Tinted Neutral Rule.** Every surface comes from the hue-257 ramp. No pure black or grey backgrounds.

## Typography

**Display Font:** Satoshi (with ui-sans-serif, system-ui, -apple-system, Segoe UI, sans-serif)
**Body Font:** Satoshi, same stack
**Label/Mono Font:** none; figures use Satoshi with tabular numerals.

**Character:** One geometric sans carried by weight alone. Headings and emphasis sit at 500, reading text at 400. Hierarchy comes from size and colour.

### Hierarchy
- **Display** (500, 56px, 1.15): landing hero headline only.
- **Headline** (500, 32px, 1.15): large screen titles, hero greeting, landing section headlines.
- **Title** (500, 17-24px, 1.15): modal titles (17px), section heads (20-24px).
- **Body** (400, 14px, 1.55): chat prose, cards, tables. Large body is 15px. Prose uses `text-wrap: pretty`; headings use `text-wrap: balance`.
- **Label** (500, 11-13px, 0 to 0.03em): captions, table heads, chips, tags, metric terms. Sentence case.

### Named Rules
**The Tabular Figures Rule.** Every price, percentage and quantity uses `font-variant-numeric: tabular-nums` so columns align and live updates do not jitter.

**The Two Weights Rule.** 400 and 500 only. Emphasis is size or colour; the best value in a comparison row takes the primary text colour.

## Layout

The app is a three-column grid inside `.app-window`: a 64px icon rail, a flexible main column, and a 312px insight rail, under a 56px top bar. The rail collapses to 0 on narrower screens (breakpoints at 1279, 1199, 1023, 760 and 520px), and below 760px the modals become bottom sheets and the metric grid goes two-up. Spacing follows a 4px grid (4, 8, 12, 16, 20, 24, 32, 40, 48, 64). Cards pad 16px by 20px. The marketing site caps content at 1200px.

## Elevation & Depth

Flat by default. Depth comes from tonal steps of the navy ramp and hairline borders, never from shadows on cards. Only overlays float, and they are Charcoal Blue (the lightest surface) so they separate from the page by value as well as shadow.

### Shadow Vocabulary
- **Overlay** (`0 0 0 1px var(--line-2), 0 24px 48px -12px rgba(0,0,0,.6), 0 8px 16px -8px rgba(0,0,0,.4)`): modals and command palette.
- **Pop** (`0 0 0 1px var(--line-2), 0 12px 32px -8px rgba(0,0,0,.55)`): popovers, menus, dropdowns.

### Named Rules
**The Only Overlays Float Rule.** A card, rail or table never carries a drop shadow. If it floats above the page, it is an overlay and uses `--overlay` with one of the two shadows above.

## Shapes

Softly rounded rectangles on a six-step scale: 4px (code, tags), 6px (chips, small controls), 8px (buttons, inputs, icon buttons), 12px (cards, popovers), 16px (modals), 999px (toggles, the send button, the floating Latest and toast pills). Borders are 1px hairlines. Avatars and ticker monograms are circles. The crossover mark is the only distinctive silhouette: two 45-degree arms, blue passing over coral.

## Components

### Buttons
- **Shape:** 8px radius, 40px high (32px sm, 44px lg, 48px xl), 16px side padding.
- **Primary:** Electric Blue fill, near-black label at weight 500. Hover lifts to #3d9aff. Press scales to 0.98.
- **Ghost:** raised navy fill with a `line-2` border; hover moves one step up the ramp and strengthens the border.
- **Quiet / Danger:** quiet is text-only with a faint hover fill; danger is a coral outline with a coral-soft hover. Sell and buy fills use coral and teal with near-black labels, within the trade modal only.
- **Disabled:** opacity 0.4.

### Cards / Containers
- 12px radius, `gray-875` surface, 1px `line` border, 16px by 20px padding, no shadow. Data cards put a 500-weight title with a caption-size note beneath.

### Inputs / Fields
- 40px high, 8px radius, `gray-950` sunken fill, `line-2` border. Focus moves the border to `action-text` and adds a 3px `info-soft` ring. Labels are always visible above the field at 13px, 500.
- Segmented controls sit in a sunken 8px track; the active segment lifts to `gray-750`, or to teal-soft or coral-soft for buy and sell.

### Chips and Tags
- Static chip: 22px, 6px radius, faint white fill. Filter chip: 30px, 8px radius, hairline border; active takes the selection tint (`action-soft` fill, `action-text` label, a 45% blue hairline), the same language as the active rail icon. The rail marks its active item with that tint, never a bar beside it. Amber tag: 20px, 4px radius, for stale or caution labels.

### Navigation
- A 64px icon rail on the left with tooltips (Ivory chip, inverse text), and a 56px top bar holding the crossover mark, model switch, market status and search. Popover items are 36px high with a one-step hover.

### Overlays, Toasts and Notices
- Modals are Charcoal Blue, 16px radius, scale-and-rise in over 320ms. On phones they become bottom sheets.
- Toasts are Ivory with inverse text. Success and info icons are brand blue; errors use `down-strong`.
- Notice boxes are 8px radius with a 7% tinted fill and 22% tinted border in coral, amber, blue or teal.

### Crossover Mark and Loader (signature)
- The mark ships as a full cut (gap between arms, 32px and up) and a gapless heavier small cut (under 32px), both generated from `brand/source/build_logo.py` into `src/lib/brandMarks.js`. Blue always passes over coral.
- The loader is the crossover: the arms arrive from opposite corners, cross, hold, then release over 1.5s. The resting state is the finished x. Under `prefers-reduced-motion` it becomes an opacity-only breathe, never frozen.

### Avatars and Ticker Monograms
- Circles tinted from a fixed hue set (185, 198, 212, 228, 245, 257), teal to blue only, chosen by hashing the text, so no avatar introduces a hue the brand does not own.

### Motion
- Easing `cubic-bezier(0.2, 0.8, 0.2, 1)`; durations 120ms (hover), 200ms (state, pop), 280ms (enter, modal), 150ms (modal exit). Properties animated are opacity, transform, colour and background. Reduced motion collapses all durations.

## Do's and Don'ts

### Do:
- **Do** use `action-text` (#54a8ff) for any blue text or icon under large size, and `action` only for fills.
- **Do** pair every blue fill with the near-black `action-ink` label.
- **Do** mark gain and loss with teal and coral on dark surfaces, and with an arrow or marker plus charcoal text on light ones.
- **Do** use `text-3` instead of `text-4` on the overlay surface.
- **Do** switch to the small mark cut below 32px.
- **Do** keep cards flat with a hairline and let only overlays carry a shadow.
- **Do** show loading as the crossover, and keep an opacity-only fallback for reduced motion.

### Don't:
- **Don't** make coral a button fill or use it as a decoration; it means loss, and it is the one highlight on a screen.
- **Don't** put white text on Electric Blue.
- **Don't** add kickers or eyebrow labels above headings; they were removed from the build.
- **Don't** add glow, gradient text, gradient fills or glass to the mark or to surfaces.
- **Don't** recolour the arms or swap which arm is on top.
- **Don't** introduce an avatar or monogram hue outside 185 to 257.
- **Don't** use a warm-yellow-on-navy fintech scheme or an upward-bar-chart logo.
- **Don't** use `warn` amber for anything but state (stale, caution).
