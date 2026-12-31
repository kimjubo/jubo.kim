'use strict';

/* 3D 거리의 모형. 1 = 1미터. x 오른쪽, y 위, z 앞(보는 사람 쪽)
   Kit에 상자·원기둥·글자를 쌓으면 재질별로 합쳐 그리기 몇 번으로 끝낸다.
   모든 부품은 색 면과 함께 도면 선도 남겨서, 같은 모형이 도면으로도 보인다 */
const Town = (() => {
const V3 = THREE.Vector3, M4 = THREE.Matrix4;
const PAL = { ivory: '#f7ead4', cream: '#efdcc0', terra: '#d5593a', brick: '#b5503a', mustard: '#eba83a', sage: '#8fc0a6', teal: '#2a7f7c', deep: '#17504f', peach: '#f2b595', sky: '#8fc4d2', rose: '#d98478', ink: '#173b3b', steel: '#b9c4c2', wood: '#9a6540', dark: '#223236', red: '#e2472b', leaf: '#4f9d6c', leaf2: '#7fbb78', leaf3: '#2f7a5c', stone: '#d9cdb8' };

let seed = 7;
const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const rg = (a, b) => a + rnd() * (b - a);
const pick = (list) => list[Math.floor(rnd() * list.length)];

/* 면이 모이는 통: 재질마다 하나 */
class Bucket {
  constructor() { this.p = []; this.n = []; this.c = []; this.i = []; }
  add(geo, matrix, color, thin) {
    const at = this.p.length / 3, p = geo.attributes.position, n = geo.attributes.normal, own = geo.attributes.color;
    const nm = new THREE.Matrix3().getNormalMatrix(matrix), v = new V3(), flip = matrix.determinant() < 0;
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i).applyMatrix4(matrix); this.p.push(v.x, v.y, v.z);
      v.fromBufferAttribute(n, i).applyMatrix3(nm).normalize(); this.n.push(v.x, v.y, v.z);
      if (own) this.c.push(own.getX(i), own.getY(i), own.getZ(i)); else this.c.push(color.r, color.g, color.b);
    }
    const idx = geo.index ? geo.index.array : null, count = idx ? idx.length : p.count;
    for (let i = 0; i < count; i += 3) {
      const [a, b, c] = idx ? [idx[i], idx[i + 1], idx[i + 2]] : [i, i + 1, i + 2];
      /* 위에서 비스듬히 볼 모형: 절대 안 보이는 바닥과 뒷면은 뺌 */
      if (thin) { const y = (this.n[(at + a) * 3 + 1] + this.n[(at + b) * 3 + 1] + this.n[(at + c) * 3 + 1]) / 3, z = (this.n[(at + a) * 3 + 2] + this.n[(at + b) * 3 + 2] + this.n[(at + c) * 3 + 2]) / 3; if (y < -.92 || z < -.92) continue; }
      if (flip) this.i.push(at + a, at + c, at + b); else this.i.push(at + a, at + b, at + c);
    }
  }
  geometry() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3));
    g.setIndex(this.p.length / 3 > 65535 ? new THREE.Uint32BufferAttribute(this.i, 1) : new THREE.Uint16BufferAttribute(this.i, 1));
    return g;
  }
}

/* 모서리를 둥글린 상자 */
const boxes = new Map();
function roundBox(w, h, d, r, seg = 1) {
  const key = [w, h, d, r, seg].map((v) => v.toFixed(3)).join();
  if (boxes.has(key)) return boxes.get(key);
  let g;
  if (r <= 0) g = new THREE.BoxGeometry(w, h, d);
  else {
    r = Math.min(r, w / 2, h / 2, d / 2);
    const n = seg * 2 + 1, half = .5 / n, box = [w / 2 - r, h / 2 - r, d / 2 - r];
    g = new THREE.BoxGeometry(1, 1, 1, n, n, n);
    const p = g.attributes.position, nn = g.attributes.normal, v = new V3();
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i);
      const s = [Math.sign(v.x), Math.sign(v.y), Math.sign(v.z)];
      v.set(v.x - s[0] * half, v.y - s[1] * half, v.z - s[2] * half).normalize();
      p.setXYZ(i, box[0] * s[0] + v.x * r, box[1] * s[1] + v.y * r, box[2] * s[2] + v.z * r);
      nn.setXYZ(i, v.x, v.y, v.z);
    }
  }
  boxes.set(key, g);
  return g;
}

class Kit {
  constructor() { this.buckets = {}; this.line = []; this.note = []; this.m = new M4(); this.stack = []; this.color = new THREE.Color(); this.quiet = false; this.plain = false; this.glow = []; }
  at(x, y, z, turn, draw, scale = 1) {
    this.stack.push(this.m.clone());
    this.m.multiply(new M4().compose(new V3(x, y, z), new THREE.Quaternion().setFromEuler(Array.isArray(turn) ? new THREE.Euler(...turn) : new THREE.Euler(0, turn, 0)), Array.isArray(scale) ? new V3(...scale) : new V3(scale, scale, scale)));
    draw(this);
    this.m = this.stack.pop();
    return this;
  }
  put(geo, color, bucket = 'clay', local) {
    const m = local ? this.m.clone().multiply(local) : this.m;
    (this.buckets[bucket] ||= new Bucket()).add(geo, m, this.color.set(color), this.plain);
  }
  /* 도면 선: 점을 차례로 이음 */
  path(points, closed = false, list = this.line) {
    if (this.quiet) return;
    const world = points.map((p) => new V3(...p).applyMatrix4(this.m));
    for (let i = 0; i < world.length - (closed ? 0 : 1); i++) { const a = world[i], b = world[(i + 1) % world.length]; list.push(a.x, a.y, a.z, b.x, b.y, b.z); }
  }
  /* 가운데 x·z, 바닥 y */
  box(w, h, d, x, y, z, color, { r = Math.min(.09, w * .2, h * .2, d * .2), b = 'clay', seg = 1, line = true } = {}) {
    if (this.plain || Math.min(w, h, d) < .13) r = 0; // 얇은 판은 둥글려도 티가 안 남
    this.put(roundBox(w, h, d, r, seg), color, b, new M4().makeTranslation(x, y + h / 2, z));
    if (!line) return;
    const [x0, x1, y0, y1, z0, z1] = [x - w / 2, x + w / 2, y, y + h, z - d / 2, z + d / 2];
    this.path([[x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]], true);
    if (d < .2) return;
    this.path([[x0, y0, z0], [x1, y0, z0], [x1, y1, z0], [x0, y1, z0]], true);
    [[x0, y0], [x1, y0], [x1, y1], [x0, y1]].forEach(([a, c]) => this.path([[a, c, z0], [a, c, z1]]));
  }
  ring(r, x, y, z, axis = 'y', n = 20) {
    const pts = [];
    for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2, c = Math.cos(a) * r, s = Math.sin(a) * r; pts.push(axis === 'y' ? [x + c, y, z + s] : axis === 'z' ? [x + c, y + s, z] : [x, y + c, z + s]); }
    this.path(pts, true);
  }
  /* 원기둥. axis 방향으로 섬 */
  cyl(r0, r1, h, x, y, z, color, { axis = 'y', seg = 16, b = 'clay', line = true, open = false } = {}) {
    const m = new M4(); if (this.plain) seg = Math.min(seg, r0 > 1.5 ? 16 : 8);
    if (axis === 'y') m.makeTranslation(x, y + h / 2, z);
    if (axis === 'z') m.makeRotationX(Math.PI / 2).setPosition(x, y, z);
    if (axis === 'x') m.makeRotationZ(Math.PI / 2).setPosition(x, y, z);
    this.put(new THREE.CylinderGeometry(r1, r0, h, seg, 1, open), color, b, m);
    if (!line) return;
    if (axis === 'y') { this.ring(r0, x, y, z); if (r1 > .02) this.ring(r1, x, y + h, z); if (r0 > .12) [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(([a, c]) => this.path([[x + a * r0, y, z + c * r0], [x + a * r1, y + h, z + c * r1]])); else this.path([[x, y, z], [x, y + h, z]]); }
    if (axis === 'z') { this.ring(r0, x, y, z + h / 2, 'z'); if (h > .1) this.ring(r1, x, y, z - h / 2, 'z'); }
    if (axis === 'x') this.ring(r0, x, y, z, 'x');
  }
  /* 두 점을 잇는 막대 */
  rod(a, b, r, color, bucket = 'clay', seg = 6) {
    if (this.plain) seg = 4;
    const p = new V3(...a), q = new V3(...b), dir = q.clone().sub(p), len = dir.length();
    const m = new M4().compose(p.clone().add(q).multiplyScalar(.5), new THREE.Quaternion().setFromUnitVectors(new V3(0, 1, 0), dir.normalize()), new V3(1, 1, 1));
    this.put(new THREE.CylinderGeometry(r, r, len, seg, 1), color, bucket, m);
    this.path([a, b]);
  }
  ball(r, x, y, z, color, { s = [1, 1, 1], b = 'clay', detail = 3, rough = 0, line = false } = {}) {
    if (this.plain) detail = Math.min(detail, b === 'leaf' && r > 1.2 ? 2 : r > .3 ? 1 : 0);
    if (b === 'bulb') { const g = new V3(x, y, z).applyMatrix4(this.m); this.glow.push(g.x, g.y, g.z, r); }
    const g = new THREE.IcosahedronGeometry(r, detail);
    const p = g.attributes.position, n = g.attributes.normal, v = new V3();
    if (rough) for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i);
      const k = 1 + rough * (Math.sin(v.x * 5.1 / r + x * 3) * Math.sin(v.y * 4.3 / r + z) * Math.sin(v.z * 4.7 / r + y * 2) + .45 * Math.sin(v.x * 11 / r + z) * Math.sin(v.z * 10 / r + v.y * 9 / r));
      p.setXYZ(i, v.x * k, v.y * k, v.z * k);
    } else for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).normalize(); n.setXYZ(i, v.x, v.y, v.z); }
    this.put(g, color, b, new M4().compose(new V3(x, y, z), new THREE.Quaternion(), new V3(...s)));
    if (line) { this.at(x, y, z, 0, () => { this.ring(r, 0, 0, 0, 'z', 24); this.ring(r, 0, 0, 0, 'x', 24); this.ring(r, 0, 0, 0, 'y', 24); }, s); }
  }
  /* 평면 윤곽을 앞뒤로 밀어낸 덩어리. points = [[x, y]...] */
  slab(points, depth, x, y, z, color, { holes = [], bevel = 0, b = 'clay', side = null, line = true, steps = 1 } = {}) {
    const shape = new THREE.Shape(points.map(([a, c]) => new THREE.Vector2(a, c)));
    holes.forEach((hole) => shape.holes.push(new THREE.Path(hole.map(([a, c]) => new THREE.Vector2(a, c)))));
    const g = new THREE.ExtrudeGeometry(shape, { depth: depth - bevel * 2, bevelEnabled: bevel > 0, bevelThickness: bevel, bevelSize: bevel, bevelOffset: -bevel, bevelSegments: 2, curveSegments: 1, steps });
    g.translate(0, 0, bevel - depth / 2);
    if (side) {
      const n = g.attributes.normal, colors = [], front = new THREE.Color(color), edge = new THREE.Color(side);
      for (let i = 0; i < n.count; i++) { const c = Math.abs(n.getZ(i)) > .95 ? front : edge; colors.push(c.r, c.g, c.b); }
      g.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
    }
    this.put(g, color, b, new M4().makeTranslation(x, y, z));
    if (line) this.at(x, y, z, 0, () => [points, ...holes].forEach((loop) => {
      this.path(loop.map(([a, c]) => [a, c, depth / 2]), true);
      this.path(loop.map(([a, c]) => [a, c, -depth / 2]), true);
      const every = Math.max(1, Math.round(loop.length / 14));
      loop.forEach(([a, c], i) => { if (i % every === 0) this.path([[a, c, -depth / 2], [a, c, depth / 2]]); });
    }));
  }
  /* 치수선: 도면에만 보임 */
  size(a, b, text, off = [0, 0, 0]) {
    const p = a.map((v, i) => v + off[i]), q = b.map((v, i) => v + off[i]);
    const dir = new V3(...q).sub(new V3(...p)).normalize().multiplyScalar(.45), up = Math.abs(dir.y) > .2 ? [.18, 0, 0] : [0, .18, 0];
    this.note.lines ||= [];
    const L = this.note.lines;
    this.path([p, q], false, L);
    [[p, 1], [q, -1]].forEach(([e, s]) => { const t = e.map((v, i) => v + [dir.x, dir.y, dir.z][i] * s); this.path([t.map((v, i) => v + up[i]), e, t.map((v, i) => v - up[i])], false, L); this.path([e.map((v, i) => v - up[i] * 2.4), e.map((v, i) => v + up[i] * 2.4)], false, L); });
    const mid = new V3(...p).add(new V3(...q)).multiplyScalar(.5).add(Math.abs(dir.y) > .2 ? new V3(-.75, 0, 0) : new V3(0, .55, 0)).applyMatrix4(this.m);
    this.note.push({ text, x: mid.x, y: mid.y, z: mid.z });
  }
}

/* ───────── 부품 ───────── */
const shade = (color, k) => { const c = new THREE.Color(color); return '#' + (k < 0 ? c.lerp(new THREE.Color('#1c2a4a'), -k) : c.lerp(new THREE.Color('#fff6e4'), k)).getHexString(); };

/* 글자 윤곽을 바깥선과 구멍으로 나눔 */
const area = (l) => { let s = 0; for (let i = 0, j = l.length - 1; i < l.length; j = i++) s += (l[j][0] - l[i][0]) * (l[j][1] + l[i][1]); return s / 2; };
const inside = ([x, y], l) => { let c = false; for (let i = 0, j = l.length - 1; i < l.length; j = i++) if ((l[i][1] > y) !== (l[j][1] > y) && x < (l[j][0] - l[i][0]) * (y - l[i][1]) / (l[j][1] - l[i][1]) + l[i][0]) c = !c; return c; };
function glyphs(name, size) {
  const loops = LETTERS[name].map((flat) => { const l = []; for (let i = 0; i < flat.length; i += 2) l.push([flat[i], flat[i + 1]]); return l.filter(([x, y], i) => { const [a, b] = l[(i + 1) % l.length]; return Math.hypot(a - x, b - y) > 5; }).map(([x, y]) => [x / 1000 * size, y / 1000 * size]); }).filter((l) => Math.abs(area(l)) > size * size * 2e-4);
  const deep = loops.map((l, i) => loops.filter((o, j) => i !== j && inside(l[0], o)).length);
  return loops.filter((_, i) => deep[i] % 2 === 0).map((outer) => ({ outer, holes: loops.filter((l, i) => deep[i] % 2 === 1 && inside(l[0], outer)) }));
}
function word(k, name, size, depth, x, y, z, color, { side = null, bevel = .06, b = 'clay' } = {}) {
  glyphs(name, size).forEach(({ outer, holes }) => k.slab(outer, depth, x, y, z, color, { holes, bevel, b, side }));
}
function span(name, size) { let a = 1e9, b = -1e9; LETTERS[name].forEach((l) => l.forEach((v, i) => { if (i % 2) return; a = Math.min(a, v); b = Math.max(b, v); })); return (b - a) / 1000 * size; }

const arc = (cx, cy, r, a0, a1, n) => Array.from({ length: n + 1 }, (_, i) => { const a = a0 + (a1 - a0) * i / n; return [cx + Math.cos(a) * r, cy + Math.sin(a) * r]; });

/* 창: 두꺼운 틀, 안쪽 유리, 창살, 창턱. 밤에 몇 칸은 불이 켜짐 */
function pane(k, x, y, z, w, h, { frame = PAL.ivory, arch = false, sill = true, bars = 1, on = rnd() < .5, box = false } = {}) {
  const t = .11, glass = on ? 'lit' : 'glass', tint = on ? pick(['#ffd27a', '#ffc25e', '#ffe0a0', '#ffb95c']) : '#ffffff';
  if (arch) {
    const outer = [[-w / 2, 0], [w / 2, 0], ...arc(0, h - w / 2, w / 2, 0, Math.PI, 10)], inner = [[-w / 2 + t, t], ...arc(0, h - w / 2, w / 2 - t, Math.PI, 0, 10), [w / 2 - t, t]];
    k.slab(outer, .22, x, y, z + .06, frame, { holes: [inner] });
    k.slab(inner.slice().reverse(), .04, x, y, z + .02, tint, { b: glass, line: false });
  } else {
    if (k.plain) { k.box(w, h, .14, x, y, z + .05, frame, { r: 0, line: false }); k.box(w - t * 2, h - t * 2, .04, x, y + t, z + .12, tint, { r: 0, b: glass, line: false }); z += .1; }
    else {
    k.box(w - t, h - t, .04, x, y + t / 2, z + .02, tint, { r: 0, b: glass, line: false });
    k.box(w, t, .22, x, y + h - t, z + .06, frame, { r: .02, line: false });
    k.box(w, t, .22, x, y, z + .06, frame, { r: .02, line: false });
    k.box(t, h, .22, x - w / 2 + t / 2, y, z + .06, frame, { r: .02, line: false });
    k.box(t, h, .22, x + w / 2 - t / 2, y, z + .06, frame, { r: .02, line: false });
    }
    k.path([[x - w / 2, y, z + .17], [x + w / 2, y, z + .17], [x + w / 2, y + h, z + .17], [x - w / 2, y + h, z + .17]], true);
    k.path([[x - w / 2 + t, y + t, z + .04], [x + w / 2 - t, y + t, z + .04], [x + w / 2 - t, y + h - t, z + .04], [x - w / 2 + t, y + h - t, z + .04]], true);
  }
  for (let i = 1; i <= bars; i++) k.box(.055, h - t, .1, x - w / 2 + w * i / (bars + 1), y + t / 2, z + .05, frame, { r: 0, line: false });
  if (h > 1.3) k.box(w - t, .055, .1, x, y + h * .62, z + .05, frame, { r: 0, line: false });
  if (sill) k.box(w + .28, .12, .36, x, y - .1, z + .13, shade(frame, -.06), { r: .03 });
  if (box) { k.box(w * .92, .26, .32, x, y + .02, z + .34, PAL.brick, { r: .04 }); for (let i = 0; i < 5; i++) k.ball(rg(.13, .2), x - w * .36 + i * w * .18, y + .36, z + .36, pick([PAL.leaf, PAL.leaf2, PAL.rose, PAL.leaf]), { detail: 1 }); }
}
function windows(k, w, y, rows, cols, z, { ww = 1.15, wh = 1.7, step = 3.2, ...o } = {}) {
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) pane(k, w * ((c + .5) / cols - .5) * .92, y + r * step, z, ww, wh, { on: rnd() < .52, box: !o.arch && rnd() < .16, ...o });
}

/* 차양: 볼록하게 내려오는 줄무늬 천과 반달 끝단 */
function awning(k, w, y, z, colors, { out = 1.5, drop = 1.05, n = Math.max(5, Math.round(w / .72) | 1) } = {}) {
  const s = w / n, top = Array.from({ length: 7 }, (_, i) => { const t = i / 6; return [out * t, -drop * (t * .55 + t * t * .45)]; });
  const profile = [...top, ...top.slice().reverse().map(([a, b]) => [a - .02, b - .07])];
  for (let i = 0; i < n; i++) {
    const x = -w / 2 + s * (i + .5), color = colors[i % 2];
    k.at(x, y, z, -Math.PI / 2, () => k.slab(profile.slice().reverse(), s, 0, 0, 0, color, { line: false }));
    k.slab([[-s / 2, 0], ...arc(0, -.16, s / 2, Math.PI, Math.PI * 2, 8), [s / 2, 0]], .06, x, y - drop, z + out, color, { line: false });
    k.path(arc(x, y - drop - .16, s / 2, Math.PI, Math.PI * 2, 8).map(([a, b]) => [a, b, z + out]));
    k.path(top.map(([a, b]) => [x - s / 2, y + b, z + a]));
  }
  k.path(top.map(([a, b]) => [w / 2, y + b, z + a]));
  k.path([[-w / 2, y - drop, z + out], [w / 2, y - drop, z + out]]);
}

/* 진열창 안의 물건: 그 가게가 하는 일 */
const goods = {
  apps(k) { k.box(2.5, 1.55, .16, 0, .75, 0, PAL.dark, { r: .08 }); k.box(2.24, 1.28, .04, 0, .89, .09, '#7fe0d0', { r: 0, b: 'screen' }); [[-.75, '#ffffff'], [0, '#ffd27a'], [.75, '#ff8a66']].forEach(([x, c]) => k.box(.5, .5, .05, x, 1.28, .12, c, { r: .02, b: 'screen' })); k.box(.3, .5, .14, 0, .3, -.02, PAL.steel); k.box(1.1, .1, .6, 0, .22, .05, PAL.steel); },
  games(k) { k.slab([[-1.35, .1], [-1.5, .62], [-1.15, 1.3], [-.5, 1.42], [.5, 1.42], [1.15, 1.3], [1.5, .62], [1.35, .1], [.95, .06], [.55, .52], [-.55, .52], [-.95, .06]], .5, 0, .35, 0, PAL.ivory, { bevel: .12 }); k.box(.52, .17, .12, -.72, 1.17, .28, PAL.dark, { r: .03 }); k.box(.17, .52, .12, -.72, 1, .28, PAL.dark, { r: .03 }); [[.55, 1.25, PAL.red], [.88, 1.4, PAL.mustard], [.88, 1.08, PAL.teal]].forEach(([x, y, c]) => k.cyl(.14, .14, .14, x, y, .3, c, { axis: 'z' })); },
  web(k) { k.box(2.5, 1.7, .14, 0, .5, 0, PAL.ivory, { r: .08 }); k.box(2.5, .3, .18, 0, 1.92, .01, PAL.teal, { r: .04 }); [0, 1, 2].forEach((i) => k.cyl(.06, .06, .05, -1.02 + i * .2, 2.07, .12, [PAL.red, PAL.mustard, PAL.ivory][i], { axis: 'z', seg: 10 })); k.box(1.05, .9, .06, -.55, .78, .09, PAL.mustard, { r: .02 }); [0, 1, 2].forEach((i) => k.box([.9, .9, .55][i], .12, .06, [.62, .62, .45][i], 1.5 - i * .28, .09, PAL.deep, { r: .02 })); },
  pictures(k) { k.box(2.2, 1.7, .14, 0, .75, 0, PAL.wood, { r: .05 }); k.box(1.9, 1.4, .06, 0, .9, .07, '#bfe3e4', { r: 0 }); k.slab([[-.95, 0], [-.35, .75], [.05, .32], [.45, .62], [.95, 0]], .05, 0, .9, .12, PAL.leaf3); k.cyl(.2, .2, .04, .5, 1.92, .12, PAL.mustard, { axis: 'z' }); k.rod([-.8, 0, .2], [-.35, 2.8, -.1], .05, PAL.wood); k.rod([.8, 0, .2], [.35, 2.8, -.1], .05, PAL.wood); },
  video(k) { k.cyl(1.02, 1.02, .3, 0, 1.35, 0, PAL.red, { axis: 'z', seg: 32 }); k.slab([[-.32, -.5], [.56, 0], [-.32, .5]], .2, 0, 1.35, .2, PAL.ivory, { bevel: .03 }); k.box(1.1, .3, .7, 0, 0, 0, PAL.dark); },
  sign(k) { word(k, 'T', 2.7, .5, 0, .32, 0, PAL.ivory, { side: PAL.terra }); },
  music(k) { k.cyl(1.05, 1.05, .1, 0, 1.35, 0, '#1b2326', { axis: 'z', seg: 36 }); k.cyl(.72, .72, .12, 0, 1.35, 0, '#27343a', { axis: 'z', seg: 36 }); k.cyl(.36, .36, .14, 0, 1.35, 0, PAL.mustard, { axis: 'z', seg: 24 }); k.box(1.3, .3, .6, 0, 0, 0, PAL.wood); },
};

/* 가게 1층: 벽을 파고 들어간 진열창과 문. 안에 불이 켜지고 물건이 놓임 */
function shopFront(k, w, h, color, item, { door = 1, awn = null, inner = '#ffdca4' } = {}) {
  const deep = 2, doorW = 1.5, side = door > 0 ? 1 : -1, gw = w - doorW - 1.5, gx = -side * (w / 2 - .5 - gw / 2), dx = side * (w / 2 - .5 - doorW / 2);
  k.box(w, .45, deep, 0, 0, -deep / 2, shade(color, -.14), { r: .04 });
  k.box(w, h - 2.95, deep + .1, 0, 2.95, -deep / 2 + .05, color, { r: .05 });
  [[-w / 2 + .25, .5], [w / 2 - .25, .5], [dx - side * (doorW / 2 + .25), .5]].forEach(([x, t]) => k.box(t, 3, deep + .04, x, 0, -deep / 2 + .02, color, { r: .05 }));
  k.box(w - .3, 3, .1, 0, 0, -deep + .06, inner, { r: 0, b: 'room', line: false });
  k.box(gw, .06, deep - .1, gx, .45, -deep / 2, inner, { r: 0, b: 'room', line: false });
  k.box(gw, .12, .12, gx, .45, -.06, PAL.ivory, { r: .02 }); k.box(gw, .12, .12, gx, 2.86, -.06, PAL.ivory, { r: .02 });
  k.box(.09, 2.5, .09, gx - gw / 2 + .06, .5, -.06, PAL.ivory, { r: 0 }); k.box(.09, 2.5, .09, gx + gw / 2 - .06, .5, -.06, PAL.ivory, { r: 0 });
  const s = Math.min(.86, gw / 3.4);
  if (goods[item]) k.at(gx, .52, -.95, 0, goods[item], s);
  /* 문 */
  k.box(doorW - .2, 2.7, .12, dx, .12, -.7, shade(color, -.35), { r: .03 }); k.box(doorW - .62, 1.55, .06, dx, .95, -.62, '#ffd890', { r: 0, b: 'lit' });
  k.ball(.07, dx - side * .48, 1.25, -.58, PAL.mustard, { detail: 1 }); k.box(doorW + .5, .16, 1, dx, 0, .35, PAL.stone, { r: .04 });
  k.box(w + .36, .3, .42, 0, h - .3, .12, PAL.ivory, { r: .05 });
  if (awn) k.at(gx, 0, 0, 0, () => awning(k, gw + .5, h - .32, .1, awn));
  else [-1, 1].forEach((i) => { k.rod([gx + i * gw * .3, h - .16, .3], [gx + i * gw * .3, h - .02, 1], .035, PAL.ink); k.cyl(.26, .1, .24, gx + i * gw * .3, h - .3, 1.02, PAL.ink); k.ball(.12, gx + i * gw * .3, h - .32, 1.02, '#ffe2a0', { b: 'bulb', detail: 1 }); });
}

/* 지붕 위 살림 */
const roofs = {
  flat(k, w, d, y, trim) {
    k.box(w + .7, .34, d + .7, 0, y - .1, -d / 2, trim, { r: .08 }); k.box(w + .36, .5, d + .36, 0, y + .22, -d / 2, shade(trim, -.05), { r: .06 }); k.box(w - .5, .06, d - .5, 0, y + .7, -d / 2, '#b9a58a', { r: 0, line: false });
  },
  things(k, w, d, y) {
    k.box(1.5, 1.1, 1.2, -w * .24, y + .7, -d * .45, PAL.steel, { r: .06 }); k.cyl(.36, .36, .1, -w * .24, y + 1.27, -d * .45 + .62, PAL.dark, { axis: 'z' });
    k.box(1, 1.8, 1, w * .3, y + .7, -d * .62, PAL.brick, { r: .05 }); k.box(1.25, .2, 1.25, w * .3, y + 2.45, -d * .62, PAL.ivory, { r: .04 }); k.cyl(.17, .14, .5, w * .3, y + 2.6, -d * .62, PAL.terra);
    k.rod([w * .06, y + .7, -d * .3], [w * .06, y + 3.6, -d * .3], .045, PAL.ink); [0, .4, .8].forEach((i) => k.rod([w * .06 - .6 + i * .3, y + 3.4 - i, -d * .3], [w * .06 + .6 - i * .3, y + 3.4 - i, -d * .3], .03, PAL.ink));
  },
  mansard(k, w, d, y, trim) {
    k.box(w + .7, .4, d + .7, 0, y - .1, -d / 2, PAL.ivory, { r: .08 });
    const h = 3.1, c = 1.35;
    const g = new THREE.CylinderGeometry(Math.SQRT1_2, Math.SQRT1_2, 1, 4, 1).rotateY(Math.PI / 4), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) { const up = p.getY(i) > 0; p.setXYZ(i, p.getX(i) * (up ? w - c * 2 : w + .2), up ? h : 0, p.getZ(i) * (up ? d - c * 2 : d + .2)); }
    const flat = g.toNonIndexed(); flat.computeVertexNormals();
    k.put(flat, trim, 'clay', new M4().makeTranslation(0, y + .3, -d / 2));
    for (let i = 1; i < 6; i++) { const t = i / 6; k.box(w + .24 - c * 2 * t, .05, .06, 0, y + .3 + h * t, .1 - c * t, shade(trim, -.18), { r: 0 }); }
    [[-1, 0], [1, 0], [-1, -d], [1, -d]].forEach(([s, z]) => k.path([[s * w / 2, y + .3, z], [s * (w / 2 - c), y + .3 + h, z ? z + c : -c]]));
    k.box(w - c * 2 + .3, .24, d - c * 2 + .3, 0, y + h + .24, -d / 2, PAL.ivory, { r: .05 });
    [-.24, .24].forEach((i) => { k.box(1.7, 2, 1.6, w * i, y + .55, -.85, PAL.ivory, { r: .06 }); pane(k, w * i, y + .85, -.05, 1.05, 1.35, { on: i > 0, sill: false }); k.slab([[-1.1, 0], [0, .72], [1.1, 0]], 1.9, w * i, y + 2.5, -.85, shade(trim, -.12), { bevel: .04 }); });
    k.box(1, 2.4, 1, w * .36, y + 2.4, -d * .6, PAL.terra, { r: .05 }); k.box(1.24, .2, 1.24, w * .36, y + 4.7, -d * .6, PAL.ivory, { r: .04 });
  },
  cinema(k, w, d, y, trim) {
    roofs.flat(k, w, d, y, trim);
    [[.72, 1], [.48, 1.8], [.26, 2.5]].forEach(([s, h]) => { k.box(w * s, h, .7, 0, y + .5, -.2, PAL.mustard, { r: .06 }); k.box(w * s + .24, .18, .9, 0, y + .5 + h, -.2, PAL.ivory, { r: .04 }); });
    k.cyl(.55, .55, .2, 0, y + 1.75, .24, PAL.red, { axis: 'z', seg: 24 }); k.slab([[-.17, -.27], [.32, 0], [-.17, .27]], .14, 0, y + 1.75, .36, PAL.ivory);
  },
  steps(k, w, d, y, trim) {
    roofs.flat(k, w, d, y, trim);
    [[.62, 1.3], [.38, 2.5], [.16, 3.6]].forEach(([s, h], i) => k.box(w * s, h, 1.6 + i * .24, 0, y + .5, -.9, [PAL.sky, shade(PAL.sky, .2), PAL.red][i], { r: .06 }));
  },
  garden(k, w, d, y, trim) {
    roofs.flat(k, w, d, y, trim);
    for (let i = 0; i < 6; i++) { const x = -w * .38 + i * w * .15; k.box(1, .5, .8, x, y + .7, -.8, PAL.wood, { r: .05 }); k.ball(rg(.42, .62), x, y + 1.5, -.8, pick([PAL.leaf, PAL.leaf2, PAL.leaf3]), { detail: 2, rough: .1, b: 'leaf' }); }
    k.rod([-w * .3, y + .7, -d * .5], [-w * .3, y + 3.2, -d * .5], .06, PAL.wood); k.cyl(1.7, .1, .7, -w * .3, y + 2.9, -d * .5, PAL.terra, { seg: 10 });
    k.box(1.2, 1.9, 1.1, w * .32, y + .7, -d * .6, PAL.steel); k.rod([w * .1, y + .7, -d * .6], [w * .1, y + 3.4, -d * .6], .04, PAL.ink); k.rod([w * .1 - .5, y + 2.8, -d * .6], [w * .1 + .5, y + 2.8, -d * .6], .035, PAL.ink);
  },
  tank(k, w, d, y, trim) {
    roofs.flat(k, w, d, y, trim); roofs.things(k, w, d, y);
    k.at(0, y + .7, -d * .55, 0, () => { [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([a, b]) => k.rod([a * 1.15, 0, b * 1.15], [a, 2.2, b], .09, PAL.ink)); k.rod([-1.1, .4, 1.1], [1, 2, 1], .05, PAL.ink); k.rod([1.1, .4, 1.1], [-1, 2, 1], .05, PAL.ink); k.cyl(1.6, 1.6, 2.5, 0, 2.2, 0, PAL.wood, { seg: 20 }); [2.6, 3.4, 4.2].forEach((h) => k.cyl(1.64, 1.64, .1, 0, h, 0, PAL.ink, { seg: 20, line: false })); k.cyl(1.85, .05, 1.2, 0, 4.7, 0, PAL.deep, { seg: 20 }); });
  },
};

/* 건물 한 채: 앞면 가운데 바닥이 기준점 */
function building(k, { w = 9, d = 8, floors = 2, color = PAL.sage, trim = PAL.ivory, cols = 3, item = null, shop = PAL.deep, awn = null, roof = 'flat', arch = false, door = 1, frame = PAL.ivory, step = 3.2, ww = 1.15, wh = 1.75, sides = true, belt = true, things = true, brick = false }) {
  const g = item ? 3.9 : .5, top = g + floors * step + .5;
  if (item) { k.box(w - .1, g + .1, d - 2, 0, 0, -2 - (d - 2) / 2, shop, { r: .05 }); shopFront(k, w, g, shop, item, { awn, door }); } else k.box(w + .3, .55, d + .3, 0, 0, -d / 2, shade(color, -.22), { r: .06 });
  k.box(w, top - g, d, 0, g, -d / 2, color, { r: .1, seg: 2 });
  /* 모서리 기둥, 층 띠 */
  [-1, 1].forEach((s) => k.box(.5, top - g, .24, s * (w / 2 - .22), g, .06, shade(color, .22), { r: .04 }));
  if (belt) for (let f = 1; f < floors; f++) k.box(w + .16, .16, .26, 0, g + f * step + .16, .04, shade(color, .28), { r: .04 });
  if (brick) for (let i = 0; i < w * floors * 1.5; i++) k.box(.44, .15, .06, rg(-w / 2 + .8, w / 2 - .8), g + Math.floor(rg(1, (top - g) / .22 - 1)) * .22, .02, shade(color, rg(-.22, .16)), { r: .015, line: false });
  windows(k, w - .6, g + .85, floors, cols, .02, { ww, wh, step, arch, frame });
  if (sides) [-1, 1].forEach((s) => k.at(s * w / 2, 0, -d / 2, s * Math.PI / 2, () => windows(k, d - .8, g + .85, floors, Math.max(2, Math.round(d / 3)), .02, { ww, wh, step, frame })));
  (roofs[roof] || roofs.flat)(k, w, d, top, roof === 'mansard' ? PAL.teal : trim);
  if (roof === 'flat' && things) roofs.things(k, w, d, top);
  k.rod([w / 2 - .06, .3, .22], [w / 2 - .06, top - .2, .22], .07, shade(color, -.3));
  return top;
}

/* 포트폴리오의 가게 다섯 채. 첫 화면 거리에도 같은 집이 서 있음 */
const shops = {
  apps: { w: 8.6, floors: 2, color: PAL.teal, trim: PAL.ink, shop: PAL.deep, item: 'apps', cols: 3, ww: 1.75, wh: 1.95, roof: 'garden' },
  games: { w: 8.6, floors: 1, color: PAL.sky, shop: PAL.terra, item: 'games', awn: [PAL.red, PAL.ivory], cols: 3, ww: 1.5, roof: 'steps' },
  web: { w: 8.6, floors: 2, color: PAL.sage, shop: PAL.brick, item: 'web', awn: [PAL.mustard, PAL.ivory], cols: 2, ww: 2.3, roof: 'flat' },
  pictures: { w: 8.6, floors: 1, color: PAL.peach, shop: PAL.teal, item: 'pictures', awn: [PAL.teal, PAL.ivory], cols: 3, roof: 'mansard' },
  video: { w: 8.6, floors: 1, color: PAL.mustard, shop: '#7a3f22', item: 'video', cols: 3, arch: true, wh: 2.1, roof: 'cinema' },
};
/* 극장 처마의 전구 줄 */
function marquee(k, w, y) {
  k.box(w + .8, .95, 1.9, 0, y, .75, PAL.red, { r: .08 }); k.box(w + 1, .16, 2.1, 0, y + .92, .75, PAL.ivory, { r: .04 }); k.box(w + 1, .16, 2.1, 0, y - .1, .75, PAL.ivory, { r: .04 });
  const n = Math.round(w / .72); for (let i = 0; i <= n; i++) k.ball(.13, -w / 2 + i * w / n, y + .48, 1.74, '#fff0bd', { b: 'bulb', detail: 1 });
}
function house(k, name) {
  building(k, shops[name]);
  if (name === 'video') marquee(k, shops.video.w, 3.2);
}

/* 포트폴리오 칸의 1층 가게: 넓은 진열창 안에 큰 아이콘 하나. inner는 아이콘이 또렷해지는 안쪽 벽 색 */
const stalls = {
  apps: { color: PAL.teal, inner: '#ffe3ae', roof: PAL.ink },
  games: { color: PAL.terra, inner: '#1f6f74', roof: PAL.ivory, awn: [PAL.red, PAL.ivory] },
  web: { color: PAL.sage, inner: '#a8442f', roof: PAL.ivory, awn: [PAL.mustard, PAL.ivory] },
  pictures: { color: PAL.peach, inner: '#1d5f5c', roof: PAL.ivory, awn: [PAL.teal, PAL.ivory] },
  video: { color: PAL.mustard, inner: '#ffe9c0', roof: PAL.ivory },
};
function stall(k, name) {
  const { color, inner, roof, awn } = stalls[name], w = 8.8, d = 6.5, h = 5.7, deep = 2, low = .5, high = 4.45, doorW = 1.45, gw = 5.9, gx = -w / 2 + .45 + gw / 2, dx = w / 2 - .4 - doorW / 2;
  k.box(w, h, d - deep, 0, 0, -deep - (d - deep) / 2, color, { r: .06 });
  k.box(w, h - high, deep + .1, 0, high, -deep / 2 + .05, color, { r: .05 }); k.box(w, low, deep, 0, 0, -deep / 2, shade(color, -.25), { r: .04 });
  [[-w / 2 + .22, .45], [w / 2 - .2, .4], [gx + gw / 2 + .1, .28]].forEach(([x, t]) => k.box(t, high + .05, deep + .04, x, 0, -deep / 2 + .02, color, { r: .05 }));
  k.box(w - .3, high, .1, 0, 0, -deep + .06, inner, { r: 0, b: 'room', line: false }); k.box(gw, .06, deep - .1, gx, low, -deep / 2, shade(inner, .2), { r: 0, b: 'room', line: false });
  [low, high - .1].forEach((y) => k.box(gw + .1, .16, .2, gx, y, -.02, PAL.ivory, { r: .03 })); [-1, 1].forEach((s) => k.box(.14, high - low, .18, gx + s * gw / 2, low, -.02, PAL.ivory, { r: .03 }));
  const s = { apps: 1.62, games: 1.62, web: 1.5, pictures: 1.5, video: 1.5 }[name];
  k.at(gx, low + { apps: -.18, games: .55, web: -.35, pictures: -.55, video: -.1 }[name], -.75, 0, goods[name], s);
  k.box(doorW, 3.7, .12, dx, .12, -.7, shade(color, -.42), { r: .03 }); k.box(doorW - .5, 2.2, .06, dx, 1.2, -.62, '#ffd890', { r: 0, b: 'lit' }); k.ball(.08, dx - .52, 1.7, -.56, PAL.mustard, { detail: 1 });
  k.box(doorW + .4, .16, 1, dx, 0, .35, PAL.stone, { r: .04 });
  if (awn) awning(k, w + .1, h - .25, .08, awn, { out: 1.2, drop: .95, n: 13 });
  if (name === 'video') marquee(k, w - .2, 4.55);
  if (name === 'apps') [-2, 0, 2].forEach((x) => { k.rod([x, h - .3, .1], [x, h - .15, .9], .04, PAL.ink); k.cyl(.3, .12, .28, x, h - .5, .92, PAL.ink); k.ball(.14, x, h - .5, .92, '#ffe2a0', { b: 'bulb', detail: 1 }); });
  k.box(w + .6, .34, d + .6, 0, h - .06, -d / 2, roof, { r: .08 }); k.box(w + .3, .4, d + .3, 0, h + .26, -d / 2, shade(roof, -.05), { r: .06 });
  const y = h + .64;
  if (name === 'apps') { for (let i = 0; i < 7; i++) { const x = -3.6 + i * 1.2; k.box(1, .45, .8, x, y, -.7, PAL.wood, { r: .05 }); k.ball(rg(.48, .62), x, y + .8, -.7, pick([PAL.leaf, PAL.leaf2, PAL.leaf3]), { detail: 2, rough: .1, b: 'leaf' }); } }
  if (name === 'games') [[.56, .75], [.36, 1.45], [.16, 2.15]].forEach(([p, t], i) => k.box(w * p, t, 1.5 + i * .24, 0, y - .05, -1, [PAL.sky, shade(PAL.sky, .25), PAL.red][i], { r: .06 }));
  if (name === 'web') { k.box(1.5, 1, 1.2, -2.3, y, -2, PAL.steel, { r: .06 }); k.cyl(.36, .36, .1, -2.3, y + .5, -1.36, PAL.dark, { axis: 'z' }); k.rod([1.6, y, -2], [1.6, y + 2.2, -2], .05, PAL.ink); [0, .4, .8].forEach((i) => k.rod([.9 + i * .3, y + 2 - i, -2], [2.3 - i * .3, y + 2 - i, -2], .035, PAL.ink)); }
  if (name === 'pictures') { k.at(0, y - .1, -d / 2, Math.PI / 2, () => k.slab([[-d / 2 - .1, 0], [0, 2.1], [d / 2 + .1, 0]], w + .1, 0, 0, 0, PAL.teal, { bevel: .05 })); for (let i = 1; i < 5; i++) k.box(w + .3, .06, .08, 0, y - .1 + 2.1 * i / 5, .16 - (d / 2 + .1) * i / 5, shade(PAL.teal, -.2), { r: 0 }); k.box(.95, 1.9, .95, 2.5, y + .6, -d * .6, PAL.terra, { r: .05 }); k.box(1.2, .2, 1.2, 2.5, y + 2.45, -d * .6, PAL.ivory, { r: .04 }); }
  if (name === 'video') [[.6, .7], [.38, 1.3], [.18, 1.85]].forEach(([p, t]) => { k.box(w * p, t, .7, 0, y - .05, -.4, PAL.mustard, { r: .06 }); k.box(w * p + .24, .16, .9, 0, y - .05 + t, -.4, PAL.ivory, { r: .04 }); });
}

function tree(k, x, z, s = 1, tones = [PAL.leaf3, PAL.leaf, PAL.leaf2], detail = 3) {
  k.at(x, 0, z, rg(0, 6), () => {
    k.cyl(.2, .12, 2.3, 0, 0, 0, PAL.wood, { seg: 8 }); k.rod([0, 1.6, 0], [.75, 2.7, .1], .08, PAL.wood); k.rod([0, 1.8, 0], [-.7, 2.8, -.2], .07, PAL.wood);
    [[0, 3.3, 0, 1.45, 0], [1, 3, .2, 1, 1], [-1, 3.1, -.1, 1.05, 0], [.25, 2.9, 1, .95, 1], [-.2, 3, -1, 1, 0], [.35, 4.35, .1, 1.05, 2], [-.55, 4.1, .3, .85, 1]].forEach(([a, b, c, r, t]) => k.ball(r, a, b, c, tones[t], { detail, rough: .13, b: 'leaf' }));
    k.ring(1.9, 0, 3.4, 0, 'z', 26); k.ring(1.9, 0, 3.4, 0, 'x', 26); k.ring(2, 0, 3.2, 0, 'y', 26);
    k.box(1.7, .16, 1.7, 0, 0, 0, PAL.stone, { r: .05 });
  }, s);
}
const cypress = (k, x, z, s = 1) => k.at(x, 0, z, 0, () => { k.cyl(.14, .12, .6, 0, 0, 0, PAL.wood, { seg: 8 }); k.ball(1, 0, 2.5, 0, PAL.leaf3, { s: [.72, 2.2, .72], rough: .07, b: 'leaf' }); k.cyl(.5, .42, .5, 0, 0, 0, PAL.terra, { seg: 14 }); k.ring(.72, 0, 2.4, 0); k.path([[-.72, 2.4, 0], [0, 4.7, 0], [.72, 2.4, 0], [0, .4, 0]], true); }, s);
function hedge(k, x0, x1, z, h = .9) { for (let x = x0; x < x1; x += .8) k.ball(.62, x + .4, h * .55, z + rg(-.06, .06), pick([PAL.leaf, PAL.leaf3, PAL.leaf]), { s: [1, h, .8], detail: 2, rough: .1, b: 'leaf' }); k.path([[x0, 0, z], [x1, 0, z], [x1, h, z], [x0, h, z]], true); }
function fence(k, x0, x1, z) { for (let x = x0; x <= x1 + .01; x += .42) { k.box(.2, 1, .07, x, 0, z, PAL.ivory, { r: .03, line: false }); k.path([[x, 0, z], [x, 1.05, z]]); } [.28, .7].forEach((y) => k.box(x1 - x0, .1, .08, (x0 + x1) / 2, y, z - .05, PAL.ivory, { r: .02 })); }
function lamp(k, x, z, s = 1) {
  k.at(x, 0, z, 0, () => {
    k.cyl(.34, .26, .5, 0, 0, 0, PAL.ink, { seg: 12 }); k.cyl(.1, .07, 5, 0, .5, 0, PAL.ink, { seg: 10 }); k.cyl(.16, .16, .16, 0, 2.2, 0, PAL.ink, { seg: 12, line: false });
    [-1, 1].forEach((i) => { let last = [0, 5.1, 0]; for (let t = 1; t <= 6; t++) { const a = t / 6 * Math.PI * .5, p = [i * 1.05 * Math.sin(a), 5.1 + .55 * (1 - Math.cos(a)) * 1.2, 0]; k.rod(last, p, .055, PAL.ink); last = p; } k.cyl(.3, .12, .2, i * 1.05, 5.55, 0, PAL.ink, { seg: 12 }); k.ball(.33, i * 1.05, 5.35, 0, '#ffe3a3', { b: 'bulb', detail: 2, line: true }); });
    k.ball(.13, 0, 5.62, 0, PAL.mustard, { detail: 1 });
  }, s);
}
function bench(k, x, z, turn = 0) { k.at(x, 0, z, turn, () => { [0, .2, .4].forEach((i) => k.box(2, .08, .15, 0, .5, i - .2, PAL.wood, { r: .02 })); [.75, .98].forEach((y) => k.box(2, .16, .07, 0, y, -.32, PAL.wood, { r: .02 })); [-.8, .8].forEach((i) => { k.box(.09, .5, .6, i, 0, 0, PAL.ink, { r: .02 }); k.box(.09, .7, .08, i, .45, -.36, PAL.ink, { r: .02 }); }); }); }

const SKIN = ['#f2c7a2', '#d9a27c', '#f4d0b0'];
function person(k, x, z, turn, { top = PAL.red, legs = PAL.dark, hair = '#3a2a24', wave = 0, hold = null, hat = null, skin = pick(SKIN) } = {}) {
  k.at(x, 0, z, turn, () => {
    [-.13, .13].forEach((i) => { k.cyl(.1, .12, .78, i, .08, 0, legs, { seg: 8, line: false }); k.box(.19, .12, .34, i, 0, .06, PAL.dark, { r: .05, line: false }); });
    k.box(.56, .74, .36, 0, .8, 0, top, { r: .15, seg: 2, line: false });
    k.ball(.25, 0, 1.76, 0, skin, { detail: 2 }); k.ball(.27, 0, 1.83, -.05, hair, { detail: 2, s: [1, .9, 1] });
    k.rod([-.32, 1.42, 0], [-.42, .98, .08], .075, top); k.ball(.08, -.43, .92, .1, skin, { detail: 1 });
    if (wave) { k.rod([.32, 1.42, 0], [.58, 1.92, .06], .075, top); k.ball(.09, .61, 2.02, .06, skin, { detail: 1 }); } else { k.rod([.32, 1.42, 0], [.4, .98, .12], .075, top); k.ball(.08, .41, .92, .14, skin, { detail: 1 }); }
    if (hold) k.box(.36, .4, .16, .44, .5, .16, hold, { r: .04 });
    if (hat) { k.ball(.28, 0, 1.88, 0, hat, { detail: 2, s: [1, .8, 1] }); k.box(.5, .05, .3, 0, 1.86, .18, hat, { r: .02, line: false }); }
    k.ring(.25, 0, 1.78, 0, 'z', 14); k.path([[0, 1.5, 0], [0, .85, 0], [-.16, 0, 0], [0, .85, 0], [.16, 0, 0]]); k.path([[-.42, .98, 0], [0, 1.45, 0], wave ? [.58, 1.95, 0] : [.42, .98, 0]]);
  });
}

/* ───────── 탈것 ───────── */
function wheel(k, x, z, r = .42, y = r) { k.cyl(r, r, .28, x, y, z, '#1d2527', { axis: 'z', seg: 20 }); k.cyl(r * .58, r * .58, .32, x, y, z, PAL.steel, { axis: 'z', seg: 16 }); k.cyl(r * .2, r * .2, .36, x, y, z, PAL.ink, { axis: 'z', seg: 8, line: false }); }
function car(k, color = PAL.mustard, taxi = true) {
  const body = [[-2.15, .42], [-2.2, .95], [-1.95, 1.12], [1.05, 1.18], [2.05, 1.02], [2.2, .8], [2.16, .42]];
  k.slab(body, 1.8, 0, 0, 0, color, { bevel: .14 });
  k.slab([[-1.62, 1.05], [-1.15, 1.72], [.35, 1.74], [1.02, 1.08]], 1.56, 0, 0, 0, color, { bevel: .1 });
  k.slab([[-1.36, 1.12], [-1.02, 1.6], [-.36, 1.62], [-.36, 1.12]], 1.6, 0, 0, 0, '#ffffff', { b: 'glass' }); k.slab([[-.24, 1.12], [-.24, 1.62], [.26, 1.62], [.72, 1.12]], 1.6, 0, 0, 0, '#ffffff', { b: 'glass' });
  [-.92, .92].forEach((z) => { [-1.32, 1.32].forEach((x) => { k.cyl(.52, .52, .1, x, .42, z * .97, PAL.dark, { axis: 'z', seg: 20, line: false }); wheel(k, x, z * .93); }); k.box(.24, .06, .05, -.3, .98, z, PAL.ink, { r: .02, line: false }); });
  k.box(.12, .18, 1.86, 2.16, .42, 0, PAL.steel, { r: .04 }); k.box(.12, .18, 1.86, -2.2, .42, 0, PAL.steel, { r: .04 });
  [-.62, .62].forEach((z) => { k.ball(.15, 2.14, .82, z, '#fff2cc', { b: 'bulb', detail: 1 }); k.box(.06, .16, .3, -2.17, .82, z, PAL.red, { r: .02, b: 'bulb', line: false }); });
  if (taxi) k.box(.5, .24, .8, -.3, 1.74, 0, '#fff0bd', { r: .06, b: 'bulb' });
}
function truck(k) {
  k.box(6, .3, 1.9, -.2, .55, 0, PAL.dark, { r: .05 }); k.box(4.1, 2.5, 2.1, -1.05, .85, 0, PAL.ivory, { r: .12, seg: 2 }); k.box(4.14, .5, 2.14, -1.05, 1.25, 0, PAL.teal, { r: .05 });
  k.slab([[1.15, .6], [1.15, 2.5], [2.15, 2.5], [2.75, 1.65], [2.85, .6]], 2, 0, 0, 0, PAL.terra, { bevel: .12 });
  k.slab([[1.45, 1.6], [1.45, 2.26], [2.06, 2.26], [2.48, 1.6]], 2.04, 0, 0, 0, '#ffffff', { b: 'glass' }); [-2.3, 1.95].forEach((x) => [-.92, .92].forEach((z) => wheel(k, x, z, .5))); k.box(.12, .2, 2.05, 2.88, .5, 0, PAL.steel, { r: .04 });
  [-.7, .7].forEach((z) => k.ball(.16, 2.82, .98, z, '#fff2cc', { b: 'bulb', detail: 1 }));
  k.at(-1.05, 1.9, 0, 0, () => [-1, 1].forEach((s) => k.at(0, 0, s * 1.08, s < 0 ? Math.PI : 0, () => { k.cyl(.5, .5, .06, -.9, .3, 0, PAL.mustard, { axis: 'z', seg: 24 }); k.box(1.4, .16, .05, .55, .42, 0, PAL.deep, { r: .02 }); k.box(.9, .16, .05, .3, .12, 0, PAL.deep, { r: .02 }); })));
}
function tram(k) {
  k.box(11.5, 2.7, 2.3, 0, .7, 0, PAL.red, { r: .35, seg: 3 }); k.box(11.56, .95, 2.36, 0, .7, 0, PAL.ivory, { r: .28, seg: 2 }); k.box(10.6, .26, 1.7, 0, 3.4, 0, PAL.ivory, { r: .1 }); k.box(10.9, .4, 1.7, 0, .32, 0, PAL.dark, { r: .05 });
  for (let i = 0; i < 7; i++) { const x = -4.5 + i * 1.5, door = i === 2 || i === 5; [-1, 1].forEach((s) => { k.box(door ? 1 : 1.2, door ? 2.05 : 1.15, .06, x, door ? .98 : 1.88, s * 1.17, '#ffdf9a', { r: 0, b: 'lit' }); k.box(door ? 1.14 : 1.34, .09, .1, x, 3.03, s * 1.17, PAL.ivory, { r: .02, line: false }); if (door) k.box(.07, 2.05, .1, x, .98, s * 1.18, PAL.ivory, { r: 0 }); }); }
  [-1, 1].forEach((s) => { k.box(.08, 1.2, 1.7, s * 5.76, 1.85, 0, '#ffffff', { r: .02, b: 'glass' }); [-.7, .7].forEach((z) => k.ball(.16, s * 5.76, 1.05, z, '#fff2cc', { b: 'bulb', detail: 1 })); [-3.6, 3.6].forEach((x) => wheel(k, x + s * .75, s * .95, .4)); });
  k.rod([-.9, 3.6, 0], [.5, 4.5, 0], .05, PAL.ink); k.rod([.5, 4.5, 0], [-.7, 5.35, 0], .05, PAL.ink); k.rod([-.7, 5.38, -.8], [-.7, 5.38, .8], .05, PAL.ink);
}
/* 자전거와 사람. 바퀴는 따로 돌림 */
function bikeFrame(k) {
  const c = PAL.red; k.rod([-.62, .42, 0], [-.1, .42, 0], .04, c); k.rod([-.1, .42, 0], [-.32, 1.02, 0], .045, c); k.rod([-.62, .42, 0], [-.3, .95, 0], .035, c); k.rod([-.1, .42, 0], [.42, .98, 0], .045, c); k.rod([-.3, .95, 0], [.4, 1, 0], .045, c); k.rod([.4, 1.18, 0], [.62, .42, 0], .04, PAL.steel); k.rod([.4, 1.18, -.26], [.4, 1.18, .26], .03, PAL.ink); k.box(.32, .08, .18, -.34, 1.04, 0, PAL.ink, { r: .03 });
  k.box(.36, .56, .3, -.08, 1.24, 0, PAL.teal, { r: .12, seg: 2, line: false }); k.rod([.02, 1.7, .16], [.38, 1.22, .22], .06, PAL.teal); k.rod([.02, 1.7, -.16], [.38, 1.22, -.22], .06, PAL.teal); k.ball(.2, .1, 2, 0, SKIN[0], { detail: 2 }); k.ball(.22, .08, 2.07, 0, PAL.mustard, { detail: 2, s: [1.1, .8, 1] });
  k.rod([-.2, 1.24, .12], [.18, .9, .14], .08, PAL.dark); k.rod([.18, .9, .14], [-.02, .38, .14], .065, PAL.dark); k.rod([-.2, 1.24, -.12], [.12, 1, -.14], .08, PAL.dark); k.rod([.12, 1, -.14], [-.16, .58, -.14], .065, PAL.dark);
  k.box(.4, .3, .4, .72, .95, 0, PAL.wood, { r: .04 }); k.ball(.13, .68, 1.32, .06, PAL.rose, { detail: 1 }); k.ball(.13, .78, 1.3, -.08, PAL.mustard, { detail: 1 });
}
function bikeWheel(k) { k.put(new THREE.TorusGeometry(.4, .035, 6, 28), '#1d2527'); k.ring(.4, 0, 0, 0, 'z', 28); for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI; k.rod([Math.cos(a) * -.38, Math.sin(a) * -.38, 0], [Math.cos(a) * .38, Math.sin(a) * .38, 0], .009, PAL.steel, 'clay', 4); } }

/* ───────── 하늘 ───────── */
function balloon(k, [a, b, c], { basket = true } = {}) {
  const n = 12, prof = [[.12, 5.6], [1.1, 5.48], [2.1, 5.02], [2.85, 4.2], [3.18, 3.1], [3.05, 1.95], [2.5, .75], [1.75, -.35], [1.05, -1.2], [.72, -1.62]];
  for (let g = 0; g < n; g++) {
    const p = [], idx = [], m = 5, color = [a, b][g % 2];
    prof.forEach(([r, y]) => { for (let j = 0; j <= m; j++) { const t = (g + j / m) / n * Math.PI * 2, puff = r * (1 + .05 * Math.sin(j / m * Math.PI)); p.push(Math.cos(t) * puff, y, Math.sin(t) * puff); } });
    for (let i = 0; i < prof.length - 1; i++) for (let j = 0; j < m; j++) { const q = i * (m + 1) + j; idx.push(q, q + 1, q + m + 1, q + 1, q + m + 2, q + m + 1); }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); geo.setIndex(idx); geo.computeVertexNormals(); k.put(geo, color);
    const t = g / n * Math.PI * 2; k.path(prof.map(([r, y]) => [Math.cos(t) * r, y, Math.sin(t) * r]));
  }
  k.cyl(2.72, 2.32, .06, 0, .4, 0, c, { line: false, open: true }); [[3.18, 3.1], [2.5, .75], [2.1, 5.02], [.72, -1.62]].forEach(([r, y]) => k.ring(r, 0, y, 0, 'y', 32)); k.cyl(.76, .72, .16, 0, -1.72, 0, c, { seg: 18 }); k.ball(.18, 0, 5.62, 0, c, { detail: 1 });
  if (!basket) return;
  [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([x, z]) => k.rod([x * .5, -1.7, z * .5], [x * .42, -3.1, z * .42], .025, PAL.ink)); k.box(1.05, .8, 1.05, 0, -3.9, 0, PAL.wood, { r: .1, seg: 2 }); k.box(1.2, .14, 1.2, 0, -3.16, 0, shade(PAL.wood, -.3), { r: .05 }); [-3.7, -3.45].forEach((y) => k.box(1.09, .05, 1.09, 0, y, 0, shade(PAL.wood, -.25), { r: .01, line: false }));
  k.ball(.17, -.15, -2.72, 0, SKIN[0], { detail: 2 }); k.box(.34, .4, .26, -.15, -3.22, 0, PAL.teal, { r: .1, line: false }); k.cyl(.14, .1, .3, 0, -2.1, 0, PAL.steel, { seg: 8 });
}
function cloud(k, s = 1, seedling = 1) {
  const puffs = [[-3.1, .1, 0, 1.25], [-1.7, .75, .2, 1.75], [.1, 1.25, -.1, 2.15], [1.9, .7, .15, 1.7], [3.3, .1, 0, 1.2], [-.8, .1, 1, 1.35], [1.1, .05, 1, 1.4], [0, 0, -1, 1.5]];
  puffs.forEach(([x, y, z, r], i) => k.ball(r * s * (1 + .12 * Math.sin(i * 2.1 + seedling)), x * s, y * s, z * s, '#ffffff', { b: 'cloud', s: [1, .84, 1], detail: 4 }));
  puffs.slice(0, 5).forEach(([x, y, , r]) => k.at(x * s, y * s, 0, 0, () => k.path(arc(0, 0, r * s, 0, Math.PI, 12).map(([a, b]) => [a, b, 0])))); k.path([[-4.3 * s, .1 * s, 0], [4.4 * s, .1 * s, 0]]);
}
function plane(k) {
  const tri = (a, b, c, color) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([...a, ...b, ...c, ...a, ...c, ...b], 3)); g.computeVertexNormals(); k.put(g, color); k.path([a, b, c], true); };
  tri([3, 0, 0], [-1.6, .35, -1.6], [-1.3, .12, -.16], '#ffffff'); tri([3, 0, 0], [-1.3, .12, .16], [-1.6, .35, 1.6], '#ffffff'); tri([3, 0, 0], [-1.3, .12, -.16], [-1.1, -.85, 0], '#dfe9e6'); tri([3, 0, 0], [-1.1, -.85, 0], [-1.3, .12, .16], '#cfdedb');
}
function wing(k, s) { const g = new THREE.BufferGeometry(); const v = [0, 0, -.16, .1, .06, -.1 + s * .75, 0, 0, .2, .1, .06, -.1 + s * .75, -.18, .02, s * 1.35, 0, 0, .2]; const back = []; for (let i = 0; i < v.length; i += 9) back.push(...v.slice(i, i + 3), ...v.slice(i + 6, i + 9), ...v.slice(i + 3, i + 6)); g.setAttribute('position', new THREE.Float32BufferAttribute([...v, ...back], 3)); g.computeVertexNormals(); k.put(g, '#f4f6f2'); k.path([[0, 0, -.16], [.1, .06, -.1 + s * .75], [-.18, .02, s * 1.35], [0, 0, .2]], true); }

/* ───────── 공사장과 크레인 ───────── */
function site(k) {
  const w = 11, d = 8, f = 4;
  for (let i = 0; i <= f; i++) { if (i) k.box(w + .6, .36, d + .6, 0, i * 3.4 - .36, -d / 2, '#c9c6bb', { r: .05 }); if (i < f) for (let a = 0; a < 4; a++) for (let b = 0; b < 3; b++) k.box(.5, 3.1, .5, -w / 2 + .3 + a * (w - .6) / 3, i * 3.4, -.3 - b * (d - .6) / 2, '#d8d4c7', { r: .04 }); }
  k.box(3.4, 2.9, .2, -3.4, 0, -.4, PAL.brick, { r: .02 }); k.box(3.4, 1.7, .2, .3, 3.4, -.4, PAL.brick, { r: .02 });
  for (let i = 0; i <= 4; i++) k.rod([-w / 2 + i * w / 4, 0, 1.2], [-w / 2 + i * w / 4, 13.2, 1.2], .06, PAL.mustard); for (let j = 1; j <= 5; j++) { k.rod([-w / 2, j * 2.5, 1.2], [w / 2, j * 2.5, 1.2], .05, PAL.mustard); if (j < 5) k.box(w, .1, .9, 0, j * 2.5 - .1, .8, PAL.wood, { r: .02 }); } for (let i = 0; i < 4; i++) k.rod([-w / 2 + i * w / 4, i % 2 ? 2.5 : 0, 1.22], [-w / 2 + (i + 1) * w / 4, i % 2 ? 0 : 2.5, 1.22], .045, PAL.mustard);
  for (let a = 0; a < 4; a++) for (let b = 0; b < 3; b++) for (let c = 0; c < 2; c++) k.rod([-w / 2 + .2 + a * (w - .6) / 3 + c * .22, f * 3.4, -.3 - b * (d - .6) / 2], [-w / 2 + .2 + a * (w - .6) / 3 + c * .22, f * 3.4 + 1.1, -.3 - b * (d - .6) / 2], .03, PAL.brick);
  for (let i = 0; i < 9; i++) k.box(1.4, 1.2, .12, -w / 2 - .4 + i * 1.5, 0, 2.6, i % 2 ? PAL.ivory : PAL.red, { r: .03 });
  k.at(1.6, f * 3.4, -1, 0, () => person(k, 0, 0, .2, { top: PAL.mustard, hat: PAL.red, wave: 1 }));
}
function mast(k, h) { const r = .75; [[-r, -r], [r, -r], [r, r], [-r, r]].forEach(([x, z]) => k.rod([x, 0, z], [x, h, z], .1, PAL.mustard)); for (let y = 0; y < h - 1; y += 1.6) [[-r, r, r, r], [-r, -r, r, -r], [-r, -r, -r, r], [r, -r, r, r]].forEach(([a, b, c, d], i) => { k.rod([a, y, b], [c, y + 1.6, d], .045, PAL.mustard); k.rod([a, y, b], [c, y, d], .04, PAL.mustard); }); k.box(3, .8, 3, 0, 0, 0, '#c9c6bb'); }
/* 크레인 머리: 따로 천천히 돎. 팔은 왼쪽 */
function jib(k, len) {
  k.box(2.2, .5, 2.2, 0, 0, 0, PAL.ink); k.box(1.4, 1.7, 1.3, -.9, .45, 1.3, PAL.mustard, { r: .1 }); k.box(1.1, .9, .06, -.9, .95, 1.96, '#ffe0a0', { r: 0, b: 'lit' });
  const beam = (x0, x1) => { const n = Math.round(Math.abs(x1 - x0) / 1.5), s = (x1 - x0) / n; [[.7, -.6], [.7, .6], [1.9, 0]].forEach(([y, z]) => k.rod([x0, y, z], [x1, y, z], .085, PAL.mustard)); for (let i = 0; i < n; i++) { const a = x0 + i * s; k.rod([a, .7, -.6], [a + s / 2, 1.9, 0], .04, PAL.mustard); k.rod([a, .7, .6], [a + s / 2, 1.9, 0], .04, PAL.mustard); k.rod([a + s / 2, 1.9, 0], [a + s, .7, .6], .04, PAL.mustard); k.rod([a, .7, -.6], [a, .7, .6], .04, PAL.mustard); } };
  beam(-1, -len); beam(1, 8); k.rod([0, .5, 0], [0, 6, 0], .16, PAL.mustard); k.rod([0, 6, 0], [-len * .7, 1.9, 0], .045, PAL.ink); k.rod([0, 6, 0], [7, 1.9, 0], .045, PAL.ink); k.box(2.2, 1.9, 1.5, 6.9, -.8, 0, '#9aa39f'); k.ball(.2, 0, 6.2, 0, PAL.red, { b: 'bulb', detail: 1 });
}
function hook(k, drop) { k.box(1.3, .4, 1.5, 0, .3, 0, PAL.ink); [-.3, .3].forEach((x) => k.rod([x, .3, 0], [x * .5, -drop, 0], .03, PAL.ink)); k.box(.5, .6, .4, 0, -drop - .5, 0, PAL.red); [[-1.6, -.4], [1.6, -.4], [-1.6, .4], [1.6, .4]].forEach(([x, z]) => k.rod([0, -drop - .5, 0], [x, -drop - 2, z], .025, PAL.ink)); [0, 1, 2].forEach((i) => k.box(4.4, .3, .4, 0, -drop - 2.3, -.45 + i * .45, PAL.brick, { r: .03 })); }

/* ───────── 마을 배치 ───────── */
function groundwork(k) {
  /* 인도와 광장: 판석 하나하나 */
  k.box(140, .3, 10, 0, -.3, 1.5, PAL.stone, { r: .05, line: false }); k.box(140, .3, 4, 0, -.3, 21.4, PAL.stone, { r: .05, line: false });
  k.box(140, .34, .4, 0, -.3, 6.6, '#efe4cf', { r: .06, line: false }); k.box(140, .34, .4, 0, -.3, 19.2, '#efe4cf', { r: .06, line: false });
  for (let x = -60; x < 60; x += 2) for (let z = -2.5; z < 6; z += 2) k.box(1.94, .06, 1.94, x + (z % 4 ? 0 : 1), -.03, z + .5, shade(PAL.stone, rg(-.12, .22)), { r: .03, line: false });
  for (let i = -7; i <= 7; i++) k.path([[i * 8, 0, -3], [i * 8, 0, 6.4]]); k.path([[-60, 0, 6.4], [60, 0, 6.4]]); k.path([[-60, 0, 19.3], [60, 0, 19.3]]);
  k.box(40, .14, 11, 0, -.03, -6.5, '#e6c9a4', { r: .05 }); for (let i = 0; i < 9; i++) k.ring(1 + i * .55, 0, .13, -3.4, 'y', 40);
  k.cyl(5.6, 5.6, .06, 0, .1, -3.2, '#d9b48c', { seg: 48 }); k.cyl(4.4, 4.4, .08, 0, .1, -3.2, '#efd9b8', { seg: 48 });
  /* 차선과 횡단보도 */
  for (let x = -60; x < 60; x += 5) if (Math.abs(x + 1.5) > 4) k.box(2.6, .03, .2, x, -.29, 12.7, PAL.ivory, { r: 0 });
  [10.1, 11.5].forEach((z) => { k.box(140, .06, .1, 0, -.29, z, '#7d8788', { r: 0 }); });
  for (let i = 0; i < 10; i++) k.box(4.4, .03, .62, -1.5, -.285, 7.6 + i * 1.18, PAL.ivory, { r: 0 });
}

/* 가운데 작업장: 지붕 위 철골에 인사말이 섬. 여기는 글자만 빼고 */
function workshop(k) {
  const w = 34;
  k.box(w, 4.4, 9, 0, 3.6, -4.5, PAL.ivory, { r: .1 }); k.box(w - .2, 3.6, 7, 0, 0, -5.5, PAL.deep, { r: .05 });
  k.box(w + .8, .4, 9.8, 0, 7.9, -4.5, PAL.terra, { r: .08 }); k.box(w + .4, .5, 9.4, 0, 8.25, -4.5, PAL.ivory, { r: .06 });
  [['sign', PAL.terra, [PAL.terra, PAL.ivory]], ['pictures', PAL.teal, [PAL.teal, PAL.ivory]], ['web', PAL.brick, [PAL.mustard, PAL.ivory]], ['music', PAL.deep, [PAL.red, PAL.ivory]]].forEach(([item, color, awn], i) => k.at(-w / 2 + 4.25 + i * 8.5, 0, 0, 0, () => shopFront(k, 8.4, 3.9, color, item, { awn, door: i % 2 ? 1 : -1 })));
  for (let i = 0; i < 12; i++) pane(k, -w / 2 + 1.6 + i * 2.8, 4.75, .02, 1.7, 2.1, { on: rnd() < .6, frame: PAL.teal, bars: 2 });
  k.size([-w / 2, 8.9, .3], [w / 2, 8.9, .3], '34000', [0, -9.3, 1.4]);
}
/* 옥상 간판 틀. lines = [[글자 이름, 크기, y]], w 틀 너비, h 틀 높이 */
function signFrame(k, w, h) {
  const n = Math.round(w / 3.4);
  for (let i = 0; i <= n; i++) { const x = -w / 2 + i * w / n; k.rod([x, 0, -1], [x, h, -1], .1, PAL.ink); k.rod([x, 0, -3.6], [x, h * .82, -1], .08, PAL.ink); if (i < n) { k.rod([x, h * .1, -1], [x + w / n, h * .9, -1], .05, PAL.ink); } }
  [.3, h * .5, h - .1].forEach((y) => k.rod([-w / 2, y, -1], [w / 2, y, -1], .09, PAL.ink)); k.box(w + 1, .12, 1.1, 0, .1, 1, PAL.wood, { r: .03 }); k.rod([-w / 2 - .5, 1.1, 1.5], [w / 2 + .5, 1.1, 1.5], .04, PAL.ink);
}

function front(k) {
  const row = (x, z, turn, o) => k.at(x, 0, z, turn, () => { building(k, o); });
  k.at(-23.5, 0, -1, 0, () => { house(k, 'video'); k.size([-4.3, 0, 1.8], [-4.3, 9.4, 1.8], '9400', [-.9, 0, 0]); });
  row(-33.6, -1, 0, { w: 9.6, floors: 4, color: PAL.rose, shop: PAL.brick, item: 'sign', awn: [PAL.terra, PAL.ivory], cols: 4, roof: 'tank', brick: true });
  row(-44, -1, 0, { w: 9.4, floors: 2, color: PAL.sage, shop: PAL.teal, item: 'web', awn: [PAL.mustard, PAL.ivory], cols: 3, roof: 'mansard' });
  row(-54.4, -1, 0, { w: 9.4, floors: 3, color: PAL.peach, shop: PAL.deep, item: 'music', awn: [PAL.red, PAL.ivory], cols: 3 });
  k.at(23.5, 0, -1, 0, () => { house(k, 'apps'); k.size([-4.3, 11, .2], [4.3, 11, .2], '8600', [0, 1.7, 0]); });
  k.at(33.2, 0, -1, 0, () => house(k, 'games'));
  row(43.2, -1, 0, { w: 9.6, floors: 3, color: PAL.peach, shop: PAL.brick, item: 'pictures', awn: [PAL.teal, PAL.ivory], cols: 4, brick: true, roof: 'tank' });
  row(53.6, -1, 0, { w: 9.4, floors: 2, color: PAL.sky, shop: PAL.teal, item: 'video', awn: [PAL.mustard, PAL.ivory], cols: 3, roof: 'mansard' });
}
function back(k) {
  const row = (x, z, o) => k.at(x, 0, z, 0, () => building(k, { sides: true, things: true, ...o }));
  row(-29, -17, { w: 10, floors: 5, color: PAL.sky, cols: 4 }); row(-41, -19, { w: 11, floors: 7, color: PAL.cream, trim: PAL.terra, cols: 4, roof: 'tank' }); row(-54, -18, { w: 11, floors: 6, color: PAL.teal, cols: 4 }); row(-66, -19, { w: 10, floors: 5, color: PAL.rose, cols: 4 });
  row(45, -20, { w: 11, floors: 6, color: PAL.sage, cols: 4 }); row(58, -18, { w: 11, floors: 7, color: PAL.rose, trim: PAL.ivory, cols: 4, roof: 'tank' }); row(70, -19, { w: 10, floors: 5, color: PAL.cream, cols: 4 });
  k.at(29.5, 0, -20, 0, site); k.at(38.4, 0, -27, 0, () => mast(k, 25));
  /* 셋째 줄: 단순한 덩어리로 멀어지는 도시 */
  [[-20, -40, 9, 3, PAL.peach], [-32, -42, 11, 7, PAL.sage], [-46, -44, 12, 9, PAL.rose], [-62, -42, 13, 7, PAL.mustard], [-80, -44, 14, 8, PAL.sky], [-9, -44, 9, 2, PAL.cream], [3, -46, 10, 3, PAL.sky], [15, -44, 9, 2, PAL.rose], [26, -46, 11, 4, PAL.mustard], [52, -44, 12, 8, PAL.peach], [68, -42, 13, 7, PAL.teal], [86, -44, 14, 8, PAL.cream]].forEach(([x, z, w, f, color], i) => row(x, z, { w, floors: f, color, cols: Math.round(w / 2.6), sides: false, d: 9, belt: false, roof: i % 3 === 1 ? 'mansard' : 'flat', things: i % 2 === 0 }));
}
function greens(k) {
  [[-17.2, 3.6, 1.15], [-28.4, 4, 1.05], [-39, 4, 1.2], [-49.5, 4, 1], [17.6, 3.6, 1.2], [28.4, 4, 1], [38.3, 4, 1.15], [48.6, 4, 1.05]].forEach(([x, z, s]) => tree(k, x, z, s));
  [[-19, -11, 1.4], [19.2, -10, 1.35], [-20.5, -22, 1.8], [20.4, -20, 1.7]].forEach(([x, z, s]) => tree(k, x, z, s, [PAL.leaf3, '#3f8a62', PAL.leaf], 2));
  [[-10.6, -3.6], [10.6, -3.6]].forEach(([x, z]) => tree(k, x, z, .8, ['#d97b4a', '#e99a50', '#f0b660']));
  cypress(k, -16.6, -5.4, 1); cypress(k, 16.6, -5.4, 1.1); cypress(k, -8, -6.6, .7); cypress(k, 8.2, -6.6, .7);
  [-22.5, -34, -45, 22.8, 33.4, 43.6].forEach((x) => lamp(k, x, 5.7)); lamp(k, -7.4, 5.4); lamp(k, 7.4, 5.4);
  hedge(k, -16, -12.4, -.6); hedge(k, 12.4, 16, -.6); fence(k, -16.2, -12.2, .3); fence(k, 12.2, 16.2, .3);
  bench(k, -5.8, -.4, .5); bench(k, 5.8, -.4, -.5); bench(k, -31, 4.6); bench(k, 36, 4.6);
  /* 우체통, 소화전, 화분 */
  k.at(13.6, 0, 4.9, 0, () => { k.cyl(.36, .36, 1.2, 0, .2, 0, PAL.red, { seg: 18 }); k.ball(.38, 0, 1.4, 0, PAL.red, { detail: 2, s: [1, .55, 1] }); k.box(.44, .08, .1, 0, 1.12, .34, PAL.ink, { r: .02 }); k.cyl(.46, .46, .22, 0, 0, 0, PAL.ink, { seg: 18 }); });
  k.at(-25.5, 0, 5.6, 0, () => { k.cyl(.2, .2, .7, 0, 0, 0, PAL.mustard, { seg: 12 }); k.ball(.22, 0, .74, 0, PAL.mustard, { detail: 1 }); k.cyl(.09, .09, .62, 0, .45, 0, PAL.mustard, { axis: 'x', seg: 8 }); });
  [[-2.6, -4.6], [2.6, -4.6]].forEach(([x, z]) => { k.cyl(.55, .72, .8, x, .15, z, PAL.terra, { seg: 16 }); for (let i = 0; i < 6; i++) k.ball(.33, x + rg(-.4, .4), 1.15 + rg(0, .25), z + rg(-.4, .4), pick([PAL.leaf, PAL.leaf2, PAL.rose, PAL.mustard]), { detail: 1 }); });
}
function folks(k) {
  person(k, -4.4, 2.6, .5, { top: PAL.terra, wave: 1 }); person(k, -3.4, 2.9, -.5, { top: PAL.teal, legs: '#5b6b72', hold: PAL.wood }); person(k, 4.8, 3.4, -.8, { top: PAL.mustard, hair: '#6b3f2a' }); person(k, 11, 4.6, 1.2, { top: PAL.ivory, legs: PAL.teal, hold: PAL.red });
  person(k, -20, 3.4, 2.7, { top: PAL.sky }); person(k, -30, 3, .4, { top: PAL.mustard, hat: PAL.ink }); person(k, -37, 3.4, -1, { top: PAL.rose, hold: PAL.ivory }); person(k, 21, 3.2, .7, { top: PAL.red, wave: 1 }); person(k, 30.6, 3.6, -.6, { top: PAL.teal }); person(k, 31.5, 3.4, .9, { top: PAL.peach, legs: PAL.brick }); person(k, 41, 3.4, 0, { top: PAL.sage });
}
/* 산: 능선 세 겹과 나무 */
function hills(k) {
  const ridge = (z, base, amp, color, dark, f, ph) => {
    const nx = 90, w = 420, geo = new THREE.PlaneGeometry(w, 60, nx, 10), p = geo.attributes.position, col = [], a = new THREE.Color(color), b = new THREE.Color(dark), c = new THREE.Color();
    const height = (x) => base + amp * (.55 * Math.sin(x * f + ph) + .3 * Math.sin(x * f * 2.3 + ph * 2) + .15 * Math.sin(x * f * 5.1 + ph));
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), t = (p.getY(i) + 30) / 60, h = height(x), bump = Math.sin(x * .16 + t * 9) * Math.sin(t * 7 + x * .07) * 1.1 * (1 - t); p.setXYZ(i, x, h * Math.sin(t * Math.PI / 2) + bump, z + 34 * (1 - t)); c.copy(b).lerp(a, t); col.push(c.r, c.g, c.b); }
    geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); geo.computeVertexNormals(); k.put(geo, color, 'far');
    k.path(Array.from({ length: 121 }, (_, i) => { const x = -w / 2 + i * w / 120; return [x, height(x), z]; }));
    return height;
  };
  const h1 = ridge(-86, 13, 6, '#6fae83', '#3f8a6b', .035, 1.2), h2 = ridge(-128, 24, 9, '#7fb8a0', '#5a9f8c', .022, 3.9); ridge(-180, 40, 13, '#a3cbc0', '#86b9b1', .016, .6);
  k.quiet = true;
  for (let i = 0; i < 110; i++) { const x = rg(-150, 150), t = rg(.25, 1), z = -86 + 34 * (1 - t), y = h1(x) * Math.sin(t * Math.PI / 2) - .6, s = rg(.8, 1.6); k.cyl(1.5 * s, .05, 4.6 * s, x, y, z, pick(['#2f7a5c', '#3d8c66', '#4f9d6c']), { seg: 7, b: 'far', line: false }); }
  for (let i = 0; i < 80; i++) { const x = rg(-190, 190), s = rg(1, 2); k.cyl(1.7 * s, .05, 5 * s, x, h2(x) - 1.4, -127, pick(['#4f9080', '#5b9c88']), { seg: 6, b: 'far', line: false }); }
  k.quiet = false;
}
/* 카메라 바로 앞: 크게 스쳐 지나가는 것들 */
function near(k) {
  tree(k, -22.5, 21, 1.5, [PAL.leaf3, PAL.leaf, PAL.leaf2], 4); lamp(k, 19.4, 21, 1.1); tree(k, 26.5, 21, 1.5, [PAL.leaf3, PAL.leaf, PAL.leaf2], 4); lamp(k, -31, 21, 1.1); hedge(k, -18.5, -13.6, 21, 1.1); fence(k, 13.4, 18.6, 21);
}
return { THREE, V3, Kit, PAL, glyphs, word, span, shade, building, house, stall, shops, goods, awning, marquee, tree, cypress, lamp, bench, person, car, truck, tram, bikeFrame, bikeWheel, balloon, cloud, plane, wing, site, mast, jib, hook, groundwork, workshop, signFrame, front, back, greens, folks, hills, near, hedge, fence, reseed: (n) => { seed = n; } };
})();
