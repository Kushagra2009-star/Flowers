/* =====================================================================
   MIDNIGHT GARDEN — a bouquet grown entirely from code (SVG + canvas)
   1. CONFIG & helpers        4. Stems / Leaves / Flowers (classes)
   2. SVG definitions         5. Particle FX (canvas)
   3. Petal & stamen builders 6. Composition, interaction, main loop
   ===================================================================== */

/* ---------- 1. CONFIG & helpers ---------- */
const CONFIG = {
  message: "Some things are too beautiful to be expressed in words.",  // <-- edit me
  hint: "Touch a flower."                                              // <-- or clear it: ""
};
const NS = "http://www.w3.org/2000/svg";
const $ = (n, a = {}, p) => { const e = document.createElementNS(NS, n); for (const k in a) e.setAttribute(k, a[k]); p && p.appendChild(e); return e; };
let _s = 11; const rnd = () => (_s = (_s * 16807) % 2147483647) / 2147483647;   // seeded: same bouquet every time
const R = (a, b) => a + (b - a) * rnd();
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const lerp = (a, b, t) => a + (b - a) * t;
const ease = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
const outC = t => 1 - Math.pow(1 - t, 3);
const seg = (t, s, d) => clamp((t - s) / d);
const f2 = n => n.toFixed(2);

/* ---------- 2. SVG definitions: gradients for every palette ---------- */
const svg = document.getElementById('art');
const defs = $('defs', {}, svg);
const PAL = {                                  // base → mid → light → tip
  crimson : ['#210208', '#7a0b21', '#be2039', '#ee8095'],
  burgundy: ['#170108', '#4e0919', '#821730', '#b94b66'],
  rose    : ['#3b0b1a', '#a53759', '#dc88a2', '#f6c8d4'],
  blush   : ['#58263a', '#cc92a4', '#edc4cd', '#fdf1ef']
};
const grad = (id, type, attrs, stops, p = defs) => {
  const g = $(type, { id, ...attrs }, p);
  stops.forEach(([o, c, a = 1]) => $('stop', { offset: o, 'stop-color': c, 'stop-opacity': a }, g));
};
for (const [n, c] of Object.entries(PAL)) {
  grad(`g_${n}_0`, 'linearGradient', { x1: 0, y1: 1, x2: 0, y2: 0 }, [[0, c[0]], [.28, c[1]], [.72, c[2]], [1, c[3]]]);
  grad(`g_${n}_1`, 'linearGradient', { x1: 0, y1: 1, x2: 0, y2: 0 }, [[0, c[0]], [.2, c[1]], [.62, c[2]], [1, c[3]]]);
  grad(`glow_${n}`, 'radialGradient', {}, [[0, c[2], .34], [.55, c[1], .12], [1, c[1], 0]]);
}
grad('hl', 'linearGradient', { x1: 0, y1: 1, x2: 0, y2: 0 }, [[0, '#fff', 0], [.5, '#fff', .2], [1, '#fff', .04]]);
grad('leaf', 'linearGradient', { x1: 0, y1: 1, x2: 0, y2: 0 }, [[0, '#08200f'], [.5, '#1b5434'], [1, '#3a8654']]);
grad('stemg', 'linearGradient', { gradientUnits: 'userSpaceOnUse', x1: 0, y1: 900, x2: 0, y2: 100 }, [[0, '#0e2d1b'], [1, '#2c6b44']]);
grad('anther', 'linearGradient', { x1: 0, y1: 0, x2: 0, y2: 1 }, [[0, '#f8d974'], [1, '#c4851a']]);
grad('throat', 'radialGradient', {}, [[0, '#d8b650', .85], [.6, '#8a6a22', .35], [1, '#3a0a14', 0]]);
grad('fadeg', 'linearGradient', { gradientUnits: 'userSpaceOnUse', x1: 0, y1: 770, x2: 0, y2: 905 }, [[0, '#fff'], [1, '#000']]);
const mask = $('mask', { id: 'fade', maskUnits: 'userSpaceOnUse', x: -300, y: -300, width: 1400, height: 1500 }, defs);
$('rect', { x: -300, y: -300, width: 1400, height: 1500, fill: 'url(#fadeg)' }, mask);   // stems dissolve into the dark

const root = $('g', {}, svg);
const stemsG = $('g', { mask: 'url(#fade)' }, root), leavesG = $('g', {}, root), flowersG = $('g', {}, root);

/* ---------- 3. Petal & stamen builders (all unit-100, pointing up) ---------- */
// An organic petal outline: asymmetric jitter, slightly off-centre pointed tip
function petalD(W) {
  const j = () => R(.9, 1.12), tx = R(-6, 6), a = j(), b = j(), a2 = j(), b2 = j();
  return `M0 0C${-W * .45} -8 ${-W * 1.25 * a} -38 ${-W * .98 * b} -66C${-W * .72} -86 ${tx - W * .18} -97 ${tx} -100` +
         `C${tx + W * .18} -97 ${W * .72} -86 ${W * .98 * b2} -66C${W * 1.25 * a2} -38 ${W * .45} -8 0 0Z`;
}
// One petal: gradient body, base shadow, ridge highlight, veins, freckles, ivory edge + optional filament outline
function makePetal(pal, inner, W, o = {}) {
  const g = $('g'), d = petalD(W), NS_ = { 'vector-effect': 'non-scaling-stroke' };
  $('path', { d, fill: `url(#g_${pal}_${inner})`, stroke: 'rgba(255,238,240,.3)', 'stroke-width': .8, ...NS_ }, g);
  $('path', { d: `M0 0C${-W * .6} -8 ${-W * .5} -30 0 -34C${W * .5} -30 ${W * .6} -8 0 0Z`, fill: 'rgba(14,0,4,.4)' }, g);
  $('path', { d: 'M0 -4C-7 -30 -6 -60 0 -92C6 -60 7 -30 0 -4Z', fill: 'url(#hl)' }, g);
  [-.42, 0, .42].forEach(x => $('path', { d: `M0 -3Q${W * x * .3} -42 ${W * x * .9} -86`, fill: 'none',
    stroke: x ? 'rgba(50,0,14,.24)' : 'rgba(255,255,255,.17)', 'stroke-width': .6, ...NS_ }, g));
  if (o.freckles) for (let i = 0; i < 8; i++)
    $('circle', { cx: R(-W * .35, W * .35), cy: -R(14, 48), r: R(.7, 1.5), fill: 'rgba(60,4,22,.5)' }, g);
  if (o.filament) $('path', { d, fill: 'none', stroke: '#fff7f3', 'stroke-opacity': .55, 'stroke-width': .6,
    'stroke-dasharray': '70 14 26 12', ...NS_ }, g);
  return g;
}
// Stamens: arching filaments topped with golden anthers (+ a pistil for lilies)
function makeStamens(n, r0, r1, big) {
  const g = $('g');
  for (let i = 0; i < n; i++) {
    const ang = i / n * 360 + R(-16, 16), th = ang * Math.PI / 180, r = R(r0, r1);
    const ex = Math.sin(th) * r, ey = -Math.cos(th) * r;
    $('path', { d: `M0 0Q${f2(ex * .5 + Math.cos(th) * R(-9, 9))} ${f2(ey * .5 + Math.sin(th) * R(-9, 9))} ${f2(ex)} ${f2(ey)}`,
      fill: 'none', stroke: '#eadfb2', 'stroke-width': big ? 1.1 : .8, 'stroke-linecap': 'round', 'vector-effect': 'non-scaling-stroke' }, g);
    $('ellipse', { cx: ex, cy: ey, rx: big ? 3 : 1.8, ry: big ? 9 : 3.4, fill: 'url(#anther)',
      transform: `rotate(${f2(ang + R(-35, 35))} ${f2(ex)} ${f2(ey)})` }, g);
  }
  if (big) {
    $('path', { d: `M0 0Q${R(-6, 6)} -40 ${R(-8, 8)} -${R(62, 74)}`, fill: 'none', stroke: '#f3e8bd', 'stroke-width': 1.6, 'stroke-linecap': 'round', 'vector-effect': 'non-scaling-stroke' }, g);
    $('circle', { cx: 0, cy: -68, r: 3.4, fill: '#e8c25a' }, g);
  }
  return g;
}

/* ---------- 4. Stems, leaves, flowers ---------- */
const bz = (s, t) => { const u = 1 - t; return [u * u * s.bx + 2 * u * t * s.cx + t * t * s.ex, u * u * s.by + 2 * u * t * s.cy + t * t * s.ey]; };
const bt = (s, t) => Math.atan2(2 * (1 - t) * (s.cx - s.bx) + 2 * t * (s.ex - s.cx), -(2 * (1 - t) * (s.cy - s.by) + 2 * t * (s.ey - s.cy))) * 180 / Math.PI;
const P = { x: 0, y: 0 };                       // smoothed pointer (-1..1) for parallax
const P_T = { x: 0, y: 0 };

// A stem is a quadratic curve that grows (stroke-dash) and sways. Its tip carries a flower, bud or leaf.
class Stem {
  constructor(hx, hy, w, t0, depth) {
    Object.assign(this, { bx: 400 + R(-16, 16), by: 905, hx, hy, w, t0, dur: 2.3, depth, ph: R(0, 6.28), bow: R(-34, 34), grow: 0 });
    this.path = $('path', { fill: 'none', stroke: 'url(#stemg)', 'stroke-width': w, 'stroke-linecap': 'round',
      pathLength: 1, 'stroke-dasharray': '1 2', 'stroke-dashoffset': 1 }, stemsG);
  }
  update(t) {
    this.grow = ease(clamp((t - this.t0) / this.dur));
    const s1 = Math.sin(t * .55 + this.ph), s2 = Math.sin(t * .43 + this.ph * 1.7);
    this.ex = this.hx + s1 * 6 * this.depth + P.x * 9 * this.depth;
    this.ey = this.hy + s2 * 3 * this.depth + P.y * 6 * this.depth;
    this.cx = lerp(this.bx, this.hx, .2) + this.bow + s1 * 3 * this.depth;
    this.cy = lerp(this.by, this.hy, .55);
    this.sway = s1 * 3;
    this.path.setAttribute('d', `M${this.bx} ${this.by}Q${f2(this.cx)} ${f2(this.cy)} ${f2(this.ex)} ${f2(this.ey)}`);
    this.path.setAttribute('stroke-dashoffset', f2(1 - this.grow));
  }
}

// A leaf sits at position `tp` along a stem and unfolds once the stem has grown past it
class Leaf {
  constructor(stem, tp, side, len, off, wid) {
    Object.assign(this, { s: stem, tp, side, len, off, wid, ph: R(0, 6.28) });
    this.g = $('g', { visibility: 'hidden' }, leavesG);
    $('path', { d: 'M0 0C-24 -22 -28 -66 0 -100C28 -66 24 -22 0 0Z', fill: 'url(#leaf)', stroke: 'rgba(160,220,170,.18)', 'stroke-width': .6, 'vector-effect': 'non-scaling-stroke' }, this.g);
    $('path', { d: 'M0 0C6 -22 10 -66 0 -100C20 -66 22 -26 0 0Z', fill: 'rgba(255,255,255,.06)' }, this.g);
    $('path', { d: 'M0 -2Q3 -50 0 -94', fill: 'none', stroke: 'rgba(190,235,200,.28)', 'stroke-width': .7, 'vector-effect': 'non-scaling-stroke' }, this.g);
    for (let i = 1; i < 5; i++) [-1, 1].forEach(sd => $('path', { d: `M0 ${-i * 17}L${sd * 15 * (1 - i / 6)} ${-i * 17 - 13}`, stroke: 'rgba(190,235,200,.14)', 'stroke-width': .5, 'vector-effect': 'non-scaling-stroke' }, this.g));
  }
  update(t) {
    const s = this.s, u = ease(clamp((t - (s.t0 + s.dur * this.tp + .1)) / 1.9));
    if (u <= 0) return;
    this.g.setAttribute('visibility', 'visible');
    const [x, y] = bz(s, this.tp), k = this.len / 100;
    const rot = bt(s, this.tp) + this.side * (8 + (this.off - 8) * u) + Math.sin(t * .7 + this.ph) * 3 + P.x * 2;
    this.g.setAttribute('transform', `translate(${f2(x)} ${f2(y)}) rotate(${f2(rot)}) scale(${f2(k * this.wid * (.35 + .65 * u))} ${f2(k * (.15 + .85 * u))})`);
  }
}

// A flower: layered petals, stamens, glow, hit-area. type = lily | small | bud
class Flower {
  constructor(c, stem, b0, bd) {
    Object.assign(this, c, { stem, b0, bd, k: c.L / 100, hov: 0, tilt: 0, tt: 0, ck: 1, pulse: 0, dim: 0, ph: R(0, 6.28), sq: c.sq || R(.82, .94) });
    this.g = $('g', {}, flowersG);
    this.glow = $('circle', { r: c.L * 1.75, fill: `url(#glow_${c.pal})`, opacity: 0 }, this.g);
    this.rotG = $('g', {}, this.g);
    this.body = $('g', { transform: `scale(1 ${this.sq})` }, this.rotG);
    this.petals = [];
    const add = (a, W, len, d, inner, o) => {
      const g = $('g', {}, this.body);
      g.appendChild(makePetal(c.pal, inner, W, o));
      this.petals.push({ g, a: ((a + 540) % 360) - 180, len, d, ph: R(0, 6.28) });
    };
    if (c.type === 'lily') {
      const off = R(-20, 20);
      for (let i = 0; i < 3; i++) add(i * 120 + off + R(-9, 9), R(23, 27), R(.98, 1.05), .0 + i * .05, 0, { filament: rnd() < .6 });
      for (let i = 0; i < 3; i++) add(i * 120 + 60 + off + R(-9, 9), R(25, 29), R(.88, .96), .2 + i * .05, 1, { freckles: true, filament: rnd() < .4 });
      $('circle', { r: 15, fill: 'url(#throat)' }, this.body);
      this.st = $('g', {}, this.body); this.st.appendChild(makeStamens(6, 34, 60, true));
    } else if (c.type === 'small') {
      const off = R(0, 72);
      for (let i = 0; i < 5; i++) add(i * 72 + off + R(-6, 6), R(32, 36), R(.82, .9), i * .02, 0, { filament: rnd() < .5 });
      for (let i = 0; i < 5; i++) add(i * 72 + 36 + off + R(-6, 6), R(28, 32), R(.55, .65), .16 + i * .02, 1, {});
      this.st = $('g', {}, this.body); this.st.appendChild(makeStamens(9, 8, 19, false));
    } else {                                           // bud: three petals that barely part
      add(-16, 24, 1, 0, 0, {}); add(16, 24, 1, .06, 0, {}); add(0, 27, 1.05, .12, 1, { filament: true });
      [-1, 1].forEach(sd => $('path', { d: 'M0 0C-24 -22 -28 -66 0 -100C28 -66 24 -22 0 0Z', fill: 'url(#leaf)',
        transform: `rotate(${sd * 38}) scale(.2 .3)` }, this.body));
    }
    this.om = c.type === 'bud' ? .5 : 1;
    this.hit = $('circle', { r: c.L * 1.05, fill: 'transparent', style: 'cursor:pointer' }, this.g);
    this.hit.addEventListener('pointerenter', () => { this.hovered = true; });
    this.hit.addEventListener('pointerleave', () => { this.hovered = false; });
    this.hit.addEventListener('pointerdown', e => { this.hovered = true; this.click(); });
    this.g.setAttribute('visibility', 'hidden');
  }
  click() {                                            // bloom pulse + light ripple + particles + focus
    this.ck = 0; focus = { f: this, until: now() + 2400 };
    FX.burst(this.sx, this.sy, 22, this.sr); FX.ring(this.sx, this.sy, this.sr * 1.9);
  }
  update(t, dt) {
    const s = this.stem, hv = outC(seg(t, s.t0 + s.dur * .78, 1.1));
    if (hv <= 0) return;
    this.g.setAttribute('visibility', 'visible');
    const p = seg(t, this.b0, this.bd);                // bloom progress
    this.ck = Math.min(1, this.ck + dt / 1.5);
    this.pulse = Math.sin(this.ck * Math.PI);
    this.hov += ((this.hovered ? 1 : 0) - this.hov) * Math.min(1, dt * 6);
    this.tilt += (this.tt * this.hov - this.tilt) * Math.min(1, dt * 5);
    const pu = this.pulse, k = this.k;
    for (const q of this.petals) {
      const l = clamp((p - q.d) / (1 - q.d)), o = ease(l), o2 = 1 - Math.pow(1 - l, 2);
      const a = q.a * (.05 + .95 * o * this.om) * (1 + .12 * pu) + Math.sin(t * .8 + q.ph) * 1.3 * (.3 + o);
      const sy = (.42 + .58 * o2) * q.len * (1 + .08 * pu + .015 * Math.sin(t * .9 + q.ph));
      const sx = (.45 + .55 * o) * (1 + .05 * this.hov + .05 * pu);
      q.g.setAttribute('transform', `rotate(${f2(a)}) scale(${f2(sx * k)} ${f2(sy * k)})`);
    }
    if (this.st) {
      const sp = ease(seg(p, .55, .45));
      this.st.setAttribute('transform', `scale(${f2(k * sp)})`); this.st.setAttribute('opacity', sp);
    }
    const rot = this.rot + s.sway * .9 + this.tilt + pu * 6;
    this.rotG.setAttribute('transform', `rotate(${f2(rot)})`);
    this.g.setAttribute('transform', `translate(${f2(s.ex)} ${f2(s.ey)}) scale(${f2(hv * (1 + .04 * this.hov + .09 * pu))})`);
    this.glow.setAttribute('opacity', f2(clamp(.5 * ease(p) + .4 * this.hov + .5 * pu, 0, 1) * hv));
    const dm = focus && focus.f !== this ? focusAmt : 0;   // gently dim the others while one is the focus
    this.g.setAttribute('opacity', f2(1 - .5 * dm));
    if (this.hov > .5 && rnd() < dt * 6) FX.spark(this.sx + R(-.8, .8) * this.sr, this.sy + R(-.8, .8) * this.sr);
  }
}

/* ---------- 5. Particle FX (canvas): ambient motes, sparks, bursts, ripples ---------- */
const FX = (() => {
  const cv = document.getElementById('fx'), cx = cv.getContext('2d');
  let W, H, dpr; const amb = [], sp = [], rings = [];
  const sprite = col => { const c = document.createElement('canvas'); c.width = c.height = 48; const x = c.getContext('2d');
    const g = x.createRadialGradient(24, 24, 0, 24, 24, 24); g.addColorStop(0, col + '1)'); g.addColorStop(.25, col + '.5)'); g.addColorStop(1, col + '0)');
    x.fillStyle = g; x.fillRect(0, 0, 48, 48); return c; };
  const S = [sprite('rgba(255,214,222,'), sprite('rgba(255,222,150,')];
  const resize = () => { dpr = Math.min(2, devicePixelRatio || 1); W = innerWidth; H = innerHeight; cv.width = W * dpr; cv.height = H * dpr; cx.setTransform(dpr, 0, 0, dpr, 0, 0); };
  addEventListener('resize', resize); resize();
  for (let i = 0; i < 70; i++) amb.push({ x: rnd(), y: rnd(), r: R(2, 6), vx: R(-.004, .004), vy: -R(.003, .012), ph: R(0, 6.28), sp: R(.4, 1.1), c: rnd() < .75 ? 0 : 1, a: R(.25, .6) });
  return {
    spark(x, y) { sp.push({ x, y, vx: R(-10, 10), vy: -R(8, 24), life: 0, max: R(1, 1.8), r: R(3, 6), c: rnd() < .6 ? 0 : 1 }); },
    burst(x, y, n, rad) { for (let i = 0; i < n; i++) { const a = R(0, 6.28), v = R(30, 120); sp.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 20, life: 0, max: R(1.4, 2.6), r: R(3, 8), c: rnd() < .5 ? 0 : 1 }); } },
    ring(x, y, r) { rings.push({ x, y, r, life: 0 }); },
    draw(t, dt, amt) {
      cx.clearRect(0, 0, W, H); cx.globalCompositeOperation = 'lighter';
      for (const p of amb) {                                   // slow ambient drift
        p.x += p.vx * dt + Math.sin(t * .3 + p.ph) * .0002; p.y += p.vy * dt;
        if (p.y < -.05) { p.y = 1.05; p.x = rnd(); } if (p.x < -.05) p.x = 1.05; if (p.x > 1.05) p.x = -.05;
        cx.globalAlpha = amt * p.a * (.55 + .45 * Math.sin(t * p.sp + p.ph));
        cx.drawImage(S[p.c], p.x * W - p.r * 2 + P.x * 10 * p.r / 4, p.y * H - p.r * 2, p.r * 4, p.r * 4);
      }
      for (let i = sp.length - 1; i >= 0; i--) {                // sparks & bursts
        const p = sp[i]; p.life += dt; if (p.life > p.max) { sp.splice(i, 1); continue; }
        p.vx *= 1 - dt * 1.4; p.vy = p.vy * (1 - dt * 1.4) - 6 * dt; p.x += p.vx * dt; p.y += p.vy * dt;
        const q = p.life / p.max; cx.globalAlpha = Math.sin(q * Math.PI) * .9;
        cx.drawImage(S[p.c], p.x - p.r * 2, p.y - p.r * 2, p.r * 4, p.r * 4);
      }
      for (let i = rings.length - 1; i >= 0; i--) {             // ripple of light
        const g = rings[i]; g.life += dt; const q = g.life / 1.3; if (q >= 1) { rings.splice(i, 1); continue; }
        cx.globalAlpha = (1 - q) * .5; cx.strokeStyle = 'rgba(255,205,215,1)'; cx.lineWidth = 1.2;
        cx.beginPath(); cx.arc(g.x, g.y, g.r * outC(q), 0, 6.283); cx.stroke();
      }
      cx.globalAlpha = 1;
    }
  };
})();

/* ---------- 6. Composition, interaction, main loop ---------- */
const now = () => performance.now();
let focus = null, focusAmt = 0;

// [type, x, y, size, palette, rotation, squash]  — listed back-to-front (draw order)
const FLOWERS = [
  ['bud',   175, 345, 72, 'crimson',  -38], ['bud',   642, 300, 76, 'burgundy', 34],
  ['bud',   300, 150, 62, 'rose',     -14], ['bud',   498, 112, 68, 'crimson',  10],
  ['small', 186, 520, 46, 'blush',     10], ['small', 612, 508, 48, 'rose',     -8],
  ['small', 226, 222, 44, 'rose',      -6], ['small', 588, 204, 42, 'blush',     8],
  ['small', 400, 640, 44, 'rose',       6],
  ['lily',  262, 348, 100,'rose',     -24, .86], ['lily',  540, 352, 102,'burgundy', 22, .86],
  ['lily',  400, 262, 112,'crimson',   -4, .88], ['lily',  334, 506, 90, 'blush',   -14, .84],
  ['lily',  472, 498, 92, 'crimson',   14, .84], ['small', 402, 404, 40, 'blush',     0]
];
const LEAF_ONLY = [[150, 640, -1], [650, 625, 1], [232, 705, -1], [568, 690, 1], [96, 470, -1], [704, 430, 1]];

const stems = [], leaves = [], flowers = [];
let rank = 0;
LEAF_ONLY.forEach(([x, y, sd]) => {                      // sweeping foliage that frames the bouquet
  const s = new Stem(x, y, 3.2, 1.0 + rank++ * .14, 1.2); stems.push(s);
  leaves.push(new Leaf(s, 1, 0, R(105, 135), 0, R(.9, 1.2)));
  leaves.push(new Leaf(s, .55, -sd, R(70, 90), 48, 1));
});
const prio = { bud: 0, small: 1, lily: 2 };
[...FLOWERS.keys()].sort((a, b) => prio[FLOWERS[a][0]] - prio[FLOWERS[b][0]]).forEach(i => {
  const [type, x, y, L, pal, rot, sq] = FLOWERS[i];
  const s = new Stem(x, y, type === 'lily' ? 5 : 3.3, 1.0 + rank++ * .14, type === 'lily' ? 1 : 1.3); stems.push(s);
  if (type !== 'bud' || rnd() < .6) leaves.push(new Leaf(s, R(.36, .56), rnd() < .5 ? -1 : 1, R(62, 92), R(36, 58), R(.8, 1.1)));
  if (type === 'lily') leaves.push(new Leaf(s, R(.62, .74), rnd() < .5 ? -1 : 1, R(55, 75), R(30, 48), .9));
  const bd = type === 'lily' ? 4.4 : 3.2;
  flowers[i] = new Flower({ type, L, pal, rot, sq }, s, s.t0 + s.dur * .85, bd);
});
flowers.forEach(f => { f.g.parentNode.appendChild(f.g); });   // keep back-to-front DOM order
const T_END = Math.max(...flowers.map(f => f.b0 + f.bd));

// Pointer: parallax + hover tilt (mouse and touch share Pointer Events)
addEventListener('pointermove', e => {
  P_T.x = e.clientX / innerWidth * 2 - 1; P_T.y = e.clientY / innerHeight * 2 - 1;
  flowers.forEach(f => { if (f.hovered) f.tt = clamp((e.clientX - f.sx) / (f.sr || 1), -1, 1) * 10; });
});
addEventListener('pointerleave', () => { P_T.x = P_T.y = 0; });

// Message (editable in CONFIG)
const m1 = document.getElementById('m1'), m2 = document.getElementById('m2');
m1.textContent = CONFIG.message; m2.textContent = CONFIG.hint;
let shown1 = false, shown2 = false;

// Main loop
let t0 = now(), last = t0;
function frame() {
  const n = now(), dt = Math.min(.05, (n - last) / 1000); last = n;
  const t = (n - t0) / 1000;
  P.x += (P_T.x - P.x) * Math.min(1, dt * 1.6); P.y += (P_T.y - P.y) * Math.min(1, dt * 1.6);
  root.setAttribute('transform', `translate(${f2(P.x * -8)} ${f2(P.y * -5)})`);
  if (focus && n > focus.until) focus = null;
  focusAmt += ((focus ? 1 : 0) - focusAmt) * Math.min(1, dt * 4);
  const m = svg.getScreenCTM();
  stems.forEach(s => s.update(t));
  leaves.forEach(l => l.update(t));
  flowers.forEach(f => {
    if (m) { f.sx = m.a * (f.stem.ex - P.x * 8) + m.e; f.sy = m.d * (f.stem.ey - P.y * 5) + m.f; f.sr = m.a * f.L * .9; }
    f.update(t, dt);
  });
  FX.draw(t, dt, ease(seg(t, .2, 2.5)));
  if (!shown1 && t > T_END + .4) { shown1 = true; m1.classList.add('on'); }
  if (!shown2 && t > T_END + 3.4) { shown2 = true; m2.classList.add('on'); }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
