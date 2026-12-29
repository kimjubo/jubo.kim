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

/* 포트폴리오 메뉴: 고른 분류를 펼치고 이동 */
const menu = document.querySelector('.menu');
function openFromHash(event) {
  const behavior = event ? 'auto' : 'instant'; // 처음 열 때 부드럽게 내려가면 도중에 끊겨서 바로 감
  const target = location.hash.length > 1 && $(location.hash.slice(1));
  const fold = target && target.closest('.fold > details');
  if (!fold) return;
  if (fold.hidden) { $('work').scrollIntoView({ behavior }); return; } // 자료 준비 중이라 숨긴 칸
  fold.open = true;
  target.scrollIntoView({ behavior, block: target === fold ? 'start' : 'center' });
}
/* 칸을 펼치면 주소창도 그 칸의 주소로 바뀜 */
document.querySelectorAll('.fold > details > summary').forEach((summary) => summary.addEventListener('click', () => {
  const fold = summary.parentElement;
  if (!fold.open) history.replaceState(null, '', `#${fold.id}`);
}));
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

/* 작품 크게 보기 */
const viewer = $('viewer');
document.querySelectorAll('.shot').forEach((shot) => shot.addEventListener('click', (event) => {
  if (event.ctrlKey || event.metaKey || event.shiftKey) return;
  event.preventDefault();
  const caption = shot.querySelector(`span [lang=${root.lang}]`).textContent;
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
    if (shown.src !== src) shown.src = src;
  });
}).catch(() => {});
