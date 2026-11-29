/* Phòng học · 智 TRỢ LÝ AI — trang thêm mới (#/ai), nằm riêng trong file này.
   Không đổi dữ liệu, thẻ ôn, lịch T2–T6, tiến độ hay sổ tay đang có (không đọc/ghi khoá 'hoc-v1').
   Dùng chung máy chủ AI với Studio (địa chỉ + mã nhập ở Studio → ✦ hỏi AI → ⚙ AI, hoặc ngay tại đây).
   Công cụ: tra từ sâu · giải thích ngữ pháp · sửa câu · luyện 5 câu · hỏi tự do · bổ sung hôm nay. */
(() => {
  'use strict';
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const esc = t => String(t == null ? '' : t).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const st = {
    get(k, d){ try { const v = JSON.parse(localStorage.getItem(k)); return v == null ? d : v; } catch (e) { return d; } },
    set(k, v){ try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} },
  };
  const cfg = () => ({ url: st.get('ai-url', ''), code: st.get('ai-code', '') });
  const vnDate = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Ho_Chi_Minh', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());

  async function api(body, ms = 70000){
    const c = cfg();
    if (!c.url || !c.code) throw Object.assign(new Error('Chưa cài máy chủ AI.'), { setup: true });
    const ac = new AbortController(), t = setTimeout(() => ac.abort(), ms);
    try {
      const r = await fetch(c.url, { method: 'POST', body: JSON.stringify(Object.assign({}, body, { code: c.code })), signal: ac.signal, redirect: 'follow' });
      const j = await r.json();
      if (!j.ok) throw new Error(j.msg || j.err || 'Lỗi máy chủ AI');
      return j;
    } catch (e) {
      if (e.name === 'AbortError') throw new Error('AI trả lời quá lâu, thử lại nhé.');
      if (e instanceof TypeError) throw new Error('Không kết nối được máy chủ AI.');
      throw e;
    } finally { clearTimeout(t); }
  }

  const css = `
  .ai-wrap{max-width:980px}
  .ai-wrap .tabs button{cursor:pointer}
  .ai-lang{display:inline-flex;gap:4px;background:#e3d7c1;padding:4px;border-radius:12px;margin-left:8px;vertical-align:middle}
  .ai-lang button{padding:5px 12px;border-radius:9px;font-weight:800;font-size:13.5px;color:var(--ink-2)}
  .ai-lang button.on{background:var(--card);color:var(--ink);box-shadow:0 1px 2px rgba(0,0,0,.08)}
  .ai-box{background:var(--panel);border-radius:var(--r-lg);box-shadow:var(--sh);padding:16px 18px;margin-bottom:16px}
  .ai-in{display:flex;gap:8px;align-items:flex-end}
  .ai-in textarea,.ai-in input{flex:1;min-width:0;padding:11px 14px;border-radius:13px;border:1px solid var(--line-2);background:var(--card);font:16px/1.5 var(--sans);color:var(--ink);resize:vertical;min-height:46px;outline:none}
  .ai-in textarea:focus,.ai-in input:focus{border-color:var(--ink-3)}
  .ai-res{display:flex;flex-direction:column;gap:12px}
  .ai-c{background:var(--card);border-radius:var(--r-lg);box-shadow:var(--sh);padding:16px 18px}
  .ai-c h3{font-size:16px;font-weight:800;margin-bottom:8px;display:flex;align-items:baseline;gap:10px;flex-wrap:wrap}
  .ai-c .big{font:600 40px/1.15 var(--han)}
  .ai-c .py{color:var(--sky-ink);font-weight:700}
  .ai-c .hv{color:var(--peach-ink);font-weight:700}
  .ai-c .mut{color:var(--ink-3);font-size:13px}
  .ai-c ul{margin:4px 0 4px 20px}
  .ai-c li{margin:3px 0}
  .ai-c .zh{font-family:var(--han);font-size:18px}
  .ai-tagrow{display:flex;gap:6px;flex-wrap:wrap;margin:6px 0}
  .ai-tag{padding:3px 10px;border-radius:999px;font-size:12.5px;font-weight:700;background:var(--mint);color:var(--mint-ink)}
  .ai-tag.s{background:var(--sky);color:var(--sky-ink)} .ai-tag.p{background:var(--peach);color:var(--peach-ink)} .ai-tag.l{background:var(--lilac);color:var(--lilac-ink)}
  .ai-parts{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:8px;margin-top:6px}
  .ai-parts div{background:var(--panel);border-radius:12px;padding:8px 10px;font-size:13.5px}
  .ai-parts b{font:600 24px/1.2 var(--han);display:block}
  .ai-ex{border-left:3px solid var(--line-2);padding:4px 0 4px 10px;margin:6px 0}
  .ai-fix del{color:var(--rose-ink);text-decoration:line-through}
  .ai-fix ins{color:var(--mint-ink);text-decoration:none;font-weight:700}
  .ai-q{background:var(--card);border-radius:var(--r-lg);box-shadow:var(--sh);padding:14px 16px}
  .ai-q .opts2{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:8px}
  .ai-q .opts2 button{text-align:left;padding:10px 12px;border-radius:12px;border:1px solid var(--line-2);background:var(--panel);font:600 15px/1.35 var(--sans)}
  .ai-q .opts2 button.right{background:var(--mint);border-color:var(--mint-ink)}
  .ai-q .opts2 button.wrong{background:var(--rose);border-color:var(--rose-ink)}
  .ai-hist{display:flex;gap:6px;flex-wrap:wrap;margin-top:10px}
  .ai-hist button{padding:4px 10px;border-radius:999px;background:var(--card);border:1px solid var(--line);font-size:13px;font-weight:600}
  .ai-by{font-size:12px;color:var(--ink-3);margin-top:4px}
  .ai-wt{color:var(--ink-3);font-weight:600}
  .ai-err{background:var(--rose);color:var(--rose-ink);border-radius:14px;padding:12px 14px;font-weight:600}
  .ai-words2{width:100%;border-collapse:collapse}
  .ai-words2 td{padding:8px 8px 8px 0;border-bottom:1px solid var(--line);vertical-align:top;font-size:14.5px}
  .ai-words2 .h{font:600 26px/1.2 var(--han);white-space:nowrap;width:1%;padding-right:22px}
  .ai-words2 td:last-child{width:1%;text-align:right}
  .ai-words2 label{display:inline-flex;gap:4px;align-items:center;font-size:12.5px;color:var(--ink-3);white-space:nowrap}
  .ai-say{border-radius:9px;padding:2px 8px;background:var(--panel);font-size:14px}
  @media (max-width:700px){ .ai-q .opts2{grid-template-columns:1fr} .ai-c .big{font-size:32px} }`;

  const TOOLS = [
    ['word', 'Tra từ sâu', 'Chữ Hán / từ tiếng Anh → nghĩa, Hán Việt, chiết tự, ví dụ, cụm hay đi, bẫy TOEIC'],
    ['grammar', 'Ngữ pháp', 'Gõ cấu trúc hoặc câu hỏi, ví dụ: 把, 了 và 过, 是…的 · câu điều kiện loại 2, đảo ngữ'],
    ['fix', 'Sửa câu', 'Viết một câu, AI chỉ chỗ sai, vì sao sai và cách nói tự nhiên hơn'],
    ['quiz', 'Luyện 5 câu', 'Gõ chủ đề (mua sắm, hẹn gặp, email, hợp đồng…), AI soạn 5 câu trắc nghiệm'],
    ['free', 'Hỏi tự do', 'Hỏi bất cứ điều gì về học tiếng Trung / tiếng Anh'],
    ['day', 'Bổ sung hôm nay', '8 từ + 1 ngữ pháp + 1 câu hay mỗi ngày cho cả tiếng Trung và TOEIC — không tính vào lộ trình'],
  ];
  const PH = { word: { zh: 'Ví dụ: 学习, 认真, 打算', en: 'Ví dụ: invoice, postpone, comply with' }, grammar: { zh: 'Ví dụ: 把 dùng thế nào? / 了 và 过 khác nhau?', en: 'Ví dụ: should have + V3 / mệnh đề quan hệ rút gọn' }, fix: { zh: 'Viết một câu tiếng Trung…', en: 'Write an English sentence…' }, quiz: { zh: 'Chủ đề, ví dụ: đi chợ, hỏi đường', en: 'Chủ đề, ví dụ: email xin hoãn họp, giao hàng' }, free: { zh: 'Hỏi gì cũng được về tiếng Trung…', en: 'Hỏi gì cũng được về tiếng Anh / TOEIC…' } };
  let TOOL = st.get('hoc-ai-tool', 'word'), LANG = st.get('hoc-ai-lang', 'zh'), BUSY = false;
  const H = st.get('hoc-ai-v1', { hist: [] });
  if (!Array.isArray(H.hist)) H.hist = [];
  const saveH = () => { H.hist = H.hist.slice(-80); st.set('hoc-ai-v1', H); };

  function addNav(){
    const nav = $('#nav'); if (!nav || nav.querySelector('[data-r="ai"]')) return;
    const a = document.createElement('a'); a.href = '#/ai'; a.dataset.r = 'ai';
    a.innerHTML = '<span class="ic mint">智</span>Trợ lý AI';
    const tra = nav.querySelector('[data-r="tra"]');
    if (tra && tra.nextSibling) nav.insertBefore(a, tra.nextSibling); else nav.appendChild(a);
    const s = document.createElement('style'); s.textContent = css; document.head.appendChild(s);
  }
  const isAI = () => /^#\/?ai(\/|$)/.test(location.hash);

  function page(){
    if (!isAI()) return;
    const main = $('#main'); if (!main) return;
    $$('#nav a').forEach(a => a.classList.toggle('on', a.dataset.r === 'ai'));
    const c = cfg(), T = TOOLS.find(t => t[0] === TOOL) || TOOLS[0];
    main.innerHTML = `<div class="ai-wrap"><h1 class="h1">Trợ lý AI <span class="ai-lang" id="aiLang"><button type="button" data-l="zh" class="${LANG === 'zh' ? 'on' : ''}">中 Trung</button><button type="button" data-l="en" class="${LANG === 'en' ? 'on' : ''}">EN TOEIC</button></span></h1>
      <p class="lead">Tra sâu, hỏi ngữ pháp, sửa câu và luyện thêm bằng nhiều AI miễn phí. Kết quả là phần bổ sung — không thay đổi thẻ ôn, lịch học hay tiến độ đang có. AI có thể sai (nhất là âm Hán Việt), gặp chỗ lạ thì đối chiếu Hanzii / Cambridge.</p>
      ${!c.url || !c.code ? setupHTML() : ''}
      <div class="tabs" id="aiTools">${TOOLS.map(t => `<button type="button" data-t="${t[0]}" class="${t[0] === TOOL ? 'on' : ''}">${t[1]}</button>`).join('')}</div>
      <p class="hint" style="margin:-8px 0 12px">${esc(T[2])}</p>
      ${TOOL === 'day' ? '<div id="aiDay"><p class="ai-wt">Đang lấy phần bổ sung hôm nay…</p></div>' : `
      <div class="ai-box"><form class="ai-in" id="aiF" autocomplete="off">${TOOL === 'word' ? `<input id="aiQ" placeholder="${esc(PH[TOOL][LANG])}" lang="${LANG === 'zh' ? 'zh-CN' : 'en'}">` : `<textarea id="aiQ" rows="2" placeholder="${esc(PH[TOOL][LANG])}" lang="${LANG === 'zh' ? 'zh-CN' : 'en'}"></textarea>`}<button class="btn" type="submit" id="aiGo">${TOOL === 'word' ? 'Tra' : TOOL === 'fix' ? 'Sửa' : TOOL === 'quiz' ? 'Soạn' : 'Hỏi'}</button></form>
        ${histHTML()}</div>
      <div class="ai-res" id="aiRes"></div>`}</div>`;
    $$('#aiLang [data-l]').forEach(b => b.onclick = () => { LANG = b.dataset.l; st.set('hoc-ai-lang', LANG); page(); });
    $$('#aiTools [data-t]').forEach(b => b.onclick = () => { TOOL = b.dataset.t; st.set('hoc-ai-tool', TOOL); page(); });
    const sv = $('#aiSetSave'); if (sv) sv.onclick = () => { st.set('ai-url', $('#aiSetUrl').value.trim()); st.set('ai-code', $('#aiSetCode').value.trim()); page(); };
    if (TOOL === 'day'){ day(); return; }
    const f = $('#aiF'), q = $('#aiQ');
    f.onsubmit = e => { e.preventDefault(); go(q.value.trim()); };
    if (q.tagName === 'TEXTAREA') q.onkeydown = e => { if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)){ e.preventDefault(); go(q.value.trim()); } };
    $$('[data-h]').forEach(b => b.onclick = () => { const h = H.hist[+b.dataset.h]; if (h){ LANG = h.lang; TOOL = h.tool; page(); show(h); } });
    setTimeout(() => q.focus(), 30);
  }

  function setupHTML(){
    return `<div class="ai-box"><b>Cài máy chủ AI (một lần trên máy này)</b><p class="hint">Dùng chung với Studio. Địa chỉ Web App và mã AI lấy từ máy chủ Google Apps Script của bạn.</p>
      <div class="ai-in" style="margin-top:8px"><input id="aiSetUrl" placeholder="https://script.google.com/macros/s/…/exec"><input id="aiSetCode" type="password" placeholder="mã AI" style="max-width:180px"><button class="btn" type="button" id="aiSetSave">Lưu</button></div></div>`;
  }
  function histHTML(){
    const mine = H.hist.map((h, i) => [h, i]).filter(([h]) => h.tool === TOOL && h.lang === LANG).slice(-12).reverse();
    return mine.length ? `<div class="ai-hist">${mine.map(([h, i]) => `<button type="button" data-h="${i}">${esc(h.q.slice(0, 26))}</button>`).join('')}</div>` : '';
  }

  async function go(q){
    if (!q || BUSY) return;
    const res = $('#aiRes'); BUSY = true; $('#aiGo').disabled = true;
    res.innerHTML = '<p class="ai-wt">AI đang soạn…</p>';
    try {
      const j = await api({ a: 'study', tool: TOOL, lang: LANG, q });
      const h = { tool: TOOL, lang: LANG, q, data: j.data, by: j.by, at: Date.now() };
      H.hist = H.hist.filter(x => !(x.tool === h.tool && x.lang === h.lang && x.q === h.q)); H.hist.push(h); saveH();
      if (isAI() && TOOL === h.tool && LANG === h.lang){ show(h); const hb = $('.ai-hist'); if (hb) hb.outerHTML = histHTML(); else $('.ai-box').insertAdjacentHTML('beforeend', histHTML()); bindHist(); }
    } catch (e) { res.innerHTML = `<div class="ai-err">${esc(e.message)}</div>`; }
    BUSY = false; const g = $('#aiGo'); if (g) g.disabled = false;
  }
  function bindHist(){ $$('[data-h]').forEach(b => b.onclick = () => { const h = H.hist[+b.dataset.h]; if (h) show(h); }); }

  const arr = a => Array.isArray(a) ? a : [];
  const say = (t, l) => `<button type="button" class="ai-say" data-say="${esc(t)}" data-lang="${l}" aria-label="Nghe">♪</button>`;
  function show(h){
    const res = $('#aiRes'); if (!res) return;
    const d = h.data || {}, zh = h.lang === 'zh', by = h.by ? `<div class="ai-by">${esc(h.by.name)} · ${esc(h.by.model)}</div>` : '';
    let out = '';
    if (h.tool === 'word'){
      out = zh ? `<div class="ai-c"><h3><span class="big">${esc(d.word || h.q)}</span>${d.trad && d.trad !== d.word ? `<span class="mut">phồn thể ${esc(d.trad)}</span>` : ''} ${say(d.word || h.q, 'zh-CN')}</h3>
          <div class="ai-tagrow">${d.pinyin ? `<span class="ai-tag s">${esc(d.pinyin)}</span>` : ''}${d.hanviet ? `<span class="ai-tag p">${esc(d.hanviet)}</span>` : ''}${d.pos ? `<span class="ai-tag">${esc(d.pos)}</span>` : ''}${d.hsk ? `<span class="ai-tag l">HSK ${esc(d.hsk)}</span>` : ''}</div>
          <p style="font-size:17px;font-weight:600">${esc(d.meaning)}</p>
          ${arr(d.parts).length ? `<div class="ai-parts">${arr(d.parts).map(p => `<div><b>${esc(p.char)}</b><span class="hv">${esc(p.hanviet)}</span> · ${esc(p.meaning)}${p.radical ? `<br><span class="mut">bộ ${esc(p.radical)}</span>` : ''}</div>`).join('')}</div>` : ''}</div>
        ${arr(d.examples).length ? `<div class="ai-c"><h3>Ví dụ</h3>${arr(d.examples).map(e => `<div class="ai-ex"><div class="zh">${esc(e.zh)} ${say(e.zh, 'zh-CN')}</div><div class="py">${esc(e.py)}</div><div>${esc(e.vi)}</div></div>`).join('')}</div>` : ''}
        ${arr(d.collocations).length || arr(d.similar).length || d.tip ? `<div class="ai-c">${arr(d.collocations).length ? `<h3>Hay đi với</h3><div class="ai-tagrow">${arr(d.collocations).map(x => `<span class="ai-tag">${esc(x)}</span>`).join('')}</div>` : ''}${arr(d.similar).length ? `<h3 style="margin-top:10px">Dễ nhầm với</h3><ul>${arr(d.similar).map(s => `<li><b class="zh">${esc(s.word)}</b> — ${esc(s.diff)}</li>`).join('')}</ul>` : ''}${d.tip ? `<p style="margin-top:8px">💡 ${esc(d.tip)}</p>` : ''}</div>` : ''}`
        : `<div class="ai-c"><h3><span style="font-size:28px">${esc(d.word || h.q)}</span> ${say(d.word || h.q, 'en-US')}</h3>
          <div class="ai-tagrow">${d.ipa ? `<span class="ai-tag s">${esc(d.ipa)}</span>` : ''}${d.pos ? `<span class="ai-tag">${esc(d.pos)}</span>` : ''}</div>
          <p style="font-size:17px;font-weight:600">${esc(d.meaning)}</p>
          ${arr(d.family).length ? `<div class="ai-tagrow">${arr(d.family).map(f => `<span class="ai-tag l">${esc(f.w)} <small>${esc(f.pos)}</small></span>`).join('')}</div>` : ''}</div>
        ${arr(d.examples).length ? `<div class="ai-c"><h3>Ví dụ</h3>${arr(d.examples).map(e => `<div class="ai-ex"><div>${esc(e.en)} ${say(e.en, 'en-US')}</div><div class="mut">${esc(e.vi)}</div></div>`).join('')}</div>` : ''}
        <div class="ai-c">${arr(d.collocations).length ? `<h3>Cụm hay gặp</h3><div class="ai-tagrow">${arr(d.collocations).map(x => `<span class="ai-tag">${esc(x)}</span>`).join('')}</div>` : ''}${arr(d.synonyms).length ? `<p class="mut" style="margin-top:6px">Gần nghĩa: ${arr(d.synonyms).map(esc).join(', ')}</p>` : ''}${d.toeic ? `<p style="margin-top:8px">⚠ <b>Bẫy TOEIC:</b> ${esc(d.toeic)}</p>` : ''}${d.tip ? `<p style="margin-top:6px">💡 ${esc(d.tip)}</p>` : ''}</div>`;
    } else if (h.tool === 'grammar'){
      out = `<div class="ai-c"><h3>${esc(d.title || h.q)}</h3>${d.pattern ? `<p class="zh" style="font-weight:700">${esc(d.pattern)}</p>` : ''}${d.meaning ? `<p><b>Dùng để:</b> ${esc(d.meaning)}</p>` : ''}<p>${esc(d.explain)}</p></div>
        ${arr(d.examples).length ? `<div class="ai-c"><h3>Ví dụ</h3>${arr(d.examples).map(e => zh ? `<div class="ai-ex"><div class="zh">${esc(e.zh)} ${say(e.zh, 'zh-CN')}</div><div class="py">${esc(e.py)}</div><div>${esc(e.vi)}</div></div>` : `<div class="ai-ex"><div>${esc(e.en)} ${say(e.en, 'en-US')}</div><div class="mut">${esc(e.vi)}</div></div>`).join('')}</div>` : ''}
        ${arr(d.mistakes).length || d.compare ? `<div class="ai-c">${arr(d.mistakes).length ? `<h3>Lỗi hay mắc</h3><ul>${arr(d.mistakes).map(m => `<li>${esc(m)}</li>`).join('')}</ul>` : ''}${d.compare ? `<h3 style="margin-top:10px">Phân biệt</h3><p>${esc(d.compare)}</p>` : ''}</div>` : ''}
        ${arr(d.practice).length ? `<div class="ai-c"><h3>Tự luyện</h3>${arr(d.practice).map(p => `<details class="ai-ex"><summary style="cursor:pointer">${esc(p.q)}</summary><p class="mut">→ ${esc(p.a)}</p></details>`).join('')}</div>` : ''}`;
    } else if (h.tool === 'fix'){
      out = `<div class="ai-c ai-fix"><h3>${d.ok ? '✓ Câu đúng' : 'Đã sửa'}${d.score ? `<span class="ai-tag s">${esc(d.score)}/10</span>` : ''}</h3>
          <p class="mut">Bạn viết: ${esc(h.q)}</p><p style="font-size:18px;font-weight:600" class="${zh ? 'zh' : ''}">${esc(d.fixed || h.q)} ${say(d.fixed || h.q, zh ? 'zh-CN' : 'en-US')}</p>${d.py ? `<p class="py">${esc(d.py)}</p>` : ''}${d.vi ? `<p>${esc(d.vi)}</p>` : ''}</div>
        ${arr(d.issues).length ? `<div class="ai-c ai-fix"><h3>Chỗ cần sửa</h3><ul>${arr(d.issues).map(i => `<li><del>${esc(i.part)}</del> → <ins>${esc(i.fix)}</ins><br><span class="mut">${esc(i.why)}</span></li>`).join('')}</ul></div>` : ''}
        ${d.natural ? `<div class="ai-c"><h3>Nói tự nhiên hơn</h3><p class="${zh ? 'zh' : ''}">${esc(d.natural)}</p></div>` : ''}`;
    } else if (h.tool === 'quiz'){
      out = arr(d.items).map((it, k) => `<div class="ai-q" data-qi="${k}"><b>${k + 1}. ${esc(it.q)}</b><div class="opts2">${arr(it.options).map((o, n) => `<button type="button" data-o="${n}">${'ABCD'[n] || ''}. ${esc(o)}</button>`).join('')}</div><p class="mut" hidden style="margin-top:8px">${esc(it.why)}</p></div>`).join('') || '<div class="ai-err">AI chưa soạn được câu hỏi, thử lại.</div>';
    } else {
      out = `<div class="ai-c"><p style="white-space:pre-wrap">${esc(d.answer || '')}</p></div>`;
    }
    res.innerHTML = out + by;
    bindSay(res);
    if (h.tool === 'quiz') $$('.ai-q', res).forEach(qb => {
      const it = arr(d.items)[+qb.dataset.qi];
      $$('[data-o]', qb).forEach(b => b.onclick = () => {
        if (qb.dataset.done) return; qb.dataset.done = 1;
        const n = +b.dataset.o, ok = n === Number(it.answer);
        b.classList.add(ok ? 'right' : 'wrong'); if (!ok){ const r = qb.querySelector(`[data-o="${Number(it.answer)}"]`); if (r) r.classList.add('right'); }
        qb.querySelector('p').hidden = false;
      });
    });
  }
  function bindSay(root){ $$('[data-say]', root).forEach(b => b.onclick = () => { try { speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(b.dataset.say); u.lang = b.dataset.lang; u.rate = b.dataset.lang.startsWith('zh') ? 0.8 : 0.95; const v = speechSynthesis.getVoices().find(x => x.lang && x.lang.replace('_', '-').startsWith(b.dataset.lang.slice(0, 2))); if (v) u.voice = v; speechSynthesis.speak(u); } catch (e) {} }); }

  /* ---------- bổ sung hôm nay (dùng chung gói với Studio) ---------- */
  async function day(tries = 0){
    const box = $('#aiDay'), d = vnDate(), key = 'ai-day-' + d;
    let p = st.get(key, null);
    const need = x => !x || !x.zh || !x.en;
    if (need(p)){
      try { const j = await api({ a: 'daily', date: d }, 90000); p = Object.assign({}, p || {}, j.pack); st.set(key, p); }
      catch (e) { if (!p){ if ($('#aiDay')) box.innerHTML = `<div class="ai-err">${esc(e.message)}</div>`; return; } }
    }
    if (!isAI() || TOOL !== 'day' || !$('#aiDay')) return;
    const known = st.get('hoc-ai-known', {});
    const part = (x, lang) => {
      if (!x || !x.words) return `<div class="ai-c"><p class="ai-wt">Phần ${lang === 'zh' ? 'tiếng Trung' : 'TOEIC'} đang được soạn, quay lại sau ít phút…</p></div>`;
      const z = lang === 'zh';
      return `<div class="ai-c"><h3>${z ? '中 Tiếng Trung' : 'EN TOEIC'}${x.theme ? ` · ${esc(x.theme)}` : ''}</h3><table class="ai-words2">${x.words.map(w => { const id = lang + ':' + (w.h || w.w); return `<tr>
          <td class="h"${z ? '' : ' style="font:700 18px/1.3 var(--sans)"'}>${esc(z ? w.h : w.w)}</td>
          <td><span class="py">${esc(z ? w.py : w.ipa)}</span>${z && w.hv ? ` <span class="hv">${esc(w.hv)}</span>` : ''}${!z && w.pos ? ` <span class="mut">${esc(w.pos)}</span>` : ''}<br>${esc(w.vi)}${!z && w.col ? `<br><span class="mut">${esc(w.col)}</span>` : ''}<div class="mut" style="margin-top:4px">${esc(w.ex)}${z && w.expy ? `<br>${esc(w.expy)}` : ''}<br>${esc(w.exvi)}</div></td>
          <td>${say(z ? w.h : w.w, z ? 'zh-CN' : 'en-US')}<br><label><input type="checkbox" data-k="${esc(id)}"${known[id] ? ' checked' : ''}> đã thuộc</label></td></tr>`; }).join('')}</table></div>
        ${x.grammar && x.grammar.title ? `<div class="ai-c"><h3>Ngữ pháp · ${esc(x.grammar.title)}</h3>${x.grammar.pattern ? `<p class="${z ? 'zh' : ''}" style="font-weight:700">${esc(x.grammar.pattern)}</p>` : ''}<p>${esc(x.grammar.explain)}</p>${arr(x.grammar.examples).map(e => z ? `<div class="ai-ex"><div class="zh">${esc(e.zh)}</div><div class="py">${esc(e.py)}</div><div>${esc(e.vi)}</div></div>` : `<div class="ai-ex"><div>${esc(e.en)}</div><div class="mut">${esc(e.vi)}</div></div>`).join('')}${x.grammar.quiz && x.grammar.quiz.q ? `<details class="ai-ex"><summary style="cursor:pointer">${esc(x.grammar.quiz.q)}</summary><p class="mut">→ ${esc(x.grammar.quiz.a)}</p></details>` : ''}</div>` : ''}
        ${x.phrase && (x.phrase.zh || x.phrase.en) ? `<div class="ai-c"><h3>${z ? 'Câu nói hay' : 'Cụm câu công sở'}</h3><p class="${z ? 'zh' : ''}" style="font-weight:700">${esc(z ? x.phrase.zh : x.phrase.en)}</p>${x.phrase.py ? `<p class="py">${esc(x.phrase.py)}</p>` : ''}<p>${esc(x.phrase.vi)}</p>${x.phrase.use ? `<p class="mut">→ ${esc(x.phrase.use)}</p>` : ''}</div>` : ''}`;
    };
    const order = LANG === 'zh' ? ['zh', 'en'] : ['en', 'zh'];
    box.innerHTML = `<div class="ai-res">${order.map(l => part(p && p[l], l)).join('')}</div><p class="hint" style="margin-top:10px">Phần bổ sung do AI miễn phí soạn mỗi sáng · không tính vào lộ trình và thẻ ôn.</p>`;
    bindSay(box);
    $$('[data-k]', box).forEach(c => c.onchange = () => { const k = st.get('hoc-ai-known', {}); if (c.checked) k[c.dataset.k] = Date.now(); else delete k[c.dataset.k]; st.set('hoc-ai-known', k); });
    if (need(p) && tries < 5) setTimeout(() => { if (isAI() && TOOL === 'day') day(tries + 1); }, 15000);
  }

  function boot(){ addNav(); page(); }
  window.addEventListener('hashchange', () => { if (isAI()) setTimeout(page, 0); });
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();
