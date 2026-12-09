# Bizagist design direction

**Identity:** A sports-editorial publication for Nigerian readers: brisk, informed, locally grounded, and confident. Sports leads the product (about 80%); general news remains visible without competing for the first position in navigation.

Bootstrap 5.3 via CDN supplies grid, utilities, and accessible behavior only. The custom stylesheet loads after the Bootstrap CSS link and overrides Bootstrap 5.3 variables. Component appearance comes from Bizagist CSS: no stock navbar, default blue buttons, generic rounded cards, or Bootstrap-looking homepage. Do not add a Bootstrap package.

## Palette and contrast

```css
:root {
  color-scheme: light;
  --bz-ink: #0D0D26;
  --bz-bone: #F3EEE3;
  --bz-amber: #FFB000;
  --bz-amber-text: #8A5200;

  --bz-muted: #59564F;
  --bz-rule: #C9C1B3;
  --bz-rule-strong: #81796C;
  --bz-ink-hover: #1B1B3A;
  --bz-bone-hover: #E9E1D2;
  --bz-amber-active: #E39C00;
  --bz-focus-on-bone: #8A5200;
  --bz-focus-on-ink: #FFB000;
  --bz-card-shadow: 0 8px 24px rgb(13 13 38 / 8%);

  --bz-page: var(--bz-bone);
  --bz-surface: var(--bz-bone);
  --bz-text: var(--bz-ink);
  --bz-text-muted: var(--bz-muted);
  --bz-border: var(--bz-rule);
  --bz-accent: var(--bz-amber);
  --bs-body-bg: var(--bz-page);
  --bs-body-color: var(--bz-text);
  --bs-primary: var(--bz-ink);
}
```

The tokens are semantic so a later dark palette can remap `--bz-page`, `--bz-surface`, text, border, and focus tokens. `color-scheme: light` is intentional; no dark mode is being built now.

Measured WCAG contrast ratios, rounded to two decimals using the supplied hex colors:

| Text or control foreground | Background | Ratio | Use |
|---|---|---:|---|
| Bone `#F3EEE3` | Ink `#0D0D26` | 16.46:1 | Main inverse text |
| Ink `#0D0D26` | Bone `#F3EEE3` | 16.46:1 | Main text and button text |
| Amber `#FFB000` | Ink `#0D0D26` | 10.39:1 | Amber text/highlights on ink only |
| Ink `#0D0D26` | Amber `#FFB000` | 10.39:1 | Text on amber CTA/active-like fill |
| Ink `#0D0D26` | Active amber `#E39C00` | 8.18:1 | Text on pressed amber fill |
| Amber-text `#8A5200` | Bone `#F3EEE3` | 5.52:1 | Text, labels, and icons on bone |
| Muted `#59564F` | Bone `#F3EEE3` | 6.33:1 | Small metadata on bone |
| Bone `#F3EEE3` | Hover ink `#1B1B3A` | 14.35:1 | Inverse text on hovered ink control |
| Ink `#0D0D26` | Hover bone `#E9E1D2` | 14.66:1 | Text on hovered bone surface |
| Amber `#FFB000` | Bone `#F3EEE3` | 1.58:1 | Fails; never use amber as text or a lone control boundary on bone |
| Ink `#0D0D26` | Amber-text `#8A5200` | 2.98:1 | Fails; do not pair these colors |
| Amber `#FFB000` | Amber-text `#8A5200` | 3.49:1 | UI boundary only; not normal text |

The muted token `#59564F` on bone is intended for small metadata; validate it in the design token check before implementation and do not weaken it. `--bz-rule` is decorative hairline only, not the sole boundary of an essential control. For a focus ring on bone, use `--bz-focus-on-bone` (`#8A5200`, 5.52:1); on ink use `--bz-focus-on-ink` (`#FFB000`, 10.39:1). A dual-color outline can be used at boundaries where the background is unknown. Amber on bone is limited to fill, border, or underline where a stronger contrasting edge/text also communicates the control; prefer amber-text for visible text and use amber's darkened token for an essential standalone focus/outline. Normal text must reach 4.5:1, large text and meaningful UI graphics 3:1.

**Palette implementation note:** `--bz-amber-text` against ink is 2.98:1, just below the 3:1 UI/large-text threshold and well below normal text requirements. Do not use it on ink. Bone on ink and amber on ink provide compliant inverse treatments.

## Typography and spacing

- Headlines and article body: readable editorial serif with a Google Fonts stylesheet link if approved by performance/privacy policy; suggested `Newsreader` with Georgia fallback.
- Navigation, controls, metadata, labels: sans serif; suggested `Inter` with system sans-serif fallback.
- Load only the needed weights, use `font-display: swap`, and retain system fallbacks for slow mobile connections.
- Scale: display 2.75–3.5rem desktop / 2rem mobile; H1 2.25–3rem / 1.8–2.25rem; H2 1.5–2rem; H3 1.2–1.4rem; article body 1.125rem with 1.65 line-height; UI 1rem; metadata/kicker at least 0.75rem with strong contrast.
- Article body max width: about 70ch. Line lengths for other reading lists stay comfortable and headings wrap naturally.
- Spacing uses a 4px base with common steps 4, 8, 12, 16, 24, 32, 48, 64px. Generous whitespace separates editorial blocks.
- Breakpoints: small phones default; 576px wider phone; 768px tablet; 992px desktop; 1200px wide desktop. Use layout changes only when content needs them.
- Border radius: 0–2px for editorial frames; 3px max for controls. Avoid pill-shaped generic SaaS cards. Card shadow is rare; hairline rules carry structure.

## Styling and interaction rules

- Primary button: amber fill, ink text; strong rectangular shape, clear hover/pressed state, 44px minimum touch target. Secondary: ink fill with bone text. Tertiary: underlined text link.
- Links: ink with clear underline; hover can add an amber underline on bone using a 2px rule (underline is a decoration, text itself remains ink). On ink, use bone text with amber underline.
- Focus: visible 3px outline with offset, dark amber on bone and amber on ink. Never suppress browser focus without replacement.
- Kicker above headlines: uppercase or small caps, category/group or desk label, letter-spaced, never too faint.
- Category labels: compact editorial labels with border or rule; avoid rounded pills as the default. Amber fill with ink text is reserved for featured/urgent editorial markers.
- Responsive behavior is mobile-first; no hover-only action or hidden keyboard focus.
- Motion is brief and purposeful; respect `prefers-reduced-motion: reduce` and disable smooth scrolling/reading animations when requested.

## Signature details

1. **Numbered Trending rail:** A compact ranked list with oversized serif numerals, hairline dividers, and topic kickers. On desktop it sits beside secondary stories; on mobile it follows the lead story. Ranking is editorial/manual initially, not live-score-derived.
2. **Amber reading rule:** A thin amber progress rule at the top of an article advances with reading position. It is decorative; article title and progress text remain available to assistive technology, and reduced-motion disables animated transitions.
3. **Desk kicker and rule:** Every story card begins with a small category/desk kicker and a short hairline rule. Hover adds a restrained amber underline to the headline; color never carries category meaning alone.

## Component notes

- **Masthead:** Strong Bizagist wordmark in ink; date line and thin rules; sport-first category nav grouped under sports and general. On narrow screens, preserve the wordmark/date and provide an accessible menu control. Do not resemble a stock Bootstrap navbar.
- **Trending ticker:** A compact popular-story ticker sits below the masthead navigation. Keep the ink-and-amber label fixed over a theme-aware surface track, with semantic text, amber-text category kickers, strong top/bottom rules, and a matching right-edge fade; pause on pointer hover, keyboard focus, and pointer hold. Respect reduced motion with a static horizontal scroller and no duplicate stories.
- **Lead story:** Largest headline, clear kicker, image with fixed aspect ratio, short excerpt, and visible byline/date. It dominates the homepage without a centered generic welcome hero.
- **Secondary story:** Medium headline/image treatment, editorial divider, no uniform card tile treatment.
- **Compact story:** Headline, kicker and metadata in a dense ruled list; useful for latest/trending side rail.
- **Post actions:** Place Like, Comment, and Share directly below the cover image and before the article body. Each action has a 44px circular inline-SVG button and a visible adjacent label/count. Like changes from outline to filled heart and exposes `aria-pressed`; pending disables repeat clicks, and optimistic changes roll back with a toast on failure. Logged-out Like and Comment route to Login with a safe return path and one-time notice. Share uses the native share sheet when available, otherwise a keyboard-accessible link menu.
- **Comments:** Place the comments section after the article body and before related stories. Use newest-first, plain-text comments, visible author/date, bounded comment input with a live counter, paginated loading, and confirmation before an allowed delete. Keep loading, empty, error, and signed-out states explicit.
- **Footer social links:** Render only configured non-empty URLs as 44px inline-SVG links with accessible names and safe new-tab attributes. Never invent social handles or URLs.
- **Newsletter (inactive):** Keep the labelled signup form visibly marked “Coming soon” and disabled until an approved signup endpoint is available.
- **Footer:** Use ink surfaces, hairline-separated responsive columns, sport-first category links, and accessible 44px controls; omit Follow when no social URLs are configured.
- **Toast:** Custom ink surface, bone text, optional amber indicator/icon, close button with accessible name; `aria-live="polite"` for success and assertive only for urgent failures.
- **Confirm dialog:** Ink/bone contrast, explicit action and cancel buttons, focus trap/restore, destructive consequence in plain language. Delete action is not styled as an ambiguous generic primary CTA.
- **Skeleton:** Bone/ink-tinted blocks matching final geometry and aspect ratios; subtle pulse only when motion is allowed. No spinner for feeds, article detail, or admin tables.
- **Empty/error states:** Editorially specific copy, a useful next action, and clear retry where possible. Error messages do not expose internals.
- **Admin table:** Ink header/labels, bone rows, hairline divisions, compact status badges, responsive stacked rows on phones, filters and pagination. Draft/published status has text as well as color.
- **Forms:** Visible labels, helper text, counters, inline errors, strong focus, and Markdown preview. Slug preview and published-slug warning are adjacent to the slug field.
- **Images:** Lazy-load below the fold, eager-load only the lead/LCP image, set width/height or aspect ratio, use appropriately sized modern formats and responsive sources, and avoid large downloads over mobile data.

## Example microcopy

- Empty feed: **“The desk is quiet for now. Check back shortly, or browse the latest from the sports desk.”**
- Empty category: **“No stories in this section yet. The next one will land here.”**
- No search results: **“No match for that search. Try a team, league, player, or a shorter phrase.”**
- 404: **“This story has left the newsroom. Head back to the front page and pick another.”**
- Failed load: **“We couldn't bring this page in. Give it another try.”**
- Logged-out like prompt: **“Sign in to back this story. We'll bring you right back here.”**
- Delete confirmation: **“Delete this story for good? Its likes will go with it. This can't be undone.”**

## Why this doesn't look generic

The page follows newspaper hierarchy instead of a SaaS hero-and-grid formula: a real masthead, desk labels, a dominant lead story, ruled secondary reading, and a ranked rail. Ink, bone, and carefully limited amber establish a specific editorial voice. Custom typography and component CSS override Bootstrap's visual defaults, while Bootstrap remains a practical layout/accessibility toolkit. Nigerian sports taxonomy and concise newsroom microcopy make the content structure feel local and purposeful.

## Annotated wireframes

These are content/layout sketches, not visual assets. `====` marks hairline rules; `[image]` reserves a fixed-ratio responsive image; `*` marks an annotation.

### Homepage — mobile

```text
┌──────────────────────────────┐
│ BIZAGIST              [menu] │ * Masthead; date sits below wordmark
│ WEDNESDAY · SPORTS FIRST     │
├──────────────────────────────┤
│ [Sport nav: Football ▾]      │ * Horizontally scrollable, keyboard usable
│ [General ▾]                  │
├──────────────────────────────┤
│ TRENDING NEWS [pause]        │ * Clipped horizontal headline ticker
│ [category] headline ···      │
├──────────────────────────────┤
│ FOOTBALL · EXPLAINER         │ * Kicker + lead story hierarchy
│ [       lead image       ]   │ * Fixed ratio; eager-load only if LCP
│ Lead headline spans          │
│ several strong serif lines   │
│ Excerpt · Byline · Date      │
├──────────────────────────────┤
│ SECONDARY STORIES            │
│ BASKETBALL · ANALYSIS        │
│ Headline                     │ * Ruled editorial rows, not equal cards
│ ---------------------------- │
│ BOXING · EXPLAINER            │
│ Headline                     │
├──────────────────────────────┤
│ TRENDING                     │ * Numbered rail follows lead on mobile
│ 01  Headline                 │
│ 02  Headline                 │
│ 03  Headline                 │
├──────────────────────────────┤
│ Latest list · Pagination     │
│ Footer                       │
└──────────────────────────────┘
```

### Homepage — desktop

```text
┌──────────────────────────────────────────────────────────────────────┐
│ DATE LINE                         B I Z A G I S T          Search    │ * Rules frame masthead
├──────────────────────────────────────────────────────────────────────┤
│ FOOTBALL  BASKETBALL  BOXING & MMA  ATHLETICS  TENNIS  F1  | NIGERIA… │ * Sport-first grouped nav
├──────────────────────────────────────────────────────────────────────┤
│ TRENDING NEWS [pause] · category + moving headlines ···               │ * Pausable, clipped story ticker
├───────────────────────────────────────────────┬──────────────────────┤
│ FOOTBALL · EXPLAINER                          │ TRENDING             │
│ ┌─────────────────────────┐ Lead headline     │ 01  Story             │ * Dominant lead
│ │       lead image        │ in large serif    │ ───────────────────  │
│ └─────────────────────────┘ Excerpt/byline    │ 02  Story             │ * Numbered, ruled rail
├────────────────────────────┴──────────────────┤ 03  Story             │
│ SECONDARY STORIES                              │                      │
│ [image] Kicker + headline     [image] Kicker   │                      │ * Unequal editorial blocks
│             + headline                         │                      │
├────────────────────────────────────────────────┴──────────────────────┤
│ LATEST: compact ruled headlines · pagination                          │
└──────────────────────────────────────────────────────────────────────┘
```

### Post page

```text
┌──────────────────────────────────────────────────────────────────────┐
│ Masthead + grouped category nav                                      │
├──────────────────────────────────────────────────────────────────────┤
│ Home / Football                                                      │ * Breadcrumbs
│ FOOTBALL · EXPLAINER                                                 │ * Kicker
│ Article headline in strong serif, readable measure                   │
│ Byline · Published date · 6 min read                                  │
│ ┌──────────────────────── article cover ───────────────────────────┐ │ * Fixed image ratio + alt text
│ └──────────────────────────────────────────────────────────────────┘ │
│ [Like] 4   [Comment] 12   [Share]                                      │ * Visible labels/counts
│             ┌──────────────── ~70ch article body ────────────────┐   │
│             │ Markdown headings, paragraphs, lists               │   │ * Raw HTML disabled
│             │ Reading progress rule at viewport top               │   │
│             │ Tags: arsenal · premier-league                       │   │
│             └─────────────────────────────────────────────────────┘   │
│ Comments / sign-in form / paginated discussion                      │
│ Related stories / footer                                             │
└──────────────────────────────────────────────────────────────────────┘
```

### Category page

```text
┌──────────────────────────────────────────────────────────────────────┐
│ Masthead + grouped category nav                                      │
├──────────────────────────────────────────────────────────────────────┤
│ SPORT / FOOTBALL                                                     │ * Group + section title
│ Football                                                             │
│ Explainers, analysis and the stories shaping the game.               │
├───────────────────────────────────────────────┬──────────────────────┤
│ Lead category story                           │ TRENDING IN FOOTBALL │
│ [image] Kicker + large headline               │ 01  Headline         │
│                                               │ 02  Headline         │ * Responsive rail
├───────────────────────────────────────────────┴──────────────────────┤
│ Latest football stories · filters/tags · pagination                  │
└──────────────────────────────────────────────────────────────────────┘
```

### Admin post list

```text
┌──────────────────────────────────────────────────────────────────────┐
│ BIZAGIST ADMIN                              [New story]              │
├──────────────────────────────────────────────────────────────────────┤
│ Posts   Categories                                                   │ * Admin navigation
│ Posts                                                               │
│ [All status ▾] [Category ▾] [Featured ▾] [Search........]           │ * Labeled filters
├──────────────┬──────────────┬───────────────┬──────────┬─────────────┤
│ TITLE        │ CATEGORY     │ UPDATED       │ STATUS   │ ACTIONS     │
├──────────────┼──────────────┼───────────────┼──────────┼─────────────┤
│ Story title  │ Football     │ date          │ DRAFT    │ Edit · ...  │ * Status text + badge
│ Story title  │ Nigeria      │ date          │ PUBLISHED│ Edit · ...  │
│ Story title  │ Boxing       │ date          │ FEATURED │ Edit · ...  │ * Featured toggle is explicit
├──────────────┴──────────────┴───────────────┴──────────┴─────────────┤
│ Rows per page / pagination                                          │
└──────────────────────────────────────────────────────────────────────┘
```

On mobile, the admin table becomes stacked labeled records with the same filters and actions; controls remain keyboard accessible and touch sized.

## Dark mode

This section supersedes the earlier light-only implementation note. Dark mode is selected with `:root[data-theme="dark"]` and remaps the existing semantic tokens. The page uses `#0D0D26`, raised surfaces use `#16163A`, text uses `#F3EEE3`, muted text uses `#B8B3A6`, controls and rules use `#6A6A88` or stronger `#7C7C9C`, and ink bands use the distinct `#070716`. Amber remains `#FFB000`; button text on amber remains dark ink `#0D0D26`. Native controls and scrollbars follow `color-scheme: dark`.

Measured WCAG contrast ratios for the implemented dark palette, rounded to two decimals:

| Foreground | Background | Ratio | Applied to |
|---|---|---:|---|
| Text `#F3EEE3` | Page `#0D0D26` | 16.46:1 | Body copy, headings, icons |
| Text `#F3EEE3` | Surface `#16163A` | 15.00:1 | Inputs, dialogs, code blocks |
| Text `#F3EEE3` | Ink band `#070716` | 17.27:1 | Navigation, footer, toasts |
| Muted `#B8B3A6` | Page `#0D0D26` | 9.10:1 | Metadata, helper text |
| Muted `#B8B3A6` | Surface `#16163A` | 8.29:1 | Placeholders, secondary copy |
| Muted `#B8B3A6` | Alternate row `#202043` | 7.44:1 | Admin table metadata |
| Amber `#FFB000` | Page `#0D0D26` | 10.39:1 | Links, kickers, focus ring |
| Amber `#FFB000` | Surface `#16163A` | 9.47:1 | Accent text and focus ring |
| Amber `#FFB000` | Ink band `#070716` | 10.91:1 | Sport navigation and band accents |
| Focus ring `#FFB000` | Page `#0D0D26` | 10.39:1 | Focused controls |
| Focus ring `#FFB000` | Surface `#16163A` | 9.47:1 | Focused surface controls |
| Focus ring `#FFB000` | Ink band `#070716` | 10.91:1 | Focused inverse controls |
| Button text `#0D0D26` | Amber fill `#FFB000` | 10.39:1 | Primary and destructive buttons |
| Button text `#0D0D26` | Active amber `#E39C00` | 8.18:1 | Pressed/hover button state |
| Control border `#6A6A88` | Page `#0D0D26` | 3.65:1 | Input/button boundaries |
| Control border `#6A6A88` | Surface `#16163A` | 3.33:1 | Raised control boundaries |
| Strong rule `#7C7C9C` | Page `#0D0D26` | 4.73:1 | Strong dividers |
| Strong rule `#7C7C9C` | Surface `#16163A` | 4.31:1 | Raised-surface dividers |
| Heart outline `#F3EEE3` | Page `#0D0D26` | 16.46:1 | Unliked heart icon |
| Published badge text `#D6F5E0` | Published badge `#17382B` | 10.99:1 | Published status |
| Draft badge text `#F3EEE3` | Draft badge `#3B311E` | 11.04:1 | Draft status |

All reported text pairs exceed 4.5:1; control boundaries and focus indicators exceed 3:1. Amber is reserved for dark backgrounds in dark mode, and the lighter ink bands remain distinct from the page through their dedicated band token.
