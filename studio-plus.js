/* Studio · tính năng thêm mới (12/2026) — nằm riêng trong file này, không sửa code có sẵn của Studio.
   1. ♪ NGHE: đọc to bài trong khung "đọc" (Hôm nay · Tạp chí · Góc nhìn) bằng giọng tiếng Việt của máy — nghe bằng một bên tai nghe khi đang làm.
   2. ✧ ĐỀ XUẤT: tab mới trong Letterboxd, cạnh watchlist. Xem mù: chỉ thấy khung hình, bảng màu, cỡ cảnh – góc máy, đạo diễn;
      chấm "muốn xem / bỏ qua" rồi mới hiện tên phim, bấm Letterboxd để thêm vào watchlist. Mỗi ngày 12 phim, hết là hết.
   3. ◷ EVENT (trong START): sự kiện Hà Nội trong những ngày về Phúc Yên; đánh dấu ngày về.
   Dữ liệu do bot GitHub Actions của anrevy-house soạn (không dùng AI). Phân tích góc máy dùng key Gemini miễn phí (nếu có, lưu trên máy này). */
(() => {
  'use strict';
  const DATA = '/anrevy-house/studio/data/';
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const esc = t => String(t == null ? '' : t).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const st = {
    get(k, d){ try { const v = JSON.parse(localStorage.getItem(k)); return v == null ? d : v; } catch (e) { return d; } },
    set(k, v){ try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} },
  };
  const vnDate = (d = new Date()) => new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Ho_Chi_Minh', year: 'numeric', month: '2-digit', day: '2-digit' }).format(d);
  const dm = s => { const [y, m, d] = String(s || '').split('-'); return d ? `${+d}/${+m}` : ''; };
  const dmy = s => { const [y, m, d] = String(s || '').split('-'); return d ? `${+d}/${+m}/${y}` : ''; };
  let toastT = 0;
  function toast(t){ const el = $('#toast'); if (!el) return; el.textContent = t; el.hidden = false; clearTimeout(toastT); toastT = setTimeout(() => { el.hidden = true; }, 3200); }
  async function getJSON(u){ try { const r = await fetch(u + (u.includes('?') ? '&' : '?') + 't=' + Math.floor(Date.now() / 6e4), { cache: 'no-store' }); return r.ok ? await r.json() : null; } catch (e) { return null; } }

  /* ---------- Gemini (key miễn phí, dùng chung với Phòng học) ---------- */
  const GEM = {
    key: () => st.get('gem-key', ''),
    models: ['gemini-flash-latest', 'gemini-2.5-flash', 'gemini-2.0-flash'],
    async ask(parts, json){
      const k = GEM.key(); if (!k) throw Object.assign(new Error('Chưa có key Gemini.'), { setup: true });
      let last;
      for (const m of [st.get('gem-model', '')].filter(Boolean).concat(GEM.models)){
        try {
          const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${m}:generateContent?key=${encodeURIComponent(k)}`, {
            method: 'POST', headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ contents: [{ role: 'user', parts }], generationConfig: Object.assign({ temperature: .4 }, json ? { responseMimeType: 'application/json' } : {}) }) });
          const j = await r.json();
          if (!r.ok){ last = new Error((j.error && j.error.message) || ('Gemini lỗi ' + r.status)); if (r.status === 404 || r.status === 400 && /model/i.test(last.message)) continue; throw last; }
          st.set('gem-model', m);
          const t = ((((j.candidates || [])[0] || {}).content || {}).parts || []).map(p => p.text || '').join('');
          return json ? JSON.parse(t.replace(/^```(?:json)?|```$/g, '').trim()) : t;
        } catch (e) { last = e; if (!/404|not found|model/i.test(e.message)) throw e; }
      }
      throw last || new Error('Gemini không trả lời.');
    },
  };
  async function blob64(url){
    const b = await (await fetch(url)).blob();
    return await new Promise((ok, no) => { const fr = new FileReader(); fr.onload = () => ok({ mime: b.type || 'image/jpeg', data: String(fr.result).split(',')[1] }); fr.onerror = no; fr.readAsDataURL(b); });
  }

  /* ---------- giao diện ---------- */
  const css = `
  .tts-bar{position:sticky;top:0;z-index:3;display:flex;flex-wrap:wrap;align-items:center;gap:6px;padding:7px 12px;background:#000;border-bottom:1px dashed var(--g-line);font:12px/1.3 var(--mono);color:var(--g-mid)}
  .tts-bar .btn{font-size:12px}
  .tts-bar select{background:#000;color:var(--g);border:1px solid var(--g-dim);font:12px var(--mono);padding:2px 4px;max-width:210px}
  .tts-bar .st{margin-left:auto;color:var(--g-dim)}
  .tts-on{outline:1px dashed var(--g-mid);outline-offset:3px;background:rgba(57,255,106,.06)}
  .tts-mini{display:none}
  .tasks .tts-task{color:var(--g)}

  #lbSug{flex:1;min-height:0;overflow:auto;scrollbar-color:var(--g-dim) #000;scrollbar-width:thin}
  .sg-head{display:flex;justify-content:space-between;gap:8px;padding:9px 12px 6px;font:12px/1.4 var(--mono);color:var(--g-mid);border-bottom:1px dashed var(--g-line)}
  .sg-head b{font-weight:600;color:var(--g)}
  .sg-card{padding:10px 12px 14px}
  .sg-frame{position:relative;background:#020a04;border:1px solid var(--g-line);cursor:zoom-in}
  .sg-frame img{display:block;width:100%;height:auto;aspect-ratio:16/9;object-fit:cover}
  .sg-more{display:flex;gap:4px;margin-top:4px}
  .sg-more img{flex:1;min-width:0;height:44px;object-fit:cover;border:1px solid var(--g-line);cursor:pointer;opacity:.75}
  .sg-more img.on{opacity:1;border-color:var(--g)}
  .sg-pal{display:flex;height:18px;margin-top:6px;border:1px solid var(--g-line)}
  .sg-pal i{display:block;height:100%}
  .sg-hex{display:flex;flex-wrap:wrap;gap:2px 8px;margin-top:3px;font:10.5px/1.3 var(--mono);color:var(--g-dim)}
  .sg-shot{margin-top:9px;padding:7px 9px;border:1px solid var(--g-line);font:12.5px/1.55 var(--mono);color:var(--g-hi)}
  .sg-shot dt{float:left;clear:left;width:76px;color:var(--g-mid)}
  .sg-shot dd{margin-left:80px}
  .sg-shot .wait{color:var(--g-mid)}
  .sg-meta{margin-top:8px;font:12.5px/1.6 var(--mono);color:var(--g-mid)}
  .sg-meta b{font-weight:600;color:var(--g)}
  .sg-act{display:flex;gap:8px;margin-top:12px}
  .sg-act .btn{flex:1;text-align:center;padding:8px 6px;font-size:13px}
  .sg-rev h3{margin-top:12px;font:600 17px/1.35 var(--mono);color:#fff}
  .sg-rev h3 small{font-weight:400;color:var(--g-mid)}
  .sg-rev .tag{margin-top:4px;font:italic 14px/1.5 'Literata',Georgia,serif;color:var(--g-hi)}
  .sg-rev p{margin-top:6px;font:12.5px/1.6 var(--mono);color:var(--g-mid)}
  .sg-rev .row{display:flex;flex-wrap:wrap;gap:8px;margin-top:10px}
  .sg-verdict{margin-top:10px;font:12px var(--mono);color:var(--amber)}
  .sg-done{padding:16px 12px;font:13px/1.7 var(--mono);color:var(--g-mid)}
  .sg-done b{color:var(--g)}
  .sg-list{list-style:none;margin-top:8px}
  .sg-list li{display:flex;align-items:center;gap:8px;padding:5px 0;border-bottom:1px solid #0b2a14}
  .sg-list li span{flex:1;min-width:0;color:var(--g-hi);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
  .sg-foot{padding:8px 12px 14px;font:11.5px/1.5 var(--mono);color:var(--g-dim)}
  .sg-foot button{color:var(--g-mid);text-decoration:underline}
  .sg-key{display:flex;gap:6px;margin-top:6px}
  .sg-key input{flex:1;min-width:0;background:#000;border:1px solid var(--g-dim);color:var(--g);padding:3px 6px;font:12px var(--mono)}
  .sg-big{position:fixed;inset:0;z-index:2000;background:rgba(0,0,0,.94);display:flex;align-items:center;justify-content:center;cursor:zoom-out}
  .sg-big img{max-width:96vw;max-height:92vh}

  #w-ev{z-index:23}
  #w-ev .ev-body{flex:1;min-height:0;overflow:auto;scrollbar-color:var(--g-dim) #000;scrollbar-width:thin}
  .ev-chips{display:flex;flex-wrap:wrap;gap:6px;padding:10px 12px 4px}
  .ev-chips button{padding:3px 9px;border:1px solid var(--g-dim);color:var(--g-mid);font:12px var(--mono)}
  .ev-chips button[aria-pressed="true"]{background:var(--g);color:#000;border-color:var(--g)}
  .ev-trip{margin:12px 12px 4px;padding:6px 10px;border-left:3px solid var(--amber);font:12.5px/1.4 var(--mono);color:var(--amber)}
  .ev-trip b{color:#fff;font-weight:600}
  .ev-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(210px,1fr));gap:12px;padding:8px 12px 14px}
  .ev-card{display:flex;flex-direction:column;border:1px solid var(--g-dim);background:#000;text-decoration:none;color:inherit;min-width:0}
  .ev-card:hover{border-color:var(--g)}
  .ev-card.hot{border-color:var(--amber);box-shadow:0 0 0 1px var(--amber)}
  .ev-card .im{aspect-ratio:3/2;background:#020a04 center/cover no-repeat;border-bottom:1px solid var(--g-line)}
  .ev-card .im.no{display:flex;align-items:center;justify-content:center;font:28px var(--vt);color:var(--g-dim)}
  .ev-card .tx{padding:8px 10px 10px;display:flex;flex-direction:column;gap:3px}
  .ev-card b{font:600 13.5px/1.35 var(--mono);color:#fff}
  .ev-card .d{font:12px/1.4 var(--mono);color:var(--amber)}
  .ev-card .v{font:11.5px/1.4 var(--mono);color:var(--g-mid)}
  .ev-card .k{align-self:flex-start;margin-top:4px;padding:1px 6px;border:1px solid var(--g-line);font:11px var(--mono);color:var(--g-mid)}
  .ev-card .x{align-self:flex-end;margin-top:-18px;font:11px var(--mono);color:var(--g-dim)}
  .ev-form{display:grid;grid-template-columns:repeat(auto-fill,minmax(180px,1fr));gap:8px 12px;padding:12px}
  .ev-form label{display:flex;flex-direction:column;gap:3px;font:11.5px var(--mono);color:var(--g-mid)}
  .ev-form input,.ev-form select{background:#000;border:1px solid var(--g-dim);color:var(--g);padding:5px 7px;font:13px var(--mono);color-scheme:dark}
  .ev-form .full{grid-column:1/-1}
  .ev-list{list-style:none;padding:0 12px}
  .ev-list li{display:flex;align-items:center;gap:10px;padding:8px 0;border-bottom:1px solid #0b2a14;font:13px var(--mono);color:var(--g-hi)}
  .ev-list li span{flex:1}
  .ev-list li.past{color:var(--g-dim)}
  .ev-note{padding:4px 12px 12px;font:12px/1.6 var(--mono);color:var(--g-mid)}
  .tasks .ev-task.on{background:var(--g);color:#000}
  #mbWrap{position:fixed;right:10px;top:50%;transform:translateY(-50%);z-index:990;display:flex;align-items:center;gap:8px;pointer-events:none}
  #mbWrap>*{pointer-events:auto}
  #mbub{position:relative;width:46px;height:46px;border-radius:50%;padding:0;color:var(--g-mid);background:#000;border:1px solid var(--g-dim);box-shadow:0 0 0 3px #000,0 0 14px rgba(57,255,106,.15);cursor:pointer;user-select:none}
  #mbub.on{color:var(--g);border-color:var(--g)}
  #mbub .disc{display:block;width:100%;height:100%}
  #mbub.spin .disc{animation:mbspin 3.2s linear infinite!important}
  @keyframes mbspin{to{transform:rotate(360deg)}}
  #mbub .mb-wait{position:absolute;inset:0;display:grid;place-items:center;color:var(--g-hi);font:16px var(--mono)}
  #mbMenu{display:flex;flex-direction:column;gap:6px}
  #mbMenu button{padding:6px 12px;background:#000;border:1px solid var(--g);color:var(--g);font:13px/1.2 var(--mono);white-space:nowrap}
  #mbMenu button:hover{background:var(--g);color:#000}
  body.locked #mbWrap{display:none}`;

  /* =================================================================== 1. ♪ NGHE ============ */
  const TTS = { on: false, paused: false, items: [], i: 0, key: '', voice: null, rate: st.get('tts-rate', 1.1) };
  const voices = () => (window.speechSynthesis ? speechSynthesis.getVoices() : []);
  function pickVoice(lang){
    const vs = voices().filter(v => v.lang && v.lang.toLowerCase().startsWith(lang));
    const want = st.get('tts-voice-' + lang, '');
    return vs.find(v => v.name === want) || vs.find(v => /natural|online|neural/i.test(v.name)) || vs.find(v => /google/i.test(v.name)) || vs[0] || null;
  }
  const isVi = t => (String(t).match(/[ăâđêôơưạảấầẩẫậắằẳẵặẹẻẽếềểễệỉịọỏốồổỗộớờởỡợụủứừửữựỳỵỷỹ]/gi) || []).length > String(t).length * 0.02;
  function chunks(text){
    const out = [];
    String(text).replace(/\s+/g, ' ').trim().split(/(?<=[.!?…。！？;:])\s+/).forEach(s => {
      while (s.length > 230){ const cut = s.lastIndexOf(', ', 220) > 80 ? s.lastIndexOf(', ', 220) + 1 : s.lastIndexOf(' ', 220); out.push(s.slice(0, cut)); s = s.slice(cut).trim(); }
      if (s) out.push(s);
    });
    return out;
  }
  function collect(art){
    const els = $$('h1, .rd-sum, h2, h3, p, li, blockquote', art).filter(el => !el.closest('.rd-meta, .rd-src, .fd-cr, .rd-x, .rd-unsure, .tts-bar') && !el.querySelector('p, li') && el.textContent.trim().length > 1);
    const items = [];
    els.forEach(el => chunks(el.textContent).forEach(t => items.push({ el, t })));
    return items;
  }
  function ttsBar(){
    const rd = $('#rdBody'); if (!rd) return;
    const art = $('.rd-art', rd); if (!art || $('.tts-bar', rd)) return;
    const bar = document.createElement('div'); bar.className = 'tts-bar';
    bar.innerHTML = `<button class="btn sm" type="button" data-t="play">▶ nghe</button><button class="btn sm" type="button" data-t="stop" hidden>■ dừng</button>
      <button class="btn sm" type="button" data-t="back" title="Lùi một câu" hidden>⟲</button><button class="btn sm" type="button" data-t="fwd" title="Bỏ qua một câu" hidden>⟳</button>
      <select data-t="rate" aria-label="Tốc độ đọc">${[.9, 1, 1.1, 1.25, 1.4, 1.6].map(r => `<option value="${r}" ${r == TTS.rate ? 'selected' : ''}>×${r}</option>`).join('')}</select>
      <select data-t="voice" aria-label="Giọng đọc"></select><span class="st"></span>`;
    rd.insertBefore(bar, rd.firstChild);
    fillVoices(bar);
    bar.addEventListener('click', e => { const b = e.target.closest('[data-t]'); if (!b || b.tagName === 'SELECT') return;
      const a = b.dataset.t;
      if (a === 'play'){ if (TTS.on && TTS.paused) resume(); else if (TTS.on) pause(); else start(); }
      else if (a === 'stop') stop(true);
      else if (a === 'back'){ TTS.i = Math.max(0, TTS.i - 2); speechSynthesis.cancel(); }
      else if (a === 'fwd'){ speechSynthesis.cancel(); }
    });
    $('[data-t="rate"]', bar).addEventListener('change', e => { TTS.rate = +e.target.value; st.set('tts-rate', TTS.rate); if (TTS.on && !TTS.paused){ TTS.i = Math.max(0, TTS.i - 1); speechSynthesis.cancel(); } });
    $('[data-t="voice"]', bar).addEventListener('change', e => { const l = curLang(); st.set('tts-voice-' + l, e.target.value); TTS.voice = pickVoice(l); if (TTS.on && !TTS.paused){ TTS.i = Math.max(0, TTS.i - 1); speechSynthesis.cancel(); } });
    paint();
  }
  function curLang(){ const art = $('#rdBody .rd-art'); return art && !isVi(art.textContent) && /^en/.test(art.getAttribute('lang') || '') ? 'en' : 'vi'; }
  function fillVoices(bar){
    const sel = $('[data-t="voice"]', bar || document); if (!sel) return;
    const l = curLang(), vs = voices().filter(v => v.lang && v.lang.toLowerCase().startsWith(l)), cur = pickVoice(l);
    sel.innerHTML = vs.length ? vs.map(v => `<option ${cur && v.name === cur.name ? 'selected' : ''}>${esc(v.name)}</option>`).join('') : `<option value="">(máy chưa có giọng ${l === 'vi' ? 'tiếng Việt' : 'tiếng Anh'})</option>`;
  }
  function paint(){
    const bar = $('#rdBody .tts-bar'); if (!bar) return;
    const playing = TTS.on && TTS.key === artKey();
    $('[data-t="play"]', bar).textContent = !playing ? '▶ nghe' : TTS.paused ? '▶ nghe tiếp' : '❚❚ tạm dừng';
    ['stop', 'back', 'fwd'].forEach(k => { $(`[data-t="${k}"]`, bar).hidden = !playing; });
    const s = $('.st', bar);
    if (s) s.textContent = playing ? `câu ${Math.min(TTS.i + 1, TTS.items.length)}/${TTS.items.length}` : (st.get('tts-pos', {})[artKey()] ? 'nghe tiếp từ chỗ dừng lần trước' : '');
    if (taskB){ taskB.hidden = !TTS.on; taskB.textContent = TTS.paused ? '▶ nghe tiếp' : '♪ đang đọc'; }
  }
  function artKey(){ const h = $('#rdBody .rd-art h1'); return h ? h.textContent.trim().slice(0, 120) : ''; }
  let taskB = null;
  function start(){
    if (!window.speechSynthesis){ toast('Trình duyệt này không có giọng đọc.'); return; }
    const art = $('#rdBody .rd-art'); if (!art) return;
    const l = curLang(); TTS.voice = pickVoice(l);
    if (!TTS.voice){ toast(l === 'vi' ? 'Máy chưa có giọng tiếng Việt — mở Studio bằng Microsoft Edge, hoặc cài giọng Tiếng Việt trong Windows (Settings → Time & language → Speech).' : 'Máy chưa có giọng tiếng Anh.'); return; }
    if (l === 'en' && $('#rdBody .rd-tr')) toast('Bài đang ở bản tiếng Anh — bấm VI ở góc trên để nghe bản tiếng Việt.');
    stop(false);
    TTS.items = collect(art); TTS.key = artKey();
    TTS.i = Math.min(st.get('tts-pos', {})[TTS.key] || 0, Math.max(0, TTS.items.length - 1));
    TTS.on = true; TTS.paused = false; TTS.lang = l;
    if (!taskB){
      taskB = document.createElement('button'); taskB.type = 'button'; taskB.className = 'tts-task';
      taskB.title = 'Bấm để tạm dừng / nghe tiếp';
      taskB.addEventListener('click', () => { if (TTS.paused) resume(); else pause(); });
      const t = $('#tasks'); if (t) t.appendChild(taskB);
    }
    next();
  }
  function next(){
    if (!TTS.on || TTS.paused) return;
    $$('.tts-on').forEach(e => e.classList.remove('tts-on'));
    if (TTS.i >= TTS.items.length){ const p = st.get('tts-pos', {}); delete p[TTS.key]; st.set('tts-pos', p); stop(false); toast('Đã đọc hết bài.'); return; }
    const it = TTS.items[TTS.i];
    if (it.el.isConnected) it.el.classList.add('tts-on');
    const u = new SpeechSynthesisUtterance(it.t);
    if (TTS.voice){ u.voice = TTS.voice; u.lang = TTS.voice.lang; } else u.lang = TTS.lang === 'en' ? 'en-US' : 'vi-VN';
    u.rate = TTS.rate;
    const me = TTS.i;
    u.onend = () => { if (!TTS.on || TTS.paused) return; if (TTS.i === me) TTS.i++; savePos(); next(); };
    u.onerror = e => { if (e.error === 'interrupted' || e.error === 'canceled'){ if (TTS.on && !TTS.paused){ if (TTS.i === me) TTS.i++; setTimeout(next, 30); } return; } TTS.i++; next(); };
    speechSynthesis.speak(u); paint();
  }
  function savePos(){ const p = st.get('tts-pos', {}); p[TTS.key] = TTS.i; const ks = Object.keys(p); if (ks.length > 40) delete p[ks[0]]; st.set('tts-pos', p); }
  function pause(){ if (!TTS.on) return; TTS.paused = true; savePos(); speechSynthesis.cancel(); paint(); }
  function resume(){ if (!TTS.on) return; TTS.paused = false; next(); }
  function stop(keep){ if (TTS.on && keep) savePos(); TTS.on = false; TTS.paused = false; if (window.speechSynthesis) speechSynthesis.cancel(); $$('.tts-on').forEach(e => e.classList.remove('tts-on')); paint(); }
  // Chrome đôi khi tự ngừng khi đọc lâu ở nền: nhắc nó chạy tiếp
  setInterval(() => { if (TTS.on && !TTS.paused && window.speechSynthesis && !speechSynthesis.speaking && !speechSynthesis.pending) next(); }, 4000);
  if (window.speechSynthesis) speechSynthesis.addEventListener('voiceschanged', () => fillVoices());

  function watchReader(){
    const rd = $('#rdBody'); if (!rd) return;
    new MutationObserver(() => {
      if ($('.rd-art', rd) && !$('.tts-bar', rd)){
        ttsBar();
        if (TTS.on && TTS.key !== artKey()){ /* bài khác: giữ bài đang đọc chạy tiếp */ }
      }
      paint();
    }).observe(rd, { childList: true, subtree: false });
  }

  /* =================================================================== 2. ✧ ĐỀ XUẤT ============ */
  const SG = { data: null, i: 0, on: false, dec: st.get('sg-dec', {}), shot: st.get('sg-shot', {}), more: {} };
  const saveDec = () => st.set('sg-dec', SG.dec);
  function sgSetup(){
    const w = $('#w-letterboxd'); if (!w || $('#lbSug')) return;
    const tabs = $('.tabs', w), body = $('#lbBody');
    const b = document.createElement('button'); b.type = 'button'; b.setAttribute('role', 'tab'); b.dataset.lbx = 'sug'; b.setAttribute('aria-selected', 'false');
    b.innerHTML = '✧ đề xuất <span id="sgN"></span>';
    tabs.appendChild(b);
    const panel = document.createElement('div'); panel.id = 'lbSug'; panel.hidden = true; panel.setAttribute('role', 'tabpanel');
    body.parentNode.insertBefore(panel, body.nextSibling);
    b.addEventListener('click', () => sgShow(true));
    $$('[data-lb]', tabs).forEach(x => x.addEventListener('click', () => sgShow(false)));
    const f = $('#lbForm'); if (f) f.addEventListener('submit', () => sgShow(false), true);
    // khi Studio tự vẽ lại tab cũ trong lúc đang xem đề xuất: giữ nguyên trạng thái tab đề xuất
    new MutationObserver(() => { if (SG.on) $$('[data-lb]', tabs).forEach(x => { if (x.getAttribute('aria-selected') !== 'false') x.setAttribute('aria-selected', 'false'); }); })
      .observe(tabs, { attributes: true, subtree: true, attributeFilter: ['aria-selected'] });
    sgLoad(false);
    if (st.get('sg-open', false)) sgShow(true);
  }
  function sgShow(on){
    SG.on = on; st.set('sg-open', on);
    const w = $('#w-letterboxd'), b = $('[data-lbx="sug"]', w);
    b.setAttribute('aria-selected', on);
    $('#lbSug').hidden = !on; $('#lbBody').hidden = on;
    if (on){ $$('[data-lb]', w).forEach(x => x.setAttribute('aria-selected', 'false')); sgLoad(true); }
    else { const t = st.get('lb-tab', 'watched'); const cur = $(`[data-lb="${t === 'watchlist' ? 'watchlist' : 'watched'}"]`, w); if (cur && !$$('[data-lb]', w).some(x => x.getAttribute('aria-selected') === 'true')) cur.setAttribute('aria-selected', 'true'); }
  }
  async function sgLoad(render){
    if (!SG.data || SG.data.date !== vnDate()){
      const d = await getJSON(DATA + 'films/suggest.json');
      if (d && Array.isArray(d.items)) SG.data = d;
    }
    const left = SG.data ? SG.data.items.filter(it => !SG.dec[it.s]).length : 0;
    const n = $('#sgN'); if (n) n.textContent = left ? left : '';
    if (render) sgRender();
  }
  const GENRE = { drama: 'chính kịch', comedy: 'hài', thriller: 'giật gân', horror: 'kinh dị', romance: 'lãng mạn', crime: 'hình sự', 'science-fiction': 'khoa học viễn tưởng', fantasy: 'giả tưởng', animation: 'hoạt hình', documentary: 'tài liệu', mystery: 'bí ẩn', history: 'lịch sử', war: 'chiến tranh', music: 'âm nhạc', adventure: 'phiêu lưu', action: 'hành động', family: 'gia đình', western: 'viễn Tây', 'tv-movie': 'phim truyền hình' };
  const cap = s => String(s || '').replace(/-/g, ' ').replace(/\b\w/g, c => c.toUpperCase());
  function sgRender(){
    const p = $('#lbSug'); if (!p || !SG.on) return;
    const d = SG.data;
    if (!d || !d.items.length){ p.innerHTML = '<p class="note">◌ chưa có bộ đề xuất. Bot chọn 12 phim mới mỗi sáng khoảng 6h — chưa xem, chưa có trong watchlist.</p>' + sgFoot(); sgBindFoot(); return; }
    const items = d.items, todo = items.filter(it => !SG.dec[it.s]);
    if (SG.cur && !items.some(it => it.s === SG.cur)) SG.cur = null;
    const it = SG.cur ? items.find(x => x.s === SG.cur) : todo[0];
    if (!it){
      const liked = items.filter(x => SG.dec[x.s] === 'y');
      p.innerHTML = `<div class="sg-done"><b>✓ hết 12 khung hình của hôm nay.</b><br>Sáng mai có bộ mới — Studio không có “kéo mãi không hết”.
        ${liked.length ? `<br><br>♥ hôm nay bạn muốn xem ${liked.length} phim (bấm để thêm vào watchlist):<ul class="sg-list">${liked.map(x => `<li><span>${esc(x.t)} (${esc(x.y)})</span><a class="btn sm" href="https://letterboxd.com/film/${esc(x.s)}/" target="_blank" rel="noopener">letterboxd ↗</a></li>`).join('')}</ul>` : ''}
        ${sgPicked()}</div>` + sgFoot();
      sgBindFoot(); return;
    }
    const dec = SG.dec[it.s], n = items.indexOf(it) + 1;
    const shots = [DATA + it.img].concat(it.more || []);
    const sel = SG.more[it.s] || 0;
    const pal = (it.pal || []).filter(c => c[1] >= .02);
    p.innerHTML = `<div class="sg-head"><b>✧ xem mù · khung ${n}/${items.length}</b><span>còn ${todo.length} · ${esc(dmy(d.date))}</span></div>
      <div class="sg-card">
        <div class="sg-frame" id="sgFrame" title="Bấm để xem lớn"><img src="${esc(shots[sel])}" alt="Khung hình phim (ẩn tên)" ${sel ? 'referrerpolicy="no-referrer"' : ''}></div>
        ${shots.length > 1 ? `<div class="sg-more">${shots.map((u, i) => `<img src="${esc(u)}" data-m="${i}" class="${i === sel ? 'on' : ''}" alt="Khung hình ${i + 1}" loading="lazy" referrerpolicy="no-referrer">`).join('')}</div>` : ''}
        ${pal.length ? `<div class="sg-pal" title="Bảng màu của khung hình">${pal.map(c => `<i style="background:${esc(c[0])};width:${(c[1] * 100).toFixed(1)}%"></i>`).join('')}</div><div class="sg-hex">${pal.map(c => `<span>${esc(c[0])} ${Math.round(c[1] * 100)}%</span>`).join('')}</div>` : ''}
        <dl class="sg-shot" id="sgShot">${shotHTML(it)}</dl>
        <div class="sg-meta">đạo diễn: <b>${esc((it.dir || []).join(', ') || '—')}</b>${(it.dop || []).length ? `<br>quay phim: <b>${esc(it.dop.join(', '))}</b>` : ''}<br>${esc([(it.genres || []).map(g => GENRE[g] || g).join(' · '), (it.country || []).map(cap).join(', '), it.min ? it.min + ' phút' : ''].filter(Boolean).join(' · '))}</div>
        ${dec ? `<div class="sg-rev">
            <p class="sg-verdict">${dec === 'y' ? '♥ bạn chấm: muốn xem' : '✕ bạn chấm: bỏ qua'}</p>
            <h3>${esc(it.t)} <small>(${esc(it.y)})</small></h3>${it.tag ? `<p class="tag">${esc(it.tag)}</p>` : ''}
            ${it.desc ? `<p>${esc(it.desc)}</p>` : ''}${it.avg ? `<p>điểm trung bình Letterboxd: ${it.avg.toFixed(2)}/5</p>` : ''}
            <div class="row"><a class="btn solid" href="https://letterboxd.com/film/${esc(it.s)}/" target="_blank" rel="noopener">＋ letterboxd ↗</a>
              <a class="btn" href="https://www.youtube.com/results?search_query=${encodeURIComponent(it.t + ' ' + it.y + ' trailer')}" target="_blank" rel="noopener">▶ trailer ↗</a>
              <button class="btn" type="button" id="sgNext">tiếp →</button></div></div>`
        : `<div class="sg-act"><button class="btn" type="button" data-d="n" title="Phím ←">✕ bỏ qua</button><button class="btn solid" type="button" data-d="y" title="Phím →">♥ muốn xem</button></div>`}
      </div>` + sgFoot();
    $('#sgFrame').addEventListener('click', () => { const o = document.createElement('div'); o.className = 'sg-big'; o.innerHTML = `<img src="${esc(shots[sel])}" alt="" referrerpolicy="no-referrer">`; o.addEventListener('click', () => o.remove()); document.body.appendChild(o); });
    $$('.sg-more img', p).forEach(im => im.addEventListener('click', () => { SG.more[it.s] = +im.dataset.m; SG.cur = it.s; sgRender(); }));
    $$('[data-d]', p).forEach(b => b.addEventListener('click', () => sgDecide(it, b.dataset.d)));
    const nx = $('#sgNext'); if (nx) nx.addEventListener('click', () => { SG.cur = null; sgRender(); $('#lbSug').scrollTop = 0; });
    sgBindFoot();
    if (!SG.shot[it.s] && GEM.key()) analyse(it);
  }
  function sgPicked(){
    const all = st.get('sg-liked', []);
    return all.length ? `<br><details><summary>♥ mọi phim từng chọn “muốn xem” (${all.length})</summary><ul class="sg-list">${all.slice().reverse().map(x => `<li><span>${esc(x.t)} (${esc(x.y)})</span><a class="btn sm" href="https://letterboxd.com/film/${esc(x.s)}/" target="_blank" rel="noopener">↗</a></li>`).join('')}</ul></details>` : '';
  }
  function sgDecide(it, d){
    SG.dec[it.s] = d; SG.cur = it.s; saveDec();
    if (d === 'y'){ const l = st.get('sg-liked', []); if (!l.some(x => x.s === it.s)){ l.push({ s: it.s, t: it.t, y: it.y, d: vnDate() }); st.set('sg-liked', l.slice(-300)); } }
    // dọn quyết định của các bộ cũ
    const keep = new Set((SG.data.items || []).map(x => x.s)); Object.keys(SG.dec).forEach(k => { if (!keep.has(k) && Object.keys(SG.dec).length > 200) delete SG.dec[k]; }); saveDec();
    sgLoad(false); sgRender();
  }
  function shotHTML(it){
    const a = SG.shot[it.s];
    if (a && a.co) return `<dt>cỡ cảnh</dt><dd>${esc(a.co)}</dd><dt>góc máy</dt><dd>${esc(a.goc)}</dd>${a.anh ? `<dt>ánh sáng</dt><dd>${esc(a.anh)}</dd>` : ''}${a.bo ? `<dt>bố cục</dt><dd>${esc(a.bo)}</dd>` : ''}${a.cam ? `<dt>cảm giác</dt><dd>${esc(a.cam)}</dd>` : ''}`;
    if (a && a.err) return `<span class="wait">✕ ${esc(a.err)} <button type="button" class="btn sm" data-re="1">thử lại</button></span>`;
    if (!GEM.key()) return '<span class="wait">cỡ cảnh · góc máy: thêm key Gemini miễn phí ở cuối khung để máy tự phân tích.</span>';
    return '<span class="wait">◌ đang nhìn khung hình…</span>';
  }
  async function analyse(it){
    if (SG.busy === it.s) return; SG.busy = it.s;
    try {
      const img = await blob64(DATA + it.img);
      const r = await GEM.ask([{ inline_data: { mime_type: img.mime, data: img.data } }, { text:
        'Bạn là nhà quay phim. Nhìn khung hình phim này (không đoán tên phim, không nhắc tên phim) và trả lời JSON tiếng Việt, mỗi trường ngắn gọn (tối đa 12 từ): ' +
        '{"co":"cỡ cảnh (toàn cảnh / trung cảnh / cận cảnh / đặc tả…)","goc":"góc máy (ngang tầm mắt / góc thấp / góc cao / từ trên xuống / nghiêng…)","anh":"ánh sáng (tông, nguồn sáng, tương phản)","bo":"bố cục (đối xứng, một phần ba, khung trong khung, khoảng trống…)","cam":"cảm giác khung hình gợi ra"}' }], true);
      SG.shot[it.s] = { co: r.co || '—', goc: r.goc || '—', anh: r.anh || '', bo: r.bo || '', cam: r.cam || '' };
    } catch (e) { SG.shot[it.s] = { err: e.message.slice(0, 120) }; if (e.setup) delete SG.shot[it.s]; }
    SG.busy = null;
    const ks = Object.keys(SG.shot); ks.slice(0, Math.max(0, ks.length - 80)).forEach(k => delete SG.shot[k]);
    st.set('sg-shot', Object.fromEntries(Object.entries(SG.shot).filter(([, v]) => v.co)));
    const box = $('#sgShot'); if (box && SG.on){ const cur = SG.cur ? SG.data.items.find(x => x.s === SG.cur) : SG.data.items.find(x => !SG.dec[x.s]); if (cur && cur.s === it.s){ box.innerHTML = shotHTML(it); bindRe(it); } }
  }
  function bindRe(it){ const b = $('#sgShot [data-re]'); if (b) b.addEventListener('click', () => { delete SG.shot[it.s]; $('#sgShot').innerHTML = shotHTML(it); analyse(it); }); }
  function sgFoot(){
    const k = GEM.key();
    return `<div class="sg-foot">${esc((SG.data && SG.data.credit) || 'Khung hình & thông tin: Letterboxd')} · phím ← bỏ qua, → muốn xem
      <br><button type="button" id="sgKeyT">${k ? '⚙ key Gemini: đã có' : '⚙ thêm key Gemini (miễn phí) để phân tích cỡ cảnh, góc máy'}</button>
      <div class="sg-key" id="sgKeyBox" hidden><input id="sgKey" type="password" placeholder="dán key từ aistudio.google.com/apikey" value="${esc(k)}" autocomplete="off" spellcheck="false"><button class="btn sm" type="button" id="sgKeyS">lưu</button></div>
      <span>Key lưu trên máy này, dùng chung với Phòng thi trong trang Học.</span></div>`;
  }
  function sgBindFoot(){
    const t = $('#sgKeyT'); if (!t) return;
    t.addEventListener('click', () => { const b = $('#sgKeyBox'); b.hidden = !b.hidden; if (!b.hidden) $('#sgKey').focus(); });
    $('#sgKeyS').addEventListener('click', () => { st.set('gem-key', $('#sgKey').value.trim()); toast($('#sgKey').value.trim() ? 'Đã lưu key Gemini trên máy này.' : 'Đã xoá key.'); sgRender(); });
  }
  addEventListener('keydown', e => {
    if (!SG.on || !SG.data || e.target.closest('input, textarea, select') || e.ctrlKey || e.metaKey || e.altKey) return;
    const w = $('#w-letterboxd'); if (!w || w.hidden) return;
    const it = SG.cur ? SG.data.items.find(x => x.s === SG.cur) : SG.data.items.find(x => !SG.dec[x.s]); if (!it) return;
    if (!SG.dec[it.s] && (e.key === 'ArrowLeft' || e.key === 'ArrowRight')){ e.preventDefault(); sgDecide(it, e.key === 'ArrowRight' ? 'y' : 'n'); }
    else if (SG.dec[it.s] && (e.key === 'ArrowRight' || e.key === 'Enter')){ e.preventDefault(); SG.cur = null; sgRender(); }
  });

  /* =================================================================== 3. ◷ EVENT ============ */
  const EV_TOPIC = 'anrevy-house-9q2/trips/v1';
  const EV_BROKERS = ['wss://broker.emqx.io:8084/mqtt', 'wss://broker.hivemq.com:8884/mqtt', 'wss://test.mosquitto.org:8081/mqtt'];
  const EV_CATS = ['triển lãm', 'hoà nhạc', 'kịch & múa', 'hội thảo · talkshow', 'phim & ảnh', 'workshop', 'lễ hội', 'khác'];
  const EV = { data: null, tab: 'ev', cat: st.get('ev-cat', ''), trips: st.get('ev-trips', []) };
  let EW = null, evTask = null;
  function evBuild(){
    const desk = $('#desk'), menu = $('#menu'); if (!desk || !menu || $('#w-ev')) return;
    const w = document.createElement('section');
    w.className = 'win app'; w.id = 'w-ev'; w.hidden = true; w.setAttribute('aria-label', 'Event');
    w.innerHTML = `<div class="tb"><span class="t">◷ event <i>— Hà Nội · những ngày về Phúc Yên</i></span><span class="r" id="evUpd"></span><button type="button" data-ev="hide" aria-label="Ẩn khung Event">_</button><button type="button" data-ev="full" aria-label="Mở rộng toàn màn hình" aria-pressed="false">⛶</button></div>
      <div class="tabs" role="tablist" aria-label="Event"><button type="button" role="tab" data-et="ev" aria-selected="true">◷ sự kiện</button><button type="button" role="tab" data-et="trip" aria-selected="false">⌂ ngày về</button></div>
      <div class="ev-body" id="evBody"></div>`;
    desk.appendChild(w); EW = w;
    const mb = document.createElement('button'); mb.type = 'button'; mb.setAttribute('role', 'menuitem'); mb.textContent = '◷ Event';
    const after = $('#aiMenuBtn', menu) || menu.querySelector('[data-app="today"]');
    if (after && after.nextSibling) menu.insertBefore(mb, after.nextSibling); else menu.appendChild(mb);
    mb.addEventListener('click', () => { evOpen(); menu.hidden = true; const sb = $('#start'); if (sb) sb.setAttribute('aria-expanded', 'false'); });
    $('[data-ev="hide"]', w).addEventListener('click', e => { e.stopPropagation(); evHide(); });
    $('[data-ev="full"]', w).addEventListener('click', e => { e.stopPropagation(); const on = !w.classList.contains('full'); w.classList.toggle('full', on); e.currentTarget.textContent = on ? '▭' : '⛶'; e.currentTarget.setAttribute('aria-pressed', on); evFront(); });
    $$('[data-et]', w).forEach(b => b.addEventListener('click', () => { EV.tab = b.dataset.et; $$('[data-et]', w).forEach(x => x.setAttribute('aria-selected', x === b)); evRender(); }));
    w.addEventListener('pointerdown', () => evFront());
    $('#desk').addEventListener('pointerdown', e => { const o = e.target.closest('.win'); if (!o || o === w) return; if (evTask) evTask.classList.remove('on'); setTimeout(() => { const zo = parseInt(getComputedStyle(o).zIndex, 10) || 0, zw = parseInt(w.style.zIndex, 10) || 0; if (zo <= zw) o.style.zIndex = zw + 1; }, 0); }, true);
    // cửa sổ khác được mở từ START / thanh tác vụ → nổi lên trên khung Event
    new MutationObserver(ms => ms.forEach(m => { const o = m.target; if (o === w || !o.classList.contains('front') || w.hidden) return; const zo = parseInt(getComputedStyle(o).zIndex, 10) || 0, zw = parseInt(w.style.zIndex, 10) || 0; if (zo <= zw) o.style.zIndex = zw + 1; if (evTask) evTask.classList.remove('on'); }))
      .observe($('#desk'), { attributes: true, subtree: true, attributeFilter: ['class'] });
    const bar = $('.tb', w); bar.style.cursor = 'move';
    bar.addEventListener('pointerdown', e => {
      if (innerWidth < 900 || e.target.closest('button') || w.classList.contains('full')) return;
      const r = w.getBoundingClientRect(), dx = e.clientX - r.left, dy = e.clientY - r.top;
      w.style.width = r.width + 'px'; w.style.height = r.height + 'px'; w.style.right = 'auto'; w.style.bottom = 'auto';
      bar.setPointerCapture(e.pointerId);
      const mv = ev => { w.style.left = Math.max(0, Math.min(innerWidth - 120, ev.clientX - dx)) + 'px'; w.style.top = Math.max(0, Math.min(innerHeight - 80, ev.clientY - dy)) + 'px'; };
      const up = () => { bar.removeEventListener('pointermove', mv); bar.removeEventListener('pointerup', up); };
      bar.addEventListener('pointermove', mv); bar.addEventListener('pointerup', up);
    });
  }
  function evFront(){ let m = 20; $$('#desk .win').forEach(x => { if (x !== EW){ const z = parseInt(getComputedStyle(x).zIndex, 10); if (z > m && z < 900) m = z; } }); EW.style.zIndex = m + 1; if (evTask) evTask.classList.add('on'); }
  async function evOpen(){
    EW.hidden = false; evFront();
    if (!evTask){ evTask = document.createElement('button'); evTask.type = 'button'; evTask.className = 'ev-task'; evTask.textContent = '◷ event'; evTask.addEventListener('click', () => { if (EW.hidden) evOpen(); else evHide(); }); $('#tasks').appendChild(evTask); }
    evTask.classList.remove('min');
    evRender();
    const d = await getJSON(DATA + 'events.json'); if (d) { EV.data = d; evRender(); }
  }
  function evHide(){ if (EW.classList.contains('full')) EW.classList.remove('full'); EW.hidden = true; if (evTask){ evTask.classList.add('min'); evTask.classList.remove('on'); } }
  // ngày về: lịch trên máy này + lịch bot đã nhận (máy khác đánh dấu cũng thấy)
  const allTrips = () => { const m = {}; EV.trips.concat((EV.data && EV.data.trips) || []).forEach(t => { if (t && t.from && !m[t.from]) m[t.from] = { from: t.from, to: t.to || t.from }; }); return Object.values(m); };
  const inTrip = (a, b) => allTrips().some(t => a <= t.to && (b || a) >= t.from);
  function evRender(){
    const body = $('#evBody'); if (!body) return;
    const upd = $('#evUpd'); if (upd) upd.textContent = EV.data && EV.data.updated ? 'bot: ' + dm(EV.data.updated.slice(0, 10)) + ' ' + EV.data.updated.slice(11, 16) : '';
    const today = vnDate();
    if (EV.tab === 'trip'){
      if (!EV.trips.length && allTrips().length){ EV.trips = allTrips(); st.set('ev-trips', EV.trips); }
      const ts = EV.trips.slice().sort((a, b) => a.from.localeCompare(b.from));
      body.innerHTML = `<p class="ev-note">Đánh dấu ngày về trước 1–2 tuần. Bot chỉ tải lịch sự kiện khi có chuyến về trong 14 ngày tới (3 lần/ngày, không dùng AI) và chỉ giữ sự kiện rơi đúng vào những ngày đó.</p>
        <div class="ev-form"><label>về từ ngày<input type="date" id="tpA" min="${today}"></label><label>đến hết ngày<input type="date" id="tpB" min="${today}"></label><label>&nbsp;<button class="btn solid" type="button" id="tpAdd">＋ thêm chuyến về</button></label></div>
        <ul class="ev-list">${ts.map(t => `<li class="${t.to < today ? 'past' : ''}"><span>⌂ ${esc(dmy(t.from))}${t.to !== t.from ? ' → ' + esc(dmy(t.to)) : ''}${t.to < today ? ' · đã qua' : t.from <= today ? ' · đang ở nhà' : ''}</span><button class="btn sm" type="button" data-rm="${esc(t.from)}">xoá</button></li>`).join('') || '<li><span>Chưa có chuyến về nào.</span></li>'}</ul>
        <p class="ev-note" id="tpMsg"></p>`;
      $('#tpA').addEventListener('change', e => { const b = $('#tpB'); if (!b.value || b.value < e.target.value) b.value = e.target.value; b.min = e.target.value; });
      $('#tpAdd').addEventListener('click', () => {
        const a = $('#tpA').value, b = $('#tpB').value || a; if (!a){ toast('Chọn ngày về trước đã.'); return; }
        EV.trips = EV.trips.filter(t => t.from !== a).concat({ from: a, to: b < a ? a : b }); tripSave();
      });
      $$('[data-rm]', body).forEach(x => x.addEventListener('click', () => { EV.trips = EV.trips.filter(t => t.from !== x.dataset.rm); tripSave(); }));
      return;
    }
    // ◷ sự kiện
    const bot = (EV.data && EV.data.items || []).filter(e => e.to >= today);
    let all = bot.sort((a, b) => (a.from < today ? today : a.from).localeCompare(b.from < today ? today : b.from) || (a.time || '').localeCompare(b.time || ''));
    const cats = EV_CATS.filter(c => all.some(e => (e.cat || 'khác') === c));
    if (EV.cat && !cats.includes(EV.cat)) EV.cat = '';
    const show = all.filter(e => !EV.cat || (e.cat || 'khác') === EV.cat);
    const ups = allTrips().filter(t => t.to >= today).sort((a, b) => a.from.localeCompare(b.from));
    const card = e => { const hot = inTrip(e.from, e.to); const tag = e.url ? 'a' : 'div';
      return `<${tag} class="ev-card ${hot ? 'hot' : ''}" ${e.url ? `href="${esc(e.url)}" target="_blank" rel="noopener"` : ''}>
        ${e.img ? `<span class="im" style="background-image:url('${esc(e.img)}')"></span>` : `<span class="im no">◷</span>`}
        <span class="tx"><b>${esc(e.t)}</b><span class="d">${esc(dm(e.from))}${e.to && e.to !== e.from ? ' → ' + esc(dm(e.to)) : ''}${e.time ? ' · ' + esc(e.time) : ''}</span>${e.venue ? `<span class="v">${esc(e.venue)}</span>` : ''}
        <span class="k">${esc(e.cat || 'khác')}</span></span></${tag}>`; };
    let html = '';
    if (!ups.length) html += `<p class="ev-note">Chưa đánh dấu chuyến về nào — vào tab <b>⌂ ngày về</b> để thêm. Bot chỉ tìm sự kiện cho những ngày bạn ở Hà Nội / Phúc Yên.</p>`;
    if (cats.length > 1) html += `<div class="ev-chips"><button type="button" data-c="" aria-pressed="${!EV.cat}">tất cả (${all.length})</button>${cats.map(c => `<button type="button" data-c="${esc(c)}" aria-pressed="${EV.cat === c}">${esc(c)}</button>`).join('')}</div>`;
    if (ups.length){
      ups.forEach(t => {
        const inT = show.filter(e => e.from <= t.to && e.to >= t.from);
        html += `<p class="ev-trip">⌂ chuyến về <b>${esc(dmy(t.from))}${t.to !== t.from ? ' → ' + esc(dmy(t.to)) : ''}</b> · ${inT.length ? inT.length + ' sự kiện' : 'bot chưa tìm thấy sự kiện (hoặc chưa tới lúc tải — 14 ngày trước ngày về)'}</p>`;
        if (inT.length) html += `<div class="ev-grid">${inT.map(card).join('')}</div>`;
      });
    }
    const other = show.filter(e => !inTrip(e.from, e.to));
    if (other.length) html += `<p class="ev-trip" style="border-color:var(--g-dim);color:var(--g-mid)">ngoài những ngày về</p><div class="ev-grid">${other.map(card).join('')}</div>`;
    if (ups.length && !show.length && !EV.data) html += '<p class="ev-note">◌ đang tải…</p>';
    html += `<p class="ev-note">Nguồn tự động: Hanoi Grapevine (tổng hợp triển lãm, hoà nhạc, kịch, talk… ở Hà Nội).</p>`;
    body.innerHTML = html;
    $$('[data-c]', body).forEach(b => b.addEventListener('click', () => { EV.cat = b.dataset.c; st.set('ev-cat', EV.cat); evRender(); }));
  }
  function tripSave(){
    const today = vnDate();
    EV.trips = EV.trips.filter(t => t.to >= vnDate(new Date(Date.now() - 60 * 864e5))).sort((a, b) => a.from.localeCompare(b.from));
    st.set('ev-trips', EV.trips); st.set('ev-trips-changed', Date.now()); evRender();
    const msg = $('#tpMsg'); if (msg) msg.textContent = '◌ đang gửi lịch ngày về cho bot…';
    publishTrips().then(n => { const m = $('#tpMsg'); if (m) m.textContent = n ? `✓ đã gửi cho bot (${n}/3 máy chủ). ${EV.trips.some(t => t.to >= today && t.from <= vnDate(new Date(Date.now() + 14 * 864e5))) ? 'Lần chạy tới (khoảng 6h, 12h hoặc 18h) bot sẽ tìm sự kiện.' : ''}` : '✕ chưa gửi được (mạng?) — lịch vẫn lưu trên máy này, mở lại tab này để gửi lại.'; });
  }
  async function mqttLib(){
    if (window.mqtt) return window.mqtt;
    await new Promise((ok, no) => { const s = document.createElement('script'); s.src = 'https://cdn.jsdelivr.net/npm/mqtt@5.10.1/dist/mqtt.min.js'; s.onload = ok; s.onerror = no; document.head.appendChild(s); });
    return window.mqtt;
  }
  async function publishTrips(){
    let lib; try { lib = await mqttLib(); } catch (e) { return 0; }
    const payload = JSON.stringify({ trips: EV.trips.map(t => ({ from: t.from, to: t.to })), at: Date.now() });
    const one = url => new Promise(ok => {
      let done = false; const fin = v => { if (done) return; done = true; try { c.end(true); } catch (e) {} ok(v); };
      const c = lib.connect(url, { clientId: 'studio-ev-' + Math.random().toString(36).slice(2, 10), connectTimeout: 8000, reconnectPeriod: 0, clean: true });
      c.on('connect', () => c.publish(EV_TOPIC, payload, { qos: 1, retain: true }, err => fin(!err)));
      c.on('error', () => fin(false));
      setTimeout(() => fin(false), 12000);
    });
    const r = await Promise.all(EV_BROKERS.map(one));
    const n = r.filter(Boolean).length;
    if (n) st.set('ev-trips-sent', Date.now());
    return n;
  }
  // lịch đổi mà chưa gửi được → gửi lại khi mở Studio
  function resendIfNeeded(){ const sent = st.get('ev-trips-sent', 0), ch = st.get('ev-trips-changed', 0); if (EV.trips.length && (!sent || sent < ch)) publishTrips(); }


  /* =================================================================== 4. ♪ BONG BÓNG NHẠC ============
     Bong bóng nhỏ bên phải màn hình. Bấm đúp → 2 lựa chọn: Tập trung (lofi / piano / jazz, máy tự chọn 1 thể loại)
     và Freedom (mọi đất nước, mọi thể loại, mọi thời kỳ). Bấm 1 lần → dừng / phát tiếp. Muốn chuyển bài: vào khung Spotify.
     Dùng chung đăng nhập Spotify (Premium) của khung Spotify; phát trên trình phát "Anrevy Studio" trong trang. */
  const MB = { on: false, playing: false, mode: '', genre: '', uris: [], dev: '', busy: false };
  const FOCUS = {
    lofi: ['genre:"lo-fi beats"', 'genre:"lo-fi"', 'genre:chillhop', 'genre:"lo-fi jazz"', 'genre:"chillhop"'],
    piano: ['genre:"neo-classical"', 'genre:"neoclassical"', 'genre:"classical piano"', 'genre:"compositional ambient"', 'genre:"modern classical"'],
    jazz: ['genre:"cool jazz"', 'genre:"jazz piano"', 'genre:bebop', 'genre:"hard bop"', 'genre:"modal jazz"', 'genre:jazz'],
  };
  const WORLD = ['afrobeat', 'highlife', 'soukous', 'mbalax', 'bossa nova', 'samba', 'mpb', 'tango', 'cumbia', 'salsa', 'bolero', 'son cubano', 'fado', 'flamenco', 'rebetiko',
    'chanson', 'french pop', 'italian pop', 'schlager', 'krautrock', 'nordic folk', 'celtic', 'russian rock', 'turkish pop', 'arabesk', 'rai', 'qawwali', 'bollywood', 'carnatic',
    'thai pop', 'v-pop', 'bolero viet', 'cantopop', 'mandopop', 'c-pop', 'k-pop', 'k-indie', 'j-pop', 'city pop', 'enka', 'shibuya-kei', 'indonesian pop', 'opm', 'gamelan',
    'reggae', 'dancehall', 'calypso', 'blues', 'soul', 'funk', 'motown', 'disco', 'rock', 'punk', 'post-punk', 'shoegaze', 'dream pop', 'indie folk', 'country', 'bluegrass',
    'hip hop', 'trip hop', 'house', 'techno', 'ambient', 'classical', 'baroque', 'opera', 'gospel', 'swing', 'big band', 'grunge', 'metal', 'psychedelic rock', 'synthpop', 'new wave',
    'singer-songwriter', 'latin jazz', 'ethio-jazz', 'mande', 'gnawa', 'klezmer', 'balkan brass', 'polka', 'tropicalia', 'nueva cancion', 'chamber pop', 'art pop', 'r&b'];
  const RND = 'abcdefghijklmnopqrstuvwxyzáéíóúñçøåäöüあいうかきさしたなはまやらわ가나다라마바사아자하абвгдежзиклмнопрстуأبتجدرسعفقلمنهوي中国人心爱月风花天'.split('');
  const pick = a => a[Math.floor(Math.random() * a.length)];
  const shuf = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  async function spSearch(q, offset){
    const SPI = window.STUDIO_SP;
    const r = await SPI.api(`/search?type=track&limit=10&offset=${offset}&market=from_token&q=${encodeURIComponent(q)}`);
    return ((r && r.tracks && r.tracks.items) || []).filter(t => t && t.uri && t.is_playable !== false);
  }
  async function gather(mode, want){
    const out = new Map(); let tries = 0;
    while (out.size < want && tries < 14){
      tries++;
      let q, off;
      if (mode === 'focus'){ q = pick(FOCUS[MB.genre]); off = Math.floor(Math.random() * (tries < 4 ? 200 : 60)); }
      else {
        const y = 1940 + Math.floor(Math.random() * 87), span = pick([0, 2, 5, 9]);
        const yr = ` year:${y}-${Math.min(2026, y + span)}`;
        q = Math.random() < .6 ? `genre:"${pick(WORLD)}"${Math.random() < .5 ? yr : ''}` : `${pick(RND)}${yr}`;
        off = Math.floor(Math.random() * 120);
      }
      try {
        let got = await spSearch(q, off);
        if (!got.length && off) got = await spSearch(q, 0);
        shuf(got).slice(0, mode === 'focus' ? 6 : 2).forEach(t => { if (!out.has(t.uri)) out.set(t.uri, t); });   // Freedom: ít bài mỗi lượt cho thật đa dạng
      } catch (e) { if (/chưa kết nối|401|403|premium/i.test(e.message)) throw e; }
    }
    return shuf([...out.keys()]);
  }
  async function mbDevice(){
    const SPI = window.STUDIO_SP;
    if (SPI.dev()) return SPI.dev();
    const d = await SPI.api('/me/player/devices').catch(() => null);
    const ds = (d && d.devices) || [];
    const x = ds.find(v => v.name === 'Anrevy Studio') || ds.find(v => v.is_active) || ds.find(v => v.type === 'Computer') || ds[0];
    return x ? x.id : '';
  }
  async function mbStart(mode){
    const SPI = window.STUDIO_SP;
    if (!SPI || !SPI.connected()){ toast('Bong bóng nhạc dùng tài khoản Spotify Premium: mở khung Spotify → kết nối tài khoản một lần.'); return; }
    if (MB.busy) return; MB.busy = true;
    MB.mode = mode; MB.genre = mode === 'focus' ? pick(Object.keys(FOCUS)) : '';
    mbPaint('◌');
    try {
      const uris = await gather(mode, mode === 'focus' ? 40 : 36);
      if (!uris.length) throw new Error('Spotify chưa trả bài nào, thử lại nhé.');
      const dev = await mbDevice();
      if (!dev) throw new Error('Chưa có trình phát: mở khung Spotify một lần để trình phát trong Studio sẵn sàng.');
      await SPI.api('/me/player/play?device_id=' + encodeURIComponent(dev), { method: 'PUT', body: { uris } });
      MB.uris = uris; MB.dev = dev; MB.on = true; MB.playing = true;
      toast(mode === 'focus' ? `♪ Tập trung · ${MB.genre}` : '♪ Freedom · mọi đất nước, mọi thể loại, mọi thời kỳ');
    } catch (e) { toast('Bong bóng nhạc: ' + e.message); }
    MB.busy = false; mbPaint();
  }
  async function mbToggle(){
    const SPI = window.STUDIO_SP;
    if (!MB.on){ mbMenu(true); return; }
    try {
      if (MB.playing){ await SPI.api('/me/player/pause' + (MB.dev ? '?device_id=' + encodeURIComponent(MB.dev) : ''), { method: 'PUT' }); MB.playing = false; }
      else { await SPI.api('/me/player/play' + (MB.dev ? '?device_id=' + encodeURIComponent(MB.dev) : ''), { method: 'PUT' }); MB.playing = true; }
    } catch (e) { toast('Bong bóng nhạc: ' + e.message); }
    mbPaint();
  }
  // đồng bộ khi chuyển / dừng bài trong khung Spotify; gần hết danh sách thì tự thêm bài cùng kiểu
  setInterval(async () => {
    const SPI = window.STUDIO_SP; if (!MB.on || !SPI || document.hidden) return;
    try {
      const st = await SPI.api('/me/player');
      if (!st || !st.item){ return; }
      const ours = MB.uris.indexOf(st.item.uri);
      if (ours < 0 && st.item.uri){ MB.on = MB.playing = false; mbPaint(); return; }        // đã phát thứ khác trong khung Spotify
      if (MB.playing !== !!st.is_playing){ MB.playing = !!st.is_playing; mbPaint(); }
      if (ours >= MB.uris.length - 3 && !MB.busy){
        MB.busy = true;
        const more = (await gather(MB.mode, 12)).filter(u => !MB.uris.includes(u));
        for (const u of more){ await SPI.api('/me/player/queue?uri=' + encodeURIComponent(u) + (MB.dev ? '&device_id=' + encodeURIComponent(MB.dev) : ''), { method: 'POST' }).catch(() => {}); MB.uris.push(u); }
        MB.busy = false;
      }
    } catch (e) { MB.busy = false; }
  }, 20000);

  function mbPaint(wait){
    const b = $('#mbub'); if (!b) return;
    b.classList.toggle('spin', MB.on && MB.playing);
    b.classList.toggle('on', MB.on);
    const lab = MB.on ? (MB.mode === 'focus' ? 'tập trung · ' + MB.genre : 'freedom') + (MB.playing ? '' : ' · đang dừng') : 'nhạc';
    b.title = wait ? 'đang tìm bài…' : `${lab} — bấm 1 lần: ${MB.on ? (MB.playing ? 'dừng' : 'phát tiếp') : 'chọn kiểu nhạc'} · bấm đúp: Tập trung / Freedom`;
    $('.mb-wait', b).hidden = !wait;
  }
  function mbMenu(open){ const m = $('#mbMenu'); if (m) m.hidden = !open; }
  function mbBuild(){
    if ($('#mbub') || !$('#desk')) return;
    const wrap = document.createElement('div'); wrap.id = 'mbWrap';
    wrap.innerHTML = `<div id="mbMenu" hidden><button type="button" data-mb="focus">◎ Tập trung</button><button type="button" data-mb="free">✦ Freedom</button></div>
      <button type="button" id="mbub" aria-label="Bong bóng nhạc"><svg class="disc" viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="20" r="18" fill="#031a0a" stroke="currentColor" stroke-width="1.5"/><circle cx="20" cy="20" r="12" fill="none" stroke="currentColor" stroke-width=".6" opacity=".5"/><circle cx="20" cy="20" r="8.5" fill="none" stroke="currentColor" stroke-width=".6" opacity=".4"/><path d="M20 2a18 18 0 0 1 16 10" fill="none" stroke="currentColor" stroke-width="2.2"/><circle cx="20" cy="20" r="4.5" fill="currentColor"/><circle cx="20" cy="20" r="1.4" fill="#000"/></svg><span class="mb-wait" hidden>◌</span></button>`;
    $('#desk').appendChild(wrap);
    const b = $('#mbub'); let t = 0;
    b.addEventListener('click', () => { clearTimeout(t); t = setTimeout(() => { if (!$('#mbMenu').hidden){ mbMenu(false); return; } mbToggle(); }, 260); });
    b.addEventListener('dblclick', e => { e.preventDefault(); clearTimeout(t); mbMenu($('#mbMenu').hidden); });
    $$('[data-mb]', wrap).forEach(x => x.addEventListener('click', () => { mbMenu(false); mbStart(x.dataset.mb === 'focus' ? 'focus' : 'free'); }));
    document.addEventListener('pointerdown', e => { if (!e.target.closest('#mbWrap')) mbMenu(false); });
    mbPaint();
  }

  /* ---------- khởi động ---------- */
  function boot(){
    if (!$('#desk')) return;
    const s = document.createElement('style'); s.textContent = css; document.head.appendChild(s);
    watchReader(); sgSetup(); evBuild(); mbBuild();
    setInterval(() => { if (SG.data && SG.data.date !== vnDate()) sgLoad(SG.on); }, 15 * 6e4);
    setTimeout(resendIfNeeded, 8000);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
  window.STUDIO_GEM = GEM;
})();
