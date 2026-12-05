# Development Workflow

## Local Server

**Always run and test changes locally before pushing to GitHub/Vercel.**

Start the local dev server:
```
node server.js
```
Runs at: http://localhost:4000

The server:
- Serves all static files (HTML, CSS, JS, assets)
- Handles all `/api/*` routes
- Falls back to `index.html` for SPA routes

## Git & Deploy

After verifying locally, commit and push **only the files that were changed**:
```
git add <changed files only>
git commit -m "..."
git push origin main
```

Pushing to `origin main` triggers Vercel auto-deploy.

**Never use `git add -A` or `git add .` — always stage specific files.**

## Stack

- Frontend: Vanilla HTML/CSS/JS (no framework)
- Backend: Node.js HTTP server (`server.js`)
- Database: Supabase + local `data/db.json` fallback
- Hosting: Vercel
- CSS: `css/styles.css` (global), `css/extra.css` (extensions)
- JS entry: `js/main.js` (SPA routing + forms), `js/effects.js` (animations)
