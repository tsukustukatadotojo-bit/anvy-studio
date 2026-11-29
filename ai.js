/* Studio · ✦ HỎI AI — tính năng thêm mới, nằm riêng trong file này.
   Không sửa, không đọc, không ghi đè bất kỳ phần nào có sẵn của Studio (tin nhắn, hôm nay, bài đọc, thành ngữ…).
   Gọi nhiều AI miễn phí qua máy chủ trung gian Google Apps Script (key nằm ở đó, không nằm ở trang này).
   • ✦ hỏi: hỏi đáp · tin tức (đọc báo RSS, có nguồn) · tra cứu (Wikipedia, có nguồn) · thời tiết · tỷ giá
   • ◈ kiến thức thêm: 5 mẩu kiến thức · hôm nay trong lịch sử · tin nổi bật · từ vựng & ngữ pháp bổ sung (Trung, TOEIC)
   • ⚙ AI: nhập địa chỉ máy chủ + mã AI, xem AI nào đang chạy, còn bao nhiêu lượt */
(() => {
  'use strict';
  const AI_URL = '';   // có thể dán sẵn địa chỉ Web App vào đây; để trống thì nhập trong ⚙ AI (lưu trên máy này)

  const $ = (s, r = document) => r.querySelector(s);
  const esc = t => String(t == null ? '' : t).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const st = {
    get(k, d){ try { const v = JSON.parse(localStorage.getItem(k)); return v == null ? d : v; } catch (e) { return d; } },
    set(k, v){ try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} },
    del(k){ try { localStorage.removeItem(k); } catch (e) {} },
  };
  const cfg = () => ({ url: st.get('ai-url', '') || AI_URL, code: st.get('ai-code', '') });
  const vnDate = (d = new Date()) => new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Ho_Chi_Minh', year: 'numeric', month: '2-digit', day: '2-digit' }).format(d);
  const dAdd = (s, n) => new Date(Date.parse(s + 'T00:00:00Z') + n * 864e5).toISOString().slice(0, 10);

  async function api(body, ms = 70000){
    const c = cfg();
    if (!c.url || !c.code) throw Object.assign(new Error('Chưa cài máy chủ AI — mở ⚙ AI để nhập địa chỉ và mã.'), { setup: true });
    const ac = new AbortController(), t = setTimeout(() => ac.abort(), ms);
    try {
      const r = await fetch(c.url, { method: 'POST', body: JSON.stringify(Object.assign({}, body, { code: c.code })), signal: ac.signal, redirect: 'follow' });
      const j = await r.json();
      if (!j.ok) throw Object.assign(new Error(j.msg || j.err || 'Lỗi máy chủ AI'), { code: j.err });
      return j;
    } catch (e) {
      if (e.name === 'AbortError') throw new Error('AI trả lời quá lâu, thử lại nhé.');
      if (e instanceof TypeError) throw new Error('Không kết nối được máy chủ AI (kiểm tra mạng hoặc địa chỉ trong ⚙ AI).');
      throw e;
    } finally { clearTimeout(t); }
  }

  /* ---------- giao diện: kiểu chữ & màu giống Studio ---------- */
  const css = `
  #w-ai{z-index:24}
  #w-ai .ai-body{display:flex;flex-direction:column;flex:1;min-height:0}
  #w-ai .ai-log{flex:1;min-height:0;overflow:auto;padding:10px 12px 14px;scrollbar-color:var(--g-dim) #000;scrollbar-width:thin}
  #w-ai .ai-m{margin:0 0 12px;font:13px/1.6 var(--mono);color:var(--g)}
  #w-ai .ai-m.me{margin-left:18%;padding:7px 10px;border:1px solid var(--g-dim);background:var(--g-bg);color:var(--g-hi);white-space:pre-wrap;word-break:break-word}
  #w-ai .ai-m.ai{padding:2px 0 0 10px;border-left:2px solid var(--g-mid)}
  #w-ai .ai-m.err{color:var(--red);border-left-color:var(--red)}
  #w-ai .ai-m.ai p{margin:0 0 7px}
  #w-ai .ai-m.ai ul{margin:0 0 7px 18px}
  #w-ai .ai-m.ai b{color:var(--g-hi);font-weight:600}
  #w-ai .ai-m a{color:var(--amber);text-decoration:none}
  #w-ai .ai-m a:hover{text-decoration:underline}
  #w-ai .ai-meta{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin-top:4px;font:11.5px/1.4 var(--mono);color:var(--g-dim)}
  #w-ai .ai-meta button{color:var(--g-mid);border:1px solid var(--g-line);padding:0 6px;font:11.5px/18px var(--mono)}
  #w-ai .ai-meta button:hover{color:var(--g);border-color:var(--g-dim)}
  #w-ai .ai-src{margin:5px 0 0;padding:6px 8px;border:1px dashed var(--g-line);font:12px/1.5 var(--mono);list-style:none}
  #w-ai .ai-src li{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
  #w-ai .ai-src small{color:var(--g-dim)}
  #w-ai .ai-wait{color:var(--g-mid);font:13px/1.6 var(--mono)}
  #w-ai .ai-wait::after{content:'▍';animation:aiBlink 1s steps(1) infinite}
  @keyframes aiBlink{50%{opacity:0}}
  #w-ai .ai-form{flex:none;border-top:1px solid var(--g-dim);padding:7px 8px 8px;background:#000}
  #w-ai .ai-modes{display:flex;flex-wrap:wrap;gap:6px;margin-bottom:6px;align-items:center}
  #w-ai .ai-modes button{height:22px;padding:0 8px;border:1px solid var(--g-line);color:var(--g-mid);font:12px/20px var(--mono)}
  #w-ai .ai-modes button[aria-pressed="true"]{background:var(--g);border-color:var(--g);color:#000}
  #w-ai .ai-modes select{height:22px;margin-left:auto;background:#000;color:var(--g-mid);border:1px solid var(--g-line);font:12px var(--mono);border-radius:0}
  #w-ai .ai-row{display:flex;gap:6px;align-items:flex-end}
  #w-ai textarea{flex:1;min-width:0;min-height:34px;max-height:140px;resize:none;padding:7px 8px;background:#000;border:1px solid var(--g-dim);color:var(--g-hi);font:13px/1.45 var(--mono);border-radius:0;outline:none}
  #w-ai textarea:focus{border-color:var(--g)}
  #w-ai .ai-row .btn{height:34px}
  #w-ai .ai-empty{padding:6px 2px;font:13px/1.6 var(--mono);color:var(--g-mid)}
  #w-ai .ai-empty .chip{display:inline-block;max-width:none;margin:6px 6px 0 0;cursor:pointer}
  #w-ai .ai-pad{padding:12px 14px 18px;font:13px/1.6 var(--mono);color:var(--g)}
  #w-ai .ai-sec{display:flex;justify-content:space-between;align-items:baseline;gap:10px;margin:16px 0 8px;padding-bottom:5px;border-bottom:1px dashed var(--g-line);font:12px/1.4 var(--mono);color:var(--g-mid)}
  #w-ai .ai-sec:first-child{margin-top:0}
  #w-ai .ai-sec b{font:600 13px/1.3 var(--mono);color:var(--g)}
  #w-ai .ai-card{margin:0 0 12px;padding:9px 11px;border:1px solid var(--g-line)}
  #w-ai .ai-card h4{margin:0 0 5px;font:600 13.5px/1.4 var(--mono);color:var(--g-hi)}
  #w-ai .ai-card .f{font:11.5px/1.3 var(--mono);color:var(--amber);letter-spacing:.04em}
  #w-ai .ai-card p{margin:0 0 6px;color:var(--g)}
  #w-ai .ai-card .w{color:var(--g-mid);font-size:12.5px}
  #w-ai .ai-list{list-style:none;margin:0;padding:0}
  #w-ai .ai-list li{padding:5px 0;border-bottom:1px solid #0b2a14}
  #w-ai .ai-list .y{display:inline-block;min-width:46px;color:var(--amber)}
  #w-ai .ai-list small{color:var(--g-dim)}
  #w-ai table.ai-words{width:100%;border-collapse:collapse;font:12.5px/1.45 var(--mono)}
  #w-ai .ai-words td{padding:5px 6px 5px 0;border-bottom:1px solid #0b2a14;vertical-align:top}
  #w-ai .ai-words .h{font-size:17px;color:var(--g-hi);white-space:nowrap}
  #w-ai .ai-words .py{color:var(--amber);white-space:nowrap}
  #w-ai .ai-words .ex{color:var(--g-mid);font-size:12px}
  #w-ai .ai-words button{color:var(--g-mid);font:13px var(--mono)}
  #w-ai .ai-note{font:11.5px/1.5 var(--mono);color:var(--g-dim)}
  #w-ai .ai-nav{display:flex;align-items:center;gap:8px;margin-bottom:12px}
  #w-ai .ai-nav .grow{flex:1;color:var(--g-mid);font-size:12px}
  #w-ai .ai-set label{display:block;margin:10px 0 4px;color:var(--g-mid);font-size:12px}
  #w-ai .ai-set input{width:100%;height:30px;padding:0 8px;background:#000;border:1px solid var(--g-dim);color:var(--g-hi);font:13px var(--mono);border-radius:0;outline:none}
  #w-ai .ai-set input:focus{border-color:var(--g)}
  #w-ai .ai-prov{width:100%;border-collapse:collapse;margin-top:8px;font:12px/1.4 var(--mono)}
  #w-ai .ai-prov td{padding:5px 6px 5px 0;border-bottom:1px solid #0b2a14;vertical-align:top}
  #w-ai .ai-prov .ok{color:var(--g)} #w-ai .ai-prov .no{color:var(--g-dim)} #w-ai .ai-prov .warn{color:var(--amber)}
  #w-ai .ai-prov small{color:var(--g-dim);word-break:break-all}
  .tasks .ai-task.on{background:var(--g);color:#000}
  @media (max-width:899px){ #w-ai .ai-m.me{margin-left:8%} }`;

  function build(){
    const desk = $('#desk'), tasks = $('#tasks'), menu = $('#menu');
    if (!desk || !tasks || !menu || $('#w-ai')) return;
    const s = document.createElement('style'); s.textContent = css; document.head.appendChild(s);

    const w = document.createElement('section');
    w.className = 'win app'; w.id = 'w-ai'; w.hidden = true; w.setAttribute('aria-label', 'Hỏi AI');
    w.innerHTML = `
      <div class="tb"><span class="t">✦ hỏi ai <i>— nhiều AI miễn phí</i></span><span class="r" id="aiSt"></span><button type="button" data-ai="hide" aria-label="Ẩn khung hỏi AI">_</button><button type="button" data-ai="full" aria-label="Mở rộng toàn màn hình" aria-pressed="false">⛶</button></div>
      <div class="tabs" role="tablist" aria-label="Hỏi AI"><button type="button" role="tab" aria-selected="true" data-at="ask">✦ hỏi</button><button type="button" role="tab" aria-selected="false" data-at="day">◈ kiến thức thêm</button><button type="button" role="tab" aria-selected="false" data-at="set">⚙ AI</button></div>
      <div class="ai-body">
        <div class="ai-log" id="aiLog" aria-live="polite"></div>
        <form class="ai-form" id="aiForm" autocomplete="off">
          <div class="ai-modes" id="aiModes">
            <button type="button" data-m="auto">tự động</button><button type="button" data-m="chat">hỏi đáp</button><button type="button" data-m="news">tin tức</button><button type="button" data-m="lookup">tra cứu</button>
            <select id="aiPick" aria-label="Chọn AI"><option value="">AI: tự chia lượt</option></select>
          </div>
          <div class="ai-row"><label class="sr" for="aiIn">Câu hỏi</label><textarea id="aiIn" rows="1" placeholder="Hỏi gì cũng được… (Enter để gửi, Shift+Enter xuống dòng)" enterkeyhint="send"></textarea><button type="submit" class="btn solid" id="aiGo">gửi</button></div>
        </form>
      </div>`;
    desk.appendChild(w);

    const mb = document.createElement('button');
    mb.type = 'button'; mb.setAttribute('role', 'menuitem'); mb.id = 'aiMenuBtn'; mb.textContent = '✦ hỏi AI · tin tức · kiến thức thêm';
    const after = menu.querySelector('[data-app="chat"]');
    if (after && after.nextSibling) menu.insertBefore(mb, after.nextSibling); else menu.appendChild(mb);
    mb.addEventListener('click', () => { open(); menu.hidden = true; const sb = $('#start'); if (sb) sb.setAttribute('aria-expanded', 'false'); });

    wire(w, tasks);
  }

  /* ---------- cửa sổ: mở / ẩn / kéo / phóng to — tự quản, không đụng code cửa sổ có sẵn ---------- */
  let W, taskB;
  const narrow = () => innerWidth < 900;
  function topZ(){ let m = 20; document.querySelectorAll('#desk .win').forEach(x => { if (x !== W){ const z = parseInt(getComputedStyle(x).zIndex, 10); if (z > m && z < 900) m = z; } }); return m; }
  function front(){ W.style.zIndex = topZ() + 1; W.classList.add('front'); document.querySelectorAll('#desk .win.front').forEach(x => { if (x !== W) x.classList.remove('front'); }); if (taskB) taskB.classList.add('on'); }
  function open(tab){
    if (!W) return;
    W.hidden = false; front();
    if (!taskB){
      taskB = document.createElement('button'); taskB.type = 'button'; taskB.className = 'ai-task'; taskB.textContent = '✦ hỏi ai';
      taskB.addEventListener('click', () => { if (W.hidden || !W.classList.contains('front')) open(); else hide(); });
      $('#tasks').appendChild(taskB);
    }
    taskB.classList.remove('min');
    if (!open.done){ open.done = true; loadStatus(true); }
    if (tab) setTab(tab); else render();
    if (TAB === 'ask' && !narrow()) setTimeout(() => $('#aiIn').focus({ preventScroll: true }), 30);
  }
  function hide(){ if (W.classList.contains('full')) setFull(false); W.hidden = true; W.classList.remove('front'); if (taskB){ taskB.classList.add('min'); taskB.classList.remove('on'); } }
  function setFull(on){
    W.classList.toggle('full', on);
    const b = W.querySelector('[data-ai="full"]'); b.setAttribute('aria-pressed', on); b.textContent = on ? '▭' : '⛶'; b.setAttribute('aria-label', on ? 'Thu nhỏ' : 'Mở rộng toàn màn hình');
    if (on) front();
  }

  function wire(w, tasks){
    W = w;
    w.querySelector('[data-ai="hide"]').addEventListener('click', e => { e.stopPropagation(); hide(); });
    w.querySelector('[data-ai="full"]').addEventListener('click', e => { e.stopPropagation(); setFull(!w.classList.contains('full')); });
    w.addEventListener('pointerdown', () => { if (!w.classList.contains('front')) front(); });
    // bấm vào cửa sổ khác → cửa sổ đó nổi lên trên khung AI
    $('#desk').addEventListener('pointerdown', e => {
      const o = e.target.closest('.win'); if (!o || o === w) return;
      if (taskB) taskB.classList.remove('on');
      setTimeout(() => { const zo = parseInt(getComputedStyle(o).zIndex, 10) || 0, zw = parseInt(w.style.zIndex, 10) || 0; if (zo <= zw) o.style.zIndex = zw + 1; w.classList.remove('front'); }, 0);
    }, true);
    const bar = w.querySelector('.tb');
    bar.style.cursor = 'move';
    bar.addEventListener('pointerdown', e => {
      if (narrow() || e.target.closest('button') || w.classList.contains('full')) return;
      const r = w.getBoundingClientRect(), dx = e.clientX - r.left, dy = e.clientY - r.top;
      w.style.width = r.width + 'px'; w.style.height = r.height + 'px'; w.style.right = 'auto'; w.style.bottom = 'auto';
      bar.setPointerCapture(e.pointerId);
      const mv = ev => { w.style.left = Math.max(0, Math.min(innerWidth - 120, ev.clientX - dx)) + 'px'; w.style.top = Math.max(0, Math.min(innerHeight - 80, ev.clientY - dy)) + 'px'; };
      const up = () => { bar.removeEventListener('pointermove', mv); bar.removeEventListener('pointerup', up); };
      bar.addEventListener('pointermove', mv); bar.addEventListener('pointerup', up);
    });
    w.querySelectorAll('[data-at]').forEach(b => b.addEventListener('click', () => setTab(b.dataset.at)));
    w.querySelectorAll('[data-m]').forEach(b => b.addEventListener('click', () => { MODE = b.dataset.m; st.set('ai-mode', MODE); paintModes(); $('#aiIn').focus(); }));
    $('#aiPick').addEventListener('change', e => st.set('ai-pick', e.target.value));
    const inp = $('#aiIn');
    inp.addEventListener('input', () => { inp.style.height = 'auto'; inp.style.height = Math.min(140, inp.scrollHeight) + 'px'; });
    inp.addEventListener('keydown', e => { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing){ e.preventDefault(); send(); } });
    $('#aiForm').addEventListener('submit', e => { e.preventDefault(); send(); });
    paintModes();
  }

  let TAB = 'ask', MODE = st.get('ai-mode', 'auto'), BUSY = false, STATUS = null;
  function setTab(t){
    TAB = t;
    W.querySelectorAll('[data-at]').forEach(b => b.setAttribute('aria-selected', b.dataset.at === t));
    $('#aiForm').hidden = t !== 'ask';
    render();
  }
  function render(){ if (TAB === 'ask') renderAsk(); else if (TAB === 'day') renderDay(); else renderSet(); }
  function paintModes(){ W.querySelectorAll('[data-m]').forEach(b => b.setAttribute('aria-pressed', b.dataset.m === MODE)); }

  /* ================= ✦ HỎI ================= */
  const MODE_NAME = { chat: 'hỏi đáp', news: 'tin tức', lookup: 'tra cứu', auto: 'tự động' };
  let HIST = st.get('ai-hist', []);
  if (!Array.isArray(HIST)) HIST = [];
  const saveHist = () => { HIST = HIST.slice(-60); st.set('ai-hist', HIST); };

  function md(t, src){
    const lines = esc(t).replace(/\*\*([^*\n]+)\*\*/g, '<b>$1</b>').replace(/`([^`\n]+)`/g, '<b>$1</b>')
      .replace(/^#{1,4}\s*(.+)$/gm, '<b>$1</b>')
      .replace(/\[(\d{1,2})\]/g, (m, n) => { const s = src && src[n - 1]; return s ? `<a href="${esc(s.u)}" target="_blank" rel="noopener noreferrer" title="${esc(s.t)}">[${n}]</a>` : m; })
      .split('\n');
    let html = '', ul = false;
    lines.forEach(l => {
      const m = /^\s*(?:[-*•]|\d+[.)])\s+(.*)$/.exec(l);
      if (m){ if (!ul){ html += '<ul>'; ul = true; } html += `<li>${m[1]}</li>`; }
      else { if (ul){ html += '</ul>'; ul = false; } if (l.trim()) html += `<p>${l}</p>`; }
    });
    return html + (ul ? '</ul>' : '');
  }

  function renderAsk(){
    const log = $('#aiLog');
    if (!HIST.length){
      log.innerHTML = `<div class="ai-empty">Hỏi trực tiếp ở đây thay vì mở Gemini hay web AI khác. Studio tự chia lượt miễn phí cho nhiều AI, AI nào hết lượt thì tự chuyển AI khác.<br>
        <b>tin tức</b> đọc báo mới (VnExpress, Tuổi Trẻ, BBC…) rồi mới trả lời, có link nguồn · <b>tra cứu</b> đọc Wikipedia trước · hỏi <b>thời tiết</b>, <b>tỷ giá</b> sẽ lấy số thật.<br>
        ${['Tin chính hôm nay có gì?', 'Thời tiết 3 ngày tới thế nào?', 'Tỷ giá USD, CNY hôm nay', 'Giải thích lạm phát cho dễ hiểu', 'Khổng Tử là ai?'].map(q => `<span class="chip" data-q="${esc(q)}">${esc(q)}</span>`).join('')}</div>`;
      log.querySelectorAll('[data-q]').forEach(c => c.addEventListener('click', () => { $('#aiIn').value = c.dataset.q; send(); }));
    } else {
      log.innerHTML = HIST.map((m, i) => m.r === 'me'
        ? `<div class="ai-m me">${esc(m.t)}</div>`
        : `<div class="ai-m ai${m.err ? ' err' : ''}">${m.err ? esc(m.t) : md(m.t, m.src)}
            ${m.src && m.src.length ? `<details><summary class="ai-meta" style="cursor:pointer">nguồn (${m.src.length})</summary><ol class="ai-src">${m.src.map((s, k) => `<li>[${k + 1}] <a href="${esc(s.u)}" target="_blank" rel="noopener noreferrer">${esc(s.t)}</a>${s.s ? ` <small>· ${esc(s.s)}${s.d ? ' ' + esc(s.d) : ''}</small>` : ''}</li>`).join('')}</ol></details>` : ''}
            <div class="ai-meta">${m.by ? `<span>${esc(m.by.name)} · ${esc(m.by.model)}</span>` : ''}${m.mode ? `<span>${esc(MODE_NAME[m.mode] || m.mode)}</span>` : ''}
              ${m.err ? `<button type="button" data-retry="${i}">thử lại</button>` : `<button type="button" data-copy="${i}">chép</button><button type="button" data-other="${i}">↻ hỏi AI khác</button>`}</div></div>`).join('')
        + (BUSY ? '<div class="ai-wait">đang hỏi AI</div>' : '')
        + `<div class="ai-meta" style="justify-content:flex-end"><button type="button" id="aiClear">xoá cuộc trò chuyện</button></div>`;
      log.querySelectorAll('[data-copy]').forEach(b => b.addEventListener('click', () => { navigator.clipboard && navigator.clipboard.writeText(HIST[b.dataset.copy].t).then(() => { b.textContent = '✓ đã chép'; }, () => {}); }));
      log.querySelectorAll('[data-other]').forEach(b => b.addEventListener('click', () => askAgain(+b.dataset.other, true)));
      log.querySelectorAll('[data-retry]').forEach(b => b.addEventListener('click', () => askAgain(+b.dataset.retry, false)));
      const cl = $('#aiClear'); if (cl) cl.addEventListener('click', () => { if (BUSY) return; HIST = []; saveHist(); renderAsk(); });
    }
    log.scrollTop = log.scrollHeight;
  }

  function prevQuestion(i){ for (let k = i - 1; k >= 0; k--) if (HIST[k].r === 'me') return HIST[k]; return null; }
  function askAgain(i, other){
    const q = prevQuestion(i); if (!q || BUSY) return;
    let ai = '';
    if (other && STATUS){
      const ready = STATUS.providers.filter(p => p.on && p.state === 'sẵn sàng').map(p => p.id), cur = HIST[i].by && HIST[i].by.id;
      ai = ready.find(id => id !== cur) || '';
      if (!ai){ toastAI('Chưa có AI nào khác sẵn sàng.'); return; }
    }
    HIST.splice(i, 1); saveHist();
    run(q.t, q.mode || MODE, ai, HIST.indexOf(q));
  }
  function send(){
    const inp = $('#aiIn'), q = inp.value.trim(); if (!q || BUSY) return;
    inp.value = ''; inp.style.height = 'auto';
    HIST.push({ r: 'me', t: q, mode: MODE, at: Date.now() }); saveHist();
    run(q, MODE, $('#aiPick').value || '', HIST.length - 1);
  }
  async function run(q, mode, ai, qi){
    BUSY = true; renderAsk(); $('#aiGo').disabled = true;
    const history = HIST.slice(Math.max(0, qi - 8), qi).filter(m => !m.err).map(m => ({ r: m.r, t: m.t }));
    let msg;
    try {
      const j = await api({ a: 'ask', q, mode, ai, history });
      msg = { r: 'ai', t: j.text, mode: j.mode, by: j.by, src: j.sources || [], at: Date.now() };
    } catch (e) {
      msg = { r: 'ai', err: true, t: e.message, at: Date.now() };
      if (e.setup) setTimeout(() => setTab('set'), 1200);
    }
    HIST.splice(qi + 1, 0, msg); saveHist();
    BUSY = false; $('#aiGo').disabled = false;
    if (TAB === 'ask') renderAsk();
    loadStatus();
  }

  /* ================= ◈ KIẾN THỨC THÊM ================= */
  let DAY = vnDate(), DAYTRY = {};
  const packKey = d => 'ai-day-' + d;
  const PARTS = ['facts', 'history', 'news', 'zh', 'en'];
  const complete = p => p && PARTS.every(k => p[k]);
  function cleanOld(){ try { Object.keys(localStorage).filter(k => /^ai-day-\d{4}-\d{2}-\d{2}$/.test(k)).sort().slice(0, -30).forEach(k => localStorage.removeItem(k)); } catch (e) {} }

  async function loadDay(d, force){
    const have = st.get(packKey(d), null);
    if (have && complete(have) && !force) return have;
    const tries = DAYTRY[d] = (DAYTRY[d] || 0) + 1;
    if (tries > 6 && !force) return have;
    try {
      const j = await api({ a: 'daily', date: d }, 90000);
      const p = Object.assign({}, have || {}, j.pack);
      st.set(packKey(d), p); cleanOld();
      return p;
    } catch (e) { if (have) return have; throw e; }
  }

  async function renderDay(){
    const log = $('#aiLog'), d = DAY, today = vnDate();
    const cached = st.get(packKey(d), null);
    const nav = `<div class="ai-nav"><button type="button" class="btn sm" id="aiPrev">‹ hôm trước</button><span class="grow">${d.split('-').reverse().join('/')}${d === today ? ' · hôm nay' : ''}</span>${d < today ? '<button type="button" class="btn sm" id="aiNext">hôm sau ›</button>' : ''}</div>`;
    const paint = (p, note) => {
      if (TAB !== 'day' || DAY !== d) return;
      log.innerHTML = `<div class="ai-pad">${nav}${p ? dayHTML(p) : ''}${note ? `<p class="ai-wait">${esc(note)}</p>` : ''}
        <p class="ai-note" style="margin-top:14px">Phần này là bổ sung, do các AI miễn phí soạn mỗi sáng — không thay bài đọc, thành ngữ hay lộ trình học đang có. Mẩu kiến thức có nút kiểm tra để tự đối chiếu.</p></div>`;
      $('#aiPrev').onclick = () => { DAY = dAdd(DAY, -1); renderDay(); };
      const nx = $('#aiNext'); if (nx) nx.onclick = () => { DAY = dAdd(DAY, 1); renderDay(); };
      log.querySelectorAll('[data-ex]').forEach(b => b.addEventListener('click', () => { const r = b.closest('tr').nextElementSibling; r.hidden = !r.hidden; b.textContent = r.hidden ? '▸' : '▾'; }));
      log.querySelectorAll('[data-say]').forEach(b => b.addEventListener('click', () => say(b.dataset.say, b.dataset.lang)));
    };
    paint(cached, complete(cached) ? '' : 'đang lấy nội dung…');
    if (complete(cached)) return;
    try {
      const p = await loadDay(d);
      paint(p, complete(p) ? '' : (d === today ? 'các AI đang soạn phần còn lại, tự cập nhật sau ít giây…' : 'ngày này không còn đủ nội dung trên máy chủ.'));
      if (!complete(p) && d === today && (DAYTRY[d] || 0) <= 6) setTimeout(() => { if (TAB === 'day' && DAY === d && !W.hidden) renderDay(); }, 15000);
    } catch (e) { paint(cached, e.message); }
  }

  function dayHTML(p){
    let h = '';
    if (p.facts && p.facts.items){
      h += `<div class="ai-sec"><b>◈ 5 mẩu kiến thức</b><span>${esc(p.facts.by || '')}</span></div>` + p.facts.items.map(it => `<div class="ai-card"><div class="f">${esc(it.field)}</div><h4>${esc(it.title)}</h4><p>${esc(it.body)}</p>${it.why ? `<p class="w">→ ${esc(it.why)}</p>` : ''}${it.check ? `<a class="ai-note" href="${esc(it.check)}" target="_blank" rel="noopener noreferrer">kiểm tra trên Wikipedia ↗</a>` : ''}</div>`).join('');
    }
    if (p.history && p.history.items){
      h += `<div class="ai-sec"><b>◷ hôm nay trong lịch sử</b><span>Wikipedia</span></div><ul class="ai-list">` + p.history.items.map(e => `<li><span class="y">${esc(e.year)}</span> ${esc(e.vi || e.text)}${e.url ? ` <a href="${esc(e.url)}" target="_blank" rel="noopener noreferrer">↗</a>` : ''}</li>`).join('') + '</ul>';
    }
    if (p.news && p.news.items){
      h += `<div class="ai-sec"><b>▤ tin nổi bật sáng nay</b><span>RSS báo</span></div><ul class="ai-list">` + p.news.items.map(n => `<li><a href="${esc(n.u)}" target="_blank" rel="noopener noreferrer">${esc(n.t)}</a> <small>· ${esc(n.s)}${n.d ? ' ' + esc(n.d) : ''}</small></li>`).join('') + '</ul>';
    }
    if (p.zh && p.zh.words){
      const z = p.zh;
      h += `<div class="ai-sec"><b>学 tiếng Trung bổ sung${z.theme ? ' · ' + esc(z.theme) : ''}</b><span>${esc(z.by || '')}</span></div><table class="ai-words">` + z.words.map(x => `<tr><td class="h">${esc(x.h)}</td><td class="py">${esc(x.py)}</td><td>${x.hv ? `<small style="color:var(--g-mid)">${esc(x.hv)}</small> · ` : ''}${esc(x.vi)}</td><td><button type="button" data-say="${esc(x.h)}" data-lang="zh-CN" aria-label="Nghe">♪</button> <button type="button" data-ex aria-label="Xem ví dụ">▸</button></td></tr><tr hidden><td colspan="4" class="ex">${esc(x.ex)}<br><span class="py">${esc(x.expy)}</span><br>${esc(x.exvi)}</td></tr>`).join('') + '</table>';
      if (z.grammar && z.grammar.title) h += `<div class="ai-card" style="margin-top:10px"><div class="f">ngữ pháp</div><h4>${esc(z.grammar.title)}${z.grammar.pattern ? ' — ' + esc(z.grammar.pattern) : ''}</h4><p>${esc(z.grammar.explain)}</p>${(z.grammar.examples || []).map(e => `<p class="w">${esc(e.zh)} <span style="color:var(--amber)">${esc(e.py)}</span> — ${esc(e.vi)}</p>`).join('')}</div>`;
      if (z.phrase && z.phrase.zh) h += `<div class="ai-card"><div class="f">câu nói hay</div><h4>${esc(z.phrase.zh)} <span style="color:var(--amber);font-weight:400">${esc(z.phrase.py)}</span></h4><p>${esc(z.phrase.vi)}</p>${z.phrase.use ? `<p class="w">→ ${esc(z.phrase.use)}</p>` : ''}</div>`;
    }
    if (p.en && p.en.words){
      const e = p.en;
      h += `<div class="ai-sec"><b>EN TOEIC bổ sung${e.theme ? ' · ' + esc(e.theme) : ''}</b><span>${esc(e.by || '')}</span></div><table class="ai-words">` + e.words.map(x => `<tr><td class="h" style="font-size:14px">${esc(x.w)}</td><td class="py">${esc(x.ipa)}</td><td><small style="color:var(--g-mid)">${esc(x.pos)}</small> ${esc(x.vi)}${x.col ? `<br><small style="color:var(--g-mid)">${esc(x.col)}</small>` : ''}</td><td><button type="button" data-say="${esc(x.w)}" data-lang="en-US" aria-label="Nghe">♪</button> <button type="button" data-ex aria-label="Xem ví dụ">▸</button></td></tr><tr hidden><td colspan="4" class="ex">${esc(x.ex)}<br>${esc(x.exvi)}</td></tr>`).join('') + '</table>';
      if (e.grammar && e.grammar.title) h += `<div class="ai-card" style="margin-top:10px"><div class="f">ngữ pháp Part 5</div><h4>${esc(e.grammar.title)}${e.grammar.pattern ? ' — ' + esc(e.grammar.pattern) : ''}</h4><p>${esc(e.grammar.explain)}</p>${(e.grammar.examples || []).map(x => `<p class="w">${esc(x.en)} — ${esc(x.vi)}</p>`).join('')}${e.grammar.quiz && e.grammar.quiz.q ? `<details><summary class="w" style="cursor:pointer">thử 1 câu: ${esc(e.grammar.quiz.q)}</summary><p class="w">→ ${esc(e.grammar.quiz.a)}</p></details>` : ''}</div>`;
      if (e.phrase && e.phrase.en) h += `<div class="ai-card"><div class="f">cụm câu công sở</div><h4>${esc(e.phrase.en)}</h4><p>${esc(e.phrase.vi)}</p>${e.phrase.use ? `<p class="w">→ ${esc(e.phrase.use)}</p>` : ''}</div>`;
    }
    return h;
  }
  function say(text, lang){
    try { speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(text); u.lang = lang; u.rate = lang.startsWith('zh') ? 0.8 : 0.95;
      const v = speechSynthesis.getVoices().find(x => x.lang && x.lang.replace('_', '-').startsWith(lang.slice(0, 2))); if (v) u.voice = v; speechSynthesis.speak(u); } catch (e) {}
  }

  /* ================= ⚙ AI ================= */
  function renderSet(){
    const log = $('#aiLog'), c = cfg();
    log.innerHTML = `<div class="ai-pad ai-set">
      <div class="ai-sec"><b>⚙ máy chủ AI</b><span>${c.url && c.code ? 'đã cài' : 'chưa cài'}</span></div>
      <p class="ai-note">Key của các AI nằm trong máy chủ Google Apps Script của bạn, không nằm trên trang này. Ở đây chỉ cần địa chỉ máy chủ và mã AI (mã riêng, khác mã mở Studio). Lưu trên máy này — máy khác nhập lại một lần.</p>
      <label for="aiUrl">địa chỉ Web App (https://script.google.com/macros/s/…/exec)</label><input id="aiUrl" type="url" spellcheck="false" value="${esc(st.get('ai-url', '') || AI_URL)}">
      <label for="aiCode">mã AI</label><input id="aiCode" type="password" autocomplete="off" value="${esc(c.code)}">
      <div style="display:flex;gap:8px;margin-top:10px"><button type="button" class="btn solid" id="aiSave">lưu & kiểm tra</button>${c.code ? '<button type="button" class="btn" id="aiForget">xoá trên máy này</button>' : ''}</div>
      <div id="aiProv">${provHTML()}</div></div>`;
    $('#aiSave').onclick = async () => {
      st.set('ai-url', $('#aiUrl').value.trim()); st.set('ai-code', $('#aiCode').value.trim());
      $('#aiProv').innerHTML = '<p class="ai-wait">đang kiểm tra</p>';
      await loadStatus(false, true); if (TAB === 'set') renderSet();
    };
    const fg = $('#aiForget'); if (fg) fg.onclick = () => { st.del('ai-code'); STATUS = null; paintSt(); renderSet(); };
  }
  let STERR = '';
  function provHTML(){
    if (STERR) return `<p class="ai-m err" style="margin-top:12px">${esc(STERR)}</p>`;
    if (!STATUS) return '';
    const S = STATUS;
    return `<div class="ai-sec" style="margin-top:18px"><b>các AI hôm nay</b><span>đã dùng ${S.total}/${S.max} lượt</span></div>
      <table class="ai-prov">${S.providers.map(p => `<tr><td><b>${esc(p.name)}</b><br><small>${esc(p.model)}</small></td><td class="${p.state === 'sẵn sàng' ? 'ok' : p.on ? 'warn' : 'no'}">${esc(p.state)}</td><td>${p.on ? `${p.used}/${p.limit}` : ''}</td></tr>`).join('')}</table>
      <p class="ai-note" style="margin-top:8px">Lượt reset mỗi ngày. AI chưa có key: lấy key miễn phí rồi thêm vào Script Properties của máy chủ, không cần sửa trang.</p>`;
  }
  async function loadStatus(quiet, show){
    if (!cfg().url || !cfg().code){ STATUS = null; STERR = quiet ? '' : 'Nhập địa chỉ và mã AI trước.'; paintSt(); return; }
    try { STATUS = await api({ a: 'status' }, 30000); STERR = ''; }
    catch (e) { STATUS = null; STERR = quiet ? '' : e.message; }
    paintSt();
    if (show && TAB === 'set') renderSet();
  }
  function paintSt(){
    const el = $('#aiSt'); if (!el) return;
    if (!STATUS){ el.textContent = cfg().code ? '' : 'chưa cài'; }
    else { const on = STATUS.providers.filter(p => p.state === 'sẵn sàng').length; el.textContent = `${on} AI sẵn sàng`; }
    const sel = $('#aiPick'); if (!sel) return;
    const cur = st.get('ai-pick', '');
    sel.innerHTML = '<option value="">AI: tự chia lượt</option>' + (STATUS ? STATUS.providers.filter(p => p.on).map(p => `<option value="${esc(p.id)}"${p.id === cur ? ' selected' : ''}${p.state !== 'sẵn sàng' ? ' disabled' : ''}>${esc(p.name)}${p.state !== 'sẵn sàng' ? ' (' + esc(p.state) + ')' : ''}</option>`).join('') : '');
  }
  function toastAI(m){ const t = $('#toast'); if (!t) return; t.textContent = m; t.hidden = false; clearTimeout(toastAI.t); toastAI.t = setTimeout(() => { t.hidden = true; }, 3200); }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', build); else build();
})();
