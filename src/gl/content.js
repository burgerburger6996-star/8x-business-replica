/* Slab faces, drawn on offscreen canvases and uploaded as textures.
   Only the ink lives here: text, icon tiles, the dotted chart and the
   lime pill, on transparency. The glass itself, its tint, bevel and
   highlights all come from the shader, so the face can stay crisp
   while the surface under it bends light.

   Layout follows the DOM slab CSS it replaces (30px padding, a 56px
   icon tile, 25px title, the chart head, foot and stats row), because
   those numbers were already judged against the original. Drawing
   happens at three times design size: the front step slab lands about
   615 CSS pixels wide, so even a retina screen gets more texels than
   it has pixels. */

const SS = 3;
const INK = '#17112B';
const MUTED = '#6B6780';
const SUB = 'rgba(40,30,80,.62)';
const VIOLET = '#8B5CF6';
const DISPLAY = '"Anton","Noto Sans Condensed","Arial Narrow",sans-serif';
const BODY = '"Inter","Noto Sans",system-ui,sans-serif';
const MONO = '"JetBrains Mono","IBM Plex Mono","DejaVu Sans Mono",monospace';

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

/* The icon glyphs, the same 24-unit paths SlabIcon draws as SVG,
   stroked by hand here. */
function glyph(ctx, kind) {
  ctx.lineWidth = 1.9; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  const P = (pts, close) => {
    ctx.beginPath();
    pts.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y));
    if (close) ctx.closePath();
    ctx.stroke();
  };
  if (kind === 'calendar') {
    rr(ctx, 4, 6, 16, 15, 3); ctx.stroke();
    P([[4, 11], [20, 11]]); P([[8.5, 3.5], [8.5, 7]]); P([[15.5, 3.5], [15.5, 7]]);
    P([[8.5, 15.5], [10.9, 17.9], [15.5, 13]]);
  } else if (kind === 'people') {
    ctx.beginPath(); ctx.arc(9, 8.5, 3.6, 0, 7); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(3, 20);
    ctx.bezierCurveTo(3.8, 16.4, 6.2, 14.6, 9, 14.6);
    ctx.bezierCurveTo(11.8, 14.6, 14.2, 16.4, 15, 20); ctx.stroke();
    ctx.beginPath(); ctx.arc(16.4, 8.5, 3.6, -1.15, 1.15); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(18.4, 15);
    ctx.bezierCurveTo(19.9, 15.8, 20.9, 17.4, 21.3, 20); ctx.stroke();
  } else if (kind === 'doc') {
    P([[6, 3], [14.5, 3], [19, 7.5], [19, 21], [6, 21]], true);
    P([[14.5, 3], [14.5, 7.5], [19, 7.5]]);
    P([[9, 12.5], [15.5, 12.5]]); P([[9, 16.5], [15.5, 16.5]]);
  } else if (kind === 'plane') {
    P([[21, 3], [10.2, 13.8]]);
    P([[21, 3], [14.2, 21], [10.3, 13.8], [3, 9.8]], true);
  } else if (kind === 'bars') {
    P([[4, 20], [20, 20]]); P([[7, 20], [7, 14]]); P([[12, 20], [12, 9]]); P([[17, 20], [17, 11]]);
  }
}

function iconTile(ctx, kind, x, y) {
  const s = 56;
  ctx.save();
  ctx.shadowColor = 'rgba(43,32,110,.26)';
  ctx.shadowBlur = 18; ctx.shadowOffsetY = 9;
  if (kind === 'black' || kind === 'x') ctx.fillStyle = '#111';
  else if (kind === 'tick') ctx.fillStyle = '#C8F542';
  else {
    const g = ctx.createLinearGradient(x + 8, y, x + s - 6, y + s);
    if (kind === 'plane') { g.addColorStop(0, '#FFB066'); g.addColorStop(1, '#F5711D'); }
    else { g.addColorStop(0, '#A47BFA'); g.addColorStop(1, '#5B2EE5'); }
    ctx.fillStyle = g;
  }
  rr(ctx, x, y, s, s, 18); ctx.fill();
  ctx.restore();
  /* The inset top highlight the CSS tile had. */
  ctx.save();
  rr(ctx, x, y, s, s, 18); ctx.clip();
  const sheen = ctx.createLinearGradient(0, y, 0, y + 22);
  sheen.addColorStop(0, 'rgba(255,255,255,.55)');
  sheen.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = sheen; ctx.fillRect(x, y, s, 22);
  ctx.restore();

  ctx.save();
  ctx.translate(x + s / 2, y + s / 2);
  if (kind === 'x') {
    ctx.scale(20 / 24, 20 / 24); ctx.translate(-12, -12);
    ctx.fillStyle = '#fff';
    ctx.fill(new Path2D('M17.2 4h2.5l-5.5 6.3L20.7 20h-5l-4-5.2L7.2 20H4.6l5.9-6.8L4 4h5.2l3.6 4.7L17.2 4zm-.9 14.4h1.4L8.4 5.5H6.9l9.4 12.9z'));
  } else if (kind === 'tick') {
    ctx.scale(22 / 24, 22 / 24); ctx.translate(-12, -12);
    ctx.strokeStyle = '#111'; ctx.lineWidth = 3; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    ctx.beginPath(); ctx.moveTo(5, 13); ctx.lineTo(9.5, 17.5); ctx.lineTo(19, 7.5); ctx.stroke();
  } else {
    ctx.scale(23 / 24, 23 / 24); ctx.translate(-12, -12);
    ctx.strokeStyle = '#fff';
    glyph(ctx, kind);
  }
  ctx.restore();
}

function platformChips(ctx, x, y) {
  /* LinkedIn and X marks, only if a config asks for chips. */
  ctx.save(); ctx.translate(x, y);
  ctx.fillStyle = '#0A66C2'; rr(ctx, 0, 0, 18, 18, 3.5); ctx.fill();
  ctx.scale(18 / 24, 18 / 24); ctx.fillStyle = '#fff';
  ctx.fill(new Path2D('M6.9 9.6H4.2V19h2.7V9.6zM5.5 8.2a1.6 1.6 0 1 0 0-3.2 1.6 1.6 0 0 0 0 3.2zM19.8 13.7c0-2.6-1.4-4.3-3.8-4.3-1.4 0-2.2.7-2.7 1.3V9.6H10.6V19h2.7v-5c0-1.2.6-2 1.7-2 1 0 1.6.7 1.6 2v5h2.7l.5-5.3z'));
  ctx.restore();
  ctx.save(); ctx.translate(x + 24, y);
  ctx.fillStyle = '#111'; rr(ctx, 0, 0, 18, 18, 4); ctx.fill();
  ctx.scale(18 / 24, 18 / 24); ctx.fillStyle = '#fff';
  ctx.fill(new Path2D('M17.2 4h2.5l-5.5 6.3L20.7 20h-5l-4-5.2L7.2 20H4.6l5.9-6.8L4 4h5.2l3.6 4.7L17.2 4zm-.9 14.4h1.4L8.4 5.5H6.9l9.4 12.9z'));
  ctx.restore();
}

function textFace(ctx, slab) {
  const pad = 30;
  iconTile(ctx, slab.icon, pad, (slab.h - 56) / 2);
  const x = pad + 56 + 18;
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = INK;
  ctx.font = `600 25px ${BODY}`;
  if ('letterSpacing' in ctx) ctx.letterSpacing = '-0.5px';
  /* Title and sub as one block, centred the way the flex row had them:
     25px at 1.12, a 5px gap, then 15.5px at 1.45. */
  const block = 28 + 5 + 22.5;
  const top = (slab.h - block) / 2;
  ctx.fillText(slab.top, x, top + 22);
  if ('letterSpacing' in ctx) ctx.letterSpacing = '0px';
  ctx.fillStyle = SUB;
  ctx.font = `400 15.5px ${BODY}`;
  ctx.fillText(slab.sub, x, top + 28 + 5 + 17);
  if (slab.chips) platformChips(ctx, slab.w - pad - 42, (slab.h - 18) / 2);
}

function curveAt(pts, t) {
  const x = Math.min(0.9999, Math.max(0, t)) * (pts.length - 1);
  const i = Math.floor(x), f = x - i;
  const s = (1 - Math.cos(f * Math.PI)) / 2;
  return pts[i] + (pts[Math.min(pts.length - 1, i + 1)] - pts[i]) * s;
}

function dottedChart(ctx, x0, y0, w, h, pts) {
  const step = w / Math.round(w / 10);
  for (let x = 4; x <= w - 4; x += step) {
    const y = curveAt(pts, x / w) * h;
    for (let yy = y + 13; yy < h - 2; yy += 12) {
      ctx.globalAlpha = Math.max(0.08, 0.42 - (yy - y) / h * 0.5);
      ctx.fillStyle = VIOLET;
      ctx.beginPath(); ctx.arc(x0 + x, y0 + yy, 2.1, 0, 7); ctx.fill();
    }
    ctx.globalAlpha = 1; ctx.fillStyle = VIOLET;
    ctx.beginPath(); ctx.arc(x0 + x, y0 + y, 3, 0, 7); ctx.fill();
  }
  ctx.globalAlpha = 1;
  const px = x0 + 0.62 * w, py = y0 + curveAt(pts, 0.62) * h;
  ctx.beginPath(); ctx.arc(px, py, 7.5, 0, 7);
  ctx.fillStyle = VIOLET; ctx.fill();
  ctx.lineWidth = 3.5; ctx.strokeStyle = '#fff'; ctx.stroke();
}

function chartFace(ctx, slab, clickPts) {
  const pad = 24;
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = MUTED;
  ctx.font = `400 13.5px ${BODY}`;
  ctx.fillText(slab.label, pad, 18 + 13);
  ctx.fillStyle = INK;
  ctx.font = `400 38px ${DISPLAY}`;
  ctx.fillText(slab.big, pad, 18 + 18 + 34);

  /* Lime delta pill, right aligned with the head. */
  ctx.font = `700 13px ${MONO}`;
  const tw = ctx.measureText(slab.delta).width;
  const pw = tw + 20, px = slab.w - pad - pw;
  ctx.fillStyle = '#C8F542';
  rr(ctx, px, 18, pw, 26, 13); ctx.fill();
  ctx.fillStyle = '#16210A';
  ctx.fillText(slab.delta, px + 10, 18 + 18);

  const chartY = 18 + 56 + 6;
  const chartH = slab.h * 0.27;
  dottedChart(ctx, pad + 2, chartY, slab.w - 52, chartH, slab.pts || clickPts);

  const footY = chartY + chartH + 8 + 11;
  ctx.font = `400 11.5px ${MONO}`;
  ctx.fillStyle = MUTED;
  ctx.textAlign = 'left'; ctx.fillText(slab.foot[0], pad, footY);
  ctx.textAlign = 'right'; ctx.fillText(slab.foot[2], slab.w - pad, footY);
  ctx.font = `700 11.5px ${MONO}`;
  ctx.fillStyle = INK;
  ctx.textAlign = 'center'; ctx.fillText(slab.foot[1], slab.w / 2 + 8, footY);
  ctx.textAlign = 'left';

  const statsY = footY + 11;
  ctx.fillStyle = 'rgba(23,17,43,.12)';
  ctx.fillRect(pad, statsY, slab.w - pad * 2, 1);
  const colW = (slab.w - pad * 2 - 28) / 3;
  slab.stats.forEach(([k, v], i) => {
    const x = pad + i * (colW + 14);
    ctx.fillStyle = MUTED;
    ctx.font = `400 12px ${BODY}`;
    ctx.fillText(k, x, statsY + 10 + 12);
    ctx.fillStyle = INK;
    ctx.font = `400 26px ${DISPLAY}`;
    ctx.fillText(v, x, statsY + 10 + 16 + 26);
  });
}

export function drawSlabFace(canvas, slab, clickPts) {
  canvas.width = Math.round(slab.w * SS);
  canvas.height = Math.round(slab.h * SS);
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.scale(SS, SS);
  if (slab.kind === 'chart') chartFace(ctx, slab, clickPts);
  else textFace(ctx, slab);
  return canvas;
}

/* Anton, Inter and JetBrains Mono come from Google Fonts, so a face
   drawn before they land would bake in a fallback forever. The scene
   draws straight away with whatever is present, since a ring that
   waits on a font is worse than one that sharpens a moment later, then
   redraws every face once the real families are in. With no network
   the promise still settles and the redraw simply produces the same
   local faces the rest of the page is using. */
export function fontsReady() {
  if (!document.fonts?.load) return Promise.resolve(false);
  const want = [
    '400 38px Anton', '600 25px Inter', '400 15.5px Inter',
    '700 13px "JetBrains Mono"', '400 11.5px "JetBrains Mono"',
  ];
  return Promise.race([
    Promise.all(want.map(f => document.fonts.load(f).catch(() => [])))
      .then(loaded => loaded.some(faces => faces.length)),
    new Promise(r => setTimeout(() => r(false), 4000)),
  ]).catch(() => false);
}
