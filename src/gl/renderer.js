/* The glass ring as a real WebGL scene, written from what the original
   visibly does and from ANIMATION.md. No library: the scene is one
   portrait, eight slabs and a background, and raw WebGL lets the
   projection be the exact CSS perspective the DOM version was verified
   under, which matters more here than a scene graph would.

   How the refraction works. Each frame renders the page gradient and
   glow into one offscreen target, then copies that into a second target
   and draws the portrait into it. A slab's fragment shader rebuilds
   its true surface normal, curve and bevel included, refracts the view
   ray through it, and samples whichever target belongs behind that
   slab at the displaced screen position. Front slabs sample the target
   with the portrait in it, so her face genuinely bends through the
   glass and compresses into the bevel, because the pixels really do
   come from somewhere else. Back slabs sample the gradient alone and
   draw before the portrait, which is what keeps them behind her hair.

   The canvas itself stays transparent where nothing is drawn. The
   body's own CSS gradient shows through, so the scene can't leave a
   seam when it unpins into the next section, and the offscreen
   gradient only has to be right inside the glass. */
import { GLASS, slabGeometry, modelMatrix, normalMatrix, projectionMatrix } from './geometry.js';
import { drawSlabFace, fontsReady } from './content.js';
import { clamp } from './poses.js';

const VERT_QUAD = `
attribute vec2 aClip;
uniform vec2 uView;
varying vec2 vCss;
void main(){
  vCss = vec2((aClip.x*.5+.5)*uView.x, (1.-(aClip.y*.5+.5))*uView.y);
  gl_Position = vec4(aClip, 0., 1.);
}`;

/* The body gradient from styles.css, restated for the refraction
   targets: the 172 degree linear run down the whole document, the two
   radial washes over it, and the hero glow the DOM keeps behind the
   ring. Document coordinates come in as uniforms, so the colour inside
   a slab deepens through the steps exactly as the page behind it does. */
const FRAG_BG = `
precision highp float;
varying vec2 vCss;
uniform vec2 uDocOrigin;  /* document position of the canvas corner */
uniform vec2 uDocSize;
uniform vec4 uGlow;       /* centre and radii, canvas pixels */

vec3 stop(float i){
  if(i<.5) return vec3(.498,.514,.910);        /* #7F83E8 */
  if(i<1.5) return vec3(.525,.467,.914);        /* #8677E9 */
  if(i<2.5) return vec3(.541,.435,.910);        /* #8A6FE8 */
  if(i<3.5) return vec3(.494,.384,.871);        /* #7E62DE */
  if(i<4.5) return vec3(.361,.251,.737);        /* #5C40BC */
  if(i<5.5) return vec3(.165,.102,.431);        /* #2A1A6E */
  return vec3(.114,.071,.314);                  /* #1D1250 */
}
vec3 linearRun(vec2 p){
  vec2 d = vec2(.1392,.9903);                   /* 172deg, y down */
  float len = abs(uDocSize.x*d.x) + abs(uDocSize.y*d.y);
  float t = dot(p - (uDocSize*.5 - d*len*.5), d);
  float s[7];
  s[0]=0.; s[1]=900.; s[2]=.26*len; s[3]=.58*len; s[4]=.82*len; s[5]=.94*len; s[6]=len;
  vec3 c = stop(6.);
  for(int i=0;i<6;i++){
    if(t < s[i+1] || i==5){
      float f = clamp((t-s[i])/max(s[i+1]-s[i],1.),0.,1.);
      c = mix(stop(float(i)), stop(float(i+1)), f);
      break;
    }
  }
  return c;
}
vec3 wash(vec3 base, vec2 p, vec2 centre, vec2 radii, vec3 colour, float alpha, float edge){
  float t = length((p-centre)/radii);
  return mix(base, colour, alpha*clamp(1.-t/edge,0.,1.));
}
void main(){
  vec2 doc = uDocOrigin + vCss;
  vec3 c = linearRun(doc);
  c = wash(c, doc, vec2(uDocSize.x*.5, uDocSize.y*.46), vec2(1500.,950.), vec3(.953,.776,.890), .16, .65);
  c = wash(c, doc, vec2(uDocSize.x*.5, 260.), vec2(1100.,720.), vec3(1.), .34, .62);
  /* Hero glow: white centre, pink shoulder, gone by three quarters. */
  float t = length((vCss-uGlow.xy)/uGlow.zw);
  vec3 glowColour = mix(vec3(1.), vec3(.953,.776,.890), clamp(t/.55,0.,1.));
  float a = t < .55 ? mix(.44,.18,t/.55) : .18*clamp(1.-(t-.55)/.20,0.,1.);
  c = mix(c, glowColour, a);
  gl_FragColor = vec4(c, 1.);
}`;

const VERT_PLANE = `
attribute vec2 aUnit;      /* 0,0 top left to 1,1 bottom right */
uniform vec2 uView;
uniform vec4 uRect;        /* x, y, w, h in canvas pixels */
varying vec2 vUnit;
void main(){
  vUnit = aUnit;
  vec2 css = uRect.xy + aUnit*uRect.zw;
  gl_Position = vec4(css.x/uView.x*2.-1., 1.-css.y/uView.y*2., 0., 1.);
}`;

const FRAG_PLANE = `
precision highp float;
varying vec2 vUnit;
uniform sampler2D uTex;
uniform float uOpacity;
uniform float uShadow;     /* 1 draws the blurred alpha as shade */
void main(){
  vec4 t = texture2D(uTex, vec2(vUnit.x, 1.-vUnit.y));
  if(uShadow > .5){
    float a = t.a * .21 * uOpacity;
    gl_FragColor = vec4(vec3(.169,.125,.431)*a, a);
    return;
  }
  /* The bottom few percent feather out, as the DOM mask did, so the
     cut-out's straight edge never shows on the creators page. */
  float feather = 1. - smoothstep(.93, 1., vUnit.y);
  gl_FragColor = t * (uOpacity * feather);   /* texture is premultiplied */
}`;

const VERT_SLAB = `
attribute vec3 aPos;
attribute vec2 aLocal;
attribute vec3 aNorm;
uniform mat4 uProj;
uniform mat4 uModel;
varying vec2 vLocal;
varying vec3 vWorld;
varying vec3 vNorm;
void main(){
  vLocal = aLocal;
  vNorm = aNorm;
  vec4 world = uModel * vec4(aPos, 1.);
  vWorld = world.xyz;
  gl_Position = uProj * world;
}`;

const fragSlab = (cheap) => `
precision highp float;
varying vec2 vLocal;
varying vec3 vWorld;
varying vec3 vNorm;
uniform sampler2D uBehind;
uniform sampler2D uFace;
uniform vec2 uView;        /* canvas size, css pixels */
uniform vec2 uDevice;      /* canvas size, device pixels */
uniform vec2 uSize;        /* slab w, h in design pixels */
uniform vec3 uEye;
uniform mat3 uNormalMat;
uniform vec3 uViewLocal;   /* towards the eye, slab frame */
uniform float uPart;       /* 0 front, 1 back, 2 side, 3 shadow */
uniform float uOpacity;
uniform float uBlur;       /* depth blur, css pixels */
uniform float uBlurDesign;
uniform float uFaceBias;
uniform float uScale;
uniform float uHaze;
uniform vec2 uMask;        /* fade in between these canvas y values */

const float CORNER = ${GLASS.corner}.0;
const float BEVEL = ${GLASS.bevel}.0;
const float DROP = ${GLASS.drop};
const float THICK = ${GLASS.thick}.0;
const float PI = 3.14159265;

float sdf(vec2 p, out vec2 grad){
  vec2 q = abs(p) - (uSize*.5 - CORNER);
  vec2 a = max(q, 0.);
  float outside = length(a);
  if(outside > 0.) grad = (a/outside) * sign(p + vec2(.0001));
  else grad = q.x > q.y ? vec2(sign(p.x+.0001),0.) : vec2(0.,sign(p.y+.0001));
  return outside + min(max(q.x,q.y),0.) - CORNER;
}
vec3 behindAt(vec2 uv, vec2 offsetCss){
  return texture2D(uBehind, uv + vec2(offsetCss.x/uView.x, -offsetCss.y/uView.y)).rgb;
}
void main(){
  vec2 grad;
  float d = sdf(vLocal, grad);
  float yCss = (1. - gl_FragCoord.y/uDevice.y) * uView.y;
  float mask = smoothstep(uMask.x, uMask.y, yCss);

  if(uPart > 2.5){
    /* Soft violet shade, never a hard shadow. The falloff runs from
       the slab's own outline, so it hugs the curve. */
    float a = .16 * uOpacity * mask * pow(clamp(1. - max(d,0.)/86., 0., 1.), 1.7);
    a *= clamp(1. - uBlur*.10, .45, 1.);
    gl_FragColor = vec4(vec3(.169,.125,.431)*a, a);
    return;
  }

  /* Coverage from the distance field. Depth blur widens the edge the
     way a filter would, instead of leaving a crisp rim on a slab that
     is supposed to sit at the back of the ring. */
  float aa = 1.4/max(uScale,.2) + uBlurDesign*1.15;
  float coverage = uPart > 1.5 ? 1. : clamp(.5 - d/aa, 0., 1.);
  if(coverage <= .002) discard;

  float inside = -d;
  float bevelT = clamp(1. - inside/BEVEL, 0., 1.);
  vec3 nFlat;
  if(uPart > 1.5) nFlat = vNorm;
  else {
    float slope = DROP*PI/(2.*BEVEL) * sin(bevelT*PI/2.) * step(0., BEVEL-inside);
    float s = uPart < .5 ? slope : -slope;
    nFlat = normalize(vec3(s*grad.x, s*grad.y, 1.));
  }
  /* Round the cylinder, then into the world. */
  float R = uSize.x / ${(GLASS.bend * Math.PI / 180).toFixed(6)};
  float ang = vLocal.x / R;
  float ca = cos(ang), sa = sin(ang);
  vec3 nLocal = vec3(nFlat.x*ca + nFlat.z*sa, nFlat.y, -nFlat.x*sa + nFlat.z*ca);
  vec3 N = normalize(uNormalMat * nLocal);
  vec3 V = normalize(uEye - vWorld);
  if(dot(N,V) < 0. && uPart > 1.5) N = -N;
  float ndv = clamp(dot(N,V), 0., 1.);
  float fresnel = pow(1. - ndv, 3.);

  /* Refraction. The view ray bends at the front surface by Snell's
     law, travels an optical thickness through the slab, and the
     background is read where it comes out. A flat face seen head on
     displaces nothing, the curve displaces a few pixels towards its
     edges, and the bevel, where the normal has tilted forty degrees,
     pulls a wide strip of the surroundings into a narrow rim. The
     thickness is larger than the solid's 24 pixels because a real
     slab this thin would barely register at these sizes, and the
     original plainly does. */
  vec3 I = -V;
  vec3 ray = refract(I, N, .67);
  if(length(ray) < .001) ray = I;
  vec2 travel = ray.xy/max(.16,-ray.z) - I.xy/max(.16,-I.z);
  vec2 offset = travel * 122. * uScale;
  float olen = length(offset);
  offset *= (84.*uScale) / max(olen, 84.*uScale);   /* soft ceiling */
  if(uPart > .5) offset *= uPart > 1.5 ? .8 : 1.25;

  vec2 uv = gl_FragCoord.xy / uDevice;
  /* Frosted, not clear: a small scatter of taps around the refracted
     point, wider for slabs at the back of the ring. */
  float radius = (2.6 + uBlur*2.4) * (uPart > .5 ? 1.5 : 1.);
  vec3 seen = behindAt(uv, offset) * .28;
  ${cheap ? `
  seen += behindAt(uv, offset + vec2( radius,  radius*.4)) * .18;
  seen += behindAt(uv, offset + vec2(-radius,  radius*.4)) * .18;
  seen += behindAt(uv, offset + vec2( radius*.4,-radius)) * .18;
  seen += behindAt(uv, offset + vec2(-radius*.4, radius)) * .18;` : `
  seen += behindAt(uv, offset + vec2( radius, 0.)) * .12;
  seen += behindAt(uv, offset + vec2(-radius, 0.)) * .12;
  seen += behindAt(uv, offset + vec2(0.,  radius)) * .12;
  seen += behindAt(uv, offset + vec2(0., -radius)) * .12;
  seen += behindAt(uv, offset + vec2( radius*.7,  radius*.7)) * .06;
  seen += behindAt(uv, offset + vec2(-radius*.7,  radius*.7)) * .06;
  seen += behindAt(uv, offset + vec2( radius*.7, -radius*.7)) * .06;
  seen += behindAt(uv, offset + vec2(-radius*.7, -radius*.7)) * .06;`}
  /* Dispersion at the rim only, where the bend is strong enough to
     split. Kept small: a lavender fringe, not a prism toy. */
  if(uPart < .5){
    float split = bevelT*bevelT * .55;
    seen.r = mix(seen.r, behindAt(uv, offset*1.22).r, split);
    seen.b = mix(seen.b, behindAt(uv, offset*.78).b, split);
  }

  /* Pale lavender body. Brighter along the top where the light is,
     thinnest through the middle so the face shows, and milky at
     glancing angles the way frosted glass goes. */
  float ty = clamp(vLocal.y/uSize.y + .5, 0., 1.);
  vec3 tint = mix(vec3(.906,.875,1.), vec3(.757,.706,.965), pow(ty,1.3));
  float frost = .28 + .09*(1.-smoothstep(0.,.38,ty)) + .07*smoothstep(.68,1.,ty);
  frost += fresnel*.36 + bevelT*.06;
  if(uPart > .5 && uPart < 1.5){ tint = vec3(.710,.659,.937); frost += .18; }
  if(uPart > 1.5){ tint = vec3(.812,.769,.973); frost = .48 + fresnel*.22; }
  vec3 colour = mix(seen, tint, clamp(frost,0.,.93));

  /* One light, up and to the left. The tight specular is the
     highlight that rolls across the curve as a slab turns, since the
     normal sweeps thirty degrees from edge to edge even when the slab
     itself is still. */
  vec3 L = normalize(vec3(-.42,-.60,.68));
  vec3 H = normalize(L + V);
  float spec = pow(max(dot(N,H),0.), 240.) * .34
             + pow(max(dot(N,H),0.), 14.) * .045;
  colour += (dot(N,L)*.5 + .5 - .66) * .09;

  if(uPart < .5){
    /* The back rim, seen through the body. Its outline sits where
       parallax puts a surface THICK pixels behind this one, so the
       ghost line slides as the slab turns and the glass reads as a
       solid rather than a printed card. */
    vec2 shift = THICK * uViewLocal.xy / max(uViewLocal.z, .22);
    float sl = length(shift);
    shift *= 36. / max(sl, 36.);
    vec2 g2;
    float d2 = sdf(vLocal - shift, g2);
    float ghost = (1. - smoothstep(.6, 2.6, abs(d2))) * smoothstep(1., 5., inside);
    colour = mix(colour, vec3(.72,.66,.97), ghost*.11);
    colour += ghost * .05;

    vec4 face = texture2D(uFace, vec2(vLocal.x/uSize.x+.5, .5-vLocal.y/uSize.y), uFaceBias);
    /* Print fades a little at glancing angles, under the milkiness. */
    colour = mix(colour, face.rgb, face.a * (1. - fresnel*.30));
  }

  /* Rim light. The bevel catches the light on the side facing it and
     reflects the violet page on the side facing down, which is most
     of why the original's edges look thick and bright. */
  float rim = pow(bevelT, 3.0);
  colour += vec3(1.,.99,1.) * rim * (.06 + .26*max(dot(N,L),0.));
  /* A crisp bright line right on the rim, and a fainter one where the
     bevel meets the face. The original's slabs read as machined edges,
     not pillows, and these two lines are most of that reading. */
  if(uPart < 1.5){
    float edgeLine = smoothstep(2.6, .7, inside);
    float shoulder = exp(-pow((inside-BEVEL)/2.2, 2.));
    colour += vec3(1.) * edgeLine * (.16 + .30*max(dot(N,L),0.));
    colour += vec3(.95,.93,1.) * shoulder * .04;
  }
  colour += vec3(.45,.36,.85) * rim * max(N.y,0.) * .16;
  colour += vec3(1.) * spec * (uPart > .5 ? .45 : 1.);
  colour += vec3(.93,.90,1.) * fresnel * .08;
  colour = mix(colour, vec3(.545,.486,.886), uHaze*.12);

  float a = uOpacity * coverage * mask;
  gl_FragColor = vec4(clamp(colour,0.,1.)*a, a);
}`;

function program(gl, vert, frag) {
  const compile = (type, src) => {
    const sh = gl.createShader(type);
    gl.shaderSource(sh, src); gl.compileShader(sh);
    if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS))
      throw new Error(gl.getShaderInfoLog(sh));
    return sh;
  };
  const p = gl.createProgram();
  gl.attachShader(p, compile(gl.VERTEX_SHADER, vert));
  gl.attachShader(p, compile(gl.FRAGMENT_SHADER, frag));
  gl.linkProgram(p);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
  const uniforms = {};
  for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) {
    const { name } = gl.getActiveUniform(p, i);
    uniforms[name] = gl.getUniformLocation(p, name);
  }
  return { p, u: uniforms };
}

let canMip = false;
function texture(gl, { mips = false, premultiply = false } = {}) {
  mips = mips && canMip;
  const t = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, t);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, mips ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR);
  if (mips) {
    /* Side slabs compress their text three to one sideways. Without
       anisotropic filtering the mip chain answers that by blurring
       vertically as well, and the print turns to mush. */
    const ext = gl.getExtension('EXT_texture_filter_anisotropic');
    if (ext) gl.texParameterf(gl.TEXTURE_2D, ext.TEXTURE_MAX_ANISOTROPY_EXT,
      Math.min(8, gl.getParameter(ext.MAX_TEXTURE_MAX_ANISOTROPY_EXT)));
  }
  t.mips = mips; t.premultiply = premultiply;
  return t;
}
function upload(gl, t, source) {
  gl.bindTexture(gl.TEXTURE_2D, t);
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, !!t.premultiply);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source);
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
  if (t.mips) gl.generateMipmap(gl.TEXTURE_2D);
}

export function createRenderer(canvas, cfg, { clickPts, onLost } = {}) {
  let gl;
  try {
    /* WebGL2 first, because the content and portrait textures aren't
       powers of two and WebGL1 won't mipmap those, which the depth
       blur leans on. The shaders are plain GLSL ES 1.0 either way,
       and the WebGL1 path simply goes without mips. */
    const opts = {
      alpha: true, premultipliedAlpha: true, antialias: true,
      depth: false, stencil: false, powerPreference: 'high-performance',
    };
    gl = canvas.getContext('webgl2', opts) || canvas.getContext('webgl', opts);
  } catch { gl = null; }
  if (!gl) return null;
  canMip = typeof WebGL2RenderingContext !== 'undefined' && gl instanceof WebGL2RenderingContext;
  canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); onLost?.(); });

  /* Phones get five frost taps instead of nine and a smaller
     refraction target. The look barely moves, because the target is
     already soft, and the fill rate is what a phone runs out of. */
  const cheap = Math.min(innerWidth, innerHeight) <= 820 || matchMedia('(pointer: coarse)').matches;
  let bg, plane, slabP;
  try {
    bg = program(gl, VERT_QUAD, FRAG_BG);
    plane = program(gl, VERT_PLANE, FRAG_PLANE);
    slabP = program(gl, VERT_SLAB, fragSlab(cheap));
  } catch (err) { console.warn('glass scene fell back to DOM:', err.message); return null; }

  const buffer = (data, index) => {
    const b = gl.createBuffer();
    gl.bindBuffer(index ? gl.ELEMENT_ARRAY_BUFFER : gl.ARRAY_BUFFER, b);
    gl.bufferData(index ? gl.ELEMENT_ARRAY_BUFFER : gl.ARRAY_BUFFER,
      index ? new Uint16Array(data) : new Float32Array(data), gl.STATIC_DRAW);
    return b;
  };
  const quad = buffer([-1, -1, 1, -1, -1, 1, 1, 1]);
  const unit = buffer([0, 1, 1, 1, 0, 0, 1, 0]);

  const slabs = cfg.slabs.map(slab => {
    const geo = slabGeometry(slab);
    const parts = {};
    for (const [name, g] of Object.entries(geo)) {
      parts[name] = {
        pos: buffer(g.pos), local: buffer(g.local), norm: buffer(g.norm),
        idx: buffer(g.idx, true), count: g.idx.length,
      };
    }
    const face = document.createElement('canvas');
    const tex = texture(gl, { mips: true });
    upload(gl, tex, drawSlabFace(face, slab, clickPts));
    return { slab, parts, face, tex };
  });
  fontsReady().then(ok => {
    if (!ok) return;
    slabs.forEach(s => upload(gl, s.tex, drawSlabFace(s.face, s.slab, clickPts)));
  });

  let portraitTex = null, shadowTex = null, shadowPad = 0;
  const targets = [0, 1].map(() => ({ fbo: gl.createFramebuffer(), tex: texture(gl), w: 0, h: 0 }));
  let size = { w: 0, h: 0, dpr: 1 };

  function ensureTargets(w, h) {
    targets.forEach(t => {
      if (t.w === w && t.h === h) return;
      t.w = w; t.h = h;
      gl.bindTexture(gl.TEXTURE_2D, t.tex);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
      gl.bindFramebuffer(gl.FRAMEBUFFER, t.fbo);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t.tex, 0);
    });
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  }

  const enabled = new Set();
  const attrib = (prog, name, buf, n) => {
    prog.a = prog.a || {};
    if (!(name in prog.a)) prog.a[name] = gl.getAttribLocation(prog.p, name);
    const loc = prog.a[name];
    if (loc < 0) return;
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.enableVertexAttribArray(loc);
    enabled.add(loc);
    gl.vertexAttribPointer(loc, n, gl.FLOAT, false, 0, 0);
  };
  const offAttribs = () => { enabled.forEach(i => gl.disableVertexAttribArray(i)); enabled.clear(); };

  function drawBackground(f, w, h) {
    gl.viewport(0, 0, w, h);
    gl.disable(gl.BLEND);
    gl.useProgram(bg.p);
    offAttribs();
    attrib(bg, 'aClip', quad, 2);
    gl.uniform2f(bg.u.uView, f.vw, f.vh);
    gl.uniform2f(bg.u.uDocOrigin, f.doc.x, f.doc.y);
    gl.uniform2f(bg.u.uDocSize, f.doc.w, f.doc.h);
    gl.uniform4f(bg.u.uGlow, f.glow.x, f.glow.y, f.glow.rx, f.glow.ry);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  }

  function drawPlane(f, tex, rect, opacity, shadow) {
    if (!tex || opacity <= 0.003) return;
    gl.enable(gl.BLEND);
    gl.useProgram(plane.p);
    offAttribs();
    attrib(plane, 'aUnit', unit, 2);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.uniform1i(plane.u.uTex, 0);
    gl.uniform2f(plane.u.uView, f.vw, f.vh);
    gl.uniform4f(plane.u.uRect, rect.x, rect.y, rect.w, rect.h);
    gl.uniform1f(plane.u.uOpacity, opacity);
    gl.uniform1f(plane.u.uShadow, shadow ? 1 : 0);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  }

  function drawPortrait(f) {
    const p = f.portrait;
    if (!portraitTex || p.opacity <= 0.003) return;
    const pad = shadowPad * p.rect.w;
    drawPlane(f, shadowTex, {
      x: p.rect.x - pad, y: p.rect.y - pad + p.shadowDrop,
      w: p.rect.w + pad * 2, h: p.rect.h + pad * 2,
    }, p.opacity, true);
    drawPlane(f, portraitTex, p.rect, p.opacity, false);
  }

  function drawSlab(f, item, behind, proj) {
    const { slab, parts, tex } = item.entry;
    const pl = item.pl;
    if (pl.o <= 0.004) return;
    gl.enable(gl.BLEND);
    gl.useProgram(slabP.p);
    const nm = normalMatrix(pl);
    /* Direction to the eye in the slab's own frame, for the back-rim
       parallax. The rotation's inverse is its transpose. */
    const ex = f.cam.ox - pl.x, ey = f.cam.oy - pl.y, ez = f.cam.p - pl.z;
    const el = Math.hypot(ex, ey, ez) || 1;
    const e = [ex / el, ey / el, ez / el];
    const viewLocal = [
      nm[0] * e[0] + nm[1] * e[1] + nm[2] * e[2],
      nm[3] * e[0] + nm[4] * e[1] + nm[5] * e[2],
      nm[6] * e[0] + nm[7] * e[1] + nm[8] * e[2],
    ];
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, behind);
    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, tex);
    const u = slabP.u;
    gl.uniform1i(u.uBehind, 0); gl.uniform1i(u.uFace, 1);
    gl.uniformMatrix4fv(u.uProj, false, proj);
    gl.uniformMatrix4fv(u.uModel, false, modelMatrix(pl));
    gl.uniformMatrix3fv(u.uNormalMat, false, nm);
    gl.uniform2f(u.uView, f.vw, f.vh);
    gl.uniform2f(u.uDevice, canvas.width, canvas.height);
    gl.uniform2f(u.uSize, slab.w, slab.h);
    gl.uniform3f(u.uEye, f.cam.ox, f.cam.oy, f.cam.p);
    gl.uniform3f(u.uViewLocal, ...viewLocal);
    gl.uniform1f(u.uOpacity, clamp(pl.o));
    gl.uniform1f(u.uBlur, pl.blur);
    gl.uniform1f(u.uBlurDesign, pl.blur / Math.max(pl.sc, 0.05));
    /* Content softens with depth through its mip chain, which is what
       the DOM filter did to the whole slice. */
    gl.uniform1f(u.uFaceBias, Math.min(1.6, pl.blur * 0.38));
    gl.uniform1f(u.uScale, pl.sc);
    gl.uniform1f(u.uHaze, clamp(pl.blur / 5));
    gl.uniform2f(u.uMask, f.mask[0], f.mask[1]);

    [['shadow', 3], ['back', 1], ['side', 2], ['front', 0]].forEach(([name, part]) => {
      const g = parts[name];
      offAttribs();
      attrib(slabP, 'aPos', g.pos, 3);
      attrib(slabP, 'aLocal', g.local, 2);
      attrib(slabP, 'aNorm', g.norm, 3);
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, g.idx);
      gl.uniform1f(u.uPart, part);
      gl.drawElements(gl.TRIANGLES, g.count, gl.UNSIGNED_SHORT, 0);
    });
  }

  return {
    get hasPortrait() { return !!portraitTex; },
    setPortrait(img) {
      if (portraitTex || !img.naturalWidth) return;
      portraitTex = texture(gl, { mips: true, premultiply: true });
      upload(gl, portraitTex, img);
      /* Shade from the cut-out's own alpha, blurred once at quarter
         size with room around it to spread into. */
      const pad = 44;
      const c = document.createElement('canvas');
      c.width = Math.round(img.naturalWidth / 3) + pad * 2;
      c.height = Math.round(img.naturalHeight / 3) + pad * 2;
      const ctx = c.getContext('2d');
      ctx.filter = 'blur(17px)';
      ctx.drawImage(img, pad, pad, c.width - pad * 2, c.height - pad * 2);
      shadowPad = pad / (c.width - pad * 2);
      shadowTex = texture(gl, { premultiply: true });
      upload(gl, shadowTex, c);
    },
    draw(f) {
      const dpr = Math.min(devicePixelRatio || 1, f.mobile ? 2 : 2, 3600 / Math.max(f.vw, 1));
      if (size.w !== f.vw || size.h !== f.vh || size.dpr !== dpr) {
        size = { w: f.vw, h: f.vh, dpr };
        canvas.width = Math.round(f.vw * dpr);
        canvas.height = Math.round(f.vh * dpr);
        /* Poses are in innerWidth pixels, as they always were, so the
           canvas takes that size outright rather than the pin's, which
           a scrollbar makes a few pixels narrower. */
        canvas.style.width = `${f.vw}px`;
        canvas.style.height = `${f.vh}px`;
      }
      /* Refraction targets run below display resolution on purpose.
         Frosted glass doesn't want a sharp copy of what's behind it,
         and this is the cheapest blur in the scene. */
      const ts = (cheap ? 0.5 : 0.66) * dpr;
      const tw = Math.max(2, Math.round(f.vw * ts)), th = Math.max(2, Math.round(f.vh * ts));
      ensureTargets(tw, th);
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);

      gl.bindFramebuffer(gl.FRAMEBUFFER, targets[0].fbo);
      drawBackground(f, tw, th);
      gl.bindFramebuffer(gl.FRAMEBUFFER, targets[1].fbo);
      drawBackground(f, tw, th);
      drawPortrait(f);

      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      const proj = projectionMatrix(f.cam);
      const items = f.slabs.map((s, i) => ({ ...s, entry: slabs[i] }));
      const byDepth = (a, b) => a.pl.z - b.pl.z;
      items.filter(s => !s.front).sort(byDepth).forEach(s => drawSlab(f, s, targets[0].tex, proj));
      drawPortrait(f);
      items.filter(s => s.front).sort(byDepth).forEach(s => drawSlab(f, s, targets[1].tex, proj));
      offAttribs();
    },
    dispose() { gl.getExtension('WEBGL_lose_context')?.loseContext(); },
  };
}
