import { useEffect, useRef } from 'react';
import { Img, DashImg, In, Xg, Avatars, DottedChart, CLICK_PTS, SlabIcon } from './App.jsx';
import { byId } from './data.js';

/* One continuous 3D scene, hero through the five steps.
   The original draws the portrait and the glass ring in canvas or WebGL,
   which can't be extracted, so this matches it with real 3D transforms.
   Ten curved slabs sit on a tilted cylinder around the portrait. Scroll
   fades the hero copy in place, sinks the portrait, dollies the camera
   into that same ring, then rotates it 36 degrees per step while the copy
   crossfades on the right. Geometry is in design pixels at 1920x959 and
   scaled to the viewport, so the numbers below are the measured ones. */

export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const ease = (t) => { t = clamp(t); return t * t * (3 - 2 * t); };
export const seg = (s, a, b) => clamp((s - a) / (b - a));
const D2R = Math.PI / 180;
export const T = (id, icon, top, sub, extra = {}) =>
  ({ id, kind: 'text', icon, top, sub, w: 410, h: 150, ...extra });

/* ---------- slab content ---------- */
export function Skyline() {
  return (
    <svg className="skyline" viewBox="0 0 220 260" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
      <defs><linearGradient id="dusk" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#8A6FE8"/><stop offset=".62" stopColor="#E88FB8"/><stop offset="1" stopColor="#FFB066"/>
      </linearGradient></defs>
      <rect width="220" height="260" fill="url(#dusk)"/>
      <circle cx="168" cy="150" r="20" fill="#FFE3B3" opacity=".9"/>
      <path fill="#2A1A6E" d="M0 260V150h22v-34h18v58h14V96h20v44h12V78h8V64h5v14h8v72h16V108h20v42h13V88h19v62h15V122h18v138z"/>
      <g fill="#FFD98A">{Array.from({ length: 46 }).map((_, i) => <rect key={i} x={6 + (i * 37) % 206} y={130 + (i * 53) % 112} width="3" height="4" opacity=".9" />)}</g>
    </svg>
  );
}

function SlabFace({ slab }) {
  const { kind } = slab;
  if (kind === 'photo') {
    const c = byId[slab.who];
    return <div className="slab-face photo-face"><Img c={c} /><span className="slab-caption"><b>{c.name}</b><small>{c.role}</small></span></div>;
  }
  if (kind === 'city') return (
    <div className="slab-face photo-face"><Skyline /><DashImg name={slab.img || 'launch'} className="city" /></div>);
  if (kind === 'chart') return (
    <div className="slab-face chart-face">
      <div className="slab-chart-head">
        <span><small>{slab.label}</small><b className="slab-big">{slab.big}</b></span>
        <span className="slab-delta">{slab.delta}</span>
      </div>
      <DottedChart w={slab.w - 52} h={slab.h * 0.27} pts={slab.pts || CLICK_PTS} peak={[0.62]} />
      <div className="slab-chart-foot"><span>{slab.foot[0]}</span><b>{slab.foot[1]}</b><span>{slab.foot[2]}</span></div>
      <div className="slab-chart-stats">
        {slab.stats.map(([k, v]) => <span key={k}><small>{k}</small><b>{v}</b></span>)}
      </div>
    </div>);
  return (
    <div className="slab-face text-face">
      <SlabIcon kind={slab.icon} />
      <span className="grow"><b>{slab.top}</b><small>{slab.sub}</small></span>
      {slab.avatars && <Avatars ids={slab.avatars} sm />}
      {slab.chips && <span className="slab-chips"><In s={18} /><Xg s={18} /></span>}
    </div>);
}

/* A slab bent around the cylinder. Vertical slices, each rotated a few
   degrees further than the last, so the top and bottom edges bow and the
   text compresses towards the sides the way the original's does. The
   opacity and blur live on the slices, since either one on the parent
   would flatten the 3D. */
function CurvedSlab({ slab }) {
  const N = slab.kind === 'photo' || slab.kind === 'city' ? 13 : 23;
  const bend = slab.bend ?? (N === 7 ? 22 : 30);
  const sw = slab.w / N;
  const da = bend / N;
  const R = (sw / 2) / Math.sin((da / 2) * D2R);
  return (
    <div className={`curved ${slab.kind}`} style={{ width: slab.w, height: slab.h }}>
      {Array.from({ length: N }).map((_, i) => {
        const a = (i - (N - 1) / 2) * da;
        const x = Math.sin(a * D2R) * R;
        const z = (Math.cos(a * D2R) - 1) * R;
        const edge = i === 0 ? ' first' : i === N - 1 ? ' last' : '';
        return (
          <div key={i} className={`slice${edge}`}
            style={{
              width: sw + 0.12, height: slab.h,
              transform: `translate(-50%,-50%) translate3d(${x.toFixed(2)}px,0,${z.toFixed(2)}px) rotateY(${a.toFixed(2)}deg)`,
              '--shade': (Math.abs(a) / (bend / 2 || 1)).toFixed(3),
            }}>
            <div className="slice-in" style={{ width: slab.w, height: slab.h, left: -i * sw }}>
              <SlabFace slab={slab} />
            </div>
          </div>);
      })}
      <div className="slab-back" style={{ width: slab.w * 0.97, height: slab.h - 6 }} />
    </div>
  );
}

/* ---------- the scene ---------- */
/* Measured hero ring: ellipse 1140x610 including the slabs, centre
   995,560, front slab 390-480 wide. Those numbers can't all hold at
   once in DOM, and trying to hold them is what made the front slabs sit
   on top of each other. Ten slabs 36 degrees apart put neighbouring
   centres about 305px apart horizontally at the front, while a 410px
   slab at z320 projects to about 510px wide through the perspective,
   so Booked, +48K reach and the chart were bound to collide whatever
   the layering did. The sides collided too, vertically: neighbouring
   centres there are only about 125px apart in y, less than a slab is
   tall. The original is WebGL with a longer lens and genuinely lit
   glass, so its measured projection doesn't reproduce from the same
   radii here.

   No-overlap wins, and this is the trade-off. The cylinder is wider
   and taller (rx 640, ry 260 against a measured ellipse that implies
   roughly 500 and 225), the depth is halved so perspective stops
   inflating the front, and slabs carry a hero-only scale by kind that
   the dolly restores to full size for the steps, so the steps keep
   their measured slab. The spread curve below pushes centres away
   from the front, back and sides, where neighbours bunch up. Checked
   by projecting every slab outline through a full revolution: no pair
   overlaps at any angle, and the front text slab lands about 362x138,
   a little under the measured 390-480. */
const HERO = { cx: 995, cy: 560, rx: 640, ry: 260, rz: 150 };
/* (v - a*v^3)/(1-a) keeps the extremes where they were while moving
   intermediate centres outward, which is exactly where the gaps were
   missing. */
const SPREAD = 0.14;
const spread = (v) => (v - SPREAD * v ** 3) / (1 - SPREAD);
/* Tall slabs need the most help, since the sides collide vertically. */
const heroScale = (slab) => slab.kind === 'chart' ? 0.57
  : slab.kind === 'text' ? 0.81 : 0.68;
/* Steps: the camera sits inside the ring looking at the left half. The
   front slab is large and flat at centre-left, the next one curved and
   cut by the bottom of the viewport, the previous small and blurred at
   the top. */
const STEP = { cx: 500, cy: 522 };

/* Phone layout (<=820px wide). The desktop design frame scaled to a
   390px phone leaves 20px headlines and 12px buttons, so on phones the
   scene is laid out in real viewport pixels instead: copy and CTAs at
   full size from the mobile CSS block, the portrait sized to the frame,
   and the ring re-centred on it. The steps stack rail, front slab, then
   copy underneath, so all three fit one phone screen. Poses carry a
   scale (sc) so slabs can grow as the camera dollies in. Desktop poses
   set sc to the design scale and map exactly as before. */
/* 0.31, not 0.40: at 0.40 the phone front slabs still touched even
   after the desktop spread curve, since a 390px frame gives the ring
   far less room than the slab width wants. */
const heroSc = (vw) => clamp(vw / 390 * 0.31, 0.25, 0.46);
const stepSc = (vw) => clamp(vw / 390 * 0.54, 0.44, 0.70);
function heroPoseMobile(theta, vw, vh) {
  const s = Math.sin(theta), c = Math.cos(theta);
  return {
    x: vw / 2 + spread(s) * Math.min(vw * 0.47, 215),
    y: vh * 0.66 + spread(c) * Math.min(vh * 0.20, 180) + s * 5,
    z: c * 70,
    ry: s * 62, rx: c * 15 - 4, rz: s * -3,
    o: 0.78 + (c + 1) / 2 * 0.22,
    b: Math.max(0, 0.1 - c) * 2.6,
    sc: heroSc(vw),
  };
}
function stepPoseMobile(d, vw, vh) {
  const s = Math.sin(d), c = Math.cos(d);
  const behind = d < 0;
  const cy = clamp(vh * 0.282, 180, 252);
  const spacing = clamp(vh * 0.31, 205, 275);
  /* Non-front slabs fade harder than on desktop: the next slab sits
     behind the step copy on a phone, and at desktop opacity it fights
     the headline. The front slab is untouched. */
  const fade = 1 - 0.45 * Math.min(1, Math.abs(s) / 0.588);
  return {
    x: vw / 2 + s * 24 - (1 - c) * 18,
    y: cy + s * spacing,
    z: 260 * c - (behind ? 170 * Math.abs(s) : 30 * Math.abs(s)) - (1 - c) * 70,
    ry: s * -13,
    rx: s * (behind ? 62 : 48),
    rz: s * -6,
    o: (behind
      ? clamp(1.12 - Math.abs(d) / (52 * D2R) * 1.08)
      : clamp(1.25 - Math.abs(d) / (52 * D2R) * 0.85)) * fade,
    b: behind ? Math.abs(s) * 6 : Math.abs(s) * 1.6,
    /* Shorter phones get a smaller slab so rail, slab and copy stack
       still fits one screen. */
    sc: stepSc(vw) * clamp(vh / 844, 0.72, 1),
  };
}

function heroPose(theta) {
  const s = Math.sin(theta), c = Math.cos(theta);
  return {
    x: HERO.cx + spread(s) * HERO.rx,
    y: HERO.cy + spread(c) * HERO.ry + s * 6,
    z: c * HERO.rz,
    ry: s * 62,
    rx: c * 15 - 4,
    rz: s * -3,
    o: 0.78 + (c + 1) / 2 * 0.22,
    b: Math.max(0, 0.1 - c) * 2.6,
  };
}
function stepPose(d) {
  /* d is the angle from the front slab, 36 degrees per step. The camera
     sits a little further back than the first pass did, so the front slab
     lands about 600 wide centred on x500 (measured 535-680) instead of
     swelling towards the left edge, and the taller spacing puts the next
     slab's lower edge past the bottom of the viewport. The previous slab
     drops back, turns edge-on and fades faster as it exits at the top. */
  const s = Math.sin(d), c = Math.cos(d);
  const behind = d < 0;
  return {
    x: STEP.cx + s * 62 - (1 - c) * 46,
    y: STEP.cy + s * 648,
    z: 500 * c - (behind ? 400 * Math.abs(s) : 55 * Math.abs(s)) - (1 - c) * 110,
    ry: s * -13,
    rx: s * (behind ? 62 : 48),
    rz: s * -6,
    o: behind
      ? clamp(1.12 - Math.abs(d) / (52 * D2R) * 1.08)
      : clamp(1.25 - Math.abs(d) / (52 * D2R) * 0.85),
    b: behind ? Math.abs(s) * 6 : Math.abs(s) * 1.6,
  };
}

export default function Scene({ cfg }) {
  const wrap = useRef(null), stage = useRef(null), portrait = useRef(null);
  const heroCopy = useRef(null), heroCtas = useRef(null), brands = useRef(null);
  const rail = useRef(null), line = useRef(null), railItems = useRef([]);
  const slabs = useRef([]), copies = useRef([]), slabLayers = useRef([]);
  const portraitAt = useRef(null);

  useEffect(() => {
    let raf, shown = 0;
    const t0 = performance.now();
    const tick = (now) => {
      const el = wrap.current;
      if (el) {
        const vw = innerWidth, vh = innerHeight;
        const mobile = vw <= 820;
        const k = Math.min(vw / 1920, vh / 959);
        const ox = (vw - 1920 * k) / 2, oy = (vh - 959 * k) / 2;
        if (stage.current) {
          stage.current.style.perspective = mobile ? '1000px' : `${1500 * k}px`;
          stage.current.style.setProperty('--k', k);
          stage.current.style.setProperty('--ox', `${ox}px`);
          stage.current.style.setProperty('--oy', `${oy}px`);
        }
        const s = clamp(-el.getBoundingClientRect().top / vh, 0, 6);
        /* Lagged scroll, the way the original scrubs. It still tracks the
           scrollbar closely enough that a fast flick doesn't drift. */
        shown += (s - shown) * (Math.abs(s - shown) > 1.2 ? 0.35 : 0.14);
        if (Math.abs(s - shown) < 0.0004) shown = s;
        const p = shown;

        const copyFade = 1 - seg(p, 0.12, 0.48);
        const sink = ease(seg(p, 0.15, 0.72));
        const dolly = ease(seg(p, 0.18, 0.98));
        const stepPos = clamp(p - 1, 0, 4);
        /* Full strength by step 1 at rest (p=1). The old .82-1.05 window
           left the first headline at about 78% where people stop. */
        /* Phones bring the step copy in earlier: the stacked layout
           leaves the lower half empty mid-dolly otherwise. */
        const copyIn = mobile ? seg(p, 0.66, 0.92) : seg(p, 0.8, 0.98);
        /* Once the camera is inside the ring, the slab layer is masked
           above the rail. The outgoing slab fades out under the rail
           labels instead of sitting blurred behind the header, which is
           how the original reads. The mask is gone in the hero. */
        {
          /* On phones the mask ends under the stacked rail instead. */
          const top = mobile
            ? lerp(-80, 148, ease(seg(p, 0.62, 1.0)))
            : lerp(-80, 318, ease(seg(p, 0.62, 1.0)));
          const a = mobile ? top : oy + top * k;
          const b = mobile ? top + 22 : oy + (top + 26) * k;
          const m = `linear-gradient(to bottom, transparent ${a.toFixed(1)}px, black ${b.toFixed(1)}px)`;
          slabLayers.current.forEach(layer => {
            if (!layer) return;
            layer.style.webkitMaskImage = m;
            layer.style.maskImage = m;
            layer.style.perspective = mobile ? '1000px' : `${1500 * k}px`;
          });
        }
        if (portraitAt.current === null && portrait.current?.complete && portrait.current.naturalWidth)
          portraitAt.current = now;

        if (heroCopy.current) heroCopy.current.style.opacity = copyFade;
        if (heroCtas.current) heroCtas.current.style.opacity = copyFade;
        if (brands.current) {
          brands.current.style.opacity = copyFade;
          /* The design frame letterboxes on taller viewports, which left
             the brands bar floating about 60px above the bottom at 1080
             with the portrait's edge showing under it. The bar rides the
             real viewport bottom instead. */
          const extra = Math.max(0, vh - (oy + 959 * k));
          brands.current.style.transform = mobile
            ? 'none'
            : `translate(${ox}px,${oy + extra}px) scale(${k})`;
        }
        if (portrait.current && mobile) {
          /* Sized to the phone frame from the page config: width as a
             multiple of the viewport (shoulders may crop at the edges,
             as they do on desktop), top as a fraction of its height. */
          const mp = cfg.mobilePortrait || { w: 1.1, top: 0.29 };
          const wPx = Math.min(vw * mp.w, 540, vh * 0.66);
          const sc = wPx / cfg.portrait.w * (1 + sink * 0.10);
          portrait.current.style.transform =
            `translate(${(vw - wPx) / 2}px,${vh * mp.top + sink * vh * 0.62}px) scale(${sc})`;
          portrait.current.style.opacity = p > 0.78 ? 0 : 1;
        } else if (portrait.current) {
          const y = cfg.portrait.y + sink * 760;
          /* Grow the cut-out just enough on taller viewports that its
             bottom always runs past the viewport (and past the brands
             bar), centred so the face doesn't drift. At 959 the factor
             is 1 and nothing changes. The mask feather stays as a
             backstop, it just never gets to show a straight edge. */
          const img = portrait.current;
          const hDesign = img.naturalWidth
            ? cfg.portrait.w * img.naturalHeight / img.naturalWidth : 760;
          const cover = Math.max(1,
            (vh + 20 - (oy + cfg.portrait.y * k)) / (hDesign * k));
          const x = cfg.portrait.x - (cover - 1) * cfg.portrait.w / 2;
          const sc = (1 + sink * 0.16) * k * cover;
          portrait.current.style.transform =
            `translate(${ox + x * k}px,${oy + y * k}px) scale(${sc})`;
          portrait.current.style.opacity = p > 0.78 ? 0 : 1;
        }
        if (rail.current) rail.current.style.opacity = copyIn;
        if (line.current) line.current.style.width = `${(stepPos + 1) * 20}%`;
        railItems.current.forEach((li, i) => {
          if (li) li.classList.toggle('on', Math.round(stepPos) === i);
        });
        copies.current.forEach((node, i) => {
          if (!node) return;
          /* A solid plateau, then a short crossfade in place. The old
             curve held full strength for only 0.18 of a step and had
             both copies near 6% at the midpoint, so headlines read pale
             and washed out for most of the scroll. Now one step is fully
             opaque for about three quarters of its scroll, the two copies
             trade places over the remaining quarter (half and half only
             at the exact midpoint, which is right for a crossfade), and
             there's no vertical drift, since the original crossfades
             the copy in place. */
          const d = Math.abs(stepPos - i);
          const o = copyIn * (1 - ease(seg(d, 0.38, 0.62)));
          node.style.opacity = o;
          node.style.transform = 'none';
          node.style.pointerEvents = o > 0.6 ? 'auto' : 'none';
          node.style.visibility = o < 0.01 ? 'hidden' : 'visible';
        });

        /* Idle rotation is very slow, about half a degree a second, and it
           blends out as the camera dollies in. The steps don't idle. */
        const idle = ((now - t0) / 1000) * 0.55 * D2R * (1 - dolly);
        /* Portrait first, ring after a short delay, the order the
           original loads in. Timing from the portrait's own load means
           a slow image can't leave the ring orbiting an empty centre. */
        const ringIn = portraitAt.current === null ? 0 : clamp((now - portraitAt.current - 420) / 1100);
        cfg.slabs.forEach((slab, i) => {
          const node = slabs.current[i]; if (!node) return;
          const theta = cfg.offset + idle + i * 36 * D2R;
          const A = mobile
            ? { ...heroPoseMobile(theta, vw, vh), sc: heroSc(vw) * heroScale(slab) }
            : { ...heroPose(theta), sc: k * heroScale(slab) };
          let B;
          if (slab.step === undefined) {
            /* Slabs that don't carry a step sweep past the camera. */
            B = mobile
              ? { ...A, x: vw / 2 + (A.x - vw / 2) * 1.6, y: vh * 0.66 + (A.y - vh * 0.66) * 1.4,
                  z: A.z + 120, o: 0, b: 6, sc: stepSc(vw) }
              : { ...A, x: A.x + (A.x - HERO.cx) * 1.5, y: A.y + (A.y - HERO.cy) * 1.3, z: A.z + 250, o: 0, b: 6 };
          } else {
            B = mobile
              ? stepPoseMobile((slab.step - stepPos) * 36 * D2R, vw, vh)
              : { ...stepPose((slab.step - stepPos) * 36 * D2R), sc: k };
            if (slab.kind === 'chart') B = { ...B, y: B.y + (mobile ? (vh < 720 ? -16 : 0) : 24) };
          }
          /* The ring holds its hero shape while the copy fades and the
             portrait sinks, then the camera moves. Blending poses from
             the first pixel of scroll made slabs cross each other
             mid-transition even though neither end pose overlaps. */
          const move = ease(seg(dolly, 0.22, 1));
          const m = (key) => lerp(A[key], B[key], move);
          /* Distant step slabs leave during the dolly and come back as
             their step approaches. Interpolating all five to their step
             poses at once made Approved, Live and the chart pile into
             each other mid-transition, where the original has Brief
             alone in frame by about 0.7vh. */
          const distant = slab.step === undefined ? 1
            : 1 - seg(dolly, 0.03, 0.30) * seg(Math.abs(slab.step - stepPos), 1.12, 1.65);
          const o = m('o') * ringIn * distant
            * (slab.step === undefined ? 1 - seg(dolly, 0.10, 0.55) : 1);
          if (mobile) {
            /* Real pixels, perspective 1000, origin at the centre. The
               centre is pre-compensated for the perspective divide so
               the slab lands where the pose says. */
            const f = 1000 / (1000 - m('z'));
            const px = vw / 2 + (m('x') - vw / 2) / f, py = vh / 2 + (m('y') - vh / 2) / f;
            node.style.transform =
              `translate(${px}px,${py}px) translateZ(${m('z')}px) ` +
              `rotateX(${m('rx')}deg) rotateY(${m('ry')}deg) rotateZ(${m('rz')}deg) scale(${m('sc')})`;
            node.style.setProperty('--blur', `${m('b').toFixed(2)}px`);
          } else {
            const f = 1500 / (1500 - m('z'));
            const px = 998 + (m('x') - 998) / f, py = 499 + (m('y') - 499) / f;
            node.style.transform =
              `translate(${ox + px * k}px,${oy + py * k}px) translateZ(${m('z') * k}px) ` +
              `rotateX(${m('rx')}deg) rotateY(${m('ry')}deg) rotateZ(${m('rz')}deg) scale(${m('sc')})`;
            node.style.setProperty('--blur', `${(m('b') * k).toFixed(2)}px`);
          }
          node.style.setProperty('--o', o.toFixed(3));
          /* Two layers, one either side of the portrait, because a
             single masked layer can't interleave with it. A slab only
             changes layer when it crosses the portrait's depth. */
          const layer = slabLayers.current[m('z') > (mobile ? 18 : 40) ? 1 : 0];
          if (layer && node.parentNode !== layer) layer.appendChild(node);
          node.style.zIndex = Math.round(1000 + m('z'));
          node.style.visibility = o < 0.01 ? 'hidden' : 'visible';
        });
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [cfg]);

  return (
    <section className={`scene ${cfg.brands ? 'has-brands' : 'no-brands'}`} id="top" ref={wrap}>
      <div className="scene-pin">
        <div className="scene-stage" ref={stage}>
          <div className="hero-glow" />
          <div className="design hero-copy" ref={heroCopy}>
            <p className="badge"><In s={17} /><Xg s={17} /> {cfg.badge}</p>
            <h1 className="display scene-h1">{cfg.headline}</h1>
          </div>
          <img className="scene-portrait" ref={portrait} src={cfg.portrait.src} alt=""
            fetchPriority="high" decoding="sync"
            onLoad={() => { if (portraitAt.current === null) portraitAt.current = performance.now(); }}
            style={{ width: cfg.portrait.w }} />
          <div className="slab-layer back" ref={el => slabLayers.current[0] = el}>
            {cfg.slabs.map((slab, i) => (
              <div key={slab.id} className="slab-slot" ref={el => slabs.current[i] = el}>
                <CurvedSlab slab={slab} />
              </div>
            ))}
          </div>
          <div className="slab-layer front" ref={el => slabLayers.current[1] = el} />
          <div className="design hero-ctas-wrap" ref={heroCtas}>
            <div className="ctas">
              <a className="btn dark" href={cfg.ctas[0][1]}>{cfg.ctas[0][0]}</a>
              <a className="btn glass-btn" href={cfg.ctas[1][1]}>{cfg.ctas[1][0]}</a>
            </div>
          </div>
          {cfg.brands && (
            <div className="design brands-design" ref={brands} style={{zIndex:8}}><div className="brands-bar">
              <p>Brands on 8x</p>
              <span className="wm wispr"><i className="wm-bars"><em/><em/><em/><em/></i>Flow</span>
              <span className="wm jack">Jack &amp; Jill</span>
              <span className="wm kylon"><i className="wm-sq" />Kylon</span>
              <span className="wm mate"><i className="wm-dot" />Mate</span>
            </div></div>
          )}
          <div className="design rail scene-rail" ref={rail}>
            <p>{cfg.railTitle}</p>
            <ol>{cfg.steps.map((st, i) => (
              <li key={st.rail} ref={el => railItems.current[i] = el}><span className="mono">0{i + 1}</span> {st.rail}</li>))}
            </ol>
            <div className="rail-line"><i ref={line} /></div>
          </div>
          <div className="design scene-copies" id="steps">
            {cfg.steps.map((st, i) => (
              <article key={st.h} className="scene-copy" ref={el => copies.current[i] = el}>
                <p className="eyebrow"><span className="mono">0{i + 1} / 05</span> · {cfg.sample}</p>
                <h2 className="display step-h">{st.h}</h2>
                <p className="intro">{st.intro}</p>
                {st.card}
              </article>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
