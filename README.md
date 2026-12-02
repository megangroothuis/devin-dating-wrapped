# Devin's Dating Wrapped 2026

A phone-first, tap-through year in review of Devin's 2026 dating life: ten acts, Gaussian-blur gradients, Chicago everywhere.

**Open it:** serve the folder (any static host, or GitHub Pages: Settings → Pages → Deploy from branch → `main` / root) and open it on a phone.
Tap the right side to go forward, the left side to go back.

## Files
- `index.html`, `style.css`, `app.js`: the page and the story engine (all ten acts live in `app.js`, one `S(...)` call per slide).
- `data.js`: the 18 men and the stats, from Devin's "Date Data" sheet. Photos are set per man with `p:`; `p: null` shows a monogram.
- `img/men/`: cropped photos. `img/unmatched/`: photos not yet matched to a name.
- `img/chicago/`: the blurred Chicago art from the design system.
- `vendor/`: d3-geo, topojson-client, world-atlas land and us-atlas states (for the globe and the Midwest map), bundled so the page needs no outside scripts except Google Fonts.

The page sets `noindex` so search engines skip it.
