/* Từ vựng · Quizlet + Prep — mục MỚI (22/12/2026), nằm riêng trong file này, không sửa phần có sẵn.
   Dữ liệu: tuvung/en.json, tuvung/zh.json (lấy từ thư viện Quizlet HaVy1208, đã lọc trùng; + Prep TOEIC Lesson 2 Part 1)
            tuvung/doc-en.json, tuvung/doc-zh.json (bài đọc viết riêng, lồng từ của từng unit).
   • #/tv-en, #/tv-zh                 : các khoá → bộ thẻ, ôn đến hạn, tìm từ, danh sách bài đọc
   • #/tv-en/<bộ>/<tab>               : the (thẻ lật + lặp lại ngắt quãng) · quiz (trắc nghiệm) · go (gõ từ) · doc (bài đọc) · ds (danh sách)
   Tiến độ lưu trong trình duyệt, khoá 'tv-v1'. */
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
  const PART = 50, NEW_PER = 15;
  const LANG = { en: { name: 'English', sub: 'Tiếng Anh · VESTA · PRE · SEEDS · Prep TOEIC', voice: 'en-US', wm: 'Aa', col: 'sky', group: 'EN Tiếng Anh' },
                 zh: { name: '中文', sub: 'Tiếng Trung · HSK 1 · 2 · 5 · từ tổng hợp', voice: 'zh-CN', wm: '词', col: 'peach', group: '中 Tiếng Trung' } };

  /* ---------- lưu tiến độ ---------- */
  const KEY = 'tv-v1';
  const S = (() => { let o; try { o = JSON.parse(localStorage.getItem(KEY)); } catch (e) {} return Object.assign({ srs: {}, part: {}, days: [], star: {}, quiz: {}, read: {} }, o || {}); })();
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { toast('Bộ nhớ trình duyệt đầy.'); } };
  const mark = () => { const t = TODAY(); if (!S.days.includes(t)) { S.days = [...S.days, t].slice(-400); } save(); };
  function toast(t){ const el = $('#toast'); if (!el) return; el.textContent = t; el.hidden = false; clearTimeout(toast.t); toast.t = setTimeout(() => { el.hidden = true; }, 3000); }
  function say(t, lg){ if (!t) return; const v = LANG[lg].voice; if (typeof window.speak === 'function') { try { window.speak(t, v, lg === 'zh' ? 0.85 : 0.95); return; } catch (e) {} }
    if (!window.speechSynthesis) return; speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(t); u.lang = v; u.rate = 0.9; speechSynthesis.speak(u); }

  /* ---------- dữ liệu ---------- */
  const DATA = {}, DOCS = {};
  async function load(lg){
    if (!DATA[lg]) { const r = await fetch(`tuvung/${lg}.json?v=1`); DATA[lg] = await r.json(); DATA[lg].byId = Object.fromEntries(DATA[lg].decks.map(d => [d.id, d])); }
    if (!DOCS[lg]) { try { const r = await fetch(`tuvung/doc-${lg}.json?v=1`); DOCS[lg] = await r.json(); } catch (e) { DOCS[lg] = {}; } }
    return DATA[lg];
  }
  /* từ: en = [từ, phiên âm, nghĩa, đồng nghĩa] · zh = [chữ Hán, pinyin, nghĩa] */
  const W = (lg, i) => { const w = DATA[lg].words[i]; return lg === 'en' ? { i, t: w[0], ph: w[1], m: w[2], x: w[3] } : { i, t: w[0], ph: w[1], m: w[2], x: '' }; };
  const K = (lg, i) => lg + ':' + i;
  const known = (lg, i) => { const c = S.srs[K(lg, i)]; return c && c.r >= 2; };
  const due = (lg, ids) => ids.filter(i => { const c = S.srs[K(lg, i)]; return c && c.due <= TODAY(); });
  const partsOf = d => Math.ceil(d.w.length / PART);
  const partIds = (d, p) => p === 'all' ? d.w : d.w.slice(p * PART, p * PART + PART);
  const curPart = d => { const p = S.part[d.id]; return p == null ? 0 : p; };

  /* lặp lại ngắt quãng (kiểu SM-2 rút gọn): 0 quên · 1 khó · 2 nhớ · 3 dễ */
  function grade(lg, i, g){
    const k = K(lg, i); const c = S.srs[k] || { e: 2.5, iv: 0, r: 0, due: TODAY(), l: 0 };
    if (g === 0) { c.r = 0; c.iv = 0; c.l++; c.e = Math.max(1.3, c.e - 0.2); c.due = TODAY(); }
    else { c.r++; c.e = Math.max(1.3, c.e + (g === 1 ? -0.15 : g === 3 ? 0.15 : 0));
      c.iv = c.r === 1 ? (g === 3 ? 3 : 1) : c.r === 2 ? (g === 1 ? 2 : g === 3 ? 7 : 4) : Math.round(c.iv * (g === 1 ? 1.2 : c.e) * (g === 3 ? 1.3 : 1));
      c.due = addDays(c.iv); }
    S.srs[k] = c; mark();
  }

  /* ---------- CSS ---------- */
  const css = document.createElement('style');
  css.textContent = `
  .tv-hero{position:relative;overflow:hidden;border-radius:28px;padding:24px 28px;margin:2px 0 16px;display:flex;gap:18px;align-items:center;justify-content:space-between;flex-wrap:wrap;box-shadow:var(--sh)}
  .tv-hero.sky{background:linear-gradient(120deg,var(--sky),#eef5ff 60%,var(--lilac));color:var(--ink)}
  .tv-hero.peach{background:linear-gradient(120deg,var(--peach),#fff3e8 55%,var(--rose));color:var(--ink)}
  .tv-wm{position:absolute;right:-6px;bottom:-56px;font-size:220px;line-height:1;opacity:.1;font-weight:800;pointer-events:none;font-family:var(--han)}
  .tv-kick{font-size:12.5px;font-weight:800;letter-spacing:.06em;text-transform:uppercase;opacity:.7}
  .tv-h1{font-size:40px;font-weight:800;letter-spacing:-.03em;margin:2px 0 6px}
  .tv-stats{display:flex;gap:10px;position:relative;z-index:1;flex-wrap:wrap}
  .tv-st{background:rgba(255,255,255,.75);border-radius:18px;padding:11px 15px;min-width:104px;text-align:center}
  .tv-st b{display:block;font-size:26px;font-weight:800;line-height:1.1}.tv-st span{font-size:11.5px;font-weight:700;opacity:.7}
  .tv-bar{display:flex;gap:10px;flex-wrap:wrap;align-items:center;margin-bottom:16px}
  .tv-bar input{flex:1;min-width:220px;font:inherit;padding:11px 14px;border-radius:14px;border:1px solid var(--line-2);background:var(--card)}
  .tv-course{margin:18px 0 8px;display:flex;align-items:baseline;gap:10px}.tv-course h2{font-size:17px;font-weight:800}.tv-course span{font-size:12.5px;font-weight:700;color:var(--ink-3)}
  .tv-decks{display:grid;grid-template-columns:repeat(auto-fill,minmax(230px,1fr));gap:10px}
  .tv-deck{display:flex;flex-direction:column;gap:6px;background:var(--card);border:1px solid var(--line);border-radius:16px;padding:13px 14px;text-decoration:none;color:var(--ink);transition:transform .15s,border-color .15s}
  .tv-deck:hover{transform:translateY(-2px);border-color:var(--ink)}
  .tv-deck b{font-size:14px;font-weight:800;line-height:1.3}.tv-deck small{font-size:12px;color:var(--ink-3);font-weight:600}
  .tv-pg{height:6px;border-radius:9px;background:var(--panel);overflow:hidden}.tv-pg i{display:block;height:100%;background:var(--mint-ink)}
  .tv-due{font-size:11px;font-weight:800;color:var(--rose-ink,#b4232c);background:var(--rose,#fde2e4);border-radius:99px;padding:2px 8px;align-self:flex-start}
  .tv-tabs{display:flex;gap:6px;flex-wrap:wrap;margin:4px 0 14px}
  .tv-tabs button{font:inherit;font-weight:700;font-size:14px;border:1px solid var(--line-2);background:var(--card);border-radius:12px;padding:8px 14px;cursor:pointer}
  .tv-tabs button.on{background:var(--ink);color:#fff;border-color:var(--ink)}
  .tv-parts{display:flex;gap:5px;flex-wrap:wrap;margin-bottom:14px;align-items:center}
  .tv-parts button{font:inherit;font-size:12.5px;font-weight:700;border:1px solid var(--line);background:var(--card);border-radius:9px;padding:4px 9px;cursor:pointer;min-width:38px}
  .tv-parts button.on{background:var(--sky);border-color:var(--sky-ink);color:var(--sky-ink)}.tv-parts button.ok{background:var(--mint)}
  .tv-card{background:var(--card);border-radius:var(--r-lg);box-shadow:var(--sh);padding:20px}
  .tv-flip{min-height:250px;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;gap:10px;cursor:pointer;user-select:none;border-radius:22px;background:linear-gradient(160deg,#fff,var(--panel));border:1px solid var(--line);padding:26px}
  .tv-flip .w{font-size:30px;font-weight:800;line-height:1.25}.tv-flip .w.han{font-family:var(--han);font-size:52px}
  .tv-flip .ph{font-size:16px;color:var(--ink-2)}.tv-flip .m{font-size:20px;font-weight:700;color:var(--sky-ink)}.tv-flip .x{font-size:13.5px;color:var(--ink-3)}
  .tv-flip .hint{font-size:12px;color:var(--ink-3);margin-top:6px}
  .tv-grade{display:grid;grid-template-columns:repeat(4,1fr);gap:8px;margin-top:12px}
  .tv-grade button{font:inherit;font-weight:800;border:0;border-radius:13px;padding:11px 6px;cursor:pointer}
  .tv-grade button small{display:block;font-weight:600;font-size:11px;opacity:.75}
  .g0{background:#fde2e4;color:#a1182b}.g1{background:var(--peach);color:var(--peach-ink)}.g2{background:var(--sky);color:var(--sky-ink)}.g3{background:var(--mint);color:var(--mint-ink)}
  .tv-top{display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;font-size:13px;font-weight:700;color:var(--ink-3);gap:8px;flex-wrap:wrap}
  .tv-opts{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:12px}
  .tv-opts button{font:inherit;text-align:left;border:1px solid var(--line-2);background:var(--card);border-radius:13px;padding:12px 14px;cursor:pointer;font-size:14.5px}
  .tv-opts button.ok{background:var(--mint);border-color:var(--mint-ink)}.tv-opts button.bad{background:#fde2e4;border-color:#a1182b}
  .tv-q{font-size:21px;font-weight:800;text-align:center;padding:14px 6px}.tv-q.han{font-family:var(--han);font-size:40px}
  .tv-in{width:100%;font:inherit;font-size:20px;padding:12px 14px;border-radius:14px;border:2px solid var(--line-2);text-align:center}
  .tv-fb{margin-top:10px;font-weight:700;text-align:center;min-height:24px}
  .tv-list{width:100%;border-collapse:collapse;font-size:14px}.tv-list td{padding:8px 6px;border-bottom:1px dashed var(--line);vertical-align:top}
  .tv-list td:first-child{font-weight:700}.tv-list .han{font-family:var(--han);font-size:19px}.tv-list .ph{color:var(--ink-3);font-size:12.5px}
  .tv-ic{border:0;background:var(--panel);border-radius:9px;padding:4px 8px;cursor:pointer;font-size:14px}
  .tv-dot{display:inline-block;width:9px;height:9px;border-radius:50%;background:var(--line-2);margin-right:6px}.tv-dot.k{background:var(--mint-ink)}.tv-dot.l{background:#f0a400}
  .tv-doc{max-width:760px}
  .tv-doc h2{font-size:24px;font-weight:800;margin-bottom:4px}
  .tv-doc p.tx{font-size:17.5px;line-height:1.85;margin:12px 0}.tv-doc p.tx.zh{font-family:var(--han);font-size:22px;line-height:2}
  .tv-doc .py{font-size:13px;color:var(--ink-3);margin-top:-8px}.tv-doc .vi{font-size:14px;color:var(--ink-2);background:var(--panel);border-radius:10px;padding:8px 12px;margin-top:-4px}
  .tv-w{border:0;font:inherit;background:linear-gradient(transparent 58%,#ffe58a 58%);padding:0 1px;cursor:pointer;color:inherit;border-radius:3px}
  .tv-w.k{background:linear-gradient(transparent 58%,#b9eccb 58%)}
  .tv-pop{position:fixed;z-index:60;max-width:320px;background:var(--ink);color:#fff;border-radius:14px;padding:12px 14px;box-shadow:0 12px 30px rgba(0,0,0,.25);font-size:14px}
  .tv-pop b{font-size:17px;display:block}.tv-pop .ph{opacity:.75;font-size:13px}.tv-pop .m{margin:6px 0 8px;font-weight:600}
  .tv-pop button{font:inherit;font-size:12.5px;font-weight:700;border:0;border-radius:9px;padding:5px 10px;margin-right:6px;cursor:pointer}
  .tv-qa{margin-top:20px;border-top:2px dashed var(--line);padding-top:14px}
  .tv-qa .qq{font-weight:800;margin:14px 0 6px}
  .tv-docs{display:grid;grid-template-columns:repeat(auto-fill,minmax(260px,1fr));gap:10px}
  .tv-dc{display:block;text-decoration:none;color:var(--ink);background:linear-gradient(150deg,var(--card),var(--butter));border-radius:16px;padding:14px;border:1px solid var(--line)}
  .tv-dc b{display:block;font-size:15px}.tv-dc small{color:var(--ink-3);font-weight:600;font-size:12px}
  .tv-dc.done{background:linear-gradient(150deg,var(--card),var(--mint))}
  .tv-tools{display:flex;gap:8px;flex-wrap:wrap;margin:8px 0}
  @media (max-width:700px){ .tv-opts{grid-template-columns:1fr} .tv-h1{font-size:30px} }`;
  document.head.appendChild(css);

  /* ---------- thanh trái ---------- */
  function addNav(){
    const nav = $('#nav'); if (!nav) return;
    [['tv-zh', '词', 'peach', 'Từ vựng · Quizlet 中文'], ['tv-en', 'Aa', 'sky', 'Từ vựng · Quizlet & Prep']].forEach(([r, ic, c, t]) => {
      if (nav.querySelector(`[data-r="${r}"]`)) return;
      const a = document.createElement('a'); a.href = '#/' + r; a.dataset.r = r; a.innerHTML = `<span class="ic ${c}">${ic}</span>${t}`; nav.appendChild(a);
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', addNav); else addNav();
  setTimeout(addNav, 400);

  const parse = () => { const p = location.hash.replace(/^#\/?/, '').split('/').map(decodeURIComponent); return { deck: p[1] || '', tab: p[2] || '' }; };
  window.HOC_VIEWS = Object.assign(window.HOC_VIEWS || {}, { 'tv-en': main => route(main, 'en'), 'tv-zh': main => route(main, 'zh') });

  async function route(main, lg){
    const top = typeof window.topHTML === 'function' ? window.topHTML() : '';
    main.innerHTML = top + '<p class="lp-muted" style="padding:30px">Đang tải từ vựng…</p>';
    await load(lg);
    $$('#nav a[data-r]').forEach(a => a.classList.toggle('on', a.dataset.r === 'tv-' + lg));
    const r = parse();
    if (r.deck === 'on') return review(main, lg, top);
    if (r.deck === 'doc') return docView(main, lg, top, r.tab);
    if (r.deck && DATA[lg].byId[r.deck]) return deckView(main, lg, top, DATA[lg].byId[r.deck], r.tab || 'the');
    home(main, lg, top);
  }

  /* ---------- trang chính ---------- */
  function home(main, lg, top){
    const D = DATA[lg], L = LANG[lg];
    const all = D.decks.flatMap(d => d.w);
    const kn = all.filter(i => known(lg, i)).length, dn = due(lg, all).length;
    const started = all.filter(i => S.srs[K(lg, i)]).length;
    const docs = Object.entries(DOCS[lg]).flatMap(([did, arr]) => arr.map((d, j) => ({ did, j, t: d.t })));
    const courses = [...new Set(D.decks.map(d => d.c))];
    main.innerHTML = top + `
      <div class="tv-hero ${L.col}"><span class="tv-wm" aria-hidden="true">${L.wm}</span>
        <div style="position:relative;z-index:1;min-width:260px;flex:1"><div class="tv-kick">Từ vựng · ${esc(L.sub)}</div><h1 class="tv-h1">${L.name}</h1>
          <div style="font-size:14px;font-weight:600;opacity:.75">Toàn bộ thẻ Quizlet của bạn, đã lọc trùng — học bằng thẻ, trắc nghiệm, gõ từ và bài đọc.</div></div>
        <div class="tv-stats"><div class="tv-st"><b>${D.words.length.toLocaleString('vi')}</b><span>từ</span></div><div class="tv-st"><b>${started}</b><span>đã học</span></div><div class="tv-st"><b>${kn}</b><span>đã nhớ</span></div><div class="tv-st"><b>${dn}</b><span>đến hạn ôn</span></div></div>
      </div>
      <div class="tv-bar"><a class="btn" href="#/tv-${lg}/on">↻ Ôn ${dn} thẻ đến hạn</a><input id="tvQ" type="search" placeholder="${lg === 'zh' ? 'Tìm chữ Hán, pinyin hoặc nghĩa…' : 'Tìm từ tiếng Anh hoặc nghĩa tiếng Việt…'}"></div>
      <div id="tvRes"></div>
      ${docs.length ? `<div class="tv-course"><h2>📖 Bài đọc lồng từ mới</h2><span>${docs.filter(d => S.read[lg + d.did + d.j]).length}/${docs.length} đã đọc</span></div>
        <div class="tv-docs">${docs.map(d => `<a class="tv-dc ${S.read[lg + d.did + d.j] ? 'done' : ''}" href="#/tv-${lg}/doc/${d.did}.${d.j}"><b>${esc(d.t)}</b><small>${esc(D.byId[d.did] ? D.byId[d.did].c + ' · ' + D.byId[d.did].t : '')}</small></a>`).join('')}</div>` : ''}
      ${courses.map(c => { const ds = D.decks.filter(d => d.c === c); const n = ds.reduce((a, d) => a + d.w.length, 0);
        return `<div class="tv-course"><h2>${esc(c)}</h2><span>${ds.length} bộ · ${n.toLocaleString('vi')} từ</span></div><div class="tv-decks">${ds.map(d => { const k = d.w.filter(i => known(lg, i)).length, du = due(lg, d.w).length;
          return `<a class="tv-deck" href="#/tv-${lg}/${d.id}/the"><b>${esc(d.t)}</b><small>${d.w.length} từ · ${partsOf(d)} phần${DOCS[lg][d.id] ? ' · 📖 có bài đọc' : ''}</small><div class="tv-pg"><i style="width:${Math.round(k / d.w.length * 100)}%"></i></div>${du ? `<span class="tv-due">${du} đến hạn</span>` : ''}</a>`; }).join('')}</div>`; }).join('')}`;
    const q = $('#tvQ', main), res = $('#tvRes', main);
    const fold = s => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd');
    q.oninput = () => { const v = fold(q.value.trim()); if (v.length < 2) { res.innerHTML = ''; return; }
      const hits = []; for (let i = 0; i < D.words.length && hits.length < 40; i++) { const w = D.words[i]; if (fold(w[0] + ' ' + w[1] + ' ' + w[2]).includes(v)) hits.push(i); }
      res.innerHTML = `<div class="tv-card" style="margin-bottom:14px">${hits.length ? listHTML(lg, hits, true) : '<p class="lp-muted">Không thấy từ nào.</p>'}</div>`; bindList(res, lg); };
  }

  function listHTML(lg, ids, withDeck){
    const deckOf = withDeck ? Object.fromEntries(DATA[lg].decks.flatMap(d => d.w.map(i => [i, d]))) : {};
    return `<table class="tv-list">${ids.map(i => { const w = W(lg, i); const c = S.srs[K(lg, i)];
      return `<tr><td class="${lg === 'zh' ? 'han' : ''}"><span class="tv-dot ${c ? (c.r >= 2 ? 'k' : 'l') : ''}"></span>${esc(w.t)}${w.ph ? `<div class="ph">${esc(lg === 'en' ? '/' + w.ph + '/' : w.ph)}</div>` : ''}</td><td>${esc(w.m)}${w.x ? `<div class="ph">≈ ${esc(w.x)}</div>` : ''}${withDeck && deckOf[i] ? `<div class="ph"><a href="#/tv-${lg}/${deckOf[i].id}/ds">${esc(deckOf[i].c + ' · ' + deckOf[i].t)}</a></div>` : ''}</td><td style="white-space:nowrap;text-align:right"><button class="tv-ic" data-say="${i}" title="Nghe">🔊</button> <button class="tv-ic" data-add="${i}" title="Thêm vào ôn">${c ? '✓' : '＋'}</button></td></tr>`; }).join('')}</table>`;
  }
  function bindList(root, lg){
    $$('[data-say]', root).forEach(b => b.onclick = () => say(W(lg, +b.dataset.say).t, lg));
    $$('[data-add]', root).forEach(b => b.onclick = () => { const k = K(lg, +b.dataset.add); if (!S.srs[k]) { S.srs[k] = { e: 2.5, iv: 0, r: 0, due: TODAY(), l: 0 }; save(); } b.textContent = '✓'; toast('Đã thêm vào thẻ ôn hôm nay'); });
  }

  /* ---------- một bộ thẻ ---------- */
  function deckView(main, lg, top, d, tab){
    const np = partsOf(d), p = Math.min(curPart(d), np - 1);
    const ids = partIds(d, p);
    const tabs = [['the', '🃏 Học thẻ'], ['quiz', '✔ Trắc nghiệm'], ['go', '⌨ Gõ từ'], ['doc', '📖 Bài đọc'], ['ds', '☰ Danh sách']];
    main.innerHTML = top + `
      <div class="tv-top" style="margin-top:4px"><a href="#/tv-${lg}" style="font-weight:800;color:var(--ink-2);text-decoration:none">← ${esc(LANG[lg].name)} · ${esc(d.c)}</a><span>${d.w.length} từ · ${d.w.filter(i => known(lg, i)).length} đã nhớ</span></div>
      <h1 style="font-size:28px;font-weight:800;letter-spacing:-.02em;margin-bottom:8px">${esc(d.t)}</h1>
      <div class="tv-tabs">${tabs.map(([k, t]) => `<button data-t="${k}" class="${k === tab ? 'on' : ''}">${t}</button>`).join('')}</div>
      ${np > 1 && tab !== 'doc' ? `<div class="tv-parts"><span style="font-size:12.5px;font-weight:700;color:var(--ink-3);margin-right:4px">Phần (${PART} từ):</span>${Array.from({ length: np }, (_, k) => { const pi = partIds(d, k); const ok = pi.every(i => known(lg, i));
        return `<button data-p="${k}" class="${k === p ? 'on' : ''} ${ok ? 'ok' : ''}">${k + 1}</button>`; }).join('')}</div>` : ''}
      <div id="tvBody"></div>`;
    $$('.tv-tabs button', main).forEach(b => b.onclick = () => { location.hash = `#/tv-${lg}/${d.id}/${b.dataset.t}`; });
    $$('.tv-parts button', main).forEach(b => b.onclick = () => { S.part[d.id] = +b.dataset.p; save(); deckView(main, lg, top, d, tab); });
    const body = $('#tvBody', main);
    if (tab === 'the') flash(body, lg, ids, () => deckView(main, lg, top, d, tab));
    else if (tab === 'quiz') quiz(body, lg, ids, d);
    else if (tab === 'go') typeIt(body, lg, ids);
    else if (tab === 'doc') docList(body, lg, d);
    else { body.innerHTML = `<div class="tv-card"><div class="tv-tools"><button class="btn small ghost" id="tvAddAll">＋ Thêm cả phần này vào ôn</button></div>${listHTML(lg, ids)}</div>`; bindList(body, lg);
      $('#tvAddAll', body).onclick = () => { ids.forEach(i => { const k = K(lg, i); if (!S.srs[k]) S.srs[k] = { e: 2.5, iv: 0, r: 0, due: TODAY(), l: 0 }; }); save(); toast(`Đã thêm ${ids.length} từ vào thẻ ôn`); deckView(main, lg, top, d, tab); }; }
  }

  /* thẻ lật: thẻ đến hạn của phần trước, rồi tới từ mới */
  function flash(body, lg, ids, done, queueIn){
    const q = queueIn || [...shuffle(due(lg, ids)), ...ids.filter(i => !S.srs[K(lg, i)]).slice(0, NEW_PER)];
    if (!q.length) { body.innerHTML = `<div class="tv-card" style="text-align:center"><div style="font-size:42px">🎉</div><h3 style="margin:6px 0">Phần này không còn thẻ đến hạn</h3><p class="lp-muted">Chuyển sang phần khác, làm trắc nghiệm hoặc đọc bài để nhớ sâu hơn.</p></div>`; return; }
    let n = 0, total = q.length;
    const show = () => {
      if (!q.length) { body.innerHTML = `<div class="tv-card" style="text-align:center"><div style="font-size:42px">✨</div><h3>Xong ${total} thẻ!</h3><button class="btn" id="tvAgain">Học tiếp</button></div>`; $('#tvAgain', body).onclick = done; return; }
      const i = q[0], w = W(lg, i), c = S.srs[K(lg, i)];
      body.innerHTML = `<div class="tv-card"><div class="tv-top"><span>${n + 1} / ${total}${c ? '' : ' · từ mới'}</span><span>Phím: Space lật · 1–4 chấm</span></div>
        <div class="tv-flip" id="tvF"><div class="w ${lg === 'zh' ? 'han' : ''}">${esc(w.t)}</div><div id="tvBack" hidden>${w.ph ? `<div class="ph">${esc(lg === 'en' ? '/' + w.ph + '/' : w.ph)}</div>` : ''}<div class="m">${esc(w.m)}</div>${w.x ? `<div class="x">≈ ${esc(w.x)}</div>` : ''}</div><div class="hint" id="tvHint">Chạm để lật · 🔊 tự đọc</div></div>
        <div class="tv-grade" id="tvG" hidden><button class="g0" data-g="0">Quên<small>gặp lại ngay</small></button><button class="g1" data-g="1">Khó<small>ôn sớm</small></button><button class="g2" data-g="2">Nhớ<small>vài ngày</small></button><button class="g3" data-g="3">Dễ<small>lâu hơn</small></button></div></div>`;
      say(w.t, lg);
      const flip = () => { $('#tvBack', body).hidden = false; $('#tvG', body).hidden = false; $('#tvHint', body).hidden = true; };
      $('#tvF', body).onclick = flip;
      $$('#tvG button', body).forEach(b => b.onclick = () => go(+b.dataset.g));
      const go = g => { grade(lg, i, g); q.shift(); if (g === 0) q.splice(Math.min(3, q.length), 0, i); else n++; show(); };
      document.onkeydown = e => { if (!body.isConnected) { document.onkeydown = null; return; } if (e.target.tagName === 'INPUT') return;
        if (e.key === ' ') { e.preventDefault(); flip(); } if (!$('#tvG', body) || $('#tvG', body).hidden) return; if ('1234'.includes(e.key)) go(+e.key - 1); };
    };
    show();
  }

  /* trắc nghiệm 10 câu: hỏi nghĩa ↔ từ */
  function quiz(body, lg, ids, d){
    if (ids.length < 4) { body.innerHTML = '<p class="lp-muted">Phần này quá ít từ để làm trắc nghiệm.</p>'; return; }
    const qs = shuffle(ids).slice(0, 10); let k = 0, ok = 0;
    const show = () => {
      if (k >= qs.length) { S.quiz[d.id] = Math.max(S.quiz[d.id] || 0, ok); save();
        body.innerHTML = `<div class="tv-card" style="text-align:center"><div style="font-size:42px">${ok >= 8 ? '🏆' : ok >= 5 ? '👍' : '💪'}</div><h3>${ok}/${qs.length} câu đúng</h3><p class="lp-muted">Câu sai đã được đưa vào thẻ ôn hôm nay.</p><button class="btn" id="tvAgain">Làm lại</button></div>`; $('#tvAgain', body).onclick = () => quiz(body, lg, ids, d); return; }
      const i = qs[k], w = W(lg, i), rev = Math.random() < 0.5;
      const pool = shuffle(ids.filter(x => x !== i)).slice(0, 3).concat(i);
      const opts = shuffle(pool);
      body.innerHTML = `<div class="tv-card"><div class="tv-top"><span>Câu ${k + 1}/${qs.length}</span><span>${ok} đúng</span></div>
        <div class="tv-q ${!rev && lg === 'zh' ? 'han' : ''}">${esc(rev ? w.m : w.t)}</div><div class="lp-muted" style="text-align:center">${rev ? 'Chọn từ đúng' : 'Chọn nghĩa đúng'}</div>
        <div class="tv-opts">${opts.map(o => `<button data-o="${o}" class="${rev && lg === 'zh' ? 'han' : ''}">${esc(rev ? W(lg, o).t : W(lg, o).m)}</button>`).join('')}</div><div class="tv-fb" id="tvFb"></div></div>`;
      if (!rev) say(w.t, lg);
      $$('.tv-opts button', body).forEach(b => b.onclick = () => {
        const right = +b.dataset.o === i; $$('.tv-opts button', body).forEach(x => { x.disabled = true; if (+x.dataset.o === i) x.classList.add('ok'); }); if (!right) b.classList.add('bad');
        if (right) ok++; else grade(lg, i, 0);
        $('#tvFb', body).innerHTML = right ? '✓ Chính xác' : `✗ ${esc(w.t)} = ${esc(w.m)}`; if (rev) say(w.t, lg);
        k++; setTimeout(show, right ? 700 : 1700); });
    };
    show();
  }

  /* gõ từ: nhìn nghĩa, gõ từ tiếng Anh (hoặc chữ Hán / pinyin không dấu) */
  function typeIt(body, lg, ids){
    const qs = shuffle(ids).slice(0, 10); let k = 0, ok = 0;
    const plain = s => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/ü/g, 'v').replace(/\(.*?\)/g, '').replace(/[^a-z0-9\u4e00-\u9fff]/g, '');
    const show = () => {
      if (k >= qs.length) { body.innerHTML = `<div class="tv-card" style="text-align:center"><div style="font-size:42px">⌨</div><h3>${ok}/${qs.length} từ gõ đúng</h3><button class="btn" id="tvAgain">Gõ tiếp</button></div>`; $('#tvAgain', body).onclick = () => typeIt(body, lg, ids); return; }
      const i = qs[k], w = W(lg, i);
      body.innerHTML = `<div class="tv-card"><div class="tv-top"><span>Từ ${k + 1}/${qs.length}</span><span>${ok} đúng</span></div>
        <div class="tv-q">${esc(w.m)}</div><div class="lp-muted" style="text-align:center;margin-bottom:10px">${lg === 'zh' ? 'Gõ chữ Hán hoặc pinyin (không cần dấu)' : `Gõ từ tiếng Anh · gợi ý: ${esc(w.t[0])}… (${w.t.length} ký tự)`}</div>
        <input class="tv-in" id="tvIn" autocomplete="off" autocapitalize="off" spellcheck="false"><div class="tv-tools" style="justify-content:center"><button class="btn small" id="tvChk">Kiểm tra</button><button class="btn small ghost" id="tvSkip">Không nhớ</button></div><div class="tv-fb" id="tvFb"></div></div>`;
      const inp = $('#tvIn', body); inp.focus();
      const fin = right => { if (right) ok++; else grade(lg, i, 0); $('#tvFb', body).innerHTML = (right ? '✓ ' : '✗ ') + esc(w.t) + (w.ph ? ` <span class="lp-muted">${esc(lg === 'en' ? '/' + w.ph + '/' : w.ph)}</span>` : ''); say(w.t, lg); k++; inp.disabled = true; setTimeout(show, right ? 900 : 2000); };
      const chk = () => { const v = plain(inp.value); if (!v) return; const t = plain(w.t), p = plain(w.ph); fin(v === t || (lg === 'zh' && v === p)); };
      $('#tvChk', body).onclick = chk; $('#tvSkip', body).onclick = () => fin(false);
      inp.onkeydown = e => { if (e.key === 'Enter') chk(); };
    };
    show();
  }

  /* ôn tất cả thẻ đến hạn của 1 thứ tiếng */
  function review(main, lg, top){
    const all = DATA[lg].decks.flatMap(d => d.w);
    main.innerHTML = top + `<div class="tv-top" style="margin-top:4px"><a href="#/tv-${lg}" style="font-weight:800;color:var(--ink-2);text-decoration:none">← ${esc(LANG[lg].name)}</a><span>Ôn thẻ đến hạn</span></div><h1 style="font-size:28px;font-weight:800;margin-bottom:12px">↻ Ôn hôm nay</h1><div id="tvBody"></div>`;
    const q = shuffle(due(lg, all)).slice(0, 80);
    if (!q.length) { $('#tvBody', main).innerHTML = `<div class="tv-card" style="text-align:center"><div style="font-size:42px">☕</div><h3>Hôm nay không có thẻ đến hạn</h3><p class="lp-muted">Mở một bộ thẻ để học từ mới.</p></div>`; return; }
    flash($('#tvBody', main), lg, q, () => review(main, lg, top), q.slice());
  }

  /* ---------- bài đọc ---------- */
  function docList(body, lg, d){
    const own = (DOCS[lg][d.id] || []).map((x, j) => ({ did: d.id, j, t: x.t }));
    const same = Object.entries(DOCS[lg]).filter(([did]) => did !== d.id && DATA[lg].byId[did] && DATA[lg].byId[did].c === d.c).flatMap(([did, arr]) => arr.map((x, j) => ({ did, j, t: x.t })));
    const card = x => `<a class="tv-dc ${S.read[lg + x.did + x.j] ? 'done' : ''}" href="#/tv-${lg}/doc/${x.did}.${x.j}"><b>${esc(x.t)}</b><small>${esc(DATA[lg].byId[x.did].t)}</small></a>`;
    body.innerHTML = own.length ? `<div class="tv-docs">${own.map(card).join('')}</div>`
      : `<div class="tv-card"><p>Bộ này chưa có bài đọc riêng.${same.length ? ' Bài đọc cùng khoá:' : ''}</p>${same.length ? `<div class="tv-docs" style="margin-top:10px">${same.map(card).join('')}</div>` : `<p class="lp-muted">Xem các bài đọc ở trang chính ${esc(LANG[lg].name)}.</p>`}</div>`;
  }
  function docView(main, lg, top, key){
    const [did, j] = String(key || '').split('.'); const doc = (DOCS[lg][did] || [])[+j || 0];
    if (!doc) { location.hash = '#/tv-' + lg; return; }
    const d = DATA[lg].byId[did];
    let showPy = false, showVi = false;
    const render = () => {
      const tx = s => esc(s).replace(/\{\{(\d+)\|(.+?)\}\}/g, (_, i, t) => `<button class="tv-w ${known(lg, +i) ? 'k' : ''}" data-i="${i}">${t}</button>`)
        .replace(/\{\{g\|(.+?)\|(.*?)\|(.+?)\}\}/g, (_, t, p, m) => `<button class="tv-w" data-g="${t}|${p}|${m}">${t}</button>`).replace(/\{\{\?\|(.+?)\}\}/g, '$1');
      main.innerHTML = top + `<div class="tv-doc">
        <div class="tv-top" style="margin-top:4px"><a href="#/tv-${lg}/${did}/doc" style="font-weight:800;color:var(--ink-2);text-decoration:none">← ${esc(d.c)} · ${esc(d.t)}</a><span>Bấm vào từ tô vàng để xem nghĩa</span></div>
        <h2>${esc(doc.t)}</h2>
        <div class="tv-tools"><button class="btn small ghost" id="tvRead">🔊 Đọc to cả bài</button>${lg === 'zh' ? `<button class="btn small ghost" id="tvPy">${showPy ? 'Ẩn' : 'Hiện'} pinyin</button><button class="btn small ghost" id="tvVi">${showVi ? 'Ẩn' : 'Hiện'} bản dịch</button>` : ''}<button class="btn small ghost" id="tvAddDoc">＋ Thêm các từ trong bài vào ôn</button></div>
        ${doc.p.map(p => `<p class="tx ${lg}">${tx(p.x)}</p>${showPy && p.py ? `<div class="py">${esc(p.py)}</div>` : ''}${showVi && p.vi ? `<div class="vi">${esc(p.vi)}</div>` : ''}`).join('')}
        <div class="tv-qa"><h3 style="font-size:17px;font-weight:800">Câu hỏi đọc hiểu</h3>${doc.q.map((q, qi) => `<div class="qq">${qi + 1}. ${esc(q[0])}</div><div class="tv-opts" data-q="${qi}">${q[1].map((o, oi) => `<button data-o="${oi}">${esc(o)}</button>`).join('')}</div>`).join('')}<div class="tv-fb" id="tvRes"></div></div></div>`;
      const plainTx = doc.p.map(p => p.x.replace(/\{\{\d+\|(.+?)\}\}/g, '$1').replace(/\{\{g\|(.+?)\|.*?\|.+?\}\}/g, '$1').replace(/\{\{\?\|(.+?)\}\}/g, '$1')).join(' ');
      $('#tvRead', main).onclick = () => say(plainTx, lg);
      if ($('#tvPy', main)) { $('#tvPy', main).onclick = () => { showPy = !showPy; render(); }; $('#tvVi', main).onclick = () => { showVi = !showVi; render(); }; }
      $('#tvAddDoc', main).onclick = () => { let n = 0; doc.p.forEach(p => (p.x.match(/\{\{(\d+)\|/g) || []).forEach(m => { const k = K(lg, +m.slice(2, -1)); if (!S.srs[k]) { S.srs[k] = { e: 2.5, iv: 0, r: 0, due: TODAY(), l: 0 }; n++; } })); save(); toast(`Đã thêm ${n} từ mới vào thẻ ôn`); };
      $$('.tv-w', main).forEach(b => b.onclick = e => { e.stopPropagation(); pop(b, lg); });
      let right = 0, answered = 0;
      $$('.tv-qa .tv-opts', main).forEach(box => { const q = doc.q[+box.dataset.q]; $$('button', box).forEach(b => b.onclick = () => {
        $$('button', box).forEach(x => { x.disabled = true; if (+x.dataset.o === q[2]) x.classList.add('ok'); }); if (+b.dataset.o !== q[2]) b.classList.add('bad'); else right++;
        answered++; if (answered === doc.q.length) { $('#tvRes', main).textContent = `${right}/${doc.q.length} câu đúng ${right === doc.q.length ? '🎉' : ''}`; S.read[lg + did + (+j || 0)] = 1; mark(); } }); });
    };
    render();
  }
  function pop(btn, lg){
    $$('.tv-pop').forEach(p => p.remove());
    let t, ph, m, i = btn.dataset.i;
    if (i != null) { const w = W(lg, +i); t = w.t; ph = lg === 'en' ? (w.ph ? '/' + w.ph + '/' : '') : w.ph; m = w.m; }
    else { [t, ph, m] = btn.dataset.g.split('|'); }
    const el = document.createElement('div'); el.className = 'tv-pop';
    el.innerHTML = `<b>${esc(t)}</b>${ph ? `<div class="ph">${esc(ph)}</div>` : ''}<div class="m">${esc(m)}</div><button class="sky" data-a="say">🔊 Nghe</button>${i != null ? `<button class="mint" data-a="add">${S.srs[K(lg, +i)] ? '✓ Đã có trong ôn' : '＋ Thêm vào ôn'}</button>` : ''}`;
    document.body.appendChild(el);
    const r = btn.getBoundingClientRect(); el.style.left = Math.max(8, Math.min(innerWidth - el.offsetWidth - 8, r.left)) + 'px';
    el.style.top = (r.bottom + 8 + el.offsetHeight > innerHeight ? r.top - el.offsetHeight - 8 : r.bottom + 8) + 'px';
    el.onclick = e => { e.stopPropagation(); const a = e.target.dataset.a; if (a === 'say') say(t, lg);
      if (a === 'add') { const k = K(lg, +i); if (!S.srs[k]) { S.srs[k] = { e: 2.5, iv: 0, r: 0, due: TODAY(), l: 0 }; save(); } e.target.textContent = '✓ Đã có trong ôn'; } };
    say(t, lg);
    setTimeout(() => document.addEventListener('click', function off(){ el.remove(); document.removeEventListener('click', off); }), 0);
  }
})();
