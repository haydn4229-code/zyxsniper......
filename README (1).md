# Zyx Gen
Terminal-style Discord vanity availability scanner.

## Run
Open `index.html` in a browser (no install, no build step).

## Files
- index.html - layout
- style.css  - terminal theme
- app.js     - list generators, checker, proxy rotation, webhook

## Notes
- Vanity mode uses the public invite endpoint (404 = available).
- Proxies: HTTPS relay URLs with a {url} placeholder, rotated round-robin.
- Username mode is not wired up (Discord has no public username-check endpoint).
