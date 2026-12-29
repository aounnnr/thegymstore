# Design system notes

## Visual hierarchy

One primary action per screen (red filled button), secondary actions use the glass button, everything else is text. Headline > tagline > body > fine print by size AND contrast (`on-surface` > `on-surface-variant`).

## 8-point grid

Spacing tokens `--g1..--g16` (8, 16, 24, 32, 48, 64, 96, 128 px) in `globals.css`. Layout gaps and section padding use the `gutter-*` / `section-*` tokens, which are multiples of 8. Small component padding may use 4 px steps.

## Type scale

Defined as Tailwind tokens: display-xl 72/76, display-lg 56/60, headline-lg 36/42, headline-md 28/34, headline-sm 22/28, title-lg 20/26, title-md 16/22, body-lg/md/sm, label-lg/md/sm, mono. Mobile variants exist for the two display sizes. Do not add one-off font sizes.

## Hero, glass and light

- Full-bleed hero: starts under the sticky header, fills the first screen (`min-h` = viewport minus header).
- Layered glass (`.glass`, `.glass-strong`): tinted gradient fill + blur + inner highlight + two shadows. Used on the header, mobile menu, cookie banner and secondary hero button.
- Ambient light (`.ambient`): two slow-drifting blurred red glows behind the hero.
- All motion is disabled under `prefers-reduced-motion`.

## Micro-interactions (`src/components/fx/`)

| #   | Name               | Where it is used                                                        |
| --- | ------------------ | ----------------------------------------------------------------------- |
| 01  | Toggle Squash      | Cookie settings switches                                                |
| 02  | Hold to Confirm    | Every admin delete/erase button (hold ~1 s, keyboard Space/Enter works) |
| 03  | Magnetic Button    | Hero "Shop now"                                                         |
| 04  | Tab Pill Glide     | `PillTabs` component (ready; use for filters/tabs)                      |
| 05  | Skeleton Handoff   | `loading.tsx` skeletons, then page content fades in (`content-in`)      |
| 06  | Button to Progress | Place order, all admin Save buttons, data request                       |
| 07  | Origin-Aware Menu  | Mobile menu grows from the top-right menu button                        |
| 08  | Search Expand      | Header search icon expands to an input                                  |
| 09  | Velocity Tilt      | Product cards (mouse only)                                              |
| 10  | Liquid Heart       | Product cards; saved items live in `/wishlist` (this device only)       |

## Contrast

Checked against WCAG AA (4.5:1 text): white on surface 20:1, grey text on surface 10:1, white on brand red 4.7:1. Brand red as _text_ on dark was 4.25:1, so text uses #ff5c6c (6.7:1) via a scoped override; brand red stays for fills. Borders of inputs use `outline` (#7a7a79, 4.6:1).
