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
   995,560. Slab centres therefore run about 500 each way and 228 up and
   down, with depth doing the rest through the perspective. */
const HERO = { cx: 995, cy: 566, rx: 518, ry: 202, rz: 320 };
/* Steps: the camera sits inside the ring looking at the left half. The
   front slab is large and flat at centre-left, the next one curved and
   cut by the bottom of the viewport, the previous small and blurred at
   the top. */
const STEP = { cx: 500, cy: 522 };

function heroPose(theta) {
  const s = Math.sin(theta), c = Math.cos(theta);
  return {
    x: HERO.cx + s * HERO.rx,
    y: HERO.cy + c * HERO.ry + s * 26,
    z: c * HERO.rz,
    ry: s * 68,
    rx: c * 15 - 4,
    rz: s * -5,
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
        const k = Math.min(vw / 1920, vh / 959);
        const ox = (vw - 1920 * k) / 2, oy = (vh - 959 * k) / 2;
        if (stage.current) {
          stage.current.style.perspective = `${1500 * k}px`;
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
        const copyIn = seg(p, 0.8, 0.98);
        /* Once the camera is inside the ring, the slab layer is masked
           above the rail. The outgoing slab fades out under the rail
           labels instead of sitting blurred behind the header, which is
           how the original reads. The mask is gone in the hero. */
        {
          const top = lerp(-80, 318, ease(seg(p, 0.62, 1.0)));
          const a = oy + top * k, b = oy + (top + 26) * k;
          const m = `linear-gradient(to bottom, transparent ${a.toFixed(1)}px, black ${b.toFixed(1)}px)`;
          slabLayers.current.forEach(layer => {
            if (!layer) return;
            layer.style.webkitMaskImage = m;
            layer.style.maskImage = m;
            layer.style.perspective = `${1500 * k}px`;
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
          brands.current.style.transform = `translate(${ox}px,${oy + extra}px) scale(${k})`;
        }
        if (portrait.current) {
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
          const A = heroPose(theta);
          let B;
          if (slab.step === undefined) {
            /* Slabs that don't carry a step sweep past the camera. */
            B = { ...A, x: A.x + (A.x - HERO.cx) * 1.5, y: A.y + (A.y - HERO.cy) * 1.3, z: A.z + 250, o: 0, b: 6 };
          } else {
            B = stepPose((slab.step - stepPos) * 36 * D2R);
            if (slab.kind === 'chart') B = { ...B, y: B.y + 24 };
          }
          const m = (key) => lerp(A[key], B[key], dolly);
          const o = m('o') * ringIn * (slab.step === undefined ? 1 - seg(dolly, 0.22, 0.72) : 1);
          const f = 1500 / (1500 - m('z'));
          const px = 998 + (m('x') - 998) / f, py = 499 + (m('y') - 499) / f;
          node.style.transform =
            `translate(${ox + px * k}px,${oy + py * k}px) translateZ(${m('z') * k}px) ` +
            `rotateX(${m('rx')}deg) rotateY(${m('ry')}deg) rotateZ(${m('rz')}deg) scale(${k})`;
          node.style.setProperty('--o', o.toFixed(3));
          node.style.setProperty('--blur', `${(m('b') * k).toFixed(2)}px`);
          /* Two layers, one either side of the portrait, because a
             single masked layer can't interleave with it. A slab only
             changes layer when it crosses the portrait's depth. */
          const layer = slabLayers.current[m('z') > 40 ? 1 : 0];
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
    <section className="scene" id="top" ref={wrap}>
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
            <div className="design" ref={brands} style={{zIndex:8}}><div className="brands-bar">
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
