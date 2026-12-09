# Bizagist implementation plan

**Status:** Phase 2B approved. Slice 1 is underway; implementation proceeds one approved slice at a time.

## 1. Final folder structure

```text
Blog/
â”œâ”€â”€ AGENTS.md
â”œâ”€â”€ DESIGN.md
â”œâ”€â”€ PLAN.md
â”œâ”€â”€ README.md
â”œâ”€â”€ Backend/                         # Express + Mongoose API
â”‚   â”œâ”€â”€ .env                         # Isaac-managed; never inspect or commit
â”‚   â”œâ”€â”€ .env.example                 # Placeholder names/values only
â”‚   â”œâ”€â”€ package.json                 # CommonJS
â”‚   â”œâ”€â”€ index.js                     # Startup, middleware, routes, shutdown
â”‚   â”œâ”€â”€ config/                      # Environment validation and Atlas setup
â”‚   â”œâ”€â”€ controllers/                 # Request handlers
â”‚   â”œâ”€â”€ middleware/                  # Auth, role, validation, errors, limits
â”‚   â”œâ”€â”€ models/                      # Mongoose schemas
â”‚   â”œâ”€â”€ routes/                      # Express routers
â”‚   â”œâ”€â”€ scripts/
â”‚   â”‚   â”œâ”€â”€ seedAdmin.js             # Idempotent first-admin provisioning
â”‚   â”‚   â””â”€â”€ seedContent.js           # Removable categories and sample posts
â”‚   â”œâ”€â”€ tests/                       # Backend automated tests
â”‚   â”œâ”€â”€ validators/                  # Request schemas/rules
â”‚   â””â”€â”€ utils/                       # Focused shared helpers
â””â”€â”€ Frontend/                        # Vite + React
    â”œâ”€â”€ index.html                   # Bootstrap CDN and metadata defaults
    â”œâ”€â”€ package.json                 # ES modules
    â”œâ”€â”€ public/                      # Fallback/static assets
    â””â”€â”€ src/
        â”œâ”€â”€ main.jsx                 # React entry and providers
        â”œâ”€â”€ App.jsx                  # Route definitions
        â”œâ”€â”€ api/                     # Axios API modules
        â”œâ”€â”€ components/              # Shared UI components
        â”œâ”€â”€ context/                 # Auth state/provider
        â”œâ”€â”€ hooks/                   # Reusable hooks
        â”œâ”€â”€ layouts/                 # Public and admin layouts
        â”œâ”€â”€ pages/                   # Route-level pages
        â”œâ”€â”€ routes/                  # Protected route wrappers
        â”œâ”€â”€ styles/                  # Design tokens and component CSS
        â””â”€â”€ utils/                   # Formatting and Frontend validation
```

Root ignore file: `Blog/.gitignore` covers Backend and Frontend, excludes `.env` and `.env.*`, and keeps `.env.example` tracked.

This follows the style guide's focused files, Vite `src` layout, root `index.js`, and separated routes/controllers/models/middleware. The guide shows CommonJS for Node and ES modules for React; keep each package consistent. Express serves JSON only; the React app owns page rendering.

## 2. Mongoose models

Use timestamps and strict schemas. Define indexes explicitly and ensure indexes are built before relying on uniqueness. References use ObjectIds.

### User

- `name`: required trimmed string.
- `email`: required normalized lowercase string; unique index `{ email: 1 }`.
- `password`: bcrypt hash, required, excluded by default from queries and never serialized.
- `role`: `reader | admin`, default `reader`.
- `isActive`: boolean, default true.
- timestamps.
- Relationships: User authors Posts and owns Likes.

### Category

- `name`: required trimmed string.
- `slug`: required lowercase unique string; unique index `{ slug: 1 }`.
- `description`: optional trimmed string.
- `group`: required enum `sport | general`. This is the navigation grouping field: sports categories can appear first, followed by general news. It avoids a needless parent hierarchy while still supporting the requested grouped navigation. Add parent/child structure only if nested editorial sections become a real product need.
- `seeded`: boolean, default false; marks categories created by the content seed command.
- timestamps.
- Relationships: Category is referenced by Posts.

### Post

- `title`: required trimmed string with a maximum length.
- `slug`: unique lowercase URL slug generated from title; admin may edit after checking collisions. Editing a published slug warns that existing links will break.
- `excerpt`: required, bounded plain text.
- `content`: required Markdown stored as plain text.
- `author`: required User reference.
- `category`: required Category reference.
- `tags`: up to 5 lowercase trimmed strings for teams, leagues, and players (for example `arsenal`, `npfl`, `super-eagles`); validate length and deduplicate.
- `coverImage`: optional validated HTTPS URL.
- `coverImageAlt`: required when a cover image is present; descriptive text.
- `readTimeMinutes`: computed from Markdown word count on save using a documented reading-speed constant; never accepted as trusted Frontend input.
- `viewCount`: nonnegative integer, default 0; update atomically on qualifying detail views with an abuse-control policy.
- `featured`: boolean, default false; only admins can change it.
- `status`: `draft | published`, default `draft`.
- `publishedAt`: null until first publication; set consistently on publish/unpublish policy.
- `likeCount`: nonnegative integer, default 0; denormalized counter, see below.
- `seeded`: boolean, default false; seed cleanup targets only `seeded: true` records.
- timestamps.
- Indexes: unique `{ slug: 1 }`; `{ status: 1, publishedAt: -1 }`; `{ category: 1, status: 1, publishedAt: -1 }`; `{ featured: 1, status: 1, publishedAt: -1 }`; text index on `{ title: "text", excerpt: "text", tags: "text" }` with deliberate weights favoring title, then tags, then excerpt.
- Relationships: Post belongs to one author and category and has many Like records.

**Like count recommendation:** store `Post.likeCount` and update it atomically with Like insert/delete, ideally in a MongoDB transaction where the Atlas deployment supports transactions. This makes home/category feeds cheap and avoids aggregation for every card. Reconcile counts periodically or in an admin diagnostic. Unique `{ user: 1, post: 1 }` remains the source-level duplicate guard; update failures must roll back or be repaired safely.

**Search recommendation:** use MongoDB's text index over title, excerpt, and tags. This supports editorial discovery and tag terms without constructing user-controlled regular expressions. Bound query length, normalize input, and document MongoDB text search's stemming/scoring limitations; revisit Atlas Search only if relevance or autocomplete needs grow.

**Popular and Trending proposal:** `sort=popular` ranks published posts by `likeCount`, then `viewCount`, then `publishedAt`. The homepage/category â€œTrendingâ€ rail should use a seven-day rolling score, proposed as recent likes weighted more strongly than recent views, with a modest age decay so one old high-volume post does not dominate indefinitely. `Like.createdAt` supplies recent likes; measuring recent views requires a small daily-view bucket or analytics source because `viewCount` alone is lifetime total. Keep the initial score deterministic and admin-reviewable. On post detail, return up to three published related stories excluding the current post, ranked by shared tags first, same category second, and recency as a tie-breaker; project author `{ name }` only. Confirm the precise trend window/weights and whether daily view buckets are worth the extra data before implementation if this proposal is unclear.

### Like

- `user`: required User reference.
- `post`: required Post reference.
- `createdAt`: timestamp.
- Required unique compound index **`{ user: 1, post: 1 }`**; secondary `{ post: 1 }` index for maintenance/count work.
- Deleting a post cascade-deletes its Like records and adjusts the counter as one controlled operation.

## 3. API route table

Prefix: `/api/v1`. Responses use `{ error: { code, message, fields } }` for errors. Successful responses use JSON with explicit fields. Public post list/detail responses include `likeCount`, `likedByMe`, and author as `{ name }` only; never expose author email, role, or other fields. `likedByMe` is false for anonymous visitors. `optionalAuth` resolves a valid cookie when present and continues anonymously when absent/invalid without revealing drafts.

| Method | Path | Auth | Purpose |
|---|---|---|---|
| GET | `/health` | Public | Atlas readiness; 200 `{ "status": "ok", "database": "connected" }` or 503 `{ "status": "unavailable", "database": "disconnected" }` |
| POST | `/auth/register` | Public, rate-limited | Register reader and establish cookie session |
| POST | `/auth/login` | Public, rate-limited | Verify credentials and establish cookie session |
| POST | `/auth/logout` | Public with CSRF header | Clear session cookie safely |
| GET | `/auth/me` | Required | Current safe profile and role |
| GET | `/posts` | Optional | Published feed; page, limit, category, group, tag, search, featured filters; `sort=latest|popular` |
| GET | `/posts/:slug` | Optional | Published detail by slug; include like state/count, safe author `{ name }`, related stories, and increment view policy |
| GET | `/categories` | Public | Category navigation ordered sport first, then general |
| GET | `/categories/:slug/posts` | Optional | Published category feed with pagination |
| POST | `/posts/:postId/likes` | Required + CSRF | Create like idempotently and update count |
| DELETE | `/posts/:postId/likes` | Required + CSRF | Remove current user's like idempotently and update count |
| GET | `/admin/posts` | Admin | List posts including drafts; filters by status/category/featured/search |
| POST | `/admin/posts` | Admin + CSRF | Create post as draft or published |
| PATCH | `/admin/posts/:id` | Admin + CSRF | Edit content/metadata; validate slug changes |
| PATCH | `/admin/posts/:id/status` | Admin + CSRF | Publish/unpublish |
| PATCH | `/admin/posts/:id/featured` | Admin + CSRF | Toggle featured lead-story flag |
| DELETE | `/admin/posts/:id` | Admin + CSRF | Delete post and its likes |
| POST | `/admin/categories` | Admin + CSRF | Create category |
| PATCH | `/admin/categories/:id` | Admin + CSRF | Edit category |
| DELETE | `/admin/categories/:id` | Admin + CSRF | Delete only when no posts reference it; otherwise return conflict |

There is no separate `GET likes/me`: list and detail responses carry `likedByMe`, and the like/unlike endpoints return the updated state/count.

## 4. Authentication and CSRF

- Public registration always assigns `reader`; ignore/reject any submitted role.
- `Backend/scripts/seedAdmin.js` reads `ADMIN_NAME`, `ADMIN_EMAIL`, and `ADMIN_PASSWORD` from the validated environment. It is idempotent, never logs the password, and does not silently promote an existing account with conflicting identity.
- Hash user passwords with bcrypt. User minimum: 8 characters, a practical baseline that permits passphrases while avoiding an arbitrary composition rule; add a generous maximum compatible with bcrypt's byte limit and explain it in validation. Seed admin password minimum: 12 characters.
- JWT in an `httpOnly`, `secure` production, `SameSite=Lax` cookie; proposed lifetime 2 hours with no refresh token in the first release. Expired users log in again. Keep JWT secret outside code.
- CSRF: serve Frontend development traffic through the Vite proxy to Backend so browser requests appear same-origin; in production use same-site deployment/origin configuration, `SameSite=Lax`, and require a custom `X-Bizagist-Request: 1` header on every mutation including auth mutations. Validate `Origin` where present. CORS allows only `CLIENT_ORIGIN` with credentials. This layered approach blocks ordinary cross-site form requests; assess deployment topology before production.
- Required auth middleware verifies cookie and active user. Role middleware enforces `admin` on every admin route. Frontend protected route wrappers only control navigation and never replace Backend authorization.
- Login rate limit proposal: 5 failed attempts per account/IP combination per 15 minutes, with a general cap of 20 attempts per IP per 15 minutes; avoid permanent lockout and avoid logging email/password. Tune after observing real traffic.

## 5. Environment, security, and Express hardening


- Use Helmet with CSP directives allowing only required self/CDN assets, and configure cross-origin resource policy deliberately.
- CORS exact `CLIENT_ORIGIN`, credentials enabled; reject other origins.
- `express.json` size limit (proposed 1 MB; Markdown article size can be raised deliberately after measurement).
- Enable compression for JSON responses; avoid compressing already-compressed images.
- Use Morgan with a redacted/custom format that excludes cookies, authorization, email, IP where not needed, and request bodies. Keep logs useful without secrets or PII.
- Validate bodies, params, and queries; reject unknown fields; cap pagination (10 default, 50 maximum), search length, tags, Markdown length, and image URL protocol.
- Markdown rendering uses `react-markdown` with raw HTML disabled. Links should be sanitized/validated for unsafe protocols and optionally opened with safe rel attributes. No raw HTML is accepted.
- Protect cookie mutations with the CSRF design above, validate ownership where relevant, and enforce Backend roles.
- Use consistent error shape `{ error: { code, message, fields } }`; no stack traces or database details to clients.
- Connect to MongoDB Atlas successfully before listening; print the safe status `MongoDB connected`, never a URI or secret. Add graceful SIGTERM/SIGINT shutdown, stop accepting requests, and close the HTTP listener and Mongo connection.
- `GET /api/v1/health` returns HTTP 200 with `{ "status": "ok", "database": "connected" }` when Atlas is connected, otherwise HTTP 503 with `{ "status": "unavailable", "database": "disconnected" }`; do not include credentials or connection strings.
- `.env` values are out of scope for inspection and must never be printed or echoed.

## 6. Content format decision

Store Markdown as plain text and render with `react-markdown`, with raw HTML disabled. Compared with sanitized HTML, Markdown is easier to author, diff, review, seed, and keep portable; disabling raw HTML sharply reduces XSS surface and avoids an HTML sanitization pipeline. Add only vetted remark/rehype plugins if needed, and validate links/protocols. Rich embeds are out of scope initially.

## 7. Frontend pages and states

All pages have skeleton/loading, empty, and error behavior as applicable. Feed, post detail, and admin tables specifically use skeletons, not spinners. Pages set document title, meta description, and Open Graph metadata; route changes move focus to the main heading. A top-level error boundary catches render failures.

| Page | Route | States |
|---|---|---|
| Home feed | `/` | Lead/secondary/compact feed skeleton; empty feed; failed load with retry; pagination |
| Post detail | `/posts/:slug` | Article skeleton; not found; failed load; content, reading progress, like state |
| Category | `/categories/:slug` | Feed skeleton; empty category; missing category; retry and pagination |
| Search | `/search?q=...` | Results skeleton; no results; failed load; query retained in pagination |
| Register | `/register` | Form progress; field errors; API error; success navigation |
| Login | `/login` | Form progress; generic credential error; return-to navigation |
| Admin post list | `/admin/posts` | Table skeleton; no posts; failed load; filters and pagination |
| Admin post editor | `/admin/posts/new`, `/admin/posts/:id/edit` | Initial load; preview; validation; save/publish progress; unsaved warning |
| Admin categories | `/admin/categories` | Loading; empty list; failed load; create/edit/delete states |
| Not found | `*` | Friendly 404 and home link |

## 8. Frontend components and accessibility

- Layout: `Masthead`, `CategoryNav`, `MatchDayReservedSlot`, `PublicLayout`, `AdminLayout`, `Footer`.
- Editorial: `LeadStory`, `SecondaryStory`, `CompactStory`, `PostMeta`, `CategoryLabel`, `TrendingList`, `ReadingProgress`.
- Interaction: `SearchForm`, `Pagination`, `LikeButton`, `ToastRegion`, `ConfirmDialog`, `PostEditor`, `MarkdownPreview`, `CategoryForm`.
- States: `FeedSkeleton`, `ArticleSkeleton`, `AdminTableSkeleton`, `EmptyState`, `ErrorState`, `RouteErrorBoundary`.
- Routing/forms: `ProtectedRoute`, `AdminRoute`, labelled field components and field errors.
- Skip-to-content link; semantic landmarks/headings; keyboard support and visible focus; `aria-live` for toast and async status; reduced-motion media query; focus to main heading after route navigation.
- Lazy-load content images, specify width/height or fixed aspect ratio to prevent layout shift, use a lightweight local fallback image, and use responsive/compressed image sources. Avoid large images on mobile data; defer below-the-fold images.
- Target Lighthouse accessibility score >= 90 and manually review keyboard, contrast, and screen-reader flows.

## 9. Admin UX

The post table has skeleton loading, draft/published badges, filters for status/category/featured, and pagination. The editor includes Markdown live preview, character counters, generated slug preview, warning before changing an existing published slug, unsaved-changes warning, and a `feature this story` toggle. Show explicit save/publish status. Accessible confirmation dialog before deleting a post or category; category deletion is blocked with a clear reason when posts use it.

## 10. Bootstrap and visual system

Use Bootstrap 5.3 via CDN only for grid, spacing utilities, and accessible behavior. Load the project stylesheet after the Bootstrap CSS CDN link and override Bootstrap 5.3 CSS variables there. Do not install Bootstrap through npm. Build component appearance with Bizagist CSS; no default blue buttons, stock navbar/cards, or unmodified Bootstrap appearance. Bootstrap JS widgets, if needed, are initialized/disposed in React effects; prefer React-controlled dialog/toast state and do not add jQuery. See `DESIGN.md` for tokens, contrast measurements, wireframes, and component styling.

## 11. Seed content

Seed categories grouped sport-first: Football; Basketball; Boxing and MMA; Athletics; Tennis; Formula 1; Nigeria; Business; Entertainment. Football taxonomy may use category names or tags for Premier League, NPFL, Super Eagles, CAF, Champions League, Transfers. Do not create a deep parent tree initially; `group` determines nav grouping, and tags identify teams/leagues/players.

Prepare approximately 12 evergreen feature, explainer, and analysis posts in a human editorial voice. Examples: â€œHow the NPFL transfer window actually worksâ€; â€œA beginner's guide to boxing weight classesâ€; explainers on how league tables work, AFCON qualification formats, basketball positions, tennis scoring, Formula 1 race weekends, transfer windows, Nigerian sports development, and the business of sports rights. General-news pieces can cover durable explainers in Nigeria, business, and entertainment. No invented results, scores, injuries, transfer rumours, or quotes about real players, clubs, or people. Mark every seeded category and post with `seeded: true`; provide a single documented cleanup command that deletes only seeded records and associated likes.

Live scores and fixtures APIs are out of scope. The Frontend reserves a match-day strip location in the layout for a possible later phase without designing data contracts or UI behavior around a live provider.

## 12. README plan

Add root `README.md` with prerequisites, Atlas setup without exposing secrets, safe environment setup (copy `Backend/.env.example` to `Backend/.env` locally), required variable names, install/run commands for Backend and Frontend, Vite proxy behavior, admin seeding command, content seed/cleanup commands, test commands, and troubleshooting. Never include actual `.env` values.

## 13. Test strategy

Use Jest + Supertest for Backend (CommonJS) and Vitest for Frontend. Backend tests receive isolated test configuration and must never read `Backend/.env`, connect to the development Atlas database, or fall back to any configured development URI. Environment validation is tested by calling a pure validator with an injected environment object; dotenv loading happens only in the runtime entry path, not during test imports. Add tests in each relevant slice.

**Open choice for slice 2, not decided here:** unique-index and transaction tests can use either (1) `mongodb-memory-server` configured as a replica set, which is isolated and avoids Atlas credentials/network access but adds a binary/runtime dependency and may differ from Atlas behavior; or (2) a separately provisioned `bizagist_test` Atlas database, which exercises MongoDB more realistically but needs dedicated credentials, strict safeguards against ever selecting the development database, network access, and cleanup discipline. Choose the option with Isaac before implementing slice 2. Neither option may read the real `.env` or touch the development database.

Minimum coverage:

- Auth guards: missing, malformed, expired cookie; logout and CSRF header enforcement.
- Role checks: reader denied admin operations; admin allowed.
- Unique Like compound index: duplicate user/post pair rejected; different users/posts accepted (after the slice 2 test-database option is decided).
- Draft invisibility: public list, category list, and slug detail never reveal drafts, including with optional auth as a reader.
- Category-in-use deletion: returns conflict and preserves category.
- Also cover registration role assignment, slug collision, validation/error format, like count consistency, and idempotent seed scripts.

## 14. Small implementation slices and Isaac's manual checks

Add automated tests for each slice using Jest + Supertest for Backend and Vitest for Frontend. Update root `README.md` incrementally in every slice with the commands and behavior added in that slice. Every slice ends with these manual checks.

   - **How Isaac tests it (PowerShell):** From `C:\Users\USER\Documents\Projects\Blog\Backend`, run `npm.cmd test`, then `npm.cmd start`. Expect Jest tests to pass; startup prints `MongoDB connected` without a URI or credential, then reports the listening port. Open `http://localhost:<PORT>/api/v1/health`; connected JSON is `{ "status": "ok", "database": "connected" }` with HTTP 200. To verify ignore behavior, from `C:\Users\USER\Documents\Projects\Blog` run `git check-ignore -v Backend/.env`; if Git says this is not a repository, run `git init` from Blog first, then repeat. To break validation safely, from Backend copy `.env` to `.env.validation-copy`, remove one required key only from that copy, then set `$env:DOTENV_CONFIG_PATH='.env.validation-copy'` and run `npm.cmd start`; expect a startup error naming only the missing key. Clear the temporary variable and delete the copy afterward. Likely Atlas failures: an IP allowlist block usually reports a database selection/network timeout; a bad password reports authentication failure (reserved URI characters must be percent-encoded); a missing `/bizagist` database name may connect to the default database and later use the wrong data store, so inspect the URI structure without sharing it and ensure the database path is `bizagist`. These differ from missing-key validation, which fails immediately before connecting.
2. **Models, indexes, validators:** add schemas and indexes. Decide with Isaac before slice implementation whether to use a `mongodb-memory-server` replica set (isolated, no Atlas access, but extra binary and environment differences) or a separate `bizagist_test` Atlas database (more realistic, but requires dedicated credentials/network and strict isolation). Tests never read real `.env` or touch development DB.
   - **How Isaac tests it:** Run Backend Jest tests from `C:\Users\USER\Documents\Projects\Blog\Backend`; expect schema and validation tests to pass only against the selected isolated test target. Confirm the unique Like index rejects a duplicate user/post pair and accepts distinct pairs; do not point tools at the development database.
3. **Auth, cookies, roles, admin seed:** registration/login/logout/me, CSRF, rate limits, admin middleware, idempotent `seedAdmin.js`. Ask Isaac to choose the admin session policy here: standard 2-hour JWT like readers, or a longer/sliding admin expiry to reduce the risk of losing long article edits. Longer/sliding sessions improve editing continuity but increase the exposure window if an admin device or cookie is compromised; pair with secure cookies and reauthentication for sensitive changes.
   - **How Isaac tests it:** In the isolated test environment, run Backend tests; expect reader/admin guard cases to pass. Against an explicitly selected non-production dev environment only after authorization, seed twice and confirm one admin, no password output, and role restrictions.
4. **Categories and post APIs:** category CRUD and in-use blocking; post CRUD, slug behavior, publication, tags, search, latest/popular sorting, filters, pagination, featured, safe author projection, and related stories.
   - **How Isaac tests it:** With test fixtures, create a draft and confirm public list/detail omit it; publish and confirm list/detail include it with author `{ name }` only. Verify `sort=latest` orders publication date and `sort=popular` uses the documented popularity ranking; category deletion with posts returns 409.
5. **Seed content:** add an idempotent `seedContent.js` for grouped categories and about 12 evergreen posts. All inserted categories/posts carry `seeded: true`. One cleanup command deletes seeded posts and their likes, then deletes a seeded category only if no non-seeded post references it.
   - **How Isaac tests it:** Run the seed command twice in an explicitly selected disposable database; confirm one copy of each seeded record. Run the one-command cleanup; seeded stories and likes are removed, seeded categories with no non-seeded references are removed, and a seeded category referenced by a non-seeded post remains.
6. **Likes API and counters:** optional auth, idempotent like/unlike, atomic counter behavior and unique index.
   - **How Isaac tests it:** In isolated tests, POST like twice and verify one row and one counter increment; DELETE and verify one decrement. Public post responses show identical `likeCount` for reader and anonymous requests, with `likedByMe` true only for that reader.
7. **Frontend shell and shared behavior:** Vite app, CDN, design tokens, layouts, routes, auth wiring, skeletons, route focus, error boundary, metadata.
   - **How Isaac tests it:** From `C:\Users\USER\Documents\Projects\Blog\Frontend`, run the documented Frontend dev command and open `http://localhost:5173`; verify skip link, route heading focus, and no render errors.
8. **Public editorial pages:** home hierarchy, post, category, search, pagination, responsive images and states.
   - **How Isaac tests it:** Visit `http://localhost:5173/`, `/categories/football`, `/search?q=npfl`, and a seeded `/posts/<slug>`; verify skeleton then content, pagination URL, metadata, and empty/error states.
9. **Auth and like UX:** registration/login/logout, return-to flow, optional-auth responses, optimistic like rollback.
   - **How Isaac tests it:** Open a post logged out and click Like; expect login then return to the same post. Simulate an API failure and verify the like state rolls back with an announced toast.
10. **Admin UX:** filtered post table, Markdown editor/preview, category manager, feature toggle, warnings and confirmation dialogs.
   - **How Isaac tests it:** Log in as seeded admin; filter drafts/featured, edit preview, toggle featured, and test delete cancel/confirm. Verify unsaved-change and published-slug warnings; a reader is redirected and receives API 403.
11. **Integration hardening and accessibility:** final README review, security review, Lighthouse/accessibility and responsive checks.
   - **How Isaac tests it:** Follow root README from setup through tests; verify keyboard-only navigation, reduced motion, mobile image loading, security settings, and Lighthouse accessibility >= 90.

## 15. Style guide conflicts and recommendations

- The guide's examples use an EJS view engine in the Express entry point. Bizagist explicitly uses React, so Backend is a JSON API and does not configure EJS.
- The guide's sample CORS uses permissive defaults; this plan restricts CORS to `CLIENT_ORIGIN` because cookie auth requires a precise origin.
- The guide's React sample mentions Redux; it does not require Redux. Start with focused context/local state unless shared state complexity justifies Redux Toolkit.
- The guide's Bootstrap CDN versions are inconsistent, including a Bootstrap 6 alpha example. Bizagist requires Bootstrap 5; use Bootstrap 5.3 CDN and custom CSS overrides.
- The guide describes CommonJS for Backend and ES modules for Frontend; retain each convention within its own package. Folder names everywhere remain `Backend` and `Frontend` as requested.
- Practice examples contain unsafe body writes, password hash responses, missing auth checks, token logging, and startup despite DB failures. Follow the guide's own recommendations against those patterns.

**Slice boundary:** After Slice 1, stop and wait for Isaac's approval before proceeding to Slice 2. Update this plan and the root README incrementally as approved slices are completed.


