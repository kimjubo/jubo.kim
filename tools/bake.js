/* 포트폴리오 집, 길, 차양, 맨 아래 밤거리 그림을 3D 모형에서 다시 굽는 도구.
   첫 화면이 뜬 페이지의 개발자 콘솔에서 실행하면 { 파일이름: dataURL }을 돌려줌 */
globalThis.bake = async () => {
  const out = {}, { PAL } = Town;
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1; renderer.setClearColor(0, 0);
  const stage = Stage.create(renderer);
  const shoot = async (name, scene, camera, w, h, night = 0, over = 3, quality = .9) => {
    stage.setNight(night, scene); renderer.setPixelRatio(1); renderer.setSize(w * over, h * over, false); if (camera.isPerspectiveCamera) stage.glowMat.uniforms.uScale.value = h * over / (2 * Math.tan(camera.fov * Math.PI / 360));
    renderer.shadowMap.needsUpdate = true; renderer.render(scene, camera);
    let c = renderer.domElement; const small = document.createElement('canvas'); small.width = w; small.height = h; const g = small.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(c, 0, 0, w, h); out[name] = small.toDataURL('image/webp', quality);
  };
  const fresh = () => { const s = new THREE.Scene(); stage.light(s); s.fog = null; stage.lamps.forEach((l) => s.remove(l)); return s; };
  const caster = (scene, geo, x, y, z, o = .3) => { const m = new THREE.Mesh(geo, new THREE.ShadowMaterial({ opacity: o, color: '#0b2430' })); m.position.set(x, y, z); m.receiveShadow = true; scene.add(m); };

  /* 집: 가운데에서 바라본 것처럼 자리마다 보는 각도가 다름 */
  const names = ['apps', 'games', 'web', 'pictures', 'video'];
  for (let i = 0; i < 5; i++) {
    const s = fresh(), name = names[i]; Town.reseed(31 + i * 7); s.add(stage.build((k) => Town.stall(k, name)));
    caster(s, new THREE.PlaneGeometry(60, 40).rotateX(-Math.PI / 2), 0, 0, 0, .26);
    const lamp = new THREE.PointLight('#ffb765', 0, 24, 1.7); lamp.position.set(0, 3.2, 4.5); s.add(lamp);
    const cam = new THREE.PerspectiveCamera(10.9, 760 / 580, 1, 200); cam.position.set((2 - i) * 8, 8.4, 56); cam.lookAt(0, 4.65, -1);
    /* 낮에도 진열창 안은 환하게 */
    const shine = new THREE.PointLight('#fff1da', 12, 7, 1.4); shine.position.set(-1, 2.6, 2.2); s.add(shine);
    await shoot(`house-${name}`, s, cam, 760, 580); s.remove(shine); lamp.intensity = 60; await shoot(`house-${name}-night`, s, cam, 760, 580, 1);
  }
  /* 길: 울타리와 판석, 차도 */
  {
    const s = fresh(); Town.reseed(5);
    s.add(stage.build((k) => { for (let x = -60; x < 60; x += 2) for (let z = -3; z < 5; z += 2) k.box(1.95, .3, 1.95, x + (((z + 3) / 2) % 2), -.3, z + 1, Town.shade(PAL.stone, (Math.sin(x * 9.1 + z * 5.3) * .5) * .3), { r: .04 }); k.box(140, .36, .5, 0, -.3, 6.1, '#efe4cf', { r: .08 }); k.box(140, .1, 8, 0, -.4, 10, '#566265', { r: 0 }); for (let x = -60; x < 60; x += 5) k.box(2.6, .03, .22, x, -.3, 8.6, PAL.ivory, { r: 0 }); Town.hedge(k, -60, 60, -3.4, 1.5); Town.fence(k, -60, 60, -2.4); }));
    const w = 2400, h = 240, cam = new THREE.OrthographicCamera(-36, 36, 3.6, -3.6, 1, 300); cam.position.set(0, 60, 88); cam.lookAt(0, 0, 1.55); cam.position.y += 0;
    await shoot('path', s, cam, w, h, 0, 2, .86); await shoot('path-night', s, cam, w, h, 1, 2, .86);
  }
  /* 맨 아래: 밤거리 */
  {
    const s = fresh(); Town.reseed(12); stage.lamps.forEach((l) => s.add(l));
    s.add(stage.build((k) => { Town.groundwork(k); Town.front(k); k.at(0, 0, -6, 0, () => Town.workshop(k)); Town.greens(k); Town.folks(k); [-1, 1].forEach((s) => k.box(60, .32, 12.2, s * 92, -.33, 0, PAL.stone, { r: 0 }));
      [[64.4, 3, PAL.cream, 'music'], [74.6, 4, PAL.sage, 'pictures'], [84.8, 2, PAL.rose, 'web'], [95, 3, PAL.sky, 'games']].forEach(([x, floors, color, item], i) => [-1, 1].forEach((s) => { k.at(s * x, 0, -1, 0, () => Town.building(k, { w: 9.6, floors: s > 0 ? floors : 5 - floors, color, item, shop: i % 2 ? PAL.brick : PAL.teal, awn: [i % 2 ? PAL.mustard : PAL.red, PAL.ivory], cols: 3, roof: ['flat', 'tank', 'mansard', 'flat'][i] })); k.at(s * (x + 14), 0, -20, 0, () => Town.building(k, { w: 11, floors: 5 + i % 3, color: [PAL.sage, PAL.peach, PAL.teal, PAL.cream][i], cols: 4 })); Town.tree(k, s * (x - 5), 4, 1.1); Town.lamp(k, s * x, 5.7); }));
    }), stage.build(Town.back));
    const road = new THREE.Mesh(new THREE.PlaneGeometry(400, 30).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#566265', roughness: .95 })); road.position.set(0, -.3, 21); road.receiveShadow = true; s.add(road);
    [[Town.tram, -13, 10.8, 0], [(k) => Town.car(k), 21, 14.4, Math.PI], [Town.truck, -34, 14.6, Math.PI]].forEach(([draw, x, z, turn]) => { const g = stage.build(draw); g.position.set(x, -.3, z); g.rotation.y = turn; s.add(g); });
    const w = 2600, h = 540, cam = new THREE.PerspectiveCamera(16.4, w / h, 10, 500); cam.position.set(0, 17, 122); cam.lookAt(0, 13.9, 0);
    await shoot('strip', s, cam, w, h, 1, 2, .86);
  }
  /* 차양과 처마: 옆으로 끝없이 이어지는 한 칸(96x58) */
  const tile = async (name, draw, px = 96, light = 0) => {
    const s = fresh(), u = 1 / 48; s.add(stage.build(draw)); caster(s, new THREE.PlaneGeometry(40, 10), 0, 0, -.02, .34);
    const cam = new THREE.OrthographicCamera(0, px * u, 58 * u / 2, -58 * u / 2, .1, 60); cam.position.set(0, 4.2, 20); cam.lookAt(0, 0, 0); cam.position.y -= 58 * u / 2 - .02; cam.updateMatrixWorld();
    await shoot(`trim-${name}`, s, cam, px * 3, 174, light, 3, .94);
  };
  const cloth = (a, b) => (k) => Town.awning(k, 24, .02, 0, [a, b], { n: 24, out: .8, drop: .26 });
  const shift = (draw) => (k) => k.at(.5, 0, 0, 0, () => draw(k));
  await tile('games', cloth(PAL.red, PAL.ivory)); await tile('web', cloth(PAL.mustard, PAL.ivory));
  await tile('apps', (k) => { k.box(24, .36, .5, 0, -.36, .25, PAL.ink, { r: .06 }); k.box(24, .09, .62, 0, -.46, .31, PAL.steel, { r: .03 }); for (let i = -12; i <= 12; i++) k.cyl(.05, .05, .06, i * 1 + .5, -.18, .52, PAL.steel, { axis: 'z', seg: 12 }); });
  await tile('pictures', (k) => { k.box(24, .2, .62, 0, -.2, .31, PAL.ivory, { r: .05 }); k.box(24, .1, .42, 0, -.3, .21, PAL.cream, { r: .03 }); for (let i = -24; i <= 24; i++) k.box(.26, .2, .3, i * .5 + .25, -.5, .15, PAL.ivory, { r: .03 }); });
  await tile('video', (k) => { k.box(24, .62, .5, 0, -.7, .25, PAL.red, { r: .05 }); k.box(24, .09, .6, 0, -.1, .3, PAL.ivory, { r: .03 }); k.box(24, .09, .6, 0, -.79, .3, PAL.ivory, { r: .03 }); for (let i = -12; i <= 12; i++) k.ball(.13, i + .5, -.4, .53, '#fff0bd', { b: 'bulb', detail: 3 }); }, 48);
  renderer.dispose(); return out;
};
