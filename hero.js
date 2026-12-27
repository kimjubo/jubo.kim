'use strict';

/* 첫 화면: street.js의 여섯 겹 그림을 깔고, 커서에 맞춰 겹마다 다르게 움직임.
   같은 그림을 한 벌 더 깔아 CSS로 선만 남긴 것이 커서 그림자 속 도면 */
{
  const hero = document.getElementById('hero');
  const page = document.documentElement;
  const find = (selector) => [...hero.querySelectorAll(selector)];
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const [world, shadow, lens, sheet] = ['.world', '.shadow', '.lens', '.sheet'].map((s) => hero.querySelector(s));
  const greetings = find('.hi');
  /* 글자를 하나씩 나눔. 읽어주는 기기에는 한 낱말로 남김 */
  find('.hi > span').forEach((word) => {
    const text = word.textContent;
    const keys = [...text].map((letter, i) => `<span class="key" style="--i:${i}">${letter}</span>`).join('');
    word.innerHTML = `<span class="sr">${text}</span><span aria-hidden="true">${keys}</span>`;
  });

  const { defs, layers } = streetArt;

  const defsBox = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  defsBox.setAttribute('class', 'defs');
  defsBox.setAttribute('aria-hidden', 'true');
  hero.prepend(defsBox);

  /* 밤: 등불과 창문 빛만 남기고 나머지 색을 푸른 어둠으로 내림 */
  const GLOW = /^#(fff0c2|ffe9b0|f6c566|fff2c4|ee5535)$/i;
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
  const nightDefs = night(defs).replace(/(id="shopg".*?)#[0-9a-f]{6}(.*?)#[0-9a-f]{6}/, '$1#8a6a3c$2#ffe0a0').replace(/(id="sun".*?)#[0-9a-f]{6}(.*?)#[0-9a-f]{6}/, '$1#fdf6dc$2#e6dcb6');

  let view = '0 150 2200 750';
  let art = [];
  let isDark = null;
  function paint() {
    const dark = page.classList.contains('dark');
    if (dark === isDark) return;
    isDark = dark;
    find('.world svg, .sheet svg').forEach((svg) => svg.remove());
    defsBox.innerHTML = dark ? nightDefs : defs;
    const html = (inner) => layers.map(([, svg]) => `<svg viewBox="${view}" preserveAspectRatio="xMidYMax slice" aria-hidden="true">${inner(svg)}</svg>`).join('');
    world.insertAdjacentHTML('afterbegin', html(dark ? night : (svg) => svg));
    sheet.insertAdjacentHTML('afterbegin', html((svg) => svg));
    const [front, lines] = [find('.world svg'), find('.sheet svg')];
    art = layers.map(([depth], i) => ({ depth, pair: [front[i], lines[i]] }));
    if (width) draw();
    setMotion();
  }

  let width = 0, height = 0, x = 0, y = 0, goalX = 0, goalY = 0;
  let visible = false, touched = false, frame = 0;
  const move = (el, dx, dy) => { el.style.transform = `translate3d(${dx}px, ${dy}px, 0)`; };

  function draw() {
    const px = calm.matches ? 0 : x / width - .5;
    const py = calm.matches ? 0 : y / height - .5;
    art.forEach(({ depth, pair }) => pair.forEach((svg) => move(svg, -px * depth * 56, -py * depth * 26)));
    greetings.forEach((el) => move(el, px * 14, py * 8));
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
    if (!touched) { goalX = x = width * .3; goalY = y = height * .66; }
    draw();
  }
  function step(now) {
    frame = 0;
    const drifting = !touched && !calm.matches;
    if (drifting) {
      goalX = width * (.5 + .34 * Math.cos(now / 2600 + 2.4));
      goalY = height * (.6 + .2 * Math.sin(now / 1900));
    }
    const pull = calm.matches ? 1 : touched ? .16 : .04;
    x += (goalX - x) * pull;
    y += (goalY - y) * pull;
    draw();
    if (drifting || Math.abs(goalX - x) + Math.abs(goalY - y) > .3) wake();
  }
  /* 화면 밖이거나 움직임을 끈 사람에게는 멈춤 */
  function setMotion() {
    const stop = calm.matches || !visible;
    page.classList.toggle('still', stop);
    find('.world svg, .sheet svg').forEach((svg) => (stop ? svg.pauseAnimations() : svg.unpauseAnimations()));
  }
  function wake() { if (!frame && visible) frame = requestAnimationFrame(step); }
  function follow(event) {
    const box = hero.getBoundingClientRect();
    goalX = event.clientX - box.left;
    goalY = event.clientY - box.top;
    touched = true;
    wake();
  }

  hero.addEventListener('pointermove', follow);
  hero.addEventListener('pointerdown', follow);
  new MutationObserver(paint).observe(page, { attributes: true, attributeFilter: ['class'] });
  calm.addEventListener('change', () => { setMotion(); draw(); });
  new ResizeObserver(resize).observe(hero);
  new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; setMotion(); wake(); }).observe(hero);
  paint();
}
