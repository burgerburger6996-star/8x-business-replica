/* The verified staging of the ring, shared by the WebGL renderer, the
   DOM fallback and the offline overlap check. This is the geometry the
   orbit rounds settled on, moved out of scene.jsx unchanged so a node
   script can project the same poses the browser draws.

   The orbit is centred on the face, not on the page. An earlier round
   widened the ring to rx 640 and added a spread curve that pushed
   centres away from the sides, which cleared the gaps but left the
   cards scattered: side cards stacked near the page edges, the top of
   the ring behind the headline, the front card at her chest. The
   ellipse came back in around her head and shoulders and the spread
   curve went entirely, so the centres trace one true ellipse again.
   Back cards pass behind her hair, side cards sit at cheek height and
   curve around her, the front card crosses below her chin.

   Two things make a tight orbit and clear gaps compatible. The ring
   carries eight slabs at 45 degrees instead of ten at 36, since the
   tall photo tiles left and one text tag took their place, and card
   size rather than ring radius absorbs what spacing is left. Each page
   passes its own centre and radii in cfg.orbit, because Karan's
   cut-out sits larger and lower than Riya's. Depth stays shallow (rz
   110) so perspective doesn't inflate the front, and the slabs turn a
   little further at the sides (56 degrees) so they read as tangent to
   the orbit. Hero-only scales by kind still apply, and the dolly
   restores full size for the steps. */

export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const ease = (t) => { t = clamp(t); return t * t * (3 - 2 * t); };
export const seg = (s, a, b) => clamp((s - a) / (b - a));
export const D2R = Math.PI / 180;

export const HERO = { cx: 1000, cy: 552, rx: 470, ry: 225, rz: 110 };
export const heroScale = (slab) => slab.kind === 'chart' ? 0.50 : 0.78;
/* Steps: the camera sits inside the ring looking at the left half. The
   front slab is large and flat at centre-left, the next one curved and
   cut by the bottom of the viewport, the previous small and blurred at
   the top. */
export const STEP = { cx: 500, cy: 522 };

/* Phone layout (<=820px wide). The desktop design frame scaled to a
   390px phone leaves 20px headlines and 12px buttons, so on phones the
   scene is laid out in real viewport pixels instead: copy and CTAs at
   full size from the mobile CSS block, the portrait sized to the frame,
   and the ring re-centred on it. The steps stack rail, front slab, then
   copy underneath, so all three fit one phone screen. Poses carry a
   scale (sc) so slabs can grow as the camera dollies in. Desktop poses
   set sc to the design scale and map exactly as before. */
/* 0.36: eight slabs at 45 degrees give the phone ring room the old
   ten never had, so the cards can come back up a little while the
   orbit tightens around her face. */
export const heroSc = (vw) => clamp(vw / 390 * 0.36, 0.28, 0.50);
export const stepSc = (vw) => clamp(vw / 390 * 0.54, 0.44, 0.70);

export function heroPoseMobile(theta, vw, vh, orbit) {
  const s = Math.sin(theta), c = Math.cos(theta);
  /* Same rule as desktop: one true ellipse centred on the face. The
     phone portrait is much larger in frame, so the orbit hugs her
     cheeks with the front card below her chin and the back cards
     behind her hair. cy and the radii scale with the frame, with the
     per-page nudge from cfg.orbit.mobileCy. */
  return {
    x: vw / 2 + s * Math.min(vw * 0.45, 195),
    y: vh * (orbit.mobileCy ?? 0.605) + c * Math.min(vh * 0.172, 160) + s * 5,
    z: c * 60,
    ry: s * 56, rx: c * 15 - 4, rz: s * -3,
    o: 0.78 + (c + 1) / 2 * 0.22,
    b: Math.max(0, 0.1 - c) * 2.6,
    sc: heroSc(vw),
  };
}
export function stepPoseMobile(d, vw, vh) {
  const s = Math.sin(d), c = Math.cos(d);
  const behind = d < 0;
  const cy = clamp(vh * 0.282, 180, 252);
  const spacing = clamp(vh * 0.258, 170, 229); /* 45 degree steps: sin36/sin45 of the old spacing */
  /* Non-front slabs fade harder than on desktop: the next slab sits
     behind the step copy on a phone, and at desktop opacity it fights
     the headline. The front slab is untouched. */
  const fade = 1 - 0.45 * Math.min(1, Math.abs(s) / 0.707);
  return {
    x: vw / 2 + s * 24 - (1 - c) * 18,
    y: cy + s * spacing,
    z: 260 * c - (behind ? 170 * Math.abs(s) : 30 * Math.abs(s)) - (1 - c) * 70,
    ry: s * -13,
    rx: s * (behind ? 62 : 48),
    rz: s * -6,
    o: (behind
      ? clamp(1.12 - Math.abs(d) / (65 * D2R) * 1.08)
      : clamp(1.25 - Math.abs(d) / (65 * D2R) * 0.85)) * fade,
    b: behind ? Math.abs(s) * 6 : Math.abs(s) * 1.6,
    /* Shorter phones get a smaller slab so rail, slab and copy stack
       still fits one screen. */
    sc: stepSc(vw) * clamp(vh / 844, 0.72, 1),
  };
}

export function heroPose(theta, orbit) {
  const s = Math.sin(theta), c = Math.cos(theta);
  return {
    x: orbit.cx + s * orbit.rx,
    y: orbit.cy + c * orbit.ry + s * 6,
    z: c * orbit.rz,
    ry: s * 56,
    rx: c * 15 - 4,
    rz: s * -3,
    o: 0.78 + (c + 1) / 2 * 0.22,
    b: Math.max(0, 0.1 - c) * 2.6,
  };
}
export function stepPose(d) {
  /* d is the angle from the front slab, 45 degrees per step now that
     the ring carries eight slabs. The spacing constants are rescaled
     by sin36/sin45 from the ten-slab version, so the next and previous
     slabs land where ANIMATION.md measured them rather than flying
     further out just because the angle grew. The camera sits a little
     further back than the first pass did, so the front slab lands
     about 600 wide centred on x500 (measured 535-680) instead of
     swelling towards the left edge, and the taller spacing puts the
     next slab's lower edge past the bottom of the viewport. The
     previous slab drops back, turns edge-on and fades faster as it
     exits at the top. */
  const s = Math.sin(d), c = Math.cos(d);
  const behind = d < 0;
  return {
    x: STEP.cx + s * 52 - (1 - c) * 24,
    y: STEP.cy + s * 539,
    z: 500 * c - (behind ? 400 * Math.abs(s) : 55 * Math.abs(s)) - (1 - c) * 110,
    ry: s * -13,
    rx: s * (behind ? 62 : 48),
    rz: s * -6,
    o: behind
      ? clamp(1.12 - Math.abs(d) / (65 * D2R) * 1.08)
      : clamp(1.25 - Math.abs(d) / (65 * D2R) * 0.85),
    b: behind ? Math.abs(s) * 6 : Math.abs(s) * 1.6,
  };
}

/* One slab's pose for a given scroll progress, exactly as the DOM scene
   computed it inline. `frame` carries the viewport and the progress
   terms the caller already derived, so the blend, the distant-slab
   staging and the ring fade-in can't drift between renderers. */
export function slabPose(cfg, slab, i, frame) {
  const { vw, vh, mobile, k, idle, dolly, stepPos, ringIn } = frame;
  const orbit = cfg.orbit || HERO;
  const theta = cfg.offset + idle + i * (360 / cfg.slabs.length) * D2R;
  const A = mobile
    ? { ...heroPoseMobile(theta, vw, vh, orbit), sc: heroSc(vw) * heroScale(slab) }
    : { ...heroPose(theta, orbit), sc: k * heroScale(slab) };
  let B;
  if (slab.step === undefined) {
    /* Slabs that don't carry a step sweep past the camera. */
    B = mobile
      ? { ...A, x: vw / 2 + (A.x - vw / 2) * 1.6, y: A.y + (A.y - vh * (orbit.mobileCy ?? 0.605)) * 1.4,
          z: A.z + 120, o: 0, b: 6, sc: stepSc(vw) }
      : { ...A, x: A.x + (A.x - orbit.cx) * 1.5, y: A.y + (A.y - orbit.cy) * 1.3, z: A.z + 250, o: 0, b: 6 };
  } else {
    B = mobile
      ? stepPoseMobile((slab.step - stepPos) * 45 * D2R, vw, vh)
      : { ...stepPose((slab.step - stepPos) * 45 * D2R), sc: k };
    if (slab.kind === 'chart') B = { ...B, y: B.y + (mobile ? (vh < 720 ? -16 : 0) : 24) };
  }
  /* The ring holds its hero shape while the copy fades and the portrait
     sinks, then the camera moves. Blending poses from the first pixel
     of scroll made slabs cross each other mid-transition even though
     neither end pose overlaps. */
  const move = ease(seg(dolly, 0.22, 1));
  const pose = {};
  for (const key of ['x', 'y', 'z', 'rx', 'ry', 'rz', 'sc', 'b']) pose[key] = lerp(A[key], B[key], move);
  /* Distant step slabs leave during the dolly and come back as their
     step approaches. Interpolating all five to their step poses at
     once made Approved, Live and the chart pile into each other
     mid-transition, where the original has Brief alone in frame by
     about 0.7vh. */
  const distant = slab.step === undefined ? 1
    : 1 - seg(dolly, 0.03, 0.30) * seg(Math.abs(slab.step - stepPos), 1.12, 1.65);
  /* Step poses don't depend on the idle angle at all, so the steps
     always start on the first card wherever the orbit had got to. The
     transition is the part that needed care once the orbit got faster
     and stopped unwinding: from an arbitrary angle, the second step
     card travels straight through the first on its way in. So while
     the camera is moving, only the front step card stays visible,
     which is what the original shows anyway, and its neighbours fade
     back in as the dolly lands and they're already near their final
     poses. Non-step slabs also leave a little earlier, since one of
     them could otherwise sweep across the front card at some angles. */
  const transit = slab.step === undefined ? 1
    : 1 - seg(dolly, 0.03, 0.30) * (1 - seg(dolly, 0.82, 1))
      * seg(Math.abs(slab.step - stepPos), 0.55, 0.95);
  pose.o = lerp(A.o, B.o, move) * ringIn * distant * transit
    * (slab.step === undefined ? 1 - seg(dolly, 0.08, 0.42) : 1);
  pose.theta = theta;
  return pose;
}

/* The camera both renderers share. It is the CSS perspective the DOM
   scene used, restated plainly: an eye `p` pixels in front of the
   z=0 plane, looking at (ox, oy), with x right, y down and z towards
   the viewer. Slab centres are pre-compensated for the perspective
   divide so each one lands where its pose says, which is what keeps
   the WebGL ring on the measured ellipse instead of near it. */
export function cameraFor(frame) {
  const { vw, vh, mobile, k, ox, oy } = frame;
  return mobile
    ? { p: 1000, ox: vw / 2, oy: vh / 2, vw, vh }
    : { p: 1500 * k, ox: ox + 998 * k, oy: oy + 499 * k, vw, vh };
}

/* A pose in design pixels (desktop) or viewport pixels (phone) becomes
   a placement in viewport pixels: the world centre after the
   perspective compensation, the depth, the CSS rotation in degrees
   and the uniform scale. The DOM fallback writes this straight into a
   transform and the renderer builds a matrix from it. */
export function placement(pose, frame, cam) {
  const { mobile, k, ox, oy } = frame;
  if (mobile) {
    const f = cam.p / (cam.p - pose.z);
    return {
      x: cam.ox + (pose.x - cam.ox) / f,
      y: cam.oy + (pose.y - cam.oy) / f,
      z: pose.z, rx: pose.rx, ry: pose.ry, rz: pose.rz,
      sc: pose.sc, blur: pose.b, o: pose.o,
    };
  }
  const f = 1500 / (1500 - pose.z);
  const px = 998 + (pose.x - 998) / f, py = 499 + (pose.y - 499) / f;
  return {
    x: ox + px * k, y: oy + py * k, z: pose.z * k,
    rx: pose.rx, ry: pose.ry, rz: pose.rz,
    sc: pose.sc, blur: pose.b * k, o: pose.o,
  };
}
