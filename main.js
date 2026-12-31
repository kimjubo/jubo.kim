'use strict';

// Cloudflare Worker를 배포하면 그 주소를 여기에 넣음. 비어 있으면 방문자의 메일 창을 띄움.
const CONTACT_ENDPOINT = '';
const CONTACT_EMAIL = 'hi@jubo.kim';

const $ = (id) => document.getElementById(id);
const root = document.documentElement;
const store = {
  get(key) { try { return localStorage.getItem(key); } catch { return null; } },
  set(key, value) { try { localStorage.setItem(key, value); } catch { /* 저장 불가 환경 */ } },
};
root.classList.add('js');

/* 한·영 전환: 주소의 ?lang=en, 이전 선택, 한국어 순 */
function setLang(lang) {
  root.lang = lang;
  const en = lang === 'en';
  $('lang').textContent = en ? '한국어' : 'EN';
  $('lang').setAttribute('aria-label', en ? '한국어로 전환' : 'Switch to English');
  $('theme').setAttribute('aria-label', en ? 'Dark mode' : '어두운 화면');
  document.querySelector('nav').setAttribute('aria-label', en ? 'Main menu' : '주 메뉴');
  $('viewer').setAttribute('aria-label', en ? 'Larger view' : '작품 크게 보기');
  document.querySelectorAll('option[data-en]').forEach((option) => {
    option.dataset.ko ??= option.textContent;
    option.textContent = en ? option.dataset.en : option.dataset.ko;
  });
  $('status').textContent = '';
  labelMore();
}
$('lang').addEventListener('click', () => {
  const next = root.lang === 'en' ? 'ko' : 'en';
  setLang(next);
  store.set('lang', next);
});

/* 어두운 화면 */
function setDark(on) {
  root.classList.toggle('dark', on);
  $('hero').classList.toggle('night', on);
  $('theme').setAttribute('aria-pressed', on);
  document.querySelector('meta[name=theme-color]').content = on ? '#0c1f17' : '#f2f5f1';
}
$('theme').addEventListener('click', () => {
  clearTimeout(daylight);
  fadeFor(.4);
  const on = !root.classList.contains('dark');
  setDark(on);
  store.set('theme', on ? 'dark' : 'light');
});

/* 첫 화면 그림만 20초마다 5초에 걸쳐 낮과 밤이 바뀜. 본문은 버튼을 눌러야 바뀜.
   버튼을 누르면 이번 방문 동안은 멈추고, 어두운 화면을 고른 사람에게는 밤으로 둠 */
const STAY = 20, FADE = 5;
let daylight = 0;
function fadeFor(seconds) { root.style.setProperty('--fade', `${seconds}s`); }
function nextTheme(wait) {
  daylight = setTimeout(() => {
    if (document.hidden || root.classList.contains('dark')) { nextTheme(STAY); return; }
    fadeFor(FADE);
    $('hero').classList.toggle('night');
    nextTheme(FADE + STAY);
  }, wait * 1000);
}
if (!matchMedia('(prefers-reduced-motion: reduce)').matches) nextTheme(STAY);

/* 이력서 */
function labelMore() {
  const open = $('career').classList.contains('all');
  const [ko, en] = $('more').children;
  ko.textContent = open ? '접기' : '전체 경력 12건 보기';
  en.textContent = open ? 'Show less' : 'Show all 12 jobs';
  $('more').setAttribute('aria-expanded', open);
}
$('more').addEventListener('click', () => { $('career').classList.toggle('all'); labelMore(); });
$('print').addEventListener('click', () => window.print());

let closedCerts = [];
addEventListener('beforeprint', () => {
  closedCerts = [...document.querySelectorAll('.certs details:not([open])')];
  closedCerts.forEach((item) => { item.open = true; });
});
addEventListener('afterprint', () => closedCerts.forEach((item) => { item.open = false; }));

/* 주소의 #이름으로 이동 */
const menu = document.querySelector('.menu');
function openFromHash(event) {
  const target = location.hash.length > 1 && $(location.hash.slice(1));
  if (!target) return;
  if (target.closest('[hidden]')) { $('work').scrollIntoView(); return; } // 자료 준비 중이라 숨긴 칸
  const item = target.closest('.grid > li');
  if (item) pick(item); // 항목 주소로 오면 그 항목을 큰 그림에 띄움
  const place = item ? item.closest('.room') : target;
  // 처음 열 때 부드럽게 내려가면 도중에 끊겨서 바로 감
  if (!event) place.scrollIntoView({ behavior: 'instant' });
  else if (item) place.scrollIntoView();
}
menu.addEventListener('click', (event) => {
  const link = event.target.closest('a');
  if (!link) return;
  menu.open = false;
  if (link.hash === location.hash) openFromHash(event);
});
document.addEventListener('click', (event) => { if (!menu.contains(event.target)) menu.open = false; });
document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && menu.open) { menu.open = false; menu.querySelector('summary').focus(); }
});
addEventListener('hashchange', openFromHash);

/* 그림 커버 플로우. 가운데 그림은 정면, 나머지는 절반 높이로 62도 돌아서 양옆에 겹쳐 섬 */
const flow = $('flow');
const covers = [...flow.children];
const FIRST = Math.max(0, covers.findIndex((li) => li.querySelector('[src*="empire"]')));
const SHOWN = 6; // 한쪽에 보이는 장수
const calm = matchMedia('(prefers-reduced-motion: reduce)');
let goal = FIRST, pos = FIRST, frame = 0, clock = 0, shownAt = -1, drag = null, dragged = false;
covers.forEach((li) => {
  const [link, image] = [li.firstElementChild, li.querySelector('img')];
  li.style.setProperty('--r', image.getAttribute('width') / image.getAttribute('height'));
  const mirror = image.cloneNode();
  mirror.className = 'mirror';
  link.append(mirror);
});
/* 그림마다 가운데로 왔을 때의 자리를 미리 계산해 두고, 넘어가는 동안은 두 자리 사이를 이음 */
const [COS, SIN] = [Math.cos(62 * Math.PI / 180), Math.sin(62 * Math.PI / 180)];
let seats = [];
function measure() {
  const sizes = covers.map((li) => [li.offsetWidth, li.offsetHeight]);
  const tall = Math.max(...sizes.map((size) => size[1])), side = tall / 2; // 옆 그림의 높이는 모두 같음
  const depth = tall * 2.1; // style.css의 perspective와 같은 값
  seats = covers.map((_, now) => {
    const seat = [];
    seat[now] = { x: 0, z: 0, scale: 1 };
    const gap = sizes[now][0] / 2 + side * .14;
    [-1, 1].forEach((way) => {
      let edge = 0; // 바깥쪽 모서리. 바로 안쪽 그림보다 한 칸씩 더 나가서 모두 같은 폭으로 보임
      for (let index = now + way; covers[index]; index += way) {
        const [w, h] = sizes[index], scale = side / h, width = w * scale;
        edge = Math.max(edge + side * .42, gap * (1 + width * SIN / depth) + width * COS);
        seat[index] = { x: way * (edge - width * COS / 2), z: -width * SIN / 2, scale };
      }
    });
    return seat;
  });
}
function place() {
  const low = Math.floor(pos), high = Math.ceil(pos), part = pos - low;
  covers.forEach((li, index) => {
    const d = index - pos, far = Math.abs(d), k = Math.max(-1, Math.min(1, d));
    li.style.visibility = far > SHOWN ? 'hidden' : '';
    if (far > SHOWN) return;
    const [from, to] = [seats[low][index], seats[high][index]];
    const mix = (key) => from[key] + (to[key] - from[key]) * part;
    li.style.transform = `translateX(-50%) translate3d(${mix('x')}px, 0, ${mix('z')}px) rotateY(${-62 * k}deg) scale(${mix('scale')})`;
    li.style.zIndex = 100 - Math.round(far * 10);
    li.style.setProperty('--dim', Math.min(.72, far * .14));
  });
  const now = Math.round(pos);
  if (now === shownAt) return;
  shownAt = now;
  covers.forEach((li, index) => { li.firstElementChild.tabIndex = index === now ? 0 : -1; });
  $('cap').innerHTML = `<strong>${covers[now].querySelector('a > span').innerHTML}</strong><small>${now + 1} / ${covers.length}</small>`;
  $('prev').disabled = now === 0;
  $('next').disabled = now === covers.length - 1;
}
function tick(time) {
  const step = Math.max(0, Math.min(50, time - clock)); // 화면 시각이 누른 시각보다 이를 때가 있음
  clock = time;
  pos += (goal - pos) * (1 - Math.exp(-step / 120));
  if (Math.abs(goal - pos) < .002) pos = goal;
  place();
  frame = pos === goal ? 0 : requestAnimationFrame(tick);
}
function flowTo(target) {
  goal = Math.max(0, Math.min(covers.length - 1, target));
  if (calm.matches) { pos = goal; place(); return; }
  if (!frame) { clock = performance.now(); frame = requestAnimationFrame(tick); }
}
new ResizeObserver(() => { measure(); place(); }).observe(flow);
const turn = (by) => flowTo(Math.round(goal) + by);
flow.setAttribute('role', 'group');
$('prev').addEventListener('click', () => turn(-1));
$('next').addEventListener('click', () => turn(1));
flow.addEventListener('keydown', (event) => {
  const by = { ArrowLeft: -1, ArrowRight: 1 }[event.key];
  if (!by) return;
  event.preventDefault();
  turn(by);
  covers[goal].firstElementChild.focus({ preventScroll: true });
});
flow.addEventListener('pointerdown', (event) => {
  if (event.button) return;
  drag = { x: event.clientX, from: pos, per: covers[0].parentElement.clientWidth * (event.pointerType === 'touch' ? .24 : .12), last: event.clientX, time: event.timeStamp, speed: 0 };
  dragged = false;
});
addEventListener('pointermove', (event) => {
  if (!drag) return;
  if (Math.abs(event.clientX - drag.x) > 6) dragged = true;
  if (!dragged) return;
  flowTo(drag.from - (event.clientX - drag.x) / drag.per);
  const span = event.timeStamp - drag.time;
  if (span > 0) { drag.speed = (event.clientX - drag.last) / span; drag.last = event.clientX; drag.time = event.timeStamp; }
});
function drop() {
  if (!drag) return;
  const push = Math.max(-4, Math.min(4, drag.speed * 220 / drag.per));
  drag = null;
  if (dragged) flowTo(Math.round(goal - push));
}
addEventListener('pointerup', drop);
addEventListener('pointercancel', drop);
let settle = 0;
flow.addEventListener('wheel', (event) => {
  if (Math.abs(event.deltaX) <= Math.abs(event.deltaY)) return;
  event.preventDefault();
  flowTo(goal + event.deltaX / 160);
  clearTimeout(settle);
  settle = setTimeout(() => flowTo(Math.round(goal)), 140);
}, { passive: false });
/* 옆 그림을 누르면 가운데로 오고, 가운데 그림을 누르면 아래의 크게 보기로 넘어감 */
flow.addEventListener('click', (event) => {
  const index = covers.indexOf(event.target.closest('li'));
  if (index < 0) return;
  if (!dragged && index === Math.round(pos)) return;
  event.preventDefault();
  event.stopPropagation();
  if (!dragged) flowTo(index);
}, true);
/* 화면에 닿기 전에 그림을 미리 받음. 가운데 그림부터 */
new IntersectionObserver((entries, watcher) => {
  if (!entries[0].isIntersecting) return;
  watcher.disconnect();
  covers.map((li, index) => [Math.abs(index - FIRST), li]).sort((a, b) => a[0] - b[0]).forEach(([far, li]) => li.querySelectorAll('img').forEach((image) => {
    if (!far) image.fetchPriority = 'high';
    image.loading = 'eager';
  }));
}, { rootMargin: '1800px 0px' }).observe(flow);
/* 처음 눈에 들어올 때 한 번 촤르륵 넘어와 멈춤 */
if (!calm.matches) {
  pos = goal = FIRST - 8;
  new IntersectionObserver((entries, watcher) => {
    if (!entries[0].isIntersecting) return;
    watcher.disconnect();
    if (goal === FIRST - 8) flowTo(FIRST);
  }, { threshold: .5 }).observe(flow);
}

/* 작은 그림을 누르면 왼쪽 큰 그림과 설명이 바뀌고, 큰 그림을 누르면 그 작품으로 감 */
function pick(item) {
  const link = item.querySelector('a');
  const big = item.closest('.pick-room').querySelector('.feature');
  item.parentElement.querySelectorAll('a').forEach((other) => other.setAttribute('aria-pressed', other === link));
  big.href = link.href;
  const image = big.querySelector('img');
  const src = link.querySelector('img').src;
  if (image.src !== src) image.src = src;
  image.className = link.querySelector('img').className;
  big.classList.toggle('shot', link.classList.contains('shot')); // 유튜브 영상은 크게 보기 대신 유튜브로 감
  big.querySelector('.words').innerHTML = link.querySelector('span').innerHTML;
}
const GO = { apps: ['보러 가기', 'View'], games: ['플레이', 'Play'], web: ['열기', 'Open'] }; // 큰 그림 아래 버튼. 큰 그림 전체가 링크라 버튼도 같은 곳으로 감
document.querySelectorAll('.room .grid').forEach((list) => {
  const box = document.createElement('div');
  box.className = 'pick-room';
  const big = document.createElement('a');
  big.className = 'feature';
  big.innerHTML = '<img alt="" width="1600" height="900"><span class="words" aria-live="polite"></span>';
  const go = GO[list.closest('.room').id];
  if (go) big.insertAdjacentHTML('beforeend', `<span class="fill go"><span lang="ko">${go[0]}</span><span lang="en">${go[1]}</span></span>`);
  list.before(box);
  box.append(big, list);
  list.querySelectorAll('a').forEach((link) => link.setAttribute('role', 'button'));
  pick(list.firstElementChild);
  list.addEventListener('click', (event) => {
    const link = event.target.closest('a');
    if (!link || event.ctrlKey || event.metaKey || event.shiftKey) return;
    event.preventDefault();
    const item = link.closest('li');
    pick(item);
    history.replaceState(null, '', `#${item.id || list.closest('.room').id}`); // 이 항목을 바로 공유할 수 있는 주소
    big.scrollIntoView({ block: 'nearest' });
  });
  list.addEventListener('keydown', (event) => {
    if (event.key !== ' ' || !event.target.matches('a')) return;
    event.preventDefault();
    event.target.click();
  });
});

/* 작품 크게 보기 */
const viewer = $('viewer');
document.querySelectorAll('.feature, #flow .shot').forEach((shot) => shot.addEventListener('click', (event) => {
  if (event.ctrlKey || event.metaKey || event.shiftKey || !shot.classList.contains('shot')) return;
  event.preventDefault();
  const caption = [...shot.querySelectorAll(`span [lang=${root.lang}]`)].map((text) => text.textContent).join(', ');
  viewer.querySelector('img').src = shot.href;
  viewer.querySelector('img').alt = caption;
  viewer.querySelector('p').textContent = caption;
  viewer.showModal();
}));
viewer.addEventListener('click', (event) => {
  if (event.target === viewer || event.target.closest('button')) viewer.close();
});

/* 복사 */
async function copyText(text) {
  try { await navigator.clipboard.writeText(text); return true; } catch { /* 아래 옛 방식으로 */ }
  const before = document.activeElement;
  const box = document.createElement('textarea');
  box.value = text;
  box.style.cssText = 'position:fixed;opacity:0';
  document.body.append(box);
  box.select();
  const done = document.execCommand('copy');
  box.remove();
  before.focus({ preventScroll: true });
  return done;
}

/* 이메일 주소를 누르면 복사. 복사가 막힌 브라우저에서는 메일 창을 엶 */
let copied = 0;
$('copy').addEventListener('click', async (event) => {
  event.preventDefault();
  const label = $('copy').firstElementChild;
  if (!await copyText(CONTACT_EMAIL)) { location.href = $('copy').href; return; }
  label.textContent = root.lang === 'en' ? 'Copied!' : '복사됨!';
  clearTimeout(copied);
  copied = setTimeout(() => { label.textContent = CONTACT_EMAIL; }, 1800);
});

/* 연락 양식 */
const MESSAGES = {
  ko: {
    sending: '보내는 중입니다.',
    sent: '보냈습니다. 메일로 답장드리겠습니다.',
    mail: `메일 창을 열었습니다. 창이 안 뜨면 ${CONTACT_EMAIL}으로 보내 주세요.`,
    paste: '내용이 길어 복사해 두었습니다. 열린 메일 창에 붙여넣어 주세요.',
    long: `내용이 길어 메일 창에 다 담지 못했습니다. 추가설명을 복사해 ${CONTACT_EMAIL}으로 보내 주세요.`,
    fail: `보내지 못했습니다. 적은 내용은 그대로 있습니다. 잠시 뒤 다시 누르거나 ${CONTACT_EMAIL}으로 보내 주세요.`,
  },
  en: {
    sending: 'Sending.',
    sent: 'Sent. I will reply by email.',
    mail: `Your mail app should be open. If it is not, write to ${CONTACT_EMAIL}.`,
    paste: 'Your message is long, so it was copied. Paste it into the mail window.',
    long: `Your message is too long for the mail window. Copy the details and send them to ${CONTACT_EMAIL}.`,
    fail: `It could not be sent. Your text is still here. Try again shortly or write to ${CONTACT_EMAIL}.`,
  },
};
const say = (key) => { $('status').textContent = MESSAGES[root.lang][key]; };

async function openMail(data) {
  const head = `이름: ${data.name}\n회신 이메일: ${data.email}\n의뢰 종류: ${data.kind}\n예상 비용: ${data.budget}\n\n`;
  const link = (body) => `mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent(`[의뢰] ${data.kind} - ${data.name}`)}&body=${encodeURIComponent(body.replace(/\r?\n/g, '\r\n'))}`;
  const full = link(head + data.details);
  // 윈도우 메일 앱은 약 2,000자가 넘는 링크를 자르거나 안 여는 경우가 있음
  if (full.length < 1900) { say('mail'); location.href = full; return; }
  try { await navigator.clipboard.writeText(data.details); say('paste'); } catch { say('long'); }
  location.href = link(head);
}

$('form').addEventListener('submit', async (event) => {
  event.preventDefault();
  const form = event.currentTarget;
  const data = Object.fromEntries([...new FormData(form)].map(([key, value]) => [key, value.trim()]));
  const blank = ['name', 'details'].find((key) => !data[key]);
  if (blank) { form.elements[blank].value = ''; form.reportValidity(); return; }
  if (!CONTACT_ENDPOINT) { await openMail(data); return; }

  const button = form.querySelector('button');
  button.disabled = true;
  say('sending');
  try {
    const response = await fetch(CONTACT_ENDPOINT, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
    if (!response.ok) throw new Error(String(response.status));
    form.reset();
    say('sent');
  } catch {
    say('fail');
  } finally {
    button.disabled = false;
  }
});

/* 시작 */
/* 옛 주소에서 /index.html로 들어온 경우: 주소창을 정리하고, 기기에 남은 옛 이동 기억을 새 페이지로 덮음 */
if (location.pathname === '/index.html') {
  history.replaceState(null, '', `/${location.search}${location.hash}`);
  fetch('/', { cache: 'reload' }).catch(() => {});
}
const asked = new URLSearchParams(location.search).get('lang') || store.get('lang');
setLang(asked === 'en' ? 'en' : 'ko');
setDark(store.get('theme') === 'dark');
measure();
place();
openFromHash();
/* 글꼴과 그림이 다 온 뒤 한 번 더 맞춤. 그 전에 손을 댔으면 그대로 둠 */
let touched = false;
['wheel', 'touchstart', 'keydown', 'pointerdown'].forEach((name) => addEventListener(name, () => { touched = true; }, { once: true, passive: true }));
addEventListener('load', () => setTimeout(() => { if (!touched) openFromHash(); }));

/* 게임 썸네일은 Jubo Games 페이지를 따라감. 그쪽 그림이 바뀌면 여기도 바뀌고, 못 읽으면 index.html에 적힌 그림을 그대로 씀 */
const GAMES = 'https://kimjubo.github.io/jubo-tools/games/';
fetch(GAMES).then((answer) => (answer.ok ? answer.text() : '')).then((html) => {
  const full = (address) => new URL(address, GAMES).href;
  new DOMParser().parseFromString(html, 'text/html').querySelectorAll('a.cover[href]').forEach((cover) => {
    const image = cover.querySelector('img[src]');
    const mine = image && [...document.querySelectorAll('#games a.game')].find((game) => game.href === full(cover.getAttribute('href')));
    if (!mine) return;
    const src = full(image.getAttribute('src'));
    const shown = mine.querySelector('img');
    if (shown.src === src) return;
    shown.src = src;
    if (mine.getAttribute('aria-pressed') === 'true') pick(mine.closest('li'));
  });
}).catch(() => {});
