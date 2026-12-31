'use strict';

/* 3D 거리의 재질과 빛. night(0 낮 ~ 1 밤) 하나로 모든 색과 불빛이 함께 바뀜.
   층 0은 색 그림, 층 1은 같은 모형의 도면 */
const Stage = (() => {
const { Kit, PAL } = Town;
const C = (v) => new THREE.Color(v);
const LAYER = 1;

/* matte: 반사 없는 가벼운 재질. 명암만 쓰는 배경 도시용 */
function create(renderer, { matte = false } = {}) {
  const time = { night: { value: 0 } };
  const mats = {};
  /* 재질 열 가지가 셰이더 하나를 같이 씀(kind로 구분). 따로 두면 처음 뜨는 데 몇 초씩 더 걸림 */
  const KINDS = {
    /* 손으로 칠한 석고 모형: 얼룩이 아주 옅게 있고 땅에 가까울수록 어두움 */
    clay: [{ roughness: .72, envMapIntensity: .5 }, 'diffuseColor.rgb *= (.93 + .1 * nn(vW * 1.7) + .05 * nn(vW * 9.)) * mix(.8, 1., smoothstep(-.3, 2.2, vW.y));'],
    /* 잎: 잔잎이 우거진 것처럼 표면을 잘게 흔듦 */
    leaf: [{ roughness: .82, envMapIntensity: .35 }, 'float lf = nn(vW * 4.2) * .6 + nn(vW * 11.) * .4; diffuseColor.rgb *= mix(vec3(.52,.62,.6), vec3(1.28,1.2,.95), smoothstep(.25, .78, lf)) * mix(.7, 1., smoothstep(.0, 3., vW.y));', '', 'vec3 b1 = vec3(nn(vW * 5. + 3.), nn(vW * 5. + 17.), nn(vW * 5. + 31.)) - .5, b2 = vec3(nn(vW * 13. + 3.), nn(vW * 13. + 17.), nn(vW * 13. + 31.)) - .5; normal = normalize(normal + b1 * .95 + b2 * .75);'],
    far: [{ roughness: .95, envMapIntensity: .3 }, 'diffuseColor.rgb *= .9 + .16 * nn(vW * .22);'],
    glass: [{ roughness: .07, metalness: .75, envMapIntensity: 1.5 }, 'diffuseColor.rgb = mix(vec3(.23,.42,.47), vec3(.05,.1,.15), uNight);'],
    lit: [{ roughness: .1, metalness: .6, envMapIntensity: 1.4 }, 'diffuseColor.rgb = mix(vec3(.25,.43,.47), lamp, uNight);', 'totalEmissiveRadiance += lamp * uNight * (.85 + .55 * nn(vW * .9));'],
    bulb: [{ roughness: .35, envMapIntensity: .5 }, '', 'totalEmissiveRadiance += lamp * mix(.28, 3.2, uNight);'],
    screen: [{ roughness: .4 }, '', 'totalEmissiveRadiance += lamp * mix(.35, 1.1, uNight);'],
    room: [{ roughness: .9 }, '', 'totalEmissiveRadiance += lamp * mix(.16, .62, uNight);'],
    cloud: [{ roughness: 1, envMapIntensity: .8 }, 'diffuseColor.rgb = mix(vec3(1.,.985,.96), vec3(.34,.42,.5), uNight);', 'totalEmissiveRadiance += mix(vec3(.2,.19,.18), vec3(.012,.025,.045), uNight);'],
    letter: [{ roughness: .38, envMapIntensity: .9 }, 'diffuseColor.rgb = mix(lamp, vec3(1.,.9,.7), uNight * step(lamp.r, lamp.g));', 'totalEmissiveRadiance += vec3(1.,.8,.5) * uNight * mix(.12, 1.5, step(lamp.r, lamp.g));'],
  };
  const NOISE = 'float hh(vec3 p){return fract(sin(dot(p,vec3(12.99,78.2,37.7)))*43758.5);}\nfloat nn(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(hh(i),hh(i+vec3(1,0,0)),f.x),mix(hh(i+vec3(0,1,0)),hh(i+vec3(1,1,0)),f.x),f.y),mix(mix(hh(i+vec3(0,0,1)),hh(i+vec3(1,0,1)),f.x),mix(hh(i+vec3(0,1,1)),hh(i+vec3(1,1,1)),f.x),f.y),f.z);}';
  const branch = (part) => Object.values(KINDS).map((kind, n) => (kind[part] ? `if (uKind == ${n}) { ${kind[part]} }` : '')).join('\n');
  const weave = (s, n) => {
    s.uniforms.uNight = time.night; s.uniforms.uKind = { value: n };
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvW = (modelMatrix * vec4(position, 1.)).xyz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vW; uniform float uNight; uniform int uKind;\n${NOISE}`)
      .replace('#include <color_fragment>', `#include <color_fragment>\nvec3 lamp = vColor.rgb;\n${branch(1)}`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>\n${branch(3)}`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>\n${branch(2)}`);
  };
  Object.entries(KINDS).forEach(([name, [look]], n) => {
    const m = matte ? new THREE.MeshLambertMaterial({ vertexColors: true }) : new THREE.MeshStandardMaterial({ vertexColors: true, ...look });
    m.onBeforeCompile = (s) => weave(s, n); m.customProgramCacheKey = () => 'town'; mats[name] = m;
  });

  /* 도면: 짙은 면이 뒤를 가리고, 그 위에 선. 가려진 선도 옅게 비침 */
  const plan = {
    fill: new THREE.MeshBasicMaterial({ color: '#0b4937', polygonOffset: true, polygonOffsetFactor: 1.5, polygonOffsetUnits: 2 }),
    line: new THREE.LineBasicMaterial({ color: '#e9fff3', transparent: true, opacity: .92 }),
    back: new THREE.LineBasicMaterial({ color: '#9fe3c4', transparent: true, opacity: .15, depthTest: false, depthWrite: false }),
    note: new THREE.LineBasicMaterial({ color: '#ffd977', depthTest: false, transparent: true }),
  };
  const segments = (list, mat, order) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(list, 3)); const l = new THREE.LineSegments(g, mat); l.layers.set(LAYER); l.renderOrder = order; return l; };
  const label = ({ text, x, y, z }) => {
    const c = document.createElement('canvas'), g = c.getContext('2d'); c.width = 256; c.height = 72; g.font = '500 50px "Gothic A1", sans-serif'; g.textAlign = 'center'; g.fillStyle = '#ffd977'; g.fillText(text, 128, 54);
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), depthTest: false, transparent: true })); s.position.set(x, y, z); s.scale.set(3.4, .96, 1); s.layers.set(LAYER); s.renderOrder = 6; return s;
  };

  const dot = (() => { const c = document.createElement('canvas'), g = c.getContext('2d'); c.width = c.height = 128; const r = g.createRadialGradient(64, 64, 0, 64, 64, 64); r.addColorStop(0, '#fff'); r.addColorStop(.18, '#ffffff90'); r.addColorStop(.5, '#ffffff24'); r.addColorStop(1, '#fff0'); g.fillStyle = r; g.fillRect(0, 0, 128, 128); return new THREE.CanvasTexture(c); })();
  const glowMat = new THREE.ShaderMaterial({
    uniforms: { uNight: time.night, uScale: { value: 600 }, map: { value: dot } }, transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor,
    vertexShader: 'attribute float size; uniform float uScale; void main(){ vec4 p = modelViewMatrix * vec4(position, 1.); gl_Position = projectionMatrix * p; gl_PointSize = min(420., size * uScale / -p.z); }',
    fragmentShader: 'uniform sampler2D map; uniform float uNight; void main(){ gl_FragColor = vec4(vec3(1.,.72,.38) * texture2D(map, gl_PointCoord).a * uNight * .85, 1.); }',
  });

  /* 모은 부품을 그릴 수 있는 덩어리로 */
  /* plain: 멀리서 볼 모형. 모서리를 둥글리지 않아 훨씬 가벼움 */
  function build(draw, { shadow = true, receive = true, solid = true, plain = false } = {}) {
    const k = new Kit(), group = new THREE.Group();
    k.plain = plain; draw(k);
    Object.entries(k.buckets).forEach(([name, bucket]) => {
      const g = bucket.geometry(), mesh = new THREE.Mesh(g, mats[name]);
      mesh.castShadow = shadow && !['bulb', 'cloud', 'far', 'room'].includes(name); mesh.receiveShadow = receive && name !== 'cloud'; group.add(mesh);
      if (!solid || name === 'far') return;
      const fill = new THREE.Mesh(g, plan.fill); fill.layers.set(LAYER); group.add(fill);
    });
    if (k.line.length) group.add(segments(k.line, plan.line, 2), segments(k.line, plan.back, 3));
    if (k.note.lines) group.add(segments(k.note.lines, plan.note, 5)); k.note.forEach((n) => group.add(label(n)));
    if (k.glow.length) {
      const g = new THREE.BufferGeometry(), p = [], s = []; for (let i = 0; i < k.glow.length; i += 4) { p.push(k.glow[i], k.glow[i + 1], k.glow[i + 2]); s.push(k.glow[i + 3] * 13); }
      g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('size', new THREE.Float32BufferAttribute(s, 1)); const points = new THREE.Points(g, glowMat); points.renderOrder = 4; points.frustumCulled = false; group.add(points);
    }
    return group;
  }

  /* 하늘 */
  const sky = new THREE.Mesh(new THREE.SphereGeometry(400, 32, 24), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, uniforms: { uNight: time.night, uSun: { value: new THREE.Vector3(.36, .19, -.9).normalize() } },
    vertexShader: 'varying vec3 d; void main(){ d = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: `varying vec3 d; uniform float uNight; uniform vec3 uSun;
      float h(vec3 p){ return fract(sin(dot(p, vec3(12.99, 78.2, 37.7))) * 43758.5); }
      void main(){ vec3 n = normalize(d); float y = clamp(n.y, 0., 1.);
        vec3 day = mix(mix(vec3(1.,.74,.46), vec3(.4,.76,.86), smoothstep(-.02,.13,y)), vec3(.1,.42,.66), smoothstep(.08,.42,y));
        vec3 nig = mix(mix(vec3(.13,.27,.32), vec3(.035,.115,.18), smoothstep(.0,.2,y)), vec3(.008,.026,.055), smoothstep(.12,.5,y));
        float s = max(0., dot(n, normalize(uSun)));
        day += vec3(1.,.62,.3) * (pow(s, 26.) * .4 + pow(s, 260.) * .5); nig += vec3(.55,.6,.55) * (pow(s, 60.) * .16 + pow(s, 420.) * .3);
        vec3 q = n * 170., c = floor(q); float r = h(c); float star = step(.9965, r) * smoothstep(.5, .1, length(fract(q) - .5)) * smoothstep(.06, .3, y);
        nig += star * (.5 + r) * vec3(.9,.95,1.);
        gl_FragColor = vec4(mix(day, nig, uNight), 1.); }`,
  }));
  const env = new THREE.Scene(); env.add(sky.clone());
  const floor = new THREE.Mesh(new THREE.CircleGeometry(300, 24).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#8f8068' })); floor.position.y = -4; env.add(floor);
  [[-60, 60, 90, 40], [70, 80, 60, 30], [10, 110, -60, 50], [-90, 45, -20, 26]].forEach(([x, y, z, r]) => { const m = new THREE.Mesh(new THREE.SphereGeometry(r * .6, 12, 8), new THREE.MeshBasicMaterial({ color: C('#fff').multiplyScalar(1.6) })); m.scale.y = .4; m.position.set(x, y, z); env.add(m); });
  const pmrem = new THREE.PMREMGenerator(renderer), envMap = pmrem.fromScene(env, .02, .1, 900).texture; pmrem.dispose();

  const sun = new THREE.DirectionalLight('#fff', 1), hemi = new THREE.HemisphereLight('#fff', '#fff', 1), fog = new THREE.FogExp2('#fff', .004);
  sun.position.set(-62, 54, 30); sun.target.position.set(2, 2, -8); sun.castShadow = true; sun.shadow.mapSize.set(4096, 4096); sun.shadow.bias = -.0004; sun.shadow.normalBias = .06; sun.shadow.radius = 4;
  Object.assign(sun.shadow.camera, { left: -76, right: 76, top: 46, bottom: -40, near: 1, far: 200 });
  const lamps = [[0, 3.2, 3.4, 90], [-13, 3.4, 3, 70], [13, 3.4, 3, 70], [-26, 3.6, 4, 90], [27, 3.6, 4, 90], [-41, 3.6, 4, 80], [42, 3.6, 4, 80]].map(([x, y, z, power]) => { const l = new THREE.PointLight('#ffb765', 0, 24, 1.7); l.position.set(x, y, z); l.userData.power = power * .55; return l; });

  const mix = (a, b, t) => C(a).lerp(C(b), t);
  function setNight(t, scene) {
    time.night.value = t;
    sun.color.copy(mix('#ffd29a', '#86aef0', t)); sun.intensity = 4.6 + (.9 - 4.6) * t;
    hemi.color.copy(mix('#bfe2f2', '#31547f', t)); hemi.groundColor.copy(mix('#d9a878', '#1c2f45', t)); hemi.intensity = (.62 + (.6 - .62) * t);
    fog.color.copy(mix('#bfe0dc', '#17384a', t)); fog.density = .0034 + .0018 * t;
    lamps.forEach((l) => { l.intensity = l.userData.power * t; });
    if (scene) scene.environmentIntensity = (.62 - .46 * t);
  }
  function light(scene) { scene.environment = envMap; scene.fog = fog; scene.add(sun, sun.target, hemi, ...lamps); }
  return { build, setNight, light, sky, mats, plan, fog, glowMat, sun, lamps, time };
}
return { create, LAYER };
})();
