/* Phòng học · Studio
   Tiếng Trung (chính) + TOEIC. Tiến độ, ghi chép, lỗi sai lưu ngay trên máy (localStorage), có nút sao lưu.
   Phương pháp: gợi nhớ chủ động, lặp lại ngắt quãng, xen kẽ dạng bài, mã hoá kép (màu thanh điệu + hình chữ),
   tự tạo mẹo nhớ, nói đuổi (shadowing), điểm danh bằng dấu son mỗi ngày. */
(() => {
'use strict';
const D = window.HOC_DATA;
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = t => String(t == null ? '' : t).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const pad = n => String(n).padStart(2, '0');
const dstr = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const TODAY = () => dstr(new Date());
const DAY = 864e5;
const WD = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'];
const WDL = ['Chủ nhật', 'Thứ 2', 'Thứ 3', 'Thứ 4', 'Thứ 5', 'Thứ 6', 'Thứ 7'];

/* ===================== lưu trữ ===================== */
const KEY = 'hoc-v1';
const defaults = () => ({ cards: {}, log: {}, notes: {}, mnemo: {}, errors: [], p5: {}, shadow: {}, timer: null,
  settings: { newPerDay: 12, goal: 60, unlock: 0, tired: {} } });
let S = (() => { try { const s = JSON.parse(localStorage.getItem(KEY)); if (s) { const d = defaults(); return Object.assign(d, s, { settings: Object.assign(d.settings, s.settings || {}) }); } } catch (e) {} return defaults(); })();
let saveT = 0;
function save(){ clearTimeout(saveT); saveT = setTimeout(() => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { toast('Không lưu được: bộ nhớ trình duyệt đã đầy. Hãy vào Sổ tay → Sao lưu.'); } }, 120); }
function day(d = TODAY()){ return S.log[d] || (S.log[d] = { xp: 0, rev: 0, neu: 0, drill: 0, speak: 0, note: 0, p5: 0, min: 0, stamp: false }); }
function addXP(n, field){ const g = day(); g.xp += n; if (field) g[field] = (g[field] || 0) + 1; save(); paintTop(); }

/* ===================== chỉ mục ===================== */
const W = {}; D.words.forEach(w => { W[w.id] = w; });
const C = {}; D.chars.forEach(c => { C[c.c] = c; });
const WH = {}; D.words.forEach(w => { if (!WH[w.h]) WH[w.h] = w; });
const T = {}; D.colloc.forEach(t => { T[t.id] = t; });
const SEN_BY_L = {}; D.sentences.forEach(s => { (SEN_BY_L[s.l] = SEN_BY_L[s.l] || []).push(s); });
const LESSONS = D.grammar.map(g => g.l);
const PAL = ['sky', 'lilac', 'peach', 'mint', 'rose', 'butter'];
const palOf = n => PAL[(n - 1) % PAL.length];

/* ===================== lịch & bài hiện tại ===================== */
const schedOn = d => D.sched.filter(r => r.d === d);
function lessonOfRow(r){
  if (!r || !r.k.startsWith('Tiếng Trung')) return null;
  const t = r.t;
  if (/Ngữ âm/.test(t)) return 0;
  const m = t.match(/^HSK1 · Bài (\d+)/); if (m) return +m[1];
  if (/Ôn tập bài 1–7/.test(t)) return 7;
  if (/^HSK1/.test(t)) return 15;
  return 15;                                         // HSK2/HSK3: kho HSK1 đã mở hết
}
function currentLesson(){
  const t = TODAY(); let cur = 0;
  for (const r of D.sched) { if (r.d > t) break; const n = lessonOfRow(r); if (n != null) cur = Math.max(cur, n); }
  return cur;
}
const unlocked = () => Math.min(15, Math.max(currentLesson(), S.settings.unlock || 0));
const schedStart = D.sched[0] && D.sched[0].d;

/* ===================== thanh điệu, hiển thị ===================== */
const hanHTML = (text, tn) => [...text].map((ch, i) => `<span class="t${(tn && tn[i]) || 5}">${esc(ch)}</span>`).join('');
const pyHTML = s => s.map(([x, t]) => `<span class="t${t}">${esc(x)}</span>`).join(' ');
function rubyHTML(toks, showPy = true){
  return toks.map(k => {
    if (!k.s) return esc(k.t);
    const chs = [...k.t];
    return chs.map((ch, i) => {
      const s = k.s.length === chs.length ? k.s[i] : (i === 0 ? [k.p, k.tn[0]] : ['', k.tn[i] || 5]);
      return showPy ? `<ruby class="t${s[1]}">${esc(ch)}<rt>${esc(s[0])}</rt></ruby>` : `<span class="t${s[1]}">${esc(ch)}</span>`;
    }).join('');
  }).join('');
}
const exampleFor = w => D.sentences.find(s => s.l >= w.l && s.toks.some(k => k.t === w.h)) || D.sentences.find(s => s.zh.includes(w.h));
const stripPunct = s => s.replace(/[\s，。！？、,.!?：:；;“”"'…—-]/g, '');
const noTone = s => s.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/ü/g, 'v').replace(/[đĐ]/g, 'd').toLowerCase();
const viHit = (text, q) => noTone(text).includes(q);
const hvHit = (hv, q) => noTone(hv).split(/[\s|,]+/).includes(q);

/* ===================== giọng đọc ===================== */
let voices = [];
function loadVoices(){ try { voices = speechSynthesis.getVoices(); } catch (e) {} }
if ('speechSynthesis' in window){ loadVoices(); speechSynthesis.onvoiceschanged = loadVoices; }
function speak(text, lang = 'zh-CN', rate = 0.85){
  if (!('speechSynthesis' in window)) { toast('Máy chưa có giọng đọc.'); return; }
  speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text);
  u.lang = lang; u.rate = rate;
  const v = voices.find(x => x.lang === lang) || voices.find(x => x.lang && x.lang.startsWith(lang.slice(0, 2)));
  if (v) u.voice = v;
  speechSynthesis.speak(u);
}

/* ===================== tiện ích giao diện ===================== */
let toastT = 0;
function toast(msg, ms = 3200){ const t = $('#toast'); t.textContent = msg; t.hidden = false; clearTimeout(toastT); toastT = setTimeout(() => { t.hidden = true; }, ms); }
async function copyText(t){ try { await navigator.clipboard.writeText(t); return true; } catch (e) { const a = document.createElement('textarea'); a.value = t; document.body.appendChild(a); a.select(); let ok = false; try { ok = document.execCommand('copy'); } catch (er) {} a.remove(); return ok; } }
async function toClaude(text){ const ok = await copyText(text); window.open('https://claude.ai/new', '_blank', 'noopener'); toast(ok ? 'Đã chép bài làm. Dán (Ctrl+V) vào khung chat Claude vừa mở.' : 'Không chép tự động được — hãy bôi đen và chép tay.', 5200); }
function beep(){ try { const a = new (window.AudioContext || window.webkitAudioContext)(); [0, .18, .36].forEach(t => { const o = a.createOscillator(), g = a.createGain(); o.frequency.value = 880; o.connect(g); g.connect(a.destination); g.gain.setValueAtTime(.12, a.currentTime + t); g.gain.exponentialRampToValueAtTime(.0001, a.currentTime + t + .16); o.start(a.currentTime + t); o.stop(a.currentTime + t + .17); }); } catch (e) {} }
function closeLayer(){ $('#layer').innerHTML = ''; layerKeys = null; }
let layerKeys = null;

/* ===================== lặp lại ngắt quãng ===================== */
// trạng thái thẻ: { due (ms), ivl (ngày, 0 = đang học), ease, reps, lapses, step }
const STEPS = [60e3, 10 * 60e3];
function nextDay4h(days){ const d = new Date(); d.setHours(4, 0, 0, 0); return d.getTime() + Math.max(1, Math.round(days)) * DAY; }
function rate(id, q){
  const now = Date.now();
  const c = S.cards[id] || { due: now, ivl: 0, ease: 2.5, reps: 0, lapses: 0, step: 0 };
  if (c.ivl === 0){
    if (q === 1){ c.step = 0; c.due = now + STEPS[0]; }
    else if (q === 2){ c.due = now + STEPS[Math.min(c.step, STEPS.length - 1)] * 1.5; }
    else if (q === 3){ c.step++; if (c.step >= STEPS.length){ c.ivl = 1; c.due = nextDay4h(1); } else c.due = now + STEPS[c.step]; }
    else { c.ivl = 4; c.due = nextDay4h(4); }
  } else {
    if (q === 1){ c.lapses++; c.ease = Math.max(1.3, c.ease - .2); c.ivl = 0; c.step = 1; c.due = now + STEPS[1]; c.relearn = Math.max(1, Math.round((c.lastIvl || 1) * .3)); }
    else {
      const base = c.ivl;
      let ivl = q === 2 ? base * 1.2 : q === 3 ? base * c.ease : base * c.ease * 1.35;
      if (q === 2) c.ease = Math.max(1.3, c.ease - .15); if (q === 4) c.ease += .15;
      ivl = Math.max(base + 1, ivl) * (0.95 + Math.random() * 0.1);
      c.ivl = Math.min(365, Math.round(ivl)); c.due = nextDay4h(c.ivl);
    }
  }
  if (c.ivl === 0 && q >= 3 && c.relearn && c.step >= STEPS.length){ c.ivl = c.relearn; c.due = nextDay4h(c.relearn); delete c.relearn; }
  c.lastIvl = c.ivl || c.lastIvl; c.reps++; c.last = now;
  S.cards[id] = c; save();
}
const cardWord = id => W[id.slice(2)];
function cardUnlocked(id){
  const t = id[0];
  if (t === 't' || t === 'b') return true;
  if (t === 'x') return !!XV[id];
  if (t === 'k') { const kw = KW[id.slice(2)]; return !!kw && kw.u <= koUnitNow(); }
  if (t === 'w') { const ch = C[id.slice(2)]; return ch && ch.l <= unlocked(); }
  const w = cardWord(id); return w && w.l <= unlocked();
}
function dueCards(filter){
  const now = Date.now();
  return Object.entries(S.cards).filter(([id, c]) => c.due <= now && cardUnlocked(id) && (!filter || filter(id))).sort((a, b) => a[1].due - b[1].due).map(([id]) => id);
}
function newCandidates(filter){
  const out = [], U = unlocked();
  for (const w of D.words){
    if (w.l > U) break;
    const r = S.cards['r:' + w.id];
    if (!r) out.push('r:' + w.id);
    else if (r.reps >= 2){
      if (!S.cards['p:' + w.id]) out.push('p:' + w.id);
      if (!S.cards['l:' + w.id] && w.l >= 1) out.push('l:' + w.id);
    }
  }
  for (const ch of D.chars){
    if (ch.l > U) continue;
    if (S.cards['w:' + ch.c]) continue;
    const w = D.words.find(x => x.h.includes(ch.c));
    if (w && S.cards['r:' + w.id] && S.cards['r:' + w.id].reps >= 1) out.push('w:' + ch.c);
  }
  RADS.forEach((r, i) => { if (!S.cards['b:' + i]) out.push('b:' + i); });
  out.push(...koCands());
  (S.themeQ || []).forEach(id => { if (!S.cards[id] && XV[id]) out.push(id); });
  return filter ? out.filter(filter) : out;
}
const newLeftToday = () => Math.max(0, S.settings.newPerDay - (day().neu || 0));
const zhFilter = id => id[0] !== 't' && id[0] !== 'k' && id[0] !== 'x';
const koFilter = id => id[0] === 'k';
const enFilter = id => id[0] === 't';
function buildQueue({ filter = zhFilter, cap = 40, newCap = null, onlyIds = null } = {}){
  if (onlyIds) return onlyIds.slice(0, cap);
  const due = dueCards(filter);
  const nc = newCap == null ? newLeftToday() : newCap;
  // thẻ mới: ưu tiên nhận diện trước, rồi gõ chữ / nghe / viết — xen kẽ cho não không quen một dạng
  let fresh = newCandidates(filter);
  const byType = {}; fresh.forEach(id => { (byType[id[0]] = byType[id[0]] || []).push(id); });
  const mix = []; let k = 0;
  while (mix.length < nc && Object.values(byType).some(a => a.length)){ const keys = Object.keys(byType).filter(t => byType[t].length); const t = keys[k++ % keys.length]; mix.push(byType[t].shift()); }
  const q = [];
  let i = 0, j = 0;
  while ((i < due.length || j < mix.length) && q.length < cap){
    for (let n = 0; n < 3 && i < due.length && q.length < cap; n++) q.push(due[i++]);
    if (j < mix.length && q.length < cap) q.push(mix[j++]);
  }
  return q;
}
function logError(kind, ref, q, a, right){
  S.errors.unshift({ t: Date.now(), kind, ref, q, a, right });
  if (S.errors.length > 600) S.errors.length = 600;
  save();
}

/* ===================== thanh trên ===================== */
function streak(){
  let n = 0; const d = new Date();
  for (let k = 0; k < 400; k++){
    const ds = dstr(d); const rows = schedOn(ds).filter(r => r.k !== 'Nghỉ Tết');
    const g = S.log[ds]; const active = g && (g.stamp || g.xp >= 20);
    if (active) n++;
    else if (rows.length && ds !== TODAY()) break;
    d.setDate(d.getDate() - 1);
    if (ds < '2026-11-01') break;
  }
  return n;
}
const focus = () => S.settings.focus || ([2, 4].includes(new Date().getDay()) ? 'en' : 'zh');
function monthXP(){ const m = TODAY().slice(0, 7); return Object.entries(S.log).filter(([d]) => d.startsWith(m)).reduce((a, [, g]) => a + (g.xp || 0), 0); }
function nextTaskHref(){ const p = buildPlan(); const t = p.find(x => !x.ok && x.href); return t ? t.href : '#/on'; }
function topHTML(full){
  const now = new Date(); const g = day();
  const monday = new Date(now); monday.setDate(now.getDate() - ((now.getDay() + 6) % 7));
  let week = '';
  for (let i = 0; i < 7; i++){
    const d = new Date(monday); d.setDate(monday.getDate() + i); const ds = dstr(d);
    const lg = S.log[ds]; const done = lg && lg.stamp; const isT = ds === TODAY();
    const off = DAY_BY[ds] ? !!DAY_BY[ds].off : !schedOn(ds).length;
    week += `<span class="${done ? 'done' : ''} ${isT ? 'today' : ''} ${off && !done && !isT ? 'off' : ''}" title="${WDL[d.getDay()]} ${d.getDate()}/${d.getMonth() + 1}">${WD[d.getDay()]}<i>${done ? '到' : d.getDate()}</i></span>`;
  }
  const pct = Math.min(1, g.xp / S.settings.goal); const R = 27, L = 2 * Math.PI * R;
  const bar1 = `<div class="bar1">
      <div class="datebox">${WDL[now.getDay()]}<br>${pad(now.getDate())}/${pad(now.getMonth() + 1)}</div>
      <div class="fire" title="Chuỗi ngày học liên tiếp"><span class="fl">火</span><span class="n">${streak()}<small>ngày lửa</small></span><div class="wk">${week}</div></div>
      <span class="grow"></span>
      <div class="xp" title="Điểm hôm nay / mục tiêu ${S.settings.goal}"><svg viewBox="0 0 60 60" aria-hidden="true"><circle cx="30" cy="30" r="${R}" fill="none" stroke="#eadfcb" stroke-width="5"/><circle cx="30" cy="30" r="${R}" fill="none" stroke="var(--fire)" stroke-width="5" stroke-linecap="round" stroke-dasharray="${L}" stroke-dashoffset="${L * (1 - pct)}" transform="rotate(-90 30 30)"/></svg><span>${g.xp}/${S.settings.goal}<br>XP</span></div>
      <button class="stamp ${g.stamp ? 'done' : ''}" id="stampBtn" ${g.stamp ? 'disabled' : ''}><span class="s">到</span>${g.stamp ? 'Đã điểm danh' : 'Điểm danh'}</button>
    </div>`;
  if (!full) return `<div class="hello ptop">${bar1}</div>`;
  const h = now.getHours();
  const hi = h < 11 ? 'Chào buổi sáng, Vy.' : h < 13 ? 'Nghỉ trưa rồi, Vy.' : h < 18 ? 'Chào Vy, chiều nay thế nào?' : 'Chào Vy, học tiếp nhé.';
  const rows = schedOn(TODAY());
  const evening = rows.filter(r => !r.k.startsWith('Cuối'));
  const dd = DAY_BY[TODAY()];
  const sub = dd && !dd.off ? 'Tối nay: ' + LANGS.filter(([l]) => dd[l]).map(([l, , n]) => `${n} ${lessonDone(TODAY(), l) ? '✓' : ''}`.trim()).join(' · ') + (dd.zh ? ' — ' + dd.zh.t : '') : (dd && dd.off ? dd.off + ' — nghỉ cho đã!' : 'Hôm nay nghỉ — ôn 5 phút để giữ lửa.');
  return `<div class="hello">${bar1}
    <div class="row2"><div><h1>${hi}</h1><div class="sub">${esc(sub)}</div></div>
      <a class="btn ghost" href="#/ngay">Bài hôm nay</a>
      <a class="btn" href="${nextTaskHref()}" id="goNext">Học tiếp</a></div></div>`;
}
function paintTop(){ const t = $('.hello'); if (t) { t.outerHTML = topHTML(!t.classList.contains('ptop')); bindTop(); } renderMe(); }
function bindTop(){
  const b = $('#stampBtn'); if (!b || b.disabled) return;
  b.onclick = () => {
    const g = day(); g.stamp = true; g.xp += 10; save();
    paintTop(); const nb = $('#stampBtn'); if (nb) nb.classList.add('press');
    const dd = DAY_BY[TODAY()];
    toast(dd && !dd.off ? `Đã điểm danh. Tối nay học ${LANGS.filter(([l]) => dd[l]).map(([, , n]) => n).join(', ')}.` : 'Đã điểm danh. Hôm nay nghỉ — ôn 5 phút là đủ giữ lửa.', 4200);
    if (route().name === 'home') render();
  };
}
function renderMe(){
  const el = $('#me'); if (!el) return;
  el.innerHTML = `<div class="who"><span class="av">薇</span><div><b>Vy</b><small>HSK · TOPIK · TOEIC</small></div></div>
    <div class="two"><div><b>${streak()}</b>ngày lửa</div><div><b>${monthXP()}</b>XP tháng này</div></div>
    <a class="back" href="../">← Về Studio</a>`;
}

/* ===================== đồng hồ học ===================== */
let tick = 0;
function startTimer(label, minutes){
  S.timer = { label, end: Date.now() + minutes * 60e3, min: minutes }; save(); paintTimer();
  if ('Notification' in window && Notification.permission === 'default') Notification.requestPermission();
}
function paintTimer(){
  const el = $('#timer'); clearInterval(tick);
  if (!S.timer){ el.hidden = true; return; }
  el.hidden = false;
  const upd = () => {
    const left = S.timer.end - Date.now();
    if (left <= 0){
      const t = S.timer; S.timer = null; day().min += t.min; addXP(5); save(); el.hidden = true; clearInterval(tick); beep();
      toast(`Hết giờ: ${t.label}. Nghỉ 5 phút rồi sang phần tiếp theo.`, 6000);
      try { if (Notification.permission === 'granted') new Notification('Phòng học', { body: 'Hết giờ: ' + t.label }); } catch (e) {}
      if (route().name === 'home') render();
      return;
    }
    const m = Math.floor(left / 60e3), s = Math.floor(left % 60e3 / 1e3);
    el.innerHTML = `<div><small>${esc(S.timer.label)}</small><b>${pad(m)}:${pad(s)}</b></div><button class="btn small ghost" id="tStop">Dừng</button>`;
    $('#tStop').onclick = () => { S.timer = null; save(); paintTimer(); };
  };
  upd(); tick = setInterval(upd, 1000);
}

/* ===================== định tuyến ===================== */
function route(){
  const h = location.hash.replace(/^#\/?/, '');
  const [name, arg] = h.split('/');
  return { name: name || 'home', arg: arg ? decodeURIComponent(arg) : null };
}
function setNav(name){ $$('#nav a').forEach(a => a.classList.toggle('on', a.dataset.r === name || (name === 'home' && a.dataset.r === 'home'))); }
let session = null;
function render(){
  const r = route(); setNav(r.name);
  const main = $('#main');
  if (r.name !== 'on') session = null;
  const views = { home: vHome, on: vReview, chu: vChars, cau: vSentences, noi: vSpeak, toeic: vToeic, 'lo-trinh': vPath, so: vNotes, video: vVideo, tra: vTra, thi: vThi, 'nhap-mon': vNhapMon, ngay: vDay, han: vHan, de: vDe, luyen: vLuyen, ...(window.HOC_VIEWS || {}) };
  (views[r.name] || vHome)(main, r.arg);
  bindTop(); renderMe();
  main.focus({ preventScroll: true });
}
window.addEventListener('hashchange', () => { closeLayer(); render(); window.scrollTo(0, 0); });

/* ===================== HÔM NAY ===================== */
function vHome(main){
  const t = TODAY(); const rows = schedOn(t); const tired = !!S.settings.tired[t];
  const row = rows.find(r => r.k.startsWith('Tiếng Trung')) || rows.find(r => r.k.startsWith('TOEIC')) || rows[0];
  const U = unlocked(), U1 = Math.max(1, U);
  const dueEn = dueCards(enFilter).length;
  const learnedW = D.words.filter(w => S.cards['r:' + w.id] && S.cards['r:' + w.id].reps >= 2).length;
  const writtenC = D.chars.filter(c => S.cards['w:' + c.c] && S.cards['w:' + c.c].reps >= 1).length;
  const learnedT = D.colloc.filter(x => S.cards['t:' + x.id] && S.cards['t:' + x.id].reps >= 2).length;
  const p5done = Object.values(S.p5).reduce((a, x) => a + x.r, 0);
  const en = focus() === 'en';
  const mods = [
    ['sky', '#/on', '习', `${dueCards(() => true).length} thẻ đến hạn`, 'Ôn thẻ', 'Cả 3 thứ tiếng: gợi nhớ chủ động, lặp lại ngắt quãng.'],
    ['peach', '#/chu', '字', `${writtenC}/${D.chars.length}`, 'Chữ Hán', 'Chiết tự, Hán-Việt, tập viết nét.'],
    ['mint', `#/cau/${U1}`, '句', `${(SEN_BY_L[U1] || []).length} câu · bài ${U1}`, 'Gõ câu & dịch', 'Sắp xếp, gõ dịch, nghe chép.'],
    ['rose', '#/noi', '说', `${D.sentences.filter(s => s.l <= U1).length} câu`, 'Nghe & nói', 'Đuổi theo giọng chuẩn, máy chấm phát âm.'],
    ['butter', '#/thi', '考', 'HSK · TOPIK · TOEIC', 'Đề luyện', 'Đề trộn có giờ, đọc hiểu, tự chấm.'],
    ['lilac', '#/so', '记', `${S.errors.length} lỗi`, 'Sổ tay & lỗi', 'Lưu lỗi sai, ghi chú nhanh.'],
    ['red', '#/han', '한', `${KD.words.filter(w => S.cards['k:' + w.id]).length}/${KD.words.length} từ`, 'Tiếng Hàn', 'Hangul, ghép chữ, phát âm, lộ trình TOPIK 4.'],
    ['sand', '#/tra', '典', `${D.words.length + D.colloc.length} mục`, 'Tra từ điển', 'Trung – Việt – Anh, Hán-Việt, ví dụ.'],
  ];
  const plan = buildPlan();
  const nextI = plan.findIndex(p => !p.ok);
  const carry = (() => { const y = new Date(); y.setDate(y.getDate() - 1); return Object.values(S.cards).filter(c => c.due < new Date(dstr(new Date()) + 'T00:00:00').getTime()).length; })();
  let todayLine;
  const d0 = DAY_BY[t];
  if (!d0 || d0.off){
    const before = t < schedStart;
    todayLine = `<span class="kind sky">${before ? 'Chuẩn bị' : d0 && d0.off ? esc(d0.off) : 'Ngày nghỉ'}</span><b>${before ? 'Lộ trình bắt đầu Thứ 2, 30/11' : 'Không có buổi học tối nay'}</b>
      <span class="f">${before ? 'Học nền tảng trước buổi đầu: 4 thanh điệu, thanh mẫu – vận mẫu, 8 nét cơ bản và các bộ thủ thường gặp.' : 'Chủ nhật nghỉ hẳn: giặt giũ, dọn dẹp, xem phim. Muốn giữ lửa thì ôn 5 phút thẻ đến hạn — não củng cố trí nhớ trong lúc nghỉ.'}</span>
      <div class="acts">${(() => { const nx = DAYS.find(x => x.d > t && !x.off); return nx ? `<a class="btn small ghost" href="#/ngay/${nx.d}">Xem trước bài ${fmtD(nx.d)}</a>` : ''; })()}<a class="btn small ghost" href="#/on">Ôn thẻ</a></div>`;
  } else {
    todayLine = `<span class="kind lilac">Tối nay 19:00 · ${LANGS.filter(([l]) => d0[l]).length} thứ tiếng · ${d0.min || ''}′${WEEKS[mondayOf(t)] ? ' · bài đã soạn' : ''}</span>
      <div class="tri">${LANGS.filter(([l]) => d0[l]).map(([l, g, n, col]) => `<a class="trow ${lessonDone(t, l) ? 'ok' : ''}" href="#/ngay/${t}/${l}"><i class="${col}">${lessonDone(t, l) ? '✓' : g}</i><span><b>${esc(n)}</b>${esc(d0[l].t)}</span><em>${tired ? '10′' : (d0[l].min || 45) + '′'}</em></a>`).join('')}</div>
      <div class="acts"><a class="btn small" href="#/ngay/${t}">Vào học bài hôm nay</a>
        <span class="energy" style="flex-basis:auto;margin-left:auto"><button class="switch ${tired ? 'on' : ''}" id="tiredSw" aria-pressed="${tired}" aria-label="Hôm nay mệt"></button>Mệt — bản nhẹ 25 phút</span>
      </div>`;
  }
  // tiến độ lộ trình song hành
  const hskPct = Math.round(learnedW / D.words.length * 100);
  const toeicPct = Math.round((learnedT / (D.colloc.length + BANK.colloc.length) * 0.6 + Math.min(1, p5done / (D.p5.length + BANK.p5.length)) * 0.4) * 100);
  const koLearned = KD.words.filter(w => S.cards['k:' + w.id] && S.cards['k:' + w.id].reps >= 2).length;
  const koPct = Math.round(koLearned / Math.max(1, KD.words.length) * 100);
  const pastD = DAYS.filter(x => x.d <= t && !x.off).length, allD = DAYS.filter(x => !x.off).length;
  const roadPct = Math.round(pastD / allD * 100);
  const overall = Math.round(hskPct * 0.5 + koPct * 0.25 + toeicPct * 0.25);
  const testAt = Math.round(DAYS.findIndex(x => x.zh && /Thi thử/.test(x.zh.t)) / DAYS.length * 100);
  const cells = []; const end = new Date(); const start = new Date(end); start.setDate(end.getDate() - 90); start.setDate(start.getDate() - ((start.getDay() + 6) % 7));
  for (let d = new Date(start); d <= end; d.setDate(d.getDate() + 1)){
    const lg = S.log[dstr(d)]; const x = lg ? lg.xp : 0;
    cells.push(`<i class="${x >= S.settings.goal ? 'l3' : x >= 30 ? 'l2' : x > 0 ? 'l1' : ''}" title="${d.getDate()}/${d.getMonth() + 1}: ${x} XP"></i>`);
  }
  main.innerHTML = topHTML(true) + `
  <div class="mods">${mods.map(([c, href, gl, n, b, s, sm], i) => `<a class="mod ${c} ${(en ? i === 4 : i === 0) ? 'hot' : ''}" href="${href}"><span class="n">${esc(n)}</span><b>${esc(b)}</b><span class="d">${esc(s)}</span><span class="glyph ${sm || ''}" aria-hidden="true">${gl}</span></a>`).join('')}</div>
  <div class="home2">
    <section class="plan-card">
      <header><span class="ic butter">计</span><h2>Kế hoạch hôm nay.</h2><span class="cnt">${plan.filter(p => p.ok).length}/${plan.length}<small>việc</small></span></header>
      <p class="carry">${carry ? `⟲ Còn ${carry} thẻ từ hôm trước chưa ôn` : '✓ Không còn thẻ nợ từ hôm trước'}</p>
      <div class="today-line">${todayLine}</div>
      ${plan.map((p, i) => `<button class="task ${p.ok ? 'ok' : ''} ${i === nextI ? 'next' : ''}" data-k="${p.k}" ${p.href ? `data-href="${p.href}"` : ''}><span class="bx">${p.ok ? '✓' : ''}</span>${esc(p.a)}${i === nextI ? '<span class="go" style="margin-left:auto">Tiếp tục</span>' : `<span class="meta">${esc(p.m)}</span>`}</button>`).join('')}
    </section>
    <div>
      <section class="road">
        <header><span class="ic">路</span><h2>Lộ trình song hành</h2><a href="#/lo-trinh">Mở →</a></header>
        <div class="big"><b>${overall}%</b><span>chặng đầu: HSK1 · Hàn Sơ cấp 1 · TOEIC</span></div>
        <div class="track"><i style="width:${overall}%"></i><em style="left:${testAt}%" title="Thi thử HSK1"></em></div>
        <div class="tl" style="justify-content:flex-start;padding-left:calc(${testAt}% - 40px)">Thi thử HSK1 11/01</div>
        <div class="tracks" style="margin-top:12px">
          <div><span>HSK1 (từ)</span><div class="mini"><i style="width:${hskPct}%;background:var(--peach-ink)"></i></div><small>${hskPct}%</small></div>
          <div><span>TOEIC</span><div class="mini"><i style="width:${toeicPct}%;background:var(--butter-ink)"></i></div><small>${toeicPct}%</small></div>
          <div><span>Hàn (từ)</span><div class="mini"><i style="width:${koPct}%;background:var(--mint-ink)"></i></div><small>${koPct}%</small></div>
          <div><span>Lịch ${allD} buổi</span><div class="mini"><i style="width:${roadPct}%;background:var(--lilac-ink)"></i></div><small>${roadPct}%</small></div>
        </div>
        <div class="stats"><div>HSK bài<b>${U}/15</b></div><div>Từ HSK đã thuộc<b>${learnedW}/${D.words.length}</b></div><div>Từ Hàn đã thuộc<b>${koLearned}/${KD.words.length}</b></div></div>
        <a class="test" href="#/thi">考 Đề luyện HSK · TOPIK · TOEIC <small>trộn từ bài đã học</small></a>
      </section>
      <section class="heatwrap"><h3>13 tuần gần nhất <small>${day().min} phút tập trung hôm nay</small></h3><div class="heat">${cells.join('')}</div></section>
    </div>
  </div>`;
  $$('.task', main).forEach(li => li.onclick = () => { if (li.dataset.k === 'stamp') { const sb = $('#stampBtn'); if (sb && !sb.disabled) sb.click(); } else if (li.dataset.href) { session = null; location.hash = li.dataset.href; } });
  const sw = $('#tiredSw'); if (sw) sw.onclick = () => { S.settings.tired[t] = !S.settings.tired[t]; save(); render(); };
}

/* ===================== ÔN THẺ ===================== */
function vReview(main, arg){
  if (!session || session.done){
    const opts = arg === 'bo' ? { filter: id => id[0] === 'b', cap: 15, newCap: Math.max(5, newLeftToday()) }
      : arg === 'en' ? { filter: enFilter, cap: 20, newCap: 6 }
      : arg === 'ko' ? { filter: koFilter, cap: 20, newCap: 8 }
      : arg === 'zh' ? { filter: zhFilter }
      : arg === 'five' ? (([2, 4].includes(new Date().getDay())) ? { filter: enFilter, cap: 3, newCap: 3 } : { cap: 5, newCap: 2 })
      : arg === 'test' ? { onlyIds: shuffle(Object.keys(S.cards).filter(id => id[0] !== 't' && id[0] !== 'k' && S.cards[id].reps >= 1 && cardUnlocked(id))), cap: 20 }
      : arg === 'loi' ? { onlyIds: [...new Set(S.errors.filter(e => e.ref && S.cards[e.ref]).map(e => e.ref))], cap: 20 }
      : S.settings.tired[TODAY()] ? { filter: () => true, cap: 10, newCap: 2 } : { filter: () => true, cap: 50 };
    const q = buildQueue(opts);
    session = { q, i: 0, ok: 0, bad: 0, start: Date.now(), kind: arg || 'zh', seen: new Set() };
    if (arg === 'five') startTimer('Chế độ 5 phút', 5);
    if (arg === 'test') startTimer('Kiểm tra lên cấp', 15);
  }
  paintSession(main);
}
function paintSession(main){
  const s = session;
  if (!s.q.length){
    const U = unlocked();
    main.innerHTML = topHTML() + `<div class="session"><div class="scard done-card"><div class="big">好</div>
      <div class="ask">${U === 0 ? 'Chưa có thẻ nào được mở' : 'Không còn thẻ đến hạn'}</div>
      <p style="color:var(--ink-2);max-width:48ch">${U === 0 ? 'Thẻ của mỗi bài mở vào đúng tối học bài đó (Bài 1: Thứ 4, 02/12). Muốn làm quen trước, vào Lộ trình → Mở trước bài tiếp theo.' : 'Ôn đúng lúc sắp quên hiệu quả hơn ôn dồn. Hẹn bạn lần sau — hoặc luyện câu, nói đuổi để dùng chữ đã học.'}</p>
      <div class="row" style="display:flex;gap:10px;justify-content:center;margin-top:14px"><a class="btn" href="#/cau/${Math.max(1, U)}">Luyện câu</a><a class="btn ghost" href="#/lo-trinh">Lộ trình</a></div></div></div>`;
    return;
  }
  if (s.i >= s.q.length){
    s.done = true;
    const mins = Math.max(1, Math.round((Date.now() - s.start) / 60e3));
    main.innerHTML = topHTML() + `<div class="session"><div class="scard done-card"><div class="big">完</div>
      <div class="ask">Xong ${s.q.length} thẻ trong ${mins} phút</div>
      <p style="color:var(--ink-2)">Nhớ ngay: ${s.ok} · Cần ôn lại: ${s.bad}. Thẻ sai sẽ quay lại sau vài phút rồi giãn dần theo ngày.</p>
      <div class="row" style="display:flex;gap:10px;justify-content:center;margin-top:14px"><button class="btn" id="again">Ôn tiếp</button><a class="btn ghost" href="#/">Về trang chủ</a></div></div></div>`;
    $('#again').onclick = () => { session = null; render(); };
    return;
  }
  const id = s.q[s.i];
  const type = id[0];
  const pct = s.i / s.q.length * 100;
  main.innerHTML = topHTML() + `<div class="session">
    <div class="sbar"><a class="btn small ghost" href="#/">Thoát</a><div class="bar"><i style="width:${pct}%"></i></div><b style="font-size:13px;color:var(--ink-3)">${s.i + 1}/${s.q.length}</b></div>
    <div class="scard" id="sc"></div>
    <p class="hint" style="text-align:center;margin-top:10px">Phím: <span class="kbd">Space</span> hiện đáp án · <span class="kbd">1</span>–<span class="kbd">4</span> chấm · <span class="kbd">Enter</span> kiểm tra / tiếp</p>
  </div>`;
  const box = $('#sc');
  ({ r: cardRecognize, p: cardProduce, l: cardListen, w: cardWrite, t: cardToeic, b: cardRadical, k: cardKorean, x: cardTheme })[type](box, id);
}
function nextCard(){ session.i++; paintSession($('#main')); }
function rateBar(id, onRated){
  const c = S.cards[id];
  const lab = q => { if (!c || c.ivl === 0) return ['1 phút', '2 phút', c && c.step >= 1 ? '1 ngày' : '10 phút', '4 ngày'][q - 1]; const iv = c.ivl; return ['10 phút', Math.round(iv * 1.2) + ' ngày', Math.round(iv * c.ease) + ' ngày', Math.round(iv * c.ease * 1.35) + ' ngày'][q - 1]; };
  return `<div class="rates">${[['Quên', 1], ['Khó', 2], ['Nhớ', 3], ['Dễ', 4]].map(([t, q]) => `<button class="r${q}" data-q="${q}">${t}<small>${lab(q)}</small></button>`).join('')}</div>`;
}
function bindRates(box, id){
  const go = q => {
    const isNew = !S.cards[id];
    rate(id, q);
    if (isNew) { addXP(3, 'neu'); if (id[0] === 'b') day().rad = (day().rad || 0) + 1; } else addXP(q >= 3 ? 2 : 1, 'rev');
    if (q === 1){ session.bad++; const w = id[0] === 'x' ? { h: (XV[id] || {}).w, m: (XV[id] || {}).m } : id[0] === 'k' ? { h: (KW[id.slice(2)] || {}).k, m: (KW[id.slice(2)] || {}).m } : id[0] === 't' ? T[id.slice(2)] : id[0] === 'b' ? { h: RADS[+id.slice(2)][0], m: 'bộ ' + RADS[+id.slice(2)][2] + ' – ' + RADS[+id.slice(2)][3] } : cardWord(id) || C[id.slice(2)]; logError(id[0] === 't' ? 'en' : id[0] === 'k' ? 'ko' : id[0] === 'x' ? ((XV[id] || {}).lang || 'zh') : 'zh', id, w ? (w.h || w.c || w.en) : id, 'Quên', w ? (w.m || w.vi || '') : ''); if (session.q.length < 80) session.q.push(id); }
    else session.ok++;
    nextCard();
  };
  $$('.rates button', box).forEach(b => b.onclick = () => go(+b.dataset.q));
  setKeys(e => { if (['1', '2', '3', '4'].includes(e.key) && $('.rates', box)) { e.preventDefault(); go(+e.key); } });
}
let keyHandler = null;
function setKeys(fn){ keyHandler = fn; }
function wordInfoHTML(w, opt = {}){
  const ex = exampleFor(w);
  return `<div class="ans">
    <div class="py">${pyHTML(w.s)}</div>
    <div class="m">${esc(w.m)}</div>
    <div class="hv">Hán-Việt: ${esc(w.hv)}</div>
    ${ex && !opt.noEx ? `<div class="ex"><div class="zh sent">${rubyHTML(ex.toks)}</div><div>${esc(ex.vi)}</div></div>` : ''}
  </div>`;
}
function cardRecognize(box, id){
  const w = cardWord(id); const isNew = !S.cards[id];
  const glyph = (cls) => `<div class="tian ${[...w.h].length > 1 ? 'word' : ''}" style="${[...w.h].length > 2 ? 'width:260px' : ''}"><span class="g">${cls ? hanHTML(w.h, w.tn) : esc(w.h)}</span></div>`;
  if (isNew){
    box.innerHTML = `<div class="mode">Từ mới · Bài ${w.l} — đọc to 2 lần theo giọng mẫu</div>${glyph(true)}${wordInfoHTML(w)}
      <div class="tools"><button class="btn small ghost" id="say">🔊 Nghe</button>${[...w.h].filter(ch => C[ch]).map(ch => `<button class="btn small ghost" data-ch="${ch}">Chữ ${ch}</button>`).join('')}</div>${rateBar(id)}`;
    speak(w.h);
    $('#say').onclick = () => speak(w.h);
    $$('[data-ch]', box).forEach(b => b.onclick = () => openChar(b.dataset.ch));
    bindRates(box, id); return;
  }
  box.innerHTML = `<div class="mode">Nhận diện · nhớ âm và nghĩa (không pinyin)</div>${glyph(false)}
    <div class="ask" style="font-size:16px;font-weight:500;color:var(--ink-3)">Đọc thành tiếng, nhớ nghĩa, rồi lật thẻ</div>
    <button class="btn" id="flip" style="margin-top:auto">Hiện đáp án</button>`;
  const flip = () => {
    box.innerHTML = `<div class="mode">Nhận diện · Bài ${w.l}</div>${glyph(true)}${wordInfoHTML(w)}<div class="tools"><button class="btn small ghost" id="say">🔊 Nghe</button></div>${rateBar(id)}`;
    speak(w.h); $('#say').onclick = () => speak(w.h); bindRates(box, id);
  };
  $('#flip').onclick = flip;
  setKeys(e => { if (e.key === ' ' && $('#flip')) { e.preventDefault(); flip(); } });
}
function cardProduce(box, id){
  const w = cardWord(id);
  box.innerHTML = `<div class="mode">Gợi lại · gõ chữ Hán (bật bàn phím pinyin)</div>
    <div class="ask">${esc(w.m)}</div>
    <div style="color:var(--ink-3);font-size:13.5px">Bài ${w.l} · ${[...w.h].length} chữ</div>
    <input class="zinput" id="zin" lang="zh-CN" autocomplete="off" placeholder="汉字" aria-label="Gõ chữ Hán">
    <div class="tools"><button class="btn" id="chk">Kiểm tra</button><button class="btn ghost" id="hint">Gợi ý Hán-Việt</button><button class="btn ghost" id="giveup">Không nhớ</button></div>
    <div id="res" style="width:100%;display:flex;flex-direction:column;align-items:center;gap:12px"></div>`;
  const zin = $('#zin'); setTimeout(() => zin.focus(), 50);
  let done = false;
  const show = (ok, typed) => {
    done = true; zin.blur(); zin.disabled = true;
    $('#res').innerHTML = `<span class="verdict ${ok ? 'ok' : 'no'}">${ok ? 'Đúng' : 'Chưa đúng'}</span>
      <div class="tian ${[...w.h].length > 1 ? 'word' : ''}" style="width:${Math.max(150, [...w.h].length * 92)}px;height:150px"><span class="g" style="font-size:72px">${hanHTML(w.h, w.tn)}</span></div>
      ${!ok && typed ? `<div class="diff" style="font:500 22px var(--han)">Bạn gõ: ${[...typed].map((c, i) => `<span class="${[...w.h][i] === c ? 'ok' : 'no'}">${esc(c)}</span>`).join('')}</div>` : ''}
      ${wordInfoHTML(w, { noEx: true })}
      ${ok ? rateBar(id).replace('<div class="rates">', '<div class="rates" style="grid-template-columns:repeat(3,1fr)">').replace(/<button class="r1"[\s\S]*?<\/button>/, '') : `<button class="btn" id="nx">Tiếp (thẻ sẽ quay lại)</button>`}`;
    $$('.tools', box).forEach(t => t.remove());
    speak(w.h);
    if (ok) bindRates(box, id);
    else {
      logError('zh', id, w.m, typed || '(bỏ qua)', w.h);
      $('#nx').onclick = () => { rate(id, 1); addXP(1, 'rev'); session.bad++; if (session.q.length < 80) session.q.push(id); nextCard(); };
      setKeys(e => { if (e.key === 'Enter') { e.preventDefault(); $('#nx').click(); } });
    }
  };
  const check = () => { if (done) return; const v = stripPunct(zin.value.trim()); if (!v) { zin.focus(); return; } show(v === stripPunct(w.h), v); };
  $('#chk').onclick = check;
  $('#hint').onclick = () => toast('Hán-Việt: ' + w.hv);
  $('#giveup').onclick = () => show(false, '');
  zin.addEventListener('keydown', e => { if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); check(); } });
  setKeys(null);
}
function cardListen(box, id){
  const w = cardWord(id);
  const pool = shuffle(D.words.filter(x => x.id !== w.id && x.l <= unlocked() && [...x.h].length === [...w.h].length)).slice(0, 3);
  while (pool.length < 3) { const x = D.words[Math.floor(Math.random() * D.words.length)]; if (x.id !== w.id && !pool.includes(x)) pool.push(x); }
  const opts = shuffle([w, ...pool]);
  box.innerHTML = `<div class="mode">Nghe · chọn đúng chữ vừa nghe</div>
    <button class="btn" id="say" style="font-size:18px;padding:16px 26px">🔊 Nghe lại</button>
    <div class="opts">${opts.map((o, i) => `<button data-i="${i}">${esc(o.h)}</button>`).join('')}</div><div id="res" style="width:100%;display:flex;flex-direction:column;align-items:center;gap:10px"></div>`;
  speak(w.h); $('#say').onclick = () => speak(w.h);
  let done = false;
  const pick = i => {
    if (done) return; done = true;
    const o = opts[i]; const ok = o.id === w.id;
    $$('.opts button', box).forEach((b, k) => { if (opts[k].id === w.id) b.classList.add('right'); else if (k === i) b.classList.add('wrong'); });
    rate(id, ok ? 3 : 1); addXP(ok ? 2 : 1, 'rev'); if (ok) session.ok++; else { session.bad++; logError('zh', id, 'Nghe: ' + w.h, o.h, w.h); if (session.q.length < 80) session.q.push(id); }
    $('#res').innerHTML = wordInfoHTML(w, { noEx: true }) + `<button class="btn" id="nx">Tiếp</button>`;
    $('#nx').onclick = nextCard;
  };
  $$('.opts button', box).forEach(b => b.onclick = () => pick(+b.dataset.i));
  setKeys(e => { if (/^[1-4]$/.test(e.key) && !done) { e.preventDefault(); pick(+e.key - 1); } else if (e.key === 'Enter' && done) { e.preventDefault(); nextCard(); } else if (e.key === ' ' && !done) { e.preventDefault(); speak(w.h); } });
}
function cardWrite(box, id){
  const ch = C[id.slice(2)];
  box.innerHTML = `<div class="mode">Viết tay · vẽ từng nét bằng chuột / trackpad</div>
    <div class="ask">${esc(ch.m || (D.words.find(x => x.h.includes(ch.c)) || {}).m || '')}</div>
    <div style="color:var(--ink-2)"><span class="t${ch.tn}" style="font-weight:700;font-size:18px">${esc((D.words.find(x => x.h === ch.c) || {}).p || '')}</span> · Hán-Việt: ${esc(ch.hv.join(', '))}</div>
    <div class="tian" id="hw" style="width:230px;height:230px"></div>
    <div class="tools"><button class="btn small ghost" id="show">Xem mẫu</button><button class="btn small ghost" id="skip">Bỏ qua</button></div>
    <div id="res" style="width:100%;display:flex;flex-direction:column;align-items:center;gap:10px"></div>`;
  if (!window.HanziWriter){ $('#hw').innerHTML = `<span class="g" style="font-size:150px">${esc(ch.c)}</span>`; $('#res').innerHTML = `<p class="hint">Chưa tải được công cụ viết (cần mạng). Viết ra giấy rồi tự chấm.</p>${rateBar(id)}`; bindRates(box, id); return; }
  const writer = HanziWriter.create('hw', ch.c, { width: 230, height: 230, padding: 14, showCharacter: false, showOutline: false, strokeColor: '#25272c', radicalColor: '#c23b33', drawingColor: '#25272c', drawingWidth: 18, showHintAfterMisses: 2, highlightOnComplete: true });
  writer.quiz({ onComplete: d => {
    const m = d.totalMistakes; const q = m === 0 ? 4 : m <= 2 ? 3 : m <= 5 ? 2 : 1; day().write = (day().write || 0) + 1;
    $('#res').innerHTML = `<span class="verdict ${q >= 3 ? 'ok' : 'no'}">${m} lỗi nét — gợi ý chấm: ${['', 'Quên', 'Khó', 'Nhớ', 'Dễ'][q]}</span>${rateBar(id)}`;
    bindRates(box, id);
  } });
  $('#show').onclick = () => { writer.cancelQuiz && writer.cancelQuiz(); writer.showCharacter(); writer.animateCharacter({ onComplete: () => { writer.hideCharacter(); writer.quiz({ onComplete: () => { $('#res').innerHTML = rateBar(id); bindRates(box, id); } }); } }); };
  $('#skip').onclick = () => { $('#res').innerHTML = rateBar(id); bindRates(box, id); };
  setKeys(null);
}
function cardToeic(box, id){
  const t = T[id.slice(2)]; const isNew = !S.cards[id];
  const back = () => `<div class="ans"><div class="m" style="font-size:20px;font-weight:700">${esc(t.vi)}</div><div class="ex" style="font-size:15px">${esc(t.ex)}</div></div><div class="tools"><button class="btn small ghost" id="say">🔊 Nghe</button></div>${rateBar(id)}`;
  box.innerHTML = `<div class="mode">TOEIC · collocation${isNew ? ' mới' : ''}</div><div class="ask" style="font-size:30px;margin-top:30px">${esc(t.en)}</div>` +
    (isNew ? back() : `<div style="color:var(--ink-3)">Nghĩa là gì? Đặt một câu công sở trong đầu.</div><button class="btn" id="flip" style="margin-top:auto">Hiện đáp án</button>`);
  const bindBack = () => { $('#say').onclick = () => speak(t.ex, 'en-US', 1); bindRates(box, id); };
  if (isNew){ speak(t.en, 'en-US', 1); bindBack(); return; }
  const flip = () => { $('#flip').remove(); box.insertAdjacentHTML('beforeend', back()); speak(t.en, 'en-US', 1); bindBack(); };
  $('#flip').onclick = flip;
  setKeys(e => { if (e.key === ' ' && $('#flip')) { e.preventDefault(); flip(); } });
}

/* ===================== CHỮ HÁN ===================== */
function charKnown(c){ const w = S.cards['w:' + c]; if (w && w.reps >= 1) return true; return D.words.some(x => x.h.includes(c) && S.cards['r:' + x.id] && S.cards['r:' + x.id].reps >= 2); }
function vChars(main, arg){
  const U = unlocked();
  const groups = LESSONS.map(n => {
    const list = D.chars.filter(c => c.l === n); const known = list.filter(c => charKnown(c.c)).length;
    const g = D.grammar.find(x => x.l === n);
    return `<section class="lesson ${palOf(n)} ${n > U ? 'locked' : ''}">
      <header><b>Bài ${n} · ${esc(g.vi)}</b><small>${known}/${list.length}</small></header>
      <div class="chars">${list.map(c => `<button class="${charKnown(c.c) ? 'known' : ''} t${c.tn}" data-ch="${c.c}" title="${esc(c.hv.join(', '))}">${c.c}</button>`).join('')}</div>
      <div class="bar"><i style="width:${list.length ? known / list.length * 100 : 0}%"></i></div>
    </section>`;
  }).join('');
  main.innerHTML = topHTML() + `<h1 class="h1">Chữ Hán HSK1 · 3.0</h1>
    <p class="lead">${D.chars.length} chữ theo thứ tự giáo trình 新HSK教程1. Màu chữ là thanh điệu: <b class="t1">một</b> · <b class="t2">hai</b> · <b class="t3">ba</b> · <b class="t4">bốn</b> · <b class="t5">nhẹ</b>. Bấm một chữ để xem chiết tự, Hán-Việt, cách viết. Bài chưa học hiện mờ, vẫn xem được nhưng chưa vào bộ ôn.</p>
    <div class="lessons">${groups}</div>`;
  $$('[data-ch]', main).forEach(b => b.onclick = () => openChar(b.dataset.ch));
  if (arg && C[arg]) openChar(arg);
}
function drawer(html, onClose){
  $('#layer').innerHTML = `<div class="drawer-bg"></div><aside class="drawer" role="dialog" aria-modal="true"><button class="x" aria-label="Đóng">×</button>${html}</aside>`;
  const close = () => { closeLayer(); onClose && onClose(); };
  $('.drawer-bg').onclick = close; $('.drawer .x').onclick = close;
  layerKeys = e => { if (e.key === 'Escape') close(); };
  return $('.drawer');
}
function openChar(c){
  const ch = C[c]; if (!ch) return;
  const selfW = D.words.find(w => w.h === c);
  const ws = D.words.filter(w => w.h.includes(c));
  const ex = D.sentences.filter(s => s.zh.includes(c)).slice(0, 3);
  const dr = drawer(`
    <div class="cd-head">
      <div class="tian" id="cdHw" style="width:150px;height:150px"><span class="g t${ch.tn}" style="font-size:112px">${c}</span></div>
      <div class="cd-meta">
        <b>${esc(ch.hv.join(', ') || '—')}</b>
        <div class="py">${selfW ? pyHTML(selfW.s) : ''}</div>
        <div class="hv">${esc(ch.m || '')}${ch.m ? ' · ' : ''}Bài ${ch.l}</div>
        <div class="tools">
          <button class="btn small" id="anim">Xem nét</button>
          <button class="btn small ghost" id="quiz">Tập viết</button>
          <button class="btn small ghost" id="say">🔊 Nghe</button>
        </div>
      </div>
    </div>
    <h3 class="h2">Cấu tạo <small>bộ phận ghép thành chữ, kèm âm Hán-Việt</small></h3>
    <div class="parts">${ch.parts.length ? ch.parts.map(p => `<div class="part"><span class="g">${esc(p.c)}</span><div><b>${esc(p.hv || '—')}</b><small>${esc(p.en || '')}</small></div></div>`).join('') : '<p class="hint">Chữ đơn thể — không tách được nữa.</p>'}</div>
    ${phoneticHTML(ch)}
    <h3 class="h2">Thứ tự nét <small>viết lần lượt từng nét theo các ô</small></h3><div class="strip" id="cdStrip"></div>
    <p class="hint">Nét tô đỏ khi xem nét là bộ thủ. Tách chữ thành bộ phận rồi tự kể một câu chuyện nối chúng lại — tự nghĩ thì nhớ lâu hơn đọc sẵn.</p>
    <h3 class="h2">Mẹo nhớ của tôi</h3>
    <textarea class="note" id="mn" placeholder="Ví dụ: 好 = 女 (người mẹ) bế 子 (đứa con) → điều tốt đẹp">${esc(S.mnemo[c] || '')}</textarea>
    <div class="tools"><button class="btn small ghost" id="askC">Hỏi Claude chiết tự chữ này</button></div>
    <h3 class="h2">Từ có chữ ${c}</h3>
    <div class="wlist">${ws.map(w => `<div class="wrow"><span class="h">${hanHTML(w.h, w.tn)}</span><span class="p">${pyHTML(w.s)}</span><span class="m">${esc(w.m)}</span><span class="hv">${esc(w.hv)}<br>Bài ${w.l}</span></div>`).join('')}</div>
    ${ex.length ? `<h3 class="h2">Trong câu</h3>${ex.map(s => `<div class="wrow" style="flex-direction:column;align-items:flex-start;gap:2px"><span class="sent">${rubyHTML(s.toks)}</span><span class="m">${esc(s.vi)}</span></div>`).join('')}` : ''}
  `);
  let writer = null;
  const mk = () => { if (writer || !window.HanziWriter) return writer; const box = $('#cdHw'); box.innerHTML = ''; writer = HanziWriter.create(box, c, { width: 150, height: 150, padding: 10, strokeColor: '#25272c', radicalColor: '#c23b33', outlineColor: '#ece4d8', delayBetweenStrokes: 180 }); return writer; };
  $('#anim', dr).onclick = () => { const w = mk(); if (w) w.animateCharacter(); else toast('Cần mạng để tải dữ liệu nét chữ.'); };
  $('#quiz', dr).onclick = () => { const w = mk(); if (w) { w.hideCharacter(); w.quiz({ onComplete: d => { toast(`Xong — ${d.totalMistakes} lỗi nét.`); addXP(2, 'write'); } }); } else toast('Cần mạng để tải dữ liệu nét chữ.'); };
  $('#say', dr).onclick = () => speak(c);
  const mn = $('#mn', dr);
  mn.onchange = () => { const had = !!S.mnemo[c]; S.mnemo[c] = mn.value.trim(); if (!S.mnemo[c]) delete S.mnemo[c]; save(); if (!had && S.mnemo[c]) addXP(2, 'note'); toast('Đã lưu mẹo nhớ.'); };
  $('#askC', dr).onclick = () => toClaude(`Phân tích chiết tự chữ ${c} (Hán-Việt: ${ch.hv.join(', ')}; bài ${ch.l} HSK1 3.0): bộ thủ, cấu tạo (tượng hình/chỉ sự/hội ý/hình thanh), nguồn gốc tạo chữ, quy tắc bút thuận, từ Hán-Việt liên quan trong tiếng Việt. Chỉ nêu điều chắc chắn; điều còn tranh cãi thì nói rõ.${S.mnemo[c] ? `\nMẹo nhớ tôi tự đặt: "${S.mnemo[c]}" — nhận xét giúp tôi.` : ''}`);
  paintStrip(c, $('#cdStrip', dr));
  speak(c);
}
function openWord(w){
  const ex = D.sentences.filter(s => s.toks.some(k => k.t === w.h)).slice(0, 3);
  const dr = drawer(`
    <div class="cd-head"><div class="tian ${[...w.h].length > 1 ? 'word' : ''}" style="width:${Math.max(150, [...w.h].length * 100)}px;height:150px"><span class="g" style="font-size:${[...w.h].length > 1 ? 76 : 112}px">${hanHTML(w.h, w.tn)}</span></div></div>
    <div class="cd-meta" style="margin-top:14px"><div class="py">${pyHTML(w.s)}</div><b>${esc(w.m)}</b><div class="hv">Hán-Việt: ${esc(w.hv)} · Bài ${w.l}</div>
    <div class="tools"><button class="btn small ghost" id="say">🔊 Nghe</button>${[...w.h].filter(c => C[c]).map(c => `<button class="btn small ghost" data-ch="${c}">Chữ ${c}</button>`).join('')}</div></div>
    ${ex.length ? `<h3 class="h2">Trong câu</h3>${ex.map(s => `<div class="wrow" style="flex-direction:column;align-items:flex-start;gap:2px"><span class="sent">${rubyHTML(s.toks)}</span><span class="m">${esc(s.vi)}</span></div>`).join('')}` : ''}`);
  $('#say', dr).onclick = () => speak(w.h);
  $$('[data-ch]', dr).forEach(b => b.onclick = () => openChar(b.dataset.ch));
  speak(w.h);
}

/* ===================== NGỮ PHÁP & CÂU ===================== */
let drillState = { mode: 'order', idx: {} };
function vSentences(main, arg){
  const U = unlocked();
  let n = +arg || Math.max(1, U);
  if (n < 1 || n > 15) n = 1;
  const g = D.grammar.find(x => x.l === n);
  const locked = n > U;
  main.innerHTML = topHTML() + `<h1 class="h1">Bài ${n}: <span class="han">${esc(g.title)}</span></h1>
    <p class="lead">${esc(g.vi)}${locked ? ' — bài này chưa tới lịch học. Xem trước được, nhưng nên học cùng buổi tối của bài.' : ''}</p>
    <div class="ltabs">${LESSONS.map(k => `<button class="${k === n ? 'on' : ''} ${k > U ? 'lock' : ''}" data-l="${k}">Bài ${k}</button>`).join('')}</div>
    <h2 class="h2">Điểm ngữ pháp <small>Claude giảng sâu trong buổi tối — ở đây để luyện cho thuộc</small></h2>
    <ul class="gpoints">${g.points.map(p => `<li>${esc(p)}</li>`).join('')}</ul>
    <h2 class="h2">Luyện câu <small>chỉ dùng từ đã học tới bài ${n}</small></h2>
    <div class="tabs" id="dtabs">${[['order', 'Sắp xếp câu'], ['trans', 'Dịch sang tiếng Trung'], ['dict', 'Nghe chép']].map(([k, t]) => `<button class="${drillState.mode === k ? 'on' : ''}" data-m="${k}">${t}</button>`).join('')}</div>
    <div id="drill"></div>
    <h2 class="h2">Ghi chép bài ${n}</h2>
    <textarea class="note" id="lnote" placeholder="Điều vừa ngộ ra, lỗi hay mắc, câu mồi Claude giao…">${esc(S.notes['l' + n] || '')}</textarea>
    <p class="hint">Tự lưu khi bạn bấm ra ngoài ô.</p>`;
  $$('.ltabs button', main).forEach(b => b.onclick = () => { location.hash = '#/cau/' + b.dataset.l; });
  $$('#dtabs button', main).forEach(b => b.onclick = () => { drillState.mode = b.dataset.m; $$('#dtabs button').forEach(x => x.classList.toggle('on', x === b)); paintDrill(n); });
  const ln = $('#lnote'); ln.onchange = () => saveNote('l' + n, ln.value);
  paintDrill(n);
}
function saveNote(key, val){ const had = !!S.notes[key]; const v = val.trim(); if (v) S.notes[key] = v; else delete S.notes[key]; if (!had && v) addXP(2, 'note'); else save(); toast('Đã lưu ghi chép.'); }
function paintDrill(n){
  const list = SEN_BY_L[n] || []; const box = $('#drill'); if (!list.length) { box.innerHTML = ''; return; }
  const key = n + drillState.mode; const i = (drillState.idx[key] || 0) % list.length; const s = list[i];
  const next = () => { drillState.idx[key] = i + 1; paintDrill(n); };
  const toks = s.toks.filter(k => k.s);
  const tail = s.toks.filter(k => !k.s).map(k => k.t).join('');
  const reveal = (ok, user) => {
    const r = $('#dres');
    r.innerHTML = `<span class="verdict ${ok ? 'ok' : 'no'}">${ok ? 'Đúng' : 'Chưa khớp đáp án'}</span>
      <div class="sent" style="margin-top:10px">${rubyHTML(s.toks)}</div><div style="color:var(--ink-2)">${esc(s.vi)}</div>
      <div class="tools"><button class="btn small ghost" id="dsay">🔊 Nghe</button>${!ok && drillState.mode === 'trans' ? '<button class="btn small ghost" id="dask">Gửi Claude chấm (có thể bạn vẫn đúng)</button>' : ''}<button class="btn small" id="dnext">Câu tiếp</button></div>`;
    speak(s.zh); addXP(ok ? 5 : 1, 'drill');
    if (!ok) logError('zh', null, (drillState.mode === 'trans' ? 'Dịch: ' : drillState.mode === 'dict' ? 'Nghe chép: ' : 'Sắp xếp: ') + s.vi, user, s.zh);
    $('#dsay').onclick = () => speak(s.zh); $('#dnext').onclick = next;
    const a = $('#dask'); if (a) a.onclick = () => toClaude(`Chấm câu dịch Việt → Trung (HSK1 bài ${n}) theo [Đúng/Sai] → [giải thích lỗi] → [câu chuẩn + pinyin + nghĩa]:\nCâu tiếng Việt: ${s.vi}\nBài làm của tôi: ${user}\nĐáp án tham khảo: ${s.zh}`);
  };
  if (drillState.mode === 'order'){
    const pool = shuffle(toks.map((k, j) => ({ ...k, j })));
    if (pool.map(k => k.t).join('') === toks.map(k => k.t).join('') && pool.length > 1) pool.push(pool.shift());
    const picked = [];
    box.innerHTML = `<div class="drill"><div class="q">Xếp thành câu: <span style="font-weight:500;color:var(--ink-2)">${esc(s.vi)}</span></div>
      <div class="tiles" id="ans" aria-label="Câu của bạn"></div><div class="tiles pool" id="pool">${pool.map((k, j) => `<button class="tile" data-j="${j}">${esc(k.t)}</button>`).join('')}</div>
      <div class="tools"><button class="btn" id="dchk">Kiểm tra</button><button class="btn ghost" id="dreset">Làm lại</button><button class="btn ghost" id="dskip">Bỏ qua</button></div><div id="dres" style="margin-top:12px"></div></div>`;
    const paintAns = () => { $('#ans').innerHTML = picked.map((j, x) => `<button class="tile" data-x="${x}">${esc(pool[j].t)}</button>`).join(''); $$('#ans .tile').forEach(b => b.onclick = () => { const j = picked.splice(+b.dataset.x, 1)[0]; $(`#pool [data-j="${j}"]`).classList.remove('used'); paintAns(); }); };
    $$('#pool .tile').forEach(b => b.onclick = () => { if (b.classList.contains('used')) return; b.classList.add('used'); picked.push(+b.dataset.j); paintAns(); });
    $('#dreset').onclick = () => paintDrill(n);
    $('#dskip').onclick = next;
    $('#dchk').onclick = () => { if (picked.length < pool.length) { toast('Còn ô chưa xếp.'); return; } const user = picked.map(j => pool[j].t).join(''); reveal(user === toks.map(k => k.t).join(''), user + tail); };
  } else {
    const isDict = drillState.mode === 'dict';
    box.innerHTML = `<div class="drill"><div class="q">${isDict ? 'Nghe rồi gõ lại bằng chữ Hán' : 'Dịch sang tiếng Trung (gõ chữ Hán, không pinyin)'}</div>
      ${isDict ? `<div class="tools" style="margin:0 0 10px"><button class="btn" id="dplay">🔊 Nghe</button><button class="btn ghost" id="dslow">🔊 Chậm</button></div>` : `<div style="font-size:20px;font-weight:600;margin-bottom:10px">${esc(s.vi)}</div>`}
      <input class="zinput" id="din" lang="zh-CN" autocomplete="off" style="width:100%;text-align:left;font-size:26px" placeholder="汉字">
      <div class="tools"><button class="btn" id="dchk">Kiểm tra</button><button class="btn ghost" id="dskip">Bỏ qua</button></div><div id="dres" style="margin-top:12px"></div></div>`;
    if (isDict){ $('#dplay').onclick = () => speak(s.zh, 'zh-CN', .85); $('#dslow').onclick = () => speak(s.zh, 'zh-CN', .6); speak(s.zh); }
    const din = $('#din'); setTimeout(() => din.focus(), 50);
    const chk = () => { const v = din.value.trim(); if (!v) return; if ($('#dres').innerHTML) return; reveal(stripPunct(v) === stripPunct(s.zh), v); };
    $('#dchk').onclick = chk; $('#dskip').onclick = next;
    din.addEventListener('keydown', e => { if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); if ($('#dres').innerHTML) next(); else chk(); } });
  }
}

/* ===================== NGHE & NÓI ===================== */
const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
let showPy = false;
function similarity(a, b){
  a = [...stripPunct(a)]; b = [...stripPunct(b)];
  const m = a.length, n = b.length; if (!m) return 0;
  const dp = Array.from({ length: m + 1 }, () => new Array(n + 1).fill(0));
  for (let i = 1; i <= m; i++) for (let j = 1; j <= n; j++) dp[i][j] = a[i - 1] === b[j - 1] ? dp[i - 1][j - 1] + 1 : Math.max(dp[i - 1][j], dp[i][j - 1]);
  return dp[m][n] / Math.max(m, n);
}
function vSpeak(main){
  const U = Math.max(1, unlocked());
  const list = D.sentences.filter(s => s.l <= U).sort((a, b) => b.l - a.l);
  main.innerHTML = topHTML() + `<h1 class="h1">Nghe &amp; nói đuổi</h1>
    <p class="lead">Nghe câu mẫu, nói lại ngay theo nhịp và ngữ điệu. ${SR ? 'Bấm 🎙 để máy nghe và chấm: chữ máy nhận ra khớp với câu mẫu bao nhiêu phần trăm.' : 'Trình duyệt này chưa nghe được giọng nói — mở bằng Chrome để máy chấm phát âm.'} Pinyin mặc định ẩn để mắt quen mặt chữ.</p>
    <div class="tools" style="margin-bottom:14px"><button class="btn small ghost" id="pyT">${showPy ? 'Ẩn pinyin' : 'Hiện pinyin'}</button></div>
    <div class="slist">${list.map(s => { const sc = S.shadow[s.id]; return `<div class="srow" data-id="${s.id}"><div><div class="sent">${rubyHTML(s.toks, showPy)}</div><div class="vi">Bài ${s.l} · ${esc(s.vi)} ${sc != null ? `<span class="score ${sc >= 80 ? 'mint' : sc >= 50 ? 'butter' : 'rose'}">${sc}%</span>` : ''}</div><div class="heard hint"></div></div>
      <div class="acts"><button class="icbtn" data-a="play" title="Nghe">🔊</button><button class="icbtn" data-a="slow" title="Nghe chậm">🐢</button><button class="icbtn" data-a="rec" title="Nói và chấm">🎙</button></div></div>`; }).join('')}</div>`;
  $('#pyT').onclick = () => { showPy = !showPy; vSpeak(main); };
  $$('.srow', main).forEach(row => {
    const s = D.sentences.find(x => x.id === row.dataset.id);
    $('[data-a=play]', row).onclick = () => speak(s.zh, 'zh-CN', .9);
    $('[data-a=slow]', row).onclick = () => speak(s.zh, 'zh-CN', .6);
    $('[data-a=rec]', row).onclick = e => {
      const btn = e.currentTarget;
      if (!SR){ const sc = confirm('Không chấm tự động được. Bạn tự thấy mình nói trôi chảy chứ?') ? 80 : 40; S.shadow[s.id] = sc; addXP(3, 'speak'); vSpeak(main); return; }
      const rec = new SR(); rec.lang = 'zh-CN'; rec.interimResults = false; rec.maxAlternatives = 3;
      btn.classList.add('rec');
      rec.onresult = ev => {
        const alts = [...ev.results[0]].map(a => a.transcript);
        const best = alts.map(a => [a, similarity(s.zh, a)]).sort((x, y) => y[1] - x[1])[0];
        const pct = Math.round(best[1] * 100); S.shadow[s.id] = Math.max(pct, S.shadow[s.id] || 0);
        addXP(pct >= 70 ? 3 : 1, 'speak');
        const target = [...stripPunct(s.zh)];
        $('.heard', row).innerHTML = `Máy nghe được: <span class="diff" style="font:500 17px var(--han)">${[...best[0]].map(ch => `<span class="${target.includes(ch) ? 'ok' : 'no'}">${esc(ch)}</span>`).join('')}</span> · <b>${pct}%</b>${pct < 70 ? ' — nghe lại bản chậm rồi thử lần nữa' : ''}`;
        if (pct < 50) logError('zh', null, 'Phát âm: ' + s.zh, best[0], s.zh);
      };
      rec.onerror = ev => { toast(ev.error === 'not-allowed' ? 'Cần cho phép dùng micro.' : 'Không nghe rõ, thử lại.'); };
      rec.onend = () => btn.classList.remove('rec');
      rec.start();
    };
  });
}

/* ===================== TOEIC ===================== */
let p5i = null;
function vToeic(main, arg){
  const tab = arg || 'col';
  const dueEn = dueCards(enFilter).length;
  const learned = D.colloc.filter(t => S.cards['t:' + t.id]).length;
  let body = '';
  if (tab === 'col'){
    body = `<div class="block today" style="margin-bottom:16px"><span class="kind butter">Collocation công sở</span><h2>${dueEn} cụm đến hạn · ${learned}/${D.colloc.length} đã học</h2>
      <p class="f">Ôn bằng thẻ: nhìn cụm tiếng Anh → nhớ nghĩa và tự đặt một câu công việc thật (biên bản họp, đàm phán, hồ sơ thầu) trước khi lật thẻ.</p>
      <div class="row"><button class="btn" id="goEn">Ôn cụm TOEIC</button></div></div>
      <div class="wlist">${D.colloc.map(t => `<div class="wrow"><span class="p" style="min-width:210px">${esc(t.en)}</span><span class="m">${esc(t.vi)}</span><span class="hv" style="max-width:260px">${esc(t.ex)}</span></div>`).join('')}</div>`;
  } else if (tab === 'p5'){
    const order = D.p5.slice().sort((a, b) => { const x = S.p5[a.id] || { r: 0, w: 0 }, y = S.p5[b.id] || { r: 0, w: 0 }; return (x.r + x.w === 0 ? -1 : x.r - x.w) - (y.r + y.w === 0 ? -1 : y.r - y.w); });
    const q = p5i && D.p5.find(x => x.id === p5i) || order[0]; p5i = q.id;
    const st = S.p5[q.id] || { r: 0, w: 0 };
    body = `<div class="drill"><div style="color:var(--ink-3);font-size:13px;margin-bottom:8px">Part 5 · câu tự soạn theo dạng đề · đã làm ${st.r + st.w} lần</div>
      <div class="p5q">${esc(q.q)}</div><div class="opts" style="max-width:none">${q.o.map((o, i) => `<button class="txt" data-i="${i}">(${'ABCD'[i]}) ${esc(o)}</button>`).join('')}</div><div id="p5r"></div></div>`;
  } else {
    const errs = S.errors.filter(e => e.kind === 'en').slice(0, 60);
    body = `<div class="drill"><div class="q">Dán các câu sai trong đề Coursera vào đây</div>
      <textarea class="note" id="cs" style="min-height:140px" placeholder="Câu hỏi, đáp án bạn chọn, đáp án đúng…">${esc(S.notes.coursera || '')}</textarea>
      <div class="tools"><button class="btn" id="csSend">Gửi Claude mổ xẻ</button><button class="btn ghost" id="csSave">Lưu</button></div>
      <p class="hint">Claude sẽ phân tích từng câu: vì sao đáp án đúng, bẫy ở đâu, collocation cần nhớ. Các buổi TOEIC Thứ 3–5 cũng hỏi bạn phần này đầu buổi.</p></div>
      <h2 class="h2">Lỗi TOEIC đã ghi <small>${errs.length}</small></h2>${errs.map(errRow).join('') || '<p class="hint">Chưa có lỗi nào.</p>'}`;
  }
  main.innerHTML = topHTML() + `<h1 class="h1">TOEIC</h1><p class="lead">Bài TOEIC chính nằm trong Bài hôm nay (45 phút mỗi tối, đủ Part 5 · 6 · 7). Ở đây là sân tập thêm: thẻ collocation, Part 5 nhanh và sổ lỗi — không cần mở Coursera.</p>
    <div class="tabs">${[['col', 'Collocation'], ['p5', 'Part 5'], ['loi', 'Sổ lỗi & Coursera']].map(([k, t]) => `<button class="${k === tab ? 'on' : ''}" data-t="${k}">${t}</button>`).join('')}</div>${body}`;
  $$('.tabs button', main).forEach(b => b.onclick = () => { location.hash = '#/toeic/' + b.dataset.t; });
  if (tab === 'col') $('#goEn').onclick = () => { session = null; location.hash = '#/on/en'; };
  if (tab === 'p5'){
    const q = D.p5.find(x => x.id === p5i);
    $$('.opts button', main).forEach(b => b.onclick = () => {
      if ($('#p5r').innerHTML) return;
      const i = +b.dataset.i, ok = i === q.a;
      $$('.opts button', main).forEach((x, k) => { if (k === q.a) x.classList.add('right'); else if (k === i) x.classList.add('wrong'); });
      const st = S.p5[q.id] || { r: 0, w: 0 }; ok ? st.r++ : st.w++; S.p5[q.id] = st;
      addXP(ok ? 3 : 1, 'p5'); if (!ok) logError('en', null, q.q, q.o[i], q.o[q.a]);
      $('#p5r').innerHTML = `<div class="why"><b>${ok ? 'Đúng.' : `Đáp án: (${'ABCD'[q.a]}) ${esc(q.o[q.a])}.`}</b> ${esc(q.why)}</div><div class="tools"><button class="btn" id="p5n">Câu tiếp</button><button class="btn ghost" id="p5c">Hỏi Claude thêm</button></div>`;
      $('#p5n').onclick = () => { const rest = D.p5.filter(x => x.id !== q.id); p5i = rest.sort((a, b) => ((S.p5[a.id] || {}).r || 0) - ((S.p5[b.id] || {}).r || 0))[0].id; vToeic(main, 'p5'); };
      $('#p5c').onclick = () => toClaude(`Mổ xẻ câu TOEIC Part 5 này giúp tôi (bẫy, collocation, vì sao từng phương án sai):\n${q.q}\n${q.o.map((o, k) => `(${'ABCD'[k]}) ${o}`).join('\n')}\nTôi chọn: (${'ABCD'[i]})`);
    });
  }
  if (tab === 'loi'){
    const cs = $('#cs'); cs.onchange = () => { S.notes.coursera = cs.value; save(); };
    $('#csSave').onclick = () => { S.notes.coursera = cs.value; save(); toast('Đã lưu.'); };
    $('#csSend').onclick = () => { if (!cs.value.trim()) { toast('Chưa có câu nào để gửi.'); return; } toClaude('Mổ xẻ các câu TOEIC tôi làm sai trên Coursera. Với từng câu: đáp án đúng, vì sao, bẫy ở đâu, collocation/từ vựng công sở cần nhớ, phân tích câu phức nếu có.\n\n' + cs.value.trim()); };
  }
}

/* ===================== LỘ TRÌNH ===================== */
/* ===================== SỔ TAY & LỖI ===================== */
function errRow(e){
  const d = new Date(e.t);
  return `<div class="err"><span class="tag ${e.kind === 'en' ? 'butter' : e.kind === 'ko' ? 'mint' : 'peach'}">${e.kind === 'en' ? 'TOEIC' : e.kind === 'ko' ? 'Hàn' : 'Trung'} · ${d.getDate()}/${d.getMonth() + 1}</span><span>${esc(e.q)}<br><small style="color:var(--ink-3)">Bạn: ${esc(e.a || '—')} · Đúng: <span class="han">${esc(e.right || '')}</span></small></span><span></span></div>`;
}
function vNotes(main, arg){
  const tab = arg || 'ghi';
  let body = '';
  if (tab === 'ghi'){
    const items = [];
    if (S.notes.free) items.push(['Sổ tự do', S.notes.free, 'free']);
    LESSONS.forEach(n => { if (S.notes['l' + n]) items.push([`Bài ${n}`, S.notes['l' + n], 'l' + n]); });
    Object.entries(S.mnemo).forEach(([c, v]) => items.push([`Mẹo nhớ ${c}`, v, 'm' + c]));
    body = `<div class="drill" style="margin-top:0"><div class="q">Ghi nhanh</div><textarea class="note" id="qn" placeholder="Điều vừa hiểu ra, câu muốn hỏi Claude cuối tuần…"></textarea><div class="tools"><button class="btn" id="qnSave">Lưu vào sổ</button></div></div>
      <h2 class="h2">Tất cả ghi chép <small>${items.length}</small></h2>
      <div class="notes">${items.map(([h, v, k]) => `<div class="nitem"><b>${esc(h)}</b>${k.startsWith('l') ? ` · <a href="#/cau/${k.slice(1)}">mở bài</a>` : k.startsWith('m') ? ` · <a href="#/chu/${encodeURIComponent(k.slice(1))}">mở chữ</a>` : ''}<p>${esc(v)}</p></div>`).join('') || '<p class="hint">Chưa có ghi chép. Ghi một dòng mỗi ngày — tự diễn đạt lại là cách nhớ sâu nhất.</p>'}</div>`;
  } else if (tab === 'loi'){
    const week = Date.now() - 7 * DAY;
    const errs = S.errors.slice(0, 200);
    body = `<div class="tools" style="margin-bottom:14px"><button class="btn" id="reErr" ${S.errors.some(e => e.ref && S.cards[e.ref]) ? '' : 'disabled'}>Ôn lại các thẻ từng sai</button><button class="btn ghost" id="sendWeek">Gửi lỗi 7 ngày qua cho Claude</button></div>
      ${errs.map(errRow).join('') || '<p class="hint">Chưa có lỗi nào được ghi. Lỗi sai khi ôn thẻ, luyện câu, nói và làm TOEIC sẽ tự vào đây.</p>'}`;
    setTimeout(() => {
      const r = $('#reErr'); if (r) r.onclick = () => { session = null; location.hash = '#/on/loi'; };
      $('#sendWeek').onclick = () => { const w = S.errors.filter(e => e.t >= week); if (!w.length) { toast('Tuần này chưa có lỗi nào.'); return; } toClaude('Đây là các lỗi tôi mắc trong 7 ngày qua ở phòng học. Hãy chọn 5 lỗi đắt giá nhất, giải thích bản chất và cho câu chuẩn (tiếng Trung kèm pinyin + nghĩa):\n\n' + w.map(e => `- [${e.kind === 'en' ? 'TOEIC' : 'Trung'}] ${e.q} | tôi: ${e.a} | đúng: ${e.right}`).join('\n')); };
    });
  } else {
    const size = (JSON.stringify(S).length / 1024).toFixed(0);
    body = `<div class="drill" style="margin-top:0"><div class="q">Dữ liệu của bạn nằm ngay trên laptop này</div>
      <p style="color:var(--ink-2);max-width:66ch">Tiến độ thẻ, ghi chép, mẹo nhớ và sổ lỗi được lưu trong trình duyệt của máy (${size} KB), không đẩy lên GitHub — nên không ai đọc được. Đổi lại: xoá dữ liệu trình duyệt là mất. Mỗi tuần bấm "Tải bản sao lưu" một lần rồi thả file vào Google Drive.</p>
      <div class="tools"><button class="btn" id="exp">Tải bản sao lưu (.json)</button><label class="btn ghost" style="cursor:pointer">Khôi phục từ file<input type="file" id="imp" accept="application/json" hidden></label></div>
      <p class="hint">Lần sao lưu gần nhất: ${S.lastBackup ? new Date(S.lastBackup).toLocaleString('vi-VN') : 'chưa có'}.</p></div>`;
  }
  main.innerHTML = topHTML() + `<h1 class="h1">Sổ tay &amp; lỗi</h1><p class="lead">Ghi chép theo bài, theo chữ, và sổ lỗi tự gom từ mọi bài luyện.</p>
    <div class="tabs">${[['ghi', 'Ghi chép'], ['loi', 'Sổ lỗi'], ['luu', 'Sao lưu']].map(([k, t]) => `<button class="${k === tab ? 'on' : ''}" data-t="${k}">${t}</button>`).join('')}</div>${body}`;
  $$('.tabs button', main).forEach(b => b.onclick = () => { location.hash = '#/so/' + b.dataset.t; });
  if (tab === 'ghi'){ $('#qnSave').onclick = () => { const v = $('#qn').value.trim(); if (!v) return; quickNote(v); vNotes(main, 'ghi'); }; }
  if (tab === 'luu'){
    $('#exp').onclick = () => { S.lastBackup = Date.now(); save(); const b = new Blob([JSON.stringify(S, null, 1)], { type: 'application/json' }); const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = `phong-hoc-${TODAY()}.json`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000); };
    $('#imp').onchange = e => { const f = e.target.files[0]; if (!f) return; f.text().then(t => { try { const o = JSON.parse(t); if (!o.cards || !o.log) throw 0; if (!confirm('Thay toàn bộ dữ liệu hiện tại bằng bản sao lưu này?')) return; S = Object.assign(defaults(), o); save(); toast('Đã khôi phục.'); render(); } catch (er) { toast('File không đúng định dạng sao lưu của phòng học.'); } }); };
  }
}
function quickNote(v){
  const d = new Date(); const stamp = `${pad(d.getDate())}/${pad(d.getMonth() + 1)} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
  S.notes.free = `[${stamp}] ${v}` + (S.notes.free ? '\n' + S.notes.free : '');
  addXP(2, 'note'); toast('Đã ghi vào sổ.');
}

/* ===================== VIDEO & NGHE ===================== */
const YT = q => 'https://www.youtube.com/results?search_query=' + encodeURIComponent(q);
const VIDEO_FIXED = { 1: 'https://www.youtube.com/watch?v=TG9tlgl2P98', 2: 'https://www.youtube.com/watch?v=QCMNev3x0TM', 4: 'https://www.youtube.com/watch?v=9ZC3e8CKBW4' };
function vVideo(main){
  const U = Math.max(1, unlocked());
  const lessonItems = LESSONS.map(n => {
    const g = D.grammar.find(x => x.l === n);
    const fixed = VIDEO_FIXED[n];
    return `<div class="vitem" style="${n === U ? 'box-shadow:0 0 0 3px var(--ink),var(--sh)' : ''}${n > U ? ';opacity:.6' : ''}">
      <span class="tag ${palOf(n)}">Bài ${n}${n === U ? ' · đang học' : ''}</span>
      <b><span class="han">${esc(g.title)}</span> — ${esc(g.vi)}</b>
      <span>${fixed ? 'Bài giảng tiếng Việt, đúng giáo trình 新HSK教程1.' : 'Tìm bài giảng tiếng Việt theo đúng tên bài.'}</span>
      <div class="tools">
        ${fixed ? `<a class="btn small" href="${fixed}" target="_blank" rel="noopener">▶ Xem bài ${n}</a>` : ''}
        <a class="btn small ${fixed ? 'ghost' : ''}" href="${YT(`[HSK 3.0 - HSK 1] Bài ${n}`)}" target="_blank" rel="noopener">${fixed ? 'Video khác' : `▶ Tìm video bài ${n}`}</a>
        <a class="btn small ghost" href="${YT(`HSK1 3.0 bài ${n} file nghe`)}" target="_blank" rel="noopener">Nghe bài khóa</a>
      </div></div>`;
  }).join('');
  main.innerHTML = topHTML(false) + `<h1 class="h1">Video &amp; nghe</h1>
    <p class="lead">Mỗi bài một video giảng tiếng Việt để xem ở Chặng 1 buổi tối. Xem xong, quay lại phòng học luyện câu và nói đuổi ngay trong ngày — nhớ lâu hơn hẳn xem dồn.</p>
    <h2 class="h2">Nguồn nghe cả giáo trình</h2>
    <div class="vlist" style="margin-bottom:8px">
      <div class="vitem"><span class="tag sky">Trọn bộ</span><b>Tiếng Trung Nanxi — HSK1 chương trình mới 3.0</b><span>Khoá chia theo buổi, giảng tiếng Việt.</span><div class="tools"><a class="btn small" href="https://www.youtube.com/watch?v=_PwDLTtV3Ls" target="_blank" rel="noopener">▶ Mở</a></div></div>
      <div class="vitem"><span class="tag rose">File nghe</span><b>New HSK 1 — audio cả cuốn</b><span>Nghe lại bài khóa khi rảnh tay, đeo một bên tai nghe cũng được.</span><div class="tools"><a class="btn small" href="https://www.youtube.com/watch?v=gkA0iF14y9s" target="_blank" rel="noopener">▶ Mở</a><a class="btn small ghost" href="https://www.youtube.com/watch?v=UsoJinpFa6c" target="_blank" rel="noopener">Bài 1 (Thuý Phượng)</a></div></div>
      <div class="vitem"><span class="tag mint">Coursera</span><b>Chinese for HSK 1 · HSK 2 — Đại học Bắc Kinh</b><span>Module ngắn, có bài tập; khớp chủ đề HSK1.</span><div class="tools"><a class="btn small" href="https://www.coursera.org/learn/hsk-1" target="_blank" rel="noopener">HSK 1</a><a class="btn small ghost" href="https://www.coursera.org/learn/hsk-2" target="_blank" rel="noopener">HSK 2</a></div></div>
      <div class="vitem"><span class="tag butter">TOEIC</span><b>Chữa đề TOEIC tiếng Việt</b><span>Part 5–7, mẹo bẫy đề; dùng cho Thứ 3 – Thứ 5.</span><div class="tools"><a class="btn small" href="${YT('chữa đề TOEIC Part 5 bẫy')}" target="_blank" rel="noopener">▶ Part 5</a><a class="btn small ghost" href="${YT('chữa đề TOEIC Part 7 đọc hiểu')}" target="_blank" rel="noopener">Part 7</a></div></div>
    </div>
    <h2 class="h2">Theo từng bài HSK1</h2><div class="vlist">${lessonItems}</div>`;
}

/* ===================== TRA TỪ ĐIỂN ===================== */
let traQ = '';
function vTra(main, arg){
  if (arg != null) traQ = arg;
  main.innerHTML = topHTML(false) + `<h1 class="h1">Tra từ điển</h1>
    <p class="lead">Tra trong kho của phòng học (HSK1 + TOEIC) bằng chữ Hán, pinyin không dấu, nghĩa tiếng Việt, âm Hán-Việt hoặc tiếng Anh. Không có thì mở từ điển ngoài ngay bên dưới.</p>
    <div class="search-big"><input id="tq" value="${esc(traQ)}" placeholder="Ví dụ: 学, xuexi, học sinh, học, deadline…" autocomplete="off" lang="zh-CN"></div>
    <div class="ext" id="ext"></div><div id="tres"></div>`;
  const inp = $('#tq'); setTimeout(() => inp.focus(), 30);
  const paint = () => {
    const q = inp.value.trim(); traQ = q; const ql = q.toLowerCase(); const qn = noTone(ql).replace(/\s/g, '');
    $('#ext').innerHTML = q ? `<a class="btn small ghost" href="https://hanzii.net/search/word/${encodeURIComponent(q)}?hl=vi" target="_blank" rel="noopener">Hanzii (Trung – Việt)</a>
      <a class="btn small ghost" href="https://www.mdbg.net/chinese/dictionary?wdqb=${encodeURIComponent(q)}" target="_blank" rel="noopener">MDBG (Trung – Anh)</a>
      <a class="btn small ghost" href="https://dictionary.cambridge.org/dictionary/english-vietnamese/${encodeURIComponent(ql)}" target="_blank" rel="noopener">Cambridge (Anh – Việt)</a>` : '';
    if (!q){ $('#tres').innerHTML = '<p class="hint">Gõ để tra. Bấm vào một kết quả để xem chi tiết, nghe phát âm và chữ trong câu.</p>'; return; }
    const qv = noTone(ql);
    const ws = D.words.filter(w => w.h.includes(q) || noTone(w.p).replace(/\s/g, '').startsWith(qn) || viHit(w.m, qv) || hvHit(w.hv, qv) || noTone(w.hv) === qv).slice(0, 40);
    const ts = D.colloc.filter(x => x.en.toLowerCase().includes(ql) || viHit(x.vi, qv)).slice(0, 12);
    $('#tres').innerHTML = (ws.length ? `<h2 class="h2">Tiếng Trung <small>${ws.length}</small></h2><div class="wlist">${ws.map(w => `<button class="wrow" data-w="${w.id}" style="text-align:left;width:100%"><span class="h">${hanHTML(w.h, w.tn)}</span><span class="p">${pyHTML(w.s)}</span><span class="m">${esc(w.m)}</span><span class="hv">${esc(w.hv)}<br>Bài ${w.l}${w.l > unlocked() ? ' · chưa học' : ''}</span></button>`).join('')}</div>` : '')
      + (ts.length ? `<h2 class="h2">TOEIC <small>${ts.length}</small></h2><div class="wlist">${ts.map(x => `<div class="wrow"><span class="p" style="min-width:200px">${esc(x.en)}</span><span class="m">${esc(x.vi)}</span><span class="hv" style="max-width:280px">${esc(x.ex)}</span></div>`).join('')}</div>` : '')
      || '<p class="hint">Không có trong kho phòng học — thử các từ điển ngoài ở trên.</p>';
    $$('[data-w]', $('#tres')).forEach(b => b.onclick = () => openWord(W[b.dataset.w]));
  };
  inp.oninput = paint; paint();
}

/* ===================== LUYỆN THI ===================== */
function vThi(main){
  const learned = Object.entries(S.cards).filter(([id, c]) => id[0] !== 't' && c.reps >= 1 && cardUnlocked(id)).length;
  const learnedT = Object.keys(S.cards).filter(id => id[0] === 't').length;
  main.innerHTML = topHTML(false) + `<h1 class="h1">Luyện thi HSK · TOPIK · TOEIC</h1>
    <p class="lead">Tự kiểm tra đúng điều kiện thi: có giờ, trộn mọi dạng bài, không xem gợi ý. Làm bài kiểm tra cũng là một cách ôn — mỗi lần gợi nhớ khó khăn là một lần nhớ sâu thêm.</p>
    <div class="cards3">
      <div class="bigcard peach"><span class="glyph">卷</span><b>Đề HSK tổng hợp</b><span>Trắc nghiệm nghĩa – pinyin – điền từ + 2 bài đọc hiểu không pinyin, trộn từ mọi bài đã mở và bài soạn các tuần.</span><a class="btn" href="#/de/hsk">Làm đề</a></div>
      <div class="bigcard mint"><span class="glyph">한</span><b>Đề tiếng Hàn (kiểu TOPIK I)</b><span>Nghe – chọn chữ, nghĩa từ, câu mẫu ngữ pháp, theo đúng bài đang học trên lộ trình.</span><a class="btn" href="#/de/topik">Làm đề</a></div>
      <div class="bigcard butter"><span class="glyph" style="font-family:var(--sans);font-size:32px;font-weight:800">EN</span><b>Đề TOEIC mini</b><span>12 câu Part 5 + 1 đoạn Part 6 + 1 bài Part 7, có giải thích bẫy đề từng câu. Không cần mở Coursera.</span><a class="btn" href="#/de/toeic">Làm đề</a></div>
      <div class="bigcard peach"><span class="glyph">考</span><b>Kiểm tra lên cấp HSK</b><span>20 câu trộn nhận diện, gõ chữ, nghe, viết tay từ những gì bạn đã học · 15 phút. Hiện có ${learned} thẻ đã học.</span><button class="btn" id="tHsk" ${learned < 8 ? 'disabled' : ''}>Bắt đầu</button>${learned < 8 ? '<span class="hint">Cần học ít nhất 8 thẻ trước.</span>' : ''}</div>
      <div class="bigcard butter"><span class="glyph" style="font-family:var(--sans);font-size:32px;font-weight:800">EN</span><b>TOEIC Part 5 nhanh</b><span>10 câu, mỗi câu khoảng 30 giây như thi thật. Sai câu nào, câu đó tự vào sổ lỗi.</span><button class="btn" id="tP5">Bắt đầu</button></div>
      <div class="bigcard sky"><span class="glyph">卷</span><b>Đề thi thử HSK1 (3.0)</b><span>Đề + file nghe + đáp án trong Drive của bạn. Làm vào buổi thi thử 11/01, Claude chấm từng câu.</span><a class="btn" href="https://drive.google.com/drive/folders/18cauY9-FUXwGBiS0MlDi3Prt_vZ3GAg8" target="_blank" rel="noopener">Mở đề trong Drive</a></div>
      <div class="bigcard mint"><span class="glyph">题</span><b>12 đề HSK1 · bộ bổ trợ</b><span>Đề cũ để luyện phản xạ nghe – đọc sau khi xong HSK1.</span><a class="btn" href="https://drive.google.com/drive/folders/1hXzcjUQe4b1cZwnGdvCYvj39EkBL7Ue3" target="_blank" rel="noopener">Mở thư mục</a></div>
      <div class="bigcard lilac"><span class="glyph" style="font-family:var(--sans);font-size:30px;font-weight:800">C</span><b>Đề TOEIC trên Coursera</b><span>Làm xong, dán câu sai vào TOEIC → Sổ lỗi để Claude mổ xẻ.</span><a class="btn" href="https://www.coursera.org/search?query=toeic" target="_blank" rel="noopener">Mở Coursera</a></div>
      <div class="bigcard rose"><span class="glyph">错</span><b>Ôn lại chỗ sai</b><span>Chỉ ôn các thẻ từng trả lời sai — nơi trí nhớ đang yếu nhất. Đã học ${learnedT} cụm TOEIC.</span><button class="btn" id="tErr" ${S.errors.some(e => e.ref && S.cards[e.ref]) ? '' : 'disabled'}>Ôn chỗ sai</button></div>
    </div>`;
  const h = $('#tHsk'); if (h && !h.disabled) h.onclick = () => { session = null; location.hash = '#/on/test'; };
  $('#tP5').onclick = () => { location.hash = '#/toeic/p5'; startTimer('TOEIC Part 5 · 10 câu', 5); };
  const e = $('#tErr'); if (e && !e.disabled) e.onclick = () => { session = null; location.hash = '#/on/loi'; };
}

/* ===================== NHẬP MÔN: pinyin · nét · bộ thủ ===================== */
// Thanh mẫu: [âm, chữ mẫu để nghe, pinyin mẫu, gần giống tiếng Việt]
const INITIALS = [
  ['Hai môi · môi răng', [['b', '爸', 'bà', '"p" không bật hơi'], ['p', '怕', 'pà', '"p" bật hơi mạnh'], ['m', '妈', 'mā', '"m"'], ['f', '发', 'fā', '"ph"']]],
  ['Đầu lưỡi', [['d', '大', 'dà', '"t" không bật hơi'], ['t', '他', 'tā', '"th" bật hơi'], ['n', '拿', 'ná', '"n"'], ['l', '拉', 'lā', '"l"']]],
  ['Cuống lưỡi', [['g', '哥', 'gē', '"c/k" không bật hơi'], ['k', '渴', 'kě', '"kh" bật hơi'], ['h', '喝', 'hē', '"h" khàn, gần "kh"']]],
  ['Mặt lưỡi', [['j', '鸡', 'jī', '"ch" (chi)'], ['q', '七', 'qī', '"ch" bật hơi'], ['x', '西', 'xī', '"x"']]],
  ['Uốn lưỡi', [['zh', '知', 'zhī', '"tr" uốn lưỡi'], ['ch', '吃', 'chī', '"tr" bật hơi'], ['sh', '诗', 'shī', '"s" uốn lưỡi'], ['r', '日', 'rì', '"r" nhẹ, gần "d"']]],
  ['Đầu lưỡi phẳng', [['z', '字', 'zì', '"ch" lưỡi thẳng'], ['c', '次', 'cì', '"ch" lưỡi thẳng, bật hơi'], ['s', '四', 'sì', '"x" lưỡi thẳng']]],
  ['Bán nguyên âm', [['y', '衣', 'yī', '"i" đầu âm'], ['w', '五', 'wǔ', '"u" đầu âm']]],
];
const FINALS = [
  ['Đơn', [['a', '啊', 'ā'], ['o', '哦', 'ò'], ['e', '饿', 'è'], ['i', '一', 'yī'], ['u', '五', 'wǔ'], ['ü', '鱼', 'yú'], ['er', '二', 'èr']]],
  ['Kép', [['ai', '爱', 'ài'], ['ei', '黑', 'hēi'], ['ao', '好', 'hǎo'], ['ou', '口', 'kǒu']]],
  ['Mũi', [['an', '安', 'ān'], ['en', '很', 'hěn'], ['ang', '忙', 'máng'], ['eng', '冷', 'lěng'], ['ong', '东', 'dōng']]],
  ['Bắt đầu bằng i', [['ia', '家', 'jiā'], ['ie', '谢', 'xiè'], ['iao', '小', 'xiǎo'], ['iu', '六', 'liù'], ['ian', '天', 'tiān'], ['in', '新', 'xīn'], ['iang', '想', 'xiǎng'], ['ing', '星', 'xīng'], ['iong', '熊', 'xióng']]],
  ['Bắt đầu bằng u', [['ua', '花', 'huā'], ['uo', '我', 'wǒ'], ['uai', '快', 'kuài'], ['ui', '对', 'duì'], ['uan', '晚', 'wǎn'], ['un', '春', 'chūn'], ['uang', '黄', 'huáng'], ['ueng', '翁', 'wēng']]],
  ['Bắt đầu bằng ü', [['üe', '学', 'xué'], ['üan', '远', 'yuǎn'], ['ün', '云', 'yún']]],
];
const TONES = [[1, 'mā', '妈', 'mẹ', 'Ngang, cao và đều — cao hơn thanh ngang tiếng Việt, giữ hơi như hát một nốt.'], [2, 'má', '麻', 'cây gai', 'Đi lên — gần dấu sắc, kéo từ giữa lên cao.'], [3, 'mǎ', '马', 'con ngựa', 'Xuống thấp rồi lên — trong câu thường chỉ đọc nửa đầu (xuống thấp, trầm).'], [4, 'mà', '骂', 'mắng', 'Rơi mạnh từ cao xuống — dứt khoát như ra lệnh, giữa dấu huyền và dấu nặng.'], [5, 'ma', '吗', '(trợ từ hỏi)', 'Thanh nhẹ — ngắn, nhẹ, không nhấn.']];
const STROKES = [['横', 'héng', 'Ngang', 'trái → phải', '一二三'], ['竖', 'shù', 'Sổ', 'trên → dưới', '十中'], ['撇', 'piě', 'Phẩy', 'chéo xuống trái', '人八'], ['捺', 'nà', 'Mác', 'chéo xuống phải, đuôi xoè', '人大'], ['点', 'diǎn', 'Chấm', 'chấm ngắn', '六小'], ['提', 'tí', 'Hất', 'hất lên phải', '我打'], ['折', 'zhé', 'Gập', 'đổi hướng một lần', '口日'], ['钩', 'gōu', 'Móc', 'cuối nét móc lên', '小了']];
const RULES = [['Ngang trước, sổ sau', '十'], ['Phẩy trước, mác sau', '人'], ['Trên trước, dưới sau', '三'], ['Trái trước, phải sau', '明'], ['Ngoài trước, trong sau', '月'], ['Vào nhà rồi mới đóng cửa', '国'], ['Giữa trước, hai bên sau', '小']];
// Bộ thủ thường gặp nhất trong HSK1: [dạng, biến thể, Hán-Việt, nghĩa, gợi nhớ]
const RADS = [
  ['人', '亻', 'nhân', 'người', 'Đứng bên trái chữ: 你 他 们 — chữ về con người'],
  ['口', '', 'khẩu', 'miệng', 'Chữ về nói, ăn, hỏi: 吃 喝 叫 吗'],
  ['女', '', 'nữ', 'phụ nữ', '妈 姐 妹 好 — người nữ'],
  ['子', '', 'tử', 'con', '好 学 孩 字'],
  ['木', '', 'mộc', 'cây, gỗ', '本 机 桌 椅 — đồ gỗ, cây cối'],
  ['日', '', 'nhật', 'mặt trời, ngày', '明 时 昨 星 — thời gian, ánh sáng'],
  ['月', '⺼', 'nguyệt / nhục', 'trăng; bên trái thường là thịt (肉)', '明 朋 脑 — bên trái chữ thường là "thịt, cơ thể"'],
  ['言', '讠', 'ngôn', 'lời nói', '说 话 请 认 识 谁 — chữ về nói năng'],
  ['水', '氵', 'thuỷ', 'nước', '没 汉 — ba chấm nước'],
  ['火', '灬', 'hoả', 'lửa', '点 热 — bốn chấm lửa ở đáy chữ'],
  ['土', '', 'thổ', 'đất', '在 坐 地'],
  ['手', '扌', 'thủ', 'tay', '打 找 拿 — hành động bằng tay'],
  ['心', '忄', 'tâm', 'tim, lòng', '想 您 忙 怎 — cảm xúc, suy nghĩ'],
  ['宀', '', 'miên', 'mái nhà', '家 字 室 — dưới mái nhà'],
  ['艸', '艹', 'thảo', 'cỏ', '茶 菜 苹 — cây cỏ, rau'],
  ['辵', '辶', 'sước', 'bước đi', '这 还 进 远 — chuyển động, đường đi'],
  ['门', '', 'môn', 'cửa', '们 问 间 — có cánh cửa'],
  ['囗', '', 'vi', 'vây quanh', '国 四 回 因 — khung bao'],
  ['王', '玉', 'vương / ngọc', 'vua; bên trái là ngọc', '玩 现 — viên ngọc'],
  ['食', '饣', 'thực', 'ăn', '饭 饺 饿 — đồ ăn'],
  ['糸', '纟', 'mịch', 'sợi tơ', '红 给 级 — sợi, dây'],
  ['金', '钅', 'kim', 'kim loại, tiền', '钱 钟'],
  ['贝', '', 'bối', 'vỏ sò, tiền', '贵 买 卖 — tiền bạc, mua bán'],
  ['见', '', 'kiến', 'nhìn thấy', '视 觉 现'],
  ['走', '', 'tẩu', 'đi, chạy', '起 超'],
  ['足', '⻊', 'túc', 'chân', '跑 跳 路'],
  ['刀', '刂', 'đao', 'dao', '到 别 分'],
  ['力', '', 'lực', 'sức', '男 动 办'],
  ['大', '', 'đại', 'to, lớn', '太 天 头'],
  ['小', '⺌', 'tiểu', 'nhỏ', '少 当 尝'],
  ['山', '', 'sơn', 'núi', '出 岁'],
  ['田', '', 'điền', 'ruộng', '男 里 电'],
  ['雨', '', 'vũ', 'mưa', '雪 零 — thời tiết'],
  ['车', '', 'xa', 'xe', '辆 转'],
  ['衣', '衤', 'y', 'áo', '衣 裤 — quần áo'],
  ['犬', '犭', 'khuyển', 'chó', '狗 猫 — con vật'],
  ['疒', '', 'nạch', 'bệnh', '病 疼 — ốm đau'],
  ['阜', '阝', 'phụ / ấp', 'gò đất (trái) · vùng đất (phải)', '院 那 都'],
  ['彳', '', 'xích', 'bước chân', '很 得 行'],
  ['冫', '', 'băng', 'băng, lạnh', '冷 冰 — hai chấm băng'],
  ['夕', '', 'tịch', 'buổi chiều tối', '多 名 外'],
  ['十', '', 'thập', 'mười', '午 半 卖'],
  ['一', '', 'nhất', 'một', '不 下 天'],
  ['又', '', 'hựu', 'lại, tay phải', '对 友 欢 难'],
  ['儿', '', 'nhân (đi)', 'người đi, đứa trẻ', '先 兄 元'],
  ['八', '丷', 'bát', 'tám, chia ra', '分 公 只'],
  ['米', '', 'mễ', 'gạo', '米 粥'],
  ['目', '', 'mục', 'mắt', '看 睡 眼 — nhìn, ngủ'],
];
function radExamples(i){
  const [a, b] = RADS[i]; const forms = [a, b].filter(Boolean);
  const out = D.chars.filter(c => c.c !== a && c.parts.some(p => forms.includes(p.c)));
  return out.length ? out : D.chars.filter(c => forms.some(f => c.c.includes(f)) && c.c !== a);
}
let nmTab = 'pinyin', toneQ = null;
function vNhapMon(main, arg){
  if (arg) nmTab = arg;
  const g = day();
  const learnedR = RADS.filter((r, i) => S.cards['b:' + i] && S.cards['b:' + i].reps >= 1).length;
  const tabs = [['pinyin', 'Pinyin & thanh điệu'], ['ghep', 'Ghép âm'], ['net', 'Nét cơ bản & bút thuận'], ['bo', 'Bộ thủ']];
  let body = '';
  if (nmTab === 'pinyin'){
    body = `<div class="nm-grid">
      <section class="drill" style="margin-top:0"><div class="q">4 thanh + thanh nhẹ <small class="hint">— bấm để nghe, đọc to theo 3 lần</small></div>
        <div class="tones">${TONES.map(([t, py, ch, vi, how]) => `<button class="tone t${t}" data-say="${ch}"><span class="py">${py}</span><span class="han">${ch}</span><small>${vi}</small><em>${how}</em></button>`).join('')}</div>
        <p class="hint">Biến điệu cần nhớ ngay: 3 + 3 → 2 + 3 (你好 đọc ní hǎo) · 不 trước thanh 4 thành bú (不是 bú shì) · 一 trước thanh 4 thành yí, trước thanh 1–3 thành yì.</p></section>
      <section class="drill" style="margin-top:0"><div class="q">Luyện nghe thanh điệu <small class="hint">— nghe chữ, chọn thanh (phím 1–4)</small></div><div id="toneBox"></div></section>
    </div>
    <h2 class="h2">Thanh mẫu <small>phụ âm đầu · bấm để nghe chữ mẫu</small></h2>
    <div class="pygroups">${INITIALS.map(([grp, list]) => `<div class="pyg"><b>${grp}</b><div>${list.map(([x, ch, py, vi]) => `<button class="pyk" data-say="${ch}" title="${esc(vi)}"><span class="k">${x}</span><span class="e">${ch} ${py}</span><small>${esc(vi)}</small></button>`).join('')}</div></div>`).join('')}</div>
    <h2 class="h2">Vận mẫu <small>phần vần</small></h2>
    <div class="pygroups">${FINALS.map(([grp, list]) => `<div class="pyg"><b>${grp}</b><div>${list.map(([x, ch, py]) => `<button class="pyk" data-say="${ch}"><span class="k">${x}</span><span class="e">${ch} ${py}</span></button>`).join('')}</div></div>`).join('')}</div>
    <p class="hint">Quy tắc viết: ü sau j q x y viết thành u (ju, qu, xu, yu) · iou, uei, uen khi có phụ âm đầu viết gọn thành iu, ui, un · dấu thanh đặt trên a, o, e trước; không có thì đặt trên nguyên âm sau (guì, liù).</p>`;
  } else if (nmTab === 'ghep'){
    body = `<h2 class="h2" style="margin-top:0">Ghép âm pinyin <small>chọn phụ âm đầu + vần + thanh → nghe chữ thật có âm đó</small></h2><div id="pyb"></div>`;
  } else if (nmTab === 'net'){
    body = `<h2 class="h2" style="margin-top:0">8 nét cơ bản <small>mọi chữ Hán đều ghép từ các nét này · bấm chữ ví dụ để xem viết</small></h2>
    <div class="strokes">${STROKES.map(([n, py, vi, how, ex]) => `<div class="stk"><span class="g han">${n}</span><b>${vi}</b><small>${py} · ${how}</small><div>${[...ex].map(c => `<button class="ex han" data-anim="${c}">${c}</button>`).join('')}</div></div>`).join('')}</div>
    <h2 class="h2">7 quy tắc bút thuận <small>thứ tự viết — sai thứ tự thì chữ xấu và khó nhớ</small></h2>
    <div class="rules">${RULES.map(([r, c], i) => `<button class="rule" data-anim="${c}"><span class="g han">${c}</span><div><b>${i + 1}. ${r}</b><small>Bấm để xem ${c} viết từng nét</small></div></button>`).join('')}</div>
    <div class="drill"><div class="q">Bảng tập viết</div><div style="display:flex;gap:18px;align-items:center;flex-wrap:wrap"><div class="tian" id="nmHw" style="width:220px;height:220px"><span class="g" style="font-size:150px">永</span></div>
      <div style="max-width:46ch"><p>Chữ <b class="han">永</b> (vĩnh – mãi mãi) chứa gần đủ 8 nét cơ bản — người xưa dùng nó để luyện bút. Chọn một chữ bên trên để xem cách viết, rồi bấm <b>Tự viết</b> để vẽ bằng chuột / touchpad.</p>
      <div class="tools"><button class="btn" id="nmAnim">Xem viết</button><button class="btn ghost" id="nmQuiz">Tự viết</button></div></div></div></div>`;
  } else {
    body = `<div class="drill" style="margin-top:0;display:flex;gap:16px;align-items:center;flex-wrap:wrap"><div style="flex:1;min-width:280px"><div class="q" style="margin:0">${RADS.length} bộ thủ gặp nhiều nhất trong HSK1 · đã học ${learnedR}</div>
      <p class="hint" style="margin-top:4px">Bộ thủ là "mảnh ghép" của chữ: nhìn bộ là đoán được chữ thuộc nhóm nghĩa nào (讠→ nói năng, 氵→ nước, 扌→ tay). Học 5 bộ mỗi ngày, kèm âm Hán-Việt — người Việt nhớ nhanh hơn hẳn.</p></div>
      <button class="btn" id="goRad">Học & ôn bộ thủ</button></div>
      <div class="rads">${RADS.map(([a, b, hv, mean], i) => { const ex = radExamples(i).slice(0, 5); const known = S.cards['b:' + i] && S.cards['b:' + i].reps >= 1; return `<button class="rad ${PAL[i % PAL.length]} ${known ? 'known' : ''}" data-r="${i}"><span class="g han">${a}${b ? `<small>${b}</small>` : ''}</span><b>bộ ${esc(hv)}</b><span>${esc(mean)}</span><span class="exs han">${ex.map(c => c.c).join(' ')}</span></button>`; }).join('')}</div>`;
  }
  main.innerHTML = topHTML(false) + `<h1 class="h1">Nhập môn: pinyin · nét chữ · bộ thủ</h1>
    <p class="lead">Tiếng Trung không có bảng chữ cái: chữ Hán ghép từ <b>nét</b> thành <b>bộ thủ</b>, rồi bộ thủ ghép thành chữ; còn cách đọc ghi bằng <b>pinyin</b> (chữ La-tinh + dấu thanh). Ba thứ này là nền móng — học trước và ôn song song suốt HSK1.</p>
    <div class="tabs">${tabs.map(([k, t]) => `<button class="${k === nmTab ? 'on' : ''}" data-t="${k}">${t}</button>`).join('')}</div>${body}`;
  $$('.tabs button', main).forEach(b => b.onclick = () => { location.hash = '#/nhap-mon/' + b.dataset.t; });
  $$('[data-say]', main).forEach(b => b.onclick = () => speak(b.dataset.say, 'zh-CN', .7));
  if (nmTab === 'pinyin') paintTone();
  if (nmTab === 'ghep') bindPinyinBuilder(main);
  if (nmTab === 'net'){
    let cur = '永', writer = null;
    const mk = c => { if (!window.HanziWriter) { toast('Cần mạng để tải dữ liệu nét chữ.'); return null; } cur = c; const box = $('#nmHw'); box.innerHTML = ''; writer = HanziWriter.create(box, c, { width: 220, height: 220, padding: 14, strokeColor: '#2a2622', radicalColor: '#d2462f', outlineColor: '#eadfcb', delayBetweenStrokes: 260, strokeAnimationSpeed: .9 }); return writer; };
    $$('[data-anim]', main).forEach(b => b.onclick = () => { const w = mk(b.dataset.anim); if (w) { w.animateCharacter(); $('#nmHw').scrollIntoView({ block: 'center', behavior: 'smooth' }); } });
    $('#nmAnim').onclick = () => { const w = writer || mk(cur); if (w) w.animateCharacter(); };
    $('#nmQuiz').onclick = () => { const w = writer || mk(cur); if (w) { w.hideCharacter(); w.quiz({ showHintAfterMisses: 2, onComplete: d => { toast(`Xong chữ ${cur} — ${d.totalMistakes} lỗi nét.`); addXP(2, 'write'); } }); } };
  }
  if (nmTab === 'bo'){
    $('#goRad').onclick = () => { session = null; location.hash = '#/on/bo'; };
    $$('[data-r]', main).forEach(b => b.onclick = () => openRad(+b.dataset.r));
  }
}
function paintTone(){
  const box = $('#toneBox'); if (!box) return;
  const pool = D.words.filter(w => [...w.h].length === 1 && w.tn[0] >= 1 && w.tn[0] <= 4);
  if (!toneQ) toneQ = { w: pool[Math.floor(Math.random() * pool.length)], n: 0, ok: 0 };
  const w = toneQ.w;
  box.innerHTML = `<div style="display:flex;align-items:center;gap:16px;flex-wrap:wrap"><button class="btn" id="tPlay">🔊 Nghe</button><span class="hint" style="margin:0">Đúng ${toneQ.ok}/${toneQ.n}</span></div>
    <div class="tonepick">${[1, 2, 3, 4].map(t => `<button class="t${t}" data-t="${t}"><b>${t}</b><small>${['', 'ngang ˉ', 'lên ˊ', 'xuống-lên ˇ', 'rơi ˋ'][t]}</small></button>`).join('')}</div><div id="tRes"></div>`;
  const play = () => speak(w.h, 'zh-CN', .75); play();
  $('#tPlay').onclick = play;
  let done = false;
  const pick = t => {
    if (done) return; done = true; const ok = t === w.tn[0]; toneQ.n++; if (ok) toneQ.ok++;
    $$('.tonepick button', box).forEach(b => { const v = +b.dataset.t; if (v === w.tn[0]) b.classList.add('right'); else if (v === t) b.classList.add('wrong'); });
    addXP(ok ? 2 : 1, 'tone'); if (!ok) logError('zh', null, 'Thanh điệu: ' + w.h, 'thanh ' + t, `thanh ${w.tn[0]} (${w.p})`);
    $('#tRes').innerHTML = `<div class="tone-ans"><span class="han t${w.tn[0]}" style="font-size:44px">${w.h}</span><div><b class="t${w.tn[0]}" style="font-size:20px">${esc(w.p)}</b> · ${esc(w.m)}<br><small class="hint">Hán-Việt: ${esc(w.hv)}</small></div><button class="btn small" id="tNext">Câu tiếp (Enter)</button></div>`;
    $('#tNext').onclick = () => { toneQ.w = pool[Math.floor(Math.random() * pool.length)]; paintTone(); };
  };
  $$('.tonepick button', box).forEach(b => b.onclick = () => pick(+b.dataset.t));
  layerKeys = null;
  setKeys(null);
  toneKeys = e => { if (/^[1-4]$/.test(e.key) && !done) { e.preventDefault(); pick(+e.key); } else if (e.key === 'Enter' && done) { e.preventDefault(); $('#tNext').click(); } else if (e.key === ' ' && !done) { e.preventDefault(); play(); } };
}
let toneKeys = null;
function openRad(i){
  const [a, b, hv, mean, tip] = RADS[i]; const ex = radExamples(i);
  const dr = drawer(`<div class="cd-head"><div class="tian" id="rdHw" style="width:150px;height:150px"><span class="g" style="font-size:108px">${a}</span></div>
    <div class="cd-meta"><b>Bộ ${esc(hv)}</b><div class="py">${b ? `Biến thể khi đứng cạnh: <span class="han" style="font-size:30px">${b}</span>` : ''}</div><div class="hv">Nghĩa: ${esc(mean)}</div>
    <div class="tools"><button class="btn small" id="rdAnim">Xem viết</button><button class="btn small ghost" id="rdQuiz">Tự viết</button></div></div></div>
    <h3 class="h2">Gợi nhớ</h3><p>${esc(tip)}</p>
    <h3 class="h2">Chữ HSK1 có bộ này <small>${ex.length} chữ</small></h3>
    <div class="wlist">${ex.slice(0, 16).map(c => `<button class="wrow" data-ch="${c.c}" style="text-align:left;width:100%"><span class="h t${c.tn}">${c.c}</span><span class="p">${esc(c.hv.join(', '))}</span><span class="m">${esc(c.m || '')}</span><span class="hv">Bài ${c.l}</span></button>`).join('') || '<p class="hint">Chưa có chữ HSK1 nào dùng bộ này.</p>'}</div>`);
  let w = null;
  const mk = () => { if (w || !window.HanziWriter) return w; const box = $('#rdHw'); box.innerHTML = ''; w = HanziWriter.create(box, a, { width: 150, height: 150, padding: 10, strokeColor: '#2a2622', outlineColor: '#eadfcb', onLoadCharDataError: () => { box.innerHTML = `<span class="g" style="font-size:108px">${a}</span>`; toast('Chưa có dữ liệu nét cho bộ này.'); } }); return w; };
  $('#rdAnim', dr).onclick = () => { const x = mk(); if (x) x.animateCharacter(); else toast('Cần mạng để tải dữ liệu nét chữ.'); };
  $('#rdQuiz', dr).onclick = () => { const x = mk(); if (x) { x.hideCharacter(); x.quiz({ onComplete: d => { toast(`Xong — ${d.totalMistakes} lỗi nét.`); addXP(2, 'write'); } }); } };
  $$('[data-ch]', dr).forEach(x => x.onclick = () => openChar(x.dataset.ch));
  speak(a, 'zh-CN', .7);
}
function cardRadical(box, id){
  const i = +id.slice(2); const [a, b, hv, mean, tip] = RADS[i]; const isNew = !S.cards[id];
  const ex = radExamples(i).slice(0, 6);
  const back = () => `<div class="ans"><div class="m" style="font-size:24px;font-weight:800">Bộ ${esc(hv)} — ${esc(mean)}</div>${b ? `<div class="hv">Biến thể: <span class="han" style="font-size:24px">${b}</span></div>` : ''}<div class="ex">${esc(tip)}<div class="zh" style="margin-top:6px">${ex.map(c => `<span class="t${c.tn}">${c.c}</span>`).join(' ')}</div></div></div>${rateBar(id)}`;
  box.innerHTML = `<div class="mode">Bộ thủ${isNew ? ' mới' : ''} · nhớ tên Hán-Việt và nghĩa</div><div class="tian"><span class="g">${a}</span></div>` +
    (isNew ? back() : `<div class="ask" style="font-size:16px;font-weight:600;color:var(--ink-3)">Bộ gì? Nghĩa là gì? Kể 2 chữ có bộ này.</div><button class="btn" id="flip" style="margin-top:auto">Hiện đáp án</button>`);
  if (isNew){ bindRates(box, id); return; }
  const flip = () => { $('#flip').remove(); box.insertAdjacentHTML('beforeend', back()); bindRates(box, id); };
  $('#flip').onclick = flip;
  setKeys(e => { if (e.key === ' ' && $('#flip')) { e.preventDefault(); flip(); } });
}

/* ===================== tìm nhanh ===================== */
function openPalette(){
  $('#layer').innerHTML = `<div class="pal-bg"><div class="pal" role="dialog" aria-label="Tìm nhanh"><input id="palIn" placeholder="Tìm chữ Hán, pinyin không dấu, nghĩa, Hán-Việt… (Ctrl+K)" autocomplete="off"><ul id="palList"></ul></div></div>`;
  const inp = $('#palIn'), ul = $('#palList'); let items = [], sel = 0;
  const pages = [['今', 'Trang chủ', 'Kế hoạch và buổi học tối nay', '#/'], ['习', 'Ôn thẻ đến hạn', 'Bắt đầu phiên ôn', '#/on'], ['字', 'Chữ Hán', 'Theo từng bài', '#/chu'], ['句', 'Luyện câu', 'Ngữ pháp và câu', '#/cau'], ['说', 'Nghe & nói', 'Nói đuổi, chấm phát âm', '#/noi'], ['EN', 'TOEIC', 'Collocation, Part 5', '#/toeic'], ['记', 'Sổ tay & lỗi', 'Ghi chép, sổ lỗi, sao lưu', '#/so'], ['路', 'Lộ trình', '123 buổi', '#/lo-trinh'], ['听', 'Video & nghe', 'Video giảng theo bài', '#/video'], ['典', 'Tra từ điển', 'Trung – Việt – Anh', '#/tra'], ['考', 'Luyện thi', 'Kiểm tra lên cấp, đề thi thử', '#/thi'], ['一', 'Nhập môn', 'Pinyin, nét cơ bản, bộ thủ', '#/nhap-mon']];
  const paint = () => {
    const q = inp.value.trim().toLowerCase(); const qn = noTone(q).replace(/\s/g, '');
    let words = [], chars = [];
    if (q){
      const qv = noTone(q); words = D.words.filter(w => w.h.includes(q) || noTone(w.p).replace(/\s/g, '').startsWith(qn) || viHit(w.m, qv) || hvHit(w.hv, qv)).slice(0, 12);
      chars = D.chars.filter(c => c.c === q || c.hv.some(h => noTone(h) === noTone(q))).slice(0, 6);
    }
    const pg = pages.filter(p => !q || noTone(p[1]).toLowerCase().includes(qn) || p[1].toLowerCase().includes(q));
    items = [...pg.map(p => ({ k: 'p', p })), ...chars.map(c => ({ k: 'c', c })), ...words.map(w => ({ k: 'w', w }))];
    sel = Math.min(sel, Math.max(0, items.length - 1));
    ul.innerHTML = items.map((it, i) => it.k === 'p' ? `<li data-i="${i}" class="${i === sel ? 'sel' : ''}"><span class="g">${it.p[0]}</span><div>${esc(it.p[1])}<small>${esc(it.p[2])}</small></div></li>`
      : it.k === 'c' ? `<li data-i="${i}" class="${i === sel ? 'sel' : ''}"><span class="g t${it.c.tn}">${it.c.c}</span><div>Chữ ${it.c.c} · ${esc(it.c.hv.join(', '))}<small>Bài ${it.c.l}</small></div></li>`
      : `<li data-i="${i}" class="${i === sel ? 'sel' : ''}"><span class="g">${hanHTML(it.w.h, it.w.tn)}</span><div>${pyHTML(it.w.s)} · ${esc(it.w.m)}<small>${esc(it.w.hv)} · Bài ${it.w.l}</small></div></li>`).join('') || '<li><div>Không thấy kết quả.</div></li>';
    $$('li[data-i]', ul).forEach(li => li.onclick = () => go(+li.dataset.i));
  };
  const go = i => { const it = items[i]; if (!it) return; closeLayer(); if (it.k === 'p') location.hash = it.p[3]; else if (it.k === 'c') openChar(it.c.c); else openWord(it.w); };
  inp.oninput = () => { sel = 0; paint(); };
  inp.onkeydown = e => { if (e.key === 'ArrowDown') { e.preventDefault(); sel = Math.min(items.length - 1, sel + 1); paint(); } else if (e.key === 'ArrowUp') { e.preventDefault(); sel = Math.max(0, sel - 1); paint(); } else if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); go(sel); } };
  $('.pal-bg').onclick = e => { if (e.target.classList.contains('pal-bg')) closeLayer(); };
  layerKeys = e => { if (e.key === 'Escape') closeLayer(); };
  paint(); setTimeout(() => inp.focus(), 20);
}
function openQuickNote(){
  const dr = drawer(`<h2 class="h1" style="font-size:24px">Ghi nhanh</h2><p class="lead">Lưu vào Sổ tự do kèm giờ ghi.</p><textarea class="note" id="qn2" style="min-height:160px" placeholder="Điều vừa ngộ ra…"></textarea><div class="tools"><button class="btn" id="qnS">Lưu</button></div>`);
  const ta = $('#qn2', dr); setTimeout(() => ta.focus(), 30);
  $('#qnS', dr).onclick = () => { const v = ta.value.trim(); if (v) quickNote(v); closeLayer(); if (route().name === 'so') render(); };
}

/* ===================== dock & phím tắt ===================== */
$('#dock').onclick = e => {
  const b = e.target.closest('button'); if (!b) return;
  const a = b.dataset.act;
  if (a === 'search') openPalette();
  else if (a === 'review') { session = null; location.hash = '#/on'; if (route().name === 'on') render(); }
  else if (a === 'chars') location.hash = '#/chu';
  else if (a === 'sent') location.hash = '#/cau';
  else if (a === 'speak') location.hash = '#/noi';
  else if (a === 'note') openQuickNote();
  else if (a === 'five') { session = null; location.hash = '#/on/five'; if (route().name === 'on') render(); }
  else if (a === 'kb') kbToggle();
  else if (a === 'luyen') location.hash = '#/luyen';
};
let gPending = 0;
document.addEventListener('keydown', e => {
  if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); openPalette(); return; }
  if (layerKeys) { layerKeys(e); return; }
  const typing = /INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName);
  if (typing) return;
  if (keyHandler && route().name === 'on') { keyHandler(e); if (e.defaultPrevented) return; }
  if (toneKeys && route().name === 'nhap-mon' && nmTab === 'pinyin') { toneKeys(e); if (e.defaultPrevented) return; }
  if (e.key === '/') { e.preventDefault(); openPalette(); return; }
  if (e.key === 'g') { gPending = Date.now(); return; }
  if (Date.now() - gPending < 900){
    const map = { m: '#/nhap-mon', h: '#/', o: '#/on', c: '#/chu', u: '#/cau', n: '#/noi', t: '#/toeic', s: '#/so', l: '#/lo-trinh', v: '#/video', d: '#/tra', k: '#/thi' };
    if (map[e.key]) { e.preventDefault(); location.hash = map[e.key]; }
    gPending = 0;
  }
});

/* ===================== cổng mã & khởi động ===================== */
/* ===================== MỞ RỘNG 12/2026: bài theo ngày · bài soạn theo tuần · bài tập tự chấm · tiếng Hàn ===================== */
const KD = window.KO_DATA || { words: [], grammar: [], units: [], stages: [], vowels: [], vowels2: [], cons: [], cons2: [], L: [], V: [], T: [], final7: [], rules: [] };
const KW = {}; KD.words.forEach(w => { KW[w.id] = w; });
const BANK = D.bank || { p5: [], p6: [], p7: [], colloc: [], reading: [] };
const DAYS = D.days || []; const DAY_BY = {}; DAYS.forEach(x => { DAY_BY[x.d] = x; });
const LANGS = [['zh', '中', 'Tiếng Trung', 'peach'], ['ko', '한', 'Tiếng Hàn', 'mint'], ['en', 'EN', 'Tiếng Anh', 'butter']];
const LANG_OF = { zh: LANGS[0], ko: LANGS[1], en: LANGS[2] };
const mondayOf = ds => { const d = new Date(ds + 'T00:00:00'); d.setDate(d.getDate() - ((d.getDay() + 6) % 7)); return dstr(d); };
const fmtD = ds => { const d = new Date(ds + 'T00:00:00'); return `${WDL[d.getDay()]}, ${pad(d.getDate())}/${pad(d.getMonth() + 1)}`; };
const sayKo = t => speak(t, 'ko-KR', .8);
const sayEn = t => speak(t, 'en-US', .95);
const sayLang = (t, lang) => lang === 'ko' ? sayKo(t) : lang === 'en' ? sayEn(t) : speak(t, 'zh-CN', .8);
if (!S.ex) S.ex = {};
if (!S.done) S.done = {};

/* ---------- bài soạn theo tuần (tuan/<thứ 2>.json) ---------- */
const WEEKS = {}; let weeksReady = false;
async function loadWeeks(){
  try {
    const r = await fetch('tuan/index.json', { cache: 'no-cache' });
    if (r.ok){
      const idx = await r.json();
      await Promise.all((idx.weeks || []).map(async w => { try { const x = await fetch('tuan/' + w + '.json', { cache: 'no-cache' }); if (x.ok) WEEKS[w] = await x.json(); } catch (e) {} }));
    }
  } catch (e) {}
  weeksReady = true;
  const rn = route().name;
  if (Object.keys(WEEKS).length && ['ngay', 'home', 'de', 'lo-trinh'].includes(rn) && !document.querySelector('.ex.answered')) render();
}
const weekLesson = (ds, lang) => { const w = WEEKS[mondayOf(ds)]; return (w && w.days && w.days[ds] && w.days[ds][lang]) || null; };

/* ---------- ngẫu nhiên có hạt giống (bài tự sinh giữ nguyên khi tải lại) ---------- */
function rng(seed){ let h = 2166136261; for (const ch of String(seed)) h = Math.imul(h ^ ch.charCodeAt(0), 16777619); return () => { h += 0x6D2B79F5; let t = h; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
function sshuf(a, r){ a = a.slice(); for (let i = a.length - 1; i > 0; i--){ const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
function pickOpts(right, pool, n, r, key = x => x){ const seen = new Set([key(right)]); const out = [right]; for (const x of sshuf(pool, r)){ if (out.length >= n) break; const k = key(x); if (!seen.has(k) && k){ seen.add(k); out.push(x); } } const o = sshuf(out, r); return { o, a: o.indexOf(right) }; }

/* ---------- tiến độ tiếng Hàn theo lịch ---------- */
function koUnitNow(){ const t = TODAY(); let u = -1; for (const x of DAYS){ if (x.d > t) break; if (x.ko && x.ko.s >= 0) u = Math.max(u, x.ko.u); } return Math.max(u, S.settings.koUnlock || -1); }
function koCands(){ const U = koUnitNow(); if (U < 0) return []; return KD.words.filter(w => w.u <= U && !S.cards['k:' + w.id]).map(w => 'k:' + w.id); }
function cardKorean(box, id){
  const w = KW[id.slice(2)]; if (!w) { nextCard(); return; }
  const isNew = !S.cards[id];
  const back = () => `<div class="ans"><div class="m" style="font-size:21px;font-weight:700">${esc(w.m)}</div>${w.p ? `<div class="hv">Đọc là ${esc(w.p)}</div>` : ''}${w.h ? `<div class="hv">Hán tự: <span class="han">${esc(w.h)}</span> · Hán-Việt: ${esc(w.hv)}</div>` : ''}</div><div class="tools"><button class="btn small ghost" id="say">🔊 Nghe</button></div>${rateBar(id)}`;
  box.innerHTML = `<div class="mode">Tiếng Hàn · ${w.u ? 'Bài ' + w.u : 'Hangul'}${isNew ? ' — từ mới, đọc to theo giọng mẫu' : ' — đọc thành tiếng, nhớ nghĩa rồi lật'}</div><div class="ask ko" style="font-size:46px;margin-top:26px">${esc(w.k)}</div>` +
    (isNew ? back() : `<button class="btn" id="flip" style="margin-top:auto">Hiện đáp án</button>`);
  const bindBack = () => { $('#say').onclick = () => sayKo(w.k); bindRates(box, id); };
  if (isNew){ sayKo(w.k); bindBack(); return; }
  const flip = () => { $('#flip').remove(); box.insertAdjacentHTML('beforeend', back()); sayKo(w.k); bindBack(); };
  $('#flip').onclick = flip;
  setKeys(e => { if (e.key === ' ' && $('#flip')) { e.preventDefault(); flip(); } });
}

/* ===================== BÀI TẬP: hiển thị + tự chấm ===================== */
// Dạng: mcq {q,o,a,why,say?,lang?} · tf {q,a:true/false,why} · fill {q,a:[...],why} · order {toks,a,vi?} · tr {q,a,lang} · read {title,text,vi?,qs:[mcq|tf]}
const LCLS = l => l === 'zh' ? 'han' : l === 'ko' ? 'ko' : '';
const scriptCls = t => { t = String(t || ''); const lat = /[A-Za-zÀ-ỹ]/.test(t); if (!lat && /[\u3131-\u318E\uAC00-\uD7A3]/.test(t)) return 'ko'; if (!lat && /\p{Script=Han}/u.test(t)) return 'han'; return ''; };
const normAns = s => String(s || '').toLowerCase().normalize('NFC').replace(/[\s，。！？、,.!?：:；;“”"'…·\-–—]/g, '');
function exHTML(list, key, lang){
  let n = 0;
  return `<div class="exlist">${list.map((ex, i) => {
    if (ex.t === 'read'){
      const qs = ex.qs || [];
      return `<div class="readbox"><div class="rhead"><b>${esc(ex.title || 'Đọc hiểu')}</b>${ex.vi || ex.sents ? `<button class="btn small ghost" data-vi>Xem bản dịch</button>` : ''}${ex.say !== false && (lang === 'zh' || lang === 'ko' || lang === 'en') ? `<button class="btn small ghost" data-sayall="${esc(ex.text || (ex.sents || []).map(x => x[0]).join(' '))}">🔊 Nghe cả bài</button>` : ''}</div>
        ${ex.sents ? `<div class="rsents rtext">${ex.sents.map(([a, b]) => `<div class="rs" data-rs><p class="${LCLS(ex.lang || lang)}">${esc(a)}</p><p class="rv" hidden>${esc(b)}</p></div>`).join('')}</div>${(ex.gloss || []).length ? `<div class="gloss">${ex.gloss.map(g => `<button class="gl" data-gsay="${esc(g[0])}"><b class="${LCLS(ex.lang || lang)}">${esc(g[0])}</b>${g[1] ? `<i>${esc(g[1])}</i>` : ''}<span>${esc(g[2] || '')}</span></button>`).join('')}</div>` : ''}` : `<div class="rtext ${LCLS(ex.lang || lang)}">${esc(ex.text).replace(/\n/g, '<br>').replace(/\[(\d)\]/g, '<b class="blank">[$1]</b>')}</div>${ex.vi ? `<div class="rvi" hidden>${esc(ex.vi).replace(/\n/g, '<br>')}</div>` : ''}`}
        ${qs.map((q, j) => itemHTML(q, `${key}:${i}.${j}`, ++n, ex.lang || lang, true)).join('')}</div>`;
    }
    return itemHTML(ex, `${key}:${i}`, ++n, ex.lang || lang);
  }).join('')}</div>`;
}
function itemHTML(ex, k, n, lang, inRead){
  if (ex.t === 'rw') return rwHTML(ex, k, n, lang);
  const st = S.ex[k]; const done = !!st;
  const qcls = (ex.qz ? 'big ' : '') + scriptCls(ex.q);
  const head = `<div class="q"><span class="n">${n}</span><span class="${qcls}">${ex.q ? esc(ex.q).replace(/\n/g, '<br>') : ''}</span>${ex.say ? `<button class="icbtn" data-say="${esc(ex.say)}" data-sl="${ex.sayLang || lang}" title="Nghe">🔊</button>` : ''}</div>`;
  const why = ex.why || (ex.t === 'tr' || ex.t === 'order' || ex.t === 'fill' ? '' : '');
  const whyHTML = `<div class="why" ${done ? '' : 'hidden'}>${st ? `<span class="verdict ${st.ok ? 'ok' : 'no'}">${st.ok ? 'Đúng' : 'Sai'}</span> ` : ''}${ex.t === 'fill' || ex.t === 'order' ? `Đáp án: <b class="${LCLS(lang)}">${esc(Array.isArray(ex.a) ? ex.a[0] : ex.a)}</b>${ex.p ? ' · ' + esc(ex.p) : ''}${ex.vi ? ' — ' + esc(ex.vi) : ''}<br>` : ''}${esc(why)}</div>`;
  let body = '';
  if (ex.t === 'mcq'){
    const ocls = ex.o.some(o => String(o).length > 14) ? 'txt' : 'mid';
    body = `<div class="eopts ${ex.o.some(o => String(o).length > 28) ? 'col' : ''}">${ex.o.map((o, j) => `<button class="${ocls} ${scriptCls(o)} ${done && j === ex.a ? 'right' : ''} ${done && st.v === j && j !== ex.a ? 'wrong' : ''}" data-j="${j}" ${done ? 'disabled' : ''}>${String.fromCharCode(65 + j)}. ${esc(o)}</button>`).join('')}</div>`;
  } else if (ex.t === 'tf'){
    body = `<div class="eopts">${[['Đúng', true], ['Sai', false]].map(([t, v]) => `<button class="mid ${done && v === ex.a ? 'right' : ''} ${done && st.v === v && v !== ex.a ? 'wrong' : ''}" data-tf="${v}" ${done ? 'disabled' : ''}>${t}</button>`).join('')}</div>`;
  } else if (ex.t === 'fill'){
    body = `<div class="erow"><input class="einput ${ex.fuzzy ? '' : LCLS(lang)}" value="${done ? esc(st.v) : ''}" ${done ? 'disabled' : ''} placeholder="${ex.fuzzy ? 'Gõ nghĩa tiếng Việt…' : 'Gõ đáp án…'}"><button class="btn small" data-chk ${done ? 'disabled' : ''}>Kiểm tra</button><button class="btn small ghost" data-kbopen2="${ex.fuzzy ? 'vi' : lang}" title="Bàn phím trên trang">⌨</button></div>`;
  } else if (ex.t === 'order'){
    const toks = ex.toks || [];
    body = `<div class="otiles ${LCLS(lang)}" data-ans="">${done ? `<span class="${LCLS(lang)}">${esc(st.v)}</span>` : ''}</div><div class="otiles pool ${LCLS(lang)}">${done ? '' : toks.map((t, j) => `<button class="tile ${LCLS(lang)}" data-tk="${j}">${esc(t)}</button>`).join('')}</div>${done ? '' : '<div class="tools"><button class="btn small" data-chk>Kiểm tra</button><button class="btn small ghost" data-reset>Xếp lại</button></div>'}`;
  } else if (ex.t === 'tr'){
    body = `<textarea class="note etr ${LCLS(ex.lang || lang)}" placeholder="Viết câu của bạn…">${done ? esc(st.v) : ''}</textarea><div class="tools"><button class="btn small" data-show>Xem đáp án tham khảo</button><button class="btn small ghost" data-claude>Gửi Claude chấm</button></div><div class="why" ${done ? '' : 'hidden'}>Tham khảo: <b class="${LCLS(ex.lang || lang)}">${esc(ex.a)}</b>${ex.why ? '<br>' + esc(ex.why) : ''}</div>`;
    return `<div class="ex ${done ? 'answered' : ''}" data-k="${k}" data-t="tr">${head}${body}</div>`;
  }
  return `<div class="ex ${inRead ? 'inread' : ''} ${done ? 'answered' : ''}" data-k="${k}" data-t="${ex.t}">${head}${body}${whyHTML}</div>`;
}
function flatEx(list){ const out = []; list.forEach(ex => { if (ex.t === 'read') (ex.qs || []).forEach(q => out.push(q)); else out.push(ex); }); return out; }
function exAt(list, k){ const m = k.match(/:(\d+)(?:\.(\d+))?$/); const a = list[+m[1]]; return m[2] != null ? a.qs[+m[2]] : a; }
function bindEx(root, list, lang, onAnswer){
  const mark = (el, ex, k, ok, v) => {
    S.ex[k] = { ok, v, t: Date.now() }; save();
    addXP(ok ? 2 : 1, 'drill');
    if (!ok) logError(lang === 'en' ? 'en' : lang === 'ko' ? 'ko' : 'zh', null, ex.q || (ex.toks || []).join(' '), String(v), Array.isArray(ex.a) ? ex.a[0] : (ex.t === 'mcq' ? ex.o[ex.a] : String(ex.a)));
    el.classList.add('answered');
    const w = $('.why', el); if (w){ w.hidden = false; w.insertAdjacentHTML('afterbegin', `<span class="verdict ${ok ? 'ok' : 'no'}">${ok ? 'Đúng' : 'Sai'}</span> ` + ((ex.t === 'fill' || ex.t === 'order') ? `Đáp án: <b class="${LCLS(lang)}">${esc(Array.isArray(ex.a) ? ex.a[0] : ex.a)}</b>${ex.vi ? ' — ' + esc(ex.vi) : ''}<br>` : '')); }
    if (onAnswer) onAnswer();
  };
  $$('.ex', root).forEach(el => {
    const k = el.dataset.k; const ex = exAt(list, k); if (!ex) return;
    if (ex.t === 'rw') { bindRw(el, ex, k, lang, onAnswer); return; }
    $$('[data-j]', el).forEach(b => b.onclick = () => { if (S.ex[k]) return; const j = +b.dataset.j; const ok = j === ex.a; b.classList.add(ok ? 'right' : 'wrong'); if (!ok) $(`[data-j="${ex.a}"]`, el).classList.add('right'); $$('[data-j]', el).forEach(x => x.disabled = true); mark(el, ex, k, ok, j); });
    $$('[data-tf]', el).forEach(b => b.onclick = () => { if (S.ex[k]) return; const v = b.dataset.tf === 'true'; const ok = v === ex.a; b.classList.add(ok ? 'right' : 'wrong'); if (!ok) $(`[data-tf="${ex.a}"]`, el).classList.add('right'); $$('[data-tf]', el).forEach(x => x.disabled = true); mark(el, ex, k, ok, v); });
    if (ex.t === 'fill'){
      const inp = $('.einput', el), chk = $('[data-chk]', el);
      const kbb = $('[data-kbopen2]', el); if (kbb) kbb.onclick = () => { KB.target = inp; kbToggle(kbb.dataset.kbopen2); inp.focus(); };
      const go = () => { if (S.ex[k] || !inp.value.trim()) return; const v = inp.value.trim(); const ok = ex.fuzzy ? simBest(v, Array.isArray(ex.a) ? ex.a : [ex.a], 'vi').s >= .72 : (Array.isArray(ex.a) ? ex.a : [ex.a]).some(a => normAns(a) === normAns(v)); inp.disabled = true; chk.disabled = true; mark(el, ex, k, ok, v); };
      if (chk) chk.onclick = go; if (inp) inp.onkeydown = e => { if (e.key === 'Enter') go(); };
    }
    if (ex.t === 'order' && !S.ex[k]){
      const ans = $('.otiles[data-ans]', el); const picked = [];
      const paint = () => { ans.innerHTML = picked.map(j => `<button class="tile ${LCLS(lang)}" data-back="${j}">${esc(ex.toks[j])}</button>`).join(''); $$('[data-back]', ans).forEach(b => b.onclick = () => { const j = +b.dataset.back; picked.splice(picked.indexOf(j), 1); $(`[data-tk="${j}"]`, el).classList.remove('used'); paint(); }); };
      $$('[data-tk]', el).forEach(b => b.onclick = () => { if (b.classList.contains('used')) return; b.classList.add('used'); picked.push(+b.dataset.tk); paint(); if (lang !== 'en') sayLang(ex.toks[+b.dataset.tk], lang); });
      $('[data-reset]', el).onclick = () => { picked.length = 0; $$('[data-tk]', el).forEach(b => b.classList.remove('used')); paint(); };
      $('[data-chk]', el).onclick = () => { if (picked.length < ex.toks.length) { toast('Xếp hết các mảnh trước đã.'); return; } const v = picked.map(j => ex.toks[j]).join(lang === 'zh' ? '' : ' '); const ok = normAns(v) === normAns(ex.a); $$('.pool, .tools', el).forEach(x => x.remove()); ans.innerHTML = `<span class="${LCLS(lang)}">${esc(v)}</span>`; mark(el, ex, k, ok, v); if (lang !== 'en') sayLang(ex.a, lang); };
    }
    if (ex.t === 'tr'){
      const ta = $('.etr', el);
      $('[data-show]', el).onclick = () => { const w = $('.why', el); w.hidden = false; if (!S.ex[k]) { S.ex[k] = { ok: true, v: ta.value.trim(), t: Date.now() }; save(); addXP(2, 'drill'); el.classList.add('answered'); if (onAnswer) onAnswer(); } };
      $('[data-claude]', el).onclick = () => { if (!ta.value.trim()) { toast('Viết câu của bạn trước đã.'); return; } const L = LANG_OF[ex.lang || lang] || LANGS[0]; toClaude(`Chấm câu dịch sang ${L[2] === 'TOEIC' ? 'tiếng Anh' : L[2].toLowerCase()} theo [Đúng/Sai] → [giải thích lỗi] → [câu chuẩn${ex.lang === 'zh' || lang === 'zh' ? ' + pinyin' : ''} + nghĩa]:\nĐề: ${ex.q}\nBài làm của tôi: ${ta.value.trim()}\nĐáp án tham khảo: ${ex.a}`); };
    }
    $$('[data-say]', el).forEach(b => b.onclick = e => { e.stopPropagation(); sayLang(b.dataset.say, b.dataset.sl); });
  });
  $$('[data-vi]', root).forEach(b => b.onclick = () => { const box = b.closest('.readbox'); const vs = $$('.rvi, .rv', box); const show = vs.some(v => v.hidden); vs.forEach(v => v.hidden = !show); b.textContent = show ? 'Ẩn bản dịch' : 'Xem bản dịch'; });
  $$('[data-rs]', root).forEach(x => x.onclick = () => { const v = $('.rv', x); v.hidden = !v.hidden; });
  $$('[data-gsay]', root).forEach(x => x.onclick = () => sayLang(x.dataset.gsay, lang));
  $$('[data-sayall]', root).forEach(b => b.onclick = () => sayLang(b.dataset.sayall, lang));
}
function exScore(list, key){ let n = 0, ok = 0, done = 0; flatEx(list).forEach((ex, i) => {}); const walk = (ex, k) => { if (ex.t === 'read') (ex.qs || []).forEach((q, j) => walk(q, `${k}.${j}`)); else { n++; const s = S.ex[k]; if (s){ done++; if (s.ok) ok++; } } }; list.forEach((ex, i) => walk(ex, `${key}:${i}`)); return { n, ok, done }; }

/* ===================== BÀI TỰ SINH (khi tuần đó chưa có bài soạn) ===================== */
function zhAuto(l, seed, n = 8){
  const r = rng(seed); const L = Math.max(1, l);
  const own = D.words.filter(w => w.l === L), pool = D.words.filter(w => w.l <= L);
  const out = [];
  sshuf(own, r).slice(0, n).forEach((w, i) => {
    const kind = i % 3;
    if (kind === 0){ const { o, a } = pickOpts(w.m, pool.map(x => x.m), 4, r); out.push({ t: 'mcq', q: w.h, qz: true, o, a, why: `${w.h} ${w.p} — ${w.m} · Hán-Việt: ${w.hv}` }); }
    else if (kind === 1){ const { o, a } = pickOpts(w.h, pool.map(x => x.h), 4, r); out.push({ t: 'mcq', q: `Chữ nào nghĩa là “${w.m}”?`, o, a, oz: true, why: `${w.h} ${w.p} · Hán-Việt: ${w.hv}` }); }
    else { const { o, a } = pickOpts(w.p, pool.map(x => x.p), 4, r); out.push({ t: 'mcq', q: w.h, qz: true, o, a, why: `${w.h} đọc ${w.p} — ${w.m}`, say: w.h }); }
  });
  const sents = (SEN_BY_L[L] || []).filter(s => s.toks.some(k => /\p{Script=Han}/u.test(k.t)));
  sshuf(sents, r).slice(0, 2).forEach(s => {
    const cand = s.toks.filter(k => pool.some(w => w.h === k.t)); if (!cand.length) return;
    const tk = cand[Math.floor(r() * cand.length)];
    const { o, a } = pickOpts(tk.t, pool.map(x => x.h), 4, r);
    out.push({ t: 'mcq', q: s.toks.map(k => k === tk ? '＿＿' : k.t).join(''), qz: true, o, a, oz: true, why: `${s.zh} — ${s.vi}` });
  });
  sshuf(sents, r).slice(0, 2).forEach(s => {
    const toks = s.toks.filter(k => !/^[\s，。！？、,.!?：:；;“”]$/.test(k.t)).map(k => k.t);
    if (toks.length >= 3) out.push({ t: 'order', q: 'Sắp xếp thành câu đúng', toks: sshuf(toks, r), a: toks.join(''), vi: s.vi });
  });
  const rd = BANK.reading.filter(x => x.l <= Math.max(3, L)).slice(-2);
  const pick = rd.length ? rd[Math.floor(r() * rd.length)] : null;
  if (pick) out.push({ t: 'read', title: 'Đọc hiểu (không pinyin)', text: pick.zh, vi: pick.vi, qs: pick.qs });
  const s1 = sshuf(sents, r)[0]; if (s1) out.push({ t: 'tr', q: s1.vi, a: s1.zh, lang: 'zh', why: 'Gõ chữ Hán thuần, không pinyin.' });
  return out;
}
const HANGUL_SETS = () => [KD.vowels.map(v => v.j), KD.cons.map(c => c.j), null, KD.cons2.map(c => c.j), KD.vowels2.map(v => v.j)];
const compose = (l, v, t = 0) => String.fromCharCode(0xAC00 + (l * 21 + v) * 28 + t);
function koAuto(plan, seed){
  const r = rng(seed); const out = [];
  if (!plan || plan.s < 0){
    KD.vowels.slice(0, 6).forEach(v => { const { o, a } = pickOpts(v.r, KD.vowels.map(x => x.r), 4, r); out.push({ t: 'mcq', q: `Nguyên âm ${v.j} đọc là?`, o, a, say: v.ex, sayLang: 'ko', why: `${v.j} = ${v.r} (gần “${v.vn}”), ví dụ ${v.ex}` }); });
    return out;
  }
  if (plan.lv === 'Hangul'){
    const s = plan.s;
    const sets = HANGUL_SETS();
    if (s === 0 || s === 1 || s === 3 || s === 4){
      const src = s === 0 ? KD.vowels : s === 1 ? KD.cons : s === 3 ? KD.cons2 : KD.vowels2;
      sshuf(src, r).slice(0, 8).forEach((x, i) => {
        if (i % 2 === 0){ const { o, a } = pickOpts(x.r, src.map(y => y.r), 4, r); out.push({ t: 'mcq', q: `Chữ ${x.j} đọc là?`, o, a, why: `${x.j}: ${x.r} — ${x.vn}. Ví dụ ${x.ex} ${x.exm || ''}` }); }
        else { const { o, a } = pickOpts(x.ex, src.map(y => y.ex), 4, r); out.push({ t: 'mcq', q: 'Nghe và chọn chữ đúng', say: x.ex, sayLang: 'ko', o, a, oz: true, why: `${x.ex} (${x.j} ${x.r})` }); }
      });
    } else if (s === 2 || s === 8 || s === 9){
      for (let i = 0; i < 8; i++){ const L = [0, 2, 3, 5, 6, 7, 9, 11, 12, 18][Math.floor(r() * 10)], V = [0, 4, 8, 13, 18, 20, 2, 6][Math.floor(r() * 8)]; const syl = compose(L, V); const opts = new Set([syl]); while (opts.size < 4) opts.add(compose([0, 2, 3, 5, 6, 7, 9, 11, 12, 18][Math.floor(r() * 10)], [0, 4, 8, 13, 18, 20][Math.floor(r() * 6)])); const o = sshuf([...opts], r); out.push({ t: 'mcq', q: 'Nghe và chọn âm tiết đúng', say: syl, sayLang: 'ko', o, a: o.indexOf(syl), oz: true, why: `${syl} = ${KD.L[L]} + ${KD.V[V]}` }); }
      KD.words.filter(w => w.u === 0).slice(0, 30).filter((w, i) => r() < .3).slice(0, 4).forEach(w => { const { o, a } = pickOpts(w.m, KD.words.filter(x => x.u === 0).map(x => x.m), 4, r); out.push({ t: 'mcq', q: w.k, qz: true, say: w.k, sayLang: 'ko', o, a, why: `${w.k} — ${w.m}${w.h ? ` (Hán tự ${w.h}, Hán-Việt ${w.hv})` : ''}` }); });
    } else {
      const ws = KD.words.filter(w => w.p);
      sshuf(ws, r).slice(0, 8).forEach(w => { const wrong = [w.k.replace(/\s/g, ''), '[' + w.k + ']'].filter(x => x !== w.p); const { o, a } = pickOpts(w.p, [...wrong, ...ws.map(x => x.p)], 3, r); out.push({ t: 'mcq', q: `${w.k} đọc là?`, qz: false, lang: 'ko', say: w.k, sayLang: 'ko', o, a, why: `${w.k} → ${w.p} (${w.m}). Xem quy tắc ở Tiếng Hàn → Phát âm.` }); });
    }
    return out;
  }
  const U = plan.u; const own = KD.words.filter(w => w.u === U), pool = KD.words.filter(w => w.u <= Math.max(U, 1) && w.u > 0);
  sshuf(own.length ? own : pool, r).slice(0, 8).forEach((w, i) => {
    if (i % 3 === 0){ const { o, a } = pickOpts(w.m, pool.map(x => x.m), 4, r); out.push({ t: 'mcq', q: w.k, qz: true, say: w.k, sayLang: 'ko', o, a, why: `${w.k} — ${w.m}${w.h ? ` · ${w.h} (${w.hv})` : ''}` }); }
    else if (i % 3 === 1){ const { o, a } = pickOpts(w.k, pool.map(x => x.k), 4, r); out.push({ t: 'mcq', q: `Từ nào nghĩa là “${w.m}”?`, o, a, oz: true, why: `${w.k} — ${w.m}` }); }
    else { const { o, a } = pickOpts(w.k, pool.map(x => x.k), 4, r); out.push({ t: 'mcq', q: 'Nghe và chọn từ đúng', say: w.k, sayLang: 'ko', o, a, oz: true, why: `${w.k} — ${w.m}` }); }
  });
  koGrammarOf(U).forEach(g => { const others = KD.grammar.filter(x => x.lv === g.lv && x !== g).map(x => x.ex[1]); const { o, a } = pickOpts(g.ex[1], others, 4, r); out.push({ t: 'mcq', q: g.ex[0], lang: 'ko', say: g.ex[0], sayLang: 'ko', o, a, why: `${g.f}: ${g.m}` }); });
  const g0 = koGrammarOf(U)[0]; if (g0) out.push({ t: 'tr', q: g0.ex[1], a: g0.ex[0], lang: 'ko', why: `Dùng mẫu ${g0.f}.` });
  return out;
}
function koGrammarOf(u){ const sc1 = KD.grammar.filter(g => g.lv === 'SC1'); if (u < 1 || u > 14) return []; const a = Math.floor((u - 1) * sc1.length / 14), b = Math.floor(u * sc1.length / 14); return sc1.slice(a, Math.max(a + 1, b)); }
const ALL_P5 = () => [...D.p5.map(x => Object.assign({ lv: 2 }, x)), ...BANK.p5];
function p5Ex(x){ return { t: 'mcq', q: x.q, o: x.o, a: x.a, why: x.why, lang: 'en' }; }
function blankRead(p){ return { t: 'read', title: p.title, text: p.text, lang: 'en', say: false, qs: p.qs.map((q, j) => ({ t: 'mcq', q: q.q || `Chỗ trống [${j + 1}]`, o: q.o, a: q.a, why: q.why, lang: 'en' })) }; }
function weekPool(lang, field = 'test'){ const out = []; Object.values(WEEKS).forEach(w => { if (w[field] && w[field][lang]) out.push(...w[field][lang]); if (w.days) Object.values(w.days).forEach(d => { if (d[lang] && d[lang].ex) out.push(...d[lang].ex); }); }); return out; }
function enAuto(plan, seed){
  const r = rng(seed); const lv = plan ? plan.lv : '650–750';
  const hard = lv === '850+' ? 3 : lv === '750–850' ? 2.5 : 2;
  const p5 = sshuf(ALL_P5(), r).sort((a, b) => Math.abs((a.lv || 2) - hard) - Math.abs((b.lv || 2) - hard));
  const part = plan ? plan.part : 'p5';
  const colloc = [...D.colloc, ...BANK.colloc];
  if (part === 'p6') return [blankRead(BANK.p6[Math.floor(r() * BANK.p6.length)]), ...p5.slice(0, 4).map(p5Ex)];
  if (part === 'p7') return [blankRead(BANK.p7[Math.floor(r() * BANK.p7.length)]), ...p5.slice(0, 3).map(p5Ex)];
  if (part === 'p5v') return sshuf(colloc, r).slice(0, 10).map((c, i) => {
    if (i % 2){ const { o, a } = pickOpts(c.vi, colloc.map(x => x.vi), 4, r); return { t: 'mcq', q: c.en, lang: 'en', say: c.en, sayLang: 'en', o, a, why: c.ex }; }
    const parts = c.en.split(' '); const key = parts.length > 1 ? parts[parts.length - 1] : c.en;
    const re = new RegExp('\\b' + key.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '\\b', 'i');
    if (!re.test(c.ex)) { const { o, a } = pickOpts(c.en, colloc.map(x => x.en), 4, r); return { t: 'mcq', q: `Cụm nào nghĩa là “${c.vi}”?`, o, a, lang: 'en', why: c.ex }; }
    const others = colloc.map(x => x.en.split(' ').pop()).filter(x => x.toLowerCase() !== key.toLowerCase());
    const { o, a } = pickOpts(key, others, 4, r); return { t: 'mcq', q: c.ex.replace(re, '-------'), o, a, lang: 'en', why: `${c.en} — ${c.vi}` };
  });
  if (part === 'p7m') return [blankRead(BANK.p7[Math.floor(r() * BANK.p7.length)]), blankRead(BANK.p6[Math.floor(r() * BANK.p6.length)]), ...p5.slice(0, 8).map(p5Ex)];
  return p5.slice(0, 10).map(p5Ex);
}

/* ===================== NỘI DUNG MỘT BUỔI ===================== */
function addRw(L, lang, ds){
  if (!L || L.src !== 'auto' || !L.plan) return L; const r = rng(ds + lang + 'rw'); const out = [];
  if (lang === 'zh' && L.plan.l) sshuf(D.sentences.filter(s => s.l === L.plan.l), r).slice(0, 3).forEach((s, i) => out.push(i === 2 ? { t: 'rw', k: 'x2vi', q: s.zh, a: [s.vi], to: 'vi', say: s.zh } : { t: 'rw', k: 'vi2x', q: s.vi, a: [s.zh], to: 'zh' }));
  if (lang === 'ko' && L.plan.lv === 'SC1') koGrammarOf(L.plan.u).slice(0, 2).forEach(g => out.push({ t: 'rw', k: 'vi2x', q: g.ex[1], a: [g.ex[0]], h: g.f, to: 'ko' }));
  if (lang === 'ko' && L.plan.lv === 'Hangul' && L.plan.s >= 2) sshuf(KD.words.filter(w => w.u === 0), r).slice(0, 3).forEach(w => out.push({ t: 'rw', k: 'word', q: w.m, a: [w.k], to: 'ko', h: 'Viết bằng Hangul' }));
  if (lang === 'en') sshuf(B2.rw.filter(x => x.lang === 'en' && x.k !== 'para'), r).slice(0, 3).forEach(x => out.push({ t: 'rw', k: x.k, q: x.q, a: x.a, h: x.h, to: 'en' }));
  L.ex = [...(L.ex || []).filter(e => e.t !== 'tr'), ...out]; return L;
}
function lessonFor(ds, lang){
  const plan = (DAY_BY[ds] || {})[lang] || null;
  const wk = weekLesson(ds, lang);
  const L0 = addRw(lessonCore(ds, lang, plan, wk), lang, ds);
  if (L0 && S.settings.tired[ds]) { L0.ex = (L0.ex || []).slice(0, 5); L0.steps = [['Bản nhẹ: 5 câu + ôn từ', 10]]; L0.goal = 'Hôm nay mệt — chỉ 5 câu, vẫn tính là giữ lửa. ' + (L0.goal || ''); }
  return L0;
}
function lessonCore(ds, lang, plan, wk){
  if (wk) return Object.assign({ src: 'week', plan }, wk, { ex: wk.ex || [] });
  const seed = ds + lang;
  if (lang === 'zh'){
    if (!plan) return null;
    const l = plan.l || 0;
    const words = l ? D.words.filter(w => w.l === l) : [];
    const g = D.grammar.find(x => x.l === l);
    const steps = plan.kind === 'phon' ? [['Nhập môn pinyin', 30], ['Ghép âm + 4 thanh', 30], ['8 nét cơ bản', 20], ['Ôn thẻ', 10]]
      : plan.kind === 'practice' ? [['Ôn thẻ đến hạn', 10], ['Trắc nghiệm + điền từ', 20], ['Đọc hiểu + xếp câu', 20], ['Tập viết 6 chữ', 10]]
      : plan.kind === 'test' ? [['Làm đề có giờ', 40], ['Chữa từng câu', 40], ['Ghi lỗi vào sổ', 10]]
      : [['Video bài mới', 20], ['Từ mới + chiết tự', 25], ['Ngữ pháp', 20], ['Bài tập', 20], ['Tập viết', 5]];
    return { src: 'auto', plan, title: plan.t, goal: plan.f, steps, video: plan.v,
      vocab: words.map(w => ({ w: w.h, p: w.p, m: w.m, hv: w.hv })), grammar: g ? g.points.map(p => ({ t: p })) : [],
      write: [...new Set(words.map(w => [...w.h]).flat().filter(c => C[c]))].slice(0, 8),
      ex: plan.kind === 'phon' ? [] : zhAuto(l, seed, plan.kind === 'practice' ? 10 : 8) };
  }
  if (lang === 'ko'){
    if (!plan) return null;
    const isH = plan.lv === 'Hangul';
    const words = isH ? (plan.s >= 6 ? KD.words.filter(w => w.u === 0 && w.p) : plan.s >= 2 ? KD.words.filter(w => w.u === 0 && !w.p).slice(0, 14) : []) : KD.words.filter(w => w.u === plan.u);
    const gr = isH ? [] : koGrammarOf(plan.u).map(g => ({ t: g.f, vi: g.m, ex: [[g.ex[0], '', g.ex[1]]] }));
    const sets = HANGUL_SETS();
    const write = isH ? ((sets[plan.s] || []).filter(j => (KD.vowels.concat(KD.cons, KD.cons2)).some(x => x.j === j && x.s))) : [];
    return { src: 'auto', plan, title: plan.t, goal: isH ? 'Đọc đúng, viết đúng thứ tự nét; nghe giọng mẫu và đọc to theo.' : `Từ vựng + ngữ pháp bài ${plan.u}`, hangul: isH ? plan.s : null,
      steps: isH ? [['Xem bảng chữ + nghe', 15], ['Viết từng chữ', 15], ['Bài tập nghe – đọc', 15]] : [['Từ mới', 15], ['Ngữ pháp', 15], ['Bài tập', 15]],
      vocab: words.map(w => ({ w: w.k, p: w.p, m: w.m, h: w.h, hv: w.hv })), grammar: gr, write, ex: koAuto(plan, seed) };
  }
  if (lang === 'en'){
    if (!plan) return null;
    const vocab = plan.part === 'p5v' ? sshuf([...D.colloc, ...BANK.colloc], rng(seed + 'v')).slice(0, 10).map(c => ({ w: c.en, m: c.vi, ex: c.ex })) : [];
    return { src: 'auto', plan, title: plan.t, goal: plan.f + ` · độ khó ${plan.lv}`, steps: [['Làm bài có giờ', 25], ['Đọc giải thích từng câu', 15], ['Ghi bẫy vào sổ', 5]], vocab, grammar: [], ex: enAuto(plan, seed) };
  }
  return null;
}
function lessonDone(ds, lang){ return !!S.done[ds + ':' + lang]; }

/* ===================== TRANG: BÀI HỌC THEO NGÀY ===================== */
function vDay(main){
  const parts = location.hash.replace(/^#\/?/, '').split('/');
  let ds = parts[1] && /^\d{4}-\d{2}-\d{2}$/.test(parts[1]) ? parts[1] : TODAY();
  const day0 = DAY_BY[ds];
  const dayLangs = day0 && !day0.off ? (day0.order || LANGS.map(([k]) => k).filter(k => day0[k])) : ['zh'];
  let lang = parts[2] || dayLangs.find(k => !lessonDone(ds, k)) || dayLangs[0];
  const idx = DAYS.findIndex(x => x.d === ds);
  const prev = idx > 0 ? DAYS[idx - 1].d : null, next = idx >= 0 && idx < DAYS.length - 1 ? DAYS[idx + 1].d : null;
  const wk = WEEKS[mondayOf(ds)];
  if (!day0 || day0.off){
    main.innerHTML = topHTML(false) + `<h1 class="h1">${fmtD(ds)}</h1><p class="lead">${day0 && day0.off ? esc(day0.off) + ' — nghỉ cho đã. Muốn giữ lửa thì ôn 5 phút thẻ đến hạn.' : 'Chủ nhật nghỉ hẳn (hoặc ngày ngoài lộ trình). Ôn thẻ 5 phút là đủ giữ lửa.'}</p>
      <div class="tools">${prev ? `<a class="btn ghost" href="#/ngay/${prev}">← Buổi trước</a>` : ''}${next ? `<a class="btn ghost" href="#/ngay/${next}">Buổi sau →</a>` : ''}<a class="btn" href="#/on">Ôn thẻ</a></div>`;
    return;
  }
  const L = lessonFor(ds, lang);
  const key = `d:${ds}:${lang}`;
  const tabs = LANGS.filter(([k]) => day0[k]).map(([k, g, name, col]) => { const ll = lessonFor(ds, k); const sc = ll ? exScore(ll.ex, `d:${ds}:${k}`) : { n: 0, done: 0 }; return `<button class="${k === lang ? 'on' : ''}" data-lang="${k}"><span class="lg ${col}">${g}</span>${name}${lessonDone(ds, k) ? ' ✓' : sc.n ? ` <small>${sc.done}/${sc.n}</small>` : ''}</button>`; }).join('');
  const sc = L ? exScore(L.ex, key) : { n: 0, ok: 0, done: 0 };
  const evening = (day0.order || LANGS.map(([k]) => k).filter(k => day0[k])).map(k => ['', LANG_OF[k][2], day0[k].min || 45]);
  let tcur = 19 * 60; evening.forEach(e => { e[0] = `${pad(Math.floor(tcur / 60))}:${pad(tcur % 60)}`; tcur += e[2]; });
  let body = '';
  if (!L) body = `<p class="hint">Chưa có bài cho phần này.</p>`;
  else {
    const lc = LCLS(lang);
    const vocabHTML = (L.vocab || []).length ? `<h2 class="h2">Từ mới <small>bấm để nghe${lang === 'zh' ? ', bấm chữ để xem chiết tự và thứ tự nét' : ''}</small></h2><div class="vtable vt-${lang}">${L.vocab.map(v => `<div class="vrow" data-w="${esc(v.w)}"><span class="w ${lc}">${esc(v.w)}</span><span class="p">${esc(v.p || v.r || '')}</span><span class="m">${esc(v.m)}${v.ex ? `<small>${esc(v.ex)}</small>` : ''}${v.note ? `<small>${esc(v.note)}</small>` : ''}</span><span class="hv">${v.h ? `<span class="han">${esc(v.h)}</span> ` : ''}${esc(v.hv || '')}</span></div>`).join('')}</div>` : '';
    const grHTML = (L.grammar || []).length ? `<h2 class="h2">Ngữ pháp & mẫu câu</h2><div class="gcards">${L.grammar.map(g => `<div class="gcard"><b class="${scriptCls(g.t)}">${esc(g.t)}</b>${g.vi ? `<p>${esc(g.vi)}</p>` : ''}${(g.ex || []).map(e => `<div class="gex"><button class="icbtn" data-say="${esc(e[0])}">🔊</button><span class="${scriptCls(e[0]) || (lang === 'en' ? '' : lc)}">${esc(e[0])}</span>${e[1] ? `<small>${esc(e[1])}</small>` : ''}${e[2] ? `<em>${esc(e[2])}</em>` : ''}</div>`).join('')}</div>`).join('')}</div>` : '';
    const wrHTML = (L.write || []).length ? `<h2 class="h2">Tập viết <small>${lang === 'zh' ? 'bấm chữ: xem từng nét theo thứ tự rồi tự viết' : 'bấm chữ: xem thứ tự nét'}</small></h2><div class="wgrid">${L.write.map(c => `<button class="wchip ${lc}" data-wr="${esc(c)}">${esc(c)}</button>`).join('')}</div>` : '';
    const hangulHTML = lang === 'ko' && L.hangul != null && L.hangul >= 0 ? `<div class="tools"><a class="btn small ghost" href="#/han/${[0, 1, 4, 5].includes(L.hangul) ? 'chu' : L.hangul >= 5 ? 'am' : 'ghep'}">Mở bảng ${[5, 6, 7].includes(L.hangul) ? 'quy tắc phát âm' : L.hangul === 2 ? 'ghép chữ' : 'chữ cái'}</a></div>` : '';
    const zhPhon = lang === 'zh' && L.plan && L.plan.kind === 'phon' ? `<div class="tools"><a class="btn small" href="#/nhap-mon/pinyin">Pinyin & thanh điệu</a><a class="btn small ghost" href="#/nhap-mon/ghep">Ghép âm</a><a class="btn small ghost" href="#/nhap-mon/net">8 nét cơ bản</a></div>` : '';
    body = `<div class="lesson-head ${LANG_OF[lang][3]}"><div><span class="kind">${esc(LANG_OF[lang][2])}${L.plan && L.plan.min ? ' · ' + L.plan.min + ' phút' : ''}${L.src === 'week' ? ' · bài soạn tuần này' : ''}</span><h2 class="${lang === 'zh' ? '' : ''}">${esc(L.title || (L.plan && L.plan.t) || '')}</h2>${L.goal ? `<p>${esc(L.goal)}</p>` : ''}</div>
      <div class="lh-r"><b>${sc.done}/${sc.n}</b><small>câu đã làm${sc.done ? ` · đúng ${sc.ok}` : ''}</small></div></div>
      ${(L.steps || []).length ? `<div class="steps">${L.steps.map(st => { const [a, m] = Array.isArray(st) ? st : [st.t, st.min]; return `<button class="stepc" data-timer="${esc(a)}" data-min="${m}"><b>${esc(a)}</b><small>${m} phút · bấm giờ</small></button>`; }).join('')}</div>` : ''}
      ${L.intro ? `<div class="intro">${esc(L.intro).replace(/\n/g, '<br>')}</div>` : ''}
      ${L.video ? `<div class="tools">${/^https?:/.test(L.video) ? `<a class="btn small" href="${esc(L.video)}" target="_blank" rel="noopener">▶ Video bài giảng</a>` : `<a class="btn small ghost" href="#/video">▶ ${esc(L.video)}</a>`}</div>` : ''}
      ${zhPhon}${hangulHTML}${vocabHTML}${grHTML}${wrHTML}
      ${(L.ex || []).length ? `<h2 class="h2">Bài tập <small>làm xong mới hiện đáp án và giải thích</small></h2>${exHTML(L.ex, key, lang)}` : ''}
      <div class="finish"><button class="btn" id="fin" ${lessonDone(ds, lang) ? 'disabled' : ''}>${lessonDone(ds, lang) ? '✓ Đã hoàn thành' : 'Hoàn thành bài ' + LANG_OF[lang][2]}</button>${(() => { const nx = LANGS.find(([k]) => k !== lang && day0[k] && !lessonDone(ds, k)); return nx ? `<a class="btn ghost" href="#/ngay/${ds}/${nx[0]}">Sang ${nx[2]} →</a>` : ''; })()}</div>`;
  }
  main.innerHTML = topHTML(false) + `<div class="dayhead"><div><h1 class="h1">${fmtD(ds)}${ds === TODAY() ? ' · hôm nay' : ''}</h1>
      <p class="lead" style="margin-bottom:8px">${wk ? 'Bài của tuần này đã được soạn sẵn.' : 'Bài tự sinh từ kho của phòng học; bài soạn chi tiết lên vào sáng Thứ 2 mỗi tuần.'} Học theo thứ tự trong tab, xong phần nào bấm “Hoàn thành”.</p></div>
      <div class="tools" style="margin:0">${prev ? `<a class="btn small ghost" href="#/ngay/${prev}">←</a>` : ''}<a class="btn small ghost" href="#/lo-trinh">Lộ trình</a>${next ? `<a class="btn small ghost" href="#/ngay/${next}">→</a>` : ''}</div></div>
    <div class="evening">${evening.map(e => `<span><b>${e[0]}</b>${esc(e[1])}<small>${e[2]}′</small></span>`).join('')}</div>
    <div class="tabs langtabs">${tabs}</div><div id="lessonBody">${body}</div>`;
  $$('.langtabs button', main).forEach(b => b.onclick = () => { location.hash = `#/ngay/${ds}/${b.dataset.lang}`; });
  if (!L) return;
  const lb = $('#lessonBody');
  $$('.vrow', lb).forEach(r => r.onclick = e => { const w = r.dataset.w; if (lang === 'zh'){ const wd = D.words.find(x => x.h === w); if (e.target.classList.contains('w') && [...w].length === 1 && C[w]) openChar(w); else if (e.target.classList.contains('w') && wd) openWord(wd); else speak(w); } else sayLang(w, lang); });
  $$('[data-say]', lb).forEach(b => { if (!b.closest('.ex')) b.onclick = () => sayLang(b.dataset.say, lang); });
  $$('[data-wr]', lb).forEach(b => b.onclick = () => lang === 'zh' ? (C[b.dataset.wr] ? openChar(b.dataset.wr) : openWriteAny(b.dataset.wr)) : openJamo(b.dataset.wr));
  $$('.stepc', lb).forEach(b => b.onclick = () => { startTimer(LANG_OF[lang][2] + ' · ' + b.dataset.timer, +b.dataset.min); toast(`Bắt đầu ${b.dataset.min} phút: ${b.dataset.timer}`); });
  bindEx(lb, L.ex || [], lang, () => { const s = exScore(L.ex, key); const h = $('.lh-r b', lb); if (h) h.textContent = `${s.done}/${s.n}`; if (s.n && s.done === s.n && !lessonDone(ds, lang)) toast(`Xong ${s.n} câu, đúng ${s.ok}. Bấm “Hoàn thành” để đóng bài.`); });
  const fin = $('#fin'); if (fin) fin.onclick = () => { const s = exScore(L.ex, key); if (s.n && s.done < Math.ceil(s.n * .6) && !confirm(`Mới làm ${s.done}/${s.n} câu. Vẫn đánh dấu hoàn thành?`)) return; S.done[ds + ':' + lang] = true; addXP(10, 'lesson'); save(); toast('Đã hoàn thành ' + LANG_OF[lang][2] + '.'); render(); };
}
function openWriteAny(c){
  const dr = drawer(`<div class="cd-head"><div class="tian" id="cdHw" style="width:150px;height:150px"><span class="g" style="font-size:112px">${esc(c)}</span></div><div class="cd-meta"><b>Tập viết ${esc(c)}</b><div class="tools"><button class="btn small" id="anim">Xem nét</button><button class="btn small ghost" id="quiz">Tự viết</button></div></div></div><div class="strip" id="cdStrip"></div>`);
  let writer = null; const mk = () => { if (writer || !window.HanziWriter) return writer; const box = $('#cdHw'); box.innerHTML = ''; writer = HanziWriter.create(box, c, { width: 150, height: 150, padding: 10, strokeColor: '#25272c', outlineColor: '#ece4d8', delayBetweenStrokes: 200 }); return writer; };
  $('#anim', dr).onclick = () => { const w = mk(); if (w) w.animateCharacter(); else toast('Cần mạng để tải dữ liệu nét chữ.'); };
  $('#quiz', dr).onclick = () => { const w = mk(); if (w) { w.hideCharacter(); w.quiz({ showHintAfterMisses: 2, onComplete: d => { toast(`Xong — ${d.totalMistakes} lỗi nét.`); addXP(2, 'write'); } }); } };
  paintStrip(c, $('#cdStrip', dr));
}

/* ---------- dải thứ tự nét chữ Hán (mỗi ô thêm một nét, nét mới tô đỏ) ---------- */
function paintStrip(c, box){
  if (!box) return;
  if (!window.HanziWriter){ box.innerHTML = '<p class="hint">Cần mạng để tải dữ liệu thứ tự nét.</p>'; return; }
  box.innerHTML = '<p class="hint">Đang tải thứ tự nét…</p>';
  HanziWriter.loadCharacterData(c).then(d => {
    const n = d.strokes.length; const rad = new Set(d.radStrokes || []);
    const cell = i => `<div class="sk"><svg viewBox="0 0 1024 1024"><g transform="translate(0, 900) scale(1, -1)">${d.strokes.map((p, j) => `<path d="${p}" fill="${j < i ? '#2a2622' : j === i ? '#d2462f' : '#e9dfcd'}"/>`).join('')}</g></svg><small>${i + 1}</small></div>`;
    box.innerHTML = `<div class="sk-head"><b>${n} nét</b><span class="hint">Đọc từ trái sang phải: mỗi ô thêm một nét, nét đỏ là nét viết tiếp theo.${rad.size ? ' Bộ thủ gồm ' + rad.size + ' nét.' : ''}</span></div><div class="sk-row">${Array.from({ length: n }, (_, i) => cell(i)).join('')}</div>`;
  }).catch(() => { box.innerHTML = '<p class="hint">Không tải được dữ liệu nét của chữ này.</p>'; });
}
function phoneticHTML(ch){
  const ps = (ch.parts || []).filter(p => p.ph || p.hs);
  if (!ps.length) return '';
  return `<div class="phon">${ps.map(p => `<p><b class="han">${esc(p.c)}</b> ${p.ph === 'am' ? `đọc <b>${esc(p.py)}</b> — gần như trùng âm với ${esc(ch.c)}: bộ phận này là <b>thanh phù</b> (phần gợi cách đọc).` : p.ph === 'van' ? `đọc <b>${esc(p.py)}</b> — cùng vần với ${esc(ch.c)}: nhiều khả năng là phần gợi âm (thanh phù).` : ''}${p.hs ? ` Âm Hán-Việt cũng giống: ${esc(p.hv)} → ${esc(ch.hv[0] || '')}.` : ''}</p>`).join('')}<p class="hint">Khoảng 80% chữ Hán là chữ hình thanh: một phần chỉ nghĩa (bộ thủ), một phần gợi âm. Nhận ra thanh phù giúp đoán cách đọc chữ mới — nhưng âm hiện đại có thể đã lệch thanh điệu.</p></div>`;
}

/* ===================== PINYIN: GHÉP ÂM ===================== */
const PY_I = ['', 'b', 'p', 'm', 'f', 'd', 't', 'n', 'l', 'g', 'k', 'h', 'j', 'q', 'x', 'zh', 'ch', 'sh', 'r', 'z', 'c', 's', 'y', 'w'];
const PY_F = ['a', 'o', 'e', 'i', 'u', 'ü', 'ai', 'ei', 'ao', 'ou', 'an', 'en', 'ang', 'eng', 'ong', 'er', 'ia', 'ie', 'iao', 'iu', 'ian', 'in', 'iang', 'ing', 'iong', 'ua', 'uo', 'uai', 'ui', 'uan', 'un', 'uang', 'üe', 'üan', 'ün'];
let pyState = { i: 'm', f: 'a', t: 1 };
function pyKey(i, f){ let s = i + f; if (['j', 'q', 'x', 'y'].includes(i)) s = s.replace('ü', 'u'); return s.replace('ü', 'v'); }
const TONE_MARK = { a: 'āáǎà', o: 'ōóǒò', e: 'ēéěè', i: 'īíǐì', u: 'ūúǔù', ü: 'ǖǘǚǜ' };
function markPy(i, f, t){
  let s = i + f; if (['j', 'q', 'x', 'y'].includes(i)) s = s.replace('ü', 'u');
  if (t === 5) return s;
  const v = /a/.test(s) ? 'a' : /e/.test(s) ? 'e' : /ou/.test(s) ? 'o' : (() => { const m = s.match(/[aeiouü](?!.*[aeiouü])/); return m ? m[0] : 'a'; })();
  return s.replace(v, TONE_MARK[v][t - 1]);
}
function pinyinBuilderHTML(){
  const k = pyKey(pyState.i, pyState.f); const ch = D.syl[k + pyState.t] || D.syl[k + '5'];
  const any = [1, 2, 3, 4].some(t => D.syl[k + t]);
  return `<div class="pyb">
    <div class="pyb-out ${any ? '' : 'none'}"><span class="py t${pyState.t}">${markPy(pyState.i, pyState.f, pyState.t)}</span>${ch ? `<span class="han">${ch}</span>` : ''}<small>${any ? (ch ? 'Chữ thông dụng có âm này · bấm để nghe' : 'Âm này không có thanh ' + pyState.t + ' trong chữ thông dụng') : 'Tổ hợp này không có trong tiếng Phổ thông'}</small></div>
    <div class="pyb-rows"><div><b>Thanh mẫu</b><div class="pyb-k">${PY_I.map(x => `<button class="${x === pyState.i ? 'on' : ''}" data-pi="${x}">${x || '∅'}</button>`).join('')}</div></div>
    <div><b>Vận mẫu</b><div class="pyb-k">${PY_F.map(x => `<button class="${x === pyState.f ? 'on' : ''} ${[1, 2, 3, 4].some(t => D.syl[pyKey(pyState.i, x) + t]) ? '' : 'dim'}" data-pf="${x}">${x}</button>`).join('')}</div></div>
    <div><b>Thanh điệu</b><div class="pyb-k">${[1, 2, 3, 4, 5].map(t => `<button class="t${t} ${t === pyState.t ? 'on' : ''} ${D.syl[k + t] ? '' : 'dim'}" data-pt="${t}">${t === 5 ? 'nhẹ' : 'thanh ' + t}</button>`).join('')}</div></div></div>
    <p class="hint">Âm tiết = thanh mẫu (phụ âm đầu) + vận mẫu (vần) + thanh điệu. Vần mờ là tổ hợp không tồn tại. Viết: ü sau j q x y bỏ hai chấm (ju, qu, xu, yu); dấu thanh đặt trên a → o/e → nguyên âm sau cùng.</p></div>`;
}
function bindPinyinBuilder(root){
  const box = $('#pyb', root); if (!box) return;
  const paint = () => { box.innerHTML = pinyinBuilderHTML(); bind(); };
  const bind = () => {
    $$('[data-pi]', box).forEach(b => b.onclick = () => { pyState.i = b.dataset.pi; paint(); });
    $$('[data-pf]', box).forEach(b => b.onclick = () => { pyState.f = b.dataset.pf; paint(); const k = pyKey(pyState.i, pyState.f); const ch = D.syl[k + pyState.t]; if (ch) speak(ch, 'zh-CN', .7); });
    $$('[data-pt]', box).forEach(b => b.onclick = () => { pyState.t = +b.dataset.pt; paint(); const ch = D.syl[pyKey(pyState.i, pyState.f) + pyState.t]; if (ch) speak(ch, 'zh-CN', .7); });
    const o = $('.pyb-out', box); if (o) o.onclick = () => { const ch = D.syl[pyKey(pyState.i, pyState.f) + pyState.t]; if (ch) speak(ch, 'zh-CN', .7); };
  };
  paint();
}

/* ===================== TIẾNG HÀN ===================== */
let hanTab = 'chu', koU = null, ghep = { l: 0, v: 0, t: 0 };
const ROMA_L = ['g', 'kk', 'n', 'd', 'tt', 'r', 'm', 'b', 'pp', 's', 'ss', '', 'j', 'jj', 'ch', 'k', 't', 'p', 'h'];
const ROMA_V = ['a', 'ae', 'ya', 'yae', 'eo', 'e', 'yeo', 'ye', 'o', 'wa', 'wae', 'oe', 'yo', 'u', 'wo', 'we', 'wi', 'yu', 'eu', 'ui', 'i'];
const ROMA_T = ['', 'k', 'k', 'k', 'n', 'n', 'n', 't', 'l', 'k', 'm', 'l', 'l', 'l', 'p', 'l', 'm', 'p', 'p', 't', 't', 'ng', 't', 't', 'k', 't', 'p', 't'];
function jamoInfo(j){ return [...KD.vowels, ...KD.vowels2, ...KD.cons, ...KD.cons2].find(x => x.j === j); }
function jamoSVG(strokes, anim){
  return `<svg viewBox="0 0 100 100" class="jsvg ${anim ? 'anim' : ''}"><rect x="2" y="2" width="96" height="96" rx="6" fill="none" stroke="#e7dccb" stroke-dasharray="3 3"/><line x1="50" y1="2" x2="50" y2="98" stroke="#efe6d6"/><line x1="2" y1="50" x2="98" y2="50" stroke="#efe6d6"/>${strokes.map((d, i) => `<path d="${d}" pathLength="100" style="--i:${i}" class="js"/>`).join('')}${(() => { const used = {}; return strokes.map((d, i) => { const m = d.match(/M\s*([\d.]+)\s+([\d.]+)/); if (!m) return ''; const k = m[1] + ',' + m[2]; const sh = (used[k] = (used[k] || 0) + 1) - 1; return `<text x="${+m[1] - 7 + sh * 9}" y="${+m[2] - 3 + sh * 11}" class="jn">${i + 1}</text>`; }).join(''); })()}</svg>`;
}
function openJamo(j){
  const x = jamoInfo(j);
  if (!x){ const dr = drawer(`<div class="ko" style="font-size:96px;text-align:center">${esc(j)}</div><div class="tools" style="justify-content:center"><button class="btn small" id="sy">🔊 Nghe</button></div>`); $('#sy', dr).onclick = () => sayKo(j); sayKo(j); return; }
  const dr = drawer(`<div class="cd-head"><div class="jbig" id="jb">${x.s ? jamoSVG(x.s, true) : `<span class="ko" style="font-size:100px">${esc(x.j)}</span>`}</div>
    <div class="cd-meta"><b class="ko" style="font-size:30px">${esc(x.j)} ${x.n ? `<small style="font-size:15px;color:var(--ink-3)">${esc(x.n)}</small>` : ''}</b><div class="py">${esc(x.r)}</div><div class="hv">${esc(x.vn)}</div>${x.mk ? `<div class="hv">Cấu tạo: ${esc(x.mk)}</div>` : ''}
    <div class="tools">${x.s ? '<button class="btn small" id="re">Xem lại nét</button>' : ''}<button class="btn small ghost" id="sy">🔊 ${esc(x.ex)}</button></div></div></div>
    <p class="hint">${x.s ? `${x.s.length} nét. Số nhỏ đánh dấu điểm đặt bút của từng nét. Hangul viết trên → dưới, trái → phải; nét ngang luôn kéo từ trái sang phải, nét sổ từ trên xuống.` : 'Chữ này viết bằng cách ghép các chữ cơ bản đã học — xem phần Cấu tạo.'}</p>
    <p>Ví dụ: <span class="ko" style="font-size:22px">${esc(x.ex)}</span> ${esc(x.exm || '')}</p>`);
  $('#sy', dr).onclick = () => sayKo(x.ex);
  const re = $('#re', dr); if (re) re.onclick = () => { $('#jb', dr).innerHTML = jamoSVG(x.s, true); };
  sayKo(x.ex);
}
function vHan(main, arg){
  if (arg) hanTab = arg;
  const U = koUnitNow();
  const tabs = [['chu', 'Bảng chữ cái'], ['ghep', 'Ghép chữ'], ['am', 'Phát âm'], ['tu', 'Từ vựng'], ['np', 'Ngữ pháp'], ['lo', 'Lộ trình TOPIK 4']];
  let body = '';
  const jbtn = (x, cls = '') => `<button class="jk ${cls}" data-j="${esc(x.j)}"><span class="ko">${esc(x.j)}</span><b>${esc(x.r)}</b><small>${esc(x.vn)}</small></button>`;
  if (hanTab === 'chu'){
    body = `<p class="lead">Hangul là chữ ghép âm: 24 chữ cơ bản (10 nguyên âm + 14 phụ âm), ghép thành từng khối vuông, mỗi khối là một âm tiết. Phần lớn người học đọc được Hangul sau khoảng 2 tuần. Bấm vào từng chữ để nghe và xem thứ tự nét.</p>
      <h2 class="h2">10 nguyên âm cơ bản <small>ㅇ câm đứng trước khi viết một mình: 아, 어, 오…</small></h2><div class="jgrid">${KD.vowels.map(x => jbtn(x, 'mint')).join('')}</div>
      <h2 class="h2">14 phụ âm <small>10 cơ bản + 4 bật hơi</small></h2><div class="jgrid">${KD.cons.map(x => jbtn(x, 'sky')).join('')}${KD.cons2.slice(0, 4).map(x => jbtn(x, 'lilac')).join('')}</div>
      <h2 class="h2">5 phụ âm căng <small>đọc căng cổ, không bật hơi</small></h2><div class="jgrid">${KD.cons2.slice(4).map(x => jbtn(x, 'rose')).join('')}</div>
      <h2 class="h2">11 nguyên âm ghép</h2><div class="jgrid">${KD.vowels2.map(x => jbtn(x, 'butter')).join('')}</div>`;
  } else if (hanTab === 'ghep'){
    const syl = compose(ghep.l, ghep.v, ghep.t); const vert = [0, 1, 2, 3, 4, 5, 6, 7, 20].includes(ghep.v);
    body = `<div class="gh"><div class="gh-out" id="ghOut"><span class="ko">${syl}</span><b>${ROMA_L[ghep.l]}${ROMA_V[ghep.v]}${ROMA_T[ghep.t]}</b><small>${KD.L[ghep.l]} + ${KD.V[ghep.v]}${ghep.t ? ' + ' + KD.T[ghep.t] : ''} · bấm để nghe</small></div>
      <div class="gh-rule"><b>Cách ghép khối</b><p>${vert ? 'Nguyên âm <b>đứng</b> (ㅏ ㅓ ㅣ…) → phụ âm đầu bên trái, nguyên âm bên phải.' : 'Nguyên âm <b>nằm</b> (ㅗ ㅜ ㅡ…) → phụ âm đầu ở trên, nguyên âm ở dưới.'} Phụ âm cuối (patchim) luôn nằm dưới cùng.</p><p>Âm tiết không có phụ âm đầu phải viết ㅇ câm: 아, 우, 이.</p></div></div>
      <div class="pyb-rows"><div><b>Phụ âm đầu</b><div class="pyb-k ko">${KD.L.map((x, i) => `<button class="${i === ghep.l ? 'on' : ''}" data-gl="${i}">${x}</button>`).join('')}</div></div>
      <div><b>Nguyên âm</b><div class="pyb-k ko">${KD.V.map((x, i) => `<button class="${i === ghep.v ? 'on' : ''}" data-gv="${i}">${x}</button>`).join('')}</div></div>
      <div><b>Phụ âm cuối</b><div class="pyb-k ko">${KD.T.map((x, i) => `<button class="${i === ghep.t ? 'on' : ''}" data-gt="${i}">${x || '∅'}</button>`).join('')}</div></div></div>
      <div class="drill"><div class="q">Luyện nghe âm tiết <small class="hint">— nghe, chọn khối chữ đúng</small></div><div id="ghQ"></div></div>`;
  } else if (hanTab === 'am'){
    body = `<h2 class="h2" style="margin-top:0">7 âm cuối đại diện <small>phụ âm cuối viết nhiều kiểu nhưng chỉ đọc 7 âm</small></h2><div class="f7">${KD.final7.map(f => `<div class="f7c"><b>${esc(f.s)}</b><span class="ko">${esc(f.j)}</span><small class="ko">${esc(f.ex)}</small><em>${esc(f.vn)}</em></div>`).join('')}</div>
      <h2 class="h2">9 quy tắc biến âm <small>bấm từ ví dụ để nghe cách đọc thật</small></h2><div class="gcards">${KD.rules.map(r => `<div class="gcard"><b>${esc(r.t)}</b><p>${esc(r.d)}</p>${r.ex.map(e => `<div class="gex"><button class="icbtn" data-say="${esc(e[0])}">🔊</button><span class="ko">${esc(e[0])}</span><small class="ko">→ ${esc(e[1])}</small><em>${esc(e[2])}</em></div>`).join('')}</div>`).join('')}</div>`;
  } else if (hanTab === 'tu'){
    const units = [...new Set(KD.words.map(w => w.u))];
    if (koU == null) koU = Math.max(0, Math.min(U, Math.max(...units)));
    const ws = KD.words.filter(w => w.u === koU); const unit = KD.units.find(u => u.u === koU);
    const learned = KD.words.filter(w => S.cards['k:' + w.id]).length;
    body = `<div class="tools" style="margin:0 0 14px"><button class="btn" id="koRev">Ôn thẻ tiếng Hàn</button><span class="hint">Đã học ${learned}/${KD.words.length} từ · thẻ mới mở theo bài trên lộ trình${U < 0 ? ' (bắt đầu 07/12)' : ''}.</span></div>
      <div class="chips">${units.map(u => `<button class="chip ${u === koU ? 'on' : ''}" data-ku="${u}">${u === 0 ? 'Hangul' : 'Bài ' + u}</button>`).join('')}</div>
      <h2 class="h2">${unit ? (unit.u ? 'Bài ' + unit.u + ': ' : '') + esc(unit.t) : ''} <small>${ws.length} từ · từ gốc Hán có kèm Hán tự và âm Hán-Việt — mẹo nhớ nhanh nhất cho người Việt</small></h2>
      <div class="vtable">${ws.map(w => `<div class="vrow" data-k="${esc(w.k)}"><span class="w ko">${esc(w.k)}</span><span class="p">${esc(w.p || '')}</span><span class="m">${esc(w.m)}</span><span class="hv">${w.h ? `<span class="han">${esc(w.h)}</span> ${esc(w.hv)}` : ''}</span></div>`).join('')}</div>`;
  } else if (hanTab === 'np'){
    const lvN = { SC1: 'Sơ cấp 1 · TOPIK I cấp 1', SC2: 'Sơ cấp 2 · TOPIK I cấp 2', TC3: 'Trung cấp 3 · TOPIK II cấp 3', TC4: 'Trung cấp 4 · TOPIK II cấp 4' };
    body = Object.entries(lvN).map(([lv, name]) => `<h2 class="h2">${name} <small>${KD.grammar.filter(g => g.lv === lv).length} mẫu</small></h2><div class="gcards">${KD.grammar.filter(g => g.lv === lv).map(g => `<div class="gcard"><b class="ko">${esc(g.f)}</b><p>${esc(g.m)}</p><div class="gex"><button class="icbtn" data-say="${esc(g.ex[0])}">🔊</button><span class="ko">${esc(g.ex[0])}</span><em>${esc(g.ex[1])}</em></div></div>`).join('')}</div>`).join('');
  } else {
    const t = TODAY();
    body = `<p class="lead">Lộ trình từ con số 0 tới TOPIK II cấp 4 (kỳ vọng cấp 5) trong năm 2027, thi kỳ PBT tháng 10 (dự phòng tháng 11). Tiếng Hàn có mặt mọi tối Thứ 2–Thứ 6: 7 giờ/tuần tới hết tháng 6, từ 5/7 lên 11 giờ/tuần sau khi thi xong TOEIC và HSK3. Ngữ pháp và đề thi bám khung TOPIK; từ vựng gốc Hán luôn kèm Hán tự để tận dụng vốn chữ Hán đang học.</p>
      <div class="stg">${KD.stages.map(s => { const now = t >= s.from && t <= s.to; const done = t > s.to; return `<div class="stgc ${now ? 'now' : ''} ${done ? 'done' : ''}"><span class="tag">${esc(s.lv)}</span><b>${esc(s.t)}</b><small>${s.from.slice(8)}/${s.from.slice(5, 7)}/${s.from.slice(0, 4)} → ${s.to.slice(8)}/${s.to.slice(5, 7)}/${s.to.slice(0, 4)}</small><p>${esc(s.goal)}</p><em>${esc(s.pace)}</em></div>`; }).join('')}</div>
      <h2 class="h2">Các bài <small>bài hiện tại tô đậm</small></h2><div class="ulist">${KD.units.map(u => `<span class="${u.u === U ? 'now' : u.u < U ? 'done' : ''}"><b>${u.u === 0 ? 'H' : u.u}</b>${esc(u.t)}<small>${u.lv}</small></span>`).join('')}</div>
      <p class="hint">TOPIK không có phần nói. TOPIK I (cấp 1–2): Nghe + Đọc. TOPIK II (cấp 3–6): Nghe + Viết + Đọc, tổng 300 điểm; cấp 4 cần khoảng 150 điểm. Lịch thi và địa điểm tại Việt Nam thay đổi theo năm — kiểm tra trên trang chính thức topik.go.kr trước khi đăng ký.</p>`;
  }
  main.innerHTML = topHTML(false) + `<h1 class="h1">Tiếng Hàn → TOPIK 4</h1>
    <div class="tabs">${tabs.map(([k, n]) => `<button class="${k === hanTab ? 'on' : ''}" data-t="${k}">${n}</button>`).join('')}</div>${body}`;
  $$('.tabs button', main).forEach(b => b.onclick = () => { location.hash = '#/han/' + b.dataset.t; });
  $$('[data-j]', main).forEach(b => b.onclick = () => openJamo(b.dataset.j));
  $$('[data-say]', main).forEach(b => b.onclick = () => sayKo(b.dataset.say));
  $$('[data-k]', main).forEach(r => r.onclick = () => sayKo(r.dataset.k));
  $$('[data-ku]', main).forEach(b => b.onclick = () => { koU = +b.dataset.ku; render(); });
  const kr = $('#koRev'); if (kr) kr.onclick = () => { session = null; location.hash = '#/on/ko'; };
  if (hanTab === 'ghep'){
    const sayNow = () => sayKo(compose(ghep.l, ghep.v, ghep.t));
    $('#ghOut').onclick = sayNow;
    $$('[data-gl]', main).forEach(b => b.onclick = () => { ghep.l = +b.dataset.gl; render(); sayNow(); });
    $$('[data-gv]', main).forEach(b => b.onclick = () => { ghep.v = +b.dataset.gv; render(); sayNow(); });
    $$('[data-gt]', main).forEach(b => b.onclick = () => { ghep.t = +b.dataset.gt; render(); sayNow(); });
    const q = $('#ghQ'); const r = rng(Date.now()); const items = koAuto({ lv: 'Hangul', s: 2, u: 0 }, Date.now()).slice(0, 5);
    q.innerHTML = exHTML(items, 'gh:' + Date.now(), 'ko'); bindEx(q, items, 'ko');
  }
}

/* ===================== ĐỀ LUYỆN TỔNG HỢP ===================== */
let deState = {};
function buildTest(kind, seed){
  const r = rng(seed);
  if (kind === 'hsk'){
    const U = Math.max(1, unlocked()); const out = [];
    for (let l = 1; l <= U; l++) out.push(...zhAuto(l, seed + ':' + l, 4).filter(e => e.t === 'mcq'));
    const rd = sshuf(BANK.reading.filter(x => x.l <= Math.max(3, U)), r).slice(0, 2).map(x => ({ t: 'read', title: 'Đọc hiểu', text: x.zh, vi: x.vi, qs: x.qs }));
    const wk = weekPool('zh').filter(e => e.t === 'mcq' || e.t === 'tf' || e.t === 'read');
    return [...sshuf([...out, ...wk.filter(e => e.t !== 'read')], r).slice(0, 16), ...rd, ...sshuf(wk.filter(e => e.t === 'read'), r).slice(0, 1)];
  }
  if (kind === 'toeic'){
    const wk = weekPool('en');
    return [...sshuf([...ALL_P5().map(p5Ex), ...wk.filter(e => e.t === 'mcq')], r).slice(0, 12), blankRead(BANK.p6[Math.floor(r() * BANK.p6.length)]), blankRead(BANK.p7[Math.floor(r() * BANK.p7.length)]), ...sshuf(wk.filter(e => e.t === 'read'), r).slice(0, 1)];
  }
  const U = Math.max(0, koUnitNow()); const out = [];
  for (let u = 0; u <= Math.min(U, 14); u++) out.push(...koAuto(u === 0 ? { lv: 'Hangul', s: 8, u: 0 } : { lv: 'SC1', u, s: 0 }, seed + ':' + u).filter(e => e.t === 'mcq').slice(0, 4));
  return sshuf([...out, ...weekPool('ko').filter(e => e.t === 'mcq')], r).slice(0, 20);
}
function vDe(main, arg){
  const kind = ['hsk', 'toeic', 'topik'].includes(arg) ? arg : 'hsk';
  if (!deState[kind]) deState[kind] = { seed: Date.now() };
  const st = deState[kind]; const list = buildTest(kind, st.seed); const key = `de:${kind}:${st.seed}`;
  const name = { hsk: 'Đề HSK tổng hợp', toeic: 'Đề TOEIC mini (Part 5 · 6 · 7)', topik: 'Đề tiếng Hàn tổng hợp (kiểu TOPIK I)' }[kind];
  const lang = { hsk: 'zh', toeic: 'en', topik: 'ko' }[kind];
  const sc = exScore(list, key);
  main.innerHTML = topHTML(false) + `<div class="dayhead"><div><h1 class="h1">${name}</h1><p class="lead">${sc.n} câu, trộn từ những gì đã học và bài soạn các tuần. Làm như thi thật: bấm giờ, không xem lại bài học. Câu sai tự vào Sổ lỗi.</p></div>
    <div class="tools" style="margin:0"><button class="btn small" id="tm">Bấm giờ ${kind === 'toeic' ? 15 : 20} phút</button><button class="btn small ghost" id="nw">Đề khác</button></div></div>
    <div id="deBody">${exHTML(list, key, lang)}</div><div class="finish"><span class="score-big" id="scb">${sc.done}/${sc.n} đã làm · đúng ${sc.ok}</span></div>`;
  bindEx($('#deBody'), list, lang, () => { const s = exScore(list, key); $('#scb').textContent = `${s.done}/${s.n} đã làm · đúng ${s.ok}${s.done === s.n ? ` · ${Math.round(s.ok / s.n * 100)}%` : ''}`; });
  $('#tm').onclick = () => startTimer(name, kind === 'toeic' ? 15 : 20);
  $('#nw').onclick = () => { deState[kind] = { seed: Date.now() }; render(); };
}

/* ===================== MỤC TIÊU 2027 (lo-trinh.js) ===================== */
function planHTML(t){
  const P = window.HOC_PLAN; if (!P) return '';
  const fd = ds => `${ds.slice(8)}/${ds.slice(5, 7)}`;
  const col = { ko: 'mint', zh: 'peach', en: 'butter', car: 'sky' };
  const nextM = P.milestones.find(m => m.d >= t);
  return `<section class="panel plan27"><h3>Mục tiêu 2027 <small>${esc(P.priority)}</small></h3>
    <div class="goals27">${P.goals.map(g => `<div class="${col[g.l] || ''}"><b>${esc(g.n)}</b><span>${esc(g.must)}</span>${g.hope ? `<small>Kỳ vọng: ${esc(g.hope)}</small>` : ''}<em>${esc(g.when)}</em></div>`).join('')}</div>
    <details class="ms27" ${nextM ? 'open' : ''}><summary>Các mốc trong năm${nextM ? ` · mốc tới: ${fd(nextM.d)} — ${esc(nextM.t.split(' — ')[0])}` : ''}</summary>
      <ol>${P.milestones.map(m => `<li class="${m.d < t ? 'done' : m === nextM ? 'now' : ''} k-${m.k}"><span class="tag">${fd(m.d)}</span>${esc(m.t)}</li>`).join('')}</ol></details>
    <details class="ms27"><summary>Khung tuần</summary><div class="tpl27">${P.templates.map(tp => `<div><b>${esc(tp.n)}</b><table>${tp.rows.map(r => `<tr><th>${r[0]}</th><td>${esc(r[1])}</td></tr>`).join('')}</table><small>${esc(tp.sum)}</small></div>`).join('')}</div></details>
    <details class="ms27"><summary>Luật kỷ luật</summary><ul>${P.rules.map(r => `<li>${esc(r)}</li>`).join('')}</ul><p class="hint">${esc(P.schedule.work)} · học ${esc(P.schedule.study)} · ${esc(P.schedule.morning)} · ${esc(P.schedule.sleep)} · ${esc(P.schedule.sunday)}</p></details>
  </section>`;
}

/* ===================== LỘ TRÌNH (viết lại: bấm vào ngày để học) ===================== */
function vPath(main){
  const t = TODAY(); const U = unlocked(), cur = currentLesson();
  const weeks = {};
  DAYS.forEach(r => { const k = mondayOf(r.d); (weeks[k] = weeks[k] || []).push(r); });
  const past = DAYS.filter(r => r.d <= t && !r.off);
  const doneN = l => past.filter(r => r[l] && lessonDone(r.d, l)).length;
  const curWeek = mondayOf(t);
  main.innerHTML = topHTML() + `<h1 class="h1">Lộ trình Trung · Hàn · Anh</h1>
    <p class="lead">Thứ 2–Thứ 7, 19:00–22:00 (Thứ 7 tới 21:00), Chủ nhật nghỉ. Mỗi tối học 2–3 thứ tiếng theo đúng thứ tự ghi trong ngày. Bấm vào một ngày để mở bài của ngày đó; bài chi tiết cả tuần được soạn vào sáng Thứ 2.</p>
    ${planHTML(t)}
    <div class="pathstats">${LANGS.map(([l, g, n, col]) => `<div class="${col}"><span class="lg">${g}</span><b>${doneN(l)}/${past.filter(r => r[l]).length}</b><small>buổi ${n} đã xong tới hôm nay</small></div>`).join('')}
      <div class="sky"><span class="lg">考</span><b>${cur === 0 ? 'Ngữ âm' : 'Bài ' + cur}</b><small>HSK1 hiện tại${U > cur ? ` · mở trước tới Bài ${U}` : ''}</small></div></div>
    <div class="tools" style="margin-bottom:18px"><button class="btn small ghost" id="unl" ${U >= 15 ? 'disabled' : ''}>Mở trước HSK Bài ${Math.min(15, U + 1)}</button>${S.settings.unlock > cur ? '<button class="btn small ghost" id="relock">Trả về đúng lịch</button>' : ''}
      <label class="chip">Thẻ mới mỗi ngày <input type="number" id="npd" min="3" max="40" value="${S.settings.newPerDay}" style="width:52px;border:0;background:transparent;font-weight:700"></label>
      <label class="chip">Mục tiêu XP <input type="number" id="goal" min="20" max="300" step="10" value="${S.settings.goal}" style="width:58px;border:0;background:transparent;font-weight:700"></label>
      <a class="btn small ghost" href="#/han/lo">Lộ trình TOPIK 4</a></div>
    ${Object.entries(weeks).map(([k, rows]) => `<section class="panel wkp ${k === curWeek ? 'cur' : ''} ${k < curWeek ? 'past' : ''}" style="margin-bottom:12px"><h3>Tuần ${k.slice(8)}/${k.slice(5, 7)}${WEEKS[k] ? ' <span class="tag mint">đã soạn bài</span>' : ''}${k === curWeek ? ' <span class="tag butter">tuần này</span>' : ''}</h3>${rows.map(r => {
      const isT = r.d === t;
      if (r.off) return `<div class="prow off"><span class="tag">${r.wd} ${r.d.slice(8)}/${r.d.slice(5, 7)}</span><span>${esc(r.off)}</span></div>`;
      return `<a class="prow ${isT ? 'today' : ''}" href="#/ngay/${r.d}"><span class="tag">${r.wd} ${r.d.slice(8)}/${r.d.slice(5, 7)}</span><span class="pl">${LANGS.map(([l, g, , col]) => r[l] ? `<span class="pi ${lessonDone(r.d, l) ? 'ok' : ''}"><i class="${col}">${lessonDone(r.d, l) ? '✓' : g}</i>${esc(r[l].t)}</span>` : '').join('')}</span><span class="go">${isT ? 'Học' : 'Mở'} →</span></a>`;
    }).join('')}</section>`).join('')}`;
  $('#unl').onclick = () => { if (confirm(`Mở trước HSK Bài ${U + 1}? Nguyên tắc là không vượt cấp — chỉ nên mở khi muốn xem trước.`)) { S.settings.unlock = U + 1; save(); render(); } };
  const rl = $('#relock'); if (rl) rl.onclick = () => { S.settings.unlock = 0; save(); render(); };
  $('#npd').onchange = e => { S.settings.newPerDay = Math.max(3, Math.min(40, +e.target.value || 12)); save(); };
  $('#goal').onchange = e => { S.settings.goal = Math.max(20, Math.min(300, +e.target.value || 60)); save(); paintTop(); };
  const cw = $('.wkp.cur'); if (cw) setTimeout(() => cw.scrollIntoView({ block: 'start', behavior: 'smooth' }), 60);
}

/* ===================== KẾ HOẠCH HÔM NAY (ba thứ tiếng) ===================== */
function buildPlan(){
  const g = day(); const t = TODAY(); const tired = !!S.settings.tired[t];
  const dueAll = dueCards(id => true).length;
  const P = [];
  P.push({ k: 'stamp', a: 'Đóng dấu điểm danh', ok: g.stamp, href: null, m: '1 cú bấm' });
  const d0 = DAY_BY[t];
  if (!d0 || d0.off){
    P.push({ k: 'rev', a: 'Ôn thẻ đến hạn (tuỳ thích)', ok: dueAll === 0, href: '#/on', m: `còn ${dueAll}` });
    return P;
  }
  P.push({ k: 'rev', a: tired ? 'Ôn 10 thẻ' : 'Ôn thẻ đến hạn — cả 3 thứ tiếng', ok: tired ? g.rev >= 10 : dueAll === 0 && g.rev > 0, href: '#/on', m: `còn ${dueAll} · 15 phút` });
  LANGS.forEach(([l, gl, n]) => { if (d0[l]) P.push({ k: 'l' + l, a: `${n}: ${d0[l].t}`, ok: lessonDone(t, l), href: `#/ngay/${t}/${l}`, m: tired ? '10 phút · bản nhẹ' : `${d0[l].min || 45} phút` }); });
  P.push({ k: 'luyen', a: 'Luyện tập hằng ngày: 30 câu trắc nghiệm + viết lại câu', ok: (g.drill || 0) >= 30, href: '#/luyen', m: `${g.drill || 0}/30 câu · 20 phút` });
  P.push({ k: 'note', a: 'Ghi 1 lỗi đắt giá vào sổ', ok: g.note >= 1, href: '#/so', m: '3 phút' });
  return P;
}

/* ===================== MỞ RỘNG 2: bàn phím trên trang · viết lại câu · luyện tập hằng ngày · bài đọc có dịch ===================== */
const B2 = D.bank2 || { themes: {}, zhv: [], kov: [], env: [], reads: [], rw: [] };
const XV = {}; B2.zhv.forEach(v => { XV['x:' + v.id] = { lang: 'zh', w: v.h, p: v.p, m: v.m, hv: v.hv, th: v.th }; }); B2.kov.forEach(v => { XV['x:' + v.id] = { lang: 'ko', w: v.k, m: v.m, h: v.h, hv: v.hv, th: v.th }; }); B2.env.forEach(v => { XV['x:' + v.id] = { lang: 'en', w: v.w, m: v.m, ex: v.ex, th: v.th }; });
if (!S.themeQ) S.themeQ = [];
if (S.glossCards) Object.assign(XV, S.glossCards);

/* ---------- thẻ ôn từ chủ đề (x:) ---------- */
function cardTheme(box, id){
  const v = XV[id]; if (!v) { nextCard(); return; }
  const isNew = !S.cards[id]; const lc = LCLS(v.lang);
  const back = () => `<div class="ans"><div class="m" style="font-size:21px;font-weight:700">${esc(v.m)}</div>${v.p ? `<div class="py">${esc(v.p)}</div>` : ''}${v.hv ? `<div class="hv">${v.h ? `<span class="han">${esc(v.h)}</span> · ` : ''}Hán-Việt: ${esc(v.hv)}</div>` : ''}${v.ex ? `<div class="ex">${esc(v.ex)}</div>` : ''}</div><div class="tools"><button class="btn small ghost" id="say">🔊 Nghe</button></div>${rateBar(id)}`;
  box.innerHTML = `<div class="mode">Từ chủ đề · ${esc(B2.themes[v.th] || '')} · ${LANG_OF[v.lang][2]}${isNew ? ' — từ mới' : ''}</div><div class="ask ${lc}" style="font-size:${v.lang === 'en' ? 30 : 44}px;margin-top:26px">${esc(v.w)}</div>` + (isNew ? back() : `<button class="btn" id="flip" style="margin-top:auto">Hiện đáp án</button>`);
  const bindBack = () => { $('#say').onclick = () => sayLang(v.w, v.lang); bindRates(box, id); };
  if (isNew){ sayLang(v.w, v.lang); bindBack(); return; }
  const flip = () => { $('#flip').remove(); box.insertAdjacentHTML('beforeend', back()); sayLang(v.w, v.lang); bindBack(); };
  $('#flip').onclick = flip;
  setKeys(e => { if (e.key === ' ' && $('#flip')) { e.preventDefault(); flip(); } });
}
function queueTheme(ids){ let n = 0; ids.forEach(id => { if (!S.cards[id] && !S.themeQ.includes(id)) { S.themeQ.push(id); n++; } }); save(); toast(n ? `Đã thêm ${n} từ vào thẻ ôn — mỗi ngày mở dần cùng thẻ mới.` : 'Các từ này đã có trong thẻ ôn.'); }

/* ===================== BÀN PHÍM TRÊN TRANG ===================== */
const KB = { open: false, lang: 'en', target: null, buf: '', cands: [], shift: false, koComp: false, ime: null, imeLoading: false };
const KO_KEYS = { q: 'ㅂ', w: 'ㅈ', e: 'ㄷ', r: 'ㄱ', t: 'ㅅ', y: 'ㅛ', u: 'ㅕ', i: 'ㅑ', o: 'ㅐ', p: 'ㅔ', a: 'ㅁ', s: 'ㄴ', d: 'ㅇ', f: 'ㄹ', g: 'ㅎ', h: 'ㅗ', j: 'ㅓ', k: 'ㅏ', l: 'ㅣ', z: 'ㅋ', x: 'ㅌ', c: 'ㅊ', v: 'ㅍ', b: 'ㅠ', n: 'ㅜ', m: 'ㅡ' };
const KO_SHIFT = { q: 'ㅃ', w: 'ㅉ', e: 'ㄸ', r: 'ㄲ', t: 'ㅆ', o: 'ㅒ', p: 'ㅖ' };
const ROWS = ['qwertyuiop', 'asdfghjkl', 'zxcvbnm'];
function kbEditable(el){ return el && (el.tagName === 'TEXTAREA' || (el.tagName === 'INPUT' && /^(text|search|)$/.test(el.type || ''))) && !el.disabled && !el.closest('#kb'); }
document.addEventListener('focusin', e => { if (kbEditable(e.target)) { KB.target = e.target; KB.koComp = false; if (KB.buf) { KB.buf = ''; kbPaint(); } } });
document.addEventListener('mousedown', e => { if (!e.target.closest('#kb')) KB.koComp = false; });
function kbInsert(text, replaceBefore = 0){
  const el = KB.target; if (!el || !document.body.contains(el)) { toast('Bấm vào ô trả lời trước, rồi gõ.'); return; }
  const s = el.selectionStart ?? el.value.length, e = el.selectionEnd ?? s;
  el.value = el.value.slice(0, s - replaceBefore) + text + el.value.slice(e);
  const p = s - replaceBefore + text.length; el.setSelectionRange(p, p);
  el.dispatchEvent(new Event('input', { bubbles: true }));
}
const beforeCaret = () => { const el = KB.target; if (!el) return ''; return el.value.slice(0, el.selectionStart ?? el.value.length); };
/* --- tiếng Hàn: ghép jamo thành khối âm tiết (bàn phím 2 bộ) --- */
const KL = KD.L, KV = KD.V, KT = KD.T;
const JV_COMB = { 'ㅗㅏ': 'ㅘ', 'ㅗㅐ': 'ㅙ', 'ㅗㅣ': 'ㅚ', 'ㅜㅓ': 'ㅝ', 'ㅜㅔ': 'ㅞ', 'ㅜㅣ': 'ㅟ', 'ㅡㅣ': 'ㅢ' };
const JT_COMB = { 'ㄱㅅ': 'ㄳ', 'ㄴㅈ': 'ㄵ', 'ㄴㅎ': 'ㄶ', 'ㄹㄱ': 'ㄺ', 'ㄹㅁ': 'ㄻ', 'ㄹㅂ': 'ㄼ', 'ㄹㅅ': 'ㄽ', 'ㄹㅌ': 'ㄾ', 'ㄹㅍ': 'ㄿ', 'ㄹㅎ': 'ㅀ', 'ㅂㅅ': 'ㅄ' };
const JT_SPLIT = Object.fromEntries(Object.entries(JT_COMB).map(([k, v]) => [v, [...k]]));
const JV_SPLIT = Object.fromEntries(Object.entries(JV_COMB).map(([k, v]) => [v, [...k]]));
const isVowelJ = j => KV.includes(j);
const decomp = ch => { const c = ch.charCodeAt(0) - 0xAC00; if (c < 0 || c > 11171) return null; return { l: Math.floor(c / 588), v: Math.floor((c % 588) / 28), t: c % 28 }; };
const comp = (l, v, t = 0) => String.fromCharCode(0xAC00 + (l * 21 + v) * 28 + t);
function koType(j){
  const prev = beforeCaret().slice(-1); const d = prev ? decomp(prev) : null; const comping = KB.koComp;
  if (!isVowelJ(j)){
    if (comping && d && d.t === 0 && KT.includes(j)) { kbInsert(comp(d.l, d.v, KT.indexOf(j)), 1); }
    else if (comping && d && d.t && JT_COMB[KT[d.t] + j]) { kbInsert(comp(d.l, d.v, KT.indexOf(JT_COMB[KT[d.t] + j])), 1); }
    else kbInsert(j);
  } else {
    if (comping && prev && KL.includes(prev)) kbInsert(comp(KL.indexOf(prev), KV.indexOf(j)), 1);
    else if (comping && d && d.t === 0 && JV_COMB[KV[d.v] + j]) kbInsert(comp(d.l, KV.indexOf(JV_COMB[KV[d.v] + j])), 1);
    else if (comping && d && d.t){
      const tj = KT[d.t]; const sp = JT_SPLIT[tj];
      if (sp) kbInsert(comp(d.l, d.v, KT.indexOf(sp[0])) + comp(KL.indexOf(sp[1]), KV.indexOf(j)), 1);
      else if (KL.includes(tj)) kbInsert(comp(d.l, d.v, 0) + comp(KL.indexOf(tj), KV.indexOf(j)), 1);
      else kbInsert(j);
    } else kbInsert(j);
  }
  KB.koComp = true;
}
function koBack(){
  const prev = beforeCaret().slice(-1); const d = prev ? decomp(prev) : null;
  if (!KB.koComp || !d) return false;
  if (d.t){ const sp = JT_SPLIT[KT[d.t]]; kbInsert(comp(d.l, d.v, sp ? KT.indexOf(sp[0]) : 0), 1); }
  else if (JV_SPLIT[KV[d.v]]) kbInsert(comp(d.l, KV.indexOf(JV_SPLIT[KV[d.v]][0])), 1);
  else kbInsert(KL[d.l], 1);
  return true;
}
/* --- tiếng Việt: kiểu gõ Telex + đặt dấu --- */
const VN_T = { a: 'aáàảãạ', ă: 'ăắằẳẵặ', â: 'âấầẩẫậ', e: 'eéèẻẽẹ', ê: 'êếềểễệ', i: 'iíìỉĩị', o: 'oóòỏõọ', ô: 'ôốồổỗộ', ơ: 'ơớờởỡợ', u: 'uúùủũụ', ư: 'ưứừửữự', y: 'yýỳỷỹỵ' };
const VN_BASE = {}; Object.entries(VN_T).forEach(([b, s]) => [...s].forEach((c, i) => { VN_BASE[c] = [b, i]; VN_BASE[c.toUpperCase()] = [b.toUpperCase(), i]; }));
const TONE_KEY = { s: 1, f: 2, r: 3, x: 4, j: 5, z: 0 };
function vnTone(word, t){
  const chars = [...word]; const info = chars.map(c => VN_BASE[c] || null);
  const plain = chars.map((c, i) => info[i] ? info[i][0] : c);
  const cur = info.reduce((a, x) => (x && x[1]) ? x[1] : a, 0);
  let idx = plain.map((c, i) => /[aăâeêioôơuưy]/i.test(c) ? i : -1).filter(i => i >= 0);
  const low = plain.join('').toLowerCase();
  if (idx.length > 1 && (low.startsWith('qu') || (low.startsWith('gi') && idx.length > 1))) idx = idx.slice(1);
  if (!idx.length) return null;
  let pos = idx.find(i => /[ăâêôơư]/i.test(plain[i]));
  if (low.includes('ươ')) pos = idx.find(i => /ơ/i.test(plain[i]));
  if (pos == null){
    if (idx.length >= 3) pos = idx[1];
    else if (idx.length === 2) pos = idx[1] < chars.length - 1 || /^(oa|oe|uy)$/.test(idx.map(i => plain[i].toLowerCase()).join('')) ? idx[1] : idx[0];
    else pos = idx[0];
  }
  const nt = t === cur ? 0 : t;
  const out = plain.map((c, i) => { if (!/[aăâeêioôơuưy]/i.test(c)) return c; const up = c !== c.toLowerCase(); const b = c.toLowerCase(); const r = i === pos ? VN_T[b][nt] : VN_T[b][0]; return up ? r.toUpperCase() : r; });
  return { w: out.join(''), undo: t === cur && t !== 0 };
}
function vnKey(c){
  const before = beforeCaret(); const m = before.match(/[\p{L}]+$/u); const word = m ? m[0] : '';
  const lc = c.toLowerCase();
  if (word && lc in TONE_KEY){ const r = vnTone(word, TONE_KEY[lc]); if (r){ kbInsert(r.w + (r.undo ? c : ''), word.length); return; } }
  if (word){
    const last = word.slice(-1), base = (VN_BASE[last] || [last])[0].toLowerCase();
    const map = { aa: 'â', ee: 'ê', oo: 'ô', aw: 'ă', ow: 'ơ', uw: 'ư', dd: 'đ' };
    const key = base + lc;
    if (map[key] && (lc !== 'd' || word.length === 1 || /^d$/i.test(word[0]))) {
      if (lc === 'd'){ const i = [...word].findIndex(x => /d/i.test(x)); const arr = [...word]; arr[i] = arr[i] === 'D' ? 'Đ' : 'đ'; kbInsert(arr.join(''), word.length); return; }
      if (key === 'ow' && word.length >= 2 && (VN_BASE[word.slice(-2, -1)] || [word.slice(-2, -1)])[0].toLowerCase() === 'u') { const t1 = (VN_BASE[word.slice(-2, -1)] || [0, 0])[1], t2 = (VN_BASE[last] || [0, 0])[1]; kbInsert(VN_T['ư'][t1] + VN_T['ơ'][t2], 2); return; }
      const tone = (VN_BASE[last] || [0, 0])[1]; let ch = map[key]; if (last !== last.toLowerCase()) ch = ch.toUpperCase();
      kbInsert(VN_T[ch.toLowerCase()] ? (last === last.toLowerCase() ? VN_T[ch][tone] : VN_T[ch.toLowerCase()][tone].toUpperCase()) : ch, 1); return;
    }
    if (lc === 'w'){ const arr = [...word]; for (let i = arr.length - 1; i >= 0; i--){ const b = (VN_BASE[arr[i]] || [arr[i]])[0].toLowerCase(); if ('aou'.includes(b)){ const t = (VN_BASE[arr[i]] || [0, 0])[1]; const nb = { a: 'ă', o: 'ơ', u: 'ư' }[b]; arr[i] = VN_T[nb][t]; if (b === 'o' && i > 0 && (VN_BASE[arr[i - 1]] || [arr[i - 1]])[0].toLowerCase() === 'u'){ const t2 = (VN_BASE[arr[i - 1]] || [0, 0])[1]; arr[i - 1] = VN_T['ư'][t2]; } kbInsert(arr.join(''), word.length); return; } } kbInsert('ư'); return; }
  }
  kbInsert(c);
}
/* --- tiếng Trung: gõ pinyin, chọn chữ --- */
function loadIme(){ if (KB.ime || KB.imeLoading) return; KB.imeLoading = true; const s = document.createElement('script'); s.src = 'ime.js?v=8'; s.onload = () => { KB.ime = new Map(window.IME_ZH.split(';').map(x => { const i = x.indexOf(':'); return [x.slice(0, i), x.slice(i + 1).split(',')]; })); KB.imeLoading = false; kbCands(); kbPaint(); }; s.onerror = () => { KB.imeLoading = false; toast('Không tải được bộ gõ tiếng Trung.'); }; document.head.appendChild(s); }
function kbCands(){
  const b = KB.buf.toLowerCase().replace(/'/g, '');
  if (!b || !KB.ime) { KB.cands = []; return; }
  let out = [...(KB.ime.get(b) || [])];
  if (out.length < 9){ for (let n = b.length - 1; n >= 1 && out.length < 12; n--){ const pre = KB.ime.get(b.slice(0, n)); if (pre && /^[a-z]+$/.test(b.slice(n))) { pre.slice(0, 6).forEach(c => { if (!out.includes(c)) out.push(c); }); break; } } }
  KB.cands = out.slice(0, 9);
}
function zhPick(i){ const c = KB.cands[i]; if (!c) return; const b = KB.buf.toLowerCase(); let used = b.length; const exact = KB.ime.get(b) || []; if (!exact.includes(c)){ for (let n = b.length - 1; n >= 1; n--){ if ((KB.ime.get(b.slice(0, n)) || []).includes(c)) { used = n; break; } } } kbInsert(c); KB.buf = KB.buf.slice(used); kbCands(); kbPaint(); }
function zhKey(c){ KB.buf += c; kbCands(); kbPaint(); }
/* --- giao diện bàn phím --- */
function kbHTML(){
  const L = KB.lang;
  const tabs = [['en', 'EN'], ['zh', '中'], ['ko', '한'], ['vi', 'VI']].map(([k, t]) => `<button class="${k === L ? 'on' : ''}" data-kl="${k}">${t}</button>`).join('');
  const key = (ch, cap) => `<button class="k" data-k="${esc(ch)}">${esc(cap || ch)}</button>`;
  let rows = ROWS.map(r => [...r].map(c => {
    if (L === 'ko') { const j = (KB.shift && KO_SHIFT[c]) || KO_KEYS[c]; return key(j, j); }
    const ch = KB.shift ? c.toUpperCase() : c; return key(ch);
  }).join('')).map((r, i) => `<div class="kr">${i === 2 ? `<button class="k w" data-k="SHIFT">${KB.shift ? '⇧ ON' : '⇧'}</button>` : ''}${r}${i === 2 ? '<button class="k w" data-k="BACK">⌫</button>' : ''}</div>`).join('');
  const punct = L === 'zh' ? ['，', '。', '？', '！', '、', '：'] : L === 'ko' ? [',', '.', '?', '!'] : [',', '.', '?', '!', "'", '-'];
  const extra = L === 'vi' ? `<div class="kr">${['ă', 'â', 'đ', 'ê', 'ô', 'ơ', 'ư'].map(c => key(KB.shift ? c.toUpperCase() : c)).join('')}<span class="kdiv"></span>${[['s', 'sắc ´'], ['f', 'huyền `'], ['r', 'hỏi ̉'], ['x', 'ngã ~'], ['j', 'nặng .']].map(([t, n]) => `<button class="k tn" data-tone="${t}">${n}</button>`).join('')}</div>` : '';
  const cand = L === 'zh' ? `<div class="kc"><b>${esc(KB.buf || (KB.ime ? 'gõ pinyin không dấu…' : 'đang tải bộ gõ…'))}</b>${KB.cands.map((c, i) => `<button data-c="${i}"><small>${i + 1}</small>${esc(c)}</button>`).join('')}</div>` : '';
  const hint = { en: 'Gõ bằng phím máy hoặc bấm phím ảo.', zh: 'Gõ pinyin không dấu (vd: nihao) bằng phím máy hoặc phím ảo → chọn chữ bằng số 1–9 / Space chọn chữ đầu.', ko: 'Phím máy được đổi sang bàn phím Hàn 2 bộ (q→ㅂ, w→ㅈ…, Shift cho phụ âm căng). Chữ tự ghép thành khối.', vi: 'Gõ Telex bằng phím máy: aa→â, aw→ă, oo→ô, ow→ơ, uw→ư, dd→đ, s f r x j = sắc huyền hỏi ngã nặng.' }[L];
  return `<div class="kb-top"><div class="kt">${tabs}</div><span class="kh">${hint}</span><button class="kx" data-k="CLOSE" title="Đóng">✕</button></div>${cand}${extra}${rows}
    <div class="kr">${punct.map(p => key(p)).join('')}<button class="k sp" data-k="SPACE">${L === 'zh' && KB.buf ? 'chọn chữ đầu' : 'dấu cách'}</button><button class="k w" data-k="ENTER">↵</button></div>`;
}
function kbPaint(){
  let el = $('#kb');
  if (!KB.open){ if (el) el.remove(); document.body.classList.remove('kb-on'); return; }
  if (!el){ el = document.createElement('div'); el.id = 'kb'; el.className = 'kb'; document.body.appendChild(el); el.addEventListener('mousedown', e => e.preventDefault()); }
  document.body.classList.add('kb-on');
  el.innerHTML = kbHTML();
  $$('[data-kl]', el).forEach(b => b.onclick = () => { KB.lang = b.dataset.kl; S.settings.kbLang = KB.lang; save(); KB.buf = ''; KB.cands = []; KB.shift = false; if (KB.lang === 'zh') loadIme(); kbPaint(); });
  $$('[data-c]', el).forEach(b => b.onclick = () => zhPick(+b.dataset.c));
  $$('[data-tone]', el).forEach(b => b.onclick = () => { const m = beforeCaret().match(/[\p{L}]+$/u); if (!m) return; const r = vnTone(m[0], TONE_KEY[b.dataset.tone]); if (r) kbInsert(r.w, m[0].length); });
  $$('[data-k]', el).forEach(b => b.onclick = () => kbPress(b.dataset.k));
}
function kbPress(k){
  const L = KB.lang;
  if (k === 'CLOSE') { KB.open = false; kbPaint(); return; }
  if (k === 'SHIFT') { KB.shift = !KB.shift; kbPaint(); return; }
  if (k === 'BACK') { if (L === 'zh' && KB.buf) { KB.buf = KB.buf.slice(0, -1); kbCands(); kbPaint(); return; } if (L === 'ko' && koBack()) return; const el = KB.target; if (!el) return; const s = el.selectionStart, e = el.selectionEnd; if (s !== e) kbInsert(''); else if (s > 0) { el.setSelectionRange(s - 1, s); kbInsert(''); } return; }
  if (k === 'SPACE') { if (L === 'zh' && KB.buf) { if (KB.cands.length) zhPick(0); else { kbInsert(KB.buf); KB.buf = ''; kbPaint(); } return; } KB.koComp = false; kbInsert(' '); return; }
  if (k === 'ENTER') { if (L === 'zh' && KB.buf) { kbInsert(KB.buf); KB.buf = ''; kbCands(); kbPaint(); return; } const el = KB.target; if (!el) return; if (el.tagName === 'TEXTAREA') kbInsert('\n'); else el.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true })); return; }
  if (L === 'zh' && /^[a-z]$/i.test(k)) { zhKey(k.toLowerCase()); return; }
  if (L === 'ko' && isVowelJ(k) || L === 'ko' && KL.includes(k) || L === 'ko' && KT.includes(k)) { koType(k); if (KB.shift) { KB.shift = false; kbPaint(); } return; }
  if (L === 'vi' && /^[a-z]$/i.test(k)) { kbInsert(k); return; }
  kbInsert(k); if (KB.shift && L !== 'vi') { KB.shift = false; kbPaint(); }
}
document.addEventListener('keydown', e => {
  if (!KB.open || !KB.target || e.target !== KB.target || e.ctrlKey || e.metaKey || e.altKey) return;
  const L = KB.lang, k = e.key;
  if (L === 'zh'){
    if (/^[a-z]$/i.test(k)) { e.preventDefault(); zhKey(k.toLowerCase()); return; }
    if (KB.buf){
      if (k === 'Backspace') { e.preventDefault(); KB.buf = KB.buf.slice(0, -1); kbCands(); kbPaint(); return; }
      if (k === ' ') { e.preventDefault(); kbPress('SPACE'); return; }
      if (k === 'Enter') { e.preventDefault(); e.stopPropagation(); kbPress('ENTER'); return; }
      if (/^[1-9]$/.test(k)) { e.preventDefault(); zhPick(+k - 1); return; }
      if (k === 'Escape') { e.preventDefault(); KB.buf = ''; kbCands(); kbPaint(); return; }
    }
    if (k === ',') { e.preventDefault(); kbInsert('，'); } else if (k === '.') { e.preventDefault(); kbInsert('。'); } else if (k === '?') { e.preventDefault(); kbInsert('？'); } else if (k === '!') { e.preventDefault(); kbInsert('！'); }
    return;
  }
  if (L === 'ko'){
    const lk = k.length === 1 ? k.toLowerCase() : '';
    if (lk && KO_KEYS[lk]) { e.preventDefault(); koType((e.shiftKey && KO_SHIFT[lk]) || KO_KEYS[lk]); return; }
    if (k === 'Backspace' && koBack()) { e.preventDefault(); return; }
    if (k.length === 1 || k === 'Enter') KB.koComp = false;
    return;
  }
  if (L === 'vi' && /^[a-z]$/i.test(k)) { e.preventDefault(); vnKey(k); }
}, true);
function kbToggle(lang){ KB.open = lang ? true : !KB.open; KB.lang = lang || S.settings.kbLang || KB.lang; if (KB.lang === 'zh') loadIme(); kbPaint(); if (KB.open && KB.target && document.body.contains(KB.target)) KB.target.focus(); }

/* ===================== VIẾT LẠI CÂU (dạng bài rw) ===================== */
function lev(a, b){ if (a === b) return 0; const m = a.length, n = b.length; if (!m || !n) return m || n; let prev = Array.from({ length: n + 1 }, (_, j) => j); for (let i = 1; i <= m; i++){ const cur = [i]; for (let j = 1; j <= n; j++) cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); prev = cur; } return prev[n]; }
const normW = (s, lang) => { s = String(s || '').toLowerCase().normalize('NFC'); return lang === 'en' || lang === 'vi' ? s.replace(/[.,!?;:"'“”‘’()…\-–—]/g, ' ').replace(/\s+/g, ' ').trim() : s.replace(/[\s，。！？、,.!?：:；;“”"'…·()（）\-–—]/g, ''); };
function simBest(v, answers, lang){ let best = 0, ref = answers[0]; answers.forEach(a => { const x = normW(v, lang), y = normW(a, lang); const s = 1 - lev(x, y) / Math.max(x.length, y.length, 1); if (s > best) { best = s; ref = a; } }); return { s: best, ref }; }
function rwHTML(ex, k, n, lang){
  const st = S.ex[k]; const tl = ex.to || lang; const lc = LCLS(tl);
  const kind = { vi2x: `Viết sang ${({ zh: 'tiếng Trung', ko: 'tiếng Hàn', en: 'tiếng Anh', vi: 'tiếng Việt' })[tl]}`, x2vi: 'Viết sang tiếng Việt', tf: 'Viết lại câu theo yêu cầu', para: 'Viết lại cả đoạn', word: 'Viết từ' }[ex.k] || 'Viết lại';
  const verdict = st ? `<span class="verdict ${st.ok ? 'ok' : 'no'}">${st.ok ? 'Đúng' : 'Chưa đúng'}${st.sim != null ? ` · khớp ${Math.round(st.sim * 100)}%` : ''}</span>` : '';
  return `<div class="ex rw ${st ? 'answered' : ''}" data-k="${k}" data-t="rw"><div class="q"><span class="n">${n}</span><span><small class="rwk">${kind}${ex.h ? ' · ' + esc(ex.h) : ''}</small><br><span class="${scriptCls(ex.q)} ${ex.k === 'para' ? 'para' : ''}">${esc(ex.q).replace(/\n/g, '<br>')}</span></span>${ex.say ? `<button class="icbtn" data-say="${esc(ex.say)}" data-sl="${ex.sayLang || lang}">🔊</button>` : ''}</div>
    <textarea class="note rwin ${lc}" rows="${ex.k === 'para' ? 6 : 2}" placeholder="${tl === 'zh' ? 'Gõ chữ Hán (bật bàn phím ⌨ → 中 nếu máy chưa có bộ gõ)' : tl === 'ko' ? 'Gõ chữ Hàn (bàn phím ⌨ → 한)' : tl === 'vi' ? 'Gõ tiếng Việt (bàn phím ⌨ → VI nếu cần)' : 'Type in English…'}" data-kl="${tl}">${st ? esc(st.v) : ''}</textarea>
    <div class="tools"><button class="btn small" data-rwchk>Kiểm tra</button><button class="btn small ghost" data-kbopen="${tl}">⌨ Bàn phím</button><button class="btn small ghost" data-claude>Gửi Claude chấm</button></div>
    <div class="why" ${st ? '' : 'hidden'}>${verdict} Đáp án tham khảo: <b class="${lc}">${esc((st && st.ref) || (Array.isArray(ex.a) ? ex.a[0] : ex.a)).replace(/\n/g, '<br>')}</b>${Array.isArray(ex.a) && ex.a.length > 1 ? `<br><small>Cách viết khác: ${ex.a.slice(1).map(esc).join(' · ')}</small>` : ''}${ex.why ? '<br>' + esc(ex.why) : ''}${st && !st.ok ? '<div class="tools"><button class="btn small ghost" data-rwok>Tôi viết đúng ý — tính là đúng</button><button class="btn small ghost" data-rwredo>Viết lại</button></div>' : ''}</div></div>`;
}
function bindRw(el, ex, k, lang, onAnswer){
  const ta = $('.rwin', el); const tl = ex.to || lang;
  $('[data-kbopen]', el).onclick = () => { KB.target = ta; kbToggle(tl === 'en' ? 'en' : tl); ta.focus(); };
  $('[data-claude]', el).onclick = () => { if (!ta.value.trim()) { toast('Viết bài của bạn trước đã.'); return; } toClaude(`Chấm bài viết lại (${({ zh: 'tiếng Trung', ko: 'tiếng Hàn', en: 'tiếng Anh', vi: 'tiếng Việt' })[tl]}) theo [Đúng/Sai] → [giải thích từng lỗi: từ vựng, ngữ pháp, trật tự từ, cách diễn đạt tự nhiên] → [bản chuẩn${tl === 'zh' ? ' + pinyin' : ''}]. Cuối cùng gợi ý 3 từ/cấu trúc nên học thêm.\nĐề: ${ex.q}${ex.h ? '\nYêu cầu: ' + ex.h : ''}\nBài làm của tôi: ${ta.value.trim()}\nĐáp án tham khảo: ${Array.isArray(ex.a) ? ex.a.join(' / ') : ex.a}`); };
  $('[data-rwchk]', el).onclick = () => {
    const v = ta.value.trim(); if (!v) { toast('Viết câu trả lời trước đã.'); return; }
    const ans = Array.isArray(ex.a) ? ex.a : [ex.a]; const { s, ref } = simBest(v, ans, tl);
    const ok = ex.k === 'x2vi' ? s >= .7 : s >= (ex.k === 'para' ? .85 : .9);
    const was = S.ex[k]; S.ex[k] = { ok, v, sim: s, ref, t: Date.now() }; save();
    if (!was) { addXP(ok ? (ex.k === 'para' ? 8 : 3) : 1, 'drill'); if (!ok) logError(lang === 'vi' ? 'zh' : lang, null, ex.q, v, ref); }
    const fresh = document.createElement('div'); fresh.innerHTML = rwHTML(ex, k, $('.n', el).textContent, lang); const nel = fresh.firstElementChild; el.replaceWith(nel); bindRw(nel, ex, k, lang, onAnswer); if (onAnswer) onAnswer();
  };
  const okb = $('[data-rwok]', el); if (okb) okb.onclick = () => { S.ex[k].ok = true; save(); addXP(2, 'drill'); const fresh = document.createElement('div'); fresh.innerHTML = rwHTML(ex, k, $('.n', el).textContent, lang); const nel = fresh.firstElementChild; el.replaceWith(nel); bindRw(nel, ex, k, lang, onAnswer); if (onAnswer) onAnswer(); };
  const rb = $('[data-rwredo]', el); if (rb) rb.onclick = () => { const v = S.ex[k].v; delete S.ex[k]; save(); const fresh = document.createElement('div'); fresh.innerHTML = rwHTML(ex, k, $('.n', el).textContent, lang); const nel = fresh.firstElementChild; el.replaceWith(nel); $('.rwin', nel).value = v; bindRw(nel, ex, k, lang, onAnswer); $('.rwin', nel).focus(); };
  ta.addEventListener('focus', () => { if (KB.open && KB.lang !== (tl === 'en' ? 'en' : tl)) { KB.lang = tl; if (tl === 'zh') loadIme(); kbPaint(); } });
}

/* ===================== NGUỒN BÀI LUYỆN ===================== */
const RW_BY = lang => B2.rw.filter(x => x.lang === lang);
function rwPool(lang, seed){
  const r = rng(seed); const out = [];
  if (lang === 'zh'){
    const U = Math.max(1, unlocked());
    RW_BY('zh').filter(x => x.k === 'tf').forEach(x => out.push({ t: 'rw', k: 'tf', q: x.q, a: x.a, h: x.h, to: 'zh' }));
    const ss = D.sentences.filter(s => s.l <= U);
    sshuf(ss, r).slice(0, 10).forEach((s, i) => out.push(i % 3 === 2 ? { t: 'rw', k: 'x2vi', q: s.zh, a: [s.vi], to: 'vi', say: s.zh, sayLang: 'zh' } : { t: 'rw', k: 'vi2x', q: s.vi, a: [s.zh], to: 'zh' }));
  } else if (lang === 'ko'){
    const U = Math.max(0, koUnitNow());
    RW_BY('ko').filter(x => x.k === 'tf').forEach(x => out.push({ t: 'rw', k: 'tf', q: x.q, a: x.a, h: x.h, to: 'ko' }));
    const gs = KD.grammar.filter(g => g.lv === 'SC1');
    sshuf(gs, r).slice(0, 8).forEach((g, i) => out.push(i % 3 === 2 ? { t: 'rw', k: 'x2vi', q: g.ex[0], a: [g.ex[1]], to: 'vi', say: g.ex[0], sayLang: 'ko' } : { t: 'rw', k: 'vi2x', q: g.ex[1], a: [g.ex[0]], h: g.f, to: 'ko' }));
    KD.words.filter(w => w.u <= Math.max(U, 1)).slice(0, 200).filter(() => r() < .2).slice(0, 4).forEach(w => out.push({ t: 'rw', k: 'word', q: w.m, a: [w.k], to: 'ko', h: 'Viết từ bằng Hangul' }));
  } else {
    RW_BY('en').filter(x => x.k !== 'para').forEach((x, i) => { out.push({ t: 'rw', k: x.k, q: x.q, a: x.a, h: x.h, to: 'en' }); if (x.k === 'vi2x' && i % 3 === 0) out.push({ t: 'rw', k: 'x2vi', q: x.a[0], a: [x.q], to: 'vi' }); });
  }
  return sshuf(out, r);
}
function paraPool(lang){
  const out = RW_BY(lang).filter(x => x.k === 'para').map(x => ({ t: 'rw', k: 'para', q: x.q, a: x.a, h: x.h, to: lang }));
  B2.reads.filter(x => x.lang === lang).forEach(rd => {
    if (lang === 'en') rd.sents.forEach(([o, v], i) => out.push({ t: 'rw', k: 'para', q: v, a: [o], h: `Dịch ngược bài “${rd.title}”, đoạn ${i + 1}`, to: 'en' }));
    else out.push({ t: 'rw', k: 'para', q: rd.sents.map(s => s[1]).join(' '), a: [rd.sents.map(s => s[0]).join(lang === 'zh' ? '' : ' ')], h: `Dịch ngược bài đọc “${rd.title}” (cấp ${rd.lv})`, to: lang });
  });
  return out;
}
function mcqPool(lang, seed, n = 30){
  const r = rng(seed); let out = [];
  if (lang === 'zh'){
    const U = Math.max(1, unlocked());
    for (let l = Math.max(1, U - 2); l <= U; l++) out.push(...zhAuto(l, seed + l, 6).filter(e => e.t === 'mcq' || e.t === 'order'));
    for (let l = 1; l < Math.max(1, U - 2); l++) out.push(...zhAuto(l, seed + 'o' + l, 3).filter(e => e.t === 'mcq'));
    const th = sshuf(B2.zhv, r).slice(0, 8);
    th.forEach((v, i) => { const pool = B2.zhv.map(x => x.m); const { o, a } = pickOpts(v.m, pool, 4, r); out.push({ t: 'mcq', q: v.h, qz: true, o, a, say: v.h, why: `${v.h} ${v.p} — ${v.m} · Hán-Việt: ${v.hv} (từ chủ đề ${B2.themes[v.th]})` }); });
    BANK.reading.filter(x => x.l <= Math.max(3, U)).slice(0, 4).forEach(x => x.qs.forEach(q => out.push(q)));
  } else if (lang === 'ko'){
    const U = Math.max(0, koUnitNow());
    for (let u = Math.max(0, U - 2); u <= Math.max(U, 0); u++) out.push(...koAuto(u === 0 ? { lv: 'Hangul', s: [0, 1, 2, 3, 4, 8][Math.floor(r() * 6)], u: 0 } : { lv: 'SC1', u, s: 0 }, seed + u));
    sshuf(B2.kov, r).slice(0, 8).forEach(v => { const { o, a } = pickOpts(v.m, B2.kov.map(x => x.m), 4, r); out.push({ t: 'mcq', q: v.k, qz: true, say: v.k, sayLang: 'ko', o, a, why: `${v.k} — ${v.m}${v.h ? ` · ${v.h} (${v.hv})` : ''}` }); });
    KD.grammar.filter(g => g.lv === 'SC1').filter(() => r() < .3).slice(0, 6).forEach(g => { const toks = g.ex[0].replace(/[.?!]$/, '').split(' '); if (toks.length >= 3) out.push({ t: 'order', q: 'Sắp xếp thành câu: ' + g.ex[1], toks: sshuf(toks, r), a: toks.join(' '), vi: g.ex[1] }); });
  } else {
    out.push(...sshuf(ALL_P5(), r).slice(0, 12).map(p5Ex));
    const col = [...D.colloc, ...BANK.colloc];
    sshuf(col, r).slice(0, 6).forEach(c => { const { o, a } = pickOpts(c.vi, col.map(x => x.vi), 4, r); out.push({ t: 'mcq', q: c.en, lang: 'en', say: c.en, sayLang: 'en', o, a, why: c.ex }); });
    sshuf(B2.env, r).slice(0, 8).forEach((v, i) => {
      const re = new RegExp(v.w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
      if (i % 2 && re.test(v.ex)) { const { o, a } = pickOpts(v.w, B2.env.map(x => x.w), 4, r); out.push({ t: 'mcq', q: v.ex.replace(re, '-------'), lang: 'en', o, a, why: `${v.w} — ${v.m}` }); }
      else { const { o, a } = pickOpts(v.m, B2.env.map(x => x.m), 4, r); out.push({ t: 'mcq', q: v.w, lang: 'en', say: v.w, sayLang: 'en', o, a, why: `${v.ex}` }); }
    });
    sshuf(B2.env, r).slice(0, 4).forEach(v => { const toks = v.ex.replace(/[.?!]$/, '').split(' '); if (toks.length >= 4 && toks.length <= 11) out.push({ t: 'order', q: 'Sắp xếp thành câu', toks: sshuf(toks, r), a: toks.join(' '), vi: `${v.w} — ${v.m}` }); });
  }
  out.push(...weekPool(lang).filter(e => e.t === 'mcq' || e.t === 'tf').slice(-20));
  return sshuf(out, r).slice(0, n);
}
function cardPool(lang, seed){
  const r = rng(seed); const out = [];
  if (lang === 'zh'){
    const U = Math.max(1, unlocked()); const ws = [...D.words.filter(w => w.l <= U).map(w => ({ w: w.h, p: w.p, m: w.m })), ...B2.zhv.filter(v => S.cards['x:' + v.id] || S.themeQ.includes('x:' + v.id)).map(v => ({ w: v.h, p: v.p, m: v.m }))];
    sshuf(ws, r).slice(0, 15).forEach((w, i) => out.push(i % 2 ? { t: 'fill', q: `Viết chữ Hán: “${w.m}”`, a: [w.w], why: `${w.w} ${w.p}` } : { t: 'fill', fuzzy: true, q: w.w, qz: true, say: w.w, a: w.m.split(/[,;，]/).map(x => x.replace(/\(.*?\)/g, '').trim()).filter(Boolean), why: `${w.w} ${w.p} — ${w.m}` }));
  } else if (lang === 'ko'){
    const U = Math.max(0, koUnitNow()); const ws = [...KD.words.filter(w => w.u <= Math.max(U, 0)).map(w => ({ w: w.k, m: w.m })), ...B2.kov.filter(v => S.cards['x:' + v.id] || S.themeQ.includes('x:' + v.id)).map(v => ({ w: v.k, m: v.m }))];
    sshuf(ws, r).slice(0, 15).forEach((w, i) => out.push(i % 2 ? { t: 'fill', q: `Viết bằng Hangul: “${w.m}”`, a: [w.w], why: w.w } : { t: 'fill', fuzzy: true, q: w.w, qz: true, say: w.w, sayLang: 'ko', a: w.m.split(/[,;]/).map(x => x.replace(/\(.*?\)/g, '').trim()).filter(Boolean), why: `${w.w} — ${w.m}` }));
  } else {
    const ws = [...B2.env.map(v => ({ w: v.w, m: v.m })), ...[...D.colloc, ...BANK.colloc].map(c => ({ w: c.en, m: c.vi }))];
    sshuf(ws, r).slice(0, 15).forEach((w, i) => out.push(i % 2 ? { t: 'fill', q: `Write in English: “${w.m}”`, a: [w.w], why: w.w, lang: 'en' } : { t: 'fill', fuzzy: true, q: w.w, lang: 'en', say: w.w, sayLang: 'en', a: w.m.split(/[,;]/).map(x => x.replace(/\(.*?\)/g, '').trim()).filter(Boolean), why: `${w.w} — ${w.m}` }));
  }
  return out;
}

/* ===================== TRANG: LUYỆN TẬP HẰNG NGÀY ===================== */
let luyenSalt = {};
function vLuyen(main){
  const parts = location.hash.replace(/^#\/?/, '').split('/');
  const tab = ['tn', 'vl', 'the', 'doc', 'doan', 'tu'].includes(parts[1]) ? parts[1] : 'tn';
  const lang = ['zh', 'ko', 'en'].includes(parts[2]) ? parts[2] : (S.settings.luyenLang || 'zh');
  S.settings.luyenLang = lang;
  const salt = luyenSalt[tab + lang] || 0;
  const seed = `${TODAY()}:${tab}:${lang}:${salt}`;
  const key = `ly:${TODAY()}:${tab}:${lang}:${salt}`;
  const tabs = [['tn', 'Trắc nghiệm 30 câu'], ['vl', 'Viết lại câu'], ['the', 'Thẻ viết từ'], ['doc', 'Bài đọc có dịch'], ['doan', 'Viết lại đoạn'], ['tu', 'Từ theo chủ đề']];
  let list = null, body = '';
  if (tab === 'tn') list = mcqPool(lang, seed, 30);
  else if (tab === 'vl') list = rwPool(lang, seed).slice(0, 12);
  else if (tab === 'the') list = cardPool(lang, seed);
  else if (tab === 'doan') { const pp = paraPool(lang); if (S.revRead) { const rd = readById(S.revRead); const f = rd ? pp.filter(x => x.h && x.h.includes('“' + rd.title + '”')) : []; if (f.length) list = f; S.revRead = null; save(); } if (!list) list = sshuf(pp, rng(seed)).slice(0, 3); }
  const intro = { tn: 'Mỗi ngày một bộ mới, trộn từ vựng, ngữ pháp, xếp câu và đọc hiểu từ mọi bài đã học (bài cũ được ôn lại theo kiểu giãn cách). Làm xong bấm “Bộ khác” để làm tiếp.', vl: 'Viết lại câu theo yêu cầu, dịch Việt → ngoại ngữ và ngược lại. Máy chấm theo độ khớp với đáp án; viết khác mà đúng ý thì bấm “Tôi viết đúng ý”, hoặc gửi Claude chấm kỹ.', the: 'Nhìn từ → viết nghĩa, nhìn nghĩa → viết từ. Viết ra tay buộc não gợi nhớ sâu hơn chọn đáp án.', doan: 'Viết lại cả đoạn văn từ tiếng Việt sang ngoại ngữ — cách nhớ từ mạnh nhất. Bài lấy từ các đoạn mẫu và từ chính bài đọc (dịch ngược rồi so với bản gốc).', doc: 'Đọc từ dễ đến khó, từ ngắn đến dài. Bấm vào câu để hiện bản dịch, bảng từ có phiên âm và nghĩa, thêm từ vào thẻ ôn chỉ bằng một nút.', tu: 'Từ vựng gắn với đời sống, xã hội, con người, nghệ thuật và công việc hợp đồng – dự án.' }[tab];
  if (tab === 'doc'){
    const rs = B2.reads.filter(x => x.lang === lang).sort((a, b) => a.lv - b.lv);
    const wkReads = []; Object.values(WEEKS).forEach(w => Object.entries(w.days || {}).forEach(([d, x]) => ((x[lang] || {}).ex || []).forEach((e, i) => { if (e.t === 'read' && e.sents) wkReads.push(Object.assign({ id: `wk:${d}:${i}`, lv: e.lv || 2, topic: 'Bài tuần ' + d.slice(8) + '/' + d.slice(5, 7) }, e)); })));
    body = `<div class="rlist">${[...rs, ...wkReads].map(x => `<button class="rcard" data-rd="${esc(x.id)}"><span class="lvl l${x.lv}">Cấp ${x.lv}</span><b class="${scriptCls(x.title)}">${esc(x.title)}</b><small>${esc(x.topic || '')} · ${x.sents.length} ${lang === 'en' ? 'đoạn' : 'câu'}${S.done['rd:' + x.id] ? ' · ✓ đã đọc' : ''}</small></button>`).join('')}</div>`;
  } else if (tab === 'tu'){
    const src = lang === 'zh' ? B2.zhv.map(v => ({ id: 'x:' + v.id, w: v.h, p: v.p, m: v.m, hv: v.hv, th: v.th, lv: v.lv })) : lang === 'ko' ? B2.kov.map(v => ({ id: 'x:' + v.id, w: v.k, m: v.m, h: v.h, hv: v.hv, th: v.th, lv: v.lv })) : B2.env.map(v => ({ id: 'x:' + v.id, w: v.w, m: v.m, ex: v.ex, th: v.th, lv: v.lv }));
    body = Object.entries(B2.themes).map(([th, name]) => { const ws = src.filter(w => w.th === th); if (!ws.length) return ''; return `<h2 class="h2">${name} <small>${ws.length} từ</small><button class="btn small ghost" data-addth="${th}" style="margin-left:auto">+ Thêm cả chủ đề vào thẻ ôn</button></h2><div class="vtable vt-${lang}">${ws.map(w => `<div class="vrow" data-say="${esc(w.w)}"><span class="w ${LCLS(lang)}">${esc(w.w)}${S.cards[w.id] ? ' <small class="ok">✓</small>' : S.themeQ.includes(w.id) ? ' <small>⏳</small>' : ''}</span><span class="p">${esc(w.p || '')}</span><span class="m">${esc(w.m)}${w.ex ? `<small>${esc(w.ex)}</small>` : ''}</span><span class="hv">${w.h ? `<span class="han">${esc(w.h)}</span> ` : ''}${esc(w.hv || '')}</span></div>`).join('')}</div>`; }).join('');
    setTimeout(() => { $$('[data-addth]').forEach(b => b.onclick = () => { queueTheme(src.filter(w => w.th === b.dataset.addth).map(w => w.id)); render(); }); $$('.vrow[data-say]').forEach(r => r.onclick = () => sayLang(r.dataset.say, lang)); }, 0);
  } else body = `<div id="lyBody">${exHTML(list, key, lang)}</div>`;
  const sc = list ? exScore(list, key) : null;
  main.innerHTML = topHTML(false) + `<div class="dayhead"><div><h1 class="h1">Luyện tập hằng ngày</h1><p class="lead" style="margin-bottom:10px">${intro}</p></div>
    <div class="tools" style="margin:0">${LANGS.map(([l, g, n, col]) => `<a class="btn small ${l === lang ? '' : 'ghost'}" href="#/luyen/${tab}/${l}">${g} ${n}</a>`).join('')}</div></div>
    <div class="tabs">${tabs.map(([k, n]) => `<button class="${k === tab ? 'on' : ''}" data-t="${k}">${n}</button>`).join('')}</div>
    ${list ? `<div class="lyhead"><span class="score-big" id="lys">${sc.done}/${sc.n} đã làm · đúng ${sc.ok}</span><button class="btn small ghost" id="lyNew">Bộ khác</button><button class="btn small ghost" id="lyKb">⌨ Bàn phím</button></div>` : ''}${body}`;
  $$('.tabs button', main).forEach(b => b.onclick = () => { location.hash = `#/luyen/${b.dataset.t}/${lang}`; });
  if (list){
    bindEx($('#lyBody'), list, lang, () => { const s = exScore(list, key); $('#lys').textContent = `${s.done}/${s.n} đã làm · đúng ${s.ok}${s.done === s.n ? ` · ${Math.round(s.ok / Math.max(1, s.n) * 100)}%` : ''}`; if (s.done === s.n) { day().drill = (day().drill || 0); toast('Xong bộ này! Bấm “Bộ khác” để luyện tiếp.'); } });
    $('#lyNew').onclick = () => { luyenSalt[tab + lang] = salt + 1; render(); };
    $('#lyKb').onclick = () => kbToggle(lang);
  }
  $$('[data-rd]', main).forEach(b => b.onclick = () => openReader(b.dataset.rd, lang));
}
function readById(id){ const r = B2.reads.find(x => x.id === id); if (r) return r; const m = id.match(/^wk:(\d{4}-\d{2}-\d{2}):(\d+)$/); if (!m) return null; for (const w of Object.values(WEEKS)) for (const [d, x] of Object.entries(w.days || {})) if (d === m[1]) for (const l of ['zh', 'ko', 'en']) { const e = ((x[l] || {}).ex || [])[+m[2]]; if (e && e.t === 'read' && e.sents) return Object.assign({ id, lang: l, lv: e.lv || 2 }, e); } return null; }
function openReader(id, lang){
  const rd = readById(id); if (!rd) return;
  const lc = LCLS(rd.lang || lang); const key = 'rd:' + id;
  const qs = rd.qs || [];
  const dr = drawer(`<div class="reader"><span class="lvl l${rd.lv}">Cấp ${rd.lv}</span> <small class="hint">${esc(rd.topic || '')}</small><h2 class="${scriptCls(rd.title)}" style="margin:6px 0 10px">${esc(rd.title)}</h2>
    <div class="tools"><button class="btn small" id="rdAll">Hiện tất cả bản dịch</button><button class="btn small ghost" id="rdSay">🔊 Nghe cả bài</button><button class="btn small ghost" id="rdRev">Dịch ngược bài này</button></div>
    <p class="hint">Bấm vào từng ${rd.lang === 'en' ? 'đoạn' : 'câu'} để hiện / ẩn bản dịch. Đọc to theo giọng mẫu, gạch từ lạ, rồi xem bảng từ bên dưới.</p>
    <div class="rsents">${rd.sents.map(([o, v], i) => `<div class="rs" data-i="${i}"><p class="${lc}">${esc(o)}</p><p class="rv" hidden>${esc(v)}</p></div>`).join('')}</div>
    ${(rd.gloss || []).length ? `<h3 class="h2">Từ mới trong bài <small>bấm để nghe</small><button class="btn small ghost" id="rdAdd" style="margin-left:auto">+ Thêm vào thẻ ôn</button></h3><div class="gloss">${rd.gloss.map(g => `<button class="gl" data-g="${esc(g[0])}"><b class="${lc}">${esc(g[0])}</b>${g[1] ? `<i>${esc(g[1])}</i>` : ''}<span>${esc(g[2] || g[1] || '')}</span></button>`).join('')}</div>` : ''}
    ${qs.length ? `<h3 class="h2">Câu hỏi đọc hiểu</h3><div id="rdQ">${exHTML(qs, key, rd.lang || lang)}</div>` : ''}
    <div class="finish"><button class="btn" id="rdDone" ${S.done[key] ? 'disabled' : ''}>${S.done[key] ? '✓ Đã đọc' : 'Đánh dấu đã đọc'}</button></div></div>`);
  $$('.rs', dr).forEach(s => s.onclick = () => { const v = $('.rv', s); v.hidden = !v.hidden; });
  $('#rdAll', dr).onclick = () => { const any = $$('.rv', dr).some(v => v.hidden); $$('.rv', dr).forEach(v => v.hidden = !any); };
  $('#rdSay', dr).onclick = () => sayLang(rd.sents.map(s => s[0]).join(' '), rd.lang || lang);
  $$('[data-g]', dr).forEach(b => b.onclick = () => sayLang(b.dataset.g.replace(/[…]/g, ''), rd.lang || lang));
  const add = $('#rdAdd', dr); if (add) add.onclick = () => { const L = rd.lang || lang; const ids = []; rd.gloss.forEach(g => { const id2 = 'x:g:' + id + ':' + g[0]; XV[id2] = { lang: L, w: g[0], p: g[1], m: g[2] || g[1], th: '' }; S.glossCards = S.glossCards || {}; S.glossCards[id2] = XV[id2]; ids.push(id2); }); queueTheme(ids); };
  $('#rdRev', dr).onclick = () => { closeLayer(); S.revRead = id; save(); location.hash = `#/luyen/doan/${rd.lang || lang}`; };
  if (qs.length) bindEx($('#rdQ', dr), qs, rd.lang || lang);
  $('#rdDone', dr).onclick = () => { S.done[key] = true; addXP(5, 'read'); save(); toast('Đã đọc xong bài.'); $('#rdDone', dr).disabled = true; $('#rdDone', dr).textContent = '✓ Đã đọc'; };
}


function boot(){ render(); paintTimer(); loadWeeks(); }
/* màn hình đen: gõ mã phòng học (không hiện gì, giống Studio). Mở rồi thì không hỏi lại trong phiên này. */
const HOC_CODE = '213213';
let open = false; try { open = sessionStorage.getItem('hoc-open') === '1'; } catch (e) {}
if (open) boot();
else {
  document.body.classList.add('hoc-locked');
  const gate = $('#gate'), gi = $('#gateIn'); gate.hidden = false; gi.focus();
  let buf = '';
  const unlock = () => { open = true; try { sessionStorage.setItem('hoc-open', '1'); } catch (e) {} gi.blur(); gi.value = ''; gate.hidden = true; document.body.classList.remove('hoc-locked'); document.removeEventListener('keydown', onKey, true); boot(); };
  const feed = d => { if (open) return; buf = (buf + d).slice(-HOC_CODE.length); if (buf === HOC_CODE) unlock(); };
  const onKey = e => { if (open || e.ctrlKey || e.metaKey || e.altKey) return; if (/^[0-9]$/.test(e.key)){ e.preventDefault(); feed(e.key); gi.value = ''; } };
  document.addEventListener('keydown', onKey, true);
  gi.addEventListener('input', () => { const v = gi.value.replace(/[^0-9]/g, ''); gi.value = ''; for (const d of v) feed(d); });
  gate.addEventListener('click', () => gi.focus());
}
})();
