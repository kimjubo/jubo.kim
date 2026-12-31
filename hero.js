'use strict';

/* 첫 화면: 3D 미니어처 거리(town.js 모형, stage.js 빛과 재질).
   커서를 따라 카메라가 움직이고, 커서 그늘 안에는 같은 모형의 도면이 보임 */
{
  const hero = document.getElementById('hero');
  const root = document.documentElement;
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const VERSION = document.currentScript.src.split('?')[1] || '';
  const need = (src) => new Promise((ok, fail) => { const s = document.createElement('script'); s.src = `${src}?${VERSION}`; s.async = false; s.onload = ok; s.onerror = fail; document.head.append(s); });

  /* 모형을 쌓는 사이사이 화면을 놓아줌 */
  const rest = () => new Promise((ok) => setTimeout(ok, 0));

  async function start() {
    const { Kit, PAL } = Town;
    const canvas = document.createElement('canvas');
    canvas.setAttribute('aria-hidden', 'true');
    const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance', alpha: false, stencil: false });
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.shadowMap.autoUpdate = false;
    renderer.autoClear = false;
    const stage = Stage.create(renderer), scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(32, 2, 4, 900);
    stage.light(scene);
    scene.add(stage.sky);

    /* ── 땅과 거리 ── */
    scene.add(stage.build((k) => { k.box(300, .1, 14, 0, -.4, 13, '#667377', { r: 0, line: false }); k.box(460, .1, 90, 0, -.22, -48, '#b9c598', { r: 0, line: false }); }, { shadow: false }));
    for (const [draw, options] of [[(k) => { Town.groundwork(k); k.at(0, 0, -11, 0, Town.workshop); }], [Town.front], [(k) => { Town.greens(k); Town.folks(k); }], [Town.back], [Town.hills, { shadow: false, receive: false }], [Town.near]]) { scene.add(stage.build(draw, options)); await rest(); }

    /* ── 옥상 간판 ── */
    const sign = new THREE.Group(); sign.position.set(0, 8.75, -11); scene.add(sign);
    const faces = {};
    function board(width, high, english) {
      const text = [...hero.querySelector('.who').children].find((s) => s.lang === (english ? 'en' : 'ko')).textContent;
      const c = document.createElement('canvas'), g = c.getContext('2d'); c.width = 2048; c.height = Math.round(2048 * high / width);
      g.fillStyle = '#0c4a3a'; g.fillRect(0, 0, c.width, c.height);
      let size = c.height * .62; g.font = `700 ${size}px "Gothic A1", "Malgun Gothic", sans-serif`; const wide = g.measureText(text).width; if (wide > 1880) { size *= 1880 / wide; g.font = `700 ${size}px "Gothic A1", "Malgun Gothic", sans-serif`; }
      g.fillStyle = '#fff3d8'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, 1024, c.height * .53);
      const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8;
      const m = new THREE.Mesh(new THREE.PlaneGeometry(width, high), new THREE.MeshBasicMaterial({ map, fog: false })); m.userData.board = true; return m;
    }
    function putSign() {
      const english = root.lang === 'en', tall = camera.aspect < 1.35, key = `${english}${tall}`;
      sign.children.forEach((c) => { c.visible = false; });
      if (!faces[key]) {
        const g = new THREE.Group(), lines = english ? [['en', tall ? 9 : 10]] : tall ? [['ko1', 7.6], ['ko2', 7.6]] : [['ko', 8.6]];
        const w = Math.max(...lines.map(([n, s]) => Town.span(n, s))), bw = tall ? Math.max(w, 21.5) : Math.max(w * .8, 27), bh = tall ? 2.3 : 2.5, rise = lines.length * 7.4 + 3.4;
        g.add(stage.build((k) => {
          Town.signFrame(k, Math.max(w, bw), rise);
          k.box(bw + .5, bh + .4, .4, 0, .5, .25, PAL.ivory, { r: .1 });
          const n = Math.round(bw / .95); for (let i = 0; i <= n; i++) [.62, bh + .78].forEach((y) => k.ball(.09, -bw / 2 + i * bw / n, y - .02, .5, '#ffe6a8', { b: 'bulb', detail: 1 }));
          lines.forEach(([name, size], i) => Town.word(k, name, size, 1.5, 0, bh + 1.55 + (lines.length - 1 - i) * size * .97, 0, '#0b6146', { side: '#e0623f', bevel: .1, b: 'letter' }));
        }));
        const face = board(bw, bh - .24, english); face.position.set(0, .7 + bh / 2, .48); g.add(face); faces[key] = g; sign.add(g); shadows = true;
      }
      faces[key].visible = true; shadows = true;
    }

    /* ── 움직이는 것들 ── */
    const moving = [];
    const add = (draw, tick, options) => { const g = stage.build(draw, options); scene.add(g); moving.push((t) => tick(g, t)); return g; };
    const blot = (() => { const c = document.createElement('canvas'), g = c.getContext('2d'); c.width = c.height = 64; g.filter = 'blur(7px)'; g.fillStyle = '#10232b'; g.fillRect(12, 14, 40, 36); return new THREE.CanvasTexture(c); })();
    const drive = (draw, { z, from, to, every, take, delay = 0, len, wide = 2.6 }) => { const g = add(draw, (o, t) => { const p = ((t + delay) % every) / take; o.visible = p < 1; o.position.x = from + (to - from) * p; o.position.y = -.3 + Math.abs(Math.sin(t * 7 + z)) * .025; }, { shadow: false }); g.position.z = z; if (to < from) g.rotation.y = Math.PI; const s = new THREE.Mesh(new THREE.PlaneGeometry(len * 1.5, wide * 1.9).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: blot, transparent: true, opacity: .6, depthWrite: false })); s.position.y = .03; g.add(s); return g; };
    drive(Town.tram, { z: 10.8, from: -74, to: 74, every: 34, take: 21, delay: 7, len: 12 });
    drive((k) => Town.car(k), { z: 14.6, from: 70, to: -70, every: 26, take: 13, delay: 6, len: 5 });
    drive((k) => Town.car(k, PAL.teal, false), { z: 8, from: -70, to: 70, every: 31, take: 15, delay: 21, len: 5 });
    drive(Town.truck, { z: 14.8, from: 72, to: -72, every: 37, take: 17, delay: 22, len: 7 });
    const bike = drive(Town.bikeFrame, { z: 17.2, from: -44, to: 44, every: 30, take: 25, delay: 12, len: 1.6, wide: .9 }); bike.scale.setScalar(1.12);
    [-.62, .62].forEach((x) => { const w = stage.build(Town.bikeWheel, { shadow: false }); w.position.set(x, .42, 0); bike.add(w); moving.push((t) => { w.rotation.z = -t * 5; }); });

    [[[PAL.terra, PAL.ivory, PAL.teal], -21.5, 16.5, 3.5, .98, 0], [[PAL.mustard, PAL.ivory, PAL.deep], 26, 26, -38, 1.15, 2], [[PAL.teal, PAL.mustard, PAL.terra], -46, 27, -52, 1.2, 4], [[PAL.sky, PAL.ivory, PAL.red], 45, 20, -2, .72, 1], [[PAL.rose, PAL.ivory, PAL.ink], 8, 31, -95, 1.3, 3]].forEach(([colors, x, y, z, s, ph]) => {
      const g = add((k) => Town.balloon(k, colors), (o, t) => { o.position.set(x + Math.sin(t * .13 + ph) * 1.7, y + Math.sin(t * .31 + ph) * .85, z); o.rotation.set(Math.sin(t * .4 + ph) * .02, t * .06 + ph, Math.sin(t * .33 + ph) * .035); }, { shadow: false }); g.scale.setScalar(s);
    });
    [[-34, 23, -34, 1], [-12, 27, -70, 1.5], [17, 23.5, -30, .85], [44, 28, -62, 1.5], [-62, 30, -80, 1.9], [72, 33, -95, 2.1], [4, 38, -110, 2], [-30, 42, -130, 2.3], [38, 19.5, -14, .55]].forEach(([x, y, z, s], i) => {
      const reach = 60 + -z * .9; add((k) => Town.cloud(k, s, i), (o, t) => { const far = x + t * (.28 + s * .16); o.position.set(((far + reach) % (reach * 2) + reach * 2) % (reach * 2) - reach, y + Math.sin(t * .2 + i) * .3, z); }, { shadow: false, receive: false });
    });
    add(Town.plane, (o, t) => { const p = (t * .055 + .28) % 1, a = p * Math.PI * 2; o.position.set(Math.cos(a) * 34, 22 + Math.sin(a * 2) * 3, -20 + Math.sin(a) * 18); o.rotation.set(-.35, -a - Math.PI / 2, Math.cos(a * 2) * .12, 'YXZ'); }, { shadow: false }).scale.setScalar(.72);
    for (let i = 0; i < 7; i++) {
      const bird = add((k) => { k.ball(.16, 0, 0, 0, '#f4f6f2', { s: [2.3, .8, .8], detail: 1 }); k.ball(.1, .38, .05, 0, '#f4f6f2', { detail: 1 }); k.path([[-.4, 0, 0], [.48, .05, 0]]); }, (o, t) => { const p = (t * .021 + .4) % 1; o.position.set(-60 + p * 125 - Math.abs(i - 3) * 1.7, 20.5 + (i - 3) * .55 + Math.sin(t * .7 + i) * .5, -9 - (i - 3) * 1.6); }, { shadow: false });
      bird.scale.setScalar(1.15);
      [1, -1].forEach((s) => { const w = stage.build((k) => Town.wing(k, s), { shadow: false }); bird.add(w); moving.push((t) => { w.rotation.x = s * -(Math.sin(t * 8.5 + i * 1.3) * .62 - .12); }); });
    }
    await rest();
    const crane = new THREE.Group(); crane.position.set(38.4, 25, -27); scene.add(crane);
    crane.add(stage.build((k) => Town.jib(k, 27), { shadow: false }));
    const hook = stage.build((k) => Town.hook(k, 7.5), { shadow: false }); crane.add(hook);
    moving.push((t) => { crane.rotation.y = -.2 + Math.sin(t * .09) * .34; hook.position.x = -15 + Math.sin(t * .14) * 5; hook.rotation.z = Math.sin(t * .9) * .025; });

    /* 다른 나라 인사: 양옆 지붕 뒤에서 하나씩 떠오름 */
    const WORDS = ['ja', 'es', 'zh-Hans', 'fr', 'ar', 'hi', 'de', 'ru', 'vi'], LANES = [-35, 30, -47, 47], EVERY = 4.2;
    WORDS.forEach((name, i) => {
      const color = [PAL.terra, PAL.mustard, PAL.teal, PAL.ivory][i % 4], size = Math.min(3.1, 14 / (Town.span(name, 1) || 1));
      const g = add((k) => Town.word(k, name, size, .7, 0, 0, 0, color, { side: Town.shade(color, -.25), bevel: .05 }), (o, t) => { const span = WORDS.length * EVERY, at = ((t - i * EVERY) % span + span) % span, p = at / 13, turn = Math.floor((t - i * EVERY) / span) + i; o.visible = p < 1 && !calm.matches; if (!o.visible) return; const pop = Math.min(1, p * 7, (1 - p) * 7); o.scale.setScalar(Math.max(.001, pop * pop * (3 - 2 * pop))); o.position.set(LANES[((turn % LANES.length) + LANES.length) % LANES.length] + Math.sin(t * .5 + i) * .8, 13 + p * 17, -13 - (i % 3) * 5); o.rotation.set(0, Math.sin(t * .4 + i) * .3, Math.sin(t * .6 + i) * .05); }, { shadow: false });
      g.visible = false;
    });

    await rest();
    /* 해와 달 */
    const disc = new THREE.Mesh(new THREE.SphereGeometry(13, 40, 28), new THREE.ShaderMaterial({ uniforms: { uNight: stage.time.night }, vertexShader: 'varying vec3 p, n; void main(){ p = position; n = normalize(normalMatrix * normal); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: 'varying vec3 p, n; uniform float uNight; float c(vec2 o, float r){ return smoothstep(r, r * .8, length(p.xy - o)); } void main(){ float e = .82 + .18 * n.z; vec3 moon = vec3(1.15,1.06,.84) * e * (1. - .13 * (c(vec2(-4.,3.), 3.) + c(vec2(3.5,-2.), 2.2) + c(vec2(1.5,6.), 1.6) + c(vec2(-3.,-6.), 2.))); gl_FragColor = vec4(mix(vec3(2.1,1.42,.72) * e, moon, uNight), 1.); }' }));
    disc.position.set(112, 74, -285); scene.add(disc);

    /* ── 마지막 손질: 구석 그늘, 앞뒤 흐림, 필름 색, 도면 창 ── */
    const depth = new THREE.DepthTexture(4, 4, THREE.UnsignedIntType);
    const shot = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 4, depthTexture: depth }), plan = new THREE.WebGLRenderTarget(4, 4, { samples: 4 });
    const dark = new THREE.WebGLRenderTarget(4, 4, { depthBuffer: false, type: THREE.HalfFloatType, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter });
    const U = { o: { value: dark.texture }, a: { value: shot.texture }, d: { value: depth }, b: { value: plan.texture }, size: { value: new THREE.Vector2() }, proj: { value: new THREE.Vector4() }, lens: { value: new THREE.Vector4(0, 0, 1, 0) }, px: { value: 1 }, night: stage.time.night };
    const finish = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
      uniforms: U, depthTest: false, depthWrite: false, toneMapped: false, vertexShader: 'varying vec2 v; void main(){ v = uv; gl_Position = vec4(position.xy, 0., 1.); }',
      fragmentShader: `varying vec2 v; uniform sampler2D a, d, b, o; uniform vec2 size; uniform vec4 proj, lens; uniform float px, night;
        float far(vec2 u){ float z = texture2D(d, u).r * 2. - 1.; return 2. * proj.z * proj.w / (proj.w + proj.z - z * (proj.w - proj.z)); }
        vec3 at(vec2 u){ float z = far(u); return vec3((u * 2. - 1.) * proj.xy * z, -z); }
        float ign(vec2 p){ return fract(52.9829189 * fract(dot(p, vec2(.06711056, .00583715)))); }
        vec3 film(vec3 x){ x *= .82; return clamp((x * (2.51 * x + .03)) / (x * (2.43 * x + .59) + .14), 0., 1.); }
        void main(){
          vec2 e = 1. / size; float z = far(v), turn = ign(gl_FragCoord.xy) * 6.283, ao = 0., sum = 0.;
          for (int i = 0; i < 16; i++) { vec2 u = v + (vec2(float(i % 4), float(i / 4)) - 1.5) * 2. * e; vec2 s = texture2D(o, u).rg; float w = max(.001, 1. - abs(s.g * 200. - z) * .9 / (1. + z * .02)); ao += s.r * w; sum += w; }
          ao /= sum;
          float blur = clamp((27. - z) / 11., 0., 1.) * 3.6 + clamp((z - 120.) / 160., 0., 1.) * 1.1; blur *= px;
          vec3 c = texture2D(a, v).rgb;
          if (blur > .35) { vec3 s = c; float g = 1.; for (int i = 0; i < 14; i++) { float t = turn + float(i) * 2.4, k = sqrt((float(i) + .5) / 14.) * blur; vec2 o = v + vec2(cos(t), sin(t)) * k * e; s += texture2D(a, o).rgb; g += 1.; } c = s / g; }
          c *= mix(mix(vec3(.3,.2,.24), vec3(.08,.12,.22), night), vec3(1.), ao);
          c = film(c); float y = dot(c, vec3(.3,.59,.11)); c = mix(vec3(y), c, 1.12);
          vec2 q = v - .5; c *= 1. - dot(q, q) * .22;
          c = mix(c * 12.92, 1.055 * pow(max(c, 1e-4), vec3(1. / 2.4)) - .055, step(.0031308, c));
          float m = distance(gl_FragCoord.xy, lens.xy) / lens.z, k = (1. - smoothstep(.7, 1., m)) * lens.w;
          if (k > .001) { vec2 f = gl_FragCoord.xy / px; vec2 g1 = abs(fract(f / 28.) - .5), g2 = abs(fract(f / 140.) - .5); float grid = step(.5 - .5 / 28., max(g1.x, g1.y)) * .1 + step(.5 - .5 / 140., max(g2.x, g2.y)) * .13; vec3 t = pow(texture2D(b, v).rgb, vec3(1. / 2.2)) + grid; c = mix(c, t, k); }
          gl_FragColor = vec4(c + (ign(gl_FragCoord.xy + 7.) - .5) / 255., 1.); }`,
    }));
    /* 구석 그늘: 절반 크기로 구해 두고 위에서 4x4로 고름 */
    const corners = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
      uniforms: U, depthTest: false, depthWrite: false, toneMapped: false, vertexShader: finish.material.vertexShader,
      fragmentShader: `varying vec2 v; uniform sampler2D d; uniform vec2 size; uniform vec4 proj;
        float far(vec2 u){ float z = texture2D(d, u).r * 2. - 1.; return 2. * proj.z * proj.w / (proj.w + proj.z - z * (proj.w - proj.z)); }
        vec3 at(vec2 u){ float z = far(u); return vec3((u * 2. - 1.) * proj.xy * z, -z); }
        void main(){
          vec3 p = at(v); vec2 e = 1. / size;
          vec3 l = p - at(v - vec2(e.x, 0.)), r = at(v + vec2(e.x, 0.)) - p, u = at(v + vec2(0., e.y)) - p, w = p - at(v - vec2(0., e.y));
          vec3 n = normalize(cross(abs(l.z) < abs(r.z) ? l : r, abs(w.z) < abs(u.z) ? w : u));
          ivec2 c = ivec2(gl_FragCoord.xy) % 4; float turn = float((c.x * 4 + c.y * 7 + c.x * c.y * 5) % 16) / 16. * 6.283, shade = 0.;
          if (-p.z < 170.) for (int i = 0; i < 12; i++) { float k = (float(i) + .5) / 12., t = turn + float(i) * 2.4; vec2 o = vec2(cos(t), sin(t)) * sqrt(k) * 1.7 / (-p.z) / proj.xy * .5; vec3 q = at(v + o) - p; float m = length(q); shade += max(0., dot(n, q / (m + 1e-4)) - .1) * smoothstep(3.2, .3, m); }
          gl_FragColor = vec4(1. - min(.78, shade / 12. * 2.4) * smoothstep(170., 95., -p.z), min(1., -p.z / 200.), 0., 1.); }`,
    })); corners.frustumCulled = false; const cornerScene = new THREE.Scene(); cornerScene.add(corners);
    const lastScene = new THREE.Scene(), lastCamera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); finish.frustumCulled = false; lastScene.add(finish);

    /* ── 카메라 ── */
    let width = 0, height = 0, ratio = Math.min(devicePixelRatio || 1, 1.5), shadows = true, visible = false, frame = 0, clock = 0, now = 24, touched = false, lens = 0;
    const mouse = { x: 0, y: 0, gx: 0, gy: 0, lx: 0, ly: 0, tx: 0, ty: 0 };
    function resize() {
      width = hero.clientWidth; height = hero.clientHeight; if (!width || !height) return;
      renderer.setPixelRatio(ratio); renderer.setSize(width, height, false);
      const w = Math.round(width * ratio), h = Math.round(height * ratio); shot.setSize(w, h); plan.setSize(w, h); dark.setSize(Math.ceil(w / 2), Math.ceil(h / 2)); U.size.value.set(w, h); U.px.value = ratio;
      camera.aspect = width / height; const tall = camera.aspect < 1.35;
      const half = Math.max((tall ? 18 : 17.2) / 51, (tall ? 14.4 : 25) / 51 / camera.aspect);
      camera.fov = 2 * Math.atan(half) * 180 / Math.PI; camera.updateProjectionMatrix();
      U.proj.value.set(half * camera.aspect, half, camera.near, camera.far); stage.glowMat.uniforms.uScale.value = h / (2 * half);
      putSign(); wake();
    }
    let night = hero.classList.contains('night') ? 1 : 0, nightFrom = night, nightTo = night, nightAt = 0, nightLong = 0;
    stage.setNight(night, scene);
    function setNight() {
      const goal = hero.classList.contains('night') ? 1 : 0; if (goal === nightTo) return;
      nightFrom = night; nightTo = goal; nightAt = performance.now(); nightLong = (parseFloat(getComputedStyle(root).getPropertyValue('--fade')) || 0) * 1000; wake();
    }
    function draw() {
      const idle = calm.matches ? 0 : 1, scroll = calm.matches ? 0 : Math.min(1.2, Math.max(0, scrollY / Math.max(1, height)));
      const swayX = idle * Math.sin(now * .11) * (touched ? .5 : 2.6), swayY = idle * Math.sin(now * .17) * .35;
      const reach = camera.aspect < 1.35 ? 6 : 10.5;
      camera.position.set(mouse.x * reach + swayX, 9 - mouse.y * 4.6 + swayY + scroll * 11, 40 - Math.abs(mouse.x) * 1.6);
      if (camera.position.y < 2.4) camera.position.y = 2.4;
      camera.lookAt(mouse.x * 1.4, (camera.aspect < 1.35 ? 9.6 : 8.6) + scroll * 1.5 - mouse.y * .5, -11);
      camera.layers.set(0);
      stage.sky.position.copy(camera.position);
      if (shadows) { renderer.shadowMap.needsUpdate = true; shadows = false; }
      renderer.setRenderTarget(shot); renderer.clear(); renderer.render(scene, camera);
      if (lens > .01) {
        const r = lensSize() / 2 * ratio, x = mouse.lx * ratio, y = (height - mouse.ly) * ratio;
        U.lens.value.set(x, y, r, lens);
        const keep = stage.fog.color.clone(), dense = stage.fog.density; stage.fog.color.set('#0a4534'); stage.fog.density = .009;
        plan.scissorTest = true; plan.scissor.set(Math.max(0, Math.floor(x - r)), Math.max(0, Math.floor(y - r)), Math.ceil(r * 2), Math.ceil(r * 2));
        camera.layers.set(Stage.LAYER); renderer.setRenderTarget(plan); renderer.setClearColor('#0a4534', 1); renderer.clear(); renderer.render(scene, camera);
        stage.fog.color.copy(keep); stage.fog.density = dense;
      } else U.lens.value.w = 0;
      renderer.setRenderTarget(dark); renderer.render(cornerScene, lastCamera);
      renderer.setRenderTarget(null); renderer.render(lastScene, lastCamera);
    }
    const lensSize = () => Math.max(200, Math.min(400, width * .25));
    let slow = 0, seen = 0;
    function step(time) {
      frame = 0;
      const pass = Math.min(.06, clock ? (time - clock) / 1000 : .016), raw = clock ? time - clock : 0; clock = time;
      if (!calm.matches) now += pass;
      const ease = 1 - Math.exp(-pass * 5.5), quick = 1 - Math.exp(-pass * 16);
      if (!calm.matches) { mouse.x += (mouse.gx - mouse.x) * ease; mouse.y += (mouse.gy - mouse.y) * ease; }
      mouse.lx += (mouse.tx - mouse.lx) * quick; mouse.ly += (mouse.ty - mouse.ly) * quick;
      lens += ((touched && over ? 1 : 0) - lens) * (1 - Math.exp(-pass * 7));
      if (night !== nightTo) { const p = nightLong ? Math.min(1, (performance.now() - nightAt) / nightLong) : 1; night = nightFrom + (nightTo - nightFrom) * p * p * (3 - 2 * p); if (p === 1) night = nightTo; stage.setNight(night, scene); }
      sign.traverse((o) => { if (o.userData.board) o.material.color.setScalar(1.15 - night * .15); });
      moving.forEach((move) => move(now));
      draw();
      /* 느린 기기에서는 해상도를 낮춰 부드러움을 지킴 */
      if (raw && raw < 200 && ++seen > 20) { slow = slow * .95 + raw * .05; if (seen > 80 && slow > 24 && ratio > .7) { ratio = Math.max(.7, ratio * .8); seen = 0; slow = 0; resize(); } }
      const settled = calm.matches && night === nightTo && Math.abs(mouse.tx - mouse.lx) + Math.abs(mouse.ty - mouse.ly) < .4 && Math.abs((touched && over ? 1 : 0) - lens) < .01;
      if (!settled) wake(); else clock = 0;
    }
    function wake() { if (!frame && visible && !document.hidden) frame = requestAnimationFrame(step); }
    let over = false;
    function follow(event) {
      const box = hero.getBoundingClientRect();
      mouse.tx = event.clientX - box.left; mouse.ty = event.clientY - box.top; mouse.gx = mouse.tx / width * 2 - 1; mouse.gy = mouse.ty / height * 2 - 1;
      if (!over && lens < .05) { mouse.lx = mouse.tx; mouse.ly = mouse.ty; }
      touched = over = true; wake();
    }
    hero.addEventListener('pointermove', follow); hero.addEventListener('pointerdown', follow);
    hero.addEventListener('pointerleave', (event) => { over = false; if (event.pointerType === 'mouse') { mouse.gx *= .4; mouse.gy *= .4; } wake(); });
    new MutationObserver(setNight).observe(hero, { attributes: true, attributeFilter: ['class'] });
    new MutationObserver(() => { putSign(); wake(); }).observe(root, { attributes: true, attributeFilter: ['lang'] });
    new ResizeObserver(resize).observe(hero);
    const watch = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; clock = 0; wake(); });
    document.addEventListener('visibilitychange', () => { clock = 0; wake(); });
    calm.addEventListener('change', wake);
    canvas.addEventListener('webglcontextlost', (event) => { event.preventDefault(); hero.classList.remove('live'); });
    canvas.addEventListener('webglcontextrestored', () => { shadows = true; hero.classList.add('live'); wake(); });

    resize(); moving.forEach((move) => move(now));
    /* 셰이더는 뒤에서 미리 준비. 그동안은 구워 둔 그림이 보임 */
    camera.layers.enableAll(); renderer.setRenderTarget(shot); await renderer.compileAsync(scene, camera);
    renderer.setRenderTarget(dark); await renderer.compileAsync(cornerScene, lastCamera); renderer.setRenderTarget(null); await renderer.compileAsync(lastScene, lastCamera);
    draw(); await rest();
    hero.querySelector('.world').append(canvas); hero.classList.add('live'); watch.observe(hero);
    hero.town = { draw, renderer, scene, camera, stage, mouse, get now() { return now; }, set now(v) { now = v; }, get ratio() { return ratio; } };
    /* 첫 화면이 뜬 다음, 아래에 깔리는 도시를 준비 */
    setTimeout(() => need('city.js').then(() => City.start()).catch((error) => console.warn('배경 도시 없이 보여줌:', error)), 300);
  }

  /* 글과 그림이 먼저 뜬 다음에 3D를 불러옴 */
  const load = () => Promise.all([need('three.min.js'), need('letters.js'), need('town.js'), need('stage.js'), document.fonts.load('700 40px "Gothic A1"', hero.querySelector('.who').textContent).catch(() => {})]).then(start).catch((error) => { hero.classList.add('flat'); console.warn('3D 없이 보여줌:', error); });
  if (document.readyState === 'complete') load(); else addEventListener('load', load);
}
