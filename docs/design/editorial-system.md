# Editorial Design System

Direction: **warm kitchen**, defined in the root [`DESIGN.md`](../../DESIGN.md) (source of truth for colors, components, breakpoints, touch targets and Motion). Cream canvas, espresso ink, bold sans headlines, rounded photo cards, pill controls and a single terracotta accent derived from the logo. This file documents how that system is implemented.

Implementation: Tailwind CSS v4 `@theme inline` tokens in `src/app/globals.css`. Token **names are stable** (they predate the redesigns); their values point at `--nm-*` CSS variables so the public site can switch to a dark theme (`<html data-theme="auto">` + `prefers-color-scheme: dark`; admin stays light). Literal `white`/`black` never invert: use them only on photos, video and the logo.

## 1. Color Tokens

| Token | Light | Dark | Use | Contrast (light, on cream) |
|---|---|---|---|---|
| `--color-cream` | `#FBF7F0` | `#1C1612` | Page canvas | — |
| `--color-paper` | `#FFFDF9` | `#262019` | Raised surfaces: cards, inputs, e-book block | — |
| `--color-linen` | `#F5EEE3` | `#221B16` | Subtle surfaces: chips, meta tiles, footer | — |
| `--color-sand` | `#EDE3D4` | `#2F2820` | Image placeholders, icon buttons | — |
| `--color-charcoal` | `#2B2118` | `#F3ECE0` | Headings, ink | 14.8 : 1 |
| `--color-stone` | `#4A3F35` | `#D9CFC2` | Long-form text, deks | 9.6 : 1 |
| `--color-muted` | `#6B5E52` | `#B3A696` | Meta text (AA on cream and linen) | 5.9 : 1 |
| `--color-hairline` | `#E6DCCD` | `#3A3128` | Decorative borders | — |
| `--color-edge` | `#8F7F6D` | `#7D6D5C` | Input/control borders | 3.6 : 1 |
| `--color-brand` | `#EE8005` | same | Logo orange: decoration only, never text | 2.6 : 1 |
| `--color-terracotta` | `#B45309` | `#F0A35E` | Accent fills (CTA, buy), focus ring, tab indicator | 4.7 : 1 |
| `--color-terracotta-deep` | `#92400E` | `#F5B479` | Accent **text** on any light surface, fill hover | 6.6 : 1 |
| `--color-terracotta-tint` | `#F8E7D2` | `#3A2A1C` | Pills, newsletter card, blockquotes, step numbers | — |
| `--color-on-accent` | `#FFFFFF` | `#1C1612` | Text on terracotta / olive fills | 5.0 : 1 on accent |
| `--color-olive` | `#4F5D27` | `#A9B87A` | Success, completed steps, delivery note icon | 6.7 : 1 |
| `--color-olive-tint` | `#E8ECD6` | `#2C3120` | Checked ingredient wash, delivery note | — |
| `--color-earth` | `#7A5230` | `#D2A47A` | Secondary labels | 6.4 : 1 |
| `--color-danger` | `#B42318` | `#F28B7B` | Form errors | 6.2 : 1 |

Rules: text ≥ 4.5:1 (WCAG AA), control borders ≥ 3:1. Accent text uses `terracotta-deep` (plain `terracotta` drops to 4.4:1 on `linen`). Accent covers < 10% of a viewport, except the newsletter card (tint).

## 2. Typography

Loaded with `next/font/google` (self-hosted, `display: 'swap'`) in `src/app/fonts.ts`, exposed as CSS variables on `<html>`.

| Role | TR / EN | AR |
|---|---|---|
| Display, H1–H3, wordmark, prices | Plus Jakarta Sans 700/800 (`latin`, `latin-ext`) | IBM Plex Sans Arabic 700 |
| Body, deks, UI, forms | Inter 400–600 | IBM Plex Sans Arabic 400–600 |

`font-serif` remains as a legacy alias of the body sans. No italics anywhere (Arabic has none; the modern system doesn't need them). Locale switch: `[data-script=arabic]` (on `<html>` or any subtree) swaps all three families to IBM Plex Sans Arabic, sets tracking to 0 and adds leading.

Type scale (fluid, `clamp`):

| Token | Size | Line height | Tracking (Latin) |
|---|---|---|---|
| `display` | clamp(2.5rem, 1.4rem + 4.6vw, 5.25rem), weight 800 | 1.02 | -0.04em |
| `h1` | clamp(2.125rem, 1.5rem + 2.6vw, 3.75rem), 800 | 1.06 | -0.035em |
| `h2` | clamp(1.625rem, 1.3rem + 1.4vw, 2.5rem), 800 | 1.12 | -0.025em |
| `h3` | 1.3125rem, 700 | 1.3 | -0.015em |
| `dek` | 1.1875rem | 1.6 | 0 |
| `body` | 1.125rem | 1.75 | 0 |
| `ui` | 0.9375rem | 1.5 | 0 |
| `eyebrow` | 0.75rem, 600, uppercase (Latin only) | 1.2 | 0.08em |

Headings use `text-wrap: balance`. Measure: article body `68ch`; recipe card `min(100%, 48rem)`.

## 3. Layout & Shape

- Containers: `content` 720px (article), `wide` 1152px (article hero image, e-book detail), `page` 1280px (home, archives). Side gutter 16px on phones, 24px from `sm`.
- Radii: `--radius-card` 1.25rem (cards, images); 2rem for hero/feature images, recipe card, e-book banner and newsletter card; `rounded-pill` for every button, chip and segmented control.
- Shadows: `shadow-card` (soft, resting) and `shadow-lift` (covers, hover).
- Home: hero = headline + two pill CTAs (start) beside a full-bleed **feature card** (image, gradient overlay, title + meta chips in white). Then "Latest" in a 3-column card grid (lead excluded), then the dark e-book banner.
- Images: `aspect-[4/3]` cards, `aspect-[16/10]` article hero, `aspect-[4/5]` feature card. Image-less posts get a category-tinted gradient with a bowl glyph (`EditorialImage`), never an empty grey box.
- Motion (DESIGN.md › Motion): 150–400ms, `transform`/`opacity` only, `--ease-editorial` (ease-out) or `--ease-standard`.
  - Fade-up: add `data-reveal` (or `data-reveal="soft"` for 8px) to a wrapper. `RevealScript` (inline `<head>` script) animates it with the Web Animations API, 60ms stagger capped at 300ms; skipped under reduced motion and without JS, so content is never hidden.
  - Card hover: inner card `motion-safe:hover:-translate-y-1` + `lift-shadow` utility (a pre-rendered `::after` shadow fading in; `box-shadow` itself is never animated). Images zoom 4% over 400ms (`motion-safe:`).
  - Category tabs: one indicator bar sliding with `translateX` + `scaleX` (300ms, `ease-standard`); last position kept in `sessionStorage` so it slides across page navigations.
  - Buy button: `motion-safe:active:scale-[0.97]` for 150ms.
  - Reduced motion: lifts, zooms, slides and the press scale are off (`motion-safe:`), global durations drop to ~0.
- **RTL:** logical utilities only (`ms/me/ps/pe/start/end/text-start`); directional icons use `rtl:-scale-x-100`.

## 4. Component: Recipe Card

Location: `src/components/recipe/RecipeCard.tsx` (server) + `RecipeCardInteractive.tsx` (client island). Data source: `post_translations.ingredients_json` / `instructions_json` + `posts` time/servings fields. Anchor: `#recipe` ("Jump to recipe" button at article top, `scroll-margin-top` for sticky header).

### Anatomy

```
┌───────────────────────────────────────────────────────────┐
│ [eyebrow: RECIPE]                         [Print] [Pin/Save]│
│ Title (h2, display font)                                    │
│ ★★★★★ 4.9 (128)                                             │
│ ┌─────────┬─────────┬─────────┬──────────┬──────────────┐  │
│ │ Prep 20m│ Cook 35m│ Rest 1h │ Total 1h55│ Serves [−]8[+]│  │
│ └─────────┴─────────┴─────────┴──────────┴──────────────┘  │
│ Servings: [½×] [1×] [2×] [3×]        Units: [Cups | Grams] │
│ ── Ingredients ─────────────────────────────────────────── │
│  For the dough                                              │
│  ☐ 500 g  bread flour                                       │
│  ☑ 1½ tsp salt  (room temperature)      ← struck, olive    │
│ ── Instructions ────────────────────────────────────────── │
│  1  Whisk the flour…                     [⏱ 10:00]         │
│ ── Notes ───────────────────────────────────────────────── │
│ [E-book callout, compact variant — optional]               │
└───────────────────────────────────────────────────────────┘
```

### Behavior

| Feature | Spec |
|---|---|
| Servings multiplier | Presets `0.5× 1× 2× 3×` + stepper (1–48). `factor = servings / baseServings`. Only items with `scalable: true` scale; `quantity: null` renders name only. Ranges scale both ends. |
| Quantity formatting | `src/services/recipe/format-quantity.ts` (pure, unit-tested). Rounds to nearest common fraction (⅛ ¼ ⅓ ½ ⅔ ¾) for volume units; grams round to 1 g (< 100 g) or 5 g. TR/EN: Unicode fractions. AR: `Intl.NumberFormat('ar', { maximumFractionDigits: 2 })` with decimals (fractions read poorly in RTL). |
| Unit toggle | Shown only if every scalable item has `unitGrams`. Preference stored in `localStorage` (`nm:units`). |
| Ingredient checkboxes | Native `<input type="checkbox">` inside `<label>` (whole row clickable, 44px min target). Checked → `line-through text-stone bg-olive-tint`. State persisted in `localStorage` key `nm:recipe:{postId}:{locale}` (ingredient `id`s), cleared via "Reset" link. |
| Step tracking | Clicking a step marks it done (same persistence). Optional per-step timer when `timerSeconds` set (client only, `aria-live="polite"` announcement). |
| Cook mode | Toggle requests Screen Wake Lock API; hidden if unsupported. |
| Print view | `/[locale]/recipes/[slug]/print` route + `@media print` stylesheet: only the card; black on white; no images except optional small hero; QR/short URL in footer; current multiplier and unit choice passed via query (`?s=16&u=g`). `window.print()` from the Print button. Page breaks avoided inside groups (`break-inside: avoid`). |
| Accessibility | Card is `<section aria-labelledby>`; meta as `<dl>`; ingredients `<ul>` per group with `<h4>`; instructions `<ol>`; multiplier changes announced via `aria-live`. |
| RTL | Checkbox column on `start`, timer on `end`; step numbers use locale digits. |

### JSON-LD (`src/services/seo/recipe-jsonld.ts`)

Generated server-side from the **base** (1×) data, rendered once per page in `<script type="application/ld+json">` with `<` escaped to `<`.

```json
{
  "@context": "https://schema.org",
  "@type": "Recipe",
  "name": "<title>",
  "description": "<dek>",
  "image": ["<1600w url>", "<1080w 4:3 url>", "<1080w 1:1 url>"],
  "author": { "@type": "Person", "name": "Naif Mutfak" },
  "datePublished": "<ISO 8601>",
  "inLanguage": "<tr|en|ar>",
  "prepTime": "PT20M", "cookTime": "PT35M", "totalTime": "PT1H55M",
  "recipeYield": ["8", "8 servings"],
  "recipeCategory": "<category label>",
  "recipeCuisine": "<cuisine>",
  "keywords": "<comma-joined keywordsJson>",
  "recipeIngredient": ["500 g bread flour", "1½ tsp salt"],
  "recipeInstructions": [
    { "@type": "HowToSection", "name": "For the dough",
      "itemListElement": [{ "@type": "HowToStep", "text": "Whisk the flour…", "url": "<canonical>#step-1", "image": "<url>" }] }
  ],
  "aggregateRating": { "@type": "AggregateRating", "ratingValue": 4.9, "ratingCount": 128 }
}
```

`aggregateRating` emitted only when real ratings exist. Sections without titles emit flat `HowToStep` arrays. Validated in tests against a Zod schema mirroring Google's required/recommended fields.

## 5. Component: In-Article E-book Callout

Authored in `body_md` with a directive (rendered via unified/remark → hast → React; **no runtime MDX eval** — Workers forbids `eval`/`new Function`):

```md
::ebook{product="sourdough-basics" variant="compact"}
```

Component: `src/components/commerce/EbookCallout.tsx` (server) + `BuyButton.tsx` (client). Data via `services/catalog` (product + translation + variant for the reader's locale; falls back to TR content variant with a "Turkish edition" badge if no variant exists in that language).

```
╭──────────────────────────────────────────────────────────╮ full: bg-paper card, hairline border, rounded-[2rem], soft logo-orange glow
│ ╭────────╮  E-KİTAP (eyebrow, terracotta-deep)              │
│ │ cover  │  Sourdough Basics (h2, 800)                      │
│ │ 3:4    │  Subtitle (dek, stone) · 180 pages · PDF         │
│ │ lift   │  ₺349,00 (32px, 800) · price note                │
│ ╰────────╯  [      Buy the e-book →      ]  ← 52px accent   │
│             ✓ PDF is emailed after payment… (DeliveryNote)  │
╰──────────────────────────────────────────────────────────╯
compact: paper card, hairline border, 56px cover, small accent pill button
inline:  tint pill row — label · linked title · price
```

The delivery note (`DeliveryNote.tsx`, olive tint) always sits directly under the buy button; the same block layout is used on the e-book page.

| Aspect | Spec |
|---|---|
| Variants | `full` (default, after 2nd–3rd section) · `compact` (inside recipe card notes, cover 64px) · `inline` (single text line + link) |
| Price | `Intl.NumberFormat(locale, { style: 'currency', currency })` with `tr→TRY`, `en→USD`, `ar→SAR`. Note under price: "Final price & tax shown at checkout" (MoR may localize). |
| CTA | Accent pill button, 52px height (44px `sm`), full width in the sale block, opens MoR overlay via `POST /api/checkout` (payments.md). Loading state with spinner; error inline in `text-danger`. Arrow icon `rtl:-scale-x-100`. |
| Placement rules | Max one `full` callout per article; never above the fold; never inside the ingredient list. |
| Analytics | `data-ebook-callout={productSlug}` + `data-placement`; subscriber/checkout `source='ebook_callout'`. |
| Accessibility | `<aside aria-label>`; cover `alt` from `product_translations.cover_alt`; button text includes product title for screen readers. |

## 6. Other Core Components (tokens summary)

- **Logo:** the official round logo (`public/brand/logo-{96,192}.webp`, source 1080 px JPEG) beside the "Naif Mutfak" wordmark (Jakarta 800, always LTR). Also used for the favicon (`src/app/icon.png`, `apple-icon.png`), the default share image (`src/app/[locale]/opengraph-image.jpg`), e-book cover placeholders, the admin menu and the global 404.
- **Header:** sticky, cream/85 with backdrop blur, hairline bottom border, logo at `start`. Nav links are 44px pill hovers; on phones they move to a scrollable second row. Locale switcher is a segmented pill (TR · EN · ع) with endonyms as accessible names.
- **Story card (recipe card):** paper card, 20px radius, 8px inset 4:3 image (16px radius) with category pill at `start`/top and a ▶ badge at `end`/bottom when the post has a video, then time/difficulty chips, 2-line title (accent on hover), 2-line dek. Whole card is clickable (stretched link). Grid: 1 → `sm` 2 → `lg` 3 → `xl` 4 columns.
- **Category tabs** (`CategoryTabs.tsx`): one horizontally scrolling row of real links (48px), sliding terracotta indicator, end-edge fade; replaces the old chip wrap.
- **Video recipe block** (`VideoRecipeBlock.tsx` + `VideoFacade.tsx`): YouTube poster + play button; the `youtube-nocookie` iframe loads only after a click (never autoplay, muted or not). Stacked on phones, 7/5 columns from `lg`. Shown above the recipe card (`#video`) and as the home "Video tarifler" section. The stored `videoMode` column is ignored.
- **Article header:** start-aligned in the 720px column: category pill link, H1, dek, "Naif Mutfak · date · N dk okuma" (`services/content/reading-time.ts`, 200 wpm), meta chips, "Tarife geç" + "Videoyu izle" actions.
- **Recipe card:** paper, 2rem radius, meta tiles in `linen`, servings as a segmented pill control, ingredients as rounded checkable rows, steps with tinted number circles (olive when done).
- **Newsletter:** tint card with soft glow; email field and button joined in one pill.
- **Footer:** `linen` band: logo + tagline + social buttons (44px), "Keşfet" and "Kategoriler" (first six + "Tümü") columns, copyright.
- **Buttons:** accent pill (`terracotta` → `terracotta-deep` on hover, `on-accent` text) for primary actions and purchases; secondary paper pill with `edge` border. Focus ring: 2px accent outline, 3px offset.
