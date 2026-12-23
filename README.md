# meetstoco.com

Static marketing site for Stoco. Plain HTML, CSS and a little JavaScript; no build step.

- `site/` is the whole website (what Cloudflare Pages serves).
- `SETUP.md` covers the Google Sheet sign-up backend and launch checklist.

## Cloudflare Pages settings

| Setting | Value |
|---|---|
| Production branch | `main` |
| Framework preset | None |
| Build command | *(empty)* |
| Build output directory | `site` |

Every push to `main` deploys to production; other branches get preview URLs.
