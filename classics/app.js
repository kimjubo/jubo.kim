{
const $ = id => document.getElementById(id)
const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`)
const plain = s => s.replace(/\[([^|\]]+)\|[^\]]+\]/g, '$1')
const CHEV = '<svg viewBox="0 0 16 16"><path d="m6 3 5 5-5 5"/></svg>'
const CROSS = '<svg viewBox="0 0 16 16"><path d="M3 3l10 10M13 3 3 13"/></svg>'
const KEY = 'easy-classics'
const phone = matchMedia('(max-width:640px)')

let books = []
const full = {} // 전문은 책을 펼칠 때 하나씩 받는다
const load = b => full[b.id] ||= fetch(`full/${b.id}.json`).then(r => { if (!r.ok) throw r.status; return r.json() }).then(d => b.text = d).catch(() => { delete full[b.id] })
// 탭, 책갈피, 읽은 책은 이름으로 기억한다. 책 차례가 바뀌어도 어긋나지 않게.
let st = { tabs: [], cur: '', marks: [], read: [], open: ['동양고전', '동양고전/유교 경전', '서양고전'], fs: 17, seg: 'books', list: true, short: [], at: {} }
try { st = { ...st, ...JSON.parse(localStorage.getItem(KEY) || '{}') } } catch {}
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(st)) } catch {} }
const get = t => books.find(b => b.t === t)
const toggle = (list, v) => list.includes(v) ? list.filter(x => x !== v) : [...list, v]

/* 목록 */
const bookRow = (b, d) => `<button class="row book${st.read.includes(b.t) ? ' read' : ''}" style="--d:${d}" data-book="${esc(b.t)}"${b.t === st.cur ? ' aria-current="page"' : ''}><span>${esc(b.t)}</span>${st.read.includes(b.t) ? '<small>읽음</small>' : b.full ? `<small>${b.part ? '일부' : '전문'}</small>` : ''}</button>`
function dirRow(path, d, n) {
  return `<button class="row" style="--d:${d}" data-dir="${esc(path)}" aria-expanded="${st.seg === 'full' || st.open.includes(path)}">${CHEV}<span>${esc(path.split('/').pop())}</span><small>${n}</small></button>`
}
const words = b => (b.text || b.body).filter(l => !l.startsWith('## ')).map(plain).join(' ')
function snippet(b, q) {
  const text = words(b), i = text.toLowerCase().indexOf(q)
  if (i < 0) return esc(b.by)
  const s = Math.max(0, i - 14)
  return (s ? '…' : '') + esc(text.slice(s, i)) + '<mark>' + esc(text.slice(i, i + q.length)) + '</mark>' + esc(text.slice(i + q.length, i + q.length + 40)) + '…'
}
function tree() {
  const q = $('find').value.trim().toLowerCase()
  document.querySelectorAll('[data-seg]').forEach(b => b.setAttribute('aria-selected', b.dataset.seg === st.seg))
  const pool = st.seg === 'marks' ? books.filter(b => st.marks.includes(b.t)) : st.seg === 'full' ? books.filter(b => b.full) : books
  let h = ''
  if (q) {
    const rank = b => b.t.toLowerCase().includes(q) ? 0 : b.by.toLowerCase().includes(q) ? 1 : words(b).toLowerCase().includes(q) ? 2 : 3
    const hits = pool.map(b => [rank(b), b]).filter(x => x[0] < 3).sort((a, b) => a[0] - b[0])
    const wait = q.length > 1 ? pool.filter(b => b.full && !b.text) : []
    if (wait.length) Promise.all(wait.map(load)).then(() => { if ($('find').value.trim().toLowerCase() === q && wait.some(b => b.text)) tree() })
    h = hits.map(([, b]) => `<button class="hit" data-book="${esc(b.t)}" data-q="${esc(q)}">${esc(b.t)}<small>${snippet(b, q)}</small></button>`).join('') || '<p class="none">찾는 말이 없다</p>'
  } else if (st.seg === 'marks') {
    h = pool.map(b => bookRow(b, 0)).join('') || '<p class="none">본문 오른쪽 위 책갈피 단추를 누르면 여기에 모인다</p>'
  } else {
    for (const top of new Set(pool.map(b => b.dir.split('/')[0]))) {
      const mine = pool.filter(b => b.dir.startsWith(top + '/'))
      h += dirRow(top, 0, mine.length)
      if (st.seg === 'full' || st.open.includes(top)) for (const dir of new Set(mine.map(b => b.dir))) {
        const list = mine.filter(b => b.dir === dir)
        h += dirRow(dir, 1, list.length)
        if (st.seg === 'full' || st.open.includes(dir)) h += list.map(b => bookRow(b, 2)).join('')
      }
    }
  }
  $('tree').innerHTML = h
}

/* 본문 */
const inline = s => esc(s).replace(/\[([^|\]]+)\|([^\]]+)\]/g, '<span class="g" role="button" tabindex="0" aria-expanded="false" data-g="$2">$1</span>').replace(/ \/ /g, '<br>')
const isFull = b => b.full && !st.short.includes(b.t)
function page() {
  const b = get(st.cur), i = books.indexOf(b)
  $('tabs').innerHTML = st.tabs.map(t => `<div class="tab${t === st.cur ? ' on' : ''}"><button class="name" data-book="${esc(t)}">${esc(t)}</button><button class="x" data-close="${esc(t)}" aria-label="${esc(t)} 닫기">${CROSS}</button></div>`).join('')
  const on = document.querySelector('.tab.on')
  if (on) $('tabs').scrollLeft = on.offsetLeft - $('tabs').offsetLeft - 40
  $('prev').disabled = !b || i === 0
  $('next').disabled = !b || i === books.length - 1
  $('mark').disabled = !b
  $('mark').setAttribute('aria-pressed', !!b && st.marks.includes(b.t))
  $('crumb').textContent = b ? b.dir.replace('/', ' / ') : ''
  $('stat').textContent = `읽은 책 ${st.read.filter(get).length} / ${books.length}`
  $('toc').hidden = true
  if (!b) { $('page').innerHTML = '<p class="empty">왼쪽에서 책을 고르면 여기에 펼쳐진다</p>'; return }
  const pv = books[i - 1], nx = books[i + 1]
  const whole = isFull(b), body = whole ? b.text : b.body
  const heads = whole && body ? body.filter(l => l.startsWith('## ')) : []
  $('toc').hidden = heads.length < 2
  $('toc').innerHTML = '<option value="">차례</option>' + heads.map((h, n) => `<option value="${n}">${esc(h.slice(3))}</option>`).join('')
  let n = 0
  $('page').innerHTML = `<h1>${esc(b.t)}</h1><p class="by">${esc(b.by)}, ${esc(b.at)}</p><p class="lead">${esc(b.lead)}</p>`
    + (b.full ? `<div class="mode" role="group" aria-label="보기"><button data-mode="full" aria-pressed="${whole}">${b.part ? '남은 원문' : '전문'}</button><button data-mode="short" aria-pressed="${!whole}">먼저 훑기</button>${b.src ? `<span>${esc(b.src)}</span>` : ''}</div>` : '<p class="note">핵심만 간추린 글이다. 전문은 아직 없다.</p>')
    + (body ? body.map(l => l.startsWith('## ') ? `<h2 id="h${n++}">${esc(l.slice(3))}</h2>` : `<p>${inline(l)}</p>`).join('') : '<p class="wait">전문을 펼치는 중</p>')
    + '<div class="turn">' + (pv ? `<button data-book="${esc(pv.t)}"><small>앞 책</small>${esc(pv.t)}</button>` : '') + (nx ? `<button class="r" data-book="${esc(nx.t)}"><small>다음 책</small>${esc(nx.t)}</button>` : '') + '</div>'
}
// 읽던 자리: 화면 맨 위에 걸린 문단 번호
const spot = () => { const top = $('scroll').getBoundingClientRect().top, ps = [...$('page').querySelectorAll(':scope>p,:scope>h2')]; const i = ps.findIndex(p => p.getBoundingClientRect().bottom > top + 8); return $('scroll').scrollTop < 60 ? 0 : i }
function seek(b, q) {
  const ps = [...$('page').querySelectorAll(':scope>p,:scope>h2')]
  const el = q ? ps.slice(2).find(p => p.textContent.toLowerCase().includes(q)) : ps[st.at[b.t + (isFull(b) ? '' : '|')]]
  if (el) el.scrollIntoView({ block: q ? 'center' : 'start' }); else $('scroll').scrollTop = 0
  if (el && q) { el.classList.add('found'); setTimeout(() => el.classList.remove('found'), 2500) }
}
let busy = false
function open(b, q) {
  busy = true
  page(); seek(b, q)
  if (isFull(b) && !b.text) load(b).then(() => { if (st.cur !== b.t) return; if (b.text) { page(); seek(b, q); busy = false } else $('page').querySelector('.wait').textContent = '전문을 불러오지 못했다. 책을 다시 눌러 봐라.' })
  else busy = false
}
function go(t, fromHash, q) {
  const b = get(t)
  if (!b) return
  st.cur = t
  if (!st.tabs.includes(t)) st.tabs.push(t)
  for (const p of [b.dir.split('/')[0], b.dir]) if (!st.open.includes(p)) st.open.push(p)
  if (q && isFull(b) && b.text && !words(b).toLowerCase().includes(q)) q = ''
  open(b, q); tree(); save()
  document.body.classList.remove('drawer')
  const row = $('tree').querySelector('[aria-current]')
  if (row) row.scrollIntoView({ block: 'nearest' })
  if (!fromHash) location.hash = b.id
  ended()
}
function ended() {
  const s = $('scroll'), b = get(st.cur)
  if (busy || !b || (isFull(b) && !b.text) || st.read.includes(st.cur) || s.scrollTop < 40 || s.scrollTop + s.clientHeight < s.scrollHeight - 120) return
  st.read.push(st.cur); save(); tree()
  $('stat').textContent = `읽은 책 ${st.read.filter(get).length} / ${books.length}`
}

/* 말풍선 */
function shut() {
  const p = $('pop')
  if (p) p.remove()
  document.querySelectorAll('.g[aria-expanded=true]').forEach(g => g.setAttribute('aria-expanded', 'false'))
}
function bubble(g, x, y) {
  const was = g.getAttribute('aria-expanded') === 'true'
  shut()
  if (was) return
  g.setAttribute('aria-expanded', 'true')
  const pop = document.createElement('div'), art = $('page')
  pop.id = 'pop'; pop.setAttribute('role', 'status'); pop.textContent = g.dataset.g
  art.append(pop)
  // 밑줄이 두 줄에 걸치면 누른 줄에 말풍선을 단다
  const rects = [...g.getClientRects()]
  const r = rects.find(r => y >= r.top - 4 && y <= r.bottom + 4 && x >= r.left - 4 && x <= r.right + 4) || rects[0]
  const a = art.getBoundingClientRect(), view = $('scroll').getBoundingClientRect()
  const w = pop.offsetWidth, h = pop.offsetHeight, mid = r.left + r.width / 2 - a.left
  const left = Math.max(12, Math.min(mid - w / 2, a.width - w - 12))
  const up = r.top - view.top > h + 16
  pop.className = up ? 'up' : 'down'
  pop.style.left = left + 'px'
  pop.style.top = (up ? r.top - a.top - h - 11 : r.bottom - a.top + 11) + 'px'
  pop.style.setProperty('--a', Math.max(18, Math.min(mid - left, w - 18)) + 'px')
  if (!up && r.bottom + h + 20 > view.bottom) $('scroll').scrollBy(0, r.bottom + h + 20 - view.bottom)
}

/* 누르기 */
document.addEventListener('click', e => {
  const g = e.target.closest('.g')
  if (g) return bubble(g, e.clientX, e.clientY)
  if (!e.target.closest('#pop')) shut()
  const b = e.target.closest('button')
  if (!b) return
  const d = b.dataset
  if (d.book) go(d.book, false, d.q)
  else if (d.mode) { const b = get(st.cur); st.short = st.short.filter(x => x !== b.t); if (d.mode === 'short') st.short.push(b.t); save(); open(b) }
  else if (d.dir) { st.open = toggle(st.open, d.dir); tree(); save(); [...document.querySelectorAll('[data-dir]')].find(x => x.dataset.dir === d.dir)?.focus() }
  else if (d.seg) { st.seg = d.seg; tree(); save() }
  else if (d.close) {
    const i = st.tabs.indexOf(d.close)
    st.tabs.splice(i, 1)
    if (d.close !== st.cur) { b.parentNode.remove(); save() }
    else if (st.tabs.length) go(st.tabs[Math.min(i, st.tabs.length - 1)])
    else { st.cur = ''; page(); tree(); save() }
  }
})
document.addEventListener('keydown', e => {
  if (e.key === 'Escape') { shut(); document.body.classList.remove('drawer') }
  const g = e.target.closest?.('.g')
  if (g && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); bubble(g, -1, -1) }
})
const step = n => { const b = books[books.indexOf(get(st.cur)) + n]; if (b) go(b.t) }
$('prev').onclick = () => step(-1)
$('next').onclick = () => step(1)
$('mark').onclick = () => { st.marks = toggle(st.marks, st.cur); $('mark').setAttribute('aria-pressed', st.marks.includes(st.cur)); tree(); save() }
const size = n => { st.fs = Math.max(15, Math.min(25, st.fs + n)); document.documentElement.style.setProperty('--fs', st.fs + 'px'); shut(); save() }
$('small').onclick = () => size(-2)
$('large').onclick = () => size(2)
const list = on => { if (phone.matches) document.body.classList.toggle('drawer', on); else { st.list = on; document.body.classList.toggle('nolist', !on); save() } }
$('hide').onclick = () => list(false)
$('show').onclick = () => list(true)
$('shade').onclick = () => list(false)
$('find').oninput = tree
let timer
$('scroll').addEventListener('scroll', () => {
  ended(); clearTimeout(timer)
  timer = setTimeout(() => { const b = get(st.cur); if (!b || busy) return; st.at[b.t + (isFull(b) ? '' : '|')] = spot(); save() }, 250)
}, { passive: true })
$('toc').onchange = e => { const h = $('h' + e.target.value); if (h) h.scrollIntoView(); e.target.value = '' }
addEventListener('resize', shut)
addEventListener('hashchange', () => { const b = books.find(b => '#' + b.id === location.hash); if (b && b.t !== st.cur) go(b.t, true) })

/* 펼치기 */
size(0)
document.body.classList.toggle('nolist', !st.list)
const hot = window.claude?.hot
hot?.snapshot(() => ({ q: $('find').value }))
fetch('books.json').then(r => { if (!r.ok) throw r.status; return r.json() }).then(d => {
  books = d
  st.tabs = st.tabs.filter(get)
  const first = books.find(b => '#' + b.id === location.hash) || get(st.cur) || (st.read.length ? null : books[0])
  const back = h => { if (h?.q) { $('find').value = h.q; tree() } }
  if (first) go(first.t, true); else { page(); tree() }
  hot?.ready ? hot.ready(back) : back(hot?.data)
}).catch(() => { $('page').innerHTML = '<p class="empty">책을 불러오지 못했다. 새로고침해 봐라.</p>' })
}
