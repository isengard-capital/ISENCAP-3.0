import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { director } from '../lib/scene';
import { prefersReducedMotion } from '../lib/motion';

/* ══════════════════════════════════════════════════════════════════════════
   Universe — the star-chart behind the whole site.

   c.20,000 points = the companies listed in developed markets. They are
   drawn on the GPU, and their positions are worked out in the vertex shader
   from a handful of random seeds, so one buffer serves every formation:

     universe  a cloud, slowly turning. `stage` (0…6) runs the investment
               process on it: the large caps (big, slate points) leave first,
               then everything that is not tech-enabled, not done right, not
               cheap, without a catalyst — until only the portfolio is left.
     pillars   three columns holding a line (Strategy)
     ring      a tilted ring (Risk — diversification)

   The 24 portfolio points are drawn separately on the CPU, in the signal
   colour with a halo: "the overlooked". As the filter closes they gather
   into a constellation, and lines between neighbours appear (correlation).

   It reads `director.state` every frame (lib/scene.js) — this file never
   looks at the scroll position itself.
   ══════════════════════════════════════════════════════════════════════════ */

const TAU = Math.PI * 2;
const RADIUS = 2.35;
const DIST = 9.5;
const PORTFOLIO = 24;
const STAGE_T = [0.95, 0.8, 0.72, 0.62, 0.54, 0.46];

const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const smoothstep = (a, b, v) => {
  const t = clamp((v - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
};

function mulberry32(seed) {
  let a = seed;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function dirFrom(rx, ry) {
  const th = rx * TAU;
  const z = ry * 2 - 1;
  const s = Math.sqrt(Math.max(0, 1 - z * z));
  return [s * Math.cos(th), z, s * Math.sin(th)];
}

function stageR(s) {
  const a = clamp(s, 0, 6);
  let r = 1;
  for (let i = 0; i < 6; i += 1) r += (STAGE_T[i] - r) * clamp(a - i, 0, 1);
  return r;
}

const rotY = (p, a) => {
  const c = Math.cos(a);
  const s = Math.sin(a);
  return [c * p[0] + s * p[2], p[1], -s * p[0] + c * p[2]];
};
const rotX = (p, a) => {
  const c = Math.cos(a);
  const s = Math.sin(a);
  return [p[0], c * p[1] - s * p[2], s * p[1] + c * p[2]];
};

/* ── the dust (GPU) ─────────────────────────────────────────────────────── */

const DUST_VERT = /* glsl */ `
  uniform float uTime;
  uniform float uStage;
  uniform float uU;
  uniform float uP;
  uniform float uR;
  uniform float uDust;
  uniform float uDark;
  uniform float uIntro;
  uniform float uPillar;
  uniform float uSpin;
  uniform float uPx;
  uniform float uDist;
  attribute vec4 aSeed;
  attribute float aTier;
  attribute float aSize;
  varying vec4 vCol;

  const float TAU = 6.28318530718;
  const float RADIUS = ${RADIUS.toFixed(2)};

  vec3 dirFrom(vec2 r) {
    float th = r.x * TAU;
    float z = r.y * 2.0 - 1.0;
    float s = sqrt(max(0.0, 1.0 - z * z));
    return vec3(s * cos(th), z, s * sin(th));
  }

  float stageR(float s) {
    float a = clamp(s, 0.0, 6.0);
    float r = 1.0;
    r = mix(r, ${STAGE_T[0].toFixed(2)}, clamp(a, 0.0, 1.0));
    r = mix(r, ${STAGE_T[1].toFixed(2)}, clamp(a - 1.0, 0.0, 1.0));
    r = mix(r, ${STAGE_T[2].toFixed(2)}, clamp(a - 2.0, 0.0, 1.0));
    r = mix(r, ${STAGE_T[3].toFixed(2)}, clamp(a - 3.0, 0.0, 1.0));
    r = mix(r, ${STAGE_T[4].toFixed(2)}, clamp(a - 4.0, 0.0, 1.0));
    r = mix(r, ${STAGE_T[5].toFixed(2)}, clamp(a - 5.0, 0.0, 1.0));
    return r;
  }

  vec3 rotY(vec3 p, float a) { float c = cos(a); float s = sin(a); return vec3(c * p.x + s * p.z, p.y, -s * p.x + c * p.z); }
  vec3 rotX(vec3 p, float a) { float c = cos(a); float s = sin(a); return vec3(p.x, c * p.y - s * p.z, s * p.y + c * p.z); }

  void main() {
    vec3 dir = dirFrom(aSeed.xy);
    float shell = step(0.42, aSeed.w);
    float rr = mix(pow(aSeed.z, 0.55) * 0.9, 0.88 + 0.12 * aSeed.z, shell);
    vec3 base = dir * rr * vec3(1.0, 0.92, 1.0);

    /* ── the universe, narrowing with the stage ─────────────────────── */
    float alive = 1.0 - smoothstep(aTier + 0.15, aTier + 0.85, uStage);
    float gone = 1.0 - alive;
    vec3 pU = base * RADIUS * stageR(min(uStage, aTier + 0.85));
    pU += dir * gone * (0.6 + aSeed.x * 1.6);
    pU.y -= gone * gone * (0.4 + aSeed.y * 0.8);
    pU += 0.035 * vec3(sin(uTime * 0.6 + aSeed.x * 40.0), cos(uTime * 0.5 + aSeed.y * 40.0), sin(uTime * 0.55 + aSeed.z * 40.0));
    pU = rotY(pU, uSpin);

    /* ── three pillars holding a line ───────────────────────────────── */
    float col = floor(aSeed.x * 3.0);
    float ang = aSeed.y * TAU;
    float rad = 0.24 * sqrt(aSeed.z);
    vec3 pP = vec3((col - 1.0) * 1.2 + cos(ang) * rad, (aSeed.w - 0.5) * 2.7 - 0.1, sin(ang) * rad * 0.7);
    float roof = step(0.84, fract(aSeed.z * 17.13 + aSeed.w * 3.71));
    float plinth = step(0.92, fract(aSeed.x * 11.7 + aSeed.y * 5.3)) * (1.0 - roof);
    vec3 roofP = vec3((aSeed.y - 0.5) * 3.3, 1.38 + aSeed.x * 0.14, (aSeed.z - 0.5) * 0.28);
    vec3 plinthP = vec3((aSeed.y - 0.5) * 3.5, -1.62 - aSeed.z * 0.1, (aSeed.w - 0.5) * 0.32);
    pP = mix(pP, roofP, roof);
    pP = mix(pP, plinthP, plinth);
    pP += 0.02 * vec3(sin(uTime * 0.7 + aSeed.z * 30.0), cos(uTime * 0.6 + aSeed.w * 30.0), 0.0);
    float colAct = (1.0 - roof) * (1.0 - plinth) * (1.0 - smoothstep(0.0, 0.75, abs(col - uPillar)));

    /* ── a tilted ring ──────────────────────────────────────────────── */
    float ra = aSeed.x * TAU + uTime * 0.035;
    float rrad = mix(1.05, 2.15, pow(aSeed.y, 0.8));
    vec3 pR = vec3(cos(ra) * rrad, (aSeed.z - 0.5) * 0.05 * rrad, sin(ra) * rrad);
    pR = rotX(pR, -1.08);
    pR = rotY(pR, 0.35);

    vec3 pos = pU * uU + pP * uP + pR * uR;
    vec4 mv = modelViewMatrix * vec4(pos, 1.0);
    gl_Position = projectionMatrix * mv;

    float survivor = step(1.5, aTier);
    float grow = 1.0 + survivor * smoothstep(1.5, 5.0, uStage) * 1.3 * uU;
    float size = aSize * grow * (1.0 + colAct * 0.8 * uP);
    gl_PointSize = size * uPx * (uDist / -mv.z);

    float a = alive * uU + (0.42 + colAct * 0.58) * uP + 0.55 * uR;
    float depth = clamp(1.0 - (-mv.z - (uDist - RADIUS)) / (RADIUS * 2.0), 0.0, 1.0);
    a *= mix(0.42, 1.0, depth);
    a *= uDust * uIntro;

    vec3 inkA = vec3(0.047, 0.169, 0.173);
    vec3 inkB = vec3(0.21, 0.31, 0.44);
    vec3 large = vec3(0.40, 0.50, 0.62);
    vec3 lightC = mix(inkA, inkB, aSeed.z * 0.6);
    lightC = mix(lightC, large, step(aTier, 0.5));
    vec3 darkC = mix(vec3(0.86, 0.93, 0.90), vec3(0.60, 0.72, 0.86), aSeed.z * 0.5);
    vec3 col0 = mix(lightC, darkC, uDark);
    vec3 sig = mix(vec3(0.055, 0.486, 0.353), vec3(0.30, 0.85, 0.66), uDark);
    float tint = survivor * smoothstep(1.4, 2.6, uStage) * uU + colAct * uP;
    vCol = vec4(mix(col0, sig, clamp(tint, 0.0, 1.0)), a * (0.5 + 0.5 * aSeed.w));
  }
`;

const DUST_FRAG = /* glsl */ `
  varying vec4 vCol;
  void main() {
    vec2 c = gl_PointCoord - 0.5;
    float d = length(c);
    float a = smoothstep(0.5, 0.3, d);
    if (a * vCol.a < 0.004) discard;
    gl_FragColor = vec4(vCol.rgb, vCol.a * a);
  }
`;

/* ── the portfolio (CPU) ────────────────────────────────────────────────── */

const STAR_VERT = /* glsl */ `
  uniform float uPx;
  uniform float uDist;
  attribute float aSize;
  attribute float aAct;
  varying float vAct;
  void main() {
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    gl_Position = projectionMatrix * mv;
    gl_PointSize = aSize * uPx * (uDist / -mv.z);
    vAct = aAct;
  }
`;

const STAR_FRAG = /* glsl */ `
  uniform vec3 uCol;
  uniform float uAlpha;
  varying float vAct;
  void main() {
    float d = length(gl_PointCoord - 0.5) * 2.0;
    float core = smoothstep(0.26, 0.16, d);
    float halo = exp(-d * d * 4.0) * 0.55;
    float ring = smoothstep(0.66, 0.6, d) * smoothstep(0.5, 0.56, d) * 0.75 * vAct;
    float a = max(core, halo) + ring;
    if (a * uAlpha < 0.004) discard;
    gl_FragColor = vec4(uCol, a * uAlpha);
  }
`;

function makeDust(count) {
  const rand = mulberry32(20000);
  const scale = count / 20000;
  // the funnel, in tiers: the last stage each point survives
  const tiers = [
    [0, Math.round(5000 * scale)], // large caps — gone at SMIDCap
    [5, Math.max(8, Math.round(76 * scale))], // through to catalysts
    [4, Math.max(6, Math.round(50 * scale))],
    [3, Math.max(20, Math.round(350 * scale))],
    [2, Math.max(16, Math.round(250 * scale))],
  ];
  const fixed = tiers.reduce((n, [, c]) => n + c, 0);
  tiers.push([1, Math.max(0, count - fixed)]); // SMIDCaps that are not tech-enabled

  const seeds = new Float32Array(count * 4);
  const tierArr = new Float32Array(count);
  const sizes = new Float32Array(count);
  let k = 0;
  tiers.forEach(([tier, n]) => {
    for (let j = 0; j < n && k < count; j += 1, k += 1) {
      for (let c = 0; c < 4; c += 1) seeds[k * 4 + c] = rand();
      tierArr[k] = tier;
      const r = rand();
      sizes[k] = tier === 0 ? 2.1 + r * 2.4 : tier >= 2 ? 1.5 + r * 1.4 : 0.95 + Math.pow(r, 2.2) * 2.0;
    }
  });
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(count * 3), 3));
  geo.setAttribute('aSeed', new THREE.BufferAttribute(seeds, 4));
  geo.setAttribute('aTier', new THREE.BufferAttribute(tierArr, 1));
  geo.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
  geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 12);
  return geo;
}

function makePortfolio() {
  const rand = mulberry32(1530);
  const golden = Math.PI * (3 - Math.sqrt(5));
  const stars = [];
  for (let i = 0; i < PORTFOLIO; i += 1) {
    const seed = [rand(), rand(), rand(), rand()];
    const dir = dirFrom(seed[0], seed[1]);
    const shell = seed[3] > 0.42 ? 1 : 0;
    const rr = shell ? 0.88 + 0.12 * seed[2] : Math.pow(seed[2], 0.55) * 0.9;
    const base = [dir[0] * rr, dir[1] * rr * 0.92, dir[2] * rr];
    // the constellation: an even spread on a small sphere
    const y = 1 - ((i + 0.5) / PORTFOLIO) * 2;
    const rad = Math.sqrt(1 - y * y);
    const th = i * golden;
    const core = [Math.cos(th) * rad * 1.0, y * 0.92, Math.sin(th) * rad * 1.0];
    const weight = 0.35 + rand() * 0.65; // position size, for the ring
    stars.push({ base, core, weight });
  }
  // lines between near neighbours in the constellation
  const pairs = [];
  const seen = new Set();
  stars.forEach((s, i) => {
    const near = stars
      .map((o, j) => [j, Math.hypot(o.core[0] - s.core[0], o.core[1] - s.core[1], o.core[2] - s.core[2])])
      .filter(([j]) => j !== i)
      .sort((a, b) => a[1] - b[1])
      .slice(0, 2);
    near.forEach(([j]) => {
      const key = i < j ? `${i}-${j}` : `${j}-${i}`;
      if (!seen.has(key)) {
        seen.add(key);
        pairs.push([i, j]);
      }
    });
  });
  return { stars, pairs };
}

export default function Universe() {
  const wrapRef = useRef(null);

  useEffect(() => {
    const wrap = wrapRef.current;
    if (!wrap) return undefined;

    let renderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: false, alpha: true, powerPreference: 'high-performance' });
    } catch {
      return undefined; // no WebGL: the sky alone carries the page
    }
    const w0 = window.innerWidth;
    const cores = navigator.hardwareConcurrency || 4;
    const count = w0 < 760 ? 6000 : w0 < 1200 || cores < 4 ? 12000 : 20000;
    let dpr = Math.min(window.devicePixelRatio || 1, w0 < 760 ? 1.5 : 1.6);
    renderer.setPixelRatio(dpr);
    renderer.setClearColor(0x000000, 0);
    wrap.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 60);
    camera.position.set(0, 0, DIST);
    const group = new THREE.Group();
    scene.add(group);

    /* dust */
    const dustGeo = makeDust(count);
    const dustMat = new THREE.ShaderMaterial({
      vertexShader: DUST_VERT,
      fragmentShader: DUST_FRAG,
      transparent: true,
      depthWrite: false,
      depthTest: false,
      uniforms: {
        uTime: { value: 0 },
        uStage: { value: 0 },
        uU: { value: 1 },
        uP: { value: 0 },
        uR: { value: 0 },
        uDust: { value: 1 },
        uDark: { value: 0 },
        uIntro: { value: 0 },
        uPillar: { value: 0 },
        uSpin: { value: 0 },
        uPx: { value: dpr },
        uDist: { value: DIST },
      },
    });
    const dust = new THREE.Points(dustGeo, dustMat);
    dust.frustumCulled = false;
    group.add(dust);

    /* the portfolio */
    const { stars, pairs } = makePortfolio();
    const starPos = new Float32Array(PORTFOLIO * 3);
    const starSize = new Float32Array(PORTFOLIO);
    const starAct = new Float32Array(PORTFOLIO);
    const starGeo = new THREE.BufferGeometry();
    starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
    starGeo.setAttribute('aSize', new THREE.BufferAttribute(starSize, 1));
    starGeo.setAttribute('aAct', new THREE.BufferAttribute(starAct, 1));
    const starMat = new THREE.ShaderMaterial({
      vertexShader: STAR_VERT,
      fragmentShader: STAR_FRAG,
      transparent: true,
      depthWrite: false,
      depthTest: false,
      uniforms: {
        uPx: { value: dpr },
        uDist: { value: DIST },
        uCol: { value: new THREE.Color('#0e7c5a') },
        uAlpha: { value: 0 },
      },
    });
    const starPoints = new THREE.Points(starGeo, starMat);
    starPoints.frustumCulled = false;

    const linePos = new Float32Array(pairs.length * 6);
    const lineGeo = new THREE.BufferGeometry();
    lineGeo.setAttribute('position', new THREE.BufferAttribute(linePos, 3));
    const lineMat = new THREE.LineBasicMaterial({ color: '#0e7c5a', transparent: true, opacity: 0, depthWrite: false, depthTest: false });
    const lines = new THREE.LineSegments(lineGeo, lineMat);
    lines.frustumCulled = false;
    group.add(lines);
    group.add(starPoints);

    /* size, pointer, visibility */
    let W = 1;
    let H = 1;
    let worldH = 1;
    let worldW = 1;
    const resize = () => {
      W = window.innerWidth;
      H = window.innerHeight;
      renderer.setSize(W, H, false);
      camera.aspect = W / H;
      camera.updateProjectionMatrix();
      worldH = 2 * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * DIST;
      worldW = worldH * camera.aspect;
    };
    resize();
    window.addEventListener('resize', resize);

    const pointer = { x: 0, y: 0, tx: 0, ty: 0 };
    // "reduce motion": the chart holds still — no drift, no pointer tilt
    const still = prefersReducedMotion();
    const onPointer = (e) => {
      if (still) return;
      pointer.tx = (e.clientX / W) * 2 - 1;
      pointer.ty = (e.clientY / H) * 2 - 1;
    };
    window.addEventListener('pointermove', onPointer, { passive: true });

    let lost = false;
    const onLost = (e) => {
      e.preventDefault();
      lost = true;
      wrap.classList.remove('is-on');
    };
    renderer.domElement.addEventListener('webglcontextlost', onLost);

    const tmp = new THREE.Vector3();
    const project = (x, y, z) => {
      tmp.set(x, y, z).applyMatrix4(group.matrixWorld).project(camera);
      return { x: (tmp.x * 0.5 + 0.5) * W, y: (-tmp.y * 0.5 + 0.5) * H };
    };

    /* the loop */
    const s = director.state;
    let raf = 0;
    let last = performance.now();
    let time = 0;
    let spin = 0.6;
    let shown = false;
    let slow = 0;

    const tick = (now) => {
      raf = requestAnimationFrame(tick);
      if (lost || document.hidden) {
        last = now;
        return;
      }
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      time += dt;

      // adaptive quality: a struggling GPU drops to 1× pixels
      if (dt > 0.034) slow += dt;
      else slow = Math.max(0, slow - dt * 0.5);
      if (slow > 1.5 && dpr > 1) {
        dpr = 1;
        renderer.setPixelRatio(1);
        resize();
        dustMat.uniforms.uPx.value = 1;
        starMat.uniforms.uPx.value = 1;
        slow = 0;
      }

      const intro = s.intro;
      const introE = 1 - Math.pow(1 - clamp(intro, 0, 1), 3);
      if (!still) spin += dt * 0.045 * (0.35 + 0.65 * s.u);

      pointer.x += (pointer.tx - pointer.x) * Math.min(1, dt * 2.2);
      pointer.y += (pointer.ty - pointer.y) * Math.min(1, dt * 2.2);

      group.position.set(s.x * worldW, s.y * worldH - (1 - introE) * 0.35, 0);
      const z = s.zoom * (0.7 + 0.3 * introE);
      group.scale.setScalar(z);
      group.rotation.set(pointer.y * 0.1, pointer.x * 0.14, 0);
      group.updateMatrixWorld();

      const u = dustMat.uniforms;
      u.uTime.value = time;
      u.uStage.value = s.stage;
      u.uU.value = s.u;
      u.uP.value = s.p;
      u.uR.value = s.r;
      u.uDust.value = s.dust;
      u.uDark.value = clamp(s.dark, 0, 1);
      u.uIntro.value = introE;
      u.uPillar.value = s.pillar;
      u.uSpin.value = spin;

      /* the portfolio, positioned on the CPU with the same maths */
      const toCore = smoothstep(4.6, 6, s.stage);
      const sr = stageR(s.stage);
      for (let i = 0; i < PORTFOLIO; i += 1) {
        const st = stars[i];
        let pu = [st.base[0] * RADIUS * sr, st.base[1] * RADIUS * sr, st.base[2] * RADIUS * sr];
        pu = [pu[0] + (st.core[0] - pu[0]) * toCore, pu[1] + (st.core[1] - pu[1]) * toCore, pu[2] + (st.core[2] - pu[2]) * toCore];
        pu = rotY(pu, spin);
        const col = i % 3;
        const row = Math.floor(i / 3);
        const pp = [(col - 1) * 1.2, -1.15 + row * (2.3 / 7), 0];
        const act = 1 - smoothstep(0, 0.75, Math.abs(col - s.pillar));
        const ang = (i / PORTFOLIO) * TAU + time * 0.035;
        let pr = [Math.cos(ang) * 1.62, 0, Math.sin(ang) * 1.62];
        pr = rotY(rotX(pr, -1.08), 0.35);
        starPos[i * 3] = pu[0] * s.u + pp[0] * s.p + pr[0] * s.r;
        starPos[i * 3 + 1] = pu[1] * s.u + pp[1] * s.p + pr[1] * s.r;
        starPos[i * 3 + 2] = pu[2] * s.u + pp[2] * s.p + pr[2] * s.r;
        const sizeU = 17 + toCore * 6;
        const sizeP = 11 + act * 11;
        const sizeR = 9 + st.weight * 12;
        starSize[i] = sizeU * s.u + sizeP * s.p + sizeR * s.r;
        starAct[i] = act * s.p;
      }
      starGeo.attributes.position.needsUpdate = true;
      starGeo.attributes.aSize.needsUpdate = true;
      starGeo.attributes.aAct.needsUpdate = true;
      starMat.uniforms.uAlpha.value = introE * clamp(s.glow, 0, 1) * (0.55 + 0.45 * Math.max(s.dust, toCore));
      starMat.uniforms.uCol.value.set(s.dark > 0.5 ? '#46d3a3' : '#0e7c5a');

      pairs.forEach(([a, b], k) => {
        linePos.set([starPos[a * 3], starPos[a * 3 + 1], starPos[a * 3 + 2]], k * 6);
        linePos.set([starPos[b * 3], starPos[b * 3 + 1], starPos[b * 3 + 2]], k * 6 + 3);
      });
      lineGeo.attributes.position.needsUpdate = true;
      lineMat.opacity = introE * clamp(s.glow, 0, 1) * (smoothstep(5, 6, s.stage) * s.u * 0.5 + s.r * 0.22);
      lineMat.color.set(s.dark > 0.5 ? '#46d3a3' : '#0e7c5a');

      renderer.render(scene, camera);

      /* anchors for the HTML labels in the Strategy chapter */
      if (s.p > 0.02) {
        director.anchors.roof = project(0, 1.62, 0);
        director.anchors.plates = [0, 1, 2].map((c) => project((c - 1) * 1.2, -1.95, 0));
      }
      director.anchors.visible = s.p;

      if (!shown) {
        shown = true;
        wrap.classList.add('is-on');
      }
    };
    raf = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', resize);
      window.removeEventListener('pointermove', onPointer);
      renderer.domElement.removeEventListener('webglcontextlost', onLost);
      dustGeo.dispose();
      dustMat.dispose();
      starGeo.dispose();
      starMat.dispose();
      lineGeo.dispose();
      lineMat.dispose();
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, []);

  return <div ref={wrapRef} className="universe" aria-hidden="true" />;
}
