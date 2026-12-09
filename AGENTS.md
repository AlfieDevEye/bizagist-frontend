# Instructions for Codex

Project root: `Blog/`. The application folders are `Backend/` (Express + Mongoose) and `Frontend/` (Vite + React). Use these names consistently in plans, documentation, and implementation; do not replace them with generic folder labels.

Before changing application code, read [STYLE_GUIDE.md](Frontend/STYLE_GUIDE.md), [PLAN.md](PLAN.md), and [DESIGN.md](DESIGN.md). Follow the style guide's project organization and coding conventions, together with Bizagist's explicit requirements. Where instructor practice examples conflict with the approved product requirements or security recommendations, flag the conflict and follow the approved Bizagist direction.

[DESIGN.md](DESIGN.md) defines the visual identity, palette, accessibility contrast rules, component direction, and annotated wireframes. Do not implement UI that conflicts with it without an approved design revision.

Do not read, print, or echo `Backend/.env` values. Environment validation may name a missing key but must never reveal a value. Keep secrets out of source control and logs.
