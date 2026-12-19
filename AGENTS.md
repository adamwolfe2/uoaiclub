# UO AI Club site
Static HTML, CSS and JS. No build step. Pushes to `main` deploy to production on Vercel.

## Checks
- `node --check main.js`
- `python3 scripts/check.py`

## Rules
- Preview locally: `python3 -m http.server 4318 --bind 127.0.0.1`
- Never print the word "Claude" on the page; agents are shown as characters.
- Reduced motion, no-JS and phone layouts must keep working.
