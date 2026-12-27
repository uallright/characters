/* Puntey: one canvas rig, two worlds. World 0 = black (struggling), 1 = white (good mood).
   Local units: origin between the feet, y up is negative, about 450 units tall. */
const TAU = Math.PI * 2;
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;
const ease = t => { t = clamp(t); return t * t * (3 - 2 * t); };
function rng(seed) { let s = seed >>> 0; return () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
const mix = (a, b, t) => { const A = hex(a), B = hex(b); return '#' + A.map((v, i) => Math.round(lerp(v, B[i], t)).toString(16).padStart(2, '0')).join(''); };

/* ---------- character definition: change these and it stops being Puntey ---------- */
const LOOK = { // [black world, white world]
  skin: ['#B8754F', '#B8754F'], skinSh: ['#8C5233', '#9C5F3D'], cheek: ['#D0805E', '#D0805E'],
  sweater: ['#EDB23E', '#EDB23E'], sweaterSh: ['#B67A1C', '#D0922A'], cuff: ['#C98C24', '#D3962A'],
  jeans: ['#5668A6', '#3C4A78'], shoe: ['#75609A', '#33203F'],
  thread: ['#A994E6', '#3D284B'], edge: ['#2C2148', '#FFFFFF'], scalp: ['#4A3A78', '#24152E'], ink: ['#1C1226', '#231B2E'],
};
const look = w => Object.fromEntries(Object.entries(LOOK).map(([k, v]) => [k, mix(v[0], v[1], w)]));

const MOODS = { // eye: 0 closed, 1 open. brow: + worried, - angry. smile: -1..1
  calm:     { eye: 0,   white: 0, brow: 0,   lift: 0,  smile: 1,   wob: 0, open: 0,   tear: 0, tangle: 0,    pose: 'stand', world: 1 },
  happy:    { eye: 1,   white: 0, brow: 0,   lift: 4,  smile: 1.3, wob: 0, open: .7,  tear: 0, tangle: 0,    pose: 'open',  world: 1 },
  relieved: { eye: 0,   white: 0, brow: .5,  lift: 3,  smile: .9,  wob: 0, open: 0,   tear: 0, tangle: .08,  pose: 'chest', world: 1 },
  proud:    { eye: 1,   white: 0, brow: 0,   lift: 2,  smile: 1.1, wob: 0, open: 0,   tear: 0, tangle: 0,    pose: 'hips',  world: 1 },
  neutral:  { eye: 1,   white: 0, brow: 0,   lift: 0,  smile: 0,   wob: 0, open: 0,   tear: 0, tangle: .15,  pose: 'stand', world: 0 },
  hopeful:  { eye: 1,   white: 0, brow: 0,   lift: 4,  smile: .6,  wob: 0, open: 0,   tear: 0, tangle: .04,  pose: 'stand', world: 1 }, // a tiny, waiting smile
  letdown:  { eye: .85, white: 0, brow: .8,  lift: 0,  smile: -.35, wob: 0, open: 0,  tear: 0, tangle: .55,  pose: 'drop',  world: 0 }, // quiet disappointment, no tears
  asleep:   { eye: 0,   white: 0, brow: 0,   lift: 0,  smile: .25, wob: 0, open: 0,   tear: 0, tangle: .06,  pose: 'stand', world: 1 },
  blow:     { eye: 0,   white: 0, brow: .3,  lift: 3,  smile: -.1, wob: 0, open: .42, tear: 0, tangle: .4,   pose: 'chest', world: 0 }, // blowing out a candle
  thinking: { eye: 1,   white: 0, brow: .4,  lift: 3,  smile: -.3, wob: 0, open: 0,   tear: 0, tangle: .35,  pose: 'think', world: 0, lookX: .7, lookY: -1 },
  worried:  { eye: 1,   white: 0, brow: 1,   lift: 2,  smile: -.7, wob: .3, open: 0,  tear: 0, tangle: .5,   pose: 'hug',   world: 0 },
  anxious:  { eye: 1,   white: 0, brow: 1.1, lift: 2,  smile: 0,   wob: 1, open: 0,   tear: 0, tangle: .85,  pose: 'hug',   world: 0 },
  panic:    { eye: 1.1, white: 1, brow: 1.3, lift: 7,  smile: -.6, wob: .4, open: .8, tear: 0, tangle: 1,    pose: 'head',  world: 0 },
  sad:      { eye: .8,  white: 0, brow: 1.2, lift: 0,  smile: -1,  wob: 0, open: 0,   tear: 1, tangle: .6,   pose: 'drop',  world: 0 },
  angry:    { eye: .9,  white: 0, brow: -1.2, lift: -3, smile: -.8, wob: 0, open: 0,  tear: 0, tangle: .7,   pose: 'stand', world: 0 },
  tired:    { eye: .4,  white: 0, brow: .6,  lift: -2, smile: -.4, wob: 0, open: 0,   tear: 0, tangle: .45,  pose: 'drop',  world: 0 },
};
// [elbow pull x,y, hand x,y] for the left side of the picture then the right side; tilt and bow of head
const POSES = {
  stand:  { l: [-100, -160, -97, -80],  r: [100, -160, 97, -80] },
  drop:   { l: [-84, -140, -82, -72],   r: [84, -140, 82, -72], bow: 9, tilt: -.05 },
  hug:    { l: [-128, -130, -36, -150], r: [128, -130, 36, -150], bow: 3 },
  chest:  { l: [-100, -160, -97, -80],  r: [128, -120, 14, -172], tilt: .04 },
  hips:   { l: [-150, -165, -76, -112], r: [150, -165, 76, -112] },
  think:  { l: [-122, -110, 10, -138],  r: [124, -130, 40, -240], tilt: .07 },
  phone:  { l: [-124, -120, -24, -158], r: [124, -120, 24, -158], bow: 8, held: 'phone' },
  note:   { l: [-124, -120, -32, -158], r: [124, -120, 32, -158], bow: 6, held: 'note' },
  sketch: { l: [-130, -110, -58, -150], r: [130, -130, 30, -176], bow: 7, held: 'sketch' },
  head:   { l: [-176, -190, -88, -318], r: [176, -190, 88, -318], bow: 4 },
  open:   { l: [-120, -200, -158, -232], r: [120, -200, 158, -232] },
  cheer:  { l: [-150, -230, -128, -352], r: [150, -230, 128, -352] },
  wave:   { l: [-100, -160, -97, -80],  r: [150, -190, 138, -322], tilt: .05 },
  reach:  { l: [-100, -160, -97, -80],  r: [110, -190, 168, -212] },
  match:  { l: [-100, -160, -97, -80],  r: [116, -150, 150, -206], held: 'match' }, // holding a lit match out to the side
  cup:    { l: [-124, -112, -30, -150], r: [124, -112, 30, -150], bow: 4, held: 'cupcake' }, // a cupcake in both hands
  mug:    { l: [-100, -160, -97, -80],  r: [126, -120, 34, -186], held: 'mug' },
  palms:  { l: [-124, -112, -74, -146], r: [124, -112, 74, -146], bow: 10 }, // looking down at empty hands
  comb:   { l: [-100, -160, -97, -80],  r: [170, -220, 84, -346], tilt: -.06 },
};

// Puntey has no gender and no fixed age. 'any' is the usual look; the others are for stories that need a life stage.
const AGES = { any: { leg: 0, stoop: 0, grey: 0, k: 1 }, young: { leg: -6, stoop: 0, grey: 0, k: .74 }, adult: { leg: 62, stoop: 0, grey: 0, k: 1 }, older: { leg: 50, stoop: 14, grey: .75, k: 1 } };
const RED = w => mix('#E0524B', '#C23B33', w); // the one colour that means something matters; use it sparingly
const HAIR_N = 1500;
const HAIR = (() => { // the same thread described twice: neat and tangled
  const r = rng(11), neat = [], wild = []; let a = 0;
  const knots = []; for (let i = 0; i < 74; i++) { a += (1.5 + r() * 1.7) * (r() < .16 ? -1 : 1); const k = .3 + .95 * r(); knots.push([190 * k * Math.cos(a), -400 + 112 * k * Math.sin(a)]); }
  for (let i = 0; i < HAIR_N; i++) {
    const t = i / (HAIR_N - 1);
    const in2 = t < .4; const q = in2 ? t / .4 : (t - .4) / .6;
    const th = in2 ? (330 - 120 * q) * Math.PI / 180 : (188 + 164 * q) * Math.PI / 180, ph = TAU * (in2 ? 6 : 10) * q;
    const R = in2 ? 66 : 88, l = in2 ? 16 : 19;
    neat.push([R * Math.cos(th) + l * Math.cos(ph + th), -322 + (in2 ? 60 : 82) * Math.sin(th) + l * Math.sin(ph + th)]);
    const f = t * (knots.length - 3), k = Math.floor(f), u = f - k, b = [(1 - u) ** 2 / 2, (-2 * u * u + 2 * u + 1) / 2, u * u / 2];
    wild.push([0, 1].map(d => knots[k][d] * b[0] + knots[k + 1][d] * b[1] + knots[k + 2][d] * b[2]));
  }
  return { neat, wild };
})();

function blobShadow(c, x, y, rx, ry, color, alpha) {
  c.save(); c.translate(x, y); c.scale(rx, ry); const g = c.createRadialGradient(0, 0, 0, 0, 0, 1);
  const [r, gg, b] = hex(color); g.addColorStop(0, `rgba(${r},${gg},${b},${alpha})`); g.addColorStop(.55, `rgba(${r},${gg},${b},${alpha * .55})`); g.addColorStop(1, `rgba(${r},${gg},${b},0)`);
  c.fillStyle = g; c.beginPath(); c.arc(0, 0, 1, 0, TAU); c.fill(); c.restore();
}
function stroke(c, pts, color, w) {
  if (pts.length < 2) return; c.strokeStyle = color; c.lineWidth = w; c.lineCap = c.lineJoin = 'round'; c.beginPath(); c.moveTo(...pts[0]);
  for (let i = 1; i < pts.length; i++) c.lineTo(...pts[i]); c.stroke();
}
function yarn(c, pts, color, edge, w) { // short overlapping runs, each with a darker edge
  const n = 27; for (let i = 0; i < pts.length - 1; i += n) { const seg = pts.slice(i, i + n + 2); c.lineCap = 'butt'; stroke(c, seg, edge, w + 4); stroke(c, pts.slice(Math.max(0, i - 1), i + n + 3), color, w); }
}
function shaded(c, path, base, shade, dx, dy) { // form shadow: the same shape, lit from the upper left
  c.fillStyle = shade; c.fill(path); c.save(); c.clip(path); c.translate(dx, dy); c.fillStyle = base; c.fill(path); c.restore();
}
const ell = (x, y, rx, ry) => { const p = new Path2D(); p.ellipse(x, y, rx, ry, 0, 0, TAU); return p; };

function resolve(s) { // scene state -> numbers that can be blended
  const m = MOODS[s.mood || 'neutral']; if (!m) throw Error('Unknown mood: ' + s.mood);
  const pn = s.pose || m.pose, p = POSES[pn]; if (!p) throw Error('Unknown pose: ' + pn);
  return { eye: m.eye, white: m.white, brow: m.brow, lift: m.lift, smile: m.smile, wob: m.wob, open: m.open, tear: m.tear,
    lookX: s.lookX ?? m.lookX ?? 0, lookY: s.lookY ?? m.lookY ?? (pn === 'phone' || pn === 'note' || pn === 'sketch' ? .8 : 0),
    tangle: s.tangle ?? m.tangle, typing: !!s.typing, l: p.l, r: p.r, tilt: s.tilt ?? (p.tilt || 0), pj: s.pj ?? 0, lying: s.lying ?? 0, lit: s.lit ?? 1, bow: p.bow || 0, sit: s.sit ? 1 : 0, floor: s.sit && s.floor ? 1 : 0, walk: s.run ? 1.7 : s.walk ? 1 : 0, held: p.held || null,
    x: s.x ?? .5, scale: s.scale ?? 1, age: AGES[s.age || 'any'] ? (s.age || 'any') : (() => { throw Error('Unknown age: ' + s.age); })(), cane: !!s.cane, cap: !!s.cap, glyphs: s.glyphs, glyphAt: s.glyphAt, glyphOver: s.glyphOver, shoes: s.shoes || 0, shoeSize: s.shoeSize ?? 1, shoeWrap: s.shoeWrap ?? 0 };
}
function blend(a, b, t) {
  const o = {}; for (const k in a) o[k] = Array.isArray(a[k]) ? a[k].map((v, i) => lerp(v, b[k][i], t)) : typeof a[k] === 'number' ? lerp(a[k], b[k], t) : (t < .12 ? a[k] : t > .88 ? b[k] : a[k] === b[k] ? a[k] : null); return o;
}

const shoeCol = w => ({ upper: mix('#C9C3D8', '#FFFFFF', w), line: mix('#7F7894', '#8D879B', w), sole: mix('#EEEAF3', '#E4E0EA', w), stripe: mix('#9C86D8', '#5B4670', w), dirt: mix('#5E5548', '#B5A58A', w) });
function sneakerFront(c, x, y, k, w) { // a sneaker seen from the front, on Puntey's foot
  const S = shoeCol(w); c.save(); c.translate(x, y); c.scale(k, k);
  const up = new Path2D('M-30 4 Q-32 -22 0 -26 Q32 -22 30 4 Z'); c.fillStyle = S.upper; c.fill(up); c.strokeStyle = S.line; c.lineWidth = 3; c.stroke(up);
  c.fillStyle = S.sole; c.beginPath(); c.roundRect(-34, -2, 68, 12, 6); c.fill(); c.stroke();
  for (let i = 0; i < 3; i++) stroke(c, [[-9, -19 + i * 6], [9, -17 + i * 6]], S.stripe, 3); c.restore(); }
function sneakerSide(c, x, k, w, p, t) { // a sneaker seen from the side, sitting on the floor; origin at its heel on the floor
  const S = shoeCol(w); c.save(); c.translate(x, 0); c.scale(k, k);
  const up = new Path2D('M0 -14 L2 -56 Q6 -66 20 -64 L44 -58 Q60 -40 86 -36 Q112 -32 116 -16 L116 -14 Z');
  c.fillStyle = S.upper; c.fill(up); c.strokeStyle = S.line; c.lineWidth = 3.5; c.stroke(up);
  c.fillStyle = S.sole; c.beginPath(); c.roundRect(-4, -16, 124, 16, 7); c.fill(); c.stroke();
  stroke(c, [[16, -30], [60, -46]], S.stripe, 5); for (let i = 0; i < 3; i++) stroke(c, [[48 + i * 10, -52 + i * 4], [56 + i * 10, -44 + i * 4]], S.line, 3);
  if (p.worn) { c.globalAlpha = .7; c.fillStyle = S.dirt; c.fill(ell(96, -14, 16, 5)); c.fill(ell(24, -12, 12, 4)); c.globalAlpha = 1; stroke(c, [[58, -50], [70, -76], [64, -86]], S.line, 3); }
  c.restore(); }
function rainbowHeart(c, x, y, r) { // a small pride heart: six stripes inside a heart shape
  const h = new Path2D(); h.moveTo(x, y + r * .9); h.bezierCurveTo(x - r * 1.5, y - r * .1, x - r * .9, y - r * 1.25, x, y - r * .5); h.bezierCurveTo(x + r * .9, y - r * 1.25, x + r * 1.5, y - r * .1, x, y + r * .9); h.closePath();
  const cols = ['#E8504B', '#F2994A', '#F2D04A', '#5FBF73', '#4A8FE0', '#8E62C9']; c.save(); c.clip(h); cols.forEach((col, i) => { c.fillStyle = col; c.fillRect(x - r * 1.6, y - r * 1.0 + i * r * 1.9 / 6, r * 3.2, r * 1.9 / 6 + 1); }); c.restore(); }
function drawPuntey(c, s, w, t, override) {
  const L = { ...look(w), ...(override || {}) }, T = clamp(s.tangle), G = AGES[s.age] || AGES.any;
  if (G.grey) { L.thread = mix(L.thread, mix('#D2CED9', '#7B7686', w), G.grey); L.scalp = mix(L.scalp, mix('#6E6A78', '#4F4A58', w), G.grey * .6); }
  if (s.pj > .01) { L.sweater = mix(L.sweater, mix('#8E88A6', '#D9D3EA', w), s.pj); L.sweaterSh = mix(L.sweaterSh, mix('#6F6988', '#C0B8D8', w), s.pj); L.cuff = mix(L.cuff, mix('#7A7494', '#C9C1DF', w), s.pj); L.jeans = mix(L.jeans, mix('#6F6988', '#B9B0D4', w), s.pj); } // pyjamas, for waking up
  s = { ...s, bow: s.bow + G.stoop, tilt: s.tilt - G.stoop * .004 };
  const breathe = Math.sin(t * (2 + T * 3)) * (1.2 + T * 1.4), shake = T > .8 ? Math.sin(t * 47) * (T - .8) * 8 : 0;
  const sit = s.sit * 34 + (s.floor || 0) * 92, wf = 7 + Math.max(0, s.walk - 1) * 6, bounce = s.walk * Math.abs(Math.sin(t * wf)) * 7;
  // cast shadow: soft pool plus a longer shape falling away from the light
  if (!s.noShadow) { blobShadow(c, 34, 2, 180, 22, '#000000', lerp(.95, .30, w)); blobShadow(c, 6, 0, 104, 13, '#000000', lerp(.95, .42, w)); }
  c.save(); c.translate(shake, 0);

  const bodyY = sit - bounce - G.leg * (1 - s.sit * .5), hx = shake * .5;
  // the loose end: a small curl when calm; past half tangled it falls and coils round Puntey, longer and longer
  const wrap = ease((T - .5) / .4), sway = q => Math.sin(t * 1.7 + q * 9) * (2 + 2 * T), curl = [], coil = [];
  for (let i = 0; i < 40; i++) { const q = i / 39; curl.push([86 + 13 * Math.sin(q * 7) + sway(q) * .5, -330 + 66 * q + bodyY, 1]); }
  if (wrap > .01) {
    const bz = (a, b, d, e, k) => (1 - k) ** 3 * a + 3 * (1 - k) ** 2 * k * b + 3 * (1 - k) * k * k * d + k ** 3 * e, N = 300, TURN = 2.5;
    for (let i = 0; i < N * wrap; i++) {
      const q = i / (N - 1); let x, y, z = 1;
      if (q < .16) { const k = q / .16; x = bz(58, 222, 146, 146, k); y = bz(-404, -410, -290, -222, k) + bodyY; }
      else if (q < .86) { const k = (q - .16) / .7, an = k * TAU * TURN, rr = lerp(146, 116, k); x = rr * Math.cos(an); y = lerp(-222, -72, k) + 17 * Math.sin(an) + bodyY; z = Math.sin(an); }
      else { const k = (q - .86) / .14; x = bz(-116, -116, -128, -214, k); y = bz(-72 + bodyY, -30, 8, 0, k) + 5 * Math.sin(k * 8) * k; }
      coil.push([x + sway(q) * clamp((1 - q) * 5), y, z]);
    }
  }
  const tailPart = front => { let seg = []; const go = () => { if (seg.length > 1) { if (w < .5) stroke(c, seg, L.edge, 10.5); stroke(c, seg, L.thread, 6.5); } seg = []; };
    for (const p of coil) { if ((p[2] >= -.02) === front) seg.push(p); else { if (seg.length) seg.push(p); go(); seg = [p].filter(() => false); } } go(); };

  const hair = HAIR.neat.map((p, i) => { const q = i / HAIR_N, k = ease(clamp(T * 1.25 - .25 * q)), b = HAIR.wild[i]; const grow = lerp(.75, 1, T);
    return [lerp(p[0], b[0] * grow, k) + Math.sin(t * 2.1 + i * .025) * (1 + 4 * T * k), lerp(p[1], -394 + (b[1] + 402) * grow, k) + Math.cos(t * 1.8 + i * .022) * (.8 + 3 * T * k)]; });

  const headAt = fn => { c.save(); c.translate(hx, bodyY + s.bow + breathe * .6); c.translate(0, -236); c.rotate(s.tilt + Math.sin(t * 1.3) * .012); c.translate(0, 236); fn(); c.restore(); };
  headAt(() => { yarn(c, hair, L.thread, w > .5 ? L.thread : L.edge, 5.5); });
  tailPart(false);

  // the thread reaching out into the room: to a door handle, another person's hand, a pen, a phone
  for (const r of s.reachPts || []) {
    const a = [58 + hx, -398 + bodyY + s.bow], b = [r.x, r.y], dx = b[0] - a[0], dy = b[1] - a[1], len = Math.hypot(dx, dy), pts = [];
    const mid = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2 + r.sag * len * .5];
    for (let i = 0; i <= 80 * r.draw; i++) { const q = i / 80, sw = Math.sin(t * 1.6 + q * 7) * 5 * (1 - r.sag) * q * (1 - q) * 4;
      pts.push([(1 - q) ** 2 * a[0] + 2 * (1 - q) * q * mid[0] + q * q * b[0] + sw * dy / (len || 1), (1 - q) ** 2 * a[1] + 2 * (1 - q) * q * mid[1] + q * q * b[1] - sw * dx / (len || 1)]); }
    const col = r.red ? RED(w) : L.thread; if (w < .5 && !r.red) stroke(c, pts, L.edge, 10); stroke(c, pts, col, 6.5);
    if (r.draw >= .999 && r.knot) { c.fillStyle = col; c.fill(ell(b[0], b[1], 9, 9)); }
  }

  // legs
  const sw = s.walk * Math.sin(t * wf) * 26;
  for (const d of [-1, 1]) {
    const fl = s.floor || 0, fx = d * 30 + (sit ? d * 10 * s.sit : 0) + d * 74 * fl, lift = s.walk * Math.max(0, Math.sin(t * wf + (d > 0 ? 0 : Math.PI))) * 16, ox = d * sw * .5;
    stroke(c, [[d * 28, -92 + bodyY], [fx + ox, -16 - lift + fl * 22]], L.jeans, 34);
    const on = s.shoes >= 2 || (s.shoes >= 1 && d < 0), sx = fx + d * (5 + 14 * fl) + ox, sy = -5 - lift + fl * 10;
    if (!on) { const sh = ell(sx, sy, 30, 14); c.fillStyle = L.shoe; c.fill(sh); }
    else sneakerFront(c, sx, sy, s.shoeSize, w);
    if (s.shoeWrap > .02) { const n = Math.ceil(4 * s.shoeWrap); for (let i = 0; i < n; i++) { const yy = sy - 12 - i * 13 * s.shoeSize, rr = (32 + i * 2) * Math.max(1, s.shoeSize * .9);
      const e = new Path2D(); e.ellipse(sx, yy, rr, 9, d * .12 + i * .1, 0, TAU); if (w < .5) { c.strokeStyle = L.edge; c.lineWidth = 9.5; c.stroke(e); } c.strokeStyle = L.thread; c.lineWidth = 6; c.stroke(e); } }
  }
  // sweater
  c.save(); c.translate(0, bodyY);
  const b = new Path2D(`M-64 ${-220 + breathe * .4} Q0 -250 64 ${-220 + breathe * .4} Q${88 + breathe} -150 88 -80 Q0 -58 -88 -80 Q${-88 - breathe} -150 -64 ${-220 + breathe * .4} Z`);
  shaded(c, b, L.sweater, L.sweaterSh, -16, -6);
  c.fillStyle = L.cuff; c.fill(new Path2D('M-88 -94 Q0 -72 88 -94 L88 -76 Q0 -54 -88 -76 Z'));
  c.save(); c.clip(b); blobShadow(c, 8, -214, 92, 34, override ? '#000000' : '#5A3508', override ? .25 : .55); c.restore(); // shadow under the chin
  c.restore();

  // head
  headAt(() => {
    c.fillStyle = L.cuff; c.fill(new Path2D('M-34 -240 Q0 -222 34 -240 L40 -216 Q0 -196 -40 -216 Z'));
    for (const d of [-1, 1]) { c.fillStyle = L.skinSh; c.fill(ell(d * 84, -308, 16, 20)); }
    const h = ell(0, -314, 86, 80); shaded(c, h, L.skin, L.skinSh, -11, -8);
    if (!override) { c.globalAlpha = .75; c.fillStyle = L.cheek; c.fill(ell(-54, -284, 15, 9)); c.fill(ell(54, -284, 15, 9)); c.globalAlpha = 1; }
    const arch = new Path2D('M-230 -620 L230 -620 L230 -262 L92 -290 Q70 -352 0 -354 Q-70 -352 -92 -290 L-230 -262 Z');
    c.save(); c.clip(h); c.fillStyle = L.scalp; c.fill(new Path2D('M-120 -420 L120 -420 L120 -318 L84 -318 Q62 -351 0 -353 Q-62 -351 -84 -318 L-120 -318 Z')); c.restore();
    face(c, s, L, t);
    c.save(); c.clip(arch); yarn(c, hair, L.thread, w > .5 ? L.scalp : L.edge, 5.5); c.restore();
    if (s.cap) { const R = RED(w), dk = mix('#8E2E29', '#93302A', w), cap = new Path2D('M-92 -338 Q-90 -430 0 -436 Q90 -430 92 -338 Q0 -356 -92 -338 Z'); shaded(c, cap, R, dk, -10, -6);
      c.fillStyle = dk; c.fill(new Path2D('M40 -346 Q120 -352 148 -334 Q110 -322 40 -334 Z')); c.fillStyle = R; c.fill(ell(0, -436, 10, 7)); }
  });
  if (wrap < 1) { c.globalAlpha = 1 - wrap; stroke(c, curl, L.thread, 6); c.globalAlpha = 1; }

  // arms, always over the body
  let hand = null;
  for (const [arm, d] of [[s.l, -1], [s.r, 1]]) {
    const wob = Math.sin(t * 2 + d) * 1.5, A = [d * 60, -198 + bodyY], C = [arm[0], arm[1] + bodyY], H = [arm[2], Math.min(arm[3] + bodyY + wob, lerp(0, -84, s.sit))];
    const curve = new Path2D(); curve.moveTo(...A); curve.quadraticCurveTo(...C, ...H);
    c.lineCap = 'round'; c.strokeStyle = L.sweaterSh; c.lineWidth = 45; c.stroke(curve); c.save(); c.translate(-3, -2); c.strokeStyle = L.sweater; c.lineWidth = 37; c.stroke(curve); c.restore();
    const ang = Math.atan2(H[1] - C[1], H[0] - C[0]), px = H[0] + Math.cos(ang) * 20, py = H[1] + Math.sin(ang) * 20;
    shaded(c, ell(px, py, 18, 18), L.skin, L.skinSh, -4, -3);
    if (d > 0) hand = [px, py];
  }
  if (s.cane && hand) { const cn = mix('#6A4A34', '#5B3E2A', w); stroke(c, [[hand[0] + 4, hand[1] - 6], [hand[0] + 22, -6]], cn, 11); const hk = new Path2D(); hk.arc(hand[0] - 14, hand[1] - 8, 18, Math.PI, 0); c.strokeStyle = cn; c.lineWidth = 11; c.stroke(hk); }
  tailPart(true);
  (s.glyphs || []).forEach((g, i, all) => { const a0 = (s.glyphAt ?? 0), span = (s.glyphOver ?? .8), ti = a0 + span * i / Math.max(1, all.length), k = ease(clamp(((s.lt ?? 1) - ti) / .07)); if (k <= 0) return;
    const SL = [[-2.25, 1], [-.85, 1], [-1.6, 1.12], [-2.75, .95], [-.35, .95], [-1.95, 1.28], [-1.2, 1.28], [-3.05, 1.18], [-.05, 1.18], [-2.5, 1.45], [-.65, 1.45], [-1.58, 1.5]][i % 12], ang = SL[0], rad = 205 * SL[1];
    const hx2 = Math.cos(ang) * rad * 1.55, hy2 = -385 + bodyY + Math.sin(ang) * rad * .52 + Math.sin(t * 1.4 + i) * 6;
    const col = L.thread, cw = 6; const line = (pts) => { if (w < .5) stroke(c, pts, L.edge, cw + 4); stroke(c, pts, col, cw); };
    const tie = []; for (let j = 0; j <= 20; j++) { const q = j / 20 * k; tie.push([lerp(Math.cos(ang) * 90, hx2, q) + Math.sin(q * 9 + t) * 6, lerp(-400 + bodyY + Math.sin(ang) * 60, hy2, q)]); } line(tie);
    c.save(); c.translate(hx2, hy2); const sc2 = k * 1.25 * (1 + .06 * Math.sin(t * 3 + i)); c.scale(sc2, sc2); c.rotate(Math.sin(t * 1.1 + i) * .08);
    const arc = (cx2, cy2, r, a, b) => { const pts = []; for (let j = 0; j <= 24; j++) { const u = a + (b - a) * j / 24; pts.push([cx2 + Math.cos(u) * r, cy2 + Math.sin(u) * r]); } return pts; };
    if (g === '?') { line([...arc(0, -22, 22, Math.PI * 1.05, Math.PI * 2.35), [8, 4], [0, 14], [0, 22]]); c.fillStyle = col; c.fill(ell(0, 38, 6, 6)); }
    else if (g === '!') { line([[0, -40], [0, 18]]); c.fillStyle = col; c.fill(ell(0, 36, 6, 6)); }
    else if (g === 'sad') { line(arc(0, 0, 36, 0, TAU)); c.fillStyle = col; c.fill(ell(-12, -8, 5, 6)); c.fill(ell(12, -8, 5, 6)); line(arc(0, 26, 16, Math.PI * 1.15, Math.PI * 1.85)); }
    else if (g === 'broken') { const hp = []; for (let j = 0; j <= 60; j++) { const u = j / 60 * TAU; hp.push([16 * Math.pow(Math.sin(u), 3) * 2.4, -(13 * Math.cos(u) - 5 * Math.cos(2 * u) - 2 * Math.cos(3 * u) - Math.cos(4 * u)) * 2.4]); } line(hp); line([[0, -26], [-8, -10], [8, 2], [-6, 18], [0, 40]]); }
    else { c.font = `italic 700 34px Inter, "DejaVu Sans", sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round'; if (w < .5) { c.strokeStyle = L.edge; c.lineWidth = 10; c.strokeText(g, 0, 0); } c.fillStyle = col; c.fillText(g, 0, 0); }
    c.restore(); });
  if (s.held === 'phone') { const y = -186 + bodyY; if (w < .9) blobShadow(c, 0, y - 60, 120, 96, '#9FD0FF', .34 * (1 - w)); c.fillStyle = '#15131C'; c.beginPath(); c.roundRect(-22, y - 34, 44, 72, 8); c.fill(); c.strokeStyle = mix('#8FC4F5', '#5A5666', w); c.lineWidth = 3; c.stroke(); c.fillStyle = '#5A5666'; c.beginPath(); c.arc(-11, y - 22, 4.5, 0, TAU); c.fill(); }
  if (s.held === 'sketch') { const y = -168 + bodyY; // an open sketchbook and a pencil
    c.fillStyle = '#F7F1E2'; c.beginPath(); c.moveTo(-84, y - 30); c.lineTo(0, y - 22); c.lineTo(84, y - 30); c.lineTo(84, y + 34); c.lineTo(0, y + 42); c.lineTo(-84, y + 34); c.closePath(); c.fill(); c.strokeStyle = '#B9A77C'; c.lineWidth = 3; c.stroke(); stroke(c, [[0, y - 22], [0, y + 42]], '#B9A77C', 3);
    const dd = []; for (let i = 0; i <= 30; i++) { const q = i / 30; dd.push([-70 + q * 56, y - 4 + Math.sin(q * 12 + t * .6) * 8]); } stroke(c, dd, '#6E6280', 3); c.strokeStyle = '#6E6280'; c.lineWidth = 3; c.beginPath(); c.arc(40, y + 4, 14, 0, TAU); c.stroke();
    const px = 30 + Math.sin(t * 5) * 6; stroke(c, [[px, y - 6], [px + 34, y - 46]], '#E3A13B', 8); stroke(c, [[px, y - 6], [px + 6, y - 14]], '#3A3150', 6); }
  if (s.held === 'phone' && s.typing) { const y = -186 + bodyY; for (const d of [-1, 1]) { const ph = Math.sin(t * 22 + (d > 0 ? 1.6 : 0)); shaded(c, ell(d * 14, y - 6 + Math.max(0, ph) * 7, 9, 10), L.skin, L.skinSh, -2, -2); } }
  if (s.held === 'match' && hand) { const X = hand[0], Y = hand[1]; stroke(c, [[X, Y], [X + 26, Y - 34]], '#D9B98A', 5); flame(c, X + 27, Y - 34, .8, t, s.lit, .8); }
  if (s.held === 'cupcake') cupcakeAt(c, 0, -146 + bodyY, 1, t, {});
  if (s.held === 'mug') { const y = -206 + bodyY; c.fillStyle = mix('#8B7BC0', '#A08FD0', w); c.beginPath(); c.roundRect(-8, y - 24, 40, 42, 7); c.fill(); c.strokeStyle = mix('#8B7BC0', '#A08FD0', w); c.lineWidth = 6; c.beginPath(); c.arc(-9, y - 3, 10, 1.7, 4.6); c.stroke(); shaded(c, ell(30, y + 8, 15, 14), L.skin, L.skinSh, -3, -2); }
  if (s.held === 'note') { const y = -190 + bodyY; c.fillStyle = '#FFF6DC'; c.fillRect(-36, y - 28, 72, 54); for (let i = 0; i < 3; i++) stroke(c, [[-24, y - 14 + i * 13], [i == 2 ? 6 : 24, y - 14 + i * 13]], '#B9A77C', 3); }
  c.restore();
}

function face(c, s, L, t) {
  const blink = (t % 3.7) > 3.56 ? .1 : 1, e = s.eye * (s.eye > .2 ? blink : 1), y = -302;
  for (const d of [-1, 1]) {
    const x = d * 32;
    if (e < .2) { c.strokeStyle = L.ink; c.lineWidth = 6; c.lineCap = 'round'; c.beginPath(); c.moveTo(x - 11, y); c.quadraticCurveTo(x, y + 10, x + 11, y); c.stroke(); }
    else {
      if (s.white > .05) { c.fillStyle = '#FFF8EE'; c.fill(ell(x, y, 16 * s.white + 4, (18 * s.white + 4) * Math.min(1, e))); }
      const k = lerp(1, .62, s.white); c.fillStyle = L.ink; c.fill(ell(x + s.lookX * 6, y + s.lookY * 5, 8.5 * k, 11 * k * Math.min(1, e)));
      if (!s.white) { c.fillStyle = 'rgba(255,255,255,.85)'; c.fill(ell(x + s.lookX * 6 - 2.6, y + s.lookY * 5 - 4 * e, 2.4, 2.4 * Math.min(1, e))); }
    }
    const by = y - 24 - s.lift; if (Math.abs(s.brow) > .05 || s.lift) stroke(c, [[x - d * 12, by - s.brow * 5], [x + d * 12, by + s.brow * 5]], L.ink, 6);
    if (s.tear > .05) { const q = (t * .45 + (d > 0 ? .5 : 0)) % 1; c.globalAlpha = s.tear * (1 - q * .7); c.fillStyle = '#8FD3F4'; c.fill(ell(x + d * 4, y + 14 + q * 40, 5, 8)); c.globalAlpha = 1; }
  }
  const my = -272;
  if (s.open > .12) { const p = new Path2D(), o = s.open; if (s.smile > 0) { p.moveTo(-18, my - 4); p.quadraticCurveTo(0, my - 2, 18, my - 4); p.quadraticCurveTo(14, my + 22 * o, 0, my + 24 * o); p.quadraticCurveTo(-14, my + 22 * o, -18, my - 4); } else p.ellipse(0, my + 4, 12, 15 * o, 0, 0, TAU); c.fillStyle = '#4A1520'; c.fill(p); }
  else { const pts = []; for (let i = 0; i <= 24; i++) { const u = i / 12 - 1; pts.push([u * 18, my + s.smile * 9 * (1 - u * u) - (s.smile < 0 ? s.smile * -2 : 0) + s.wob * 5 * Math.sin(u * Math.PI * 1.6 + t * 3)]); } stroke(c, pts, L.ink, 6); }
}

/* ---------- background props: quiet greys, always drawn before Puntey ---------- */
const bgc = w => ({ line: mix('#4A4656', '#B9B5C2', w), fill: mix('#17151D', '#F1EFF4', w), fill2: mix('#24212C', '#E1DEE7', w), hot: mix('#6E6880', '#9893A6', w), light: mix('#F3D58A', '#FFD86B', w), alarm: mix('#E0524B', '#B9B5C2', w) });
function box(c, x, y, w, h, r, f, l) { c.beginPath(); c.roundRect(x, y, w, h, r); c.fillStyle = f; c.fill(); c.strokeStyle = l; c.lineWidth = 4; c.stroke(); }
function label(c, txt, x, y, size, color, weight = 600, max) { c.fillStyle = color; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = `${weight} ${size}px PunteyFont, Inter, "DejaVu Sans", sans-serif`; c.fillText(txt, x, y, max); }
const PROPS = { // origin on the floor line under the prop
  window(c, p, w, t) { const C = bgc(w); const nt = p.night ?? (w < .5); box(c, -80, -450, 160, 190, 6, nt ? '#101A33' : mix('#101A33', '#DDF1FB', w), C.line); c.save(); c.globalAlpha = 1; c.fillStyle = nt ? '#DCE3F2' : mix('#DCE3F2', '#FFC845', w); c.fill(ell(30, -400, 24, 24)); if (nt) { c.fillStyle = '#101A33'; c.fill(ell(40, -406, 20, 20)); } c.restore(); stroke(c, [[0, -450], [0, -260]], C.line, 4); stroke(c, [[-80, -355], [80, -355]], C.line, 4); },
  bed(c, p, w) { const C = bgc(w); box(c, -190, -150, 24, 150, 6, C.fill2, C.line); box(c, -180, -82, 370, 58, 10, C.fill2, C.line); box(c, -160, -112, 96, 36, 16, C.fill, C.line); box(c, -50, -100, 240, 66, 14, mix('#262B45', '#CFD6EE', w), C.line); },
  desk(c, p, w) { const C = bgc(w); box(c, -130, -128, 260, 16, 4, C.fill2, C.line); stroke(c, [[-114, -112], [-114, 0]], C.line, 8); stroke(c, [[114, -112], [114, 0]], C.line, 8); },
  lamp(c, p, w) { const C = bgc(w); blobShadow(c, 0, -250, 170, 170, '#F3C766', .34); stroke(c, [[0, 0], [0, -240]], C.line, 7); stroke(c, [[-34, 0], [34, 0]], C.line, 9); c.fillStyle = C.light; c.fill(new Path2D('M-26 -300 L26 -300 L50 -236 L-50 -236 Z')); },
  clock(c, p, w, t) { const C = bgc(w); if (p.time) { const mn = x => { const [h, m] = x.split(':').map(Number); return h * 60 + m; }, T0 = Array.isArray(p.time) ? lerp(mn(p.time[0]), mn(p.time[1]), p._mt ?? 1) : mn(p.time); c.fillStyle = C.fill; const e = ell(0, -390, 58, 58); c.fill(e); c.strokeStyle = C.line; c.lineWidth = 6; c.stroke(e); for (let i = 0; i < 12; i++) stroke(c, [[46 * Math.sin(i * TAU / 12), -390 - 46 * Math.cos(i * TAU / 12)], [50 * Math.sin(i * TAU / 12), -390 - 50 * Math.cos(i * TAU / 12)]], C.line, 4); for (const [l, v, wd] of [[24, T0 / 720 * TAU, 8], [40, T0 / 60 * TAU, 5]]) stroke(c, [[0, -390], [l * Math.sin(v), -390 - l * Math.cos(v)]], C.hot, wd); return; } c.fillStyle = C.fill; const e = ell(0, -390, 58, 58); c.fill(e); c.strokeStyle = C.line; c.lineWidth = 6; c.stroke(e); const sp = p.fast ? 3 : .1; for (const [l, v] of [[42, t * sp], [28, t * sp / 12 + 1]]) stroke(c, [[0, -390], [l * Math.sin(v), -390 - l * Math.cos(v)]], C.hot, 6); },
  alarm_clock(c, p, w) { const C = bgc(w); box(c, -64, -60, 128, 54, 8, C.fill, C.line); label(c, p.text || '3:00', 0, -32, 34, C.alarm, 700); },
  frame(c, p, w) { const C = bgc(w); c.save(); c.translate(0, -390); c.rotate((p.tilt ?? 6) * Math.PI / 180); box(c, -70, -52, 140, 104, 3, C.fill, C.hot); c.beginPath(); c.rect(-62, -44, 124, 88); c.clip(); c.fillStyle = C.line; c.fill(new Path2D('M-62 44 L-14 -10 L16 22 L36 2 L64 44 Z')); c.restore(); },
  door(c, p, w, t) { const C = bgc(w); box(c, -66, -330, 132, 330, 4, p.open ? mix('#F3D58A', '#FFF3C9', w) : C.fill, C.line); if (!p.open) { c.fillStyle = C.hot; c.fill(ell(42, -160, 8, 8)); }
    if (p.knock) { const k = (t * 1.6) % 1; if (k < .55) { c.globalAlpha = 1 - k / .55; for (let i = 0; i < 3; i++) { const a = new Path2D(); a.arc(-66, -190, 26 + i * 16 + k * 20, Math.PI * .75, Math.PI * 1.25); c.strokeStyle = mix('#D8D3E6', '#5A5368', w); c.lineWidth = 5; c.stroke(a); } c.globalAlpha = 1; } } },
  shoes(c, p, w, t) { // the pair by the door. grow/growTo: size; wrap 0-1: Puntey's thread coiled round them; worn: scuffed and used
    const g = p.grow ?? 1, L = look(w); sneakerSide(c, -128 * g * .5 - 6, g * .9, w, p, t); sneakerSide(c, -128 * g * .5 + 30 * g, g, w, p, t);
    const wr = p.wrap || 0; if (wr > .02) { const n = Math.ceil(6 * wr); for (let i = 0; i < n; i++) { const yy = -8 * g - i * (52 / 6) * g, e = new Path2D(); e.ellipse(-4 * g + Math.sin(i * 2.3) * 6 * g, yy, (86 - i * 5) * g, 7 * g + 3, Math.sin(i * 1.7) * .08, 0, TAU);
      if (w < .5) { c.strokeStyle = L.edge; c.lineWidth = 9.5; c.stroke(e); } c.strokeStyle = L.thread; c.lineWidth = 6; c.stroke(e); } } },
  heart(c, p, w, t) { const g = p.grow ?? 1, b = 1 + Math.sin(t * 4) * .04; c.save(); c.translate(0, (p.lift ?? -420) + Math.sin(t * 1.5) * 6); c.scale(g * b, g * b); if (w < .5) blobShadow(c, 0, 0, 90, 80, '#FFFFFF', .12); rainbowHeart(c, 0, 0, 34); c.restore(); },
  phone_down(c, p, w) { const C = bgc(w); c.fillStyle = '#15131C'; c.beginPath(); c.roundRect(-34, -14, 68, 14, 5); c.fill(); c.strokeStyle = C.line; c.lineWidth = 3; c.stroke(); },
  envelope(c, p, w) { const C = bgc(w); const e = new Path2D('M-46 -2 L46 -2 L46 -40 L-46 -40 Z'); c.fillStyle = mix('#D9D4E2', '#FFFDF6', w); c.fill(e); c.strokeStyle = C.line; c.lineWidth = 3.5; c.stroke(e); stroke(c, [[-46, -40], [0, -16], [46, -40]], C.line, 3.5); },
  card(c, p, w, t) { // a hand drawing on paper: two small figures with messy hair, side by side, and a line of handwriting
    c.save(); c.translate(0, -300); c.rotate((p.tilt ?? -3) * Math.PI / 180); const ink = mix('#3A3150', '#3D284B', w);
    c.fillStyle = mix('#E9E3D2', '#FFF8E8', w); c.beginPath(); c.roundRect(-150, -120, 300, 240, 6); c.fill(); c.strokeStyle = mix('#8C8576', '#CFC6B0', w); c.lineWidth = 3; c.stroke();
    const r = rng(p.seed || 4); for (const fx of [-52, 52]) { // head, scribbled hair, body
      c.strokeStyle = ink; c.lineWidth = 3.5; c.beginPath(); c.arc(fx, -30, 26, 0, TAU); c.stroke(); stroke(c, [[fx - 26, 60], [fx - 22, 4], [fx + 22, 4], [fx + 26, 60]], ink, 3.5);
      c.beginPath(); for (let i = 0; i <= 120; i++) { const q = i / 120, a = q * TAU * 7, X = fx - 26 + 52 * q + Math.cos(a) * (8 + r() * 4), Y = -60 - Math.abs(Math.sin(q * Math.PI)) * 8 + Math.sin(a) * (8 + r() * 5); i ? c.lineTo(X, Y) : c.moveTo(X, Y); } c.strokeStyle = mix('#9C86D8', '#5B4670', w); c.lineWidth = 2.5; c.stroke();
      stroke(c, [[fx - 9, -28], [fx - 9, -26]], ink, 4); stroke(c, [[fx + 9, -28], [fx + 9, -26]], ink, 4); const m = new Path2D(); m.arc(fx, -22, 9, .3, Math.PI - .3); c.strokeStyle = ink; c.lineWidth = 3; c.stroke(m); }
    stroke(c, [[-26, 34], [26, 34]], ink, 3.5); // holding hands
    if (p.heart) rainbowHeart(c, 0, -78, 16);
    if (p.text !== '') { c.fillStyle = ink; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = `italic 600 30px "Comic Neue", "Patrick Hand", "Segoe Print", cursive, sans-serif`; c.fillText(p.text || 'Miss you.', 0, 92); }
    c.restore(); },
  chair(c, p, w, t) { const C = bgc(w); if (p.wrap) { PROPS.chair(c, { ...p, wrap: 0 }, w, t); const L = look(w), n = Math.round(5 * p.wrap); for (let i = 0; i < n; i++) { const e = new Path2D(), y = -188 + i * 34; e.moveTo(-96 - (i % 2) * 14, y - 6); e.bezierCurveTo(-60, y + 30, 60, y + 26, 98 + ((i + 1) % 2) * 16, y - 14); e.bezierCurveTo(116, y - 36, 84, y - 34, 78, y - 12); if (w < .5) { c.strokeStyle = L.edge; c.lineWidth = 10; c.stroke(e); } c.strokeStyle = L.thread; c.lineWidth = 6; c.stroke(e); } const q = new Path2D('M-70 -30 C-120 -10 -150 -4 -196 -8 C-226 -12 -220 -34 -200 -28 C-180 -20 -210 4 -250 0'); if (w < .5) { c.strokeStyle = L.edge; c.lineWidth = 10; c.stroke(q); } c.strokeStyle = L.thread; c.lineWidth = 6; c.stroke(q); return; } box(c, -74, -210, 148, 130, 16, C.fill2, C.line); box(c, -90, -96, 180, 48, 12, C.fill, C.line); stroke(c, [[-74, -46], [-74, 0]], C.line, 9); stroke(c, [[74, -46], [74, 0]], C.line, 9); },
  plant(c, p, w) { const C = bgc(w), g = mix('#2E4A3C', '#8CC7A1', w); for (const a of [-.7, -.25, .25, .7]) { c.save(); c.translate(0, -62); c.rotate(a); c.fillStyle = g; c.fill(ell(0, -56, 15, 56)); c.restore(); } c.fillStyle = C.hot; c.fill(new Path2D('M-34 -70 L34 -70 L24 0 L-24 0 Z')); },
  tv(c, p, w, t) { const C = bgc(w); if (w < .9) blobShadow(c, 0, -230, 190, 150, '#7FA6D8', .20); box(c, -112, -310, 224, 150, 12, mix('#22304A', '#E4EEF8', w), C.line); label(c, p.text || 'yesterday', 0, -235, 34, mix('#B9CBE6', '#5A6B86', w), 700, 200); stroke(c, [[0, -160], [0, 0]], C.line, 8); stroke(c, [[-46, 0], [46, 0]], C.line, 8); },
  chat(c, p, w, t) { const C = bgc(w); if (p.type) { const y = p.type, n = y.text.length, k = clamp((p._lt - y.from) / (y.to - y.from)); const shown = y.erase ? Math.round(n * (1 - k)) : Math.round(n * k);
      p = { ...p, lines: [...(p.lines || []), ...(shown > 0 || (t % 1) < .5 ? ['me:' + y.text.slice(0, shown) + ((t % .8) < .4 ? '|' : ' ')] : [])] }; } box(c, -108, -470, 216, 400, 26, mix('#0E0D13', '#FFFFFF', w), C.line);
    if (p.title) { c.fillStyle = C.fill2; c.beginPath(); c.arc(-74, -442, 13, 0, TAU); c.fill(); label(c, p.title, 6, -442, 19, mix('#EDEAF5', '#231B2E', w), 700, 150); stroke(c, [[-100, -420], [100, -420]], C.line, 2); } (p.lines || ['me: are we still on?', 'ok']).forEach((s, i) => { const me = /^me:/i.test(s); s = s.replace(/^me:\s*/i, ''); const y = (p.title ? -404 : -420) + i * 62; c.font = '500 19px PunteyFont, Inter, sans-serif'; const ww = Math.min(180, c.measureText(s).width + 28), x = me ? 94 - ww : -94; c.beginPath(); c.roundRect(x, y, ww, 46, 20); c.fillStyle = me ? mix('#3E5FA8', '#BFD3FF', w) : C.fill2; c.fill(); label(c, s, x + ww / 2, y + 24, 19, mix('#EDEAF5', '#231B2E', w), 500, ww - 20); }); },
  smoke_alarm(c, p, w, t) { const C = bgc(w); const on = w < .5 && Math.sin(t * 9) > -.2; if (on) blobShadow(c, 0, -440, 240, 120, '#E0524B', .5); c.fillStyle = C.fill2; const e = ell(0, -452, 70, 24); c.fill(e); c.strokeStyle = C.line; c.lineWidth = 4; c.stroke(e); c.fillStyle = on ? '#FF6B61' : C.hot; c.fill(ell(0, -448, 9, 9)); },
  monster(c, p, w, t) { // worry made of the same thread, looming behind Puntey
    const g = p.grow ?? 1, col = mix('#54467F', '#D6D0E6', w); c.save(); c.translate(0, -300 * g); c.scale(1.5 * g, 2.5 * g); c.translate(0, 402); stroke(c, HAIR.wild.map((q, i) => [q[0] + 4 * Math.sin(t * 2 + i * .025), q[1] + 2 * Math.cos(t * 1.6 + i * .02)]), col, 5); c.restore();
    for (const d of [-1, 1]) { c.fillStyle = mix('#F4E9C8', '#8A84A0', w); const ex = d * 58 * g, ey = -400 * g; c.beginPath(); c.moveTo(ex - d * 26 * g, ey + 6 * g); c.quadraticCurveTo(ex, ey + 30 * g, ex + d * 28 * g, ey - 14 * g); c.closePath(); c.fill(); } },
  person(c, p, w, t) { // someone else with their own tangle, kept grey so Puntey leads
    const s = resolve({ mood: p.mood || 'worried', tangle: p.tangle, pose: p.pose, age: p.age, cap: p.cap, cane: p.cane, walk: p.walk, run: p.run, sit: p.sit, floor: p.floor, tilt: p.tilt, lookX: p.lookX, lookY: p.lookY }); s.noShadow = true; if (p.held === false) s.held = null; const g = mix('#3A3744', '#D9D6E0', w), d = mix('#2B2834', '#C6C2D0', w), kk = mix('#5B5668', '#EAE7EF', w), th = mix('#77718A', '#A7A2B4', w), k = .86 * AGES[s.age].k;
    c.save(); c.scale(k, k); drawPuntey(c, s, w, t + (p.seed || 1) * 1.7, { skin: kk, skinSh: g, sweater: g, sweaterSh: d, cuff: d, jeans: d, shoe: g, thread: th, scalp: d, ink: mix('#17151D', '#7C778A', w) }); c.restore(); },
  friend(c, p, w, t) { PROPS.person(c, { mood: 'calm', age: 'young', seed: 7, ...p, cap: p.cap ?? true }, w, t); }, // the one who stays: same small figure, red cap, in every film
};

/* ---------- station, trains, feed, board, footprints, memories ---------- */
// V(p, key, d): a value that may be [from, to]; it changes with the item's move timing (p._mt, already eased)
const V = (p, k, d) => Array.isArray(p[k]) ? lerp(p[k][0], p[k][1], p._mt ?? 1) : (p[k] ?? d);
// a milestone picture, drawn the same way on a phone card, in a train window and on a memory: about 100 x 70 units round (cx, cy)
const MILESTONE_TINT = { rings: '#C9A6D8', house: '#9CCBA6', cap: '#9DB7E6', brief: '#E9C27A', plane: '#8FD0CF', keys: '#9CCBA6', camera: '#E6A7B3', couple: '#E6A7B3', wave: '#C9C3D8', people: '#C9C3D8' };
function milestone(c, kind, cx, cy, k, w, t, dark) {
  const gold = '#F2C14E', ink = dark ? '#16131D' : '#2B2436', pale = '#FFF8EC', person = (x, y, r = 1, arm = 0) => { c.fillStyle = ink; c.beginPath(); c.arc(x, y - 30 * r, 11 * r, 0, TAU); c.fill(); c.beginPath(); c.roundRect(x - 13 * r, y - 18 * r, 26 * r, 36 * r, 9 * r); c.fill(); if (arm) stroke(c, [[x + 10 * r * arm, y - 12 * r], [x + 20 * r * arm, y - 34 * r - Math.abs(Math.sin(t * 6)) * 5 * r]], ink, 6 * r); };
  c.save(); c.translate(cx, cy); c.scale(k, k);
  if (kind === 'rings') { person(-24, 22, 1, -1); person(24, 22, 1, 1); for (const [x, y] of [[-9, -22], [9, -22]]) { c.strokeStyle = gold; c.lineWidth = 5; c.beginPath(); c.arc(x, y, 12, 0, TAU); c.stroke(); } c.fillStyle = pale; c.fill(ell(0, -40, 3, 3)); }
  else if (kind === 'house') { c.fillStyle = pale; c.fill(new Path2D('M-6 26 L-6 -6 L22 -30 L50 -6 L50 26 Z')); c.fillStyle = ink; c.fillRect(16, 6, 12, 20); c.fill(new Path2D('M-12 -4 L22 -34 L56 -4 L50 0 L22 -24 L-6 0 Z')); person(-30, 22, 1, 1); c.fillStyle = gold; c.fill(ell(-10, -14, 4, 4)); }
  else if (kind === 'cap') { const up = Math.sin(t * 3) * 4; c.fillStyle = ink; c.fill(new Path2D(`M-34 ${-18 + up} L0 ${-32 + up} L34 ${-18 + up} L0 ${-4 + up} Z`)); c.fillRect(-16, -12 + up, 32, 12); stroke(c, [[24, -16 + up], [28, 4 + up]], gold, 4); for (let i = 0; i < 7; i++) { c.fillStyle = [gold, pale, '#E6A7B3'][i % 3]; c.fillRect(-44 + i * 14, 14 + (i % 3) * 6, 5, 5); } }
  else if (kind === 'brief') { c.fillStyle = ink; c.beginPath(); c.roundRect(-30, -6, 44, 32, 5); c.fill(); c.strokeStyle = ink; c.lineWidth = 5; c.beginPath(); c.roundRect(-16, -14, 16, 12, 3); c.stroke(); stroke(c, [[22, 24], [44, -4], [44, -24]], gold, 6); stroke(c, [[34, -16], [44, -28], [54, -16]], gold, 6); }
  else if (kind === 'plane') { c.fillStyle = gold; c.fill(ell(24, -8, 16, 16)); c.fillStyle = dark ? '#3E6F7A' : '#5D9DA8'; c.fillRect(-50, 14, 100, 14); c.fillStyle = ink; c.save(); c.translate(-14, -22); c.rotate(-.18); c.fill(new Path2D('M-30 0 L28 -2 Q36 0 28 3 L-30 4 Z M-4 0 L-18 -16 L-10 -16 L10 0 Z M-4 3 L-16 16 L-8 16 L10 3 Z M-28 0 L-34 -10 L-28 -10 L-22 0 Z')); c.restore(); }
  else if (kind === 'keys') { person(-14, 22, 1.1, 1); c.strokeStyle = gold; c.lineWidth = 5; c.beginPath(); c.arc(16, -38, 8, 0, TAU); c.stroke(); stroke(c, [[16, -30], [16, -10], [22, -14]], gold, 5); }
  else if (kind === 'camera') { person(-30, 24, .9); person(0, 20, 1, 1); person(30, 24, .9); c.globalAlpha = .5 + .5 * Math.sin(t * 5); c.fillStyle = pale; c.fill(ell(40, -36, 8, 8)); c.globalAlpha = 1; }
  else if (kind === 'couple') { person(-16, 22, 1, -1); person(16, 22, 1, 1); c.fillStyle = '#E6A7B3'; const h = new Path2D(); h.moveTo(0, -34); h.bezierCurveTo(-14, -48, -20, -30, 0, -20); h.bezierCurveTo(20, -30, 14, -48, 0, -34); c.fill(h); }
  else if (kind === 'wave') person(0, 22, 1.1, 1);
  else { person(-22, 24, .9); person(16, 22, 1); }
  c.restore();
}
function boardText(c, txt, x, y, size, col, glow, max) { c.save(); c.font = `700 ${size}px "DejaVu Sans Mono", "Courier New", monospace`; c.textAlign = 'center'; c.textBaseline = 'middle'; try { c.letterSpacing = `${size * .08}px`; } catch (e) {} if (glow) { c.shadowColor = col; c.shadowBlur = size * .45; } c.fillStyle = col; c.fillText(txt, x, y, max); c.restore(); }
const scramble = (s, k, seed) => { const r = rng(seed), A = 'ABCDEFGHKLMNRSTUVWXYZ0123456789'; return [...s].map((ch, i) => ch === ' ' || r() < k * 1.3 - i * .02 ? ch : A[Math.floor(r() * A.length)]).join(''); };
function footSole(c, x, y, k) { c.beginPath(); c.ellipse(x + 6 * k, y, 17 * k, 6.5 * k, 0, 0, TAU); c.ellipse(x - 20 * k, y, 8.5 * k, 5.5 * k, 0, 0, TAU); c.fill(); }

Object.assign(PROPS, {
  bedside(c, p, w) { const C = bgc(w); box(c, -46, -96, 92, 96, 6, C.fill2, C.line); stroke(c, [[-30, -50], [30, -50]], C.line, 3); blobShadow(c, 0, -170, 110, 90, '#F3C766', .28 * (1 - w * .6)); stroke(c, [[0, -96], [0, -150]], C.line, 5); c.fillStyle = C.light; c.fill(new Path2D('M-20 -186 L20 -186 L30 -146 L-30 -146 Z')); },
  feed(c, p, w, t) { // a big social feed beside Puntey: one post after another scrolls past. cards: kinds; scroll [from, to] in posts; like: index of the post that gets a heart, likeAt: when (0-1 of the scene); grow: size
    const C = bgc(w), g = V(p, 'grow', 1), cards = p.cards || ['rings', 'house', 'cap', 'brief', 'plane'], sc = V(p, 'scroll', 0), H = 136;
    c.save(); c.translate(0, -270); c.scale(g, g); c.translate(0, 270);
    if (w < .6) blobShadow(c, 0, -270, 200, 260, '#9FD0FF', .16);
    box(c, -112, -480, 224, 420, 28, mix('#0E0D13', '#FFFFFF', w), C.line);
    c.save(); c.beginPath(); c.roundRect(-100, -454, 200, 370, 14); c.clip();
    cards.forEach((kind, i) => { const y = -446 + (i - sc) * H; if (y < -600 || y > -60) return; const tint = MILESTONE_TINT[kind] || '#C9C3D8';
      c.fillStyle = mix('#1E1B27', '#F4F2F7', w); c.beginPath(); c.roundRect(-94, y, 188, H - 10, 10); c.fill();
      c.fillStyle = mix('#3A3646', '#D9D5E1', w); c.fill(ell(-76, y + 14, 8, 8)); c.beginPath(); c.roundRect(-62, y + 9, 70, 9, 4); c.fill();
      c.fillStyle = mix(mix(tint, '#000000', .45), tint, w); c.beginPath(); c.roundRect(-88, y + 28, 176, 80, 6); c.fill();
      milestone(c, kind, 0, y + 70, .95, w, t, true);
      const liked = p.like === i && p._lt >= (p.likeAt ?? .3), pop = liked ? 1 + .5 * Math.max(0, 1 - (p._lt - (p.likeAt ?? .3)) * 12) : 1;
      c.save(); c.translate(-78, y + 118); c.scale(pop, pop); const hp = new Path2D(); hp.moveTo(0, -2); hp.bezierCurveTo(-8, -10, -12, 0, 0, 7); hp.bezierCurveTo(12, 0, 8, -10, 0, -2);
      if (liked) { c.fillStyle = RED(w); c.fill(hp); } else { c.strokeStyle = mix('#77718A', '#9893A6', w); c.lineWidth = 2.2; c.stroke(hp); } c.restore();
      c.fillStyle = mix('#3A3646', '#D9D5E1', w); c.beginPath(); c.roundRect(-60, y + 114, 50, 7, 3); c.fill(); });
    c.restore(); c.restore(); },
  station(c, p, w, t) { // the great hall: pillars, a glass roof, hanging lamps. grow 0-1 lets it rise out of a room
    const C = bgc(w), g = V(p, 'grow', 1); if (g <= .01) return; c.save(); c.globalAlpha *= clamp(g * 1.6); c.scale(lerp(.35, 1, ease(g)), lerp(.25, 1, ease(g)));
    const col = mix('#24212E', '#DCD8E3', w), col2 = mix('#1A1822', '#ECEAF0', w);
    for (const ox of [-2200, 0, 2200]) { c.save(); c.translate(ox, 0); for (let i = 0; i <= 12; i++) { const a = Math.PI + Math.PI * i / 12; stroke(c, [[0, -150], [1100 * Math.cos(a), -150 + 420 * Math.sin(a)]], col2, 3); }
    c.beginPath(); c.ellipse(0, -150, 1100, 420, 0, Math.PI, TAU); c.strokeStyle = col; c.lineWidth = 9; c.stroke(); c.beginPath(); c.ellipse(0, -150, 980, 360, 0, Math.PI, TAU); c.lineWidth = 4; c.stroke(); c.restore(); }
    for (const x of [-2960, -2660, -2360, -2060, -1760, -1460, -1160, -860, -560, -260, 260, 560, 860, 1160, 1460, 1760, 2060, 2360, 2660, 2960]) { c.fillStyle = col; c.fillRect(x - 15, -470, 30, 440); c.fillRect(x - 26, -486, 52, 18); c.fillRect(x - 24, -44, 48, 18); }
    for (const x of [-1910, -1610, -1310, -1010, -710, -410, -110, 410, 1010, 1310, 1610, 1910]) { const sw = Math.sin(t * .8 + x) * 3; stroke(c, [[x, -560], [x + sw, -450]], col, 3); blobShadow(c, x + sw, -420, 70, 60, '#F3C766', .22 * (1 - w * .5)); c.fillStyle = C.light; c.fill(new Path2D(`M${x + sw - 20} -450 L${x + sw + 20} -450 L${x + sw + 30} -428 L${x + sw - 30} -428 Z`)); }
    c.restore(); },
  platform(c, p, w, t) { // the platform edge with its yellow safety line, and two tracks beyond. grow 0-1 spreads it out from the middle
    const C = bgc(w), g = V(p, 'grow', 1), L = 3400 * ease(g) + 190 * (1 - ease(g)); if (g <= .01) return;
    c.fillStyle = mix('#0C0B10', '#E9E6EE', w); c.fillRect(-L, -78, 2 * L, 54);
    for (let x = -L; x < L; x += 34) { c.fillStyle = mix('#211F29', '#D2CED9', w); c.fillRect(x, -68, 16, 6); c.fillRect(x + 8, -40, 16, 6); }
    for (const y of [-74, -62, -46, -34]) stroke(c, [[-L, y], [L, y]], mix('#5B5668', '#A9A4B6', w), 3);
    c.fillStyle = mix('#A8903C', '#E8C85A', w); c.fillRect(-L, -24, 2 * L, 9); c.fillStyle = mix('#7A6A2E', '#C9A93F', w); for (let x = -L; x < L; x += 14) c.fillRect(x, -22, 6, 5);
    stroke(c, [[-L, -14], [L, -14]], C.line, 3); },
  train(c, p, w, t) { // a train seen from the side: nose at the item's x, carriages trailing behind. dir 1 runs right, -1 left. dest: sign text. cars, win: what each window shows. doors 0-1 (or [from, to]). blur: speed streaks
    const C = bgc(w), dir = p.dir ?? 1, n = p.cars ?? 3, CL = 470, body = mix('#2A2733', '#E6E3EC', w), body2 = mix('#1E1C26', '#D3CFDB', w), stripe = mix(p.stripe || '#5E5486', p.stripe ? mix(p.stripe, '#FFFFFF', .35) : '#B6A9DE', w), wins = p.win || [], dr = p.doorsAt && Array.isArray(p.doors) ? lerp(p.doors[0], p.doors[1], ease(clamp(((p._lt ?? 1) - p.doorsAt[0]) / Math.max(.001, p.doorsAt[1] - p.doorsAt[0])))) : clamp(V(p, 'doors', 0)), blur = V(p, 'blur', 0), lit = mix('#F2CF83', '#FFF4D6', w);
    c.save(); c.scale(dir, 1); // drawn facing right, mirrored for dir -1; text is drawn unmirrored below
    if (blur > .02) { c.globalAlpha = .35 * blur; for (let i = 0; i < 9; i++) { const y = -60 - i * 26, ln = 300 + (i * 97 % 260); stroke(c, [[-n * CL - ln - (t * 900 % 200), y], [-n * CL - 40, y]], C.line, 3); } c.globalAlpha = 1; }
    for (let k = 0; k < n; k++) { const x0 = -(k + 1) * CL, x1 = -k * CL - 8;
      c.fillStyle = body2; c.fillRect(x0 + 12, -40, x1 - x0 - 24, 30);
      for (const bx of [x0 + 70, x1 - 70]) for (const d of [-26, 26]) { c.fillStyle = mix('#0E0D13', '#8E899C', w); c.beginPath(); c.arc(bx + d, -14, 15, 0, TAU); c.fill(); stroke(c, [[bx + d, -14], [bx + d + 11 * Math.cos(t * 30 * blur + k), -14 + 11 * Math.sin(t * 30 * blur + k)]], C.line, 3); }
      if (k === 0) { c.fillStyle = body; c.beginPath(); c.moveTo(x0, -250); c.lineTo(x1 - 80, -250); c.quadraticCurveTo(x1 + 60, -246, x1 + 70, -60); c.lineTo(x1 + 70, -36); c.lineTo(x0, -36); c.closePath(); c.fill(); c.strokeStyle = C.line; c.lineWidth = 4; c.stroke();
        c.fillStyle = mix('#0E0D13', '#9DB3CC', w); c.beginPath(); c.moveTo(x1 - 40, -226); c.quadraticCurveTo(x1 + 36, -220, x1 + 46, -150); c.lineTo(x1 - 40, -150); c.closePath(); c.fill(); c.fillStyle = lit; c.fill(ell(x1 + 52, -70, 9, 7)); }
      else box(c, x0, -250, x1 - x0, 214, 22, body, C.line);
      c.fillStyle = stripe; c.fillRect(x0 + 4, -96, (k === 0 ? x1 + 60 : x1) - x0 - 8, 14);
      const dx = (x0 + x1) / 2 - 20; // doors in the middle of each carriage
      c.fillStyle = lit; c.fillRect(dx - 40, -228, 80, 186); if (w < .6) blobShadow(c, dx, -130, 70 + 60 * dr, 110, '#F3D58A', .35 * dr);
      c.fillStyle = mix('#3A3644', '#C7C2D1', w); c.fillRect(dx - 40 - 38 * dr, -228, 40, 186); c.fillRect(dx + 38 * dr, -228, 40, 186); stroke(c, [[dx - 40 - 38 * dr, -228], [dx - 40 - 38 * dr, -42]], C.line, 3); stroke(c, [[dx + 40 + 38 * dr, -228], [dx + 40 + 38 * dr, -42]], C.line, 3);
      for (const [j, wx] of [[0, x0 + 30], [1, x0 + 128], [2, dx + 58], [3, dx + 156]]) { if (k === 0 && j === 3) continue; const kind = wins[(k * 4 + j) % Math.max(1, wins.length)];
        c.fillStyle = lit; c.beginPath(); c.roundRect(wx, -214, 88, 92, 10); c.fill(); if (w < .6) blobShadow(c, wx + 44, -168, 80, 60, '#F3D58A', .18);
        c.save(); c.beginPath(); c.roundRect(wx, -214, 88, 92, 10); c.clip(); c.save(); c.translate(wx + 44, 0); c.scale(dir, 1); milestone(c, kind || 'people', 0, -164, .85, 1, t + k + j, true); c.restore(); c.restore();
        c.strokeStyle = C.line; c.lineWidth = 3; c.beginPath(); c.roundRect(wx, -214, 88, 92, 10); c.stroke(); } }
    if (p.dest) { const sx = -CL + 150; c.fillStyle = '#0B0A0E'; c.beginPath(); c.roundRect(sx - 4, -246, 250, 30, 5); c.fill(); c.save(); c.translate(sx + 121, -231); c.scale(dir, 1); boardText(c, p.dest, 0, 1, 22, p.red ? RED(0) : '#F2B13B', true, 236); c.restore(); }
    c.restore(); },
  passenger(c, p, w, t) { // a plain grey silhouette: someone moving through their own life. walk, bag, seed
    const r = rng(p.seed || 3), h = .85 + r() * .3, col = mix('#2E2B38', '#CFCBD7', w), bob = p.walk ? Math.abs(Math.sin(t * 7 + (p.seed || 0))) * 6 : 0, sw = p.walk ? Math.sin(t * 7 + (p.seed || 0)) * 14 : 0;
    c.save(); c.scale(h, h); c.fillStyle = col; stroke(c, [[-12, -90], [-12 - sw, 0]], col, 20); stroke(c, [[12, -90], [12 + sw, 0]], col, 20);
    c.beginPath(); c.roundRect(-38, -230 - bob, 76, 150, 30); c.fill(); c.beginPath(); c.arc(0, -268 - bob, 34, 0, TAU); c.fill();
    if (p.bag) { c.fillStyle = mix('#3D3948', '#BDB8C7', w); c.beginPath(); c.roundRect(40, -80, 46, 70, 6); c.fill(); stroke(c, [[50, -80], [36, -150 - bob]], col, 7); }
    if (p.wave) stroke(c, [[30, -200 - bob], [56, -270 - bob + Math.sin(t * 8) * 10]], col, 16);
    c.restore(); },
  board(c, p, w, t) { // the departure board, hanging high. seq: [{ at, rows: [...], big, red }] flips to each entry at its time (0-1 of the scene). flicker 0-1
    const C = bgc(w), seq = p.seq || [{ at: 0, rows: p.rows || ['MARRIAGE', 'CAREER', 'HOME', 'TRAVEL'] }], lt = p._lt ?? 1; let cur = seq[0], ci = 0; seq.forEach((e, i) => { if (lt >= (e.at ?? 0)) { cur = e; ci = i; } });
    const since = (lt - (cur.at ?? 0)) * (p._d || 4), flip = clamp(since / .45), g = V(p, 'grow', 1), fl = p.flicker ? (Math.sin(t * 37) > .55 || Math.sin(t * 11.3) > .9 ? .45 : 1) : 1;
    c.save(); c.translate(0, -410); c.scale(g, g); if (p.shake) c.translate(Math.sin(t * 50) * 2 * p.shake, 0);
    stroke(c, [[-180, -130], [-180, -330]], C.line, 5); stroke(c, [[180, -130], [180, -330]], C.line, 5);
    if (w < .6) blobShadow(c, 0, 0, 380, 190, cur.red ? '#E0524B' : '#F2B13B', (cur.red ? .22 : .1) * fl);
    box(c, -300, -126, 600, 252, 14, '#0B0A0E', mix('#5B5668', '#8D879B', w));
    c.globalAlpha = fl; const col = cur.red ? RED(0) : '#F2B13B';
    if (cur.big) { const k = .6 + .4 * ease(flip * 1.4); c.save(); c.scale(k, k); const lines = String(cur.big).split('\n'); lines.forEach((l, i) => boardText(c, flip < 1 ? scramble(l, flip, ci * 31 + i) : l, 0, (i - (lines.length - 1) / 2) * 66, 54, col, true, 560)); c.restore(); }
    else { boardText(c, p.head ?? 'DEPARTURES', 0, -100, 18, '#8D879B', false, 540); stroke(c, [[-280, -84], [280, -84]], '#2A2733', 2);
      (cur.rows || []).forEach((row, i) => { const k = clamp(flip * 1.6 - i * .2); boardText(c, k < 1 ? scramble(row, k, ci * 17 + i) : row, 0, -50 + i * 50, 34, col, true, 560); }); }
    c.globalAlpha = 1; c.restore(); },
  footprints(c, p, w, t) { // Puntey's own trail along the floor, lit up. len: units back from the item's x; end: units forward ([from, to] adds new steps); show 0-1 reveals from the front backwards; glow 0-1
    const len = p.len ?? 2400, end = V(p, 'end', 0), show = clamp(V(p, 'show', 1)), glow = V(p, 'glow', 1), gap = 66, lt = p._lt ?? 1;
    const col = mix('#F6D98E', '#8C7FA8', w), from = Math.ceil(-len / gap), to = Math.floor(end / gap), shownBack = len * show;
    for (let i = to; i >= from; i--) { const x = i * gap, y = 34 + (i % 2 ? 7 : -5); if (x < -shownBack && x <= 0) continue;
      const fresh = x > 0 ? clamp((end - x) / 40) : clamp((x + shownBack) / 160), a = clamp(fresh) * (.55 + .45 * (x > -400 ? 1 : clamp(1 + (x + 400) / 2400)));
      if (w < .6 && glow > 0) blobShadow(c, x, y, 46, 16, '#F3D58A', .45 * glow * a);
      c.globalAlpha = a; c.fillStyle = col; footSole(c, x, y, .9); c.globalAlpha = 1;
      if (fresh < 1 && fresh > 0) { const k = fresh; c.globalAlpha = (1 - k) * .9; c.strokeStyle = col; c.lineWidth = 2.5; for (let j = 0; j < 4; j++) { const an = j * Math.PI / 2 + t; stroke(c, [[x + Math.cos(an) * 18 * k, y - 20 - Math.sin(an) * 18 * k], [x + Math.cos(an) * 34 * k, y - 20 - Math.sin(an) * 34 * k]], col, 2.5); } c.globalAlpha = 1; } } },
  memory(c, p, w, t) { // a small illustrated memory floating above a footprint. kind: help | getup | goal | share | rain. show 0-1 (or [from, to]) pops it in
    const k = ease(clamp(V(p, 'show', 1))); if (k <= .01) return; const lift = p.lift ?? -300, bob = Math.sin(t * 1.3 + (p.seed || p.x || 0) * 5) * 5;
    c.save(); c.translate(0, lift + bob); c.scale(k, k);
    if (w < .6) blobShadow(c, 0, 0, 170, 140, '#F3D58A', .22);
    c.fillStyle = mix('#F5EBD6', '#FFFFFF', w); c.beginPath(); c.roundRect(-110, -86, 220, 172, 18); c.fill(); c.strokeStyle = mix('#C9B78E', '#D8CFBE', w); c.lineWidth = 3; c.stroke();
    c.fillStyle = mix('#F5EBD6', '#FFFFFF', w); c.beginPath(); c.moveTo(-12, 85); c.lineTo(0, 104); c.lineTo(12, 85); c.fill();
    c.save(); c.beginPath(); c.roundRect(-104, -80, 208, 160, 14); c.clip(); c.fillStyle = '#EDEAF1'; c.fillRect(-110, 58, 220, 30);
    const mini = (st, x, sc, ov) => { c.save(); c.translate(x, 64); c.scale(sc, sc); const s = resolve(st); s.noShadow = true; drawPuntey(c, s, 1, t + x, ov); c.restore(); };
    const grey = { skin: '#EAE7EF', skinSh: '#D9D6E0', sweater: '#D9D6E0', sweaterSh: '#C6C2D0', cuff: '#C6C2D0', jeans: '#C6C2D0', shoe: '#D9D6E0', thread: '#A7A2B4', scalp: '#C6C2D0', ink: '#7C778A' };
    const kind = p.kind || 'goal'; p = { ...p, kind };
    if (p.kind === 'help') { mini({ mood: 'sad', pose: 'drop', sit: true, tangle: .3 }, 40, .2, grey); mini({ mood: 'calm', pose: 'reach', lookX: 1 }, -40, .27); }
    else if (p.kind === 'getup') { c.globalAlpha = .3; mini({ mood: 'sad', pose: 'drop', sit: true, tangle: .5 }, -46, .24); c.globalAlpha = 1; mini({ mood: 'relieved', pose: 'chest' }, 30, .27); stroke(c, [[-14, 30], [6, 20]], '#B9B5C2', 3); }
    else if (p.kind === 'goal') { stroke(c, [[56, 60], [56, -50]], '#8D879B', 4); c.fillStyle = '#EDB23E'; c.fill(new Path2D('M56 -50 L96 -38 L56 -26 Z')); mini({ mood: 'proud', pose: 'cheer' }, -20, .27); }
    else if (p.kind === 'share') { mini({ mood: 'happy', pose: 'open' }, -38, .26); c.save(); c.translate(40, 64); c.scale(.2, .2); PROPS.friend(c, { mood: 'happy', pose: 'wave' }, 1, t); c.restore(); rainbowHeart(c, 0, -58, 12); }
    else if (p.kind === 'rain') { c.fillStyle = '#B9B5C2'; for (const [x, y, r] of [[-30, -54, 20], [-6, -62, 26], [22, -54, 20]]) c.fill(ell(x, y, r, r * .8)); for (let i = 0; i < 9; i++) { const x = -60 + i * 14, y = -30 + ((t * 120 + i * 37) % 90); stroke(c, [[x, y], [x - 3, y + 10]], '#9DB3CC', 2.5); } mini({ mood: 'tired', pose: 'drop', walk: true }, -4, .27); }
    c.restore(); c.restore(); },
});

/* ---------- phone, birthday, kitchen and everyday-life items ---------- */
const smallHeart = (c, x, y, r, col) => { const h = new Path2D(); h.moveTo(x, y + r * .9); h.bezierCurveTo(x - r * 1.5, y - r * .1, x - r * .9, y - r * 1.25, x, y - r * .5); h.bezierCurveTo(x + r * .9, y - r * 1.25, x + r * 1.5, y - r * .1, x, y + r * .9); c.fillStyle = col; c.fill(h); };
function flame(c, x, y, k, t, a = 1, halo = 1) { // a candle or match flame standing on (x, y); a 0-1 is how lit it is
  if (a <= .02) return; const f = 1 + .08 * Math.sin(t * 13) + .05 * Math.sin(t * 7.3), lean = Math.sin(t * 5.1) * 2 + Math.sin(t * 9.7) * 1.2; c.save(); c.translate(x, y); c.scale(k * a, k * a * f);
  if (halo) blobShadow(c, 0, -14, 95 * halo, 95 * halo, '#F6C35C', .42); const p = (h, w2, l) => { const q = new Path2D(); q.moveTo(0, 2); q.bezierCurveTo(-w2, -2, -w2 * .7, -h * .55, l, -h); q.bezierCurveTo(w2 * .8, -h * .5, w2, -2, 0, 2); return q; };
  c.fillStyle = '#F59A3A'; c.fill(p(34, 13, lean)); c.fillStyle = '#FFD76A'; c.fill(p(24, 9, lean * .7)); c.fillStyle = '#FFF6D8'; c.fill(p(13, 5, lean * .4)); c.restore(); }
function candleStick(c, x, y, k, t, lit, smoke, h = 34) { // stands on (x, y)
  c.save(); c.translate(x, y); c.scale(k, k); c.fillStyle = '#F4E9F7'; c.fillRect(-4.5, -h, 9, h); c.fillStyle = '#B9A2E2'; for (let i = 0; i < 4; i++) { c.beginPath(); c.moveTo(-4.5, -h + 6 + i * 8); c.lineTo(4.5, -h + 1 + i * 8); c.lineTo(4.5, -h + 4 + i * 8); c.lineTo(-4.5, -h + 9 + i * 8); c.fill(); }
  stroke(c, [[0, -h], [0, -h - 6]], '#4A4050', 2.5); flame(c, 0, -h - 4, 1, t, lit);
  if (smoke > .01) { c.globalAlpha *= Math.sin(Math.PI * clamp(smoke)) * .7; const pts = []; for (let i = 0; i < 30; i++) { const q = i / 29; pts.push([Math.sin(q * 7 - t * 3) * 9 * q, -h - 8 - q * 90 * clamp(smoke * 2)]); } stroke(c, pts, '#A9A4B6', 4); }
  c.restore(); }
function cupcakeAt(c, x, y, k, t, o = {}) { // paper case, frosting, an optional candle; stands on (x, y)
  c.save(); c.translate(x, y); c.scale(k, k); if (o.plate) { c.fillStyle = '#DAD6E2'; c.fill(ell(0, 0, 52, 8)); c.fillStyle = '#F6F4FA'; c.fill(ell(0, -3, 50, 7)); }
  const by = o.plate ? -5 : 0; c.fillStyle = '#7E6BB0'; c.fill(new Path2D(`M-27 ${by - 28} L27 ${by - 28} L20 ${by} L-20 ${by} Z`)); for (let i = -2; i <= 2; i++) stroke(c, [[i * 9.5, by - 27], [i * 7.5, by - 1]], '#A08FD0', 2.5);
  if (o.lit > .02 || o.candle) candleStick(c, 0, by - 48, 1, t, o.lit || 0, o.smoke || 0);
  c.fillStyle = '#F7DCE2'; c.fill(ell(0, by - 31, 32, 11)); c.fill(ell(0, by - 41, 23, 10)); c.fill(ell(0, by - 50, 13, 8)); c.fillStyle = '#EBC3CD'; c.fill(ell(6, by - 28, 24, 5)); c.fill(ell(5, by - 39, 16, 4));
  for (const [sx, sy, col] of [[-20, -32, '#EDB23E'], [-6, -36, '#9C86D8'], [14, -34, '#6FB4C9'], [-10, -45, '#6FB4C9'], [8, -46, '#EDB23E']]) { c.fillStyle = col; c.fill(ell(sx, by + sy, 2.6, 2.6)); }
  c.restore(); }
function bigCake(c, x, y, k, t, lit, n = 1) { c.save(); c.translate(x, y); c.scale(k, k); for (let i = 0; i < n; i++) candleStick(c, (i - (n - 1) / 2) * 24, -58, 1, t + i, lit, 0, 34); c.fillStyle = '#D9D4E2'; c.fill(ell(0, 0, 78, 10)); c.fillStyle = '#F3E3C8'; c.beginPath(); c.roundRect(-58, -52, 116, 50, 8); c.fill(); c.fillStyle = '#F7DCE2'; c.beginPath(); c.roundRect(-62, -64, 124, 24, 11); c.fill(); for (let i = 0; i < 6; i++) c.fill(ell(-50 + i * 20, -40, 9, 9 + (i % 2) * 5));
  c.fillStyle = '#C9A877'; c.fillRect(-58, -24, 116, 4); c.restore(); }
function avatar(c, who, x, y, r) { const col = { Mum: '#C98CA0', Dad: '#7D93C7', Sis: '#8FBF9F', Friend: '#9A96A8', Bro: '#C7A46C' }[who] || '#9A96A8'; c.fillStyle = col; c.fill(ell(x, y, r, r)); c.save(); c.beginPath(); c.arc(x, y, r, 0, TAU); c.clip(); c.fillStyle = '#F2EDE6'; c.fill(ell(x, y - r * .05, r * .42, r * .42)); c.fill(ell(x, y + r * .95, r * .75, r * .5)); if (who === 'Friend') { c.fillStyle = RED(0); c.fill(new Path2D(`M${x - r * .5} ${y - r * .12} Q${x - r * .48} ${y - r * .75} ${x} ${y - r * .75} Q${x + r * .48} ${y - r * .75} ${x + r * .5} ${y - r * .12} L${x + r * .85} ${y - r * .06} L${x + r * .85} ${y + r * .06} L${x - r * .5} ${y} Z`)); } c.restore(); }
function partyPhoto(c, kind, t) { // the picture inside an old photograph, 240 x 170 round the middle
  c.fillStyle = '#F6E3B8'; c.fillRect(-122, -88, 244, 176); c.fillStyle = '#EACB8C'; c.fillRect(-122, 46, 244, 44);
  for (let i = 0; i < 9; i++) { c.fillStyle = ['#EDB23E', '#9C86D8', '#6FB4C9', '#E8A0A8'][i % 4]; const x = -112 + i * 28, y = -78 + Math.sin(i / 8 * Math.PI) * 14; c.fill(new Path2D(`M${x - 9} ${y} L${x + 9} ${y} L${x} ${y + 17} Z`)); }
  const mini = (st, x, y, k, ov) => { c.save(); c.translate(x, y); c.scale(k, k); const s = resolve(st); s.noShadow = true; drawPuntey(c, s, 1, t * .4 + x, ov); c.restore(); };
  const tone = (a, b, h) => ({ skin: a, skinSh: b, sweater: h, sweaterSh: mix(h, '#000000', .18), cuff: mix(h, '#000000', .12), jeans: '#7C7488', shoe: '#5C5468', thread: '#6A5A62', scalp: '#54464E', ink: '#3A2E36' });
  const T1 = tone('#C98F68', '#A87350', '#9CB8A8'), T2 = tone('#A06A48', '#835337', '#B08CB8'), T3 = tone('#D9A57E', '#B98660', '#8FA6CF');
  if (kind === 'friends') { mini({ mood: 'happy', pose: 'cheer' }, -76, 78, .3, T1); mini({ mood: 'happy', pose: 'open', age: 'young', tangle: 0 }, 0, 80, .36); c.save(); c.translate(76, 80); c.scale(.36, .36); const s = resolve({ mood: 'happy', pose: 'wave', age: 'young', cap: true }); s.noShadow = true; drawPuntey(c, s, 1, t * .4, T3); c.restore(); }
  else if (kind === 'family') { mini({ mood: 'happy', pose: 'stand', age: 'adult' }, -66, 84, .3, T2); mini({ mood: 'calm', pose: 'stand', age: 'adult' }, 66, 84, .3, T1); mini({ mood: 'happy', pose: 'cheer', age: 'young', tangle: 0 }, 0, 84, .3); }
  else { mini({ mood: 'happy', pose: 'stand', age: 'young', tangle: 0 }, -34, 84, .4); mini({ mood: 'happy', pose: 'open', age: 'young' }, -98, 84, .3, T3); bigCake(c, 58, 80, .86, t, 1, 3); } }
function phoneScreen(c, p, w, t) { // draws inside -100..100 by -452..-74
  const lt = p._lt ?? 1, sc = p.screen || 'lock', ink = mix('#EDEAF5', '#231B2E', w), dimk = mix('#8E889E', '#8D879B', w), card = mix('#23202C', '#F1EFF5', w);
  const txt = (s, x, y, size, col, wt = 600, al = 'left') => { c.font = `${wt} ${size}px Inter, "DejaVu Sans", sans-serif`; c.textAlign = al; c.textBaseline = 'middle'; c.fillStyle = col; c.fillText(s, x, y); };
  if (sc === 'lock') { txt(p.time || '8:04', 0, -392, 50, ink, 700, 'center'); txt(p.date || 'Today', 0, -356, 14, dimk, 500, 'center');
    let y = -330; for (const n of (p.notes || [])) { const k = ease(clamp((lt - (n.at ?? 0)) / .06)); if (k <= 0) continue; c.font = '500 14.5px Inter, sans-serif'; const ls = wrapLines(c, n.text, 132), h = 30 + ls.length * 19; c.save(); c.globalAlpha *= k; c.translate(0, (1 - k) * -14);
      c.fillStyle = card; c.beginPath(); c.roundRect(-94, y, 188, h, 13); c.fill(); if (n.who) avatar(c, n.who, -74, y + 22, 12); else { c.fillStyle = n.tint || '#7D93C7'; c.beginPath(); c.roundRect(-86, y + 11, 23, 23, 6); c.fill(); txt(n.icon || '%', -74.5, y + 23, 13, '#FFFFFF', 800, 'center'); }
      txt(n.title, -54, y + 15, 12.5, dimk, 700); ls.forEach((l, i) => txt(l, -54, y + 34 + i * 19, 14.5, ink, 500)); c.restore(); y += h + 8; }
    if (!(p.notes || []).length && p.empty !== '') txt(p.empty || 'No new messages', 0, -250, 15, dimk, 500, 'center'); }
  else if (sc === 'chat') { avatar(c, p.who || 'Family', -76, -428, 12); if (!p.who) { avatar(c, 'Mum', -80, -430, 10); avatar(c, 'Dad', -70, -425, 10); } txt(p.title || 'Family', -52, -428, 16, ink, 700); stroke(c, [[-100, -410], [100, -410]], mix('#34303F', '#E1DEE7', w), 2);
    c.save(); c.beginPath(); c.rect(-100, -408, 200, 278); c.clip(); const F = p.fs || 1; c.translate(-100, -408); c.scale(F, F); c.translate(100, 408); const ms = (p.msgs || []).filter(m => lt >= (m.at ?? 0)); let total = 0; const items = ms.map(m => { c.font = '500 15.5px Inter, sans-serif'; const ls = m.photo ? [] : wrapLines(c, m.text || '', (m.solo || m.me ? 164 : 136) - 192 * (1 - 1 / F)), hh = m.photo ? 78 : ls.length * 19 + 14, h = hh + (m.me || m.solo ? 0 : 15), ww = m.photo ? 118 : Math.max(...ls.map(l => c.measureText(l).width)) + 24 + (m.heart ? 20 : 0); const it = { m, ls, h, hh, ww, y: total }; total += h + 9; return it; });
    const off = (p.scroll != null ? V(p, 'scroll', 0) : Math.max(0, total - 268 / F)); for (const it of items) { const { m, ls, hh, ww } = it, y = -400 + it.y - off; const pop = m.at ? ease(clamp((lt - m.at) / .05)) : 1; c.save(); c.globalAlpha *= pop; let by = y; if (!m.me && !m.solo) { avatar(c, m.from, -84, y + 22, 9.5); txt(m.from, -68, y + 6, 11.5, dimk, 600); by += 15; } const x = m.me ? -100 + 192 / F - ww : (m.solo ? -92 : -70);
      c.fillStyle = m.me ? mix('#3E5FA8', '#BFD3FF', w) : card; c.beginPath(); c.roundRect(x, by, ww, hh, 13); c.fill();
      if (m.photo) { c.save(); c.beginPath(); c.roundRect(x + 5, by + 5, ww - 10, hh - 10, 9); c.clip(); c.fillStyle = '#A9CBE0'; c.fillRect(x, by, ww, hh); c.fillStyle = '#7FA98A'; c.fill(new Path2D(`M${x} ${by + 70} L${x + 40} ${by + 34} L${x + 70} ${by + 56} L${x + 92} ${by + 38} L${x + 125} ${by + 72} L${x + 125} ${by + 90} L${x} ${by + 90} Z`)); c.fillStyle = '#FFE09A'; c.fill(ell(x + 90, by + 22, 9, 9)); c.restore(); }
      ls.forEach((l, i) => txt(l, x + 12, by + 17 + i * 19, 15.5, ink, 500)); if (m.heart) { c.font = '500 15.5px Inter, sans-serif'; smallHeart(c, x + 12 + c.measureText(ls[ls.length - 1]).width + 13, by + 17 + (ls.length - 1) * 19, 6.5, RED(w)); } c.restore(); }
    c.restore();
    let s = '', cur = (t % .9) < .5 ? '|' : ''; // type: [[from, to, 'text', erase], ...] in fractions of the scene; the last finished step stays on screen
    for (const [a, b, tx, er] of p.type || []) { if (lt < a) break; const k = clamp((lt - a) / (b - a)); s = tx.slice(0, Math.round(tx.length * (er ? 1 - k : k))); }
    c.font = '500 16px Inter, sans-serif'; const tl = wrapLines(c, s, 156), bh = 36 + (tl.length - 1) * 20; c.fillStyle = mix('#0E0D13', '#FFFFFF', w); c.strokeStyle = mix('#4A4656', '#CFCBD7', w); c.lineWidth = 2; c.beginPath(); c.roundRect(-94, -86 - bh, 188, bh, 18); c.fill(); c.stroke();
    if (p.type) tl.forEach((l, i) => txt(l + (i === tl.length - 1 ? cur : ''), -82, -67 - bh + i * 20, 16, ink, 500)); else txt('Message', -82, -104, 14, dimk, 500); }
  else if (sc === 'gallery') { txt('Birthdays', -92, -428, 17, ink, 700); const kinds = ['cake', 'friends', 'family']; const off = V(p, 'scroll', 0) * 92; c.save(); c.beginPath(); c.rect(-100, -410, 200, 336); c.clip(); for (let i = 0; i < 12; i++) { const x = -96 + (i % 2) * 98, y = -406 + Math.floor(i / 2) * 92 - off; if (y > -70 || y < -500) continue; c.save(); c.beginPath(); c.roundRect(x, y, 94, 86, 8); c.clip(); c.translate(x + 47, y + 43); c.scale(.52, .52); partyPhoto(c, kinds[(i * 2 + Math.floor(i / 2)) % 3], t + i); c.restore(); } c.restore(); }
}
Object.assign(PROPS, {
  phone(c, p, w, t) { // a big, readable phone beside Puntey. screen: lock | chat | gallery. See references/story-format.md for each screen. on 0-1: screen brightness; wrap 0-1: Puntey's thread round it; buzz [from, to] shakes it
    const C = bgc(w), on = V(p, 'on', 1), lt = p._lt ?? 1, sh = p.buzz && lt > p.buzz[0] && lt < p.buzz[1] ? Math.sin(t * 90) * 2.5 : 0; c.save(); c.translate(sh, 0);
    if (w < .6) blobShadow(c, 0, -262, 210, 270, '#9FD0FF', .2 * on); box(c, -112, -478, 224, 422, 28, mix('#0E0D13', '#FFFFFF', w), mix('#6A6478', '#A9A4B6', w));
    c.save(); c.globalAlpha *= on; c.beginPath(); c.roundRect(-104, -470, 208, 406, 22); c.clip(); phoneScreen(c, p, w, t); c.restore(); c.fillStyle = mix('#4A4656', '#CFCBD7', w); c.beginPath(); c.roundRect(-26, -466, 52, 9, 5); c.fill();
    const wr = clamp(V(p, 'wrap', 0)); if (wr > .01) { const L = look(w), N = 420, pts = []; for (let i = 0; i <= N * wr; i++) { const q = i / N, an = q * TAU * 6; pts.push([Math.cos(an) * (126 - 5 * Math.sin(q * 9)), -110 - 300 * q + 24 * Math.sin(an) + Math.sin(t * 1.5 + q * 20) * 2, Math.sin(an) > -.05]); } let sg = []; const go = () => { if (sg.length > 1) { if (w < .5) stroke(c, sg, L.edge, 10.5); stroke(c, sg, L.thread, 6.5); } sg = []; }; for (const q of pts) { if (q[2]) sg.push(q); else go(); } go(); }
    c.restore(); },
  small_phone(c, p, w, t) { // a phone lying or standing nearby, small. y raises it onto furniture. on 0-1 glow; cake: a tiny birthday reminder on it; flat: lying down
    const on = V(p, 'on', 0), C = bgc(w); if (p.flat) { if (on > .02) blobShadow(c, 0, -10, 70, 40, '#9FD0FF', .5 * on); c.fillStyle = '#15131C'; c.beginPath(); c.roundRect(-30, -8, 60, 8, 3); c.fill(); if (on > .02) { c.globalAlpha *= on; c.fillStyle = '#BFE0FF'; c.fillRect(-26, -9, 52, 3); } return; }
    if (on > .02) blobShadow(c, 0, -40, 80, 80, '#9FD0FF', .5 * on); c.fillStyle = '#15131C'; c.beginPath(); c.roundRect(-23, -76, 46, 76, 8); c.fill(); c.globalAlpha *= .15 + .85 * on; c.fillStyle = '#E4F1FF'; c.beginPath(); c.roundRect(-19, -71, 38, 66, 5); c.fill(); if (p.cake && on > .3) { bigCake(c, 0, -24, .21, t, 1, 1); } },
  calendar(c, p, w, t) { // a wall calendar with today circled and starred. star 0-1 draws the star in; night: no change. text: heading
    const C = bgc(w), paper = mix('#2A2733', '#FFFFFF', w), ink = mix('#8E889E', '#77718A', w), gold = '#EDB23E'; box(c, -92, -470, 184, 200, 8, paper, C.line); c.fillStyle = mix('#54467F', '#9C86D8', w); c.beginPath(); c.roundRect(-92, -470, 184, 40, [8, 8, 0, 0]); c.fill(); label(c, p.text || 'THIS MONTH', 0, -449, 17, '#FFFFFF', 700); for (const x of [-50, 50]) stroke(c, [[x, -480], [x, -460]], C.hot, 6);
    for (let i = 0; i < 30; i++) { const x = -72 + (i % 7) * 24, y = -410 + Math.floor(i / 7) * 29, today = i === 17; if (i < 17 && p.crossed !== false) { c.globalAlpha *= .6; label(c, String(i + 1), x, y, 13, ink, 500); c.globalAlpha /= .6; } else label(c, String(i + 1), x, y, 13, today ? mix('#FFFFFF', '#231B2E', w) : ink, today ? 800 : 500);
      if (today) { if (w < .6) blobShadow(c, x, y, 40, 40, gold, .3); c.strokeStyle = gold; c.lineWidth = 3.5; c.beginPath(); c.ellipse(x, y, 15.5, 13.5, -.2, .3, .3 + TAU * .97); c.stroke(); const s = clamp(V(p, 'star', 1)); if (s > 0) { c.save(); c.translate(x + 17, y - 14); c.rotate(-.15 + Math.sin(t * 2) * .06); c.scale(s, s); const st = new Path2D(); for (let j = 0; j < 10; j++) { const r = j % 2 ? 4.2 : 10, a = -Math.PI / 2 + j * Math.PI / 5; j ? st.lineTo(r * Math.cos(a), r * Math.sin(a)) : st.moveTo(r * Math.cos(a), r * Math.sin(a)); } st.closePath(); c.fillStyle = gold; c.fill(st); c.restore(); } } } },
  curtains(c, p, w, t) { // curtains on a rail for a window at the same x and y, swaying. open 0-1. rays 0-1: soft morning light falling into the room
    const C = bgc(w), o = V(p, 'open', 1), r = V(p, 'rays', 0), f = mix('#2F2B3D', '#E6DCEB', w), f2 = mix('#262332', '#D6CADD', w); if (r > .01) { c.save(); const dir = p.dir ?? 1, g = c.createLinearGradient(0, -360, dir * 420, 40); g.addColorStop(0, `rgba(255,214,120,${.42 * r})`); g.addColorStop(1, 'rgba(255,214,120,0)'); c.fillStyle = g; c.fill(new Path2D(`M${-70} -440 L${70} -440 L${dir * 560} 30 L${dir * 190} 30 Z`)); c.restore(); }
    for (const d of [-1, 1]) { const wd = lerp(92, 40, o), x0 = d * 104, sw = Math.sin(t * 1.1 + d) * 5; const q = new Path2D(`M${x0} -468 L${x0 - d * wd} -468 Q${x0 - d * wd + sw * .5} -350 ${x0 - d * (wd - 6) + sw} -226 L${x0 + sw * .6} -226 Z`); c.fillStyle = f; c.fill(q); for (let i = 1; i < 4; i++) stroke(c, [[x0 - d * wd * i / 4, -464], [x0 - d * wd * i / 4 + sw * .7, -230]], f2, 4); } stroke(c, [[-118, -470], [118, -470]], C.hot, 7); },
  sweater_chair(c, p, w) { PROPS.chair(c, p, w); const L = look(w), a = V(p, 'sweater', 1); if (a <= .01) return; c.save(); c.globalAlpha *= a; const b = new Path2D('M-82 -216 Q0 -234 82 -216 L90 -104 Q0 -88 -90 -104 Z'); shaded(c, b, L.sweater, L.sweaterSh, -10, -5); for (const d of [-1, 1]) { stroke(c, [[d * 78, -204], [d * 98, -150], [d * 92, -84]], L.sweaterSh, 30); stroke(c, [[d * 77, -205], [d * 96, -150], [d * 90, -86]], L.sweater, 24); } c.fillStyle = L.cuff; c.fill(new Path2D('M-34 -228 Q0 -212 34 -228 L30 -212 Q0 -198 -30 -212 Z')); c.fill(new Path2D('M-90 -116 Q0 -98 90 -116 L90 -100 Q0 -84 -90 -100 Z')); c.restore(); },
  table(c, p, w) { // a small table; its top is 118 high. wide stretches it
    const C = bgc(w), W2 = 92 * (p.wide || 1); box(c, -W2, -118, W2 * 2, 16, 6, mix('#3A3340', '#E9DFD6', w), C.line); for (const d of [-1, 1]) stroke(c, [[d * (W2 - 18), -100], [d * (W2 - 10), 0]], C.line, 8); },
  cupcake(c, p, w, t) { // a cupcake on a plate. y -118 sets it on a table. candle, lit 0-1 (or [from, to]), smoke 0-1, plate
    if (w > .5) blobShadow(c, 6, 0, 62, 9, '#000000', .16); cupcakeAt(c, 0, 0, p.grow ?? 1, t, { plate: p.plate !== false, candle: p.candle !== false, lit: clamp(V(p, 'lit', 0)), smoke: V(p, 'smoke', 0) }); },
  cake_thought(c, p, w, t) { // a birthday cake that Puntey only imagines, in a thought bubble. lit 0-1, show 0-1, candles, lift
    const k = ease(clamp(V(p, 'show', 1))); if (k <= .01) return; const d = p.dir ?? 1; c.save(); c.translate(0, (p.lift ?? -360) + Math.sin(t * 1.2) * 5); c.scale(k, k); const lit = V(p, 'lit', 1) * (p.gutter ? .72 + .28 * Math.sin(t * 6) * Math.sin(t * 2.3) : 1); c.globalAlpha *= V(p, 'fade', 1);
    const bub = mix('#1A1824', '#F6F3FA', w), bl = mix('#6E6880', '#C9C3D6', w), q = new Path2D(); for (const [x, y, r] of [[-66, 8, 52], [-34, -44, 54], [30, -50, 58], [72, 0, 52], [34, 38, 50], [-28, 42, 50]]) q.addPath(ell(x, y, r, r)); c.strokeStyle = bl; c.lineWidth = 8; c.stroke(q); c.fillStyle = bub; c.fill(q); c.fill(ell(0, 0, 80, 60)); for (const [x, y, r] of [[-d * 78, 88, 12], [-d * 104, 116, 7]]) { const e = ell(x, y, r, r); c.fillStyle = bub; c.fill(e); c.strokeStyle = bl; c.lineWidth = 4; c.stroke(e); }
    bigCake(c, 0, 46, .92, t, lit, p.candles || 1); c.restore(); },
  photo(c, p, w, t) { // an old birthday photograph with a younger Puntey in it. kind: cake | friends | family. tilt; lift is the height of its middle
    c.save(); c.translate(0, p.lift ?? -300); c.rotate((p.tilt ?? -3) * Math.PI / 180); if (w < .6) blobShadow(c, 0, 0, 240, 190, '#F3D58A', .22); c.fillStyle = mix('#EFE8DA', '#FFFFFF', w); c.beginPath(); c.roundRect(-134, -102, 268, 224, 5); c.fill(); c.strokeStyle = mix('#8C8576', '#D8CFBE', w); c.lineWidth = 3; c.stroke(); c.save(); c.beginPath(); c.rect(-122, -90, 244, 178); c.clip(); partyPhoto(c, p.kind || 'cake', t); c.restore(); c.restore(); },
  breakfast(c, p, w, t) { // on a table (set y -118): one plate with toast and a mug. pour [from, to]: a coffee pot pours between those fractions of the scene; steam
    const lt = p._lt ?? 1, C = bgc(w), P = p.pour, on = P && lt > P[0] && lt < P[1], fillK = P ? clamp((lt - P[0]) / (P[1] - P[0])) : 1; c.fillStyle = '#DAD6E2'; c.fill(ell(-42, -2, 42, 7)); c.fillStyle = '#F8F6FB'; c.fill(ell(-42, -5, 40, 6)); c.fillStyle = '#B98046'; c.beginPath(); c.roundRect(-66, -20, 44, 14, 6); c.fill(); c.fillStyle = '#E7BE7E'; c.beginPath(); c.roundRect(-63, -23, 40, 12, 6); c.fill();
    c.fillStyle = mix('#8B7BC0', '#A08FD0', w); c.beginPath(); c.roundRect(22, -40, 38, 40, 6); c.fill(); c.strokeStyle = mix('#8B7BC0', '#A08FD0', w); c.lineWidth = 6; c.beginPath(); c.arc(62, -21, 10, -1.3, 1.3); c.stroke(); c.fillStyle = '#4E3424'; c.fill(ell(41, -39, 16, 3.5)); if (fillK > .4) { for (const i of [0, 1]) { const pts = []; for (let j = 0; j < 20; j++) { const q = j / 19; pts.push([34 + i * 14 + Math.sin(q * 6 - t * 2 + i) * 5, -46 - q * 42]); } c.save(); c.globalAlpha *= .45 * clamp((fillK - .4) * 3); stroke(c, pts, mix('#8E889E', '#B9B5C2', w), 4); c.restore(); } }
    if (P && lt < P[1] + .12) { const a = lt < P[0] ? clamp((lt - P[0] + .12) / .12) : lt > P[1] ? 1 - clamp((lt - P[1]) / .12) : 1; c.save(); c.globalAlpha *= clamp(a * 1.4); c.translate(100, -112 - (1 - a) * 10); c.rotate(-.62 * a); c.fillStyle = mix('#5B5668', '#C9C5D2', w); c.fill(new Path2D('M-26 -34 L26 -34 L34 34 L-34 34 Z')); c.fill(new Path2D('M-26 -28 L-46 -18 L-28 -6 Z')); c.strokeStyle = C.hot; c.lineWidth = 7; c.beginPath(); c.arc(34, 0, 20, -1.4, 1.4); c.stroke(); c.restore(); if (on) { c.strokeStyle = '#5E3F2B'; c.lineWidth = 6; c.lineCap = 'round'; c.beginPath(); c.moveTo(52, -98); c.quadraticCurveTo(43, -90, 42, -42); c.stroke(); } } },
  fridge(c, p, w, t) { // open 0-1 swings the door and lights the inside; cupcake: true until it is taken (take: fraction of the scene)
    const C = bgc(w), o = clamp(V(p, 'open', 0)), lt = p._lt ?? 1; box(c, -84, -350, 168, 350, 12, mix('#2B2834', '#E9E7EE', w), C.line); if (o > .02) { c.save(); c.globalAlpha *= o; c.fillStyle = mix('#D9E6EE', '#F4FAFD', w); c.beginPath(); c.roundRect(-74, -238, 148, 226, 6); c.fill(); for (const y of [-160, -88]) stroke(c, [[-72, y], [72, y]], '#A9B7C2', 4); c.fillStyle = '#B9CBB0'; c.beginPath(); c.roundRect(-60, -204, 24, 42, 5); c.fill(); c.fillStyle = '#E2C98E'; c.beginPath(); c.roundRect(30, -122, 36, 32, 4); c.fill(); c.fillStyle = '#9DB3CC'; c.beginPath(); c.roundRect(-62, -58, 40, 44, 5); c.fill(); if (!(p.take && lt > p.take)) cupcakeAt(c, 12, -162, .82, t); c.restore(); if (w < .6) blobShadow(c, 0, -120, 300, 230, '#CFE6F5', .42 * o); }
    const dw = 164 * Math.cos(o * 1.25); c.fillStyle = mix('#332F3D', '#F2F0F6', w); c.strokeStyle = C.line; c.lineWidth = 4; const q = new Path2D(`M-82 -244 L${-82 + dw} ${-244 - o * 16} L${-82 + dw} ${-6 + o * 18} L-82 -6 Z`); c.fill(q); c.stroke(q); stroke(c, [[-82 + dw * .88, -200 - o * 12], [-82 + dw * .88, -140 - o * 8]], C.hot, 7); stroke(c, [[-84, -248], [84, -248]], C.line, 4); stroke(c, [[64, -320], [64, -276]], C.hot, 7); },
  counter_top(c, p, w) { const C = bgc(w); box(c, -190, -136, 380, 18, 4, C.fill2, C.line); box(c, -180, -118, 360, 118, 4, C.fill, C.line); for (const x of [-60, 60]) stroke(c, [[x, -116], [x, 0]], C.line, 4); for (const x of [-80, 40, 80]) stroke(c, [[x, -84], [x, -60]], C.hot, 5); },
  shelf_wall(c, p, w) { const C = bgc(w); for (const x of [-70, 70]) box(c, x - 52, -440, 104, 74, 4, C.fill, C.line); for (const x of [-34, 34]) stroke(c, [[x, -412], [x, -394]], C.hot, 5); },
  matchbox(c, p, w) { c.fillStyle = mix('#6A5A8E', '#9C86D8', w); c.beginPath(); c.roundRect(-22, -14, 44, 14, 2); c.fill(); c.fillStyle = '#EDB23E'; c.fillRect(-12, -12, 24, 9); },
  keys(c, p, w) { c.strokeStyle = '#D9A93E'; c.lineWidth = 4; c.beginPath(); c.arc(-10, -7, 7, 0, TAU); c.stroke(); stroke(c, [[-3, -5], [18, -3]], '#D9A93E', 5); stroke(c, [[12, -3], [13, 2]], '#D9A93E', 4); },
  laptop(c, p, w, t) { const C = bgc(w); if (w < .7) blobShadow(c, 0, -50, 90, 70, '#9FD0FF', .25); box(c, -52, -76, 104, 70, 6, mix('#22304A', '#DCE8F4', w), C.hot); for (let i = 0; i < 4; i++) stroke(c, [[-38, -62 + i * 13], [-38 + (i * 37 + Math.floor(t * 2) * 13) % 62 + 14, -62 + i * 13]], mix('#7FA6D8', '#8FA6CF', w), 4); c.fillStyle = C.hot; c.beginPath(); c.roundRect(-64, -8, 128, 8, 3); c.fill(); },
  chart(c, p, w) { const C = bgc(w); box(c, -130, -450, 260, 170, 6, mix('#1D1B26', '#FFFFFF', w), C.line); for (let i = 0; i < 5; i++) { c.fillStyle = mix('#5E5486', '#B6A9DE', w); const h = [40, 62, 52, 84, 104][i]; c.fillRect(-104 + i * 44, -300 - h, 28, h); } stroke(c, [[-112, -300], [112, -300]], C.hot, 4); },
  groceries(c, p, w) { const C = bgc(w); for (const y of [-330, -220, -110]) { stroke(c, [[-230, y], [230, y]], C.line, 7); for (let i = 0; i < 11; i++) { const h = 40 + (i * 53 + y * -7) % 34, x = -218 + i * 40; c.fillStyle = mix(['#4B4560', '#3D4A5A', '#54493F', '#3F5148'][(i + Math.round(-y / 110)) % 4], ['#CDC3E2', '#C5D6E6', '#E6D6BE', '#C7DCCB'][(i + Math.round(-y / 110)) % 4], w); c.beginPath(); c.roundRect(x, y - 4 - h, 30, h, i % 3 ? 4 : 12); c.fill(); } } for (const x of [-232, 232]) stroke(c, [[x, -440], [x, 0]], C.line, 8); },
  cart(c, p, w, t) { const C = bgc(w); stroke(c, [[-96, -150], [-70, -142], [-50, -52], [62, -52]], C.hot, 7); c.fillStyle = mix('#2B2834', '#E9E7EE', w); const q = new Path2D('M-68 -136 L78 -124 L62 -66 L-54 -66 Z'); c.fill(q); c.strokeStyle = C.hot; c.lineWidth = 5; c.stroke(q); for (const [x, col, h] of [[-40, '#C9A46A', 34], [-8, '#8FBF9F', 46], [26, '#B98CA8', 30]]) { c.fillStyle = mix(col, '#FFFFFF', w * .25); c.beginPath(); c.roundRect(x, -130 - h * .4, 28, h, 6); c.fill(); } for (const x of [-40, 50]) { c.fillStyle = C.hot; c.fill(ell(x, -10, 11, 11)); stroke(c, [[x, -52], [x, -16]], C.hot, 5); } },
  car(c, p, w, t) { // seen from the side. dir 1 faces right. driver: a person's settings, or none. brake: red-free, warm tail light
    const C = bgc(w), b = mix(p.col || '#38344A', p.colW || '#D3CEDF', w); c.save(); c.scale(p.dir ?? 1, 1); blobShadow(c, 0, 2, 210, 16, '#000000', lerp(.8, .22, w)); c.fillStyle = b; const q = new Path2D('M-186 -30 L-186 -84 Q-184 -100 -160 -104 L-112 -112 L-74 -178 Q-68 -188 -52 -188 L52 -188 Q66 -188 76 -178 L118 -114 L168 -104 Q188 -98 188 -78 L188 -30 Z'); c.fill(q); c.strokeStyle = C.line; c.lineWidth = 4; c.stroke(q); const g = new Path2D('M-92 -112 L-62 -170 L56 -170 L96 -112 Z'); c.fillStyle = mix('#17202E', '#E6F1F8', w); c.fill(g);
    if (p.driver) { c.save(); c.clip(g); c.translate(-24, 26 - 60); c.scale(.47 * (p.dir ?? 1), .47); PROPS.person(c, { mood: 'tired', pose: 'reach', tangle: .4, ...p.driver }, w, t); c.restore(); } c.stroke(g); stroke(c, [[4, -170], [4, -112]], b, 9); for (const x of [-112, 112]) { c.fillStyle = mix('#0E0D13', '#6E687A', w); c.fill(ell(x, -28, 30, 30)); c.fillStyle = C.fill2; c.fill(ell(x, -28, 13, 13)); } c.fillStyle = '#FFE09A'; c.fill(ell(182, -76, 6, 9)); c.fillStyle = '#E8954A'; c.fill(ell(-182, -76, 5, 9)); c.restore(); },
  backpack(c, p, w) { const b = mix('#46608C', '#A9BFE6', w); c.fillStyle = b; c.beginPath(); c.roundRect(-34, -84, 68, 84, [26, 26, 10, 10]); c.fill(); c.fillStyle = mix('#36496C', '#8FA6CF', w); c.beginPath(); c.roundRect(-24, -40, 48, 32, 6); c.fill(); c.strokeStyle = b; c.lineWidth = 6; c.beginPath(); c.arc(0, -84, 11, Math.PI, 0); c.stroke(); },
  city(c, p, w, t) { // a night view through a big window: sky, stars, moon, far lit windows, one shooting-star-free, peaceful sky
    c.save(); box(c, -300, -470, 600, 330, 10, '#131C3A', bgc(w).line); c.beginPath(); c.roundRect(-298, -468, 596, 326, 9); c.clip(); const g = c.createLinearGradient(0, -470, 0, -140); g.addColorStop(0, '#0F1733'); g.addColorStop(1, '#3A3F70'); c.fillStyle = g; c.fillRect(-300, -470, 600, 330); const r = rng(5); for (let i = 0; i < 60; i++) { const x = -290 + r() * 580, y = -462 + r() * 190; c.globalAlpha = .35 + .5 * Math.abs(Math.sin(t * .8 + i * 2)); c.fillStyle = '#FFFFFF'; c.fill(ell(x, y, 1.6 + r() * 1.4, 1.6 + r())); } c.globalAlpha = 1; blobShadow(c, 190, -400, 90, 90, '#DCE3F2', .35); c.fillStyle = '#EEF1FA'; c.fill(ell(190, -400, 27, 27)); c.fillStyle = '#18213F'; c.fill(ell(201, -407, 23, 23)); let x = -300, i = 0; while (x < 300) { const bw = 38 + r() * 44, h = 50 + r() * 100; c.fillStyle = '#1B2140'; c.fillRect(x, -140 - h, bw - 3, h); for (let yy = -132 - h + 6; yy < -150; yy += 18) for (let xx = x + 6; xx < x + bw - 12; xx += 14) { const l = r(); if (l < .32) { c.fillStyle = l < .02 ? '#FFFFFF' : '#F3C97A'; c.globalAlpha = .85; c.fillRect(xx, yy, 6, 8); c.globalAlpha = 1; } } x += bw; i++; } c.restore(); stroke(c, [[0, -470], [0, -140]], bgc(w).line, 6); c.strokeStyle = bgc(w).line; c.lineWidth = 6; c.beginPath(); c.roundRect(-300, -470, 600, 330, 10); c.stroke(); stroke(c, [[-318, -136], [318, -136]], bgc(w).line, 12); },
});

/* ---------- scene ---------- */
const FLOOR = .81;
function paintWorld(c, W, H, sc, st, w, t, lt, portrait) {
  const u = Math.min(W / 640, H / 710), fy = H * (sc._floor ?? (portrait ? .74 : FLOOR));
  c.fillStyle = w > .5 ? '#FFFFFF' : '#000000'; c.fillRect(0, 0, W, H);
  // floor: a pool of light on black, a soft grey on white, so the shadow has something to fall on
  blobShadow(c, W * st.x, fy + 12 * u, 560 * u, 92 * u, w > .5 ? '#DAD7E0' : '#3A3647', w > .5 ? .9 : 1);
  if (w <= .5) blobShadow(c, W * st.x, fy - 230 * u, 420 * u, 400 * u, '#2A2638', .5);
  if (sc.warm) { const a = Array.isArray(sc.warm) ? lerp(sc.warm[0], sc.warm[1], ease(lt)) : sc.warm; if (a > .01) blobShadow(c, W * (sc.warmX ?? .8), fy - 340 * u, W * .85, H * .9, '#FFD98C', .55 * a); }
  for (const p of sc.bg || []) { const f = PROPS[p.prop]; if (!f) throw Error('Unknown prop: ' + p.prop); // move: [from, to] times its changes (0-1 of the scene); moveEase: in, out, linear
    const m = p.move ? clamp((lt - p.move[0]) / Math.max(.001, p.move[1] - p.move[0])) : clamp(lt), E = p.moveEase === 'in' ? m * m * m : p.moveEase === 'out' ? 1 - (1 - m) ** 3 : p.moveEase === 'linear' ? m : ease(m), L2 = (a, b, d) => b != null ? lerp(a ?? d, b, E) : (a ?? d);
    c.save(); c.translate(W * L2(p.x, p.toX, .5), fy - 26 * u + L2(p.y, p.toY, 0) * u); const sx = L2(p.sx, p.sxTo, 1), ss = L2(p.s, p.sTo, 1), k = u * ss * (p.flip ? -1 : 1); c.scale(k * sx, u * ss); c.globalAlpha = L2(p.alpha, p.alphaTo, 1);
    if (c.globalAlpha > .003) { const q = { ...(p.growTo != null ? { ...p, grow: lerp(p.grow ?? .4, p.growTo, E) } : p), _lt: lt, _mt: E, _d: sc._d }; f(c, q, w, t); } c.restore(); }
  (sc.words || []).forEach((txt, i, arr) => { if (!txt) return; // stray thoughts drift behind Puntey
    const r = rng(i * 97 + 5), side = i % 2 ? 1 : -1, rows = Math.ceil(arr.length / 2), row = Math.floor(i / 2);
    const size = 31 * u; c.font = `600 ${size}px PunteyFont, Inter, sans-serif`; const half = c.measureText(txt).width / 2, m = half + W * .11;
    const x = clamp(W * st.x + side * (portrait ? 190 : 330 + 120 * r()) * u, m, W - m), y = fy - (portrait ? 590 + row * 70 : 480 - row * (300 / Math.max(1, rows - 1 || 1)) * (rows > 1 ? .8 : 1)) * u + Math.sin(t * .9 + i) * 8 * u;
    c.save(); c.globalAlpha = clamp(lt * 5 - i * .35); c.translate(x, y); c.rotate((r() - .5) * .12); c.lineJoin = 'round'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = `600 ${size}px PunteyFont, Inter, sans-serif`; c.strokeStyle = w > .5 ? '#FFFFFF' : '#000000'; c.lineWidth = size * .4; c.strokeText(txt, 0, 0); label(c, txt, 0, 0, size, mix('#B3A9D6', '#77718A', w), 600); c.restore(); });
  const ks = u * st.scale * (AGES[st.age] || AGES.any).k, val = (v, d) => Array.isArray(v) ? lerp(v[0], v[1], ease(lt)) : v ?? d;
  const reachPts = (sc.reach || []).map(r => ({ x: (W * (r.x ?? .8) - W * st.x) / ks, y: (fy - 26 * u + (r.y ?? -160) * u - fy) / ks, sag: val(r.sag, .25), draw: clamp(val(r.draw, 1)), red: !!r.red, knot: r.knot !== false }));
  if (!sc.hide && st.lying > .5) { // asleep in bed: head on the pillow, blanket on top. Put a bed at the same x, s 1.25
    const bs = u * 1.25, k = u * .74; c.save(); c.translate(W * st.x, fy - 26 * u); c.save(); c.beginPath(); c.rect(-400 * bs, -500 * bs, 420 * bs, 500 * bs - 26 * bs); c.clip(); c.translate(112 * bs, -112 * bs - 8 * u); c.rotate(-Math.PI / 2 + .08); c.scale(k, k); drawPuntey(c, { ...st, noShadow: true, sit: 0, l: POSES.chest.r.map((v, i) => i % 2 ? v : -v), r: POSES.chest.r }, w, t * .6); c.restore();
    c.scale(bs, bs); const br = Math.sin(t * 1.5) * 2.5, bl = new Path2D(`M-52 -34 L-52 -128 Q-44 -${170 + br} 10 -${172 + br} Q96 -${166 + br} 150 -140 Q196 -118 192 -34 Z`); shaded(c, bl, mix('#2E3454', '#CFD6EE', w), mix('#232843', '#B7C0E0', w), -8, -6); c.strokeStyle = bgc(w).line; c.lineWidth = 3; c.stroke(bl); stroke(c, [[-50, -124], [-20, -120]], mix('#454C74', '#E6EAF8', w), 12); c.restore(); }
  else if (!sc.hide) { c.save(); c.translate(W * st.x, fy); c.scale(ks, ks); drawPuntey(c, { ...st, reachPts, lt }, w, t); c.restore(); }
}
function sceneAt(story, time) { let a = 0; for (let i = 0; i < story.scenes.length; i++) { const d = story.scenes[i].dur || 3; if (time < a + d || i === story.scenes.length - 1) return [story.scenes[i], time - a, d, a]; a += d; } }
const worldOf = s => s.world === 'white' ? 1 : s.world === 'black' ? 0 : MOODS[s.mood || 'neutral'].world;
/* ---------- optional end card: off unless the story has "endCard": { "text": "...", "tagline": "..." } ---------- */
const END_CARD = 4; // seconds, added after the last scene when the story asks for an end card
const cardOf = s => s.endCard && s.endCard.text ? s.endCard : null;
const filmLength = story => story.scenes.reduce((a, x) => a + (x.dur || 3), 0);
function drawEndCard(c, W, H, t, card) { // plain and optional: the film-maker's own name, with an optional line under it
  const portrait = H > W, ink = '#221A2C'; c.fillStyle = '#FFFFFF'; c.fillRect(0, 0, W, H);
  let size = W * (portrait ? .12 : .075); const font = s => `800 ${s}px Inter, "DejaVu Sans", sans-serif`; c.font = font(size);
  size *= Math.min(1, W * .84 / c.measureText(card.text).width);
  label2(card.text, H * .47, font(size), ease(t / .6));
  if (card.tagline) { const ts = W * (portrait ? .036 : .021); c.font = `500 ${ts}px Inter, "DejaVu Sans", sans-serif`; wrapLines(c, card.tagline, W * .84).forEach((l, i) => label2(l, H * .47 + size * .95 + i * ts * 1.4, `500 ${ts}px Inter, "DejaVu Sans", sans-serif`, ease(clamp((t - .8) / .8)))); }
  function label2(txt, y, f, a) { c.save(); c.globalAlpha = a; c.font = f; c.fillStyle = ink; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(txt, W / 2, y); c.restore(); }
}
function drawFrame(c, W, H, story, time) {
  if (cardOf(story) && time >= filmLength(story)) return drawEndCard(c, W, H, time - filmLength(story), cardOf(story));
  let [sc, lt, d] = sceneAt(story, time); sc = { ...sc, _d: d, _floor: sc.floorY ?? story.floor, _capY: sc.captionY ?? story.captionY }; const portrait = H > W, A = resolve(sc), w0 = worldOf(sc);
  let st = A, w1 = w0, q = 0;
  if (sc.to) { const tgt = { ...sc, ...sc.to }; if (sc.to.mood && sc.to.tangle === undefined) delete tgt.tangle; if (sc.to.mood && sc.to.pose === undefined) delete tgt.pose;
    const from = sc.at ?? d * .3, len = sc.over ?? Math.min(1.2, d * .5); q = clamp((lt - from) / len); st = blend(A, resolve(tgt), ease(q)); w1 = worldOf({ ...tgt, world: sc.to.world ?? (sc.to.mood ? undefined : sc.world) }); }
  const z = sc.zoom || [1, 1], k = lerp(z[0], z[1], ease(lt / d)), fy = H * (portrait ? .55 : .5);
  const pan = Array.isArray(sc.pan) ? lerp(sc.pan[0], sc.pan[1], (sc.panEase === 'linear' ? clamp(lt / d) : ease(lt / d))) : (sc.pan || 0);
  const paint = w => { c.fillStyle = w > .5 ? '#FFFFFF' : '#000000'; c.fillRect(0, 0, W, H); c.save(); c.translate(-pan * W, 0); c.translate(W * st.x, fy); c.scale(k, k); c.translate(-W * st.x, -fy); paintWorld(c, W, H, sc, st, w, time, lt / d, portrait); c.restore(); const lamps = () => { for (const l of sc.light || []) { const g = v => Array.isArray(v) ? lerp(v[0], v[1], ease(clamp((lt / d - (l.at ?? 0)) / Math.max(.001, (l.over ?? 1))))) : v, u = Math.min(W / 640, H / 710), a = g(l.a ?? .6) * (1 + (l.flicker ?? .05) * (Math.sin(time * 11) + Math.sin(time * 6.7)) / 2), r = (l.r ?? 260) * u; if (a <= .01) continue; // candlelight: warms whatever is near it, Puntey included
    c.save(); c.translate(-pan * W, 0); c.translate(W * st.x, fy); c.scale(k, k); c.translate(-W * st.x, -fy); c.translate(W * l.x, H * (sc._floor ?? (portrait ? .74 : FLOOR)) - 26 * u + (l.y ?? -235) * u); for (const [op, col, al] of [['soft-light', '#FFC86A', 1], ['lighter', '#FF9E3A', .16]]) { c.globalCompositeOperation = op; blobShadow(c, 0, 0, r, r, col, clamp(a * al)); } c.restore(); } };
    if (sc.dim) { const dv = Array.isArray(sc.dim) ? lerp(sc.dim[0], sc.dim[1], ease(lt / d)) : sc.dim; if (dv > 0) { c.fillStyle = `rgba(16,20,44,${dv})`; c.fillRect(0, 0, W, H); } } lamps(); overlay(c, W, H, sc, w, portrait, story.subs, time, lt / d); };
  paint(w0);
  const wr = sc.wipe ? lerp(sc.wipe[0], sc.wipe[1], ease(q)) : ease(q), wo = sc.wipeFrom || [st.x - pan, .5]; // wipe [r0, r1] lets the new world spread in stages; wipeFrom [x, y] in frame fractions
  if (w1 !== w0 && wr > 0) { const R = Math.hypot(W, H) * wr; c.save(); c.beginPath(); c.arc(W * wo[0], H * wo[1], Math.max(1, R), 0, TAU); c.clip(); paint(w1); c.restore(); } // the new world opens out from Puntey
}
function wrapLines(c, txt, max) { const lines = ['']; for (const word of String(txt).split(' ')) { const tr = (lines[lines.length - 1] + ' ' + word).trim(); if (c.measureText(tr).width > max && lines[lines.length - 1]) lines.push(word); else lines[lines.length - 1] = tr; } return lines; }
function balanced(c, txt, max) { let ls = wrapLines(c, txt, max); if (ls.length < 2) return ls; for (let m = max; m > max * .4; m *= .96) { const t = wrapLines(c, txt, m); if (t.length > ls.length) break; ls = t; } return ls; } // no single word left alone on the last line
function overlay(c, W, H, sc, w, portrait, subs, time, q = 0) { const u = Math.min(W / 640, H / 710);
  if (sc.counter) { // a small label in the top corner that tells the story without words: DAY 43, DRAFTS: 63
    const o = typeof sc.counter === 'string' ? { text: sc.counter } : sc.counter, from = o.from ?? 0, to = o.to ?? from;
    const n = Math.round(lerp(from, to, ease(clamp((q - (o.at ?? 0)) / Math.max(.01, (o.over ?? 1) - (o.at ?? 0)))))), txt = String(o.text).replace('{n}', n.toLocaleString('en-US'));
    const size = 21 * u * (o.size || 1); c.save(); c.font = `700 ${size}px PunteyFont, Inter, "DejaVu Sans", sans-serif`; c.textAlign = o.right ? 'right' : 'left'; c.textBaseline = 'middle';
    try { c.letterSpacing = `${size * .14}px`; } catch (e) {}
    c.globalAlpha = o.red ? .75 + .25 * Math.sin(time * 6) : .9; c.fillStyle = o.red ? RED(w) : mix('#B9B2CC', '#5A5368', w); c.fillText(txt.toUpperCase(), o.right ? W * .95 : W * .05, H * (portrait ? .06 : .08)); c.restore(); }
  if (sc.voice) { // the dark inner voice, in red, separate from Puntey's own white caption
    const size = 33 * u; c.save(); c.globalAlpha = clamp(q * 8); c.font = `italic 700 ${size}px PunteyFont, Inter, "DejaVu Sans", sans-serif`; // beside Puntey, on the side away from them, so it never sits on the hair; in 9:16 it goes above
    const top = portrait || W / H < 1.4, side = (sc.x ?? .5) <= .5 ? 1 : -1, vx = top ? W / 2 : W * (sc.voiceX ?? ((sc.x ?? .5) + side * .3)), max = top ? W * .8 : W * .36;
    const lines = balanced(c, sc.voice, max), y0 = H * (portrait ? .17 : top ? .15 : (sc.voiceY ?? .3)) - (lines.length - 1) * size * .62;
    lines.forEach((l, i) => { c.lineJoin = 'round'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.strokeStyle = w > .5 ? '#FFFFFF' : '#000000'; c.lineWidth = size * .35; c.strokeText(l, vx, y0 + i * size * 1.25); c.fillStyle = RED(w); c.fillText(l, vx, y0 + i * size * 1.25); }); c.restore(); }
  if (sc.message) { // the film's message, centred and larger than a caption
    const size = 50 * u * (sc.messageSize || 1); c.save(); c.globalAlpha = ease(clamp(q * 5)); c.font = `700 ${size}px Inter, "DejaVu Sans", sans-serif`; const lines = wrapLines(c, sc.message, W * .8), y0 = H * .46 - (lines.length - 1) * size * .62;
    lines.forEach((l, i) => label(c, l, W / 2, y0 + i * size * 1.25, size, w > .5 ? '#231B2E' : '#FFFFFF', 700)); c.restore(); }
  if (sc.headline) { const h = sc.headline, size = H * h.size; c.save(); c.font = `900 ${size}px Inter, "DejaVu Sans", sans-serif`; c.textAlign = h.align || 'left'; c.textBaseline = 'middle'; try { c.letterSpacing = `${-size * .025}px`; } catch (e) {} c.lineJoin = 'round'; h.lines.forEach((l, i) => { const y = H * h.y + i * size * 1.04; c.strokeStyle = w > .5 ? '#FFFFFF' : '#000000'; c.lineWidth = size * .2; c.strokeText(l, W * h.x, y); c.fillStyle = (h.colors || [])[i] || (w > .5 ? '#231B2E' : '#FFFFFF'); c.fillText(l, W * h.x, y); }); c.restore(); } // thumbnail text in stacked lines
  if (subs) { const hit = subs.find(x => time >= x[0] && time < x[1]); sc = { ...sc, caption: hit && hit[2] }; } if (!sc.caption && !sc.title) return; const col = w > .5 ? '#231B2E' : '#FFFFFF';
  if (sc.title) label(c, sc.title, W / 2, H * (portrait ? .12 : .085), 56 * u * (sc.titleSize || 1), col, 800, W * .92);
  if (sc.caption) { const size = 32 * u * (sc.captionSize || 1); c.save(); if (sc.capFade) c.globalAlpha = ease(clamp((q - sc.capFade[0]) / Math.max(.001, sc.capFade[1] - sc.capFade[0]))); c.font = `600 ${size}px PunteyFont, Inter, sans-serif`; const lines = balanced(c, sc.caption, W * .84); const y0 = portrait ? H * (sc._capY ?? .84) : H * (sc._capY ?? .93) - (lines.length - 1) * size * .62; lines.forEach((l, i) => label(c, l, W / 2, y0 + i * size * 1.25, size, col, 600)); c.restore(); } }

function drawSplit(c, W, H, left, right) { // the two-world picture: good mood on white, struggling on black
  const off = document.createElement('canvas'); off.width = Math.ceil(W / 2); off.height = H; const o = off.getContext('2d');
  [left, right].forEach((sc, i) => { drawFrame(o, off.width, H, { scenes: [{ dur: 10, ...sc }] }, 1.2); c.drawImage(off, i * Math.floor(W / 2), 0); });
}
