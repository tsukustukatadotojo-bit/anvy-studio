/* Bài ôn Prep HSK (chặng HSK 1) — mục MỚI (23/12/2026), nằm riêng trong file này.
   Nội dung tự soạn bám theo tên buổi/chủ đề của lộ trình Prep (prep-hsk-bai.js), không chép bài giảng Prep.
   #/hsk-prep               : 13 buổi
   #/hsk-prep/<buổi>/<tab>  : bai (bài học) · luyen (luyện tập tự chấm) · the (thẻ ôn)
   Tiến độ lưu trong trình duyệt, khoá 'hskbai-v1'. */
(() => {
  'use strict';
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const esc = t => String(t == null ? '' : t).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const pad = n => String(n).padStart(2, '0');
  const dstr = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const TODAY = () => dstr(new Date());
  const addDays = n => { const d = new Date(); d.setDate(d.getDate() + n); return dstr(d); };
  const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const KEY = 'hskbai-v1';
  const S = (() => { let o; try { o = JSON.parse(localStorage.getItem(KEY)); } catch (e) {} return Object.assign({ srs: {}, score: {}, seen: {} }, o || {}); })();
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} };
  function say(t){ if (!t) return; if (typeof window.speak === 'function') { try { window.speak(t, 'zh-CN', 0.8); return; } catch (e) {} }
    if (!window.speechSynthesis) return; speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(t); u.lang = 'zh-CN'; u.rate = 0.8; speechSynthesis.speak(u); }
  function toast(t){ const el = $('#toast'); if (!el) return; el.textContent = t; el.hidden = false; clearTimeout(toast.t); toast.t = setTimeout(() => { el.hidden = true; }, 2600); }
  const B = () => window.PREP_HSK_BAI;
  const LES = n => B().lessons.find(l => l.n === +n);
  const sched = n => { const P = window.PREP_HSK; const r = P && P.rows.find(x => x[0] === +n); return r ? r[1] : ''; };
  const fmtD = d => { if (!d) return ''; const x = new Date(d + 'T00:00:00'); return `${['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'][x.getDay()]} ${x.getDate()}/${x.getMonth() + 1}`; };

  /* thẻ ôn của 1 buổi: [khoá, mặt trước (Hán), pinyin, nghĩa] */
  function cardsOf(l){
    if (l.kind === 'phon') return l.sec.flatMap(s => s.items.map(i => ['p:' + i[1], i[1], i[0], i[2]]));
    if (l.kind === 'han') return l.rads.flatMap(r => r[1].map(x => ['r:' + x[0], x[0], x[1], `Bộ ${x[2]} — ${x[3]} · VD: ${x[4]}`]));
    return l.topics.flatMap(t => t.vocab.map(v => ['v:' + v[0], v[0], v[1], v[2]]));
  }
  function grade(k, g){
    const c = S.srs[k] || { e: 2.5, iv: 0, r: 0, due: TODAY() };
    if (g === 0) { c.r = 0; c.iv = 0; c.e = Math.max(1.3, c.e - 0.2); c.due = TODAY(); }
    else { c.r++; c.e = Math.max(1.3, c.e + (g === 1 ? -0.15 : g === 3 ? 0.15 : 0)); c.iv = c.r === 1 ? (g === 3 ? 3 : 1) : c.r === 2 ? (g === 1 ? 2 : 4) : Math.round(c.iv * c.e); c.due = addDays(c.iv); }
    S.srs[k] = c; save();
  }

  const css = document.createElement('style');
  css.textContent = `
  .hb-hero{position:relative;overflow:hidden;border-radius:28px;padding:22px 26px;margin:2px 0 16px;background:linear-gradient(120deg,var(--peach),#fff4ea 55%,var(--butter));box-shadow:var(--sh)}
  .hb-hero h1{font-size:34px;font-weight:800;letter-spacing:-.02em;margin:2px 0 4px}.hb-hero .k{font-size:12.5px;font-weight:800;letter-spacing:.06em;text-transform:uppercase;opacity:.7}
  .hb-hero .wm{position:absolute;right:10px;bottom:-40px;font-size:170px;opacity:.09;font-family:var(--han);font-weight:800}
  .hb-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(250px,1fr));gap:10px}
  .hb-l{display:flex;flex-direction:column;gap:6px;text-decoration:none;color:var(--ink);background:var(--card);border:1px solid var(--line);border-radius:18px;padding:14px;transition:transform .15s}
  .hb-l:hover{transform:translateY(-2px);border-color:var(--ink)}.hb-l.td{outline:3px solid #4f8cff}.hb-l.ok{background:linear-gradient(150deg,var(--card),var(--mint))}
  .hb-l b{font-size:16px}.hb-l small{color:var(--ink-3);font-weight:700;font-size:12px}.hb-l .s{font-size:13px;line-height:1.45;color:var(--ink-2)}
  .hb-tabs{display:flex;gap:6px;flex-wrap:wrap;margin:6px 0 14px}.hb-tabs button{font:inherit;font-weight:700;font-size:14px;border:1px solid var(--line-2);background:var(--card);border-radius:12px;padding:8px 14px;cursor:pointer}.hb-tabs button.on{background:var(--ink);color:#fff;border-color:var(--ink)}
  .hb-card{background:var(--card);border-radius:var(--r-lg);box-shadow:var(--sh);padding:18px 20px;margin-bottom:14px}
  .hb-card h3{font-size:18px;font-weight:800;margin-bottom:6px}.hb-card .d{font-size:14.5px;line-height:1.6;color:var(--ink-2);margin-bottom:10px}
  .hb-sy{display:grid;grid-template-columns:repeat(auto-fill,minmax(110px,1fr));gap:8px}
  .hb-sy button{font:inherit;border:1px solid var(--line);background:linear-gradient(160deg,#fff,var(--panel));border-radius:14px;padding:10px 6px;cursor:pointer;text-align:center}
  .hb-sy button b{display:block;font-size:20px}.hb-sy button span{font-family:var(--han);font-size:22px}.hb-sy button small{display:block;font-size:11.5px;color:var(--ink-3)}
  .hb-rad{display:grid;grid-template-columns:repeat(auto-fill,minmax(170px,1fr));gap:8px}
  .hb-rad>div{border:1px solid var(--line);border-radius:14px;padding:10px 12px;background:#fff}
  .hb-rad .r{font-family:var(--han);font-size:30px;font-weight:700;cursor:pointer}.hb-rad .m{font-size:12.5px;color:var(--ink-2)}.hb-rad .hbx{font-family:var(--han);font-size:17px;letter-spacing:.15em;cursor:pointer}
  .hb-top{display:flex;gap:10px;align-items:baseline;flex-wrap:wrap}.hb-top .zh{font-family:var(--han);font-size:24px;font-weight:700}.hb-top .vi{color:var(--ink-2);font-weight:600}
  .hb-voc{width:100%;border-collapse:collapse;font-size:14.5px}.hb-voc td{padding:7px 6px;border-bottom:1px dashed var(--line)}.hb-voc .h{font-family:var(--han);font-size:21px;white-space:nowrap}.hb-voc .p{color:var(--sky-ink);white-space:nowrap}
  .hb-g{border-left:4px solid var(--peach-ink);background:var(--panel);border-radius:0 14px 14px 0;padding:10px 14px;margin:10px 0}.hb-g b{display:block;margin-bottom:3px}
  .hb-ex{margin:6px 0 0;cursor:pointer}.hb-ex .z{font-family:var(--han);font-size:19px}.hb-ex .p{font-size:12.5px;color:var(--sky-ink)}.hb-ex .v{font-size:13px;color:var(--ink-3)}
  .hb-d{display:grid;grid-template-columns:auto 1fr;gap:6px 12px;align-items:start}.hb-d .w{font-weight:800;font-size:13px;color:var(--peach-ink);padding-top:5px;white-space:nowrap}
  .hb-d .t{cursor:pointer}.hb-d .z{font-family:var(--han);font-size:20px}.hb-d .p{font-size:12.5px;color:var(--sky-ink)}.hb-d .v{font-size:13px;color:var(--ink-3)}
  .hb-tools{display:flex;gap:8px;flex-wrap:wrap;margin:6px 0 10px}
  .hb-q{font-size:19px;font-weight:800;text-align:center;padding:10px}.hb-q.han{font-family:var(--han);font-size:36px}
  .hb-opts{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:10px}.hb-opts button{font:inherit;text-align:left;border:1px solid var(--line-2);background:var(--card);border-radius:13px;padding:11px 14px;cursor:pointer;font-size:15px}
  .hb-opts button.han{font-family:var(--han);font-size:21px;text-align:center}.hb-opts button.ok{background:var(--mint);border-color:var(--mint-ink)}.hb-opts button.bad{background:#fde2e4;border-color:#a1182b}
  .hb-ord{display:flex;flex-wrap:wrap;gap:6px;justify-content:center;min-height:46px;padding:8px;border:2px dashed var(--line-2);border-radius:14px;margin:10px 0}
  .hb-ord button{font-family:var(--han);font-size:20px;border:1px solid var(--line-2);background:#fff;border-radius:10px;padding:6px 10px;cursor:pointer}
  .hb-fb{text-align:center;font-weight:700;min-height:22px;margin-top:8px}
  .hb-flip{min-height:230px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:8px;cursor:pointer;border-radius:22px;background:linear-gradient(160deg,#fff,var(--panel));border:1px solid var(--line);text-align:center;padding:20px}
  .hb-flip .h{font-family:var(--han);font-size:60px;font-weight:700}.hb-flip .p{font-size:18px;color:var(--sky-ink)}.hb-flip .m{font-size:18px;font-weight:700}
  .hb-gr{display:grid;grid-template-columns:repeat(4,1fr);gap:8px;margin-top:10px}.hb-gr button{font:inherit;font-weight:800;border:0;border-radius:13px;padding:11px 6px;cursor:pointer}
  .hb-gr .g0{background:#fde2e4;color:#a1182b}.hb-gr .g1{background:var(--peach);color:var(--peach-ink)}.hb-gr .g2{background:var(--sky);color:var(--sky-ink)}.hb-gr .g3{background:var(--mint);color:var(--mint-ink)}
  @media (max-width:700px){ .hb-opts{grid-template-columns:1fr} }`;
  document.head.appendChild(css);

  function addNav(){ const nav = $('#nav'); if (!nav || nav.querySelector('[data-r="hsk-prep"]')) return;
    const a = document.createElement('a'); a.href = '#/hsk-prep'; a.dataset.r = 'hsk-prep'; a.innerHTML = '<span class="ic butter">课</span>Prep HSK · bài ôn'; nav.appendChild(a); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', addNav); else addNav();
  setTimeout(addNav, 400);

  window.HOC_VIEWS = Object.assign(window.HOC_VIEWS || {}, { 'hsk-prep': main => route(main) });
  function route(main){
    const top = typeof window.topHTML === 'function' ? window.topHTML() : '';
    $$('#nav a[data-r]').forEach(a => a.classList.toggle('on', a.dataset.r === 'hsk-prep'));
    if (!B()) { main.innerHTML = top + '<p>Chưa tải được dữ liệu.</p>'; return; }
    const p = location.hash.replace(/^#\/?/, '').split('/');
    const l = p[1] && LES(p[1]);
    if (l) lesson(main, top, l, p[2] || 'bai'); else index(main, top);
  }

  function index(main, top){
    const t = TODAY(); const all = B().lessons.flatMap(cardsOf); const due = all.filter(c => S.srs[c[0]] && S.srs[c[0]].due <= t).length;
    main.innerHTML = top + `<div class="hb-hero"><span class="wm">课</span><div class="k">Bài ôn tự soạn · theo lộ trình Prep</div><h1>${esc(B().course)}</h1>
      <div style="font-size:14px;font-weight:600;opacity:.75;max-width:640px">Học bài trên Prep xong, vào đây ôn lại đúng buổi đó: từ vựng có phát âm, ngữ pháp, hội thoại, bài tập tự chấm và thẻ ôn lặp lại ngắt quãng.</div>
      <div class="hb-tools" style="margin-top:12px"><a class="btn" href="#/web-zh">← Lộ trình Prep trên trang 中文</a><span class="btn ghost small" style="pointer-events:none">${due} thẻ đến hạn ôn</span></div></div>
      <div class="hb-grid">${B().lessons.map(l => { const d = sched(l.n), sc = S.score[l.n];
        const sub = l.kind === 'topic' ? l.topics.map(x => `${x.n}. ${x.zh}`).join('<br>') : esc(l.tit);
        return `<a class="hb-l ${d === t ? 'td' : ''} ${sc >= 80 ? 'ok' : ''}" href="#/hsk-prep/${l.n}/bai"><small>${fmtD(d)}${d === t ? ' · HÔM NAY' : ''}${sc != null ? ` · luyện tập ${sc}%` : ''}</small><b>Buổi ${l.n}</b><div class="s">${l.kind === 'topic' ? sub : sub}${l.test ? '<br><b style="color:var(--peach-ink)">+ Bài kiểm tra</b>' : ''}</div></a>`; }).join('')}</div>`;
  }

  function lesson(main, top, l, tab){
    const tabs = [['bai', '📘 Bài học'], ['luyen', '✍ Luyện tập'], ['the', '🃏 Thẻ ôn']];
    main.innerHTML = top + `<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-top:4px">
      <a href="#/hsk-prep" style="font-weight:800;color:var(--ink-2);text-decoration:none">← 13 buổi Prep HSK</a><span style="font-size:13px;font-weight:700;color:var(--ink-3)">Lịch Prep: ${fmtD(sched(l.n))}</span></div>
      <h1 style="font-size:28px;font-weight:800;margin:4px 0">Buổi ${l.n} · ${esc(l.tit)}</h1>
      <div class="hb-tabs">${tabs.map(([k, t]) => `<button data-t="${k}" class="${k === tab ? 'on' : ''}">${t}</button>`).join('')}</div><div id="hbBody"></div>`;
    $$('.hb-tabs button', main).forEach(b => b.onclick = () => { location.hash = `#/hsk-prep/${l.n}/${b.dataset.t}`; });
    const body = $('#hbBody', main);
    S.seen[l.n] = TODAY(); save();
    if (tab === 'luyen') practice(body, l); else if (tab === 'the') flash(body, l); else read(body, l);
    $$('[data-say]', body).forEach(b => b.addEventListener('click', () => say(b.dataset.say)));
  }

  /* ---------- bài học ---------- */
  function read(body, l){
    if (l.kind === 'phon') {
      body.innerHTML = `<div class="hb-card"><div class="d" style="margin:0">${esc(l.intro)} Bấm vào ô để nghe.</div></div>` + l.sec.map(s => `<div class="hb-card"><h3>${esc(s.t)}</h3><div class="d">${esc(s.d)}</div>
        <div class="hb-sy">${s.items.map(i => `<button data-say="${esc(i[1])}"><b>${esc(i[0])}</b><span>${esc(i[1])}</span><small>${esc(i[2])}</small></button>`).join('')}</div></div>`).join('');
      return;
    }
    if (l.kind === 'han') {
      body.innerHTML = (l.strokes ? `<div class="hb-card"><h3>8 nét cơ bản</h3><div class="hb-rad">${l.strokes.map(s => `<div><span class="r">${esc(s[0])}</span> <b>${esc(s[2])}</b> <span class="m">(${esc(s[1])})</span><div class="m">${esc(s[3])} · VD: <span class="hbx" data-say="${esc(s[4])}">${esc(s[4])}</span></div></div>`).join('')}</div></div>
        <div class="hb-card"><h3>Quy tắc bút thuận</h3><ol style="padding-left:20px;line-height:1.9">${l.rules.map(r => `<li>${esc(r)}</li>`).join('')}</ol><div class="d" style="margin-top:8px">Mẹo: chữ Hán = bộ thủ (gợi nghĩa) + phần còn lại (thường gợi âm). Biết bộ thủ là đoán được nhóm nghĩa: 妈, 姐, 她 đều có bộ 女.</div></div>` : '') +
        l.rads.map(([t, rs]) => `<div class="hb-card"><h3>${esc(t)}</h3><div class="hb-rad">${rs.map(r => `<div><span class="r" data-say="${esc(r[0].split('/')[0])}">${esc(r[0])}</span><div><b>${esc(r[2])}</b> <span class="m">${esc(r[1])}</span></div><div class="m">${esc(r[3])}</div><div class="hbx" data-say="${esc(r[4].replace(/ /g, ''))}">${esc(r[4])}</div></div>`).join('')}</div></div>`).join('');
      return;
    }
    let html = '';
    if (l.test) html += `<div class="hb-card" style="background:linear-gradient(150deg,var(--card),var(--butter))"><h3>📝 Bài kiểm tra ${l.n === 13 ? 'cuối khoá' : 'tiến độ'}</h3><div class="d" style="margin:0">Buổi này có bài kiểm tra chủ đề ${l.test[0]}–${l.test[1]}. Vào tab <b>Luyện tập</b> → "Làm bài kiểm tra" để tự kiểm tra trước khi làm trên Prep.</div></div>`;
    html += l.topics.map(t => `<div class="hb-card"><div class="hb-top"><span style="font-weight:800;color:var(--peach-ink)">Chủ đề ${t.n}</span><span class="zh" data-say="${esc(t.zh)}" style="cursor:pointer">${esc(t.zh)} 🔊</span><span class="vi">${esc(t.vi)}</span></div>
      <h3 style="margin-top:14px">Từ vựng</h3><table class="hb-voc">${t.vocab.map(v => `<tr><td class="h">${esc(v[0])}</td><td class="p">${esc(v[1])}</td><td>${esc(v[2])}</td><td style="text-align:right"><button class="btn small ghost" data-say="${esc(v[0].replace(/…/g, ''))}">🔊</button></td></tr>`).join('')}</table>
      <h3 style="margin-top:16px">Ngữ pháp</h3>${t.gram.map(g => `<div class="hb-g"><b>${esc(g.t)}</b><div style="font-size:14px;line-height:1.6">${esc(g.d)}</div>${g.ex.map(e => `<div class="hb-ex" data-say="${esc(e.zh)}"><div class="z">${esc(e.zh)} 🔊</div><div class="p">${esc(e.py)}</div><div class="v">${esc(e.vi)}</div></div>`).join('')}</div>`).join('')}
      <h3 style="margin-top:16px">Hội thoại <span style="font-size:12.5px;color:var(--ink-3);font-weight:600">(tự soạn theo chủ đề)</span></h3>
      <div class="hb-tools"><button class="btn small ghost" data-all="${t.n}">🔊 Nghe cả đoạn</button><button class="btn small ghost" data-tg="py">Ẩn/hiện pinyin</button><button class="btn small ghost" data-tg="v">Ẩn/hiện bản dịch</button></div>
      <div class="hb-d">${t.dlg.map(d => `<div class="w">${esc(d.who)}</div><div class="t" data-say="${esc(d.zh)}"><div class="z">${esc(d.zh)}</div><div class="p">${esc(d.py)}</div><div class="v">${esc(d.vi)}</div></div>`).join('')}</div></div>`).join('');
    body.innerHTML = html;
    $$('[data-all]', body).forEach(b => b.onclick = () => { const t = l.topics.find(x => x.n === +b.dataset.all); say(t.dlg.map(d => d.zh).join('')); });
    $$('[data-tg]', body).forEach(b => b.onclick = () => { const c = b.closest('.hb-card'); $$('.hb-d .' + (b.dataset.tg === 'py' ? 'p' : 'v'), c).forEach(x => { x.hidden = !x.hidden; }); });
  }

  /* ---------- luyện tập ---------- */
  function buildQs(l, test){
    const qs = [];
    if (l.kind === 'phon') {
      const items = l.sec.flatMap(s => s.items);
      shuffle(items).slice(0, 10).forEach(i => { const others = shuffle(items.filter(x => x !== i)).slice(0, 3);
        qs.push({ type: 'mc', listen: i[1], q: 'Nghe và chọn pinyin đúng', opts: shuffle([i, ...others]).map(x => x[0]), a: i[0], key: 'p:' + i[1] }); });
      return qs;
    }
    if (l.kind === 'han') {
      const rs = l.rads.flatMap(r => r[1]);
      shuffle(rs).slice(0, 12).forEach(r => { const o = shuffle(rs.filter(x => x !== r)).slice(0, 3);
        qs.push({ type: 'mc', q: r[0], han: true, sub: 'Bộ này nghĩa là gì?', opts: shuffle([r, ...o]).map(x => `${x[2]} — ${x[3]}`), a: `${r[2]} — ${r[3]}`, key: 'r:' + r[0] }); });
      return qs;
    }
    const topics = test ? B().lessons.filter(x => x.kind === 'topic').flatMap(x => x.topics).filter(t => t.n >= test[0] && t.n <= test[1]) : l.topics;
    const voc = topics.flatMap(t => t.vocab.filter(v => !v[0].includes('…')));
    const n = test ? 20 : 15;
    topics.forEach(t => t.q.forEach(q => qs.push({ type: 'mc', q: q[0], opts: q[1], a: q[1][q[2]] })));
    shuffle(voc).slice(0, test ? 8 : 5).forEach(v => { const o = shuffle(voc.filter(x => x !== v)).slice(0, 3); qs.push({ type: 'mc', q: v[0], han: true, sub: v[1], opts: shuffle([v, ...o]).map(x => x[2]), a: v[2], key: 'v:' + v[0] }); });
    shuffle(voc).slice(0, test ? 5 : 3).forEach(v => { const o = shuffle(voc.filter(x => x !== v)).slice(0, 3); qs.push({ type: 'mc', listen: v[0], q: 'Nghe và chọn từ đúng', hopts: true, opts: shuffle([v, ...o]).map(x => x[0]), a: v[0], key: 'v:' + v[0] }); });
    shuffle(topics.flatMap(t => t.gram.flatMap(g => g.ex)).filter(e => e.tok.length >= 3)).slice(0, test ? 5 : 4).forEach(e => qs.push({ type: 'ord', ex: e }));
    return shuffle(qs).slice(0, n);
  }
  function practice(body, l, testMode){
    const test = testMode && l.test;
    const qs = buildQs(l, test); let k = 0, ok = 0; const wrong = [];
    const intro = l.test && !testMode ? `<div class="hb-tools" style="margin-bottom:10px"><button class="btn small" id="hbTest">📝 Làm bài kiểm tra chủ đề ${l.test[0]}–${l.test[1]}</button></div>` : '';
    const show = () => {
      if (k >= qs.length) { const pc = Math.round(ok / qs.length * 100); if (!testMode) { S.score[l.n] = Math.max(S.score[l.n] || 0, pc); save(); }
        body.innerHTML = `<div class="hb-card" style="text-align:center"><div style="font-size:44px">${pc >= 80 ? '🏆' : pc >= 50 ? '👍' : '💪'}</div><h3>${ok}/${qs.length} câu đúng (${pc}%)</h3><p style="color:var(--ink-3)">${wrong.length ? 'Các từ làm sai đã vào thẻ ôn hôm nay.' : 'Xuất sắc!'}</p><div class="hb-tools" style="justify-content:center"><button class="btn" id="hbAgain">Làm lại</button>${l.test && !testMode ? '<button class="btn ghost" id="hbTest2">Làm bài kiểm tra</button>' : ''}</div></div>`;
        $('#hbAgain', body).onclick = () => practice(body, l, testMode); const t2 = $('#hbTest2', body); if (t2) t2.onclick = () => practice(body, l, true); return; }
      const q = qs[k];
      const head = `<div style="display:flex;justify-content:space-between;font-size:13px;font-weight:700;color:var(--ink-3)"><span>${testMode ? 'Kiểm tra · ' : ''}Câu ${k + 1}/${qs.length}</span><span>${ok} đúng</span></div>`;
      if (q.type === 'ord') {
        const picked = []; const pool = shuffle(q.ex.tok.map((t, i) => [t, i]));
        const draw = () => { body.innerHTML = intro + `<div class="hb-card">${head}<div class="hb-q">Sắp xếp thành câu: <span style="font-weight:600;color:var(--ink-2)">${esc(q.ex.vi)}</span></div>
          <div class="hb-ord" id="hbAns">${picked.map((p, i) => `<button data-u="${i}">${esc(p[0])}</button>`).join('')}</div>
          <div class="hb-ord" style="border-style:solid;border-color:var(--line)">${pool.map((p, i) => `<button data-p="${i}">${esc(p[0])}</button>`).join('')}</div>
          <div class="hb-tools" style="justify-content:center"><button class="btn small" id="hbChk" ${pool.length ? 'disabled' : ''}>Kiểm tra</button></div><div class="hb-fb" id="hbFb"></div></div>`;
          bindIntro();
          $$('[data-p]', body).forEach(b => b.onclick = () => { picked.push(pool.splice(+b.dataset.p, 1)[0]); draw(); });
          $$('[data-u]', body).forEach(b => b.onclick = () => { pool.push(picked.splice(+b.dataset.u, 1)[0]); draw(); });
          $('#hbChk', body).onclick = () => { const right = picked.map(p => p[0]).join('') === q.ex.zh; if (right) ok++; else wrong.push(q);
            $('#hbFb', body).innerHTML = (right ? '✓ ' : '✗ ') + esc(q.ex.zh) + `<div style="font-weight:500;color:var(--sky-ink)">${esc(q.ex.py)}</div>`; say(q.ex.zh); k++; setTimeout(show, right ? 1200 : 2600); }; };
        draw(); return;
      }
      body.innerHTML = intro + `<div class="hb-card">${head}${q.listen ? `<div class="hb-q">🔊 ${esc(q.q)} <button class="btn small ghost" id="hbRe">Nghe lại</button></div>` : `<div class="hb-q ${q.han ? 'han' : ''}">${esc(q.q)}</div>${q.sub ? `<div style="text-align:center;color:var(--ink-3)">${esc(q.sub)}</div>` : ''}`}
        <div class="hb-opts">${q.opts.map(o => `<button class="${q.hopts ? 'han' : ''}" data-o="${esc(o)}">${esc(o)}</button>`).join('')}</div><div class="hb-fb" id="hbFb"></div></div>`;
      bindIntro();
      if (q.listen) { say(q.listen); $('#hbRe', body).onclick = () => say(q.listen); }
      $$('.hb-opts button', body).forEach(b => b.onclick = () => { const right = b.dataset.o === q.a;
        $$('.hb-opts button', body).forEach(x => { x.disabled = true; if (x.dataset.o === q.a) x.classList.add('ok'); }); if (!right) { b.classList.add('bad'); wrong.push(q); if (q.key) grade(q.key, 0); } else ok++;
        $('#hbFb', body).textContent = right ? '✓ Chính xác' : `✗ Đáp án: ${q.a}`; k++; setTimeout(show, right ? 800 : 1800); });
    };
    const bindIntro = () => { const b = $('#hbTest', body); if (b) b.onclick = () => practice(body, l, true); };
    show();
  }

  /* ---------- thẻ ôn ---------- */
  function flash(body, l){
    const cards = cardsOf(l); const t = TODAY();
    const q = [...shuffle(cards.filter(c => S.srs[c[0]] && S.srs[c[0]].due <= t)), ...cards.filter(c => !S.srs[c[0]])];
    let n = 0; const total = q.length;
    const show = () => {
      if (!q.length) { body.innerHTML = `<div class="hb-card" style="text-align:center"><div style="font-size:42px">🎉</div><h3>Không còn thẻ đến hạn ở buổi này</h3><p style="color:var(--ink-3)">${cards.length} thẻ · làm Luyện tập để kiểm tra lại.</p></div>`; return; }
      const c = q[0];
      body.innerHTML = `<div class="hb-card"><div style="display:flex;justify-content:space-between;font-size:13px;font-weight:700;color:var(--ink-3)"><span>${n + 1}/${total}</span><span>Chạm thẻ để lật</span></div>
        <div class="hb-flip" id="hbF"><div class="h">${esc(c[1])}</div><div id="hbB" hidden><div class="p">${esc(c[2])}</div><div class="m">${esc(c[3])}</div></div></div>
        <div class="hb-gr" id="hbG" hidden><button class="g0" data-g="0">Quên</button><button class="g1" data-g="1">Khó</button><button class="g2" data-g="2">Nhớ</button><button class="g3" data-g="3">Dễ</button></div></div>`;
      say(c[1].split('/')[0].replace(/…/g, ''));
      $('#hbF', body).onclick = () => { $('#hbB', body).hidden = false; $('#hbG', body).hidden = false; };
      $$('#hbG button', body).forEach(b => b.onclick = () => { const g = +b.dataset.g; grade(c[0], g); q.shift(); if (g === 0) q.splice(Math.min(3, q.length), 0, c); else n++; show(); });
    };
    show();
  }
})();
