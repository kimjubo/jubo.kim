'use strict';

/* 첫 화면: street.js의 여섯 겹 그림을 깔고, 커서에 맞춰 겹마다 다르게 움직임.
   같은 그림을 한 벌 더 깔아 CSS로 선만 남긴 것이 커서 그림자 속 도면 */
{
  const hero = document.getElementById('hero');
  const page = document.documentElement;
  const find = (selector) => [...hero.querySelectorAll(selector)];
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const [world, shadow, lens, sheet] = ['.world', '.shadow', '.lens', '.sheet'].map((s) => hero.querySelector(s));

  /* 하늘과 산 사이에 끼우는 인사말. 가운데 큰 인사는 한 번 떠오르고, 열 나라 인사는 산 곳곳에서 계속 떠오름 */
  const WORDS = [['ja', 'こんにちは'], ['es', '¡Hola!'], ['zh-Hans', '你好'], ['fr', 'Bonjour'], ['ar', 'مرحبا'], ['', '<span lang="ko">Hello</span><span lang="en">안녕하세요</span>'], ['hi', 'नमस्ते'], ['de', 'Guten Tag'], ['ru', 'Здравствуйте'], ['vi', 'Xin chào']];
  const EVERY = 2.6;
  let places = [];
  /* 가로 열 칸을 섞어 하나씩 뽑으므로 무작위여도 겹치지 않음 */
  const place = () => {
    if (!places.length) places = WORDS.map((_, i) => i).sort(() => Math.random() - .5);
    return 3 + places.pop() * 10.2 + Math.random() * 3 - 1.5;
  };
  const floats = WORDS.map(([lang, word], i) => ({ lang, word, left: place(), delay: 1.6 + i * EVERY + Math.random(), size: .27 + Math.random() * .13 }));
  const greet = () => `<div class="greet" aria-hidden="true" style="--t:${WORDS.length * EVERY}s">${floats.map((f) => `<b${f.lang && ` lang="${f.lang}"`} style="--p:${f.left}%;font-size:${f.size}em;--d:${f.delay}s">${f.word}</b>`).join('')}<div class="hi"><span lang="ko">안녕하세요?</span><span lang="en">Hello</span></div></div>`;
  /* 한 번 올라갈 때마다 다음 자리를 새로 뽑음. 낮 그림, 밤 그림, 도면이 같은 자리를 씀 */
  hero.addEventListener('animationiteration', ({ animationName, target }) => {
    if (animationName !== 'drift' || !scene.contains(target)) return;
    const i = [...target.parentElement.children].indexOf(target);
    floats[i].left = place();
    find('.greet').forEach((group) => { group.children[i].style.setProperty('--p', `${floats[i].left}%`); });
  });

  const { defs, layers } = streetArt;

  const defsBox = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  defsBox.setAttribute('class', 'defs');
  defsBox.setAttribute('aria-hidden', 'true');
  hero.prepend(defsBox);

  /* 밤: 등불과 창문 빛만 남기고 나머지 색을 푸른 어둠으로 내림 */
  const GLOW = /^#(fff0c2|ffe9b0|f6c566|fff2c4|ee5535|fff3d3)$/i;
  const nightColor = (all, rgb, alpha = '') => {
    if (GLOW.test(all)) return all;
    const [r, g, b] = [0, 2, 4].map((i) => parseInt(rgb.slice(i, i + 2), 16));
    const mix = [r * .34 + 5, g * .4 + 14, b * .46 + 26].map((v) => Math.round(v).toString(16).padStart(2, '0'));
    return '#' + mix.join('') + alpha;
  };
  const night = (svg) => {
    let glass = 0;
    return svg
      .replace(/url\(#gl\)/g, (all) => (glass++ % 5 < 2 ? 'url(#lit)' : all))
      .replace(/#([0-9a-f]{6})([0-9a-f]{2})?\b/gi, nightColor);
  };
  const own = (svg) => svg.replace(/id="(\w+)"/g, 'id="$1-night"').replace(/url\(#(\w+)\)/g, 'url(#$1-night)');
  const nightDefs = night(defs).replace(/(id="shopg".*?)#[0-9a-f]{6}(.*?)#[0-9a-f]{6}/, '$1#8a6a3c$2#ffe0a0');

  let view = '0 150 2200 750';
  const drawing = (dark) => layers.map(([, svg], i) => `<svg viewBox="${view}" preserveAspectRatio="xMidYMax slice" aria-hidden="true">${dark ? own(night(svg)) : svg}</svg>${i ? '' : greet()}`).join('');
  defsBox.innerHTML = defs + own(nightDefs);
  sheet.insertAdjacentHTML('afterbegin', drawing(false));

  /* 새 그림이 움직임을 이어받게 해서, 겹쳐 녹는 동안 자동차와 새가 둘로 보이지 않음 */
  function inherit(from, to) {
    const moving = (group) => group.getAnimations({ subtree: true }).filter((motion) => motion.id !== 'fade');
    const old = moving(from);
    moving(to).forEach((motion, i) => { 
      if (!old[i]) return;
      if (old[i].startTime === null) motion.currentTime = old[i].currentTime;
      else motion.startTime = old[i].startTime;
     });
    const oldSvg = from.querySelectorAll('svg');
    to.querySelectorAll('svg').forEach((svg, i) => svg.setCurrentTime(oldSvg[i].getCurrentTime()));
  }

  let scene = null;
  function paint() {
    const dark = hero.classList.contains('night');
    if (scene && scene.classList.contains('night') === dark) return;
    find('.scene').forEach((el) => { if (el !== scene) el.remove(); });
    const before = scene;
    scene = document.createElement('div');
    scene.className = dark ? 'scene night' : 'scene';
    scene.innerHTML = drawing(dark);
    world.append(scene);
    if (width) draw();
    setMotion();
    if (!before) return;
    inherit(before, scene);
    const seconds = parseFloat(getComputedStyle(page).getPropertyValue('--fade')) || 0;
    const fade = scene.animate([{ opacity: 0 }, { opacity: 1 }], { duration: seconds * 1000, easing: 'ease-in-out', id: 'fade' });
    fade.onfinish = () => before.remove();
  }

  /* 아래쪽 건물과 길: 움직이지 않으니 이미지로 구워서 가볍게. 낮과 밤을 겹쳐 두고 CSS로 바꿈 */
  const picture = (x, y, w, h, art, tones) => URL.createObjectURL(new Blob([`<svg xmlns="http://www.w3.org/2000/svg" viewBox="${x} ${y} ${w} ${h}" width="${w * 2}" height="${h * 2}"><style>.d{display:none}</style>${tones}${art}</svg>`], { type: 'image/svg+xml' }));
  const twin = (x, y, w, h, art) => `<img class="day" alt="" src="${picture(x, y, w, h, art, defs)}"><img class="night" alt="" src="${picture(x, y, w, h, night(art), nightDefs)}">`;
  document.querySelectorAll('.house').forEach((spot) => {
    const { w, svg } = streetArt.houses[spot.dataset.house];
    spot.innerHTML = twin(w / 2 - 98, 478, 196, 322, svg);
  });
  const strip = document.getElementById('strip');
  if (strip) strip.innerHTML = twin(0, 616, 2200, 240, streetArt.strip);
  const path = document.getElementById('path');
  if (path) path.innerHTML = twin(0, 740, 2200, 96, streetArt.path);

  let width = 0, height = 0, x = 0, y = 0, goalX = 0, goalY = 0;
  let visible = false, touched = false, frame = 0;
  const move = (el, dx, dy) => { el.style.transform = `translate3d(${dx}px, ${dy}px, 0)`; };

  function draw() {
    const px = calm.matches ? 0 : x / width - .5;
    const py = calm.matches ? 0 : y / height - .5;
    find('.scene, .sheet').forEach((group) => [...group.querySelectorAll('svg')].forEach((svg, i) => move(svg, -px * layers[i][0] * 56, -py * layers[i][0] * 26)));
    find('.greet').forEach((el) => move(el, -px * 14, -py * 7));
    move(lens, x, y);
    move(shadow, x, y);
    const half = lens.offsetWidth / 2;
    move(sheet, half - x, half - y);
  }
  function resize() {
    width = hero.clientWidth;
    height = hero.clientHeight;
    sheet.style.width = `${width}px`;
    sheet.style.height = `${height}px`;
    /* 화면이 납작할수록 거리를 옆으로 더 보여줘서 위가 잘리지 않게 함 */
    const span = Math.min(2880, Math.max(2200, width / height * 750 * 1.05));
    view = `${1100 - span / 2} 150 ${span} 750`;
    find('.world svg, .sheet svg').forEach((svg) => svg.setAttribute('viewBox', view));
    /* 그림 한 칸이 화면에서 몇 px인지. 인사말이 산 높이에 맞춰 떠오르게 함 */
    hero.style.setProperty('--u', `${Math.max(width * 1.08 / span, height * 1.03 / 750)}px`);
    if (!touched) { goalX = x = width / 2; goalY = y = height / 2; }
    draw();
  }
  function step() {
    frame = 0;
    const pull = calm.matches ? 1 : .16;
    x += (goalX - x) * pull;
    y += (goalY - y) * pull;
    draw();
    if (Math.abs(goalX - x) + Math.abs(goalY - y) > .3) wake();
  }
  /* 화면 밖이거나 움직임을 끈 사람에게는 멈춤 */
  function setMotion() {
    const stop = calm.matches || !visible;
    page.classList.toggle('still', stop);
    page.classList.toggle('calm', calm.matches);
    find('.world svg, .sheet svg').forEach((svg) => (stop ? svg.pauseAnimations() : svg.unpauseAnimations()));
  }
  function wake() { if (!frame && visible) frame = requestAnimationFrame(step); }
  function follow(event) {
    const box = hero.getBoundingClientRect();
    goalX = event.clientX - box.left;
    goalY = event.clientY - box.top;
    /* 처음에는 커서가 있는 자리에서 바로 나타남 */
    if (!touched) { x = goalX; y = goalY; hero.classList.add('touched'); draw(); }
    touched = true;
    wake();
  }

  hero.addEventListener('pointermove', follow);
  hero.addEventListener('pointerdown', follow);
  new MutationObserver(paint).observe(hero, { attributes: true, attributeFilter: ['class'] });
  calm.addEventListener('change', () => { setMotion(); draw(); });
  new ResizeObserver(resize).observe(hero);
  new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; setMotion(); wake(); }).observe(hero);
  paint();
}
