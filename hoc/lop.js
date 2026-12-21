/* Phòng học · 课 Lớp C&E (12/2026) — mục MỚI, nằm riêng trong file này. Không sửa trang / dữ liệu / thẻ ôn có sẵn.
   Dựa trên bộ tài liệu của trung tâm C&E: HSK1 · HSK2 · HSK3 (3.0) và Giao tiếp 2 – Công xưởng (lịch học thứ 2 – 4 – 6).
   • #/lop                 : chọn khoá, lịch buổi học T2-4-6, buổi hôm nay, ôn thẻ đến hạn, tra nhanh từ của khoá, tài liệu gốc (Drive).
   • #/lop/<khoá>/<buổi>   : Học lại (từ vựng, ngữ pháp, câu mẫu, ghi chú slide, ghi chú của tôi) · Ôn tập (thẻ ôn ngắt quãng)
                             · Thực hành (đề luyện tự sinh, chấm ngay) · Tài liệu (slide, file nghe, đáp án SBT).
   • Buổi "Ôn tập & luyện phản xạ" gộp các bài trước đó; buổi "Test cuối khoá" có đề mô phỏng HSK + phiếu trả lời tự chấm.
   Dữ liệu bài: lop/<khoá>.json, lop/de.json, lop/audio.json (tải khi mở). Tiến độ lưu ở trình duyệt, khoá 'lop-v1'. */
(() => {
  'use strict';
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const esc = t => String(t == null ? '' : t).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const pad = n => String(n).padStart(2, '0');
  const dstr = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const TODAY = () => dstr(new Date());
  const DAY = 864e5;
  const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const pick = (a, n) => shuffle(a).slice(0, n);
  const hz = s => String(s || '').replace(/[^\u4e00-\u9fff]/g, '');
  const zhT = L => /[\u4e00-\u9fff]/.test(L.zh) ? `<span class="han">${esc(L.zh)}</span>` : esc(L.zh.replace(/^BÀI\s*\d+\.\s*/i, '').toLowerCase().replace(/^./, x => x.toUpperCase()));
  const KEY = 'lop-v1';
  const load = () => { try { return Object.assign({ course: '', start: {}, done: {}, srs: {}, err: [], best: {}, notes: {}, mock: {}, cx: {}, tet: true }, JSON.parse(localStorage.getItem(KEY)) || {}); } catch (e) { return { course: '', start: {}, done: {}, srs: {}, err: [], best: {}, notes: {}, mock: {}, cx: {}, tet: true }; } };
  const S = load();
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { toast('Bộ nhớ trình duyệt đầy — vào Sổ tay → Sao lưu rồi xoá bớt.'); } };
  function toast(t){ const el = $('#toast'); if (!el) return; el.textContent = t; el.hidden = false; clearTimeout(toast.t); toast.t = setTimeout(() => { el.hidden = true; }, 3400); }
  function say(t, rate){
    if (!t) return;
    if (typeof window.speak === 'function') { try { window.speak(t, 'zh-CN', rate || 0.85); return; } catch (e) {} }
    if (!window.speechSynthesis) return;
    speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(t); u.lang = 'zh-CN'; u.rate = rate || 0.85; speechSynthesis.speak(u);
  }
  const top = () => (typeof window.topHTML === 'function' ? window.topHTML() : '');
  const COURSES = [['HSK1', 'HSK1 (3.0)', 'sky'], ['HSK2', 'HSK2 (3.0)', 'mint'], ['HSK3', 'HSK3 (3.0)', 'lilac'], ['CX2', 'GT2 · Công xưởng', 'peach']];
  const CNAME = Object.fromEntries(COURSES.map(c => [c[0], c[1]]));
  const TYPE = { L: ['Bài mới', 'sky'], R: ['Ôn tập & phản xạ', 'butter'], T: ['Test cuối khoá', 'red'], K: ['Luyện HSKK', 'rose'], D: ['Luyện đề', 'lilac'] };
  /* thư mục sao lưu trên Drive của bạn (bản sao đầy đủ, không phụ thuộc link trung tâm) */
  const DRIVE = {
    root: '1uGXs1Q9jTNogIWuTUvukc5eFER0x7_1c',
    HSK1: { dir: '1V54s6DkTJgxe8uOvzTnxWMpSoZ5Ufjf4', gt: '15ecIVhtwFGGFyD-FJXHYRpROIbiCd0Eh', sbt: '1YNulqghj0Ex7zH8nZKNeidJhDRkWj666', dap: '16fIDSs_rIs_wG9JZZhn3SGAInjNA55Ab', viet: '1eXyY-mn8xSPUoNLC-T94nlt4Sa7Jclv9', lt: '1079AgKKWh8HmHvFlSNAB8ZfR_xcMfNrR', ppt: '1vM9ZtNNP6d6c4K2jSKhqMLg48IKzFwhm' },
    HSK2: { dir: '12RbVxTxeJpgkRnHYVyfL0akVP_u6Z2iM', gt: '1M00q8LXmN80Hk9HRY-OJuin8zAooanNI', sbt: '1q1a9QLrPUfGd5vm5DFzgol2MCACrNglw', dap: '1Zuj1wgi_IrufUCYABFvgz5P5kCf0zAuj', nghe: '1vrdqU71flDjrrVNzlaoZVUW64FftQWCj', viet: '1u7oIs9iTrlCAVUpb6MhnljlfWiEkoDS5', lt: '1KCzw5UOtV0D-nV0GpYREhf0ZeZMcEWlK', ppt: '11JddFSAVSh7YUx1IQdw7QMPXkMzMefcj' },
    HSK3: { dir: '1HYg8XhNNWA3WST3OKIWUfHrs6g6joELW', gt: '1nOXCfKPNNOdXbrnfpErdPbTUi355DZ1J', sbt: '1KsTMnRlzJt6jd1hs6N9ILaSKbGRwAAjK', dap: '1utzmGXmXmsMUExV5fwWi0a1yOQokVtrF', nghe: '10C59oMitUzSEnbHprma9kFBGJhhZoqC8', lt: '1CZmzBdd-xofqu8MLpF_pbSTm5FATjLPz', ppt: '1Tiwdq2FU9zv04fiNX6baf2xNzqeAiw0o' },
    CX2: { dir: '1gAeLoleLIbGktiY3D8F2AvqCYvoAmKJC', gt: '198Y0ORnIatBBm7ccqPUhqeqkQIYSP8Wy', test: '1cK5osP4VKRtakamWc0oF80U74Dd1ZWOa', lt: '1rtykSrNyJ1AYkxHp5A_3VXeTafahIjc5', ppt: '1P9FLniBwXV1cViCQ5m6pjbYgix13EteT' },
  };
  const DOCS = { gt: 'Giáo trình (PDF)', sbt: 'Sách bài tập (PDF)', dap: 'Đáp án SBT', nghe: 'Văn bản bài nghe SBT', viet: 'Vở tập viết', test: 'Đề test cuối khoá', lt: 'Lộ trình 20/30 buổi', ppt: 'Thư mục slide bài giảng' };
  const fview = id => `https://drive.google.com/file/d/${id}/view`;
  const dview = id => `https://drive.google.com/drive/folders/${id}`;

  /* ---------- tải dữ liệu ---------- */
  const DATA = {}; let DE = null, AUD = null;
  async function getJSON(p){ const r = await fetch(p + '?v=1', { cache: 'no-cache' }); if (!r.ok) throw new Error(p); return r.json(); }
  async function course(c){ if (!DATA[c]) DATA[c] = await getJSON('lop/' + c + '.json'); return DATA[c]; }
  async function de(){ if (!DE) DE = await getJSON('lop/de.json'); return DE; }
  async function audio(){ if (!AUD) { try { AUD = await getJSON('lop/audio.json'); } catch (e) { AUD = {}; } } return AUD; }

  /* ---------- lịch T2-4-6 ---------- */
  const isTet = d => S.tet && d >= '2027-02-04' && d <= '2027-02-14';
  function dates(c, n){
    const st = S.start[c]; if (!st) return [];
    const out = []; const d = new Date(st + 'T12:00:00');
    while (![1, 3, 5].includes(d.getDay())) d.setDate(d.getDate() + 1);
    while (out.length < n){ const ds = dstr(d); if ([1, 3, 5].includes(d.getDay()) && !isTet(ds)) out.push(ds); d.setDate(d.getDate() + 1); }
    return out;
  }
  const fmtD = ds => { if (!ds) return ''; const d = new Date(ds + 'T12:00:00'); return ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'][d.getDay()] + ' ' + pad(d.getDate()) + '/' + pad(d.getMonth() + 1); };
  const doneSet = c => new Set(S.done[c] || []);
  function current(c, D){
    const ds = dates(c, D.sessions.length), t = TODAY(), dn = doneSet(c);
    let i = ds.findIndex(x => x >= t); // buổi hôm nay hoặc sắp tới
    const today = ds.indexOf(t);
    const firstUndone = D.sessions.findIndex(s => !dn.has(s.n));
    // vừa học xong hôm nay → gợi ý ôn buổi vừa học
    let rec = today >= 0 ? today : (i > 0 ? i - 1 : (i < 0 && ds.length ? ds.length - 1 : -1));
    if (!ds.length) rec = firstUndone < 0 ? D.sessions.length - 1 : Math.max(0, firstUndone);
    return { ds, today, next: i, rec };
  }

  /* ---------- các bài thuộc buổi ---------- */
  function lessonsOf(D, s){
    if (s.t === 'L') return [D.lessons[s.l]].filter(Boolean);
    const idx = D.sessions.indexOf(s);
    if (s.t === 'R'){ const out = []; for (let i = idx - 1; i >= 0 && D.sessions[i].t !== 'R'; i--) if (D.sessions[i].t === 'L') out.unshift(D.lessons[D.sessions[i].l]); return out.filter(Boolean); }
    return D.sessions.filter(x => x.t === 'L').map(x => D.lessons[x.l]).filter(Boolean); // test / HSKK / luyện đề: cả khoá
  }
  const words = Ls => { const m = new Map(); Ls.forEach(L => L.vocab.forEach(w => { if (!m.has(w.h)) m.set(w.h, Object.assign({ L: L.k }, w)); })); return [...m.values()]; };
  const sents = Ls => Ls.flatMap(L => L.sents.map(x => Object.assign({ L: L.k }, x)));

  /* ---------- thẻ ôn ngắt quãng (riêng của Lớp C&E) ---------- */
  const IV = [0, 1, 3, 7, 16, 35, 80];
  const sk = (c, h) => c + '|' + h;
  function due(c, ws){ const t = TODAY(); return ws.filter(w => { const r = S.srs[sk(c, w.h)]; return !r || r.due <= t; }); }
  function grade(c, h, g){
    const r = S.srs[sk(c, h)] || { lv: 0 };
    if (g === 0) r.lv = 0; else if (g === 1) r.lv = Math.max(1, r.lv); else if (g === 2) r.lv = r.lv + 1; else r.lv = r.lv + 2;
    r.lv = Math.min(r.lv, IV.length - 1);
    r.due = dstr(new Date(Date.now() + (g === 0 ? 0 : IV[r.lv]) * DAY)); r.t = Date.now();
    S.srs[sk(c, h)] = r; save();
  }

  /* ---------- CSS ---------- */
  const css = document.createElement('style');
  css.textContent = `
  .lp-courses{display:flex;gap:8px;flex-wrap:wrap;margin:4px 0 18px}
  .lp-courses a{padding:9px 15px;border-radius:13px;background:var(--card);border:1px solid var(--line);font-weight:800;font-size:14px;text-decoration:none;color:var(--ink)}
  .lp-courses a.on{background:var(--ink);color:#fff;border-color:var(--ink)}
  .lp-hero{display:grid;grid-template-columns:1.3fr 1fr;gap:16px;margin-bottom:16px}
  .lp-card{background:var(--card);border-radius:var(--r-lg);box-shadow:var(--sh);padding:18px}
  .lp-card h3{font-size:15px;font-weight:800;margin-bottom:8px}
  .lp-big{font-size:22px;font-weight:800;letter-spacing:-.01em;line-height:1.25}
  .lp-muted{color:var(--ink-3);font-size:13.5px}
  .lp-row{display:flex;gap:8px;flex-wrap:wrap;align-items:center}
  .lp-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(210px,1fr));gap:10px}
  .lp-s{display:block;text-decoration:none;color:var(--ink);background:var(--card);border:1px solid var(--line);border-radius:14px;padding:11px 13px;position:relative}
  .lp-s:hover{border-color:var(--ink-3)}
  .lp-s b{font-size:13px;font-weight:800}.lp-s small{display:block;color:var(--ink-3);font-size:12.5px;margin-top:2px}
  .lp-s p{font-size:13.5px;margin-top:4px;line-height:1.35}
  .lp-s.done{opacity:.62}.lp-s.today{outline:2px solid var(--ink);outline-offset:1px}
  .lp-s .tag{position:absolute;top:9px;right:10px;font-size:11px;font-weight:800;padding:2px 7px;border-radius:999px}
  .lp-tag-sky{background:var(--sky);color:var(--sky-ink)}.lp-tag-butter{background:var(--butter);color:var(--butter-ink)}.lp-tag-red{background:var(--red);color:var(--red-ink)}.lp-tag-rose{background:var(--rose);color:var(--rose-ink)}.lp-tag-lilac{background:var(--lilac);color:var(--lilac-ink)}
  .lp-voc{width:100%;border-collapse:collapse;font-size:14.5px}
  .lp-voc th{font-size:12px;text-align:left;color:var(--ink-3);font-weight:700;padding:6px 8px;border-bottom:1px solid var(--line)}
  .lp-voc td{padding:7px 8px;border-bottom:1px solid var(--line);vertical-align:top}
  .lp-voc td.h{font-family:var(--han);font-size:21px;white-space:nowrap;cursor:pointer}
  .lp-hide-p .lp-p,.lp-hide-v .lp-v{filter:blur(6px);cursor:pointer}
  .lp-hide-p .lp-p.show,.lp-hide-v .lp-v.show{filter:none}
  .lp-sent{padding:9px 2px;border-bottom:1px dashed var(--line);display:flex;gap:10px;align-items:flex-start}
  .lp-sent .z{font-family:var(--han);font-size:19px;cursor:pointer}
  .lp-sent .pp{color:var(--ink-3);font-size:13px;display:none}.lp-sent.op .pp{display:block}
  .lp-sent .vv{font-size:13.5px;color:var(--ink-2)}
  .lp-ic{border:1px solid var(--line-2);background:var(--card);border-radius:9px;padding:3px 8px;font-size:13px;flex:none}
  .lp-g{background:var(--panel);border-radius:14px;padding:12px 14px;margin-bottom:10px;white-space:pre-line;font-size:14px;line-height:1.55}
  .lp-g b{display:block;margin-bottom:4px}
  .lp-notes{max-height:420px;overflow:auto;white-space:pre-line;font-size:13.5px;line-height:1.55;background:var(--panel);border-radius:14px;padding:12px 14px}
  .lp-ta{width:100%;min-height:150px;border:1px solid var(--line-2);border-radius:14px;padding:12px;font:inherit;background:var(--card)}
  .lp-flash{max-width:560px;margin:8px auto;text-align:center;background:var(--card);border-radius:var(--r-xl);box-shadow:var(--sh);padding:30px 24px}
  .lp-flash .f{font-family:var(--han);font-size:56px;line-height:1.2}
  .lp-flash .b{margin-top:14px;min-height:64px}
  .lp-q{max-width:720px;margin:0 auto;background:var(--card);border-radius:var(--r-xl);box-shadow:var(--sh);padding:22px}
  .lp-q .prompt{font-size:15px;color:var(--ink-2);margin-bottom:8px}
  .lp-q .main{font-size:26px;font-weight:700;margin:6px 0 14px;line-height:1.35}
  .lp-q .main.zh{font-family:var(--han);font-size:34px;font-weight:500}
  .lp-opts{display:grid;grid-template-columns:1fr 1fr;gap:10px}
  .lp-opts button{border:1px solid var(--line-2);background:var(--card);border-radius:14px;padding:12px;font-size:16px;text-align:left}
  .lp-opts button.zh{font-family:var(--han);font-size:22px;text-align:center}
  .lp-opts button.ok{background:var(--mint);border-color:var(--mint-ink)}.lp-opts button.bad{background:var(--rose);border-color:var(--rose-ink)}
  .lp-in{width:100%;font-size:22px;padding:12px 14px;border:1px solid var(--line-2);border-radius:14px;font-family:var(--han);background:var(--card)}
  .lp-tiles{display:flex;flex-wrap:wrap;gap:8px;min-height:52px;padding:8px;border:1px dashed var(--line-2);border-radius:14px;margin-bottom:10px}
  .lp-tiles button{font-family:var(--han);font-size:21px;padding:6px 11px;border-radius:11px;border:1px solid var(--line-2);background:var(--card)}
  .lp-fb{margin-top:12px;padding:10px 12px;border-radius:12px;font-size:14.5px;line-height:1.5}
  .lp-fb.ok{background:var(--mint)}.lp-fb.bad{background:var(--rose)}
  .lp-bar{height:6px;background:var(--line);border-radius:9px;overflow:hidden;margin-bottom:14px}.lp-bar i{display:block;height:100%;background:var(--ink)}
  .lp-sheet{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:6px}
  .lp-sheet label{display:flex;align-items:center;gap:6px;background:var(--card);border:1px solid var(--line);border-radius:10px;padding:5px 8px;font-size:13.5px}
  .lp-sheet label b{width:24px}
  .lp-sheet input{width:64px;padding:4px 6px;border:1px solid var(--line-2);border-radius:8px;font-family:var(--han)}
  .lp-sheet label.ok{background:var(--mint)}.lp-sheet label.bad{background:var(--rose)}
  .lp-aud iframe{width:100%;height:64px;border:0;border-radius:12px;background:var(--panel)}
  .lp-aud .it{margin-bottom:8px}.lp-aud .it small{display:block;font-weight:700;font-size:12.5px;margin-bottom:3px}
  .lp-pre{white-space:pre-wrap;font-size:13.5px;line-height:1.55;background:var(--panel);border-radius:14px;padding:12px 14px;max-height:480px;overflow:auto}
  .lp-docs a{display:inline-flex;margin:0 6px 6px 0}
  details.lp-d{background:var(--card);border-radius:var(--r-lg);box-shadow:var(--sh);padding:12px 16px;margin-bottom:12px}
  details.lp-d summary{cursor:pointer;font-weight:800}
  @media (max-width:1100px){ .lp-hero{grid-template-columns:1fr} .lp-opts{grid-template-columns:1fr} }`;
  document.head.appendChild(css);

  /* ---------- thanh trái ---------- */
  function addNav(){
    const nav = $('#nav'); if (!nav || nav.querySelector('[data-r="lop"]')) return;
    const a = document.createElement('a'); a.href = '#/lop'; a.dataset.r = 'lop'; a.innerHTML = '<span class="ic peach">班</span>Lớp C&amp;E · giáo trình';
    nav.appendChild(a);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', addNav); else addNav();
  setTimeout(addNav, 400);

  /* ---------- router ---------- */
  const route = () => { const p = location.hash.replace(/^#\/?/, '').split('/').map(decodeURIComponent); return { c: p[1] || '', n: +p[2] || 0, has: p.length > 2 && p[2] !== '', tab: p[3] || '' }; };
  window.HOC_VIEWS = Object.assign(window.HOC_VIEWS || {}, { lop: (m) => view(m) });
  async function view(main){
    const r = route();
    main.innerHTML = top() + '<p class="lp-muted">Đang mở tài liệu lớp…</p>';
    try {
      if (r.c && r.has) await vSession(main, r.c, r.n, r.tab);
      else await vHome(main, r.c);
    } catch (e) { main.innerHTML = top() + `<h1 class="h1">Lớp C&amp;E</h1><p class="lead">Không mở được dữ liệu lớp (${esc(e.message)}). Kiểm tra mạng rồi tải lại trang.</p>`; }
    $$('#nav a[data-r]').forEach(a => a.classList.toggle('on', a.dataset.r === 'lop'));
  }

  /* ===================================================== TRANG CHÍNH ===== */
  async function vHome(main, cArg){
    const c = COURSES.some(x => x[0] === cArg) ? cArg : (S.course || 'HSK1');
    if (cArg && cArg !== S.course){ S.course = c; save(); }
    const D = await course(c);
    const cur = current(c, D), dn = doneSet(c);
    const ws = words(D.sessions.filter(s => s.t === 'L' && dn.has(s.n)).map(s => D.lessons[s.l]).filter(Boolean));
    const du = due(c, ws.filter(w => S.srs[sk(c, w.h)]));
    const fresh = ws.filter(w => !S.srs[sk(c, w.h)]).length;
    const s = D.sessions[Math.max(0, cur.rec)];
    const when = cur.ds.length ? (cur.today >= 0 ? 'Hôm nay ' + fmtD(TODAY()) : 'Buổi gần nhất · ' + fmtD(cur.ds[cur.rec])) : 'Chưa đặt ngày bắt đầu — đang dùng buổi chưa học đầu tiên';
    const nextS = cur.next >= 0 && cur.next !== cur.today ? D.sessions[cur.next] : null;
    const errN = S.err.filter(e => e.c === c).length;
    main.innerHTML = top() + `<h1 class="h1">Lớp C&amp;E · giáo trình trung tâm</h1>
      <p class="lead">Học lại và ôn ngay sau mỗi buổi học (thứ 2 – 4 – 6). Toàn bộ slide, file nghe, đáp án đã được sao lưu vào Drive của bạn.</p>
      <div class="lp-courses">${COURSES.map(x => `<a href="#/lop/${x[0]}" class="${x[0] === c ? 'on' : ''}">${esc(x[1])}</a>`).join('')}</div>
      <div class="lp-hero">
        <div class="lp-card">
          <div class="lp-muted">${esc(when)}</div>
          <div class="lp-big" style="margin:6px 0 4px">Buổi ${s.n}: ${esc(s.vn)}</div>
          ${s.t === 'L' && D.lessons[s.l] && /[\u4e00-\u9fff]/.test(D.lessons[s.l].zh) ? `<div class="han" style="font-size:20px;margin-bottom:10px">${esc(D.lessons[s.l].zh)}</div>` : `<div style="margin-bottom:10px"><span class="chip">${TYPE[s.t][0]}</span></div>`}
          <div class="lp-row">
            <a class="btn" href="#/lop/${c}/${s.n}/hoc">Học lại</a>
            <a class="btn ghost" href="#/lop/${c}/${s.n}/on">Ôn tập</a>
            <a class="btn ghost" href="#/lop/${c}/${s.n}/luyen">Thực hành</a>
            <button class="btn small ghost" id="lpDone">${dn.has(s.n) ? '✓ Đã học buổi này' : 'Đánh dấu đã học'}</button>
          </div>
          ${nextS ? `<p class="lp-muted" style="margin-top:12px">Buổi tới (${fmtD(cur.ds[cur.next])}): <b>Buổi ${nextS.n} · ${esc(nextS.vn)}</b> — <a href="#/lop/${c}/${nextS.n}/hoc">xem trước</a></p>` : ''}
        </div>
        <div class="lp-card">
          <h3>Ôn thẻ của khoá</h3>
          <p class="lp-muted">${du.length} thẻ đến hạn · ${fresh} từ mới chưa ôn (từ các buổi đã học)</p>
          <div class="lp-row" style="margin:10px 0 14px"><button class="btn small" id="lpRev" ${du.length + fresh ? '' : 'disabled'}>Ôn ngay</button>${errN ? `<a class="btn small ghost" href="#/lop/${c}/0/loi">Lỗi sai của lớp (${errN})</a>` : ''}</div>
          <h3>Lịch học</h3>
          <div class="lp-row"><label class="lp-muted">Buổi 1 học ngày <input type="date" id="lpStart" value="${esc(S.start[c] || '')}"></label></div>
          <label class="lp-muted" style="display:block;margin-top:6px"><input type="checkbox" id="lpTet" ${S.tet ? 'checked' : ''}> Nghỉ Tết 04–14/02/2027</label>
          <p class="lp-muted" style="margin-top:6px">${cur.ds.length ? `Kết thúc dự kiến: ${fmtD(cur.ds[cur.ds.length - 1])}/${cur.ds[cur.ds.length - 1].slice(0, 4)}` : 'Chọn ngày buổi 1, lịch sẽ tự xếp theo thứ 2 – 4 – 6.'}</p>
        </div>
      </div>
      <div class="lp-card" style="margin-bottom:16px">
        <div class="lp-row" style="justify-content:space-between;margin-bottom:10px"><h3 style="margin:0">${esc(D.name)} · ${D.sessions.length} buổi</h3><input id="lpFind" placeholder="Tra nhanh từ của khoá (chữ Hán, pinyin hoặc nghĩa)…" style="min-width:320px;padding:8px 12px;border:1px solid var(--line-2);border-radius:11px;background:var(--card)"></div>
        <div id="lpFound"></div>
        <div class="lp-grid">${D.sessions.map((x, i) => {
          const L = x.t === 'L' ? D.lessons[x.l] : null; const ty = TYPE[x.t];
          return `<a class="lp-s ${dn.has(x.n) ? 'done' : ''} ${cur.ds[i] && cur.ds[i] === TODAY() ? 'today' : ''}" href="#/lop/${c}/${x.n}/hoc">
            <span class="tag lp-tag-${ty[1]}">${ty[0]}</span><b>Buổi ${x.n}${dn.has(x.n) ? ' ✓' : ''}</b><small>${cur.ds[i] ? fmtD(cur.ds[i]) : '&nbsp;'}</small>
            <p>${L && /[\u4e00-\u9fff]/.test(L.zh) ? `<span class="han">${esc(L.zh)}</span><br>` : ''}${esc(x.vn)}</p></a>`; }).join('')}</div>
      </div>
      <div class="lp-card"><h3>Tài liệu gốc (bản sao trong Drive của bạn)</h3>
        <div class="lp-docs">${Object.entries(DRIVE[c]).filter(([k]) => k !== 'dir').map(([k, id]) => `<a class="btn small ghost" target="_blank" rel="noopener" href="${k === 'ppt' ? dview(id) : fview(id)}">${esc(DOCS[k] || k)}</a>`).join('')}
        <a class="btn small" target="_blank" rel="noopener" href="${dview(DRIVE[c].dir)}">Mở cả thư mục ${esc(D.name)}</a></div>
        <p class="lp-muted" style="margin-top:6px">Thư mục gốc: “11. Trung tâm C&amp;E – HSK1, HSK2, HSK3, GT2 Công xưởng (sao lưu 21-12-2026)”.</p></div>`;
    $('#lpStart').onchange = e => { S.start[c] = e.target.value; save(); vHome(main, c); };
    $('#lpTet').onchange = e => { S.tet = e.target.checked; save(); vHome(main, c); };
    $('#lpDone').onclick = () => { const a = new Set(S.done[c] || []); a.has(s.n) ? a.delete(s.n) : a.add(s.n); S.done[c] = [...a]; save(); vHome(main, c); };
    $('#lpRev').onclick = () => { location.hash = `#/lop/${c}/0/on`; };
    const all = words(Object.values(D.lessons));
    $('#lpFind').oninput = e => {
      const q = e.target.value.trim().toLowerCase(); const box = $('#lpFound');
      if (!q){ box.innerHTML = ''; return; }
      const strip = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
      const hits = all.filter(w => w.h.includes(q) || strip(w.p).replace(/\s/g, '').includes(strip(q).replace(/\s/g, '')) || strip(w.v).includes(strip(q))).slice(0, 12);
      const sess = h => D.sessions.find(x => x.t === 'L' && x.l === h);
      box.innerHTML = hits.length ? `<table class="lp-voc" style="margin-bottom:14px">${hits.map(w => { const ss = sess(w.L); return `<tr><td class="h" data-say="${esc(w.h)}">${esc(w.h)}</td><td>${esc(w.p)}</td><td>${esc(w.v)}</td><td>${ss ? `<a href="#/lop/${c}/${ss.n}/hoc">Buổi ${ss.n}</a>` : ''}</td></tr>`; }).join('')}</table>` : '<p class="lp-muted" style="margin-bottom:12px">Không thấy trong khoá này.</p>';
      $$('[data-say]', box).forEach(x => x.onclick = () => say(x.dataset.say));
    };
  }

  /* ===================================================== MỘT BUỔI ===== */
  async function vSession(main, c, n, tab){
    const D = await course(c);
    if (n === 0 || !D.sessions[n - 1]) return vAllReview(main, c, D, tab);
    const s = D.sessions[n - 1];
    const Ls = lessonsOf(D, s);
    tab = tab || 'hoc';
    const tabs = [['hoc', 'Học lại'], ['on', 'Ôn tập'], ['luyen', 'Thực hành'], ['tl', 'Tài liệu']];
    if (s.t === 'T') tabs.splice(2, 0, ['thi', 'Bài test']);
    if (s.t === 'K') tabs.splice(2, 0, ['noi', 'Luyện nói HSKK']);
    if (s.t === 'R') tabs.splice(3, 0, ['px', 'Luyện phản xạ']);
    if (!tabs.some(t => t[0] === tab)) tab = 'hoc';
    const dn = doneSet(c); const ds = dates(c, D.sessions.length)[n - 1];
    const L0 = Ls[0];
    main.innerHTML = top() + `<div class="lp-row lp-muted" style="margin-bottom:6px"><a href="#/lop/${c}">← ${esc(D.name)}</a><span>·</span><span>Buổi ${n}/${D.sessions.length}${ds ? ' · ' + fmtD(ds) : ''}</span>
        ${n > 1 ? `<a href="#/lop/${c}/${n - 1}/${tab}">‹ buổi trước</a>` : ''}${n < D.sessions.length ? `<a href="#/lop/${c}/${n + 1}/${tab}">buổi sau ›</a>` : ''}</div>
      <h1 class="h1">${s.t === 'L' && L0 ? (/[\u4e00-\u9fff]/.test(L0.zh) ? `<span class="han">${esc(L0.zh)}</span>` : `Bài ${esc(String(L0.k).replace(/\D/g, '') || '')} · ${esc(s.vn)}`) : esc(TYPE[s.t][0])}</h1>
      <p class="lead">${s.t === 'L' ? (/[\u4e00-\u9fff]/.test(L0 && L0.zh || '') ? esc(s.vn) : esc(D.name)) : s.t === 'R' ? `${esc(s.vn)} — gộp ${Ls.length} bài: ${Ls.map(zhT).join(' · ')}` : `${esc(s.vn)} — dùng từ và câu của cả khoá (${Ls.length} bài).`}</p>
      <div class="lp-row" style="margin-bottom:14px"><div class="tabs" style="margin:0">${tabs.map(t => `<button data-t="${t[0]}" class="${t[0] === tab ? 'on' : ''}">${t[1]}</button>`).join('')}</div>
      <button class="btn small ghost" id="lpDone">${dn.has(n) ? '✓ Đã học buổi này' : 'Đánh dấu đã học'}</button></div>
      <div id="lpBody"></div>`;
    $$('.tabs button', main).forEach(b => b.onclick = () => { location.hash = `#/lop/${c}/${n}/${b.dataset.t}`; });
    $('#lpDone').onclick = () => { const a = new Set(S.done[c] || []); a.has(n) ? a.delete(n) : a.add(n); S.done[c] = [...a]; save(); $('#lpDone').textContent = a.has(n) ? '✓ Đã học buổi này' : 'Đánh dấu đã học'; };
    const body = $('#lpBody');
    if (tab === 'hoc') return tHoc(body, c, n, s, Ls);
    if (tab === 'on') return tOn(body, c, words(Ls), `Buổi ${n}`);
    if (tab === 'luyen') return tLuyen(body, c, n, Ls);
    if (tab === 'px') return tPhanXa(body, c, Ls);
    if (tab === 'noi') return tNoi(body, c, Ls);
    if (tab === 'thi') return tThi(body, c, n, Ls);
    if (tab === 'tl') return tTaiLieu(body, c, s, Ls);
  }

  /* ---- Học lại ---- */
  function tHoc(body, c, n, s, Ls){
    const many = Ls.length > 1;
    const k = c + ':' + n;
    body.innerHTML = `
      <div class="lp-card" style="margin-bottom:14px"><h3>Ghi chú của tôi sau buổi học</h3>
        <textarea class="lp-ta" id="lpNote" placeholder="Ghi lại điều cô dạy thêm, câu chưa hiểu, mẹo nhớ… (tự lưu)">${esc(S.notes[k] || '')}</textarea>
        <p class="lp-muted" id="lpNoteSt" style="margin-top:4px">${S.notes[k] ? 'Đã lưu trên máy này.' : ''}</p></div>
      ${Ls.map((L, i) => `${many ? `<details class="lp-d" ${i === Ls.length - 1 ? 'open' : ''}><summary>${zhT(L)} · ${L.vocab.length} từ</summary>` : ''}
        ${lessonHTML(L)}${many ? '</details>' : ''}`).join('')}`;
    const ta = $('#lpNote'); let t0;
    ta.oninput = () => { clearTimeout(t0); t0 = setTimeout(() => { S.notes[k] = ta.value; save(); $('#lpNoteSt').textContent = 'Đã lưu ' + new Date().toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' }); }, 500); };
    bindLesson(body);
  }
  function lessonHTML(L){
    const g = L.grammar.map(b => `<div class="lp-g"><b>${esc(b[0])}</b>${esc(b.slice(1).join('\n'))}</div>`).join('');
    return `
      <div class="lp-card lp-hide-p" style="margin-bottom:14px" data-vbox>
        <div class="lp-row" style="justify-content:space-between;margin-bottom:6px"><h3 style="margin:0">Từ vựng (${L.vocab.length})</h3>
          <div class="lp-row"><button class="btn small ghost" data-tg="p">Hiện/ẩn pinyin</button><button class="btn small ghost" data-tg="v">Che nghĩa để tự kiểm tra</button><button class="btn small ghost" data-all="${esc(L.vocab.map(w => w.h).join('，'))}">🔊 Nghe cả bài</button></div></div>
        ${L.vocab.length ? `<table class="lp-voc"><tr><th>#</th><th>Chữ Hán</th><th>Pinyin</th><th>Từ loại</th><th>Nghĩa</th></tr>
          ${L.vocab.map((w, i) => `<tr><td class="lp-muted">${i + 1}</td><td class="h" data-say="${esc(w.h)}">${esc(w.h)}</td><td class="lp-p">${esc(w.p)}</td><td class="lp-muted">${esc(w.pos)}</td><td class="lp-v">${esc(w.v)}</td></tr>`).join('')}</table>` : '<p class="lp-muted">Bài ngữ âm — xem phần ghi chú slide bên dưới (thanh mẫu, vận mẫu, thanh điệu) và mục Nhập môn của Phòng học.</p>'}
      </div>
      ${g ? `<div class="lp-card" style="margin-bottom:14px"><h3>Ngữ pháp &amp; cấu trúc</h3>${g}</div>` : ''}
      <div class="lp-card" style="margin-bottom:14px"><div class="lp-row" style="justify-content:space-between"><h3 style="margin:0">Câu mẫu &amp; bài khoá (${L.sents.length})</h3><span class="lp-muted">Bấm câu để nghe · “拼” để xem pinyin</span></div>
        ${L.sents.map(x => `<div class="lp-sent"><button class="lp-ic" data-op>拼</button><div><div class="z" data-say="${esc(x.z)}">${esc(x.z)}</div><div class="pp">${esc(x.p)}</div>${x.v ? `<div class="vv">${esc(x.v)}</div>` : ''}</div></div>`).join('')}
      </div>
      <details class="lp-d"><summary>Toàn bộ chữ trên slide bài giảng</summary><div class="lp-notes" style="margin-top:10px">${esc(L.notes.join('\n'))}</div></details>`;
  }
  function bindLesson(root){
    $$('[data-say]', root).forEach(x => x.onclick = () => say(x.dataset.say));
    $$('[data-all]', root).forEach(x => x.onclick = () => say(x.dataset.all, 0.75));
    $$('[data-op]', root).forEach(b => b.onclick = () => b.parentElement.classList.toggle('op'));
    $$('[data-vbox]', root).forEach(box => {
      $$('[data-tg]', box).forEach(b => b.onclick = () => box.classList.toggle('lp-hide-' + b.dataset.tg));
      box.addEventListener('click', e => { const t = e.target.closest('.lp-p,.lp-v'); if (t) t.classList.toggle('show'); });
    });
  }

  /* ---- Ôn tập (thẻ) ---- */
  function tOn(body, c, ws, label){
    let q = shuffle(due(c, ws)); const all = ws.length;
    let i = 0, flip = false, done = 0;
    const paint = () => {
      if (!q.length){ body.innerHTML = `<div class="lp-flash"><div class="lp-big">Không còn thẻ đến hạn 🎉</div><p class="lp-muted" style="margin-top:8px">${all} từ của ${esc(label)}. Thẻ sẽ quay lại theo lịch 1 – 3 – 7 – 16 – 35 ngày.</p>
        <div class="lp-row" style="justify-content:center;margin-top:14px"><button class="btn ghost" id="lpAgain">Ôn lại tất cả (không tính lịch)</button></div></div>`;
        $('#lpAgain').onclick = () => { q = shuffle(ws); i = 0; paint(); }; return; }
      if (i >= q.length){ q = shuffle(due(c, ws)); i = 0; if (!q.length) return paint(); }
      const w = q[i];
      body.innerHTML = `<div class="lp-bar"><i style="width:${Math.round(done / (done + q.length - i) * 100)}%"></i></div>
        <div class="lp-flash"><div class="lp-muted">${esc(label)} · còn ${q.length - i} thẻ</div>
          <div class="f">${esc(w.h)}</div>
          <div class="b">${flip ? `<div style="font-size:18px;font-weight:700">${esc(w.p)}</div><div style="font-size:16px;margin-top:4px">${esc(w.v)}</div><div class="lp-muted">${esc(w.pos)}</div>` : '<span class="lp-muted">Nhớ nghĩa + cách đọc trước, rồi bấm Lật (phím Space)</span>'}</div>
          <div class="lp-row" style="justify-content:center;margin-top:14px">${flip ? `<button class="btn ghost" data-g="0">Quên (1)</button><button class="btn ghost" data-g="1">Khó (2)</button><button class="btn" data-g="2">Nhớ (3)</button><button class="btn ghost" data-g="3">Dễ (4)</button>` : '<button class="btn" id="lpFlip">Lật thẻ</button>'}<button class="btn small ghost" id="lpSay">🔊</button></div></div>`;
      $('#lpSay').onclick = () => say(w.h);
      if (!flip) $('#lpFlip').onclick = () => { flip = true; say(w.h); paint(); };
      $$('[data-g]', body).forEach(b => b.onclick = () => act(+b.dataset.g));
    };
    const act = g => { const w = q[i]; grade(c, w.h, g); if (g === 0) q.push(w); else done++; i++; flip = false; paint(); };
    const key = e => {
      if (!document.body.contains(body)) return document.removeEventListener('keydown', key);
      if (e.target.closest('input,textarea')) return;
      if (e.code === 'Space' && !flip){ e.preventDefault(); flip = true; say(q[i] && q[i].h); paint(); }
      else if (flip && /^[1-4]$/.test(e.key)) act(+e.key - 1);
    };
    document.addEventListener('keydown', key);
    paint();
  }
  /* ôn tất cả từ đến hạn của khoá + lỗi của lớp */
  function vAllReview(main, c, D, tab){
    const dn = doneSet(c);
    const ws = words(D.sessions.filter(s => s.t === 'L' && dn.has(s.n)).map(s => D.lessons[s.l]).filter(Boolean));
    main.innerHTML = top() + `<div class="lp-row lp-muted" style="margin-bottom:6px"><a href="#/lop/${c}">← ${esc(D.name)}</a></div>
      <h1 class="h1">${tab === 'loi' ? 'Lỗi sai của lớp' : 'Ôn thẻ cả khoá'}</h1><p class="lead">${tab === 'loi' ? 'Các câu làm sai trong phần Thực hành / Bài test của khoá này.' : `Từ của ${dn.size ? 'các buổi đã đánh dấu đã học' : '— chưa có buổi nào được đánh dấu đã học'}.`}</p><div id="lpBody"></div>`;
    const body = $('#lpBody');
    if (tab === 'loi') return tLoi(body, c);
    if (!ws.length){ body.innerHTML = '<p class="lp-muted">Đánh dấu “đã học” ở các buổi để từ của buổi đó vào hàng ôn.</p>'; return; }
    tOn(body, c, ws, D.name);
  }
  function tLoi(body, c){
    const E = S.err.filter(e => e.c === c);
    body.innerHTML = E.length ? `<div class="lp-row" style="margin-bottom:12px"><button class="btn small" id="lpPush">Chuyển sang Sổ lỗi trung tâm</button><button class="btn small ghost" id="lpClr">Xoá danh sách này</button></div>
      <div class="lp-card"><table class="lp-voc"><tr><th>Câu hỏi</th><th>Bạn trả lời</th><th>Đúng</th><th>Buổi</th></tr>${E.slice(0, 300).map(e => `<tr><td>${esc(e.q)}</td><td style="color:var(--rose-ink)">${esc(e.mine)}</td><td class="han">${esc(e.right)}</td><td class="lp-muted">${e.n ? 'B' + e.n : ''}</td></tr>`).join('')}</table></div>` : '<p class="lp-muted">Chưa có lỗi nào. Làm phần Thực hành của từng buổi nhé.</p>';
    if (!E.length) return;
    $('#lpClr').onclick = () => { if (!confirm('Xoá danh sách lỗi của khoá này?')) return; S.err = S.err.filter(e => e.c !== c); save(); tLoi(body, c); };
    $('#lpPush').onclick = () => {
      // ghi thẳng vào Sổ lỗi trung tâm rồi tải lại trang để Sổ lỗi đọc bản mới (không ghi đè dữ liệu đang mở)
      let L; try { L = JSON.parse(localStorage.getItem('px-loi-v1')) || { items: [], imported: {} }; } catch (e) { L = { items: [], imported: {} }; }
      L.items = L.items || []; L.imported = L.imported || {};
      let k = 0;
      E.forEach(e => { const id = 'lop:' + e.t + ':' + String(e.q).slice(0, 30); if (L.imported[id]) return; L.imported[id] = 1; k++;
        L.items.unshift({ id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6), t: e.t, lang: 'zh', src: 'bai', q: '[Lớp C&E · ' + (CNAME[c] || c) + (e.n ? ' · buổi ' + e.n : '') + '] ' + e.q, mine: e.mine, right: e.right, why: e.why || '', lv: 0, due: TODAY(), ok: 0 }); });
      try { localStorage.setItem('px-loi-v1', JSON.stringify(L)); } catch (e) { toast('Không ghi được — bộ nhớ đầy.'); return; }
      toast(`Đã chuyển ${k} lỗi. Đang mở Sổ lỗi trung tâm…`); setTimeout(() => { location.hash = '#/so-loi'; location.reload(); }, 700);
    };
  }

  /* ---- Thực hành: đề tự sinh ---- */
  function seg(z, dict){ // tách câu thành cụm theo từ điển của khoá (dài nhất trước)
    const s = hz(z); const out = []; let i = 0;
    while (i < s.length){ let m = 1; for (let l = Math.min(4, s.length - i); l > 1; l--) if (dict.has(s.substr(i, l))) { m = l; break; } out.push(s.substr(i, m)); i += m; }
    // gộp bớt khi quá vụn
    while (out.length > 9){ let j = out.findIndex((x, k) => k < out.length - 1 && x.length === 1 && out[k + 1].length === 1); if (j < 0) j = out.length - 2; out.splice(j, 2, out[j] + out[j + 1]); }
    return out;
  }
  const sim = (a, b) => { a = hz(a); b = hz(b); if (!a || !b) return 0; const m = Array(b.length + 1).fill(0).map((_, i) => i); for (let i = 1; i <= a.length; i++){ let p = m[0]; m[0] = i; for (let j = 1; j <= b.length; j++){ const t = m[j]; m[j] = Math.min(m[j] + 1, m[j - 1] + 1, p + (a[i - 1] === b[j - 1] ? 0 : 1)); p = t; } } return 1 - m[b.length] / Math.max(a.length, b.length); };
  function makeSet(c, Ls, n, size){
    const W = words(Ls), Sx = sents(Ls).filter(x => hz(x.z).length >= 4 && hz(x.z).length <= 18);
    const pool = words(Object.values(DATA[c].lessons));
    const dict = new Set(pool.map(w => w.h));
    const wrong = (w, k) => pick(W.length >= 6 ? W.filter(x => x.h !== w.h && x.v !== w.v) : pool.filter(x => x.h !== w.h && x.v !== w.v), 3).map(x => x[k]);
    const Q = [];
    const gen = {
      mean: () => { const w = pick(W, 1)[0]; if (!w || !w.v) return null; return { t: 'mcq', p: 'Chữ này nghĩa là gì?', m: w.h, zh: 1, o: shuffle([w.v, ...wrong(w, 'v')]), a: w.v, ex: `${w.h} · ${w.p} · ${w.v}` }; },
      word: () => { const w = pick(W, 1)[0]; if (!w || !w.v) return null; return { t: 'mcq', p: 'Chọn chữ Hán đúng với nghĩa:', m: w.v, o: shuffle([w.h, ...wrong(w, 'h')]), oz: 1, a: w.h, ex: `${w.h} · ${w.p}` }; },
      listen: () => { const w = pick(W, 1)[0]; if (!w) return null; return { t: 'mcq', p: 'Nghe rồi chọn chữ đúng (bấm 🔊 để nghe lại):', say: w.h, m: '🔊', o: shuffle([w.h, ...wrong(w, 'h')]), oz: 1, a: w.h, ex: `${w.h} · ${w.p} · ${w.v}` }; },
      type: () => { const w = pick(W.filter(x => x.v), 1)[0]; if (!w) return null; return { t: 'type', p: 'Gõ chữ Hán (bàn phím ⌨ ở góc dưới nếu cần):', m: w.v + (w.pos ? ` (${w.pos})` : ''), a: w.h, ex: `${w.h} · ${w.p}` }; },
      fill: () => { const cand = shuffle(Sx).map(x => ({ x, w: W.filter(w => w.h.length >= 1 && hz(x.z).includes(w.h)).sort((a, b) => b.h.length - a.h.length)[0] })).find(o => o.w); if (!cand) return null; const { x, w } = cand;
        return { t: 'mcq', p: 'Chọn từ điền vào chỗ trống:', m: x.z.replace(w.h, '＿＿'), zh: 1, o: shuffle([w.h, ...wrong(w, 'h')]), oz: 1, a: w.h, ex: x.z + (x.v ? ' — ' + x.v : '') }; },
      order: () => { const x = pick(Sx, 1)[0]; if (!x) return null; const parts = seg(x.z, dict); if (parts.length < 3) return null; return { t: 'order', p: 'Sắp xếp thành câu đúng:', parts: shuffle(parts.map((v, i) => ({ v, i }))), a: hz(x.z), full: x.z, ex: x.z + (x.v ? ' — ' + x.v : '') }; },
      dict: () => { const x = pick(Sx.filter(s => hz(s.z).length <= 12), 1)[0]; if (!x) return null; return { t: 'type', p: 'Nghe chép chính tả cả câu (bấm 🔊 để nghe lại):', say: x.z, m: '🔊', a: hz(x.z), loose: 1, full: x.z, ex: x.z + (x.p ? ' · ' + x.p : '') }; },
      trans: () => { const x = pick(Sx.filter(s => s.v), 1)[0]; if (!x) return null; return { t: 'type', p: 'Dịch sang tiếng Trung:', m: x.v, a: hz(x.z), loose: 1, full: x.z, ex: x.z + (x.p ? ' · ' + x.p : '') }; },
    };
    const plan = ['mean', 'word', 'listen', 'fill', 'type', 'order', 'mean', 'fill', 'word', 'dict', 'order', 'listen', 'type', 'trans', 'fill', 'order', 'trans', 'mean', 'dict', 'word'];
    let guard = 0;
    for (let k = 0; Q.length < size && guard < 200; k++, guard++){
      const q = gen[plan[k % plan.length]](); if (!q) continue;
      if (Q.some(o => o.m === q.m && o.a === q.a)) continue; Q.push(q);
    }
    return Q;
  }
  function tLuyen(body, c, n, Ls){
    const best = S.best[c + ':' + n];
    body.innerHTML = `<div class="lp-card" style="max-width:720px;margin:0 auto 16px">
      <h3>Đề luyện tự sinh từ bài của buổi này</h3>
      <p class="lp-muted">Nghĩa ↔ chữ, nghe chọn chữ, điền từ, sắp xếp câu, nghe chép chính tả${Ls.some(L => L.sents.some(x => x.v)) ? ', dịch Việt → Trung' : ''}. Không hiện pinyin trong câu hỏi. Chấm ngay sau mỗi câu, câu sai tự vào “Lỗi sai của lớp”.</p>
      ${best ? `<p class="lp-muted">Điểm cao nhất: <b>${best.s}/${best.t}</b> (${new Date(best.at).toLocaleDateString('vi-VN')})</p>` : ''}
      <div class="lp-row" style="margin-top:10px"><button class="btn" data-sz="10">10 câu · ~5 phút</button><button class="btn ghost" data-sz="20">20 câu</button><button class="btn ghost" data-sz="40">40 câu (áp lực)</button></div></div>`;
    $$('[data-sz]', body).forEach(b => b.onclick = () => runQuiz(body, c, n, makeSet(c, Ls, n, +b.dataset.sz), () => tLuyen(body, c, n, Ls)));
  }
  function runQuiz(body, c, n, Q, back){
    if (!Q.length){ body.innerHTML = '<p class="lp-muted">Bài này chưa đủ dữ liệu để sinh đề.</p>'; return; }
    let i = 0, ok = 0; const wrong = [];
    const next = () => { i++; i < Q.length ? paint() : end(); };
    const mark = (q, good, mine) => { if (good) ok++; else { wrong.push(q); S.err.unshift({ c, n, t: Date.now(), q: (q.p + ' ' + (q.m === '🔊' ? '(nghe)' : q.m)).slice(0, 160), mine: mine || '(bỏ trống)', right: q.full || q.a }); S.err = S.err.slice(0, 800); save(); } };
    const fb = (q, good, mine) => `<div class="lp-fb ${good ? 'ok' : 'bad'}">${good ? 'Đúng ✓' : `Sai ✗ — bạn chọn: <span class="han">${esc(mine || '(trống)')}</span>`}<br><span class="han" style="font-size:18px">${esc(q.ex)}</span></div>
      <div class="lp-row" style="margin-top:12px"><button class="btn" id="lpNext">${i + 1 < Q.length ? 'Câu tiếp (Enter)' : 'Xem kết quả'}</button><button class="btn small ghost" id="lpSay2">🔊</button></div>`;
    const afterFb = q => { $('#lpNext').onclick = next; $('#lpNext').focus(); $('#lpSay2').onclick = () => say(q.full || q.a); };
    const paint = () => {
      const q = Q[i];
      body.innerHTML = `<div class="lp-bar" style="max-width:720px;margin:0 auto 14px"><i style="width:${Math.round(i / Q.length * 100)}%"></i></div>
        <div class="lp-q"><div class="lp-row" style="justify-content:space-between"><div class="prompt">${i + 1}/${Q.length} · ${esc(q.p)}</div>${q.say ? '<button class="btn small ghost" id="lpSay">🔊 Nghe</button>' : ''}</div>
          <div class="main ${q.zh ? 'zh' : ''}">${esc(q.m)}</div><div id="lpA"></div></div>`;
      if (q.say){ $('#lpSay').onclick = () => say(q.say, q.t === 'type' ? 0.7 : 0.85); setTimeout(() => say(q.say, q.t === 'type' ? 0.7 : 0.85), 250); }
      const A = $('#lpA');
      if (q.t === 'mcq'){
        A.innerHTML = `<div class="lp-opts">${q.o.map((o, k) => `<button data-o="${k}" class="${q.oz ? 'zh' : ''}">${k + 1}. ${esc(o)}</button>`).join('')}</div><div id="lpF"></div>`;
        const choose = k => { if (A.dataset.done) return; A.dataset.done = 1; const mine = q.o[k], good = mine === q.a;
          $$('[data-o]', A).forEach(b => { const v = q.o[+b.dataset.o]; if (v === q.a) b.classList.add('ok'); else if (+b.dataset.o === k) b.classList.add('bad'); b.disabled = true; });
          mark(q, good, mine); $('#lpF').innerHTML = fb(q, good, mine); afterFb(q); };
        $$('[data-o]', A).forEach(b => b.onclick = () => choose(+b.dataset.o));
        A._key = choose;
      } else if (q.t === 'type'){
        A.innerHTML = `<input class="lp-in" id="lpIn" autocomplete="off" placeholder="Gõ chữ Hán rồi Enter"><div class="lp-row" style="margin-top:10px"><button class="btn" id="lpChk">Kiểm tra</button></div><div id="lpF"></div>`;
        const inp = $('#lpIn'); inp.focus();
        const chk = () => { if (A.dataset.done) return; A.dataset.done = 1; const mine = inp.value.trim(); const good = q.loose ? sim(mine, q.a) >= 0.85 : hz(mine) === q.a;
          inp.disabled = true; mark(q, good, mine); $('#lpF').innerHTML = fb(q, good, mine) + (q.loose && !good && mine ? `<p class="lp-muted" style="margin-top:6px">Giống ${Math.round(sim(mine, q.a) * 100)}% — cần ≥ 85%.</p>` : ''); afterFb(q); };
        $('#lpChk').onclick = chk; inp.onkeydown = e => { if (e.key === 'Enter' && !e.isComposing){ e.preventDefault(); chk(); } };
      } else if (q.t === 'order'){
        const picked = [];
        const draw = () => {
          A.innerHTML = `<div class="lp-tiles" id="lpGot">${picked.map((p, k) => `<button data-k="${k}">${esc(p.v)}</button>`).join('') || '<span class="lp-muted">Bấm các cụm bên dưới theo thứ tự</span>'}</div>
            <div class="lp-tiles" style="border-style:solid">${q.parts.map((p, k) => picked.includes(p) ? '' : `<button data-p="${k}">${esc(p.v)}</button>`).join('')}</div>
            <div class="lp-row"><button class="btn" id="lpChk" ${picked.length === q.parts.length ? '' : 'disabled'}>Kiểm tra</button><button class="btn small ghost" id="lpRe">Làm lại</button></div><div id="lpF"></div>`;
          $$('[data-p]', A).forEach(b => b.onclick = () => { picked.push(q.parts[+b.dataset.p]); draw(); });
          $$('[data-k]', A).forEach(b => b.onclick = () => { picked.splice(+b.dataset.k, 1); draw(); });
          $('#lpRe').onclick = () => { picked.length = 0; draw(); };
          $('#lpChk').onclick = () => { const mine = picked.map(p => p.v).join(''); const good = mine === q.a; $$('button[data-k],button[data-p],#lpRe,#lpChk', A).forEach(b => b.disabled = true); A.dataset.done = 1; mark(q, good, mine); $('#lpF').innerHTML = fb(q, good, mine); afterFb(q); };
        };
        draw();
      }
    };
    const end = () => {
      const k = c + ':' + n, b = S.best[k];
      if (n && (!b || ok / Q.length >= b.s / b.t)) { S.best[k] = { s: ok, t: Q.length, at: Date.now() }; save(); }
      body.innerHTML = `<div class="lp-q" style="text-align:center"><div class="lp-big">${ok}/${Q.length} câu đúng</div>
        <p class="lp-muted" style="margin-top:6px">${ok === Q.length ? 'Tuyệt đối! Mai làm bộ 20 câu nhé.' : ok / Q.length >= 0.8 ? 'Tốt — ôn lại vài câu sai rồi làm bộ mới.' : 'Cần ôn lại phần Học lại + thẻ ôn trước khi làm tiếp.'}</p>
        ${wrong.length ? `<div style="text-align:left;margin-top:14px">${wrong.map(q => `<div class="lp-sent"><div><div class="lp-muted">${esc(q.p)} ${esc(q.m === '🔊' ? '' : q.m)}</div><div class="z" data-say="${esc(q.full || q.a)}">${esc(q.ex)}</div></div></div>`).join('')}</div>` : ''}
        <div class="lp-row" style="justify-content:center;margin-top:16px"><button class="btn" id="lpAgain">Làm bộ mới</button>${wrong.length ? '<button class="btn ghost" id="lpWrong">Làm lại các câu sai</button>' : ''}</div></div>`;
      $$('[data-say]', body).forEach(x => x.onclick = () => say(x.dataset.say));
      $('#lpAgain').onclick = back;
      if (wrong.length) $('#lpWrong').onclick = () => runQuiz(body, c, 0, shuffle(wrong).map(q => Object.assign({}, q, q.t === 'mcq' ? { o: shuffle(q.o) } : {}, q.t === 'order' ? { parts: shuffle(q.parts) } : {})), back);
    };
    const key = e => {
      if (!document.body.contains(body)) return document.removeEventListener('keydown', key);
      const A = $('#lpA'); if (!A) return;
      if (e.key === 'Enter' && A.dataset.done && $('#lpNext')){ e.preventDefault(); $('#lpNext').click(); }
      else if (!A.dataset.done && A._key && /^[1-4]$/.test(e.key) && !e.target.closest('input,textarea')) A._key(+e.key - 1);
    };
    document.addEventListener('keydown', key);
    paint();
  }

  /* ---- Luyện phản xạ (buổi ôn tập) ---- */
  function tPhanXa(body, c, Ls){
    const items = [...words(Ls).filter(w => w.v).map(w => ({ v: w.v, z: w.h, p: w.p })), ...sents(Ls).filter(x => x.v).map(x => ({ v: x.v, z: x.z, p: x.p }))];
    let sec = 6, q = [], i = 0, tm = 0;
    body.innerHTML = `<div class="lp-card" style="max-width:720px;margin:0 auto">
      <h3>Luyện phản xạ Việt → Trung</h3><p class="lp-muted">Thấy nghĩa tiếng Việt → nói to câu/từ tiếng Trung trước khi hết giờ → máy đọc đáp án để bạn đối chiếu. ${items.length} mục từ các bài của buổi.</p>
      <div class="lp-row" style="margin-top:10px">${[4, 6, 9].map(s => `<button class="btn ${s === 6 ? '' : 'ghost'}" data-s="${s}">${s} giây / câu</button>`).join('')}</div></div>`;
    const stop = () => clearInterval(tm);
    const paint = () => {
      if (!document.body.contains(body)) return stop();
      if (i >= q.length){ stop(); body.innerHTML = `<div class="lp-q" style="text-align:center"><div class="lp-big">Xong ${q.length} lượt phản xạ</div><div class="lp-row" style="justify-content:center;margin-top:14px"><button class="btn" id="lpAg">Lượt mới</button></div></div>`; $('#lpAg').onclick = () => tPhanXa(body, c, Ls); return; }
      const x = q[i]; let left = sec;
      body.innerHTML = `<div class="lp-bar" style="max-width:720px;margin:0 auto 14px"><i style="width:${Math.round(i / q.length * 100)}%"></i></div>
        <div class="lp-q" style="text-align:center"><div class="prompt">${i + 1}/${q.length} · Nói bằng tiếng Trung</div><div class="main">${esc(x.v)}</div>
        <div class="lp-big" id="lpT">${left}</div><div id="lpAns" style="min-height:70px"></div>
        <div class="lp-row" style="justify-content:center"><button class="btn ghost" id="lpShow">Xem ngay</button><button class="btn" id="lpN">Tiếp →</button></div></div>`;
      const show = () => { stop(); $('#lpAns').innerHTML = `<div class="han" style="font-size:30px">${esc(x.z)}</div><div class="lp-muted">${esc(x.p)}</div>`; say(x.z); };
      $('#lpShow').onclick = show; $('#lpN').onclick = () => { stop(); i++; paint(); };
      stop(); tm = setInterval(() => { if (!document.body.contains(body)) return stop(); left--; const t = $('#lpT'); if (t) t.textContent = Math.max(0, left); if (left <= 0) show(); }, 1000);
    };
    $$('[data-s]', body).forEach(b => b.onclick = () => { sec = +b.dataset.s; q = pick(items, 25); i = 0; paint(); });
  }

  /* ---- Luyện nói HSKK ---- */
  function tNoi(body, c, Ls){
    const pool = sents(Ls).filter(x => hz(x.z).length >= 6 && hz(x.z).length <= 22);
    const R = window.SpeechRecognition || window.webkitSpeechRecognition;
    let x = pick(pool, 1)[0];
    const paint = () => {
      body.innerHTML = `<div class="lp-q"><div class="prompt">Nghe mẫu → nhắc lại (shadowing). ${R ? 'Bấm “Nói” để máy nghe và so khớp.' : 'Trình duyệt này không có nhận giọng nói — hãy dùng Chrome / Edge.'}</div>
        <div class="main zh" style="font-size:28px">${esc(x.z)}</div><div class="lp-muted" id="lpPy" style="display:none">${esc(x.p)}</div>
        <div class="lp-row"><button class="btn ghost" id="lpL">🔊 Nghe mẫu</button><button class="btn ghost" id="lpS">🐢 Nghe chậm</button>${R ? '<button class="btn" id="lpR">🎙 Nói</button>' : ''}<button class="btn small ghost" id="lpP">拼 pinyin</button><button class="btn small ghost" id="lpX">Câu khác →</button></div>
        <div id="lpF"></div></div>`;
      $('#lpL').onclick = () => say(x.z, 0.9); $('#lpS').onclick = () => say(x.z, 0.6);
      $('#lpP').onclick = () => { const p = $('#lpPy'); p.style.display = p.style.display === 'none' ? 'block' : 'none'; };
      $('#lpX').onclick = () => { x = pick(pool, 1)[0]; paint(); };
      if (R) $('#lpR').onclick = () => {
        const r = new R(); r.lang = 'zh-CN'; r.interimResults = false; r.maxAlternatives = 3;
        $('#lpF').innerHTML = '<p class="lp-muted" style="margin-top:10px">Đang nghe…</p>';
        r.onresult = e => { const alts = [...e.results[0]].map(a => a.transcript); const best = alts.map(a => [a, sim(a, x.z)]).sort((a, b) => b[1] - a[1])[0];
          const p = Math.round(best[1] * 100); $('#lpF').innerHTML = `<div class="lp-fb ${p >= 80 ? 'ok' : 'bad'}">Máy nghe được: <span class="han">${esc(best[0])}</span> — khớp ${p}%</div>`; };
        r.onerror = e => { $('#lpF').innerHTML = `<p class="lp-muted">Không nghe được (${esc(e.error)}). Cho phép micro rồi thử lại.</p>`; };
        r.start();
      };
      say(x.z, 0.9);
    };
    if (!pool.length){ body.innerHTML = '<p class="lp-muted">Chưa có câu.</p>'; return; }
    paint();
  }

  /* ---- Bài test cuối khoá ---- */
  async function tThi(body, c, n, Ls){
    const E = await de(); const A = await audio();
    const mocks = E.mocks.filter(m => m.c === c);
    if (c === 'CX2') return tCxTest(body, c, E.cx2test);
    const extra = `<div class="lp-card" style="margin-bottom:14px"><h3>Đề tổng hợp cả khoá (tự sinh)</h3><p class="lp-muted">40 câu trộn từ tất cả các bài — dùng như bài kiểm tra cuối khoá.</p><button class="btn" id="lpBig" style="margin-top:8px">Làm 40 câu</button></div>`;
    body.innerHTML = extra + (mocks.length ? mocks.map(m => mockHTML(m, A)).join('') : `<div class="lp-card"><h3>Đề mô phỏng HSK3</h3><p class="lp-muted">Bộ HSK3 của trung tâm có file nghe đề mô phỏng (xem tab Tài liệu) nhưng không kèm đề giấy và đáp án — dùng Phòng thi để luyện đề đầy đủ.</p><a class="btn small ghost" href="#/phong-thi" style="margin-top:8px">Mở Phòng thi</a></div>`);
    $('#lpBig').onclick = () => runQuiz(body, c, n, makeSet(c, Ls, n, 40), () => tThi(body, c, n, Ls));
    mocks.forEach(m => bindMock(body, m));
  }
  function mockHTML(m, A){
    const r = S.mock[m.id]; const au = (A.mock || {})[m.id];
    const sheet = m.parts.map(([nm, a, b]) => `<div style="margin:10px 0 4px;font-weight:800">${esc(nm)} (câu ${a}–${b})</div><div class="lp-sheet">${Array.from({ length: b - a + 1 }, (_, k) => a + k).map(q => {
      const key = m.key[q - 1]; const isLetter = /^[A-F]$/.test(key);
      return `<label data-q="${q}"><b>${q}</b>${isLetter || key === '?' && q < 56 ? `<select data-i="${q}"><option></option>${'ABCDEF'.split('').map(x => `<option>${x}</option>`).join('')}</select>` : `<input data-i="${q}" placeholder="chữ">`}</label>`; }).join('')}</div>`).join('');
    return `<details class="lp-d" id="m_${m.id}" ${r ? '' : 'open'}><summary>${esc(m.name)} ${r ? `· lần gần nhất ${r.s}/${r.t}` : ''}</summary>
      <p class="lp-muted" style="margin:8px 0">Làm như thi thật: mở đề PDF (có hình) + bật file nghe, điền phiếu trả lời bên dưới rồi bấm Chấm. Thời gian: ${m.min} phút.</p>
      <div class="lp-row" style="margin-bottom:8px"><a class="btn small ghost" target="_blank" rel="noopener" href="${fview(m.pdf)}">Mở đề (PDF)</a><a class="btn small ghost" target="_blank" rel="noopener" href="${fview(m.spdf)}">Văn bản bài nghe (PDF)</a><button class="btn small ghost" data-timer>⏱ Bấm giờ ${m.min}′</button></div>
      ${au ? `<div class="lp-aud"><div class="it"><small>File nghe đề</small><iframe loading="lazy" src="https://drive.google.com/file/d/${au}/preview" allow="autoplay"></iframe></div></div>` : ''}
      ${sheet}
      <div class="lp-row" style="margin-top:12px"><button class="btn" data-grade>Chấm điểm</button><button class="btn small ghost" data-reset>Xoá bài làm</button></div><div data-res></div>
      ${m.script ? `<details style="margin-top:10px"><summary class="lp-muted">Văn bản bài nghe (mở sau khi chấm)</summary><div class="lp-pre" style="margin-top:8px">${esc(m.script)}</div></details>` : ''}</details>`;
  }
  function bindMock(body, m){
    const box = $('#m_' + m.id, body); if (!box) return;
    const st = S.mock[m.id] || { ans: {} };
    $$('[data-i]', box).forEach(el => { el.value = st.ans[el.dataset.i] || ''; el.onchange = () => { st.ans[el.dataset.i] = el.value.trim(); S.mock[m.id] = st; save(); }; });
    $('[data-timer]', box).onclick = () => { let left = m.min * 60; const b = $('[data-timer]', box); clearInterval(box._t); box._t = setInterval(() => { if (!document.body.contains(box)) return clearInterval(box._t); left--; b.textContent = `⏱ ${Math.floor(left / 60)}:${pad(left % 60)}`; if (left <= 0){ clearInterval(box._t); toast('Hết giờ!'); } }, 1000); };
    $('[data-reset]', box).onclick = () => { if (!confirm('Xoá bài làm của đề này?')) return; st.ans = {}; delete st.s; S.mock[m.id] = st; save(); $$('[data-i]', box).forEach(el => { el.value = ''; }); $$('label[data-q]', box).forEach(l => l.classList.remove('ok', 'bad')); $('[data-res]', box).innerHTML = ''; };
    $('[data-grade]', box).onclick = () => {
      let s = 0, t = 0; const per = m.parts.map(p => ({ n: p[0], s: 0, t: 0 }));
      $$('label[data-q]', box).forEach(l => { const q = +l.dataset.q, key = m.key[q - 1]; l.classList.remove('ok', 'bad'); if (key === '?') return; const mine = (st.ans[q] || '').toUpperCase(); const good = mine === key.toUpperCase();
        t++; const pi = m.parts.findIndex(p => q >= p[1] && q <= p[2]); per[pi].t++; if (good){ s++; per[pi].s++; } l.classList.add(good ? 'ok' : 'bad'); if (!good) l.title = 'Đáp án: ' + key; });
      st.s = s; st.t = t; st.at = Date.now(); S.mock[m.id] = st; save();
      $('[data-res]', box).innerHTML = `<div class="lp-fb ${s / t >= 0.6 ? 'ok' : 'bad'}"><b>${s}/${t} câu đúng (${Math.round(s / t * 100)}%)</b> — ${per.map(p => `${p.n}: ${p.s}/${p.t}`).join(' · ')}<br><span class="lp-muted">Ô đỏ = sai, rê chuột vào ô để xem đáp án. Câu có dấu ? trong đáp án gốc bị mờ — tự đối chiếu với PDF.</span></div>`;
    };
  }
  function tCxTest(body, c, T){
    const txt = T.text.replace(/(\.{6,}[\s.]*)+/g, '\n').replace(/\n{3,}/g, '\n\n');
    const parts = txt.split(/\n(?=BÀI\s*\d)/);
    const st = S.cx;
    body.innerHTML = `<div class="lp-card" style="margin-bottom:14px"><h3>TEST CÔNG XƯỞNG 2</h3><p class="lp-muted">Làm thẳng trên trang (tự lưu). Bàn phím ⌨ ở góc dưới có gõ tiếng Trung. Xong bài thì mở đề gốc để in nếu cô cần bản giấy.</p>
      <div class="lp-row" style="margin-top:8px"><a class="btn small ghost" target="_blank" rel="noopener" href="${fview(T.doc)}">Mở đề gốc (Word)</a></div></div>
      ${parts.map((p, i) => `<div class="lp-card" style="margin-bottom:14px"><div class="lp-pre" style="max-height:none;background:none;padding:0">${esc(p.trim())}</div>
        <textarea class="lp-ta han" data-k="${i}" placeholder="Bài làm phần ${i + 1}…" style="margin-top:8px">${esc(st[i] || '')}</textarea></div>`).join('')}`;
    $$('textarea[data-k]', body).forEach(t => { let h; t.oninput = () => { clearTimeout(h); h = setTimeout(() => { S.cx[t.dataset.k] = t.value; save(); }, 500); }; });
  }

  /* ---- Tài liệu ---- */
  async function tTaiLieu(body, c, s, Ls){
    const A = await audio(); const CA = A[c] || {};
    const sec = (title, list) => list && list.length ? `<div class="lp-card lp-aud" style="margin-bottom:14px"><h3>${esc(title)}</h3>${list.map(([nm, id]) => `<div class="it"><small>${esc(nm)}</small><iframe loading="lazy" src="https://drive.google.com/file/d/${id}/preview" allow="autoplay"></iframe></div>`).join('')}</div>` : '';
    body.innerHTML = Ls.map(L => {
      const num = String(L.k).replace(/\D/g, '');
      return `<details class="lp-d" ${Ls.length === 1 ? 'open' : ''}><summary>${zhT(L)}</summary><div style="margin-top:12px">
        <div class="lp-row" style="margin-bottom:12px"><a class="btn small" target="_blank" rel="noopener" href="${fview(L.ppt)}">Mở slide bài giảng</a>${DRIVE[c].gt ? `<a class="btn small ghost" target="_blank" rel="noopener" href="${fview(DRIVE[c].gt)}">Giáo trình PDF</a>` : ''}${DRIVE[c].sbt ? `<a class="btn small ghost" target="_blank" rel="noopener" href="${fview(DRIVE[c].sbt)}">Sách bài tập PDF</a>` : ''}</div>
        ${sec('File nghe giáo trình', (CA.gt || {})[num])}${sec('File nghe sách bài tập', (CA.sbt || {})[num])}${sec('File nghe bài', (CA.bai || {})[num])}
        ${L.script ? `<details class="lp-d"><summary>Văn bản bài nghe SBT</summary><div class="lp-pre" style="margin-top:8px">${esc(L.script)}</div></details>` : ''}
        ${L.ans ? `<details class="lp-d"><summary>Đáp án sách bài tập (mở sau khi đã tự làm)</summary><div class="lp-pre" style="margin-top:8px">${esc(L.ans)}</div></details>` : ''}
      </div></details>`; }).join('') + (s.t === 'D' || s.t === 'K' || s.t === 'T' ? sec('File nghe đề mô phỏng', (A.mockc || {})[c]) : '') +
      (!Object.keys(CA).length ? '<p class="lp-muted">File nghe đang được sao lưu vào Drive — sẽ hiện ở đây khi xong.</p>' : '<p class="lp-muted">File nghe phát từ Google Drive (cần đang đăng nhập Google trên trình duyệt này). Bản sao đầy đủ nằm trong thư mục “11. Trung tâm C&amp;E…” của bạn.</p>');
  }
})();
