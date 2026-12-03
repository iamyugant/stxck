# Stxck brand kit

The logo, colours and usage rules for Stxck. Written for people who are not designers: more "do"s than "don't"s.

![Stxck logo on its dark and light backgrounds](presentation/slides/slide-03.png)

## 1. The logo

**The idea.** The x in Stxck is drawn as two price lines crossing. The blue line rises, the coral line falls, and they meet at one point. That is the product's promise in a shape: Stxck shows the case for a stock and the case against it, side by side.

**The mark is the letter.** Most fintech logos use an arrow, a shield or a globe. This one is built from the name's own x, so the symbol and the wordmark are the same drawing at two sizes.

| Version | File | Use it for |
| --- | --- | --- |
| **Wordmark** (primary) | `stxck-wordmark.svg`, `-dark` | The default logo. The x is the two-colour crossover; the other letters are one colour. |
| **Symbol** | `stxck-symbol.svg` | Avatars, social profile pictures, app headers, stickers. |
| **Symbol, small cut** | `stxck-symbol-small.svg` | Anything under 32 px. Heavier arms, no gap, so it stays readable. |
| **Horizontal lockup** | `stxck-horizontal.svg`, `-dark` | Where the mark and the name must appear together, such as store listings and slide headers. |
| **Stacked lockup** | `stxck-stacked.svg`, `-dark` | Square or narrow spaces, posters, swag. |
| **App icon** | `stxck-app-icon.svg` | iOS, Android, desktop and PWA icons. |

Light versions have charcoal letters. `-dark` versions have white letters. The blue and coral never change.

In running text, write **Stxck** with a capital S. The logo is lowercase; text is not.

### Construction

Every shape is a filled outline built from straight lines and circular arcs on a 256-unit grid, so nothing depends on a font or a stroke setting. The arms are 44 units thick and sit at exactly 45 degrees. The blue arm passes over the coral one with a 9-unit gap. The wordmark is monoline geometric lettering, 24 units thick, with a 128-unit x-height; the x in it is the symbol, scaled to fit.

The source is `brand/source/build_logo.py`. Change the numbers at the top of the file and run it to regenerate every master:

```bash
python3 brand/source/build_logo.py kit brand/logo/svg
```

## 2. Clear space

Keep a clear zone of **1 × the arm thickness** on every side of the logo, where the unit is the thickness of one arm of the crossover x, in whichever version you are using. It works out to roughly a fifth of the symbol's width. The zone scales with the logo; never use a fixed distance.

## 3. Minimum size

| Version | Screen | Print |
| --- | --- | --- |
| Wordmark | 72 px wide | 20 mm wide |
| Horizontal lockup | 112 px wide | 30 mm wide |
| Stacked lockup | 72 px wide | 20 mm wide |
| Symbol | 32 px (full cut) | 8 mm |
| Symbol, small cut | 16 px | 6 mm |

Below 32 px the gap in the full symbol closes up, so switch to the small cut. The favicon and app icon already use it.

## 4. Colour

| Name | Role | HEX | RGB | CMYK |
| --- | --- | --- | --- | --- |
| **Electric Blue** | Main | `#0A84FF` | 10, 132, 255 | 96, 48, 0, 0 |
| **Coral Orange** | Main | `#FF6B35` | 255, 107, 53 | 0, 58, 79, 0 |
| **Teal** | Main | `#32C6B7` | 50, 198, 183 | 75, 0, 8, 22 |
| **Charcoal Blue** | Support | `#1D2D44` | 29, 45, 68 | 57, 34, 0, 73 |
| **Slate Gray** | Support | `#3E5C76` | 62, 92, 118 | 47, 22, 0, 54 |
| **White** | Neutral | `#FFFFFF` | 255, 255, 255 | 0, 0, 0, 0 |
| **Ivory** | Neutral | `#F5F7FA` | 245, 247, 250 | 2, 1, 0, 2 |
| **Charcoal Black** | Neutral | `#121212` | 18, 18, 18 | 0, 0, 0, 93 |

![The Stxck palette](palette.png)

CMYK values are conversions from the screen colours. Proof them on the real paper before a print run. No Pantone matches are claimed; ask the printer to match from a swatch book.

**Proportion.** About 60% neutral, 30% support, 10% main colours. Blue is the action colour, so buttons and links are blue. Coral is the single highlight on a page.

**What the colours mean.** Teal means price up and coral means price down. Nothing else is teal: confirmations, live and on-states use blue, and a flat zero is neutral. Coral is never a call to action, because a coral button would read as a loss. The only filled teal and coral buttons are Buy and Sell in the trade ticket, where the colour is the order's direction.

`tokens.css` has the colours as CSS variables, plus role names (`--color-action`, `--color-positive`, `--color-negative`) so components never use a raw hex.

### Contrast: read this before building screens

Measured with the WCAG formula. AA needs 4.5:1 for normal text and 3:1 for large text and graphics.

| Text colour | on White | on Ivory | on Charcoal Blue | on Charcoal Black |
| --- | --- | --- | --- | --- |
| Charcoal Blue | 13.90 AAA | 12.95 AAA | n/a | n/a |
| Slate Gray | 7.01 AAA | 6.53 AA | n/a | n/a |
| White | n/a | n/a | 13.90 AAA | 18.73 AAA |
| Electric Blue | **3.65 large only** | **3.40 large only** | **3.81 large only** | 5.14 AA |
| Coral Orange | **2.84 fails** | , | 4.90 AA | 6.61 AA |
| Teal | **2.12 fails** | , | 6.55 AA | 8.83 AAA |

Three consequences:

1. **White text on Electric Blue is 3.65:1.** It fails AA at normal size. For a primary button, use a bold label of at least 18.66 px, or use Charcoal Black text (5.14:1).
2. **Coral and Teal cannot be text on a light background.** On white or ivory, show gains and losses with a coloured arrow or marker next to charcoal text. On a dark surface, both work as text.
3. **Charcoal Blue is the home of the full-colour mark.** Everything in the palette passes AA on it, which is why the app icon, the favicon and the `-dark` logos all sit on it.

## 5. Approved logo and background pairs

| Background | Use |
| --- | --- |
| White, Ivory | Full-colour wordmark or lockup (light version) |
| Charcoal Blue, Charcoal Black | Full-colour wordmark or lockup (`-dark` version) |
| Electric Blue | One-colour white or one-colour Charcoal Black only |
| Coral Orange, Teal | One-colour Charcoal Blue only |
| Photographs | One-colour white or black on a calm area, or the app-icon tile |

One-colour versions (`-black`, `-white`, `-mono-0a84ff`, `-mono-1d2d44`) are in `logo/svg/`.

## 6. Typography

- **Interface and body:** Satoshi, weights 400, 500 and 700. This is what the app already loads from Fontshare.
- **Fallback:** `'Satoshi', ui-sans-serif, system-ui, -apple-system, 'Segoe UI', sans-serif`
- **Licence:** Satoshi is distributed free through Fontshare; check its current terms before embedding it in print work.
- **The wordmark is not a font.** It is drawn from lines and arcs. Never retype "stxck" in a font and call it the logo.

## 7. Don'ts

- Don't stretch, squash or rotate the logo.
- Don't recolour the arms. Blue rises, coral falls, always.
- Don't swap which arm is on top. Blue passes over coral.
- Don't use the full symbol below 32 px; use the small cut.
- Don't add shadows, outlines, gradients or glows.
- Don't put the light logo on a dark background, or the dark logo on a light one.
- Don't place the logo on a busy photo without the app-icon tile.
- Don't rebuild the lockup: keep the symbol and wordmark in the proportions supplied.

## 8. What's in this folder

| Path | What it is |
| --- | --- |
| `logo/svg/` | 28 vector masters: colour, dark, black, white, one-colour; symbol, wordmark, horizontal, stacked |
| `logo/png/` | Transparent PNGs of the main versions (symbol 1024 px, lockups 2400 px wide) |
| `icons/` | favicon (svg, ico, 16 and 32 px), apple-touch, 192 and 512 px, maskable, app icon at 1024 px, `site.webmanifest`, `head-snippet.html` |
| `palette.json`, `palette.svg`, `palette.png`, `tokens.css` | Colours as data, as a swatch sheet and as CSS variables |
| `presentation/` | The presentation board (`board.html`) and its five slides as PNG |
| `concepts.png` | The three directions that were explored, for the record |
| `source/` | The scripts that generate every file above |

## 9. Where it is applied

The kit is applied to the app. What changed, and where to look:

- **Colour:** `src/styles/tokens.css` holds the palette and the role tokens (`--action`, `--action-text`, `--up`, `--down`, `--text-1` to `--text-4`). The neutral ramp is built in OKLCH from Charcoal Blue's hue, and Charcoal Blue itself is the overlay surface.
- **Logo:** `src/components/Logos.jsx` draws the crossover x (top bar, favicon), the wordmark and the loader from `src/lib/brandMarks.js`, which `brand/source/build_logo.py` generates. Re-run `python3 brand/source/build_logo.py react src/lib/brandMarks.js` after changing the geometry.
- **Browser surfaces:** `public/` has the favicon, apple-touch icon, 192 and 512 px icons, the maskable icon and the manifest; `index.html` sets the theme colour.
- **Contrast:** primary buttons use a near-black label on Electric Blue, small blue text uses `--action-text`, and `--text-4` was raised until it passed AA. Teal and Coral are text only on dark surfaces; the error toast, which is light, uses `--down-strong`.

The app uses the wordmark wherever the name appears (landing, sign-in, drawer), so the crossover x shows once. The lockups are for store listings and slides.

One colour in the app is outside the brand palette: the amber warning (`--warn`), because the palette has no warning hue. It marks genuine warnings and the weak steps of the password meter, and never appears in the logo or on marketing pages.

## 10. Honest limits

- **No trademark clearance.** A search of the skill's bundled library of 1,432 logos for x-shaped and crossing-stroke marks found nothing close, but that is a design check, not a legal one. Run a trademark search before relying on the mark commercially.
- **Masters are filled outlines with overlapping parts.** They render correctly on screen and in print. A vinyl cutter or embroidery machine wants fully merged shapes: open a master in a vector editor and run Unite.
- **The reversed (white) versions are the same weight as the dark ones.** White on dark looks slightly heavier; thin it by hand if a use is critical.
- **The weave gap disappears below about 32 px.** That is why the small cut exists.
- **The CMYK values are conversions, not proofs.**
- **Mockup text on the presentation board is placeholder.** The domain and the person's name in those mockups are sample copy from the generator, not real.
