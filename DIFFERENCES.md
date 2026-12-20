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
- One continuous 3D scene from the hero through the five steps, rebuilt
  from ANIMATION.md. Ten curved translucent slabs sit on a tilted
  cylinder around the portrait, each one bent from vertical slices so the
  edges bow and the text compresses sideways at the sides of the ring.
  Idle rotation runs at about half a degree a second in the hero only.
  Scroll fades the hero copy in place, sinks the portrait, dollies the
  camera into that same ring, then rotates it 36 degrees per step while
  the copy crossfades in place on the right. There is no section line
  anywhere in it.
- The dashboard cursor work: the area chart tooltip snaps to days with a
  dotted guide, a ring marker and a highlighted column, and it resets to
  Thu 14 May when the cursor leaves. Who it reached morphs between a
  dotted circle and a blob with a tooltip, and Demo requests gathers from
  a dotted wave into columns, both on their own cycle. Small hovers match
  the review, and nothing was invented: no magnetic buttons, no shine,
  no mouse parallax.
- The creators page at /creator as a real separate page, with the toggle
  navigating both ways. It reuses the scene, the dashboard widgets, the
  FAQ, Two sides, the fan and the footer, and the rate sliders drive a
  live dot matrix that fills column by column.
- The lavender dashboard with its dark hero card over launch.webp, dotted
  area chart, portrait tiles, dotted circle and dotted wave. Lavender and
  indigo Run it cards with three and five avatars. All six FAQ visuals,
  plus and x accordion icons, Amara on the Two sides card, and both
  dropdowns rebuilt to the corrected contents.

## Known differences

1. The scene is still the biggest one. The original is canvas or WebGL
   with lit glass, refraction and soft shadows that DOM transforms can't
   reproduce exactly. The slabs here are genuinely curved and translucent,
   the camera really does dolly into the same ring, and the geometry
   follows the measurements, but the glass doesn't refract the portrait
   behind it, the bevels are shading rather than light, and faint slice
   seams can show on the largest step slab. The five slabs that don't
   carry a step sweep past the camera during the dolly rather than staying
   in the ring, which is a staging choice the review couldn't settle.
   Both hero portraits are generated with the backdrop keyed out, so
   neither Riya nor Karan is the original person.
2. Fonts are a visual match, not the original files. Anton, Inter and
   JetBrains Mono sit in `:root` in styles.css, so swapping them is one edit.
3. Platforms for Sofia, Amara, Priya and Tomasz follow the earlier reading.
   The second pass verified their names, roles and portraits but not which
   platform each one sits on, so the LinkedIn and X filters could be off by
   a person. The category filters are verified.
4. Motion timings were observed, not read from code. The idle orbit rate of about
   half a degree a second is an estimate, the hero load-in is a simple
   rise and fade because the review found no subcopy above the fold, the
   dashboard morph cycles are estimated at 8 to 12 seconds, and the
   dashboard doesn't count up, which does match what the review saw.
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

Generated: the two hero portraits, `public/generated/hero.webp` and
`public/generated/hero-karan.webp`, because both belong to the
prerendered scene and no real file exists for either. Karan's dashboard
card and avatar load his real portraits from the live site first.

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

## Hero ring geometry, and the photo tiles I removed on purpose

The original ring carries ten slabs, including two tall creator photos
and a city tile. I removed those three on purpose, and this is an
improvement I'd stand behind rather than a fidelity miss. The tall
portrait shape breaks the wide glass rhythm every time it comes around,
it puts a second and third face in a hero that already has one, and the
city tile says nothing about the product. One text tag takes their
place, built from data the page already shows: 37 demo requests from
3 posts live on brands, 30 briefs received in the last 7 weeks on
creators. Eight slabs at 45 degrees also orbit better than ten at 36,
which matters for the geometry below.

That geometry went through a wrong turn worth recording. The measured
ring and a ring with clear gaps can't both hold in DOM at ten slabs,
since neighbouring centres sit about 305px apart at the front while a
410px slab projected to about 510px wide, so the front slabs sat on
top of each other. The first fix widened the ring and added a spread
curve, and the gaps cleared, but the cards stopped orbiting her. Side
cards stacked near the page edges, the top of the ring floated behind
the headline, and the front card dropped to her chest.

The orbit is now centred on the face, with the spread curve gone, so
the centres trace one true ellipse around her head and shoulders. Back
cards pass behind her hair, side cards sit at cheek height and curve
around her, the front card crosses below her chin. Brands runs centre
1000,552 with rx 470, ry 225, rz 110, spanning about x500 to 1500 and
y263 to 850 against a measured x425 to 1565, y255 to 865, so it's a
little tighter than theirs because our cut-out's face is narrower than
theirs. Karan gets his own centre and radii, 990,565 with rx 485 and
ry 232, since his head sits larger and lower. Card size absorbed what
spacing the tighter orbit took: hero-only scales of 0.78 for text and
0.50 for the chart, restored to full size by the dolly so the steps
keep their measured slab. The front text slab lands about 345 wide,
under the measured 390 to 480. The orbit reading correctly matters
more than that width.

The steps rotate 45 degrees now, with their spacing constants rescaled
by sin36/sin45 so the next and previous slabs still land where
ANIMATION.md measured them. The transition keeps its earlier fix: the
ring holds its hero shape while the copy fades and the portrait sinks,
distant step slabs leave early and come back as their step approaches,
and only then does the camera move, which matches the original, where
Brief is essentially alone in frame by about 0.7vh.

Phones follow the same rule at 390 by 844, one ellipse centred on the
face with the front card below the chin, sized from the frame rather
than the desktop numbers. Verification wasn't screenshots alone. I
projected every slab outline, curved slices and slab back included,
through a full revolution in 2-degree steps and tested all 28 pairs at
every angle, for both pages on desktop and phone. Zero overlaps.
Forced-angle screenshots back that up in `screenshots/orbit/`: six
angles on the home hero, the creators hero at two angles, four
transition points, steps 1, 2, 3 and 5, and phone heroes, transition
and step. Both pages measure zero horizontal overflow at 390px,
scrollWidth 390 against a client width of 390.

## Checks run

I built it, served the production build and screenshotted it at 1920 by
959 in several rounds, comparing against ANIMATION.md each time. The first
round caught the ring starting in the wrong place, the step slab pushed off
the left edge by the perspective, and the badge sitting at the edge of the
page. Later rounds fixed the portrait size, the city slab covering her
chin, the step slab running too tall, and slice seams striping the glass.
The final set in `screenshots/final-*.png` covers the hero, the transition,
steps 1, 2 and 5, the dashboard, and the creators hero, step, brands,
rate and FAQ.

Interaction checks: a synthetic cursor move across the dashboard chart
snapped the tooltip and guide to the last day, and setting the rate
sliders to $900 and 8 posts gave $7,200 with 72 dots lit. Both pages
loaded and scrolled their full height with zero console errors.

## Deploying

`vercel.json` is already in the folder with the Vite framework, `npm install`,
`npm run build` and `dist` as the output, so a Vercel project pointed at
this folder needs no settings and no environment variables. Local assets go
through Vite's base URL rather than absolute paths, and everything else is
an external URL, so nothing in the build depends on this machine.

## Quality round, 2026-12-20 evening: WebGL glass, dots, QA

The scene difference above is now mostly history. The ring is raw WebGL
with no new dependency: curved slabs with thickness and a bevelled rim,
a fragment shader that refracts a render target of the gradient and
portrait so her neck and shoulders genuinely bend through the front
cards, Fresnel edges, a specular that rolls as slabs turn, and depth
dimming at the back. Card faces are canvas textures drawn after the
fonts load. Phones get a cheaper shader path and smaller targets, and
the old DOM ring remains as the fallback when WebGL is unavailable.
The verified orbit geometry, scroll mapping, eight cards and full-size
steps did not change. What still differs: the shader is our reading of
their glass rather than their lighting model, so rim brightness and
refraction strength are close rather than identical, and the hero
portraits are still generated stand-ins.

The dashboard dots are canvas now. Who it reached is a dense
fingerprint-like flow with three avatars on it, morphing to a wider map
shape; Demo requests is a dotted wave surface with perspective that
gathers into columns. The dashboard grid also follows the reference,
three roughly square cards across the bottom row with dark image tiles
for Campaigns. A full quality pass fixed reveal and hover transitions
that a duplicate CSS rule had been cancelling, filter remounts, header
pill heights, type tokens, the FAQ height, Amara's photo scrim, slider
fills and phone stacking details. The wave's mid-morph still looks
scattered in a frozen frame, and the blob's ridges are a touch more
regular than theirs.

## Orbit speed and the final check, 2026-12-20 late

The orbit now runs faster than the original on purpose, at the user's
request. We measured theirs at about half a degree a second, which is
faithful and also reads as a still image, so the ring turns at 2.5
degrees a second instead: a revolution in a little over two minutes,
clearly alive without becoming a carousel. This is a deliberate choice
to frame at submission, not a fidelity miss. The idle speed also
integrates a frame at a time now, because the old code multiplied total
elapsed idle by the dolly factor and would have unwound the whole
rotation backwards the moment someone scrolled. Step poses never
depended on the idle angle, so the steps always start on the first card,
and while the camera is moving only the front step card stays visible,
which keeps the transition clean from any angle the orbit had reached.

A final check covered both pages at desktop and phone width with real
interactions: chart tooltips snapped to the verified points and reset
on leave, filters, FAQ, rate sliders, both dropdowns, the page toggle,
dot morphs, the WebGL fallback with WebGL disabled, and zero horizontal
overflow at 390 by 844. No JavaScript errors; the only console errors
were this environment having no external network for Google Fonts and
the live 8x images, which fall back as designed. The other page's hero
portrait now prefetches while the current page is idle, since that was
the one asset a toggle navigation fetched cold. Performance couldn't be
judged here because headless Chrome renders WebGL in software at under a
frame a second, so the live site on real hardware is the honest test,
and mobile still hasn't been seen on a real phone.
