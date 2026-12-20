import { useEffect, useRef, useState } from 'react';
import { Img, DashImg, In, Xg, Avatars, DottedChart, CLICK_PTS, SlabIcon } from './App.jsx';
import { byId } from './data.js';
import {
  clamp, lerp, ease, seg, D2R, slabPose, cameraFor, placement,
} from './gl/poses.js';
import { createRenderer } from './gl/renderer.js';
import './gl/scene.css';

/* One continuous scene, hero through the five steps, drawn on a single
   WebGL canvas because that's what the original is and DOM transforms
   couldn't make the glass bend anything. Eight curved glass slabs sit
   on a tilted ring around the portrait. Scroll fades the hero copy in
   place, sinks the portrait, dollies the camera into that same ring,
   then rotates it 45 degrees per step while the copy crossfades on the
   right.

   The staging didn't change when the renderer did. Poses, progress
   mapping and the face-centred orbit live in gl/poses.js exactly as the
   orbit rounds verified them, the canvas uses the same CSS perspective
   those numbers were measured under, and the copy, rail, CTAs and
   brands bar are still DOM over the top. If WebGL isn't available the
   old DOM ring renders instead, from the same poses, so the hero is
   never blank. */

export { clamp, lerp, ease, seg };
export const T = (id, icon, top, sub, extra = {}) =>
  ({ id, kind: 'text', icon, top, sub, w: 410, h: 150, ...extra });

/* ---------- DOM fallback, the ring as it was before WebGL ---------- */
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
export default function Scene({ cfg }) {
  const wrap = useRef(null), stage = useRef(null), portrait = useRef(null);
  const canvas = useRef(null);
  const heroCopy = useRef(null), heroCtas = useRef(null), brands = useRef(null);
  const rail = useRef(null), line = useRef(null), railItems = useRef([]);
  const slabs = useRef([]), copies = useRef([]), slabLayers = useRef([]);
  const portraitAt = useRef(null);
  const [glFailed, setGlFailed] = useState(false);

  useEffect(() => {
    const renderer = glFailed || !canvas.current ? null
      : createRenderer(canvas.current, cfg, {
          clickPts: CLICK_PTS,
          onLost: () => setGlFailed(true),
        });
    if (!glFailed && !renderer) { setGlFailed(true); return; }

    let raf, shown = 0, last = performance.now(), idle = 0;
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
           scrollbar closely enough that a fast flick doesn't drift. The
           smoothing now runs on elapsed time rather than frames, so a
           120Hz screen settles the front slab at the same rate a 60Hz
           one does instead of twice as fast. */
        const dt = Math.min(100, now - last); last = now;
        const rate = Math.abs(s - shown) > 1.2 ? 0.35 : 0.14;
        shown += (s - shown) * (1 - Math.pow(1 - rate, dt / (1000 / 60)));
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
        /* Once the camera is inside the ring, the slabs are masked above
           the rail. The outgoing slab fades out under the rail labels
           instead of sitting blurred behind the header, which is how the
           original reads. The mask is gone in the hero. The shader takes
           the same two y values the CSS mask used. */
        const maskTop = mobile
          ? lerp(-80, 148, ease(seg(p, 0.62, 1.0)))
          : lerp(-80, 318, ease(seg(p, 0.62, 1.0)));
        const mask = mobile
          ? [maskTop, maskTop + 22]
          : [oy + maskTop * k, oy + (maskTop + 26) * k];
        if (!renderer) {
          const m = `linear-gradient(to bottom, transparent ${mask[0].toFixed(1)}px, black ${mask[1].toFixed(1)}px)`;
          slabLayers.current.forEach(layer => {
            if (!layer) return;
            layer.style.webkitMaskImage = m;
            layer.style.maskImage = m;
            layer.style.perspective = mobile ? '1000px' : `${1500 * k}px`;
          });
        }
        if (portraitAt.current === null && portrait.current?.complete && portrait.current.naturalWidth)
          portraitAt.current = now;
        /* The preloaded DOM portrait is what's on screen for the first
           frames, and it becomes the texture the moment it has loaded.
           The centre of the hero is never empty while anything prepares. */
        if (renderer && portrait.current?.complete && portrait.current.naturalWidth)
          renderer.setPortrait(portrait.current);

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

        /* The portrait's rectangle in viewport pixels. The DOM image and
           the textured plane both take it from here, so the handover
           between them can't move her by a pixel. */
        const img = portrait.current;
        const ratio = img?.naturalWidth ? img.naturalHeight / img.naturalWidth : 1.35;
        let rect, shadowDrop;
        if (mobile) {
          /* Sized to the phone frame from the page config: width as a
             multiple of the viewport (shoulders may crop at the edges,
             as they do on desktop), top as a fraction of its height. */
          const mp = cfg.mobilePortrait || { w: 1.1, top: 0.29 };
          const wPx = Math.min(vw * mp.w, 540, vh * 0.66);
          const sc = wPx / cfg.portrait.w * (1 + sink * 0.10);
          rect = {
            x: (vw - wPx) / 2, y: vh * mp.top + sink * vh * 0.62,
            w: cfg.portrait.w * sc, h: cfg.portrait.w * ratio * sc,
          };
          shadowDrop = 26 * sc;
        } else {
          const y = cfg.portrait.y + sink * 760;
          /* Grow the cut-out just enough on taller viewports that its
             bottom always runs past the viewport (and past the brands
             bar), centred so the face doesn't drift. At 959 the factor
             is 1 and nothing changes. The mask feather stays as a
             backstop, it just never gets to show a straight edge. */
          const hDesign = cfg.portrait.w * ratio;
          const cover = Math.max(1,
            (vh + 20 - (oy + cfg.portrait.y * k)) / (hDesign * k));
          const x = cfg.portrait.x - (cover - 1) * cfg.portrait.w / 2;
          const sc = (1 + sink * 0.16) * k * cover;
          rect = {
            x: ox + x * k, y: oy + y * k,
            w: cfg.portrait.w * sc, h: hDesign * sc,
          };
          shadowDrop = 26 * sc;
        }
        const portraitOpacity = p > 0.78 ? 0 : 1;
        if (img) {
          img.style.transform =
            `translate(${rect.x}px,${rect.y}px) scale(${rect.w / cfg.portrait.w})`;
          /* Hidden only once the canvas is drawing her itself. */
          img.style.opacity = renderer?.hasPortrait ? 0 : portraitOpacity;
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

        /* The original idles at about half a degree a second, which is
           faithful and also reads as a still image, so at the user's
           request the ring runs at 2.5 degrees a second instead: a
           revolution in a little over two minutes, visibly alive
           without turning into a carousel. The speed is integrated a
           frame at a time with the dolly factor on each increment. The
           old code multiplied total elapsed idle by (1 - dolly), which
           unwound every degree the ring had turned the moment someone
           scrolled, and a faster orbit would have made that spin back
           obvious. Now the ring just stops idling as the camera goes
           in. dt is capped, so a background tab can't jump the ring. */
        idle += (dt / 1000) * 2.5 * D2R * (1 - dolly);
        /* Portrait first, ring after a short delay, the order the
           original loads in. Timing from the portrait's own load means
           a slow image can't leave the ring orbiting an empty centre. */
        const ringIn = portraitAt.current === null ? 0
          : clamp((now - portraitAt.current - 420) / 1100);
        const frame = { vw, vh, mobile, k, ox, oy, idle, dolly, stepPos, ringIn };
        const cam = cameraFor(frame);
        const placed = cfg.slabs.map((slab, i) => {
          const pose = slabPose(cfg, slab, i, frame);
          return {
            pose,
            pl: placement(pose, frame, cam),
            /* One threshold either side of the portrait's depth, the
               split the DOM layers used. In WebGL it also decides which
               refraction target a slab reads. */
            front: pose.z > (mobile ? 18 : 40),
          };
        });

        if (renderer) {
          const stageRect = stage.current.getBoundingClientRect();
          renderer.draw({
            vw, vh, mobile, cam, mask,
            slabs: placed,
            portrait: { rect, opacity: portraitOpacity, shadowDrop },
            doc: {
              x: stageRect.left + scrollX, y: stageRect.top + scrollY,
              w: document.documentElement.clientWidth,
              h: document.documentElement.scrollHeight,
            },
            glow: mobile
              ? { x: vw / 2, y: vh * 0.58, rx: 320, ry: 280 }
              : { x: vw / 2, y: vh * 0.56, rx: 490, ry: 380 },
          });
        } else {
          placed.forEach(({ pose, pl, front }, i) => {
            const node = slabs.current[i]; if (!node) return;
            node.style.transform =
              `translate(${pl.x}px,${pl.y}px) translateZ(${pl.z}px) ` +
              `rotateX(${pl.rx}deg) rotateY(${pl.ry}deg) rotateZ(${pl.rz}deg) scale(${pl.sc})`;
            node.style.setProperty('--blur', `${pl.blur.toFixed(2)}px`);
            node.style.setProperty('--o', pl.o.toFixed(3));
            /* Two layers, one either side of the portrait, because a
               single masked layer can't interleave with it. A slab only
               changes layer when it crosses the portrait's depth. */
            const layer = slabLayers.current[front ? 1 : 0];
            if (layer && node.parentNode !== layer) layer.appendChild(node);
            node.style.zIndex = Math.round(1000 + pose.z);
            node.style.visibility = pl.o < 0.01 ? 'hidden' : 'visible';
          });
        }
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => { cancelAnimationFrame(raf); renderer?.dispose(); };
  }, [cfg, glFailed]);

  return (
    <section className={`scene ${cfg.brands ? 'has-brands' : 'no-brands'}`} id="top" ref={wrap}>
      <div className="scene-pin">
        <div className="scene-stage" ref={stage}>
          <div className="hero-glow" />
          {!glFailed && <canvas className="scene-gl" ref={canvas} aria-hidden="true" />}
          <div className="design hero-copy" ref={heroCopy}>
            <p className="badge"><In s={17} /><Xg s={17} /> {cfg.badge}</p>
            <h1 className="display scene-h1">{cfg.headline}</h1>
          </div>
          <img className="scene-portrait" ref={portrait} src={cfg.portrait.src} alt=""
            fetchPriority="high" decoding="sync"
            onLoad={() => { if (portraitAt.current === null) portraitAt.current = performance.now(); }}
            style={{ width: cfg.portrait.w }} />
          {glFailed && (
            <>
              <div className="slab-layer back" ref={el => slabLayers.current[0] = el}>
                {cfg.slabs.map((slab, i) => (
                  <div key={slab.id} className="slab-slot" ref={el => slabs.current[i] = el}>
                    <CurvedSlab slab={slab} />
                  </div>
                ))}
              </div>
              <div className="slab-layer front" ref={el => slabLayers.current[1] = el} />
            </>
          )}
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
