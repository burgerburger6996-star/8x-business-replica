# 8x.business homepage replica

A recreation of the 8x.business homepage, built for 8x's hiring assignment.
Their brief asks candidates to recreate one of 8x's websites as accurately
as possible, exact in design, layout and functionality, with no assets
provided and sourcing or creating the assets left to the candidate. The brief
also says candidates can use as much AI as they want.

Measurements come from two live Chrome inspection passes at 1920 by 959,
recorded in SPEC.md and CORRECTIONS.md, with the second pass winning
wherever they conflict. Known differences and the asset list are in DIFFERENCES.md.
Improvements are not included here. This is the replica base only.

## Run it

```
npm install
npm run dev
```

The dev server runs on port 5178. For the production build, use
`npm run build` and then `npm run preview` on port 4178.

It's Vite and React rather than Next.js. The page is a single static
homepage with no server data, routing or image pipeline for Next to handle,
and Vite kept the screenshot comparison loop fast. The component structure
ports to Next without changes if that matters later.

## What's inside

- `src/App.jsx` holds the components: header with hover dropdowns, the
  pinned hero with its orbiting glass cards, the five sticky campaign
  steps, the filterable creator grid, the dashboard in real DOM and SVG,
  the tilted cards, the synced FAQ, the overlapping post card, the final
  fan and the footer.
- `src/data.js` holds the eight creators, FAQ copy and filter membership
  in one place, so they're easy to correct.
- `src/styles.css` holds the tokens and fonts at the top.
- `screenshots/` holds the section by section checks at 1920 by 959.

## Deploying

`vercel.json` already sets the Vite framework, build command and `dist`
output, so a Vercel project pointed at this folder deploys with no extra
settings and no environment variables. Portraits and dashboard images load
from 8x.business first, with local fallbacks only if that request fails.
