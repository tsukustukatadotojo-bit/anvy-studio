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
const plainHan = text => `<span>${esc(text)}</span>`;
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
const inkSentence = toks => toks.map(k => esc(k.t)).join('');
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
  return filter ? out.filter(filter) : out;
}
const newLeftToday = () => Math.max(0, S.settings.newPerDay - (day().neu || 0));
const zhFilter = id => id[0] !== 't';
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
    const off = !schedOn(ds).length;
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
  const sub = rows.length ? (evening.length ? 'Tối nay: ' + evening.map(r => r.t).join(' · ') : rows[0].t) : (TODAY() < schedStart ? 'Lộ trình bắt đầu Thứ 2, 30/11.' : 'Hôm nay không có khối học tối — ôn 5 phút để giữ lửa.');
  return `<div class="hello">${bar1}
    <div class="row2"><div><h1>${hi}</h1><div class="sub">${esc(sub)}</div></div>
      <div class="seg" role="group" aria-label="Trọng tâm hôm nay"><button data-f="zh" class="${focus() === 'zh' ? 'on' : ''}">中 Trung</button><button data-f="en" class="${focus() === 'en' ? 'on' : ''}">EN Anh</button></div>
      <a class="btn" href="${nextTaskHref()}" id="goNext">Học tiếp</a></div></div>`;
}
function paintTop(){ const t = $('.hello'); if (t) { t.outerHTML = topHTML(!t.classList.contains('ptop')); bindTop(); } renderMe(); }
function bindTop(){
  $$('.seg button').forEach(b => b.onclick = () => { S.settings.focus = b.dataset.f; save(); if (route().name === 'home') render(); });
  const b = $('#stampBtn'); if (!b || b.disabled) return;
  b.onclick = () => {
    const g = day(); g.stamp = true; g.xp += 10; save();
    paintTop(); const nb = $('#stampBtn'); if (nb) nb.classList.add('press');
    const rows = schedOn(TODAY());
    toast(rows.length ? `Đã điểm danh. Hôm nay: ${rows.map(r => r.t).join(' · ')}` : 'Đã điểm danh. Hôm nay là ngày nghỉ — ôn 5 phút là đủ giữ lửa.', 4200);
    if (route().name === 'home') render();
  };
}
function renderMe(){
  const el = $('#me'); if (!el) return;
  el.innerHTML = `<div class="who"><span class="av">薇</span><div><b>Vy</b><small>HSK1 3.0 · TOEIC</small></div></div>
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
  const views = { home: vHome, on: vReview, chu: vChars, cau: vSentences, noi: vSpeak, toeic: vToeic, 'lo-trinh': vPath, so: vNotes, video: vVideo, tra: vTra, thi: vThi, 'nhap-mon': vNhapMon };
  (views[r.name] || vHome)(main, r.arg);
  bindTop(); renderMe();
  main.focus({ preventScroll: true });
}
window.addEventListener('hashchange', () => { closeLayer(); render(); window.scrollTo(0, 0); });

/* ===================== HÔM NAY ===================== */
const STAGES_ZH = [['Ôn & video', 'Kiểm tra chữ cũ ẩn pinyin, xem video bài mới', 45], ['Đào sâu', 'Chiết tự, Hán-Việt, bản chất ngữ pháp', 90], ['Thực chiến', 'Bài tập từng phần, chấm sau khi làm xong', 60], ['Chốt sổ', 'Tóm tắt + 3 câu mồi cho buổi sau', 15]];
const STAGES_EN = [['Cụm 1', 'Part 5 — từ loại, cấu trúc', 40], ['Cụm 2', 'Part 6/7 — đọc hiểu', 60], ['Mổ xẻ lỗi', 'Bẫy đề, collocation, câu phức', 60], ['Chốt', '5–8 collocation đắt giá + câu mồi', 15]];
const STAGES_TIRED = [['Ôn nhẹ', '10 thẻ đến hạn', 10], ['Một câu', 'Sắp xếp hoặc nói đuổi 1 câu', 10], ['Ghi 1 dòng', 'Điều nhớ nhất hôm nay', 5]];
function buildPlan(){
  const g = day(); const t = TODAY(); const tired = !!S.settings.tired[t]; const en = focus() === 'en';
  const U = Math.max(1, unlocked());
  const dueZh = dueCards(zhFilter).length, dueEn = dueCards(enFilter).length;
  const nl = Math.min(newLeftToday(), newCandidates().length);
  const P = [];
  P.push({ k: 'stamp', a: 'Đóng dấu điểm danh', ok: g.stamp, href: null, m: '1 cú bấm' });
  if (t <= '2026-12-13' && !tired){
    P.push({ k: 'tone', a: 'Luyện nghe thanh điệu 10 câu', ok: (g.tone || 0) >= 10, href: '#/nhap-mon/pinyin', m: `${g.tone || 0}/10 · 5 phút` });
    P.push({ k: 'rad', a: 'Học 5 bộ thủ', ok: (g.rad || 0) >= 5, href: '#/on/bo', m: `${g.rad || 0}/5 · 6 phút` });
  }
  if (t < schedStart && !tired){
    P.push({ k: 'write', a: 'Xem và tự viết 3 chữ ở phần 8 nét cơ bản', ok: (g.write || 0) >= 3, href: '#/nhap-mon/net', m: `${g.write || 0}/3 · 8 phút` });
    P.push({ k: 'py', a: 'Nghe và đọc theo bảng thanh mẫu – vận mẫu', ok: (g.tone || 0) >= 20, href: '#/nhap-mon/pinyin', m: '10 phút' });
    P.push({ k: 'rev', a: 'Ôn lại bộ thủ đến hạn', ok: dueCards(id => id[0] === 'b').length === 0 && (g.rev || 0) > 0, href: '#/on/bo', m: `còn ${dueCards(id => id[0] === 'b').length}` });
    return P;
  }
  if (tired){
    P.push({ k: 'rev', a: 'Ôn 10 thẻ', ok: g.rev >= 10, href: '#/on', m: `${g.rev}/10 · 10 phút` });
    P.push({ k: 'drill', a: 'Một câu (xếp câu hoặc nói đuổi)', ok: g.drill + g.speak >= 1, href: `#/cau/${U}`, m: '10 phút' });
    P.push({ k: 'note', a: 'Ghi 1 dòng vào sổ', ok: g.note >= 1, href: '#/so', m: '5 phút' });
  } else if (en){
    P.push({ k: 'rev', a: 'Ôn cụm TOEIC đến hạn', ok: dueEn === 0 && g.rev > 0, href: '#/on/en', m: `còn ${dueEn} · ${Math.max(5, Math.ceil(dueEn / 3))} phút` });
    P.push({ k: 'p5', a: 'Làm 10 câu Part 5', ok: (g.p5 || 0) >= 10, href: '#/toeic/p5', m: `${g.p5 || 0}/10 · 15 phút` });
    P.push({ k: 'rev2', a: 'Ôn thẻ tiếng Trung (giữ nhịp)', ok: dueZh === 0, href: '#/on', m: `còn ${dueZh}` });
    P.push({ k: 'speak', a: 'Nghe & nói 3 câu tiếng Trung', ok: g.speak >= 3, href: '#/noi', m: `${g.speak}/3 · 5 phút` });
    P.push({ k: 'note', a: 'Ghi lỗi đắt giá vào sổ', ok: g.note >= 1, href: '#/so', m: '3 phút' });
  } else {
    P.push({ k: 'rev', a: 'Ôn hết thẻ đến hạn', ok: dueZh === 0 && g.rev > 0, href: '#/on', m: `còn ${dueZh} · ${Math.max(5, Math.ceil(dueZh / 3))} phút` });
    P.push({ k: 'neu', a: `Học ${Math.min(5, Math.max(1, nl + (g.neu || 0)))} thẻ mới`, ok: (g.neu || 0) >= 5 || (nl === 0 && g.neu > 0), href: '#/on', m: `${g.neu || 0} đã học · 8 phút` });
    P.push({ k: 'write', a: 'Tập viết 3 chữ Hán', ok: (g.write || 0) >= 3, href: '#/chu', m: `${g.write || 0}/3 · 6 phút` });
    P.push({ k: 'drill', a: 'Gõ câu & dịch 3 câu', ok: g.drill >= 3, href: `#/cau/${U}`, m: `${g.drill}/3 · 8 phút` });
    P.push({ k: 'speak', a: 'Nghe & nói 5 câu', ok: g.speak >= 5, href: '#/noi', m: `${g.speak}/5 · 6 phút` });
    P.push({ k: 'note', a: 'Ghi 1 dòng vào sổ', ok: g.note >= 1, href: '#/so', m: '3 phút' });
  }
  return P;
}
function vHome(main){
  const t = TODAY(); const rows = schedOn(t); const tired = !!S.settings.tired[t];
  const row = rows.find(r => r.k.startsWith('Tiếng Trung')) || rows.find(r => r.k.startsWith('TOEIC')) || rows[0];
  const isEN = row && row.k.startsWith('TOEIC');
  const U = unlocked(), U1 = Math.max(1, U);
  const dueZh = dueCards(zhFilter).length, dueEn = dueCards(enFilter).length;
  const nl = Math.min(newLeftToday(), newCandidates().length);
  const learnedW = D.words.filter(w => S.cards['r:' + w.id] && S.cards['r:' + w.id].reps >= 2).length;
  const writtenC = D.chars.filter(c => S.cards['w:' + c.c] && S.cards['w:' + c.c].reps >= 1).length;
  const learnedT = D.colloc.filter(x => S.cards['t:' + x.id] && S.cards['t:' + x.id].reps >= 2).length;
  const p5done = Object.values(S.p5).reduce((a, x) => a + x.r, 0);
  const en = focus() === 'en';
  const mods = [
    ['sky', en ? '#/on/en' : '#/on', '习', en ? `${dueEn} cụm` : `${dueZh} thẻ · ${nl} mới`, 'Ôn thẻ', 'Gợi nhớ chủ động, lặp lại ngắt quãng.'],
    ['peach', '#/chu', '字', `${writtenC}/${D.chars.length}`, 'Chữ Hán', 'Chiết tự, Hán-Việt, tập viết nét.'],
    ['mint', `#/cau/${U1}`, '句', `${(SEN_BY_L[U1] || []).length} câu · bài ${U1}`, 'Gõ câu & dịch', 'Sắp xếp, gõ dịch, nghe chép.'],
    ['rose', '#/noi', '说', `${D.sentences.filter(s => s.l <= U1).length} câu`, 'Nghe & nói', 'Đuổi theo giọng chuẩn, máy chấm phát âm.'],
    ['butter', '#/thi', 'EN/中', `${Math.round(learnedW / D.words.length * 100)}% · ${Math.round(learnedT / D.colloc.length * 100)}%`, 'TOEIC & HSK', 'Kiểm tra lên cấp, đề thi thử.', 'sm'],
    ['lilac', '#/so', '记', `${S.errors.length} lỗi`, 'Sổ tay & lỗi', 'Lưu lỗi sai, ghi chú nhanh.'],
    ['red', '#/video', '听', `${LESSONS.length} bài`, 'Video & nghe', 'Video giảng tiếng Việt theo từng bài.'],
    ['sand', '#/tra', '典', `${D.words.length + D.colloc.length} mục`, 'Tra từ điển', 'Trung – Việt – Anh, Hán-Việt, ví dụ.'],
  ];
  const plan = buildPlan();
  const nextI = plan.findIndex(p => !p.ok);
  const carry = (() => { const y = new Date(); y.setDate(y.getDate() - 1); return Object.values(S.cards).filter(c => c.due < new Date(dstr(new Date()) + 'T00:00:00').getTime()).length; })();
  let todayLine;
  if (!row){
    const before = t < schedStart;
    todayLine = `<span class="kind sky">${before ? 'Chuẩn bị' : 'Ngày nghỉ'}</span><b>${before ? 'Lộ trình bắt đầu Thứ 2, 30/11' : 'Không có khối học tối'}</b>
      <span class="f">${before ? 'Học nền tảng trước buổi đầu: 4 thanh điệu, thanh mẫu – vận mẫu, 8 nét cơ bản và các bộ thủ thường gặp. Gõ chữ Hán: bật bàn phím pinyin trên Windows (Cài đặt → Thời gian & ngôn ngữ → Ngôn ngữ → thêm Tiếng Trung giản thể, chuyển bằng Win + Space).' : 'Ôn 5 phút là đủ giữ lửa. Não củng cố trí nhớ trong lúc nghỉ, đừng học dồn.'}</span>
      ${before ? `<div class="acts"><a class="btn small" href="#/nhap-mon/pinyin">Bắt đầu Nhập môn</a><a class="btn small ghost" href="#/nhap-mon/net">8 nét cơ bản</a><a class="btn small ghost" href="#/on/bo">Học bộ thủ</a></div>` : ''}`;
  } else {
    const stages = tired ? STAGES_TIRED : isEN ? STAGES_EN : row.k.startsWith('Tiếng Trung') ? STAGES_ZH : null;
    const runLabel = S.timer && S.timer.label;
    todayLine = `<span class="kind ${isEN ? 'butter' : row.k.startsWith('Tiếng Trung') ? 'peach' : 'lilac'}">${esc(row.k)}</span><b>${esc(row.t)}</b>
      <span class="f">${esc(tired ? 'Bản nhẹ 25 phút hôm nay — vẫn tính là giữ lửa.' : row.f || '')}</span>
      ${stages ? `<div class="stages" style="grid-template-columns:repeat(${stages.length},1fr)">${stages.map(([a, b, m], i) => `<button class="stage ${runLabel === a ? 'run' : ''}" data-timer="${esc(a)}" data-min="${m}"><em>${m} phút · bấm để bấm giờ</em><b>${i + 1}. ${esc(a)}</b><span>${esc(b)}</span></button>`).join('')}</div>` : ''}
      <div class="acts">
        ${row.v && /^https?:/.test(row.v) ? `<a class="btn small" href="${esc(row.v)}" target="_blank" rel="noopener">▶ Video bài</a>` : `<a class="btn small" href="#/video">▶ Video bài</a>`}
        <a class="btn small ghost" href="https://claude.ai/recents" target="_blank" rel="noopener">Mở buổi học với Claude</a>
        <span class="energy" style="flex-basis:auto;margin-left:auto"><button class="switch ${tired ? 'on' : ''}" id="tiredSw" aria-pressed="${tired}" aria-label="Hôm nay mệt"></button>Mệt — bản nhẹ 25 phút</span>
      </div>`;
  }
  // tiến độ lộ trình song hành
  const past = D.sched.filter(r => r.d <= t && r.k !== 'Nghỉ Tết').length;
  const roadPct = Math.round(past / D.sched.filter(r => r.k !== 'Nghỉ Tết').length * 100);
  const hskPct = Math.round(learnedW / D.words.length * 100);
  const toeicPct = Math.round((learnedT / D.colloc.length * 0.6 + Math.min(1, p5done / D.p5.length) * 0.4) * 100);
  const overall = Math.round((hskPct * 0.6 + toeicPct * 0.4));
  const testAt = Math.round(D.sched.findIndex(r => /Thi thử/.test(r.t)) / D.sched.length * 100);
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
        <div class="big"><b>${overall}%</b><span>chặng đường tới HSK1 &amp; TOEIC</span></div>
        <div class="track"><i style="width:${overall}%"></i><em style="left:${testAt}%" title="Thi thử HSK1"></em></div>
        <div class="tl" style="justify-content:flex-start;padding-left:calc(${testAt}% - 40px)">Thi thử HSK1 11/01</div>
        <div class="tracks" style="margin-top:12px">
          <div><span>HSK1 (từ)</span><div class="mini"><i style="width:${hskPct}%;background:var(--peach-ink)"></i></div><small>${hskPct}%</small></div>
          <div><span>TOEIC</span><div class="mini"><i style="width:${toeicPct}%;background:var(--butter-ink)"></i></div><small>${toeicPct}%</small></div>
          <div><span>Lịch 123 buổi</span><div class="mini"><i style="width:${roadPct}%;background:var(--lilac-ink)"></i></div><small>${roadPct}%</small></div>
        </div>
        <div class="stats"><div>Bài đã mở<b>${U}/15</b></div><div>Từ đã thuộc<b>${learnedW}/${D.words.length}</b></div><div>Chữ đã viết<b>${writtenC}/${D.chars.length}</b></div></div>
        <a class="test" href="#/thi">考 Kiểm tra lên cấp <small>20 câu · 15 phút</small></a>
      </section>
      <section class="heatwrap"><h3>13 tuần gần nhất <small>${day().min} phút tập trung hôm nay</small></h3><div class="heat">${cells.join('')}</div></section>
    </div>
  </div>`;
  $$('.stage[data-timer]', main).forEach(b => b.onclick = () => { startTimer(b.dataset.timer, +b.dataset.min); render(); });
  $$('.task', main).forEach(li => li.onclick = () => { if (li.dataset.k === 'stamp') { const sb = $('#stampBtn'); if (sb && !sb.disabled) sb.click(); } else if (li.dataset.href) { session = null; location.hash = li.dataset.href; } });
  const sw = $('#tiredSw'); if (sw) sw.onclick = () => { S.settings.tired[t] = !S.settings.tired[t]; save(); render(); };
}

/* ===================== ÔN THẺ ===================== */
function vReview(main, arg){
  if (!session || session.done){
    const opts = arg === 'bo' ? { filter: id => id[0] === 'b', cap: 15, newCap: Math.max(5, newLeftToday()) }
      : arg === 'en' ? { filter: enFilter, cap: 20, newCap: 6 }
      : arg === 'five' ? (([2, 4].includes(new Date().getDay())) ? { filter: enFilter, cap: 3, newCap: 3 } : { cap: 5, newCap: 2 })
      : arg === 'test' ? { onlyIds: shuffle(Object.keys(S.cards).filter(id => id[0] !== 't' && S.cards[id].reps >= 1 && cardUnlocked(id))), cap: 20 }
      : arg === 'loi' ? { onlyIds: [...new Set(S.errors.filter(e => e.ref && S.cards[e.ref]).map(e => e.ref))], cap: 20 }
      : S.settings.tired[TODAY()] ? { cap: 10, newCap: 2 } : {};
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
  ({ r: cardRecognize, p: cardProduce, l: cardListen, w: cardWrite, t: cardToeic, b: cardRadical })[type](box, id);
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
    if (q === 1){ session.bad++; const w = id[0] === 't' ? T[id.slice(2)] : id[0] === 'b' ? { h: RADS[+id.slice(2)][0], m: 'bộ ' + RADS[+id.slice(2)][2] + ' – ' + RADS[+id.slice(2)][3] } : cardWord(id) || C[id.slice(2)]; logError(id[0] === 't' ? 'en' : 'zh', id, w ? (w.h || w.c || w.en) : id, 'Quên', w ? (w.m || w.vi || '') : ''); if (session.q.length < 80) session.q.push(id); }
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
  main.innerHTML = topHTML() + `<h1 class="h1">TOEIC</h1><p class="lead">Thứ 3 và Thứ 5 là buổi mổ xẻ cùng Claude; ở đây là sân tập hằng ngày: collocation, Part 5 và sổ lỗi từ đề Coursera.</p>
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
function vPath(main){
  const t = TODAY(); const U = unlocked(), cur = currentLesson();
  const weeks = {};
  D.sched.forEach(r => { const d = new Date(r.d + 'T00:00:00'); const mon = new Date(d); mon.setDate(d.getDate() - ((d.getDay() + 6) % 7)); const k = dstr(mon); (weeks[k] = weeks[k] || []).push(r); });
  const past = D.sched.filter(r => r.d <= t && r.k !== 'Nghỉ Tết');
  const stamped = past.filter(r => S.log[r.d] && S.log[r.d].stamp).length;
  main.innerHTML = topHTML() + `<h1 class="h1">Lộ trình HSK1 → HSK3 + TOEIC</h1>
    <p class="lead">${D.sched.length} buổi từ 30/11/2026 đến 21/04/2027, nghỉ Tết 04–14/02. Đã điểm danh ${stamped}/${past.length} buổi tới hôm nay. Thẻ ôn của mỗi bài mở vào đúng tối học bài đó — bài hiện tại: <b>${cur === 0 ? 'Ngữ âm' : 'Bài ' + cur}</b>${U > cur ? `, bạn đã mở trước tới Bài ${U}` : ''}.</p>
    <div class="tools" style="margin-bottom:18px"><button class="btn small ghost" id="unl" ${U >= 15 ? 'disabled' : ''}>Mở trước Bài ${Math.min(15, U + 1)}</button>${S.settings.unlock > cur ? '<button class="btn small ghost" id="relock">Trả về đúng lịch</button>' : ''}
    <label class="chip">Thẻ mới mỗi ngày <input type="number" id="npd" min="3" max="40" value="${S.settings.newPerDay}" style="width:52px;border:0;background:transparent;font-weight:700"></label>
    <label class="chip">Mục tiêu XP <input type="number" id="goal" min="20" max="300" step="10" value="${S.settings.goal}" style="width:58px;border:0;background:transparent;font-weight:700"></label></div>
    ${Object.entries(weeks).map(([k, rows]) => `<section class="panel" style="margin-bottom:12px"><h3>Tuần ${k.slice(8)}/${k.slice(5, 7)}</h3>${rows.map(r => {
      const lg = S.log[r.d]; const isT = r.d === t; const done = lg && lg.stamp;
      const cls = r.k.startsWith('Tiếng Trung') ? 'peach' : r.k.startsWith('TOEIC') ? 'butter' : r.k.startsWith('Nghỉ') ? '' : 'lilac';
      return `<div class="err" style="${isT ? 'outline:2px solid var(--ink);' : ''}${r.d < t && !done && r.k !== 'Nghỉ Tết' ? 'opacity:.7' : ''}"><span class="tag ${cls}">${r.wd} ${r.d.slice(8)}/${r.d.slice(5, 7)}</span><span>${esc(r.t)}</span><span style="font:700 16px var(--han);color:${done ? 'var(--seal)' : 'var(--line)'}">${done ? '到' : '○'}</span></div>`;
    }).join('')}</section>`).join('')}`;
  $('#unl').onclick = () => { if (confirm(`Mở trước Bài ${U + 1}? Nguyên tắc là không vượt cấp — chỉ nên mở khi đã học bài này với Claude hoặc muốn xem trước.`)) { S.settings.unlock = U + 1; save(); render(); } };
  const rl = $('#relock'); if (rl) rl.onclick = () => { S.settings.unlock = 0; save(); render(); };
  $('#npd').onchange = e => { S.settings.newPerDay = Math.max(3, Math.min(40, +e.target.value || 12)); save(); };
  $('#goal').onchange = e => { S.settings.goal = Math.max(20, Math.min(300, +e.target.value || 60)); save(); paintTop(); };
}

/* ===================== SỔ TAY & LỖI ===================== */
function errRow(e){
  const d = new Date(e.t);
  return `<div class="err"><span class="tag ${e.kind === 'en' ? 'butter' : 'peach'}">${e.kind === 'en' ? 'TOEIC' : 'Trung'} · ${d.getDate()}/${d.getMonth() + 1}</span><span>${esc(e.q)}<br><small style="color:var(--ink-3)">Bạn: ${esc(e.a || '—')} · Đúng: <span class="han">${esc(e.right || '')}</span></small></span><span></span></div>`;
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
  main.innerHTML = topHTML(false) + `<h1 class="h1">Luyện thi HSK &amp; TOEIC</h1>
    <p class="lead">Tự kiểm tra đúng điều kiện thi: có giờ, trộn mọi dạng bài, không xem gợi ý. Làm bài kiểm tra cũng là một cách ôn — mỗi lần gợi nhớ khó khăn là một lần nhớ sâu thêm.</p>
    <div class="cards3">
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
const radOf = i => RADS[i];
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
  const tabs = [['pinyin', 'Pinyin & thanh điệu'], ['net', 'Nét cơ bản & bút thuận'], ['bo', 'Bộ thủ']];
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
function boot(){ render(); paintTimer(); }
let open = false; try { open = sessionStorage.getItem('studio-open') === '1'; } catch (e) {}
if (open) boot();
else {
  $('#gate').hidden = false; const gi = $('#gateIn'); gi.focus();
  gi.oninput = () => { if (gi.value === '111213') { try { sessionStorage.setItem('studio-open', '1'); } catch (e) {} $('#gate').hidden = true; boot(); } };
}
})();
