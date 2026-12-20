import { useEffect, useRef, useState } from 'react';
import { byId } from './data.js';
import './widgets.css';

/* Dashboard dot animations, rebuilt on canvas 2D from what the original
   visibly does in the reference screenshot and ANIMATION.md. Our own
   geometry throughout: a swirl warped dot grid for the audience blob, a
   projected hill surface for demo requests, and the day snapping area
   chart with its verified behaviour kept exact.

   Every canvas pauses when it scrolls offscreen or the tab hides, caps
   its pixel ratio, thins its dots on narrow cards, and renders one still
   frame for prefers-reduced-motion. */

const DEEP = [76, 26, 222];
const MID = [126, 79, 255];
const LIGHT = [178, 156, 245];
const PALE = [198, 191, 214];
const rgb = ([r, g, b]) => `rgb(${r},${g},${b})`;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const lerp = (a, b, t) => a + (b - a) * t;
/* Smootherstep. Dots leave and arrive gently, never with a snap. */
const ease = (t) => { t = clamp(t, 0, 1); return t * t * t * (t * (t * 6 - 15) + 10); };
const smooth = (t) => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
/* Stable per dot hash, so a resize doesn't reshuffle the shading. */
const hash01 = (i) => {
  let x = (i + 1) * 2654435761;
  x ^= x >> 15; x = Math.imul(x, 2246822519); x ^= x >> 13;
  return ((x >>> 0) % 10000) / 10000;
};

/* A 32 step violet ramp, pale grey lavender through to deep violet.
   Precomputed because the wave recolours every dot on every frame. */
const RAMP = Array.from({ length: 33 }, (_, i) => {
  const f = i / 32;
  const stops = [[0, [194, 187, 210]], [0.38, LIGHT], [0.68, MID], [1, DEEP]];
  for (let s = 0; s < stops.length - 1; s++) {
    if (f <= stops[s + 1][0]) {
      const t = (f - stops[s][0]) / (stops[s + 1][0] - stops[s][0]);
      return rgb(stops[s][1].map((c, k) => Math.round(lerp(c, stops[s + 1][1][k], t))));
    }
  }
  return rgb(DEEP);
});
const ramp = (f) => RAMP[Math.round(clamp(f, 0, 1) * 32)];

/* Hold, morph, hold, morph back. Returns 0 in the first state and 1 in
   the second. The full cycle lands inside the 8 to 12 seconds the
   original was estimated at. */
function cycleP(t, hold, morph) {
  const total = 2 * (hold + morph);
  const x = ((t % total) + total) % total;
  if (x < hold) return 0;
  if (x < hold + morph) return (x - hold) / morph;
  if (x < 2 * hold + morph) return 1;
  return 1 - (x - 2 * hold - morph) / morph;
}

/* Canvas plumbing shared by the three widgets. The draw callback gets CSS
   pixels and a clock that only advances while the canvas is on screen, so
   a widget never jumps ahead in its cycle while nobody is looking. */
function useCanvas(drawRef) {
  const ref = useRef(null);
  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
    let W = 0, H = 0, raf = 0, visible = false, last = 0, clock = 0, dead = false;

    const size = () => {
      const r = canvas.getBoundingClientRect();
      if (!r.width || !r.height) return false;
      const dpr = Math.min(window.devicePixelRatio || 1, r.width < 480 ? 1.75 : 2);
      W = r.width; H = r.height;
      canvas.width = Math.round(W * dpr);
      canvas.height = Math.round(H * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      return true;
    };
    const frame = (now) => {
      raf = 0;
      if (dead || !visible || document.hidden) return;
      const dt = last ? Math.min(64, now - last) : 16;
      last = now; clock += dt;
      ctx.clearRect(0, 0, W, H);
      drawRef.current(ctx, W, H, clock, dt);
      raf = requestAnimationFrame(frame);
    };
    const kick = () => {
      if (reduced) {
        if (W) { ctx.clearRect(0, 0, W, H); drawRef.current(ctx, W, H, 0, 16); }
        return;
      }
      if (visible && !document.hidden && !raf) { last = 0; raf = requestAnimationFrame(frame); }
    };
    const ro = new ResizeObserver(() => { if (size()) kick(); });
    ro.observe(canvas);
    const io = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      if (visible) kick();
      else if (raf) { cancelAnimationFrame(raf); raf = 0; }
    }, { threshold: 0.04 });
    io.observe(canvas);
    const onVis = () => kick();
    document.addEventListener('visibilitychange', onVis);
    size();
    return () => {
      dead = true;
      if (raf) cancelAnimationFrame(raf);
      ro.disconnect(); io.disconnect();
      document.removeEventListener('visibilitychange', onVis);
    };
  }, [drawRef]);
  return ref;
}

/* ------------------------------------------------------------------ */
/* Who it reached                                                      */
/* ------------------------------------------------------------------ */

/* The audience starts as an even hex grid, then two gentle vortices warp
   it: a core up and to the right, a counter swirl low on the left. That's
   what bends the grid into fingerprint ridges without the tidy target
   rings a polar layout gives you. The second state remaps the same dots
   radially into a wider, flatter map shape with a coastline wobble and a
   bay along the bottom, so every dot keeps its identity, its shade and
   its size through the morph. */
const blobRadiusA = (th) => {
  let r = 0.93 * (1 + 0.022 * Math.cos(3 * th + 0.8) + 0.014 * Math.cos(5 * th - 1.2));
  r *= 1 + 0.08 * Math.max(0, Math.sin(th)) ** 2;               // longer below
  r *= 1 - 0.11 * Math.max(0, Math.sin(th)) * Math.abs(Math.cos(th)) ** 1.5;
  return r;
};
const blobRadiusB = (th) =>
  0.90 * (1 + 0.12 * Math.cos(3 * th + 0.7) + 0.08 * Math.cos(5 * th - 1.2)
    + 0.045 * Math.cos(8 * th + 2));

function swirl(x, y, cx, cy, amp, sig) {
  const dx = x - cx, dy = y - cy;
  const a = amp * Math.exp(-(dx * dx + dy * dy) / (2 * sig * sig));
  return [cx + dx * Math.cos(a) - dy * Math.sin(a), cy + dx * Math.sin(a) + dy * Math.cos(a)];
}

function buildBlob(spacing) {
  const dots = [];
  let row = 0;
  for (let y = -1.08; y <= 1.12; y += spacing * 0.92, row++) {
    for (let x = -1.08 + (row % 2 ? spacing / 2 : 0); x <= 1.08; x += spacing) {
      const th = Math.atan2(y, x);
      const r = Math.hypot(x, y);
      const u = r ? r / blobRadiusA(th) : 0;
      if (u > 0.99) continue;
      let [ax, ay] = swirl(x, y, 0.16, -0.18, 0.44, 0.56);
      [ax, ay] = swirl(ax, ay, -0.08, 0.48, -0.30, 0.52);
      ax += 0.03 * Math.sin(ay * 2.2);
      const rb = u * blobRadiusB(th);
      let bx = Math.cos(th) * rb * 1.24;
      let by = Math.sin(th) * rb * 0.76;
      by += 0.08 * Math.sin(bx * 1.9 + 0.3) * u - 0.04 * bx * u;
      by -= 0.10 * Math.exp(-(((bx - 0.02) / 0.36) ** 2)) * Math.max(0, by);
      [bx, by] = swirl(bx, by, 0.15, -0.05, 0.30, 0.52);

      /* Shade comes from a few soft density patches rather than distance
         alone: deep along the S shaped spine and the upper left arcs,
         pale grey lavender in the hollow left of the core and along the
         top and right edges, the way the screenshot reads. */
      const g = (cx, cy, sx, sy = sx) => Math.exp(-((((ax - cx) / sx) ** 2) + (((ay - cy) / sy) ** 2)));
      let f = 0.28 + 0.48 * g(0.14, -0.12, 0.50, 0.70) + 0.42 * g(0, 0.65, 0.42, 0.50)
        + 0.48 * g(-0.72, -0.48, 0.42) + 0.34 * g(0.70, 0.28, 0.40)
        + 0.30 * g(-0.62, 0.62, 0.38) + 0.24 * g(0.30, -0.78, 0.38);
      f -= 0.12 * u + 0.28 * g(-0.32, -0.02, 0.26, 0.42) + 0.22 * g(0.60, -0.40, 0.28)
        + 0.18 * g(-0.12, -0.82, 0.34);
      f += (hash01(dots.length) - 0.5) * 0.15;
      const shade = f > 0.70 ? 0 : f > 0.47 ? 1 : f > 0.28 ? 2 : 3;
      dots.push({
        a: [ax, ay], b: [bx, by], u, th, shade,
        /* Outer dots set off first and the core follows, with a little
           variation by angle so the shape flows instead of pulsing. */
        delay: 0.16 * (1 - u) + 0.07 * (0.5 + 0.5 * Math.sin(th + 1)),
      });
    }
  }
  return dots;
}

const BLOB_SHADES = [DEEP, MID, LIGHT, PALE].map(rgb);
const BLOB_SIZES = [3.8, 3.5, 3.1, 2.8];
/* Avatars sit on the shape in both states: one up right, one on the left
   edge, one low. They travel with the morph on a slight arc. */
const AVATAR_A = [[0.50, -0.72], [-0.84, -0.05], [0.29, 0.85]];
const AVATAR_B = [[0.86, -0.44], [-1.02, 0.04], [0.04, 0.62]];

export function MorphDots({ tip, avatars = ['riya', 'helen', 'daniel'] }) {
  const state = useRef({ key: '', dots: [] });
  const imgs = useRef([]);
  const tipRef = useRef(null);
  const draw = useRef(null);

  draw.current = (ctx, W, H, t) => {
    const spacing = W < 320 ? 0.090 : 0.076;
    if (state.current.key !== spacing) {
      state.current = { key: spacing, dots: buildBlob(spacing) };
    }
    const p = cycleP(t, 3700, 1800);
    const S = Math.min(W / 2.72, H / 2.18);
    const cx = W / 2, cy = H / 2;
    const dotScale = clamp(S / 138, 0.78, 1.08);
    const avP = ease(clamp((p - 0.06) / 0.88, 0, 1));
    const avs = AVATAR_A.map(([ax, ay], i) => [
      lerp(ax, AVATAR_B[i][0], avP),
      lerp(ay, AVATAR_B[i][1], avP) - Math.sin(Math.PI * avP) * 0.07,
    ]);
    const avatarR = (W < 320 ? 24 : 27);

    for (const d of state.current.dots) {
      const q = ease((p - d.delay) / 0.77);
      let x = lerp(d.a[0], d.b[0], q);
      let y = lerp(d.a[1], d.b[1], q);
      if (q > 0 && q < 1) {
        /* A tangential lift mid morph, so dots sweep round the core
           instead of sliding in straight lines. */
        const sw = Math.sin(Math.PI * q) * 0.07;
        x += -d.a[1] * sw * 0.4;
        y += d.a[0] * sw * 0.4 - Math.sin(Math.PI * q) * 0.04;
      }
      /* Barely there idle breathing along the ridges. */
      const br = Math.sin(t / 1500 + d.u * 3.2 + d.th) * 0.006;
      x += -y * br; y += x * br;
      const px = cx + x * S, py = cy + y * S;
      /* Clear a soft halo under each avatar, as in the screenshot. */
      let alpha = 1;
      for (const [ax, ay] of avs) {
        const dist = Math.hypot(px - (cx + ax * S), py - (cy + ay * S));
        if (dist < avatarR + 9) alpha = Math.min(alpha, smooth((dist - avatarR - 2) / 7));
      }
      if (alpha <= 0.01) continue;
      ctx.globalAlpha = alpha;
      ctx.fillStyle = BLOB_SHADES[d.shade];
      ctx.beginPath();
      ctx.arc(px, py, BLOB_SIZES[d.shade] * dotScale, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    avs.forEach(([ax, ay], i) => {
      const el = imgs.current[i];
      if (el) el.style.transform =
        `translate(${cx + ax * S}px,${cy + ay * S}px) translate(-50%,-50%)`;
    });
    if (tipRef.current) {
      const on = smooth((p - 0.78) / 0.18);
      tipRef.current.style.opacity = on;
      tipRef.current.style.transform = `translateY(${(1 - on) * 7}px)`;
    }
  };
  const ref = useCanvas(draw);

  return (
    <div className="morph-wrap">
      <canvas ref={ref} className="morph-canvas" aria-hidden="true" />
      {avatars.map((id, i) => {
        const c = byId[id];
        if (!c) return null;
        return (
          <img key={id} ref={(el) => { imgs.current[i] = el; }} className="morph-avatar"
            src={c.src} alt="" loading="lazy"
            onError={(e) => { if (!e.currentTarget.src.endsWith(c.fallback)) e.currentTarget.src = c.fallback; }} />
        );
      })}
      <div ref={tipRef} className="tooltip morph-tip">
        <small className="mono">{tip[0]}</small><b className="mono">{tip[1]}</b>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Demo requests                                                       */
/* ------------------------------------------------------------------ */

/* One soft hill per day, sized by that day's value and sitting on a
   meandering ridge near the back of the plane. Rows of dots sample the
   surface and an oblique projection does the perspective: back rows
   narrow, compress and lighten, front rows spread and grow, and the
   plane pinches to a tail at both ends. For the columns state the same
   dots gather into a dot matrix per day, matched by height so rows stay
   coherent through the morph, while the surplus thins out early. */
function buildWave(values, W, H) {
  const n = values.length;
  const mx = Math.max(...values);
  const rows = W < 430 ? 16 : 18;
  const cols = Math.round(clamp(W / 11.5, 38, 80));
  const hills = values.map((v, i) => ({
    x: 0.15 + 0.62 * (n === 1 ? 0.5 : i / (n - 1)),
    z: 0.74 + 0.09 * Math.sin(i * 1.7 + 0.4),
    a: (v / mx) ** 0.78,
  }));
  const dots = [];
  for (let ri = 0; ri < rows; ri++) {
    const d = ri / (rows - 1);              // 0 front, 1 back
    for (let ci = 0; ci < cols; ci++) {
      const x = ci / (cols - 1);
      let h = 0.02, raw = 0;
      for (const hill of hills) {
        h += hill.a * 0.92 * Math.exp(-(((x - hill.x) / 0.092) ** 2) - (((d - hill.z) / 0.46) ** 2));
        raw = Math.max(raw, hill.a * Math.exp(-(((x - hill.x) / 0.13) ** 2)));
      }
      h = Math.min(1.12, h);
      const pinch = 0.07 + 0.93 * Math.min(1, x / 0.20, (1 - x) / 0.24) ** 0.7;
      const zz = 0.50 + (d - 0.50) * pinch;
      const px = W / 2 + (x - 0.5) * W * 1.04 * (1 - 0.23 * zz) + (zz - 0.5) * W * 0.07;
      const py = H * 0.95 - (zz ** 1.45) * H * 0.34 - h * H * 0.48 - (x - 0.5) * H * 0.12
        + Math.sin(Math.PI * x) * H * 0.05 * (1 - d);
      dots.push({ x, d, px, py, h, raw, pinch, slot: null, day: 0, cx: 0 });
    }
  }

  const dayGap = n > 1 ? (W - 84) / (n - 1) : W;
  const wcols = dayGap > 100 ? 7 : dayGap > 62 ? 6 : dayGap > 44 ? 5 : 4;
  const sp = Math.min(10.5, dayGap * 0.80 / (wcols - 1));
  for (let day = 0; day < n; day++) {
    const mine = dots.filter((q) =>
      clamp(Math.round(((q.x - 0.15) / 0.62) * (n - 1)), 0, n - 1) === day);
    mine.sort((a, b) => a.py - b.py || a.px - b.px);
    const cx = 42 + (W - 84) * (n === 1 ? 0.5 : day / (n - 1));
    const nrows = Math.max(2, Math.round(H * 0.84 * (values[day] / mx) / sp));
    const slots = [];
    for (let r = nrows - 1; r >= 0; r--) {
      for (let c = 0; c < wcols; c++) {
        slots.push([cx + (c - (wcols - 1) / 2) * sp, H - 9 - r * sp, nrows > 1 ? r / (nrows - 1) : 1]);
      }
    }
    /* Keep an even spread of the wave's dots for the column, highest
       dots taking the highest slots. The rest fade on the way. */
    mine.forEach((q) => { q.day = day; q.cx = cx; });
    slots.forEach((slot, j) => {
      const q = mine[Math.round(j * (mine.length - 1) / Math.max(1, slots.length - 1))];
      if (q && !q.slot) q.slot = slot;
    });
    /* Collisions from the even spread get the nearest free dot. */
    const free = mine.filter((q) => !q.slot);
    let fi = 0;
    slots.forEach((slot) => {
      if (!mine.some((q) => q.slot === slot) && free[fi]) free[fi++].slot = slot;
    });
  }
  /* Back rows first, so front dots sit on top of the slope. */
  dots.sort((a, b) => b.d - a.d);
  return dots;
}

export function MorphBars({ values }) {
  const state = useRef({ key: '', dots: [] });
  const draw = useRef(null);

  draw.current = (ctx, W, H, t) => {
    const key = `${Math.round(W)}x${Math.round(H)}:${values.join(',')}`;
    if (state.current.key !== key) state.current = { key, dots: buildWave(values, W, H) };
    const p = cycleP(t + 900, 3400, 1750);
    const n = values.length;

    for (const q of state.current.dots) {
      const delay = 0.15 * (n > 1 ? q.day / (n - 1) : 0) + 0.09 * (1 - q.d);
      const m = ease((p - delay) / 0.76);
      /* Gentle undulation while it's a surface, gone once it's columns. */
      let px = q.px;
      let py = q.py - Math.sin(q.x * 9 - t / 760 + q.d * 4) * 2.4 * Math.min(1, q.h + 0.15) * (1 - m);
      let f = 0.94 * (q.h ** 1.12) + 0.38 * ((1 - q.d) ** 4) * q.raw + 0.10 * q.raw * q.d - 0.08;
      let r = 1.55 + 1.75 * ((1 - q.d) ** 1.1) + 0.7 * q.h;
      let alpha = 0.10 + 0.90 * (q.pinch ** 1.4);
      if (m > 0) {
        if (!q.slot) {
          alpha *= clamp(1 - m * 1.85, 0, 1);
          if (alpha <= 0.01) continue;
          r *= 1 - 0.55 * m;
          px = lerp(px, q.cx, m * 0.6);
          py = lerp(py, H * 0.92, m * 0.4);
        } else {
          const [sx, sy, sr] = q.slot;
          px = lerp(px, sx, m);
          py = lerp(py, sy, m) - Math.sin(Math.PI * m) * 17;
          alpha = lerp(alpha, 1, m);
          r = lerp(r, W < 430 ? 2.7 : 3.3, m);
          f = lerp(f, 0.30 + 0.55 * sr + 0.22 * q.raw, m);
        }
      }
      ctx.globalAlpha = alpha;
      ctx.fillStyle = ramp(f);
      ctx.beginPath();
      ctx.arc(px, py, r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  };
  const ref = useCanvas(draw);
  return <canvas ref={ref} className="morph-bars" aria-hidden="true" />;
}

/* ------------------------------------------------------------------ */
/* Area chart with the day snapping tooltip                            */
/* ------------------------------------------------------------------ */

/* Behaviour is the verified one and hasn't changed: the tooltip snaps to
   the nearest day, a dotted guide and ring marker sit on that day, its
   column is highlighted, and leaving the chart resets to the default day.
   The polish is only in the rendering, a denser dot field that pales
   towards the baseline and a marker that glides between days instead of
   teleporting. The dot field itself is cached offscreen per size, since
   it never changes between frames. */
export function SnapChart({ days, def = 2, unit = 'clicks', colour = '#7C4DFF' }) {
  const [sel, setSel] = useState(def);
  const wrap = useRef(null);
  const anim = useRef({ pos: def, cache: null, key: '', geom: null });
  const draw = useRef(null);

  const geometry = (W, H) => {
    const max = Math.max(...days.map((d) => d.v)) * 1.16 || 1;
    const pad = Math.max(30, W * 0.055);
    const xs = days.map((_, i) => pad + (i / (days.length - 1)) * (W - pad * 2));
    const ys = days.map((d) => H * 0.93 - (d.v / max) * H * 0.70);
    const yAt = (x) => {
      const t = clamp((x - pad) / (W - pad * 2), 0, 1) * (days.length - 1);
      const i = Math.min(days.length - 2, Math.floor(t)), f = t - i;
      const p = (j) => ys[clamp(j, 0, days.length - 1)];
      return 0.5 * (2 * p(i) + (-p(i - 1) + p(i + 1)) * f
        + (2 * p(i - 1) - 5 * p(i) + 4 * p(i + 1) - p(i + 2)) * f * f
        + (-p(i - 1) + 3 * p(i) - 3 * p(i + 1) + p(i + 2)) * f ** 3);
    };
    return { xs, ys, yAt, pad };
  };

  draw.current = (ctx, W, H, t, dt) => {
    const key = `${Math.round(W)}x${Math.round(H)}`;
    if (anim.current.key !== key) {
      const geom = geometry(W, H);
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const cache = document.createElement('canvas');
      cache.width = W * dpr; cache.height = H * dpr;
      const c = cache.getContext('2d');
      c.setTransform(dpr, 0, 0, dpr, 0, 0);
      /* Area dots in offset rows, violet under the line and paling to a
         grey lavender wash at the baseline. */
      let row = 0;
      for (let x = 5; x <= W - 5; x += 10.5, row++) {
        const top = geom.yAt(x);
        for (let y = top + 13 + (row % 2) * 5; y < H - 3; y += 11) {
          const depth = clamp((y - top) / (H * 0.75), 0, 1);
          c.globalAlpha = 0.85 - depth * 0.55;
          c.fillStyle = ramp(0.62 - depth * 0.62);
          c.beginPath();
          c.arc(x, y, 2.1 - depth * 0.4, 0, Math.PI * 2);
          c.fill();
        }
      }
      /* The line itself, a tight run of deep dots. */
      c.globalAlpha = 1;
      for (let x = 4; x <= W - 4; x += 7.5) {
        c.fillStyle = colour;
        c.beginPath();
        c.arc(x, geom.yAt(x), 2.7, 0, Math.PI * 2);
        c.fill();
      }
      anim.current = { ...anim.current, cache, key, geom };
    }
    const { xs, ys } = anim.current.geom;
    /* Glide the marker to the snapped day. */
    anim.current.pos += (sel - anim.current.pos) * (1 - Math.exp(-dt / 65));
    if (Math.abs(sel - anim.current.pos) < 0.002) anim.current.pos = sel;
    const pos = anim.current.pos;
    const i0 = clamp(Math.floor(pos), 0, days.length - 1);
    const i1 = clamp(i0 + 1, 0, days.length - 1);
    const mx = lerp(xs[i0], xs[i1], pos - i0);
    const my = lerp(ys[i0], ys[i1], pos - i0);
    const band = days.length > 1 ? (xs[1] - xs[0]) : W / 4;

    ctx.fillStyle = 'rgba(126,79,255,0.09)';
    ctx.beginPath();
    ctx.roundRect(mx - band / 2, 4, band, H - 8, 12);
    ctx.fill();
    ctx.drawImage(anim.current.cache, 0, 0, W, H);
    /* Dotted guide. */
    ctx.fillStyle = 'rgba(90,40,220,0.75)';
    for (let y = 8; y < H - 4; y += 9) {
      ctx.beginPath(); ctx.arc(mx, y, 1.5, 0, Math.PI * 2); ctx.fill();
    }
    ctx.fillStyle = '#fff';
    ctx.strokeStyle = '#5A28DC';
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(mx, my, 8, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#5A28DC';
    ctx.beginPath(); ctx.arc(mx, my, 3.2, 0, Math.PI * 2); ctx.fill();
  };
  const ref = useCanvas(draw);

  const move = (e) => {
    const el = ref.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    const pad = Math.max(30, r.width * 0.055);
    const x = e.clientX - r.left;
    let best = 0;
    days.forEach((_, i) => {
      const dx = pad + (i / (days.length - 1)) * (r.width - pad * 2);
      const bx = pad + (best / (days.length - 1)) * (r.width - pad * 2);
      if (Math.abs(dx - x) < Math.abs(bx - x)) best = i;
    });
    if (best !== sel) setSel(best);
  };

  const d = days[sel];
  const max = Math.max(...days.map((x) => x.v)) * 1.16 || 1;
  const leftPct = 5.5 + (sel / (days.length - 1)) * 89;
  return (
    <div className="snap" ref={wrap} onMouseMove={move} onMouseLeave={() => setSel(def)}>
      <canvas ref={ref} className="snap-canvas" aria-hidden="true" />
      <div className="tooltip snap-tip"
        style={{ left: `${leftPct}%`, top: `${clamp(93 - (d.v / max) * 70, 4, 88)}%` }}>
        <small className="mono">{d.label}</small>
        <b className="mono">{d.text || `${d.v.toLocaleString()} ${unit}`}</b>
        {d.note && <span>{d.note}</span>}
      </div>
      <div className="xlabels mono">
        {days.filter((_, i) => i % Math.ceil(days.length / 4) === 0 || i === days.length - 1)
          .map((x) => <span key={x.label}>{x.short || x.label}</span>)}
      </div>
    </div>
  );
}
