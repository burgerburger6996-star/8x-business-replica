# Differences from the original, and the asset list

This is a close replica built from two measured inspection passes, and I
won't claim it's identical. The browser surface never exposed the page
source, so fonts, CSS variables, exact easings and the hero asset were
matched from what was visible rather than read from code.

The second pass corrected a lot of the first one, and the build now follows
CORRECTIONS.md wherever the two disagreed. The biggest fix was the creator
count: the site has eight creators, not sixteen, and the nine invented
people and their generated portraits are gone from the code and from disk.

## What matches the corrected spec

- The eight creators in grid order, with the verified filters (Founders:
  Riya, Marcus, Amara. Operators: Daniel, Sofia. Experts: Helen, Tomasz,
  Priya) and the same eight in the final fan, centre highest, static.
- Anton for display and big numbers, Inter for body, JetBrains Mono for
  small numbers and dates. Lime Booked and Live pills and the lime Approved
  tick, black CTAs, and a gradient that deepens to dark indigo through the
  final section and footer.
- Ten glass slabs in the verified ring order on a tilted ellipse, one
  revolution in about 150 seconds, passing in front of and behind the
  portrait with depth blur. The steps zoom into that same ring and
  scroll-rotate it through the five verified arrangements, and the step
  copy fades with scroll position rather than on a timer.
- The lavender dashboard with its dark hero card over launch.webp, dotted
  area chart, portrait tiles, dotted circle and dotted wave. Lavender and
  indigo Run it cards with three and five avatars. All six FAQ visuals,
  plus and x accordion icons, Amara on the Two sides card, and both
  dropdowns rebuilt to the corrected contents.

## Known differences

1. The hero is still the biggest one. The original is a prerendered video
   or canvas with lit 3D slabs and a cut out portrait. This build uses DOM
   glass slabs with bevel shading and depth blur, so they read as thick
   panels rather than truly lit objects, and the curvature is faked with
   gradients. The portrait is generated to the corrected description (eyes
   closed, hair in a bun, black top, purple rim light) with the backdrop
   keyed out, so she's a real cut out, but she isn't the original Riya and
   her proportions run a little closer than the measured head and shoulders.
2. Fonts are a visual match, not the original files. Anton, Inter and
   JetBrains Mono sit in `:root` in styles.css, so swapping them is one edit.
3. Platforms for Sofia, Amara, Priya and Tomasz follow the earlier reading.
   The second pass verified their names, roles and portraits but not which
   platform each one sits on, so the LinkedIn and X filters could be off by
   a person. The category filters are verified.
4. Motion timings were observed, not read from code. The 150 second orbit is
   an estimate from a 30 second watch, the hero load-in approximates the
   reflow with transforms rather than a true FLIP, and the dashboard doesn't
   count up, which does match what the second pass saw.
5. Logos and brand wordmarks are recreated type and SVG, since the
   originals are inline SVG with no URL. They won't be letter perfect.
6. Links point at sections on the page rather than real flows, and Add to
   list does nothing visible, which matches the inspection.
7. Mobile wasn't inspected. Below 820px the page stacks sensibly, but that
   layout is invented and shouldn't be presented as the original.
8. The FAQ price answer still says posts run to around $620, because that's
   what the spec recorded, even though the eight real creators top out at
   $520. It's worth a glance at the live page before the interview.

## Assets

Sourced from the live site and loaded first whenever there's a network:

- All eight portraits at `https://8x.business/orchid/voices/<name>-v4.webp`.
- Dashboard images `/orchid/dash2/launch.webp`, `roundtable.webp` and
  `benchmark.webp`, including the launch crop on the ring's city slab.

Generated: the hero portrait only, in `public/generated/hero.webp`, because
no real file exists for it.

Recreated as SVG or type: the 8x BUSINESS logo, the dashboard mini logo,
the four brand wordmarks, LinkedIn and X glyphs, slab icons, chevrons,
bookmark, list plus, checkmarks, dropdown icons, every dotted chart and
the favicon.

The eight `*-fallback.webp` files in `public/generated/` aren't part of the
online page. Each live portrait points at one through an error handler, so
the layout still holds together with no network. That's what the screenshots
in `screenshots/` show: that environment has no external network, so the
portraits are local stand ins, the dashboard images fall back to gradients
and a drawn skyline, and Anton and JetBrains Mono fall back to local
condensed and mono faces. Online, the real 8x files and Google Fonts load
first and none of those fallbacks appear. Judge type weight and photography
from the deployed page, not from the screenshots.

## Checks run

I built it, served the production build and screenshotted every section at
1920 by 959 three times, comparing against SPEC.md plus CORRECTIONS.md each
time. The first pass caught the portrait swallowing the badge, the dashboard
charts letterboxing inside their cards, the step chart slab running too
tall and the FAQ cards floating small in a tall frame. The second pass
confirmed those fixes, and the third took the final set after one last hero
adjustment.

Interaction checks ran in the browser on every pass: all six filters return
exactly the verified people, Save marks one card, the FAQ stays single-open
through all six questions, and both dropdowns open on hover. Zero console
errors, zero broken images and no horizontal overflow at 1920px.

## Deploying

`vercel.json` is already in the folder with the Vite framework, `npm install`,
`npm run build` and `dist` as the output, so a Vercel project pointed at
this folder needs no settings and no environment variables. Local assets go
through Vite's base URL rather than absolute paths, and everything else is
an external URL, so nothing in the build depends on this machine.
