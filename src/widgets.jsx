import { useEffect, useRef, useState } from 'react';

/* Dashboard cursor work and idle morphs, as measured on the original.
   The area chart tooltip snaps to days with a dotted guide and resets
   when the cursor leaves. Two widgets morph on their own on an 8 to 12
   second cycle. Dot hover does nothing, tiles and rows don't lift. */

export function useCycle(ms = 5000) {
  const [on, setOn] = useState(false);
  useEffect(() => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const id = setInterval(() => setOn(v => !v), ms);
    return () => clearInterval(id);
  }, [ms]);
  return on;
}

const curve = (pts, t) => {
  const x = Math.min(0.9999, Math.max(0, t)) * (pts.length - 1);
  const i = Math.floor(x), f = x - i;
  return pts[i] + (pts[Math.min(pts.length - 1, i + 1)] - pts[i]) * ((1 - Math.cos(f * Math.PI)) / 2);
};

export function SnapChart({ days, def = 2, unit = 'clicks', h = 285, colour = '#8B5CF6' }) {
  const [sel, setSel] = useState(def);
  const ref = useRef(null);
  const W = 1060, max = Math.max(...days.map(d => d.v)) * 1.18;
  const pts = days.map(d => 0.94 - (d.v / max) * 0.86);
  const xs = days.map((_, i) => 70 + (i / (days.length - 1)) * (W - 140));
  const dots = [];
  for (let x = 6; x <= W - 6; x += 11) {
    const t = Math.min(1, Math.max(0, (x - 70) / (W - 140)));
    const y = curve(pts, t) * h;
    for (let yy = y + 14; yy < h - 2; yy += 12)
      dots.push(<circle key={`a${x}-${yy}`} cx={x} cy={yy} r="2.2" fill={colour} opacity={Math.max(0.07, 0.4 - (yy - y) / h * 0.5)} />);
    dots.push(<circle key={`l${x}`} cx={x} cy={y} r="3.1" fill={colour} />);
  }
  const move = (e) => {
    const r = ref.current.getBoundingClientRect();
    const x = ((e.clientX - r.left) / r.width) * W;
    let best = 0;
    xs.forEach((v, i) => { if (Math.abs(v - x) < Math.abs(xs[best] - x)) best = i; });
    setSel(best);
  };
  const d = days[sel], y = pts[sel] * h, band = (W - 140) / (days.length - 1);
  return (
    <div className="snap" ref={ref} onMouseMove={move} onMouseLeave={() => setSel(def)}>
      <svg viewBox={`0 0 ${W} ${h}`} className="dotted chart" aria-hidden="true">
        <rect className="snap-band" x={xs[sel] - band / 2} y="0" width={band} height={h} />
        {dots}
        <line className="snap-guide" x1={xs[sel]} y1="6" x2={xs[sel]} y2={h - 4} />
        <circle className="snap-ring" cx={xs[sel]} cy={y} r="8.5" />
        <circle cx={xs[sel]} cy={y} r="3.4" fill={colour} />
      </svg>
      <div className="tooltip snap-tip" style={{ left: `${(xs[sel] / W) * 100}%`, top: Math.max(2, y - 18) }}>
        <small className="mono">{d.label}</small>
        <b className="mono">{d.text || `${d.v.toLocaleString()} ${unit}`}</b>
        {d.note && <span>{d.note}</span>}
      </div>
      <div className="xlabels mono">
        {days.filter((_, i) => i % Math.ceil(days.length / 4) === 0 || i === days.length - 1)
          .map(x => <span key={x.label}>{x.short || x.label}</span>)}
      </div>
    </div>
  );
}

/* Who it reached: a dotted circle that morphs into a map-like blob and
   back, with a tooltip in the blob state. */
export function MorphDots({ tip }) {
  const blob = useCycle(5200);
  const R = 96, step = 11.5, dots = [];
  for (let y = -R; y <= R; y += step) for (let x = -R; x <= R; x += step) {
    const jx = x + ((Math.round(y / step) % 2) ? step / 2 : 0);
    const r = Math.hypot(jx, y);
    if (r > R) continue;
    const frac = (Math.atan2(y, jx) + Math.PI) / (Math.PI * 2);
    const colour = frac < 0.55 ? '#8B5CF6' : frac < 0.84 ? '#B49CF5' : '#D8C9FA';
    /* Blob: stretched sideways, squashed, with a coastline wobble and a
       bulge where the tooltip points. */
    const wob = Math.sin(jx / 26) * 9 + Math.cos(y / 19) * 6;
    const bx = jx * 1.22 + Math.sin(y / 34) * 10;
    const by = y * 0.66 + wob + (jx > 10 && y < 0 ? -12 : 0);
    dots.push(
      <circle key={`${x}-${y}`} className="morph-dot" cx={122 + jx} cy={105 + y}
        r={2.4 + (1 - r / R) * 1.1} fill={colour}
        style={{ transform: blob ? `translate(${bx - jx}px,${by - y}px)` : 'none' }} />);
  }
  return (
    <div className="morph-wrap">
      <svg viewBox="0 0 244 210" className="dot-circle" aria-hidden="true">{dots}</svg>
      <div className={`tooltip morph-tip ${blob ? 'on' : ''}`}><small className="mono">{tip[0]}</small><b className="mono">{tip[1]}</b></div>
    </div>
  );
}

/* Demo requests: a dotted wave that gathers into columns and back. */
export function MorphBars({ values, h = 130, colour = '#8B5CF6' }) {
  const cols = useCycle(4600);
  const W = 1060, max = Math.max(...values);
  const pts = values.map(v => 0.92 - (v / max) * 0.8);
  const per = 26, dots = [];
  values.forEach((v, d) => {
    const cx = 80 + (d / (values.length - 1)) * (W - 160);
    for (let i = 0; i < per; i++) {
      const t = (d + i / per) / (values.length - 1);
      const wx = 80 + Math.min(1, t) * (W - 160) + ((i % 3) - 1) * 3;
      const wy = curve(pts, Math.min(1, t)) * h + Math.floor(i / 9) * 11;
      const col = i % 4, row = Math.floor(i / 4);
      const rows = Math.max(2, Math.round((v / max) * 7));
      const bx = cx + (col - 1.5) * 13;
      const by = h - 8 - (row % rows) * 13 - Math.floor(row / rows) * 4;
      dots.push(
        <circle key={`${d}-${i}`} className="morph-dot" cx={wx} cy={Math.min(h - 4, wy)}
          r="3" fill={colour} opacity={0.45 + (v / max) * 0.55}
          style={{ transform: cols ? `translate(${bx - wx}px,${by - Math.min(h - 4, wy)}px)` : 'none' }} />);
    }
  });
  return <svg viewBox={`0 0 ${W} ${h}`} className="dotted wave" aria-hidden="true">{dots}</svg>;
}
