/* Curved glass slab geometry and the small amount of matrix maths the
   scene needs. Pure functions with no WebGL in sight, so the offline
   overlap check can project exactly the vertices the renderer draws.

   A slab is a real solid, not a bent plane with shading on it. The
   front and back faces are grids wrapped around a cylinder (the same
   30 degree bend the DOM slices used, so the top and bottom edges bow
   the same amount), each face rolls off through a bevel near its rim,
   and a side wall joins the two rims. Thickness is 24 design pixels
   with the front face at z=0, which keeps the projected size the
   orbit was verified at and puts the body of the glass behind it,
   where the old slab back sat.

   The bevel lives in the geometry and in the shader. Vertices carry
   the displacement, and the fragment shader rebuilds the surface
   normal analytically from the rounded rectangle's distance field,
   so the rim shades and refracts smoothly instead of faceting along
   grid lines. The constants below are the single source for both. */
import { D2R } from './poses.js';

export const GLASS = {
  bend: 30,        // total bend across the slab, degrees
  corner: 26,      // corner radius, design px
  bevel: 16,       // bevel width, design px (ANIMATION.md: 12 to 18)
  drop: 8.5,       // how far the face falls away through the bevel
  thick: 24,       // total thickness, front face at z=0
};

/* Distance to a rounded rectangle centred on the origin. Negative
   inside, and the gradient points outwards everywhere except the
   medial axis, which the bevel never reaches. */
export function roundedRect(x, y, hw, hh, r) {
  const qx = Math.abs(x) - (hw - r), qy = Math.abs(y) - (hh - r);
  const ax = Math.max(qx, 0), ay = Math.max(qy, 0);
  const outside = Math.hypot(ax, ay);
  const d = outside + Math.min(Math.max(qx, qy), 0) - r;
  let gx, gy;
  if (outside > 0) {
    gx = ax / outside * Math.sign(x || 1);
    gy = ay / outside * Math.sign(y || 1);
  } else if (qx > qy) { gx = Math.sign(x || 1); gy = 0; }
  else { gx = 0; gy = Math.sign(y || 1); }
  return { d, gx, gy };
}

/* Bevel profile. Flat in the middle, falling away with a cosine through
   the last `bevel` pixels so the normal tilts about 40 degrees at the
   rim. That tilt is what makes the edge catch light and pull the
   background sideways. */
export function bevelDrop(inside) {
  const t = Math.min(1, Math.max(0, 1 - inside / GLASS.bevel));
  return GLASS.drop * (1 - Math.cos(t * Math.PI / 2));
}

/* Wrap a flat (x, z) pair around the slab's cylinder. x is arc length
   from the centre and z is height above the front surface's cylinder,
   so thickness stays radial and the back face curves with the front. */
export function bendPoint(x, y, z, w) {
  const R = w / (GLASS.bend * D2R);
  const a = x / R;
  return [(R + z) * Math.sin(a), y, (R + z) * Math.cos(a) - R];
}

function grid(slab, zAt, nx, ny, pad = 0) {
  const pos = [], local = [], norm = [], idx = [];
  const w = slab.w + pad * 2, h = slab.h + pad * 2;
  for (let j = 0; j <= ny; j++) {
    for (let i = 0; i <= nx; i++) {
      const x = -w / 2 + w * i / nx, y = -h / 2 + h * j / ny;
      pos.push(...bendPoint(x, y, zAt(x, y), slab.w));
      local.push(x, y);
      norm.push(0, 0, 1);
    }
  }
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
    const a = j * (nx + 1) + i, b = a + 1, c = a + nx + 1, d = c + 1;
    idx.push(a, c, b, b, c, d);
  }
  return { pos, local, norm, idx };
}

function perimeter(slab, steps = 26) {
  const { w, h } = slab, r = GLASS.corner;
  const hw = w / 2 - r, hh = h / 2 - r, pts = [];
  /* Corners in order, each arc swept so the straights between them
     come free. Extra samples along the long straights keep the side
     wall on the cylinder rather than cutting the chord. */
  const corners = [[hw, -hh, -90], [hw, hh, 0], [-hw, hh, 90], [-hw, -hh, 180]];
  for (let c = 0; c < 4; c++) {
    const [cx, cy, start] = corners[c];
    for (let i = 0; i <= steps; i++) {
      const a = (start + 90 * i / steps) * D2R;
      pts.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]);
    }
    const [nx2, ny2, nstart] = corners[(c + 1) % 4];
    const from = pts[pts.length - 1];
    const to = [nx2 + Math.cos(nstart * D2R) * r, ny2 + Math.sin(nstart * D2R) * r];
    const n = Math.max(2, Math.round(Math.hypot(to[0] - from[0], to[1] - from[1]) / 18));
    for (let i = 1; i < n; i++) pts.push([from[0] + (to[0] - from[0]) * i / n, from[1] + (to[1] - from[1]) * i / n]);
  }
  return pts;
}

function side(slab) {
  const pts = perimeter(slab);
  const pos = [], local = [], norm = [], idx = [];
  pts.forEach(([x, y]) => {
    const { gx, gy } = roundedRect(x, y, slab.w / 2, slab.h / 2, GLASS.corner);
    pos.push(...bendPoint(x, y, -GLASS.drop, slab.w));
    pos.push(...bendPoint(x, y, -GLASS.thick + GLASS.drop, slab.w));
    local.push(x, y, x, y);
    norm.push(gx, gy, 0, gx, gy, 0);
  });
  for (let i = 0; i < pts.length; i++) {
    const a = i * 2, b = ((i + 1) % pts.length) * 2;
    idx.push(a, a + 1, b, b, a + 1, b + 1);
  }
  return { pos, local, norm, idx };
}

/* All four draws for one slab. The shadow is a bent plane well behind
   the back face and dropped a little, shaded from the same distance
   field, so it foreshortens with the slab at the sides of the ring
   instead of staying a screen-aligned blob. */
export function slabGeometry(slab) {
  const inside = (x, y) => -roundedRect(x, y, slab.w / 2, slab.h / 2, GLASS.corner).d;
  const nx = 88, ny = Math.max(20, Math.round(88 * slab.h / slab.w));
  const shadow = grid(slab, () => -GLASS.thick - 30, 28, 12, 120);
  /* Drop the shadow in the slab's own frame while its distance field
     stays centred, the way a shadow falls below the thing casting it. */
  for (let i = 1; i < shadow.pos.length; i += 3) shadow.pos[i] += 26;
  return {
    shadow,
    back: grid(slab, (x, y) => -GLASS.thick + bevelDrop(inside(x, y)), nx, ny),
    side: side(slab),
    front: grid(slab, (x, y) => -bevelDrop(inside(x, y)), nx, ny),
  };
}

/* ---------- matrices, column major, CSS conventions ---------- */
export const identity = () => [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
export function multiply(a, b) {
  const o = new Array(16);
  for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) {
    o[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1]
      + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3];
  }
  return o;
}
const rotX = (a) => { const c = Math.cos(a), s = Math.sin(a); return [1, 0, 0, 0, 0, c, s, 0, 0, -s, c, 0, 0, 0, 0, 1]; };
const rotY = (a) => { const c = Math.cos(a), s = Math.sin(a); return [c, 0, -s, 0, 0, 1, 0, 0, s, 0, c, 0, 0, 0, 0, 1]; };
const rotZ = (a) => { const c = Math.cos(a), s = Math.sin(a); return [c, s, 0, 0, -s, c, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]; };

/* translate(x, y) translateZ(z) rotateX rotateY rotateZ scale, the
   transform list the DOM scene wrote, in the same order. */
export function modelMatrix(pl) {
  let m = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, pl.x, pl.y, pl.z, 1];
  m = multiply(m, rotX(pl.rx * D2R));
  m = multiply(m, rotY(pl.ry * D2R));
  m = multiply(m, rotZ(pl.rz * D2R));
  return multiply(m, [pl.sc, 0, 0, 0, 0, pl.sc, 0, 0, 0, 0, pl.sc, 0, 0, 0, 0, 1]);
}
/* Rotation alone, for normals. The scale is uniform, so it drops out. */
export function normalMatrix(pl) {
  const m = multiply(multiply(rotX(pl.rx * D2R), rotY(pl.ry * D2R)), rotZ(pl.rz * D2R));
  return [m[0], m[1], m[2], m[4], m[5], m[6], m[8], m[9], m[10]];
}

/* CSS perspective as a projection matrix: the eye sits p pixels in
   front of the z=0 plane over (ox, oy), x runs right and y runs down.
   Nothing in the scene gets near the eye, so depth is flat and the
   renderer sorts by hand, which translucent glass wants anyway. */
export function projectionMatrix(cam) {
  const { p, ox, oy, vw, vh } = cam;
  return [
    2 / vw, 0, 0, 0,
    0, -2 / vh, 0, 0,
    (1 - 2 * ox / vw) / p, (-1 + 2 * oy / vh) / p, 0, -1 / p,
    -1, 1, 0, 1,
  ];
}

/* Project a model-space point to viewport pixels, for the overlap
   check. Same maths the vertex shader runs, without the clip space
   round trip. */
export function project(pl, cam, [x, y, z]) {
  const m = modelMatrix(pl);
  const X = m[0] * x + m[4] * y + m[8] * z + m[12];
  const Y = m[1] * x + m[5] * y + m[9] * z + m[13];
  const Z = m[2] * x + m[6] * y + m[10] * z + m[14];
  const f = cam.p / (cam.p - Z);
  return [cam.ox + (X - cam.ox) * f, cam.oy + (Y - cam.oy) * f];
}
