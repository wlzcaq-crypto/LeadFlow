// Живая улица первого экрана. WebGL без библиотек, одна сетка на всю сцену.
// Смысл: программа находит заведение (метка с карты), включает ему витрину и ставит над ним готовый сайт.
// Собирается в public/street.js командой npm run street.
const box = document.querySelector('.street'), cv = box && box.querySelector('canvas');
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches, conn = navigator.connection || {};
const PLATE = [5.7, 4.25, 0.55];

/* ── заведения: середина, линия витрины, ширина, глубина, высота ── */
const P = [
  { k: 'pizza', t: 'ПИЦЦА', x: -3.75, y: 1, w: 2.5, d: 2.1, h: 2.75 },
  { k: 'coffee', t: 'КОФЕ', x: -3.15, y: -3.35, w: 1.9, d: 1.4, h: 1.3 },
  { k: 'flowers', t: 'ЦВЕТЫ', x: 1.42, y: 1, w: 2.1, d: 2.1, h: 3.35 },
  { k: 'glamp', t: 'ГЛЭМПИНГ', x: 3.1, y: -3.1, w: 2, d: 1.9, h: 2.05 },
  { k: 'roof', t: 'КРОВЛЯ', x: -1.08, y: 1.1, w: 2.3, d: 1.9, h: 1.75 },
  { k: 'burger', t: 'БУРГЕРЫ', x: 4.02, y: 1, w: 2.35, d: 2.1, h: 1.95 },
];
const TILE = ['pizza', 'flowers', 'roof', 'glamp', 'burger', 'coffee']; // порядок картинок в img/sites.webp, 2 на 3
const LAMPS = [[-2.38, 0.62], [2.62, 0.62], [-1.5, -1.75], [1.45, -1.75]];

/* ── сетка ── */
const hex = (h) => [1, 3, 5].map((i) => (parseInt(h.substr(i, 2), 16) / 255) ** 2.2);
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const norm = (a) => { const l = Math.hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
let V, I, bi = -1;
const open = () => { V = []; I = []; };
const vx = (p, n, c, u, k) => V.push([p, n, c, u, k, bi]) - 1;
function quad(a, b, c, d, col, k = 0, uv) {
  const n = norm(cross(sub(b, a), sub(d, a))), u = uv || [[0, 0], [1, 0], [1, 1], [0, 1]];
  const q = [a, b, c, d].map((p, i) => vx(p, n, col, u[i], k));
  I.push(q[0], q[1], q[2], q[0], q[2], q[3]);
}
/* коробка со снятыми кромками: на них ложится свет */
function block(x, y, z, w, d, h, col, k = 0, ch = 0.025) {
  const r = (i) => { const W = w / 2 - i, D = d / 2 - i, c = ch; return [[-W + c, -D], [W - c, -D], [W, -D + c], [W, D - c], [W - c, D], [-W + c, D], [-W, D - c], [-W, -D + c]].map((p) => [x + p[0], y + p[1]]); };
  const o = r(0), q = r(ch), z1 = z + h - ch, z2 = z + h;
  for (let i = 0; i < 8; i++) {
    const j = (i + 1) % 8, L = Math.hypot(o[j][0] - o[i][0], o[j][1] - o[i][1]);
    quad([...o[i], z], [...o[j], z], [...o[j], z1], [...o[i], z1], col, k, [[0, z], [L, z], [L, z1], [0, z1]]);
    quad([...o[i], z1], [...o[j], z1], [...q[j], z2], [...q[i], z2], col);
  }
  const t = q.map((p) => vx([...p, z2], [0, 0, 1], col, p, 0));
  for (let i = 1; i < 7; i++) I.push(t[0], t[i], t[i + 1]);
}
/* точёная деталь: [радиус, высота, цвет] снизу вверх */
function lathe(x, y, z, pr, n = 20, k = 0) {
  let col = pr[0][2];
  for (let i = 0; i < pr.length - 1; i++) {
    const [r0, h0] = pr[i], [r1, h1, c] = pr[i + 1], l = Math.hypot(r1 - r0, h1 - h0) || 1, nr = (h1 - h0) / l, nz = -(r1 - r0) / l, b = V.length; col = c || col;
    for (let j = 0; j <= n; j++) { const a = j / n * 6.28319, C = Math.cos(a), S = Math.sin(a); vx([x + r0 * C, y + r0 * S, z + h0], [C * nr, S * nr, nz], col, [j / n, 0], k); vx([x + r1 * C, y + r1 * S, z + h1], [C * nr, S * nr, nz], col, [j / n, 1], k); }
    for (let j = 0; j < n; j++) { const q = b + j * 2; I.push(q, q + 2, q + 1, q + 1, q + 2, q + 3); }
  }
}
function ball(x, y, z, r, col, n = 12, k = 0, sz = 1) {
  const b = V.length, m = n / 2;
  for (let i = 0; i <= m; i++) for (let j = 0; j <= n; j++) { const a = j / n * 6.28319, e = (i / m - 0.5) * 3.14159, N = [Math.cos(a) * Math.cos(e), Math.sin(a) * Math.cos(e), Math.sin(e)]; vx([x + N[0] * r, y + N[1] * r, z + N[2] * r * sz], N, col, [0, 0], k); }
  for (let i = 0; i < m; i++) for (let j = 0; j < n; j++) { const q = b + i * (n + 1) + j; I.push(q, q + 1, q + n + 1, q + 1, q + n + 2, q + n + 1); }
}
/* наклонить вокруг оси x всё, что добавлено после отметки */
function tilt(from, a, y, z) { const C = Math.cos(a), S = Math.sin(a); for (let i = from; i < V.length; i++) { const v = V[i], p = v[0], n = v[1], Y = p[1] - y, Z = p[2] - z; v[0] = [p[0], y + Y * C - Z * S, z + Y * S + Z * C]; v[1] = [n[0], n[1] * C - n[2] * S, n[1] * S + n[2] * C]; } }

const C = {}; Object.entries({ brick: '#a8523c', cream: '#e9dcc6', dark: '#2a2c31', metal: '#6c7077', sage: '#7f9f8c', must: '#d9953a', wood: '#9a6a43', plum: '#5f6b85', leaf: '#3f7a4d', pine: '#2c5b43', red: '#c33a2c', white: '#f4f1ea', tile: '#8f3d30', bun: '#d98f3e', soil: '#5a4030', pink: '#e0718f', yel: '#f0bd3f', vio: '#8d6fc4', amber: '#f2a531' }).forEach(([k, v]) => { C[k] = hex(v); });
let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

function windows(x, y, z, w, rows, cols, fh) {
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    const W = w / cols, cx = x - w / 2 + W * (c + 0.5), z0 = z + r * fh, a = W * 0.56, h = fh * 0.58;
    block(cx, y - 0.01, z0 - 0.04, a + 0.1, 0.09, h + 0.1, C.white, 0, 0.012);
    quad([cx - a / 2, y - 0.058, z0], [cx + a / 2, y - 0.058, z0], [cx + a / 2, y - 0.058, z0 + h], [cx - a / 2, y - 0.058, z0 + h], [rnd(), rnd(), 0], 2);
    block(cx, y - 0.05, z0 - 0.07, a + 0.18, 0.13, 0.04, C.white, 0, 0.01);
  }
}
/* витрина: стекло, за ним видна комната; дверь, навес, вывеска */
function shop(s, i, tone, stripe, sz) {
  const { x, y, w } = s, L = x - w / 2 + 0.14, dw = 0.42, gw = w - 0.28 - dw - 0.1, f = y - 0.035, h = sz || 0.72;
  block(x, y - 0.01, 0, w - 0.1, 0.1, h + 0.3, tone, 0, 0.02);
  const g = (a, z, W, H, sd) => quad([a, f - 0.03, z], [a + W, f - 0.03, z], [a + W, f - 0.03, z + H], [a, f - 0.03, z + H], [W, H, sd], 1);
  g(L, 0.16, gw, h, i / 8); g(L + gw + 0.1, 0.03, dw, h + 0.13, i / 8 + 0.05);
  block(L + gw / 2, f - 0.03, 0.15, 0.03, 0.05, h + 0.02, tone, 0, 0.005);
  block(L + gw + 0.19, f - 0.05, 0.36, 0.025, 0.04, 0.2, C.cream, 0, 0.005);
  const z = h + 0.3, D = 0.5, a = [x - w / 2 + 0.05, f, z + 0.1], n = 9;
  if (stripe) for (let q = 0; q < n; q++) { const u = (w - 0.1) / n, x0 = a[0] + q * u, c = q % 2 ? C.white : stripe;
    quad([x0, f - D, z - 0.16], [x0 + u, f - D, z - 0.16], [x0 + u, f, z + 0.1], [x0, f, z + 0.1], c, 5); quad([x0, f - D, z - 0.25], [x0 + u, f - D, z - 0.25], [x0 + u, f - D, z - 0.16], [x0, f - D, z - 0.16], c, 5); quad([x0 + u, f - D + 0.005, z - 0.16], [x0, f - D + 0.005, z - 0.16], [x0, f, z + 0.09], [x0 + u, f, z + 0.09], c, 5); }
  sign(x, f - 0.06, z + 0.14, Math.min(w - 0.3, 1.9), i);
}
function sign(x, y, z, w, i) {
  const h = w * 0.235; block(x, y + 0.03, z, w, 0.08, h, C.dark, 0, 0.015);
  const u = (i % 2) / 2, v = Math.floor(i / 2) / 4; quad([x - w / 2, y - 0.014, z], [x + w / 2, y - 0.014, z], [x + w / 2, y - 0.014, z + h], [x - w / 2, y - 0.014, z + h], C.white, 3, [[u, v + 0.25], [u + 0.5, v + 0.25], [u + 0.5, v], [u, v]]);
}
function house(s, col, k, trim) {
  block(s.x, s.y + s.d / 2, 0, s.w, s.d, s.h, col, k, 0.03);
  block(s.x, s.y + s.d / 2, s.h - 0.1, s.w + 0.14, s.d + 0.14, 0.12, trim, 0, 0.03);
  /* парапет, вытяжка */
  [[0, -1], [0, 1]].forEach(([, q]) => block(s.x, s.y + s.d / 2 + q * (s.d / 2), s.h, s.w + 0.1, 0.09, 0.14, trim, 0, 0.015));
  [-1, 1].forEach((q) => block(s.x + q * (s.w / 2), s.y + s.d / 2, s.h, 0.09, s.d, 0.14, trim, 0, 0.015));
  block(s.x + s.w * 0.26, s.y + s.d * 0.76, s.h, 0.42, 0.34, 0.24, C.metal, 0, 0.02);
}
const tree = (x, y, h, r) => { lathe(x, y, 0, [[0.045, 0, C.soil], [0.03, h]], 8); [[0, 0, 0, 1], [0.5, 0.2, -0.3, 0.7], [-0.45, 0.3, -0.2, 0.72], [0.1, -0.5, -0.25, 0.68]].forEach((q) => ball(x + q[0] * r, y + q[1] * r, h + (0.5 + q[2]) * r, r * q[3], C.leaf, 12, 4)); };
const pine = (x, y, h) => { lathe(x, y, 0, [[0.05, 0, C.soil], [0.04, 0.25]], 8); for (let i = 0; i < 4; i++) { const t = i / 4, r = h * 0.27 * (1 - t * 0.78); lathe(x, y, 0.2 + h * 0.8 * t, [[r * 0.2, 0.03, C.pine], [r, 0], [r * 0.12, h * 0.34]], 14, 4); } };

function city() {
  open();
  const [a, b, c, g, r, u] = P; let m;
  bi = 0; house(a, C.brick, 6, C.cream); shop(a, 0, C.dark, C.red); windows(a.x, a.y, 1.62, a.w - 0.2, 2, 3, 0.55); 
  m = V.length; { const X = a.x - 0.3, Y = a.y + 0.55, Z = a.h; lathe(X, Y, Z, [[0.02, 0, C.metal], [0.03, 0.2, C.metal]], 8); lathe(X, Y, Z + 0.2, [[0, 0, C.bun], [0.7, 0], [0.76, 0.05], [0.74, 0.12], [0.64, 0.12], [0.6, 0.08, C.yel], [0, 0.085, C.yel]], 36); [[0, 0.1], [0.38, 0.1], [-0.3, 0.26], [0.1, -0.36], [-0.28, -0.24], [0.2, 0.42]].forEach((q) => lathe(X + q[0], Y + q[1], Z + 0.28, [[0.115, 0, C.red], [0.105, 0.025], [0, 0.03]], 14)); tilt(m, 1.02, Y, Z + 0.06); for (let i = m; i < V.length; i++) V[i][0][2] += 0.55; }
  bi = 1; house(b, C.cream, 0, C.wood); shop(b, 1, C.soil, C.leaf, 0.6);
  lathe(b.x - 0.25, b.y + 0.65, b.h, [[0.2, 0, C.white], [0.3, 0.3], [0.305, 0.3, C.soil], [0.325, 0.5], [0.315, 0.5, C.white], [0.335, 0.64], [0.36, 0.64, C.soil], [0.36, 0.7], [0.32, 0.72], [0.3, 0.78], [0, 0.79]], 28);
  bi = 2; house(c, C.sage, 0, C.white); shop(c, 2, C.white, C.pink); windows(c.x, c.y, 1.62, c.w - 0.15, 3, 2, 0.57);
  { const X = c.x - 0.2, Y = c.y + 0.45, Z = c.h; lathe(X, Y, Z, [[0.035, 0, C.leaf], [0.035, 0.62]], 8); for (let i = 0; i < 6; i++) { const q = i / 6 * 6.28319; ball(X + Math.cos(q) * 0.3, Y, Z + 0.8 + Math.sin(q) * 0.3, 0.2, C.pink, 14, 0); } ball(X, Y - 0.08, Z + 0.8, 0.19, C.yel, 14); ball(X + 0.17, Y, Z + 0.25, 0.12, C.leaf, 10, 0, 0.5);
    [[-0.9, C.pink], [-0.62, C.yel], [-0.34, C.vio], [0.96, C.red]].forEach(([q, col]) => { lathe(c.x + q, c.y - 0.3, 0, [[0.07, 0, C.metal], [0.1, 0.2], [0, 0.2, C.leaf]], 12); for (let i = 0; i < 6; i++) ball(c.x + q + (rnd() - 0.5) * 0.17, c.y - 0.3 + (rnd() - 0.5) * 0.17, 0.27 + rnd() * 0.09, 0.05, col, 8); }); }
  /* глэмпинг: шалаш из двух скатов, стеклянный торец, настил, сосны */
  bi = 3; { const { x, y, w, d, h } = g, z = 0.12, H = w / 2, F = y + 0.35, T = 0.09;
    block(x, y + d / 2 - 0.1, 0, w + 0.3, d + 0.6, z, C.wood, 7, 0.02);
    [-1, 1].forEach((q) => { const A = [x + q * H, F - 0.12, z], B = [x + q * H, y + d, z], D = [x, y + d, h], E = [x, F - 0.12, h], n = [q * T, 0, 0.05], up = (p) => [p[0] + n[0], p[1], p[2] + n[2]], o = q > 0 ? (...v) => quad(...v) : (p0, p1, p2, p3, ...v) => quad(p1, p0, p3, p2, ...v);
      o(up(A), up(B), up(D), up(E), C.dark, 8); o(up(A), up(E), E, A, C.wood); });
    const t = [[x - H + 0.06, F, z], [x + H - 0.06, F, z], [x, F, h - 0.1]], q = t.map((p) => vx(p, [0, -1, 0], [w, h, 0.4], [(p[0] - x) / w + 0.5, (p[2] - z) / h], 1)); I.push(...q);
    const e = [[x + H, y + d, z], [x - H, y + d, z], [x, y + d, h]].map((p) => vx(p, [0, 1, 0], C.wood, [0, 0], 0)); I.push(...e);
    block(x, F - 0.03, z, 0.04, 0.05, h - 0.25, C.wood, 0, 0.008); block(x, F - 0.03, z + 0.82, 1.1, 0.05, 0.04, C.wood, 0, 0.008);
    sign(x - 0.1, y - 0.42, 0.16, 1.15, 3); 
    bi = -1; pine(x + 1.5, y + 1.7, 2.1); pine(x + 1.75, y + 0.8, 1.5); pine(x - 1.35, y + 1.55, 1.7); pine(x + 1.6, y - 0.35, 1.05); }
  /* кровля: дом с двускатной крышей */
  bi = 4; { const { x, y, w, d, h } = r; block(x, y + d / 2, 0, w, d, h, C.plum, 0, 0.03); shop(r, 4, C.white, null);
    const o = 0.18, H = 1.1, m0 = y + d / 2, z = h - 0.02; 
    quad([x - w / 2 - o, y - o, z - 0.1], [x + w / 2 + o, y - o, z - 0.1], [x + w / 2 + o, m0, z + H], [x - w / 2 - o, m0, z + H], C.tile, 9, [[0, 0], [w, 0], [w, 1.5], [0, 1.5]]);
    quad([x + w / 2 + o, y + d + o, z - 0.1], [x - w / 2 - o, y + d + o, z - 0.1], [x - w / 2 - o, m0, z + H], [x + w / 2 + o, m0, z + H], C.tile, 9, [[0, 0], [w, 0], [w, 1.5], [0, 1.5]]);
    [-1, 1].forEach((q) => { const X = x + q * w / 2, t = [[X, y, z], [X, y + d, z], [X, m0, z + H - 0.08]].map((p) => vx(p, [q, 0, 0], C.plum, [0, 0], 0)); I.push(...t); block(X + q * o, m0, z + H - 0.05, 0.05, 0.2, 0.08, C.white, 0, 0.01); });
    block(x, m0, z + H - 0.05, w + 2 * o, 0.12, 0.09, C.tile, 0, 0.02); block(x + 0.62, m0 - 0.42, z + 0.35, 0.28, 0.28, 0.85, C.brick, 6, 0.02); block(x + 0.62, m0 - 0.42, z + 1.2, 0.36, 0.36, 0.07, C.cream, 0, 0.015); }
  bi = 5; house(u, C.must, 0, C.dark); shop(u, 5, C.dark, C.yel);
  lathe(u.x - 0.3, u.y + 0.85, u.h + 0.05, [[0.5, 0, C.bun], [0.62, 0.05], [0.62, 0.15], [0.55, 0.19], [0.7, 0.2, C.leaf], [0.7, 0.25], [0.6, 0.26], [0.65, 0.27, C.soil], [0.65, 0.4], [0.6, 0.41], [0.68, 0.42, C.yel], [0.68, 0.45], [0.58, 0.46], [0.64, 0.47, C.bun], [0.63, 0.6], [0.55, 0.74], [0.38, 0.85], [0.18, 0.9], [0, 0.91]], 32);
  /* улица */
  bi = -1; LAMPS.forEach(([x, y]) => { lathe(x, y, 0, [[0.06, 0, C.dark], [0.03, 0.1], [0.022, 1.5]], 8); ball(x, y, 1.58, 0.09, C.white, 12, 11); });
  tree(-0.75, -2.75, 0.75, 0.42); tree(0.55, -3.3, 0.6, 0.34); tree(-5.1, -2.2, 0.7, 0.36); tree(5.15, 0.62, 0.55, 0.26);
  block(-0.1, -2.3, 0.16, 0.8, 0.22, 0.05, C.wood, 7, 0.01); [-0.3, 0.3].forEach((q) => block(-0.1 + q, -2.3, 0, 0.05, 0.18, 0.17, C.dark, 0, 0.01));
  return mesh();
}
function mesh() { const A = new Float32Array(V.length * 13); V.forEach((v, i) => A.set([...v[0], ...v[1], ...v[2], ...v[3], v[4], v[5]], i * 13)); return { A, I: new Uint16Array(I) }; }
function plate() { open(); bi = -1; const [X, Y, R] = PLATE, r = []; [[1, 1, 0], [-1, 1, 1], [-1, -1, 2], [1, -1, 3]].forEach((q) => { for (let i = 0; i <= 10; i++) { const a = (q[2] + i / 10) * 1.5708; r.push([q[0] * (X - R) + R * Math.cos(a), q[1] * (Y - R) + R * Math.sin(a)]); } });
  r.forEach((p, i) => { const q = r[(i + 1) % r.length]; quad([...p, -0.34], [...q, -0.34], [...q, 0], [...p, 0], C.dark, 12); });
  const t = r.map((p) => vx([...p, 0], [0, 0, 1], C.dark, p, 10)); for (let i = 1; i < t.length - 1; i++) I.push(t[0], t[i], t[i + 1]); return mesh(); }
function car(col) { open(); bi = -1; block(0, 0, 0.09, 0.86, 0.4, 0.17, hex(col), 0, 0.05); block(-0.04, 0, 0.25, 0.5, 0.34, 0.16, C.dark, 0, 0.06);
  [-0.26, 0.26].forEach((x) => [-0.19, 0.19].forEach((y) => { const m = V.length; lathe(x, y, 0.09, [[0, -0.03, C.soil], [0.085, -0.03], [0.085, 0.03], [0, 0.03]], 12); tilt(m, 1.5708, y, 0.09); }));
  [-0.13, 0.13].forEach((y) => { block(0.425, y, 0.15, 0.03, 0.08, 0.05, C.white, 11, 0.005); block(-0.425, y, 0.15, 0.03, 0.08, 0.05, [0.9, 0.03, 0.02], 11, 0.005); }); return mesh(); }
function pin() { open(); bi = -1; const pr = [[0, 0, C.amber]]; for (let i = 1; i <= 16; i++) { const a = -0.62 + i / 16 * 2.19; pr.push([Math.cos(a) * 0.3, 0.6 + Math.sin(a) * 0.3]); } lathe(0, 0, 0, pr, 28, 13); ball(0.088, -0.19, 0.72, 0.145, C.dark, 16); return mesh(); }

/* ── шейдеры ── */
const VS = `precision highp float;attribute vec3 p,n,c;attribute vec2 u;attribute vec2 k;uniform mat4 M;uniform vec4 O;uniform float F,Z;uniform vec4 L[6];varying vec3 w,m,q;varying vec2 t;varying float K,o;
void main(){vec3 a=p*O.w;a.x*=F;a+=O.xyz;w=a;m=n;m.x*=F;q=c;t=u;K=k.x;o=k.y<-.5?0.:L[int(k.y+.5)].w;gl_Position=M*vec4(a.xy,a.z*Z,1.);}`;
const FS = `precision highp float;varying vec3 w,m,q;varying vec2 t;varying float K,o;uniform vec3 E;uniform vec4 L[6],S[4],X[6],J;uniform float Z,T;uniform sampler2D A;
float h1(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x*7.13+p.y);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y);}
float rb(vec2 p,vec2 b,float r){vec2 d=abs(p)-b+r;return length(max(d,0.))+min(max(d.x,d.y),0.)-r;}
vec3 tone(vec3 c){c=1.-exp(-c*1.25);return pow(c,vec3(1./2.2));}
const vec3 WARM=vec3(1.,.62,.27);
vec3 lit(vec3 p,vec3 n){vec3 a=mix(vec3(.035,.042,.062),vec3(.085,.105,.16),n.z*.5+.5)+vec3(.21,.265,.41)*max(dot(n,normalize(vec3(-.55,-.5,.72))),0.);
for(int i=0;i<6;i++){vec3 d=L[i].xyz-p;float r=dot(d,d);a+=WARM*L[i].w*max(dot(n,d)/sqrt(r+.01)*.75+.25,0.)*3./(1.+r*1.7);}
for(int i=0;i<4;i++){vec3 d=S[i].xyz-p;float r=dot(d,d);a+=vec3(1.,.8,.55)*max(dot(n,d)/sqrt(r+.01)*.8+.2,0.)*.6/(1.+r*1.5);}return a;}
/* комната за стеклом: луч упирается в стену, пол или потолок */
vec3 room(vec2 u,vec3 v,vec2 s,float sd,float on){vec3 p=vec3(u.x*s.x,0.,u.y*s.y),r=v;r.y=max(r.y,.05);float D=.75,tx=((r.x>0.?s.x:0.)-p.x)/(abs(r.x)<1e-3?1e-3:r.x),ty=D/r.y,tz=((r.z>0.?s.y:0.)-p.z)/(abs(r.z)<1e-3?1e-3:r.z),f=min(tx,min(ty,tz));vec3 h=p+r*f;vec3 c;
if(f==ty){vec2 g=vec2(h.x*7.,h.z*6.5);vec2 i=floor(g),e=fract(g);float a=h1(i+sd*91.);c=vec3(.55,.34,.18);if(sd>.39)c*=(.75+.25*step(.1,fract(h.x*6.)))*(.5+.8*h.z/s.y);else if(e.y<.1)c=vec3(.2,.11,.06);else if(e.x>.12&&e.x<.86&&e.y<.3+a*.5)c=mix(vec3(.95,.62,.34),.5+.5*cos(6.28*(a*.9+sd)+vec3(0.,1.7,3.6)),.38);c*=.55+.6*h.z/s.y;}
else if(f==tz)c=r.z>0.?vec3(1.5,1.25,.9):vec3(.4,.25,.15)*(1.-h.y*.5);else c=vec3(.62,.42,.25)*(.9-h.y*.35);
return c*mix(.015,1.35,on)*mix(vec3(.6,.75,1.),vec3(1.,.82,.6),on);}
void main(){vec3 n=normalize(m),v=normalize(w-E);
if(Z<0.){vec3 a=vec3(w.xy,-w.z);float f=E.z/(E.z+w.z);if(rb(mix(E.xy,w.xy,f),vec2(${PLATE[0]},${PLATE[1]}),${PLATE[2]})>0.)discard;}
vec3 c=q,e=vec3(0.);float al=1.;
if(K>9.5&&K<10.5){ /* земля: мостовая, дорога, трава у глэмпинга, разметка */
 vec2 p=w.xy;float y=p.y+.55,rd=smoothstep(.93,.91,abs(y)),wet=smoothstep(.35,.7,vn(p*1.3)),gr=smoothstep(2.35,2.3,length((p-vec2(3.3,-2.9))*vec2(.85,1.25))+vn(p*3.)*.12)*(1.-step(-1.6,p.y));
 vec2 g=abs(fract(p*3.2+vec2(floor(p.y*3.2)*.5,0.))-.5);float jn=smoothstep(.5,.455,max(g.x,g.y));
 c=mix(vec3(.16,.155,.15)*(.55+.45*jn)*(.9+.2*h1(floor(p*3.2+vec2(floor(p.y*3.2)*.5,0.)))),vec3(.028,.03,.035)*(.8+.5*vn(p*14.)),rd);c=mix(c,vec3(.05,.11,.05)*(.7+.6*vn(p*16.)),gr);
 float mk=step(abs(y),.02)*step(.5,fract(p.x*1.1))*step(.75,abs(p.x-.3));mk=max(mk,step(abs(p.x-.3),.42)*step(.5,fract(y*3.6))*step(abs(y),.84));c=mix(c,vec3(.42),mk*.8*rd);
 c+=vec3(.14)*smoothstep(.05,.03,abs(abs(y)-.95));
 float oc=1.;for(int i=0;i<6;i++){vec2 d=abs(p-X[i].xy)-X[i].zw;float s=length(max(d,0.));oc*=1.-.62*exp(-s*5.);}
 vec3 l=lit(w,vec3(0.,0.,1.));for(int i=0;i<2;i++){vec2 h=i==0?J.xy:J.zw;float s=i==0?1.:-1.;vec2 d=(p-h)*vec2(s,1.);l+=vec3(1.,.92,.75)*1.7*step(.3,d.x)*exp(-d.x*.9)*smoothstep(.16+d.x*.34,.02,abs(d.y));}
 c*=l*oc;al=mix(.9,mix(.66,.36,wet),rd);al=mix(al,1.,gr);al=mix(al,al*.82,pow(1.-abs(v.z),3.));
}else if(K>.5&&K<1.5){c=room(t,v,q.xy,q.z,o);c+=vec3(.05,.065,.09)*(.35+pow(1.-abs(dot(v,n)),2.)*3.);vec2 s=min(t,1.-t)*q.xy;c*=mix(.35,1.,smoothstep(0.,.05,min(s.x,s.y)));}
else if(K>1.5&&K<2.5){float a=step(q.x,.25+o*.5)*max(o,.35);vec3 g=vec3(.03,.045,.075)+vec3(.05,.07,.1)*t.y;c=mix(g,vec3(1.,.56,.2)*(1.15+.55*t.y)*(.6+q.y*.6),a);float cr=step(abs(t.x-.5),.04)+step(abs(t.y-.62),.035);c*=cr>0.?.25:1.;}
else if(K>2.5&&K<3.5){float a=texture2D(A,t).a;c=mix(vec3(.02,.022,.027),mix(vec3(.16,.17,.19),vec3(3.,1.5,.5),o),a);c+=WARM*o*.07;}
else if(K>10.5&&K<11.5)c=q.g>.5?vec3(2.6,2.1,1.4):vec3(1.9,.1,.05);
else if(K>11.5&&K<12.5){c=vec3(.05,.053,.06)*lit(w,n)*3.+vec3(.11,.12,.14)*smoothstep(-.035,-.005,w.z);}
else if(K>12.5){float f=pow(1.-abs(dot(v,n)),3.);c=q*(.5+.75*max(dot(n,normalize(vec3(-.5,-.6,.7))),0.))+f*.35+smoothstep(.9,.97,dot(reflect(v,n),normalize(vec3(-.5,-.4,.75))))*.6;}
else{float g=1.;if(K>5.5&&K<6.5){vec2 b=vec2(t.x*5.,t.y*13.);b.x+=mod(floor(b.y),2.)*.5;vec2 f=fract(b);g=(step(.07,f.x)*step(.13,f.y)*.28+.72)*(.84+.3*h1(floor(b)));}
 else if(K>6.5&&K<7.5)g=.72+.28*step(.12,fract(w.y*9.));else if(K>7.5&&K<8.5)g=.7+.5*step(.1,fract(w.z*7.));
 else if(K>8.5&&K<9.5){vec2 b=vec2(t.x*7.,t.y*8.);b.x+=mod(floor(b.y),2.)*.5;g=(.55+.55*smoothstep(0.,.5,fract(b.y)))*(.85+.3*h1(floor(b)))*(.8+.2*smoothstep(0.,.12,abs(fract(b.x)-.5)*2.-.0));}
 else if(K>3.5&&K<4.5)g=.7+.6*vn(w.xy*9.+w.z*7.);
 vec3 l=lit(w,n);l*=mix(mix(.6,1.,smoothstep(0.,.5,w.z)),1.,abs(n.z));if(K>4.5&&K<5.5)l+=WARM*o*.5;c=q*g*l+pow(1.-abs(dot(v,n)),4.)*vec3(.03,.04,.06);}
c=tone(c);c=mix(vec3(dot(c,vec3(.3,.59,.11))),c,1.16);if(Z<0.)c*=exp(-w.z*.42);gl_FragColor=vec4(c*al,al);}`;
/* экран с готовым сайтом и мягкий свет у витрины */
const VS2 = 'precision highp float;attribute vec2 p;uniform mat4 M;uniform vec3 O,R,U;varying vec2 t;void main(){t=p*.5+.5;gl_Position=M*vec4(O+R*p.x+U*p.y,1.);}';
const FS2 = `precision highp float;varying vec2 t;uniform sampler2D A;uniform vec4 B;uniform float W;void main(){if(W<.5){float d=length(t-.5)*2.;float a=pow(max(0.,1.-d),2.4)*B.w;gl_FragColor=vec4(vec3(1.,.6,.25)*a,0.);return;}
vec2 s=vec2(1.6,1.),p=(t-.5)*s*2.,b=abs(p)-s+.1;float d=length(max(b,0.))+min(max(b.x,b.y),0.)-.1,e=.012;float a=smoothstep(e,-e,d);vec2 i=(t-.5)*1.055+.5;vec3 c=texture2D(A,B.xy+vec2(clamp(i.x,.002,.998),1.-clamp(i.y,.002,.998))*vec2(.5,.3125)).rgb;float fr=smoothstep(-.065,-.05,d);c=mix(c,vec3(.93,.95,.98),fr*.55);gl_FragColor=vec4(c*a,a)*B.w;}`;

const ease = (x) => 1 - (1 - Math.min(1, Math.max(0, x))) ** 3, back = (x) => { x = Math.min(1, Math.max(0, x)) - 1; return 1 + 2.2 * x ** 3 + 1.2 * x ** 2; };
const mv = (T, D, el, az, f, asp) => { const ce = Math.cos(el), se = Math.sin(el), ca = Math.cos(az), sa = Math.sin(az), z = [sa * ce, -ca * ce, se], x = [ca, sa, 0], y = [-sa * se, ca * se, ce], E = T.map((t, i) => t + z[i] * D), n = D * 0.4, F = D * 2, A = (F + n) / (n - F), B = 2 * F * n / (n - F), dt = (a) => -(a[0] * E[0] + a[1] * E[1] + a[2] * E[2]), X = [...x, dt(x)], Y = [...y, dt(y)], Q = [...z, dt(z)], m = []; for (let i = 0; i < 4; i++) m.push(X[i] * f / asp, Y[i] * f, Q[i] * A + (i === 3 ? B : 0), -Q[i]); return { m, E, x, y, z }; };

function start() {
  const g = cv.getContext('webgl', { alpha: true, antialias: true, premultipliedAlpha: true, powerPreference: 'high-performance' });
  if (!g) return;
  const prog = (v, f) => { const p = g.createProgram(); [[g.VERTEX_SHADER, v], [g.FRAGMENT_SHADER, f]].forEach(([t, s]) => { const h = g.createShader(t); g.shaderSource(h, s); g.compileShader(h); g.attachShader(p, h); p[t] = h; }); g.linkProgram(p); return p; };
  const A = prog(VS, FS), B = prog(VS2, FS2), par = g.getExtension('KHR_parallel_shader_compile');
  const buf = (d, el) => { const b = g.createBuffer(), t = el ? g.ELEMENT_ARRAY_BUFFER : g.ARRAY_BUFFER; g.bindBuffer(t, b); g.bufferData(t, d, g.STATIC_DRAW); return b; };
  const up = (m) => ({ b: buf(m.A), i: buf(m.I, 1), n: m.I.length });
  const M = { city: up(city()), plate: up(plate()), c0: up(car('#d9dde2')), c1: up(car('#a33a2e')), pin: up(pin()) }, sq = buf(new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]));
  const tex = (src) => { const t = g.createTexture(); g.bindTexture(g.TEXTURE_2D, t); g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, g.RGBA, g.UNSIGNED_BYTE, src); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MIN_FILTER, g.LINEAR_MIPMAP_LINEAR); g.generateMipmap(g.TEXTURE_2D); return t; };
  let signs, sites;
  const letters = () => { const c = document.createElement('canvas'), k = c.getContext('2d'); c.width = c.height = 1024; k.textAlign = 'center'; k.textBaseline = 'middle'; k.font = '800 188px "Sofia Sans Extra Condensed",sans-serif'; if ('letterSpacing' in k) k.letterSpacing = '8px'; P.forEach((s, i) => { let f = 226; do k.font = `800 ${f -= 6}px "Sofia Sans Extra Condensed",sans-serif`; while (k.measureText(s.t).width * 0.47 > 440); k.setTransform(0.47, 0, 0, 1, 256 + i % 2 * 512, 138 + Math.floor(i / 2) * 256); k.fillText(s.t, 0, 0); }); if (signs) g.deleteTexture(signs); signs = tex(c); };
  letters(); document.fonts.load('800 188px "Sofia Sans Extra Condensed"', 'Пицца').then(() => { letters(); go(); });
  const im = new Image(); im.onload = () => { const c = document.createElement('canvas'); c.width = c.height = Math.min(2048, g.getParameter(g.MAX_TEXTURE_SIZE)); c.getContext('2d').drawImage(im, 0, 0, c.width, c.width * 0.9375); sites = tex(c); go(); }; im.src = '/img/sites.webp';

  const UN = {}; let st = { lit: P.map(() => 0), cur: -1, t: 0, auto: !calm }, yaw = 0, vy = 0, el = 0, mx = 0, px = Math.min(2, devicePixelRatio || 1), W = 0, H = 0, raf = 0, last = 0, seen = true, ready = false, time = 0, drag = null, slow = 0, frozen = false, rest = 0, cam;
  const loc = (p, n) => { const k = (p === A ? 'a' : 'b') + n; return k in UN ? UN[k] : (UN[k] = g.getUniformLocation(p, n)); };
  function size() { W = cv.clientWidth; H = cv.clientHeight; const s = Math.min(px, Math.sqrt(2.4e6 / (W * H || 1))); cv.width = W * s; cv.height = H * s; }
  const say = (i, phase) => box.dispatchEvent(new CustomEvent('street', { detail: { k: P[i].k, phase } }));
  function pick(i, hand) { if (hand) st.hold = 9; if (st.cur >= 0 && st.cur !== i) st.old = { i: st.cur, v: st.scr || 0 }; st.from = st.pos; st.cur = i; st.t = calm || frozen ? 9 : 0; st.p = -1; go(); }
  const top = (i) => P[i].h + (P[i].k === 'glamp' ? 0.1 : P[i].k === 'flowers' ? 1.2 : P[i].k === 'roof' ? 1.3 : 0.95);

  function bind(m) { g.bindBuffer(g.ARRAY_BUFFER, m.b); g.bindBuffer(g.ELEMENT_ARRAY_BUFFER, m.i); [['p', 3, 0], ['n', 3, 12], ['c', 3, 24], ['u', 2, 36], ['k', 2, 44]].forEach(([n, s, o]) => { const a = g.getAttribLocation(A, n); g.enableVertexAttribArray(a); g.vertexAttribPointer(a, s, g.FLOAT, false, 52, o); }); }
  const part = (m, o, f = 1) => { bind(m); g.uniform4f(loc(A, 'O'), ...o); g.uniform1f(loc(A, 'F'), f); g.drawElements(g.TRIANGLES, m.n, g.UNSIGNED_SHORT, 0); };
  function draw() {
    const t = st.t, i = st.cur, asp = W / H, f = Math.min(3.72 * asp, 4.6);
    cam = mv([0.1, 0, 1.75], 27, 0.5 + el, 0.42 + yaw + mx + (calm ? 0 : Math.sin(time * 0.35) * 0.07), f, asp);
    /* зажечь текущее, если метка уже на месте */
    const lv = P.map((_, j) => st.lit[j]);
    const cars = [((time * 0.9 + 3) % 15) - 7.5, 7.5 - ((time * 0.7 + 9) % 17)];
    g.viewport(0, 0, cv.width, cv.height); g.clearColor(0, 0, 0, 0); g.clear(16640); g.enable(g.DEPTH_TEST); g.depthFunc(g.LEQUAL); g.disable(g.CULL_FACE);
    g.useProgram(A); for (let a = 0; a < 8; a++) g.disableVertexAttribArray(a);
    g.uniformMatrix4fv(loc(A, 'M'), false, cam.m); g.uniform3fv(loc(A, 'E'), cam.E);
    g.uniform4fv(loc(A, 'L'), P.flatMap((s, j) => [s.x, s.y - 0.5, 0.7, lv[j]])); g.uniform4fv(loc(A, 'S'), LAMPS.flatMap((l) => [l[0], l[1], 1.5, 1]));
    g.uniform4fv(loc(A, 'X'), P.flatMap((s) => [s.x, s.y + s.d / 2, s.w / 2, s.d / 2]));
    const on = cars.map((x) => Math.abs(x) < 5.1); g.uniform4f(loc(A, 'J'), on[0] ? cars[0] : 99, -1.0, on[1] ? cars[1] : -99, -0.12);
    g.uniform1f(loc(A, 'T'), time); g.activeTexture(g.TEXTURE0); g.bindTexture(g.TEXTURE_2D, signs); g.uniform1i(loc(A, 'A'), 0);
    const ride = () => { cars.forEach((x, n) => { if (Math.abs(x) < 5.25) { const s = Math.min(1, (5.25 - Math.abs(x)) * 3); part(M['c' + n], [x, n ? -0.12 : -1, 0, s], n ? -1 : 1); } }); };
    /* мокрый асфальт: сцена вниз головой, поверх неё полупрозрачная земля */
    g.disable(g.BLEND); g.depthMask(false); g.uniform1f(loc(A, 'Z'), 1); part(M.plate, [0, 0, 0, 1]);
    g.depthMask(true); g.uniform1f(loc(A, 'Z'), -1); part(M.city, [0, 0, 0, 1]); ride(); g.clear(g.DEPTH_BUFFER_BIT);
    g.uniform1f(loc(A, 'Z'), 1); g.enable(g.BLEND); g.blendFuncSeparate(g.ONE, g.ONE_MINUS_SRC_ALPHA, g.ONE, g.ONE); part(M.plate, [0, 0, 0, 1]); g.disable(g.BLEND);
    part(M.city, [0, 0, 0, 1]); ride();
    /* метка летит от прошлого заведения к следующему и садится */
    if (i >= 0 && !calm) { const to = [P[i].x, P[i].y + P[i].d * 0.4, top(i)], a = st.from || [-6, -5, 4], q = ease(t / 0.9), z = a[2] + (to[2] - a[2]) * q + Math.sin(q * 3.1416) * 1.1 - (t > 0.9 && t < 1.15 ? Math.sin((t - 0.9) * 12.6) * 0.12 : 0), s = (1 - ease((t - 1.5) / 0.35)) * Math.min(1, t * 6 + (st.from ? 1 : 0)); st.pos = [a[0] + (to[0] - a[0]) * q, a[1] + (to[1] - a[1]) * q, z]; if (s > 0.01) part(M.pin, [...st.pos, s * 1.6]); if (t > 1.9) st.pos = [to[0], to[1], to[2] + 0.5]; }
    /* экраны и свет */
    g.useProgram(B); for (let a = 0; a < 8; a++) g.disableVertexAttribArray(a); g.bindBuffer(g.ARRAY_BUFFER, sq); const a = g.getAttribLocation(B, 'p'); g.enableVertexAttribArray(a); g.vertexAttribPointer(a, 2, g.FLOAT, false, 0, 0); g.uniformMatrix4fv(loc(B, 'M'), false, cam.m);
    g.enable(g.BLEND); g.blendFunc(g.ONE, g.ONE_MINUS_SRC_ALPHA); g.depthMask(false);
    const spr = (O, sx, sy, b, w) => { g.uniform3fv(loc(B, 'O'), O); g.uniform3fv(loc(B, 'R'), cam.x.map((v) => v * sx)); g.uniform3fv(loc(B, 'U'), cam.y.map((v) => v * sy)); g.uniform4fv(loc(B, 'B'), b); g.uniform1f(loc(B, 'W'), w); g.drawArrays(g.TRIANGLE_STRIP, 0, 4); };
    P.forEach((s, j) => lv[j] > 0.01 && spr([s.x, s.y - 0.45, 0.75], 1.7, 1.2, [0, 0, 0, 0.3 * lv[j]], 0));
    if (sites) { g.bindTexture(g.TEXTURE_2D, sites); g.uniform1i(loc(B, 'A'), 0); g.disable(g.DEPTH_TEST);
      const scr = (j, v) => { if (v < 0.01) return; const s = P[j], n = TILE.indexOf(s.k), q = back(v), z = 0.7 + (top(j) + 1.15 - 0.7) * q + (calm ? 0 : Math.sin(time * 1.1) * 0.035), k = (0.2 + 0.8 * q) * 0.98; spr([s.x * (1 - 0.1 * q), s.y - 0.1, z], 1.6 * k, k, [n % 2 / 2, Math.floor(n / 2) * 0.3125, 0, Math.min(1, v * 2.5)], 1); };
      if (st.old) scr(st.old.i, st.old.v); if (i >= 0) scr(i, st.scr || 0); g.enable(g.DEPTH_TEST); }
    g.depthMask(true); g.disable(g.BLEND);
  }
  function tick(dt) {
    time += dt; st.t += dt; rest += dt; const i = st.cur, t = st.t;
    if (st.old) { st.old.v -= dt * 3.2; if (st.old.v <= 0) st.old = null; }
    if (i >= 0) { const ph = t < 1 ? 0 : t < 2.1 ? 1 : 2; if (ph !== st.p) { st.p = ph; say(i, ph); } if (t > 1) st.lit[i] = Math.min(1, st.lit[i] + dt * (t < 1.25 ? 5 : t < 1.4 ? -6 : 3)); st.lit[i] = Math.max(0, st.lit[i]); st.scr = ease((t - 1.75) / 0.9); if (t > 9 && calm) { st.lit[i] = 1; st.scr = 1; }
      st.hold = Math.max(0, (st.hold || 0) - dt); if (st.auto && t > 4 && !st.hold && !drag) pick((i + 1) % P.length); }
    if (!drag) { yaw += vy * dt; vy *= Math.pow(0.05, dt); yaw += (0 - yaw) * Math.min(1, dt * (rest > 2 ? 1.1 : 0)); el += (0 - el) * Math.min(1, dt * 1.5); }
    yaw = Math.max(-0.75, Math.min(0.75, yaw)); mx += ((st.mx || 0) - mx) * Math.min(1, dt * 3);
  }
  function frame(now) {
    raf = 0; if (!ready || !seen || document.hidden) return; const gap = now - last, dt = Math.min(0.05, gap / 1000); last = now; tick(dt); draw(); if (!box.classList.contains('on')) box.classList.add('on');
    /* не успевает: меньше точек; совсем не тянет: оставляем освещённую улицу без движения */
    if (gap < 400 && !window.__raw) { slow = gap > 28 ? slow + (gap > 60 ? 3 : 1) : Math.max(0, slow - 0.5); if (slow > 24) { slow = 0; if (px > 0.8) { px *= 0.78; size(); } else if (gap > 45) { frozen = true; st.lit = P.map(() => 1); st.scr = 1; st.old = null; st.t = 9; st.p = 2; say(st.cur, 2); draw(); } } }
    if (!calm && !frozen) raf = requestAnimationFrame(frame);
  }
  function go() { if (!ready || raf) return; if (calm || frozen) { if (st.cur >= 0) { st.lit[st.cur] = 1; st.scr = 1; st.old = null; if (st.p !== 2) { st.p = 2; say(st.cur, 2); } } draw(); box.classList.add('on'); return; } last = performance.now() - 16; raf = requestAnimationFrame(frame); }

  cv.addEventListener('pointerdown', (e) => { drag = { x: e.clientX, y: e.clientY, m: 0, t: e.timeStamp }; vy = 0; rest = 0; try { cv.setPointerCapture(e.pointerId); } catch { /* старый браузер */ } });
  cv.addEventListener('pointermove', (e) => { if (!drag) { if (e.pointerType === 'mouse') { const r = cv.getBoundingClientRect(); st.mx = ((e.clientX - r.left) / r.width - 0.5) * 0.16; cv.style.cursor = hit(e) < 0 ? 'grab' : 'pointer'; } return; } const k = 2.2 / Math.max(320, W), dx = (e.clientX - drag.x) * k; drag.m += Math.abs(e.clientX - drag.x) + Math.abs(e.clientY - drag.y); yaw -= dx; el = Math.max(-0.2, Math.min(0.3, el + (e.clientY - drag.y) * k * 0.5)); vy = vy * 0.5 - dx / Math.max(0.008, (e.timeStamp - drag.t) / 1000) * 0.5; Object.assign(drag, { x: e.clientX, y: e.clientY, t: e.timeStamp }); rest = 0; go(); });
  const end = (e) => { if (!drag) return; const d = drag; drag = null; vy = Math.max(-3, Math.min(3, e.timeStamp - d.t > 90 ? 0 : vy)); if (d.m < 8 && e.type === 'pointerup') { const i = hit(e); if (i >= 0) pick(i, true); } };
  cv.addEventListener('pointerup', end); cv.addEventListener('pointercancel', end); cv.addEventListener('pointerleave', () => { st.mx = 0; });
  function hit(e) { if (!cam) return -1; const r = cv.getBoundingClientRect(), x = (e.clientX - r.left) / r.width * 2 - 1, y = 1 - (e.clientY - r.top) / r.height * 2; let b = -1, bd = 0.02 * 1.6; P.forEach((s, i) => { const p = [s.x, s.y + s.d * 0.3, s.h * 0.5], q = [0, 1, 3].map((j) => cam.m[j] * p[0] + cam.m[4 + j] * p[1] + cam.m[8 + j] * p[2] + cam.m[12 + j]), d = (q[0] / q[2] - x) ** 2 + ((q[1] / q[2] - y) * H / W) ** 2; if (d < bd) { bd = d; b = i; } }); return b; }
  cv.addEventListener('webglcontextlost', () => { ready = false; box.classList.remove('on'); });
  new ResizeObserver(() => { size(); if (calm || frozen) go(); else if (ready) draw(); }).observe(cv);
  new IntersectionObserver((e) => { seen = e[e.length - 1].isIntersecting; if (seen) go(); }).observe(cv);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) go(); });
  size();
  (function wait(n) { if (par && n < 300 && ![A, B].every((p) => g.getProgramParameter(p, par.COMPLETION_STATUS_KHR))) return setTimeout(wait, 30, n + 1); for (const p of [A, B]) if (!g.getProgramParameter(p, g.LINK_STATUS)) { console.warn(g.getShaderInfoLog(p[g.VERTEX_SHADER]), g.getShaderInfoLog(p[g.FRAGMENT_SHADER]), g.getProgramInfoLog(p)); return; } ready = true; pick(0); go(); })(0);
  box.street = { pick: (k) => pick(P.findIndex((s) => s.k === k), true), all: () => { st.lit = P.map(() => 1); } , st };
}
if (box && !conn.saveData && !(navigator.deviceMemory < 2)) { const run = () => (window.requestIdleCallback || setTimeout)(start, window.requestIdleCallback ? { timeout: 800 } : 60); if (document.readyState === 'complete') run(); else addEventListener('load', run, { once: true }); }
