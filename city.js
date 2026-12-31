'use strict';

/* 첫 화면 아래의 배경: 비스듬히 내려다본 3D 도시(town.js 모형).
   스크롤하면 카메라가 도시 위를 지나가고, 벽 색 위에 명암만 얹어 색이 튀지 않음. 커서 그늘에는 도면이 보임.
   글자 뒤에서는 도시와 도면이 옅어짐 */
const City = {
  /* 끝없이 되풀이되는 한 구역. x -32~32, z -30~30 */
  W: 64, D: 60, SLIDE: 23, TURN: -.42,
  blocks: [
    (k) => {
      const { PAL } = Town, { W, D } = City;
      k.box(W, .3, D, 0, -.3, 0, PAL.stone, { r: 0, line: false });
      k.box(7, .06, D, -28, 0, 0, '#5d6b70', { r: 0, line: false }); [-31.5, -24.5].forEach((x) => k.path([[x, .06, -30], [x, .06, 30]]));
      [10, -10, -30].forEach((z) => { k.box(W, .07, 6.4, 0, 0, z + 6.2, '#5d6b70', { r: 0, line: false }); [3, 9.4].forEach((e) => k.path([[-24.5, .07, z + e], [31.5, .07, z + e]])); for (let x = -22; x < 32; x += 4.5) k.box(2.2, .03, .2, x, .07, z + 6.2, PAL.ivory, { r: 0 }); for (let i = 0; i < 6; i++) k.box(.55, .03, 2.6, -30.6 + i * 1.05, .08, z + 1.4, PAL.ivory, { r: 0 }); });
    },
    (k) => {
      const { PAL } = Town, tones = [PAL.sage, PAL.rose, PAL.cream, PAL.peach, PAL.sky, PAL.teal, PAL.mustard];
      const row = (z, list) => { let x = -23.6; list.forEach(([w, floors, roof, item], i) => { const color = tones[(i * 3 + Math.round(z) + 40) % 7]; k.at(x + w / 2, 0, z, 0, () => Town.building(k, { w: w - .35, d: 8, floors, roof, item, color, cols: Math.max(2, Math.round(w / 3)), shop: i % 2 ? PAL.teal : PAL.brick, awn: item ? [i % 2 ? PAL.mustard : PAL.red, PAL.ivory] : null })); x += w; }); };
      row(10, [[9.5, 3, 'tank', 'music'], [8.5, 2, 'mansard', 'pictures'], [10, 5, 'flat'], [8.5, 2, 'garden', 'web'], [9.5, 4, 'flat'], [9, 3, 'mansard', 'games']]);
      row(-10, [[9, 4, 'garden'], [10, 2, 'flat', 'sign'], [8.6, 5, 'tank']]);
      row(-30, [[8.6, 2, 'mansard', 'web'], [10, 4, 'flat'], [9, 3, 'garden', 'video'], [9.5, 5, 'mansard']]);
    },
    (k) => {
      const { PAL } = Town, leaf = [PAL.leaf3, PAL.leaf, PAL.leaf2];
      /* 공원과 분수 */
      k.box(25, .16, 11, 18.6, 0, -13.4, PAL.leaf2, { r: .06 }); k.cyl(4.3, 4.3, .1, 18.6, .14, -13.4, PAL.cream, { seg: 40 }); k.cyl(2.5, 2.5, .7, 18.6, .2, -13.4, PAL.ivory, { seg: 32 }); k.cyl(2.15, 2.15, .08, 18.6, .86, -13.4, PAL.sky, { seg: 32 }); k.cyl(.35, .25, 1.8, 18.6, .8, -13.4, PAL.ivory); k.cyl(.5, 1.1, .4, 18.6, 2.5, -13.4, PAL.ivory, { seg: 24 });
      [[8.5, -11], [9.5, -16.5], [13, -17.4], [24, -17], [28.6, -15.6], [28, -10.6], [12, -9.8]].forEach(([x, z], i) => Town.tree(k, x, z, 1 + (i % 3) * .14, leaf, 2));
      [[13.4, -13.4, Math.PI / 2], [23.8, -13.4, -Math.PI / 2], [18.6, -8.9, Math.PI]].forEach(([x, z, t]) => Town.bench(k, x, z, t));
      /* 가로수와 가로등 */
      [10, -10, -30].forEach((z, r) => { for (let i = 0; i < 5; i++) { const x = -19 + i * 11 + r * 1.7; Town.tree(k, x, z + 10.8, .82, i % 4 === 2 ? [PAL.mustard, PAL.terra, PAL.mustard] : leaf, 2); Town.lamp(k, x + 5.4, z + 2.4, .85); } });
      [[-20, 12, .4], [-3, 12.2, 2], [11, 12.4, -1], [16, -8, .5], [21, -9.4, 3], [-12, -8, 1], [-8, -28, .2], [6, -27.7, 2.6]].forEach(([x, z, t], i) => Town.person(k, x, z, t, { top: [PAL.red, PAL.teal, PAL.mustard, PAL.ivory][i % 4] }));
      /* 공사장 */
      k.at(22.5, 0, -30, 0, () => { Town.site(k); }, .92);
    },
  ],
  /* 스크롤하면 길을 따라 움직이는 차. 양쪽으로 하나씩 */
  east(k) { const { PAL } = Town; k.at(-14, .1, 14.6, 0, Town.tram, .82); k.at(12, .1, 14.6, 0, () => Town.car(k, PAL.teal, false), .85); k.at(-4, .1, -5.4, 0, () => Town.car(k), .85); k.at(20, .1, -25.4, 0, Town.truck, .85); },
  west(k) { const { PAL } = Town; k.at(4, .1, 17.6, Math.PI, () => Town.car(k), .85); k.at(-18, .1, -2.4, Math.PI, Town.truck, .85); k.at(16, .1, -2.4, Math.PI, () => Town.car(k, PAL.red, false), .85); k.at(-6, .1, -22.4, Math.PI, () => Town.car(k, PAL.ivory, false), .85); },
};

City.start = async () => {
  const root = document.documentElement, main = document.querySelector('main'), calm = matchMedia('(prefers-reduced-motion: reduce)');
  const rest = () => new Promise((ok) => setTimeout(ok, 0));
  const canvas = document.createElement('canvas'); canvas.className = 'city no-print'; canvas.setAttribute('aria-hidden', 'true');
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: true, stencil: false, powerPreference: 'high-performance' });
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap; renderer.shadowMap.autoUpdate = false; renderer.autoClear = false;
  const stage = Stage.create(renderer, { matte: true }), scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(32, 1, 12, 260);
  stage.light(scene); stage.lamps.forEach((l) => scene.remove(l)); scene.fog = null;
  Object.values(stage.mats).forEach((m) => { m.shadowSide = THREE.FrontSide; }); // 뒷면을 뺀 모형이라 앞면으로 그림자를 냄
  const { sun } = stage; sun.shadow.mapSize.set(2048, 2048); sun.shadow.radius = 3; sun.shadow.normalBias = .1; Object.assign(sun.shadow.camera, { left: -88, right: 88, top: 62, bottom: -62, near: 1, far: 240 }); sun.shadow.camera.updateProjectionMatrix();

  /* ── 구역 하나를 만들어 돌려씀 ── */
  Town.reseed(77);
  const block = new THREE.Group(); for (const draw of City.blocks) { block.add(stage.build(draw, { plain: true })); await rest(); }
  const east = stage.build(City.east, { shadow: false, plain: true }), west = stage.build(City.west, { shadow: false, plain: true }); east.name = 'east'; west.name = 'west'; block.add(east, west);
  const land = new THREE.Group(); land.rotation.y = City.TURN; scene.add(land); land.updateMatrixWorld();
  const tiles = [block], frustum = new THREE.Frustum(), box = new THREE.Box3(), turned = new THREE.Matrix4(), spot = new THREE.Vector3(); land.add(block);
  let laid = '';
  function lay() {
    camera.updateMatrixWorld(); frustum.setFromProjectionMatrix(turned.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
    const mid = land.worldToLocal(spot.set(camera.position.x, 0, camera.position.z - 48)), row = Math.round(mid.z / City.D), list = [];
    for (let j = row - 3; j <= row + 3; j++) { const col = Math.round((mid.x - j * City.SLIDE) / City.W); for (let i = col - 3; i <= col + 3; i++) { const x = i * City.W + j * City.SLIDE, z = j * City.D; box.min.set(x - 33, 0, z - 31); box.max.set(x + 33, 21, z + 31); if (frustum.intersectsBox(box.applyMatrix4(land.matrixWorld))) list.push([x, z]); } }
    const key = list.join(); if (key === laid) return; laid = key; shadows = true;
    while (tiles.length < list.length) { const t = block.clone(); tiles.push(t); land.add(t); }
    tiles.forEach((t, i) => { t.visible = i < list.length; if (t.visible) t.position.set(list[i][0], 0, list[i][1]); });
  }

  /* ── 벽 위에 얹는 명암과 도면 ── */
  /* 명암은 1.5배로 크게 그려 줄이고(다중 샘플링보다 훨씬 빠름), 도면은 커서 둘레만 그림 */
  const MOST = 28, FINE = 1.5, shot = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType }), plan = new THREE.WebGLRenderTarget(4, 4, { samples: 4 });
  const U = { a: { value: shot.texture }, b: { value: plan.texture }, texel: { value: new THREE.Vector2() }, lens: { value: new THREE.Vector4(0, 0, 1, 0) }, px: { value: 1 }, night: stage.time.night, texts: { value: Array.from({ length: MOST }, () => new THREE.Vector4()) }, count: { value: 0 } };
  const finish = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
    uniforms: U, depthTest: false, depthWrite: false, toneMapped: false, blending: THREE.NoBlending, vertexShader: 'varying vec2 v; void main(){ v = uv; gl_Position = vec4(position.xy, 0., 1.); }',
    fragmentShader: `varying vec2 v; uniform sampler2D a, b; uniform vec2 texel; uniform vec4 lens, texts[${MOST}]; uniform float px, night; uniform int count;
      float ign(vec2 p){ return fract(52.9829189 * fract(dot(p, vec2(.06711056, .00583715)))); }
      float tone(vec2 u){ vec3 c = clamp(texture2D(a, u).rgb, 0., 8.) * .82; c = clamp((c * (2.51 * c + .03)) / (c * (2.43 * c + .59) + .14), 0., 1.); return pow(dot(c, vec3(.3,.59,.11)), 1. / 2.2); }
      void main(){
        vec2 f = gl_FragCoord.xy / px; float quiet = 0., shut = 0.;
        for (int i = 0; i < ${MOST}; i++) { if (i >= count) break; vec4 t = texts[i]; float o = length(max(abs(f - t.xy) - t.zw, 0.)); quiet = max(quiet, 1. - smoothstep(0., 60., o)); shut = max(shut, 1. - smoothstep(2., 26., o)); }
        float y = (tone(v + texel * vec2(.25, .75)) + tone(v + texel * vec2(.75, -.25)) + tone(v + texel * vec2(-.25, -.75)) + tone(v + texel * vec2(-.75, .25))) * .25, d = y - mix(.7, .3, night), calm = 1. - .76 * quiet;
        float low = clamp(-d * mix(.62, .9, night), 0., .4) * calm, high = clamp(d * mix(.85, .45, night), 0., .28) * calm;
        vec4 o = vec4(vec3(.02,.17,.2) * low + mix(vec3(1.,.98,.92), vec3(1.,.84,.55), night) * high, low + high);
        o.rgb += (ign(gl_FragCoord.xy) - .5) / 255. * o.a;
        float k = (1. - smoothstep(.7, 1., distance(gl_FragCoord.xy, lens.xy) / lens.z)) * lens.w;
        if (k > .001) { vec2 g1 = abs(fract(f / 28.) - .5), g2 = abs(fract(f / 140.) - .5); float grid = step(.5 - .5 / 28., max(g1.x, g1.y)) * .1 + step(.5 - .5 / 140., max(g2.x, g2.y)) * .13; vec3 ground = pow(vec3(.0030, .0595, .0343), vec3(1. / 2.2)), line = pow(texture2D(b, (gl_FragCoord.xy - lens.xy) / lens.z * .5 + .5).rgb, vec3(1. / 2.2)) + grid; o = mix(o, vec4(mix(line, ground, shut * .72), 1.), k); }
        gl_FragColor = o; }`,
  })); finish.frustumCulled = false;
  const lastScene = new THREE.Scene(), lastCamera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); lastScene.add(finish);

  /* 글자 덩어리의 자리. 페이지 기준으로 재 두고 스크롤만큼만 옮김 */
  const TEXT = '#about p, main h2, .sign, .feature > span, .grid a > span, #cap, .more-link a, .links, .room .wrap > p, .career, #more, #resume .cols, #resume .gap, #resume .certs, #resume .title .actions, #contact .contact > div p, #contact form';
  let texts = [], words = [], measured = 0;
  function measure() {
    measured = performance.now();
    texts = [...main.querySelectorAll(TEXT)].map((e) => { const r = e.getBoundingClientRect(); return r.width && r.height ? { x: r.left + r.width / 2, y: r.top + scrollY + r.height / 2, w: r.width / 2, h: r.height / 2 } : null; }).filter(Boolean);
    /* 도면 안에서 밝게 뒤집을 어두운 글자. 바탕이 칠해진 버튼과 입력 칸, 길 그림 위 이름은 뺌 */
    words = [];
    main.querySelectorAll('p, h2, h3, a, button, summary, strong, small, span, li, dt, dd, div').forEach((e) => {
      const css = getComputedStyle(e), written = [...e.childNodes].some((n) => n.nodeType === 3 && n.data.trim()) || css.textDecorationLine !== 'none'; if (!written || e.closest('.fill, .line, .street, .flow-stage, .pick, .step, form')) return;
      const r = e.getBoundingClientRect(); if (!r.width || !r.height || !e.checkVisibility?.()) return;
      const [red, green, blue] = css.color.match(/[\d.]+/g).map(Number); if (red * .3 + green * .59 + blue * .11 < 140) words.push({ e, x: r.left, y: r.top + scrollY, w: r.width, h: r.height });
    });
  }
  /* 도면이 닿은 글자만 커서 자리에서 밝은색으로 칠함(style.css의 .lit) */
  const lit = main.getElementsByClassName('lit');
  function invert() {
    const r = lensSize() / 2 * .82, hit = new Set();
    if (lens > .01) words.forEach(({ e, x, y, w, h }) => {
      const left = x - mouse.lx, top = y - scrollY - mouse.ly; if (Math.hypot(Math.max(left, 0, -left - w), Math.max(top, 0, -top - h)) > r) return;
      hit.add(e); e.classList.add('lit'); e.style.setProperty('--at', `${mouse.lx.toFixed(1)}px ${mouse.ly.toFixed(1)}px`); e.style.setProperty('--r', `${r.toFixed(1)}px`); e.style.setProperty('--on-plan', `${(lens * 100).toFixed(0)}%`);
    });
    [...lit].forEach((e) => { if (!hit.has(e)) { e.classList.remove('lit'); ['--at', '--r', '--on-plan'].forEach((name) => e.style.removeProperty(name)); } });
  }

  /* ── 카메라와 그리기 ── */
  let width = 0, height = 0, ratio = Math.min(devicePixelRatio || 1, innerWidth < 700 ? 1.25 : 1.5), unit = .05, shadows = true, frame = 0, clock = 0, at = scrollY, lens = 0, over = false, night = 0, slow = 0, seen = 0;
  const mouse = { x: 0, y: 0, gx: 0, gy: 0, lx: 0, ly: 0, tx: 0, ty: 0 }, AWAY = 74, TILT = .84;
  const lensSize = () => Math.max(200, Math.min(400, width * .25));
  function resize(force) {
    const w = canvas.clientWidth, h = canvas.clientHeight; if (!w || !h || (!force && w === width && h === height)) return;
    width = w; height = h; renderer.setPixelRatio(ratio); renderer.setSize(w, h, false); const W = Math.round(w * ratio * FINE), H = Math.round(h * ratio * FINE), side = Math.round(lensSize() * ratio); shot.setSize(W, H); U.texel.value.set(1 / W, 1 / H); plan.setSize(side, side); U.px.value = ratio;
    unit = w < 700 ? .062 : .046 * Math.min(1, Math.sqrt(1700 / w)); camera.aspect = w / h; camera.fov = 2 * Math.atan(h * unit / 2 / AWAY) * 180 / Math.PI; camera.updateProjectionMatrix(); stage.glowMat.uniforms.uScale.value = H / (h * unit / AWAY); laid = ''; measure(); wake();
  }
  function draw() {
    /* 땅은 글보다 느리게, 지붕은 더 빠르게 지나감. 동작 줄이기에서는 글과 똑같이 움직임 */
    const z = at * unit * (calm.matches ? 1 / Math.sin(TILT) : .62), tilt = TILT + mouse.y * .07, x = mouse.x * 9;
    camera.position.set(x, Math.sin(tilt) * AWAY, z + Math.cos(tilt) * AWAY); camera.lookAt(x * .35, 0, z); lay();
    const move = calm.matches ? 0 : at * .012 % City.W; tiles.forEach((t) => { t.getObjectByName('east').position.x = move; t.getObjectByName('west').position.x = -move; });
    const sx = 0, sz = Math.round(z / 14) * 14; if (sun.target.position.z !== sz || shadows) { sun.target.position.set(sx, 0, sz); sun.position.set(sx - 66, 92, sz + 26); sun.target.updateMatrixWorld(); renderer.shadowMap.needsUpdate = true; shadows = false; }
    camera.layers.set(0); const seen = Math.max(0, Math.min(height, Math.ceil(height - main.getBoundingClientRect().top))); shot.scissorTest = true; shot.scissor.set(0, 0, shot.width, Math.ceil(seen * ratio * FINE)); // 첫 화면에 가려진 윗부분은 건너뜀
    renderer.setRenderTarget(shot); renderer.setClearColor('#8a8f86', 1); renderer.clear(); renderer.render(scene, camera);
    let n = 0; texts.forEach((t) => { const y = t.y - scrollY; if (n < MOST && y + t.h > -60 && y - t.h < height + 60) { U.texts.value[n++].set(t.x, height - y, t.w, t.h); } }); U.count.value = n;
    if (lens > .01) {
      const r = lensSize() / 2 * ratio, lx = mouse.lx * ratio, ly = (height - mouse.ly) * ratio; U.lens.value.set(lx, ly, r, lens);
      camera.setViewOffset(width * ratio, height * ratio, lx - r, height * ratio - ly - r, r * 2, r * 2); camera.layers.set(Stage.LAYER); renderer.setRenderTarget(plan); renderer.setClearColor('#0a4534', 1); renderer.clear(); renderer.render(scene, camera); camera.clearViewOffset();
    } else U.lens.value.w = 0;
    renderer.setRenderTarget(null); renderer.setClearColor(0, 0); renderer.render(lastScene, lastCamera);
  }
  function step(time) {
    frame = 0; const raw = clock ? time - clock : 0, pass = Math.min(.06, raw / 1000 || .016); clock = time;
    const near = (from, to, speed) => { const next = from + (to - from) * (1 - Math.exp(-pass * speed)); return Math.abs(next - to) < .002 ? to : next; };
    at = calm.matches ? scrollY : near(at, scrollY, 11); if (Math.abs(at - scrollY) < .3) at = scrollY;
    if (!calm.matches) { mouse.x = near(mouse.x, mouse.gx, 4.5); mouse.y = near(mouse.y, mouse.gy, 4.5); }
    mouse.lx = near(mouse.lx, mouse.tx, 16); mouse.ly = near(mouse.ly, mouse.ty, 16); lens = near(lens, over ? 1 : 0, 7);
    const goal = root.classList.contains('dark') ? 1 : 0, fade = parseFloat(getComputedStyle(root).getPropertyValue('--fade')) || 0;
    if (night !== goal) { night = fade ? Math.max(0, Math.min(1, night + Math.sign(goal - night) * pass / fade)) : goal; stage.setNight(night, scene); }
    if (performance.now() - measured > 700) measure();
    draw(); invert();
    if (raw && raw < 200 && ++seen > 8) { slow = slow * .93 + raw * .07; if (seen > 60 && slow > 26 && ratio > .8) { ratio = Math.max(.8, ratio * .85); seen = 0; slow = 0; resize(true); } }
    if (at !== scrollY || night !== goal || mouse.x !== mouse.gx || mouse.y !== mouse.gy || mouse.lx !== mouse.tx || mouse.ly !== mouse.ty || lens !== (over ? 1 : 0)) wake(); else clock = 0;
  }
  /* 첫 화면이 다 덮고 있으면 쉼 */
  function wake() { if (!frame && !document.hidden && main.getBoundingClientRect().top < innerHeight) frame = requestAnimationFrame(step); }

  resize(true); if (!width) { width = innerWidth; height = innerHeight; }
  main.append(canvas); resize(true); night = root.classList.contains('dark') ? 1 : 0; stage.setNight(night, scene); lay();
  camera.layers.enableAll(); renderer.setRenderTarget(shot); await renderer.compileAsync(scene, camera); renderer.setRenderTarget(null); await renderer.compileAsync(lastScene, lastCamera);
  addEventListener('scroll', wake, { passive: true });
  addEventListener('pointermove', (event) => {
    if (event.pointerType === 'touch') return;
    mouse.tx = event.clientX; mouse.ty = event.clientY; mouse.gx = event.clientX / width * 2 - 1; mouse.gy = event.clientY / height * 2 - 1;
    const inside = main.contains(event.target); if (inside && !over && lens < .05) { mouse.lx = mouse.tx; mouse.ly = mouse.ty; } over = inside; wake();
  }, { passive: true });
  main.addEventListener('click', () => { measured = 0; wake(); });
  root.addEventListener('pointerleave', () => { over = false; wake(); });
  new ResizeObserver(() => resize()).observe(canvas); new ResizeObserver(() => { measured = 0; wake(); }).observe(main);
  new MutationObserver(() => { measured = 0; wake(); }).observe(root, { attributes: true, attributeFilter: ['class', 'lang'] });
  document.addEventListener('visibilitychange', () => { clock = 0; wake(); }); calm.addEventListener('change', wake);
  canvas.addEventListener('webglcontextlost', (event) => { event.preventDefault(); canvas.style.display = 'none'; }); canvas.addEventListener('webglcontextrestored', () => { canvas.style.display = ''; shadows = true; wake(); });
  draw(); canvas.classList.add('on'); wake();
  City.live = { draw, renderer, scene, camera, mouse, tiles, get ratio() { return ratio; }, get texts() { return texts; } };
};
