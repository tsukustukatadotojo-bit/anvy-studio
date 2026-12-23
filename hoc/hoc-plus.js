/* Phòng học · tính năng thêm mới (12/2026) — nằm riêng trong file này. Không sửa dữ liệu, thẻ ôn, lịch, sổ tay có sẵn
   (chỉ ĐỌC lỗi sai từ khoá 'hoc-v1' để gom vào Sổ lỗi trung tâm).
   • ▶ Bắt đầu hôm nay (đầu Trang chủ): một nút, chạy lần lượt ôn lỗi → bài tối nay → đề mini → câu mang đi làm.
   • 考 Phòng thi (#/phong-thi): MỌI việc luyện đề ở một chỗ — Anh · Trung · Hàn; làm ngay trên trang (đồng hồ, toàn màn hình,
     không tạm dừng, bảng câu, chấm, quy đổi ước lượng) hoặc tải đề về in; nộp ảnh bài làm để AI chấm; kho đề tự thêm.
   • 错 Sổ lỗi trung tâm (#/so-loi): lỗi từ bài học, Phòng thi, bài chấm ảnh, dán từ web ngoài, ghi chú video — ôn lặp lại
     ngắt quãng, nhắc lâu dài; khung hỏi AI ngay cạnh.
   • ▶ Xem video (#/xem): nhúng YouTube (video của bài tuần hoặc link tự dán), nhớ chỗ xem dở, ghi chú theo mốc thời gian.
   • 工 Từ công việc (#/cong-viec): biên bản họp, hợp đồng, mua sắm, thương thảo, thanh toán, công trường — Anh · Trung · Hàn.
   AI: máy chủ AI miễn phí dùng chung với Studio (địa chỉ + mã) cho chữ; key Gemini miễn phí (lưu trên máy) cho ảnh/PDF. */
(() => {
  'use strict';
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const esc = t => String(t == null ? '' : t).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const st = {
    get(k, d){ try { const v = JSON.parse(localStorage.getItem(k)); return v == null ? d : v; } catch (e) { return d; } },
    set(k, v){ try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { toast('Bộ nhớ trình duyệt đầy — vào Sổ tay → Sao lưu rồi xoá bớt.'); return false; } },
  };
  const pad = n => String(n).padStart(2, '0');
  const dstr = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const TODAY = () => dstr(new Date());
  const DAY = 864e5;
  const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const fmtT = s => { s = Math.max(0, Math.round(s)); const h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60); return (h ? h + ':' + pad(m) : m) + ':' + pad(s % 60); };
  const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  const LN = { en: 'Tiếng Anh', zh: 'Tiếng Trung', ko: 'Tiếng Hàn' };
  const LG = { en: 'EN', zh: '中', ko: '한' };
  const CV = window.HOC_CV || { topics: [], en: [], zh: [], ko: [] };
  let toastT = 0;
  function toast(t){ const el = $('#toast'); if (!el) return; el.textContent = t; el.hidden = false; clearTimeout(toastT); toastT = setTimeout(() => { el.hidden = true; }, 3600); }
  function speak(text, lang){
    if (!window.speechSynthesis || !text) return;
    speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    const L = { zh: 'zh-CN', ko: 'ko-KR', en: 'en-US', vi: 'vi-VN' }[lang] || lang || 'zh-CN';
    u.lang = L; const v = speechSynthesis.getVoices().filter(x => x.lang && x.lang.replace('_', '-').toLowerCase().startsWith(L.slice(0, 2).toLowerCase()));
    u.voice = v.find(x => /natural|online|neural/i.test(x.name)) || v.find(x => x.lang.replace('_', '-') === L) || v[0] || null;
    u.rate = lang === 'en' ? 1 : .9; speechSynthesis.speak(u);
  }

  /* ================================================================ AI ================ */
  const AI = {
    cfg: () => ({ url: st.get('ai-url', ''), code: st.get('ai-code', '') }),
    gem: () => st.get('gem-key', ''),
    ready(){ return !!(this.cfg().url && this.cfg().code) || !!this.gem(); },
    async proxy(q, history){
      const c = this.cfg(); if (!c.url || !c.code) throw Object.assign(new Error('Chưa cài máy chủ AI.'), { setup: true });
      const ac = new AbortController(), t = setTimeout(() => ac.abort(), 90000);
      try {
        const r = await fetch(c.url, { method: 'POST', body: JSON.stringify({ a: 'ask', q, mode: 'chat', ai: '', history: history || [], code: c.code }), signal: ac.signal, redirect: 'follow' });
        const j = await r.json(); if (!j.ok) throw new Error(j.msg || j.err || 'Lỗi máy chủ AI');
        return { text: j.text || '', by: j.by ? (j.by.name || '') : 'AI' };
      } catch (e) { if (e.name === 'AbortError') throw new Error('AI trả lời quá lâu.'); if (e instanceof TypeError) throw new Error('Không kết nối được máy chủ AI.'); throw e; }
      finally { clearTimeout(t); }
    },
    async gemini(parts, json, history){
      const k = this.gem(); if (!k) throw Object.assign(new Error('Cần key Gemini (miễn phí) cho việc này.'), { setup: 'gem' });
      const models = [st.get('gem-model', '')].filter(Boolean).concat(['gemini-flash-latest', 'gemini-2.5-flash', 'gemini-2.0-flash']);
      const contents = (history || []).map(h => ({ role: h.r === 'me' ? 'user' : 'model', parts: [{ text: h.t }] })).concat([{ role: 'user', parts }]);
      let last;
      for (const m of [...new Set(models)]){
        const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${m}:generateContent?key=${encodeURIComponent(k)}`, { method: 'POST', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ contents, generationConfig: Object.assign({ temperature: .5 }, json ? { responseMimeType: 'application/json' } : {}) }) });
        const j = await r.json().catch(() => ({}));
        if (!r.ok){ last = new Error((j.error && j.error.message) || 'Gemini lỗi ' + r.status); if (r.status === 404) continue; throw last; }
        st.set('gem-model', m);
        return { text: ((((j.candidates || [])[0] || {}).content || {}).parts || []).map(p => p.text || '').join(''), by: 'Gemini' };
      }
      throw last || new Error('Gemini không trả lời.');
    },
    // chữ: ưu tiên Gemini khi cần JSON (chuẩn hơn), không có thì dùng máy chủ AI chung; có ảnh/PDF thì bắt buộc Gemini
    async ask(prompt, { json = false, files = [], history = [] } = {}){
      let r;
      if (files.length || (json && this.gem())) r = await this.gemini(files.map(f => ({ inline_data: { mime_type: f.mime, data: f.data } })).concat([{ text: prompt }]), json, history);
      else {
        try { r = await this.proxy(prompt, history); }
        catch (e) { if (this.gem()) r = await this.gemini([{ text: prompt }], json, history); else throw e; }
      }
      return json ? Object.assign(r, { data: parseJSON(r.text) }) : r;
    },
  };
  function parseJSON(t){
    t = String(t || '').replace(/^\s*```(?:json)?/i, '').replace(/```\s*$/, '').trim();
    try { return JSON.parse(t); } catch (e) {}
    const a = t.indexOf('{'), b = t.lastIndexOf('}');
    if (a >= 0 && b > a){ try { return JSON.parse(t.slice(a, b + 1)); } catch (e) {} }
    const c = t.indexOf('['), d = t.lastIndexOf(']');
    if (c >= 0 && d > c){ try { return JSON.parse(t.slice(c, d + 1)); } catch (e) {} }
    throw new Error('AI trả về sai định dạng, thử lại nhé.');
  }
  const fileB64 = f => new Promise((ok, no) => { const fr = new FileReader(); fr.onload = () => ok({ mime: f.type || 'application/octet-stream', data: String(fr.result).split(',')[1], name: f.name }); fr.onerror = no; fr.readAsDataURL(f); });
  function aiSetupHTML(need){
    const c = AI.cfg();
    return `<div class="px-box"><b>Cài AI (một lần trên máy này)</b>
      <p class="px-mut">• Máy chủ AI miễn phí dùng chung với Studio: soạn đề, giải thích lỗi, hỏi đáp. ${c.url && c.code ? '<b class="px-ok">đã có</b>' : 'chưa có — nhập địa chỉ Web App + mã AI.'}<br>
      • Key Gemini (miễn phí, lấy ở aistudio.google.com/apikey): ${need === 'gem' ? '<b>cần cho việc chấm ảnh / đọc PDF</b>' : 'dùng để chấm ảnh, đọc PDF và soạn đề chuẩn hơn'}. ${AI.gem() ? '<b class="px-ok">đã có</b>' : ''}</p>
      <div class="px-row"><input id="pxAiUrl" placeholder="https://script.google.com/macros/s/…/exec" value="${esc(c.url)}"><input id="pxAiCode" type="password" placeholder="mã AI" value="${esc(c.code)}" style="max-width:150px"></div>
      <div class="px-row"><input id="pxGem" type="password" placeholder="key Gemini (AIza…)" value="${esc(AI.gem())}"><button class="btn small" type="button" id="pxAiSave">Lưu</button></div>
      <p class="px-mut">Key chỉ lưu trên trình duyệt này, dùng chung với Studio (✧ đề xuất phim).</p></div>`;
  }
  function bindAiSetup(after){
    const b = $('#pxAiSave'); if (!b) return;
    b.onclick = () => { st.set('ai-url', $('#pxAiUrl').value.trim()); st.set('ai-code', $('#pxAiCode').value.trim()); st.set('gem-key', $('#pxGem').value.trim()); toast('Đã lưu.'); if (after) after(); };
  }

  /* ================================================================ dữ liệu tuần (bài đã soạn) ================ */
  let WK = null;
  async function weeks(){
    if (WK) return WK;
    WK = {};
    try {
      const idx = await (await fetch('tuan/index.json', { cache: 'no-cache' })).json();
      await Promise.all((idx.weeks || []).map(async w => { try { const r = await fetch('tuan/' + w + '.json', { cache: 'no-cache' }); if (r.ok) WK[w] = await r.json(); } catch (e) {} }));
    } catch (e) {}
    return WK;
  }
  const mondayOf = ds => { const d = new Date(ds + 'T12:00:00'); const k = (d.getDay() + 6) % 7; return dstr(new Date(d - k * DAY)); };
  function lessonOn(ds, lang){ const w = WK && WK[mondayOf(ds)]; return (w && w.days && w.days[ds] && w.days[ds][lang]) || null; }
  // câu hỏi từ bài đã học (tới hôm nay): mcq · tf · fill · đọc hiểu
  function poolFrom(lang){
    const today = TODAY(), items = [], psgs = [];
    const take = ex => {
      if (!ex || !ex.t) return;
      if (ex.t === 'mcq' && Array.isArray(ex.o) && Number.isInteger(ex.a)) items.push({ t: 'mcq', q: ex.q, o: ex.o, a: ex.a, why: ex.why || '', say: ex.say, sayLang: ex.sayLang || lang });
      else if (ex.t === 'tf') items.push({ t: 'tf', q: ex.q, a: !!ex.a, why: ex.why || '', say: ex.say, sayLang: ex.sayLang || lang });
      else if (ex.t === 'fill' && ex.a) items.push({ t: 'fill', q: ex.q, a: [].concat(ex.a), why: ex.why || '' });
      else if (ex.t === 'read' && Array.isArray(ex.qs) && ex.qs.length){
        const text = ex.text || (ex.sents || []).map(s => s[0]).join(lang === 'en' ? ' ' : '');
        const pi = psgs.push({ title: ex.title || '', text, vi: ex.vi || (ex.sents || []).map(s => s[1]).join(' ') }) - 1;
        ex.qs.forEach(q => { if (q.t === 'mcq' && Array.isArray(q.o)) items.push({ t: 'mcq', q: q.q, o: q.o, a: q.a, why: q.why || '', psg: pi }); else if (q.t === 'tf') items.push({ t: 'tf', q: q.q, a: !!q.a, why: q.why || '', psg: pi }); });
      }
    };
    Object.entries(WK || {}).forEach(([w, x]) => {
      Object.entries(x.days || {}).forEach(([d, day]) => { if (d <= today && day[lang]) (day[lang].ex || []).forEach(take); });
      if (w <= today && x.test && x.test[lang]) x.test[lang].forEach(take);
    });
    return { items, psgs };
  }

  /* ================================================================ SỔ LỖI: kho ================ */
  const LK = 'px-loi-v1';
  const L = st.get(LK, { items: [], imported: {} });
  const saveL = () => st.set(LK, L);
  const IV = [1, 3, 7, 16, 35, 80, 150];
  function addErr(e){
    const it = Object.assign({ id: uid(), t: Date.now(), lang: 'zh', src: 'ngoai', q: '', mine: '', right: '', why: '', lv: 0, due: TODAY(), ok: 0 }, e);
    if (!it.q && !it.right) return null;
    if (L.items.some(x => x.q === it.q && x.right === it.right && x.src === it.src && Math.abs(x.t - it.t) < 6e4)) return null;
    L.items.unshift(it); if (L.items.length > 1500) L.items.length = 1500; saveL(); return it;
  }
  function importLesson(){
    let s; try { s = JSON.parse(localStorage.getItem('hoc-v1')) || {}; } catch (e) { s = {}; }
    let n = 0;
    (s.errors || []).forEach(e => {
      const k = 'b' + e.t + ':' + String(e.q).slice(0, 40);
      if (L.imported[k]) return;
      L.imported[k] = 1; n++;
      L.items.push({ id: uid(), t: e.t, lang: e.kind === 'en' ? 'en' : e.kind === 'ko' ? 'ko' : 'zh', src: 'bai', q: String(e.q || ''), mine: String(e.a || ''), right: String(e.right || ''), why: '', lv: 0, due: dstr(new Date(e.t + DAY)), ok: 0 });
    });
    if (n){ L.items.sort((a, b) => b.t - a.t); const ks = Object.keys(L.imported); if (ks.length > 3000) ks.slice(0, ks.length - 3000).forEach(k => delete L.imported[k]); saveL(); }
    return n;
  }
  const dueErr = () => L.items.filter(x => x.due <= TODAY() && x.lv < IV.length);
  const SRC = { bai: 'bài học', thi: 'phòng thi', anh: 'chấm ảnh', ngoai: 'web ngoài', video: 'ghi chú video' };

  /* ================================================================ giao diện ================ */
  const css = `
  .px-wrap{max-width:1180px}
  .px-navh{padding:14px 10px 4px;font-size:11.5px;font-weight:800;letter-spacing:.05em;text-transform:uppercase;color:var(--ink-3)}
  .nav .px-navh:first-child{padding-top:0}
  #pxEmb .px-wrap{max-width:none}
  .px-lh{font-size:18px;font-weight:800;margin:18px 0 10px}
  .px-mut{color:var(--ink-3);font-size:13.5px}
  .px-ok{color:var(--mint-ink)}
  .px-box{background:var(--panel);border-radius:var(--r-lg);box-shadow:var(--sh);padding:16px 18px;margin-bottom:16px}
  .px-box h3{font-size:17px;font-weight:800;margin-bottom:8px;display:flex;align-items:center;gap:8px;flex-wrap:wrap}
  .px-row{display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin-top:8px}
  .px-row input,.px-row select,.px-row textarea,.px-in{flex:1;min-width:140px;padding:10px 13px;border-radius:12px;border:1px solid var(--line-2);background:var(--card);font:15px/1.45 var(--sans);color:var(--ink);outline:none}
  .px-row select{flex:0 1 auto}
  .px-row textarea{min-height:80px;resize:vertical}
  .px-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(250px,1fr));gap:14px}
  .px-card{background:var(--card);border-radius:var(--r-lg);box-shadow:var(--sh);padding:15px 16px;display:flex;flex-direction:column;gap:6px}
  .px-card b{font-size:16px}
  .px-card .btn{align-self:flex-start;margin-top:auto}
  .px-tabs{display:flex;gap:4px;background:#e3d7c1;padding:4px;border-radius:14px;width:max-content;max-width:100%;flex-wrap:wrap;margin-bottom:16px}
  .px-tabs button,.px-tabs a{padding:8px 15px;border-radius:11px;font-weight:700;font-size:14px;color:var(--ink-2);text-decoration:none}
  .px-tabs .on{background:var(--card);color:var(--ink);box-shadow:0 1px 2px rgba(0,0,0,.08)}
  .px-chip{display:inline-block;padding:2px 9px;border-radius:999px;font-size:12px;font-weight:700;background:var(--sand);color:var(--sand-ink)}
  .px-err{background:var(--rose);color:var(--rose-ink);border-radius:14px;padding:11px 14px;font-weight:600;margin:8px 0}
  .px-prog{height:8px;border-radius:9px;background:var(--line);overflow:hidden;margin-top:8px}.px-prog i{display:block;height:100%;background:var(--mint-ink);width:0}

  /* hero */
  .px-hero{display:flex;gap:18px;align-items:center;flex-wrap:wrap;background:linear-gradient(120deg,var(--butter),var(--peach));border-radius:var(--r-xl);box-shadow:var(--sh);padding:18px 22px;margin-bottom:20px}
  .px-hero .go{display:inline-flex;align-items:center;gap:10px;padding:15px 24px;border-radius:16px;background:var(--ink);color:#fff;font-weight:800;font-size:18px}
  .px-hero .go:hover{background:#463f38}
  .px-hero ol{flex:1;min-width:260px;list-style:none;display:flex;flex-wrap:wrap;gap:6px 14px;font-size:14px;color:var(--ink)}
  .px-hero li{display:flex;align-items:center;gap:6px}
  .px-hero li i{font-style:normal;width:22px;height:22px;border-radius:7px;display:grid;place-items:center;background:var(--card);font-weight:800;font-size:12px}
  .px-hero li.done{opacity:.5;text-decoration:line-through}
  .px-hero small{display:block;color:var(--ink-2);font-size:12.5px;margin-top:3px}
  #pxQ{position:fixed;right:18px;top:14px;z-index:60;display:flex;align-items:center;gap:10px;padding:9px 10px 9px 16px;background:var(--ink);color:#fff;border-radius:16px;box-shadow:0 10px 30px -10px rgba(0,0,0,.5);font-size:14px;max-width:calc(100vw - 30px)}
  #pxQ b{font-weight:800}
  #pxQ button{padding:7px 12px;border-radius:11px;background:#fff;color:var(--ink);font-weight:800;font-size:13.5px}
  #pxQ button.q{background:transparent;color:#cfc6b8;font-weight:600}

  /* phòng thi: chạy đề */
  .ex-run{display:grid;grid-template-columns:minmax(0,1fr) 250px;gap:16px;align-items:start}
  .ex-top{display:flex;align-items:center;gap:12px;flex-wrap:wrap;background:var(--card);border-radius:var(--r-lg);box-shadow:var(--sh);padding:12px 16px;margin-bottom:14px;position:sticky;top:8px;z-index:5}
  .ex-top .tm{font:800 26px/1 var(--sans);font-variant-numeric:tabular-nums;padding:6px 12px;border-radius:12px;background:var(--mint);color:var(--mint-ink)}
  .ex-top .tm.warn{background:var(--peach);color:var(--peach-ink)} .ex-top .tm.bad{background:var(--rose);color:var(--rose-ink)}
  .ex-top .tt{flex:1;min-width:0;font-weight:800}
  .ex-top .tt small{display:block;font-weight:600;color:var(--ink-3);font-size:12.5px}
  .ex-q{background:var(--card);border-radius:var(--r-lg);box-shadow:var(--sh);padding:18px 20px}
  .ex-psg{background:var(--panel);border-radius:14px;padding:14px 16px;margin-bottom:14px;max-height:52vh;overflow:auto;white-space:pre-wrap;line-height:1.7}
  .ex-psg h4{margin-bottom:6px}
  .ex-q .n{font-weight:800;color:var(--ink-3);font-size:13px}
  .ex-q .qq{font-size:18px;line-height:1.55;margin:6px 0 12px;white-space:pre-wrap}
  .ex-q .qq.zh,.ex-psg.zh{font-family:var(--han);font-size:21px}
  .ex-opts{display:grid;gap:8px}
  .ex-opts button{text-align:left;padding:11px 14px;border-radius:13px;border:1px solid var(--line-2);background:var(--panel);font-size:16px;line-height:1.4}
  .ex-opts button.on{background:var(--sky);border-color:var(--sky-ink);font-weight:700}
  .ex-opts button.right{background:var(--mint);border-color:var(--mint-ink)} .ex-opts button.wrong{background:var(--rose);border-color:var(--rose-ink)}
  .ex-opts.zh button{font-family:var(--han);font-size:19px}
  .ex-nav{display:flex;justify-content:space-between;gap:8px;margin-top:14px}
  .ex-pal{background:var(--card);border-radius:var(--r-lg);box-shadow:var(--sh);padding:12px;position:sticky;top:92px}
  .ex-pal .g{display:grid;grid-template-columns:repeat(5,1fr);gap:5px;max-height:56vh;overflow:auto}
  .ex-pal button{height:32px;border-radius:9px;background:var(--panel);font-weight:700;font-size:13px;border:1px solid var(--line)}
  .ex-pal button.a{background:var(--sky);color:var(--sky-ink);border-color:transparent}
  .ex-pal button.f{box-shadow:inset 0 0 0 2px var(--peach-ink)}
  .ex-pal button.c{outline:2px solid var(--ink)}
  .ex-pal button.r{background:var(--mint);color:var(--mint-ink)} .ex-pal button.w{background:var(--rose);color:var(--rose-ink)}
  .ex-why{margin-top:12px;padding:11px 14px;border-radius:12px;background:var(--butter);font-size:14.5px;white-space:pre-wrap}
  body.px-full .side,body.px-full .dock{display:none!important}
  body.px-full .app{grid-template-columns:1fr}
  .ex-score{display:flex;gap:16px;flex-wrap:wrap;align-items:center}
  .ex-score .big{font:800 54px/1 var(--sans)}
  .px-list{list-style:none;display:flex;flex-direction:column;gap:8px}
  .px-list li{background:var(--card);border-radius:14px;padding:10px 14px;display:flex;gap:10px;align-items:center;flex-wrap:wrap;box-shadow:var(--sh)}
  .px-list li .f{flex:1;min-width:200px}
  .px-imgs{display:flex;gap:8px;flex-wrap:wrap;margin-top:8px}
  .px-imgs img{height:90px;border-radius:10px;border:1px solid var(--line-2)}
  .px-table{width:100%;border-collapse:collapse;font-size:14.5px}
  .px-table td,.px-table th{padding:7px 8px;border-bottom:1px solid var(--line);text-align:left;vertical-align:top}
  .px-table tr.w td{background:#fbe7ee}

  /* sổ lỗi */
  .sl-cols{display:grid;grid-template-columns:minmax(0,1fr) 360px;gap:18px;align-items:start}
  .sl-item{background:var(--card);border-radius:var(--r-lg);box-shadow:var(--sh);padding:13px 16px;margin-bottom:10px}
  .sl-item .q{font-size:16px;white-space:pre-wrap}
  .sl-item .q.zh{font-family:var(--han);font-size:18px}
  .sl-item .m{color:var(--rose-ink);text-decoration:line-through}
  .sl-item .r{color:var(--mint-ink);font-weight:700}
  .sl-item .w{margin-top:6px;font-size:14px;color:var(--ink-2);white-space:pre-wrap}
  .sl-item .meta{display:flex;gap:6px;flex-wrap:wrap;align-items:center;margin-top:8px;font-size:12.5px;color:var(--ink-3)}
  .sl-item .meta button{padding:3px 9px;border-radius:9px;background:var(--panel);font-weight:700;font-size:12.5px;color:var(--ink-2)}
  .sl-chat{position:sticky;top:12px;background:var(--panel);border-radius:var(--r-lg);box-shadow:var(--sh);display:flex;flex-direction:column;height:calc(100vh - 40px)}
  .sl-chat h3{padding:14px 16px 8px;font-size:16px;font-weight:800}
  .sl-log{flex:1;min-height:0;overflow:auto;padding:4px 14px 10px;display:flex;flex-direction:column;gap:8px}
  .sl-log .m{padding:9px 12px;border-radius:13px;font-size:14.5px;white-space:pre-wrap;line-height:1.5}
  .sl-log .me{align-self:flex-end;background:var(--sky);max-width:88%}
  .sl-log .ai{background:var(--card);max-width:96%}
  .sl-log .ai small{display:block;color:var(--ink-3);font-size:11.5px;margin-top:4px}
  .sl-ctx{margin:0 14px 6px;padding:6px 10px;border-radius:10px;background:var(--butter);font-size:12.5px;display:flex;gap:6px;align-items:center}
  .sl-ctx span{flex:1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
  .sl-in{display:flex;gap:6px;padding:10px 12px;border-top:1px solid var(--line)}
  .sl-in textarea{flex:1;min-height:44px;max-height:140px;padding:9px 11px;border-radius:12px;border:1px solid var(--line-2);background:var(--card);font:14.5px/1.4 var(--sans);resize:none;outline:none}

  /* video */
  .vd-wrap{display:grid;grid-template-columns:minmax(0,1fr) 330px;gap:16px;align-items:start}
  .vd-wrap:fullscreen{background:#111;padding:14px;grid-template-columns:minmax(0,1fr) 360px;height:100vh}
  .vd-wrap:fullscreen .vd-notes{height:calc(100vh - 28px)}
  .vd-player{position:relative;aspect-ratio:16/9;background:#000;border-radius:var(--r-lg);overflow:hidden;box-shadow:var(--sh)}
  .vd-wrap:fullscreen .vd-player{aspect-ratio:auto;height:calc(100vh - 28px);border-radius:12px}
  .vd-player iframe,.vd-player>div{position:absolute;inset:0;width:100%;height:100%;border:0}
  .vd-notes{background:var(--panel);border-radius:var(--r-lg);box-shadow:var(--sh);padding:12px;display:flex;flex-direction:column;gap:8px;height:min(560px,70vh)}
  .vd-notes ul{flex:1;min-height:0;overflow:auto;list-style:none;display:flex;flex-direction:column;gap:6px}
  .vd-notes li{background:var(--card);border-radius:11px;padding:7px 10px;font-size:14px;display:flex;gap:8px;align-items:flex-start}
  .vd-notes li button.t{flex:none;font-weight:800;color:var(--sky-ink);font-variant-numeric:tabular-nums}
  .vd-notes li span{flex:1;white-space:pre-wrap}
  .vd-notes li .x{color:var(--ink-3);font-size:12px}
  .vd-notes textarea{min-height:56px;padding:8px 10px;border-radius:11px;border:1px solid var(--line-2);background:var(--card);font:14px/1.4 var(--sans);resize:vertical;outline:none}
  .vd-list{display:grid;grid-template-columns:repeat(auto-fill,minmax(220px,1fr));gap:12px}
  .vd-list .it{background:var(--card);border-radius:14px;box-shadow:var(--sh);overflow:hidden;cursor:pointer;text-align:left}
  .vd-list .it img{display:block;width:100%;aspect-ratio:16/9;object-fit:cover}
  .vd-list .it div{padding:8px 10px;font-size:13.5px}
  .vd-list .it .bar{height:4px;background:var(--line)} .vd-list .it .bar i{display:block;height:100%;background:var(--seal)}

  /* từ công việc */
  .cv-list{display:grid;grid-template-columns:repeat(auto-fill,minmax(300px,1fr));gap:12px}
  .cv-it{background:var(--card);border-radius:var(--r-lg);box-shadow:var(--sh);padding:13px 15px}
  .cv-it .w{font-size:17px;font-weight:800;display:flex;align-items:baseline;gap:8px;flex-wrap:wrap}
  .cv-it .w.zh{font:700 24px/1.2 var(--han)} .cv-it .w.ko{font-size:21px}
  .cv-it .p{color:var(--sky-ink);font-weight:700;font-size:14px}
  .cv-it .hv{color:var(--peach-ink);font-weight:700;font-size:13px}
  .cv-it .m{margin-top:3px}
  .cv-it .cv-ex{margin-top:7px;padding-left:10px;border-left:3px solid var(--line-2);font-size:14.5px}
  .cv-it .cv-ex .zh{font-family:var(--han);font-size:17px}
  .cv-it .cv-ex small{display:block;color:var(--ink-3)}
  .cv-say{border-radius:9px;padding:2px 8px;background:var(--panel);font-size:14px;font-weight:700}
  .cv-flash{max-width:620px;margin:0 auto;text-align:center;background:var(--card);border-radius:var(--r-xl);box-shadow:var(--sh);padding:28px 24px}
  .cv-flash .front{font-size:22px;font-weight:700}
  .cv-flash .back{margin-top:16px}
  @media (max-width:1100px){ .sl-cols,.ex-run,.vd-wrap{grid-template-columns:1fr} .sl-chat{position:static;height:520px} .ex-pal{position:static} }
  @media print{ #pxQ{display:none!important} }`;

  /* ================================================================ router ================ */
  const VIEWS = {};
  window.HOC_VIEWS = Object.assign(window.HOC_VIEWS || {}, {
    'phong-thi': (m, a) => VIEWS.thi(m, a), 'so-loi': (m, a) => VIEWS.loi(m, a), xem: (m, a) => VIEWS.xem(m, a), 'cong-viec': (m, a) => VIEWS.cv(m, a),
  });
  const route = () => { const h = location.hash.replace(/^#\/?/, ''); const p = h.split('/'); return { name: p[0] || 'home', arg: p[1] ? decodeURIComponent(p[1]) : null, rest: p.slice(2).map(decodeURIComponent) }; };

  function addNav(){
    const nav = $('#nav'); if (!nav) return;
    const mk = (r, ic, col, name) => { const a = document.createElement('a'); a.href = '#/' + r; a.dataset.r = r; a.innerHTML = `<span class="ic ${col}">${ic}</span>${name}`; return a; };
    if (!nav.querySelector('[data-r="phong-thi"]')){
      nav.appendChild(mk('cong-viec', '工', 'sand', 'Từ công việc'));
      nav.appendChild(mk('xem', '播', 'peach', 'Xem video'));
      nav.appendChild(mk('phong-thi', '考', 'red', 'Phòng thi'));
      nav.appendChild(mk('so-loi', '错', 'rose', 'Sổ lỗi trung tâm'));
    }
    orderNav();
    if (!addNav.mo){ addNav.mo = new MutationObserver(() => orderNav()); addNav.mo.observe(nav, { childList: true }); }
  }
  // thanh trái chia theo nhóm, không trộn Anh – Hàn – Trung. Mục cũ "Đề luyện thi" nằm trong Phòng thi,
  // "Sổ tay & lỗi sai" nằm trong Sổ lỗi trung tâm (trang cũ vẫn giữ nguyên, chỉ không đứng riêng ở thanh trái).
  const NAV_GROUPS = [
    ['Hằng ngày · cả 3 thứ tiếng', ['home', 'ngay', 'luyen', 'on']],
    ['中 Tiếng Trung', ['lop', 'hsk-prep', 'tv-zh', 'web-zh', 'nhap-mon', 'chu', 'cau', 'noi', 'video']],
    ['한 Tiếng Hàn', ['han', 'web-ko']],
    ['EN Tiếng Anh', ['toeic', 'tv-en', 'web-en']],
    ['Cả 3 thứ tiếng · thi, lỗi sai, tra từ', ['phong-thi', 'so-loi', 'tra']],
    ['Công cụ chung', ['cong-viec', 'xem', 'ai', 'lo-trinh']],
  ];
  const NAV_INSIDE = { thi: 'phong-thi', de: 'phong-thi', so: 'so-loi' };
  let ordering = false;
  function orderNav(){
    const nav = $('#nav'); if (!nav || ordering) return;
    const links = $$('a[data-r]', nav);
    const want = []; NAV_GROUPS.forEach(([h, rs]) => { want.push('h:' + h); rs.forEach(r => { if (links.some(a => a.dataset.r === r)) want.push(r); }); });
    links.forEach(a => { if (!want.includes(a.dataset.r) && !NAV_INSIDE[a.dataset.r]) want.push(a.dataset.r); });
    const cur = [...nav.children].filter(e => !e.hidden && !e.classList.contains('sep')).map(e => e.dataset.r || (e.dataset.h ? 'h:' + e.dataset.h : '?'));
    if (cur.join('|') === want.join('|')) return;
    ordering = true;
    $$('.sep', nav).forEach(e => { e.hidden = true; });
    want.forEach(k => {
      if (k.startsWith('h:')){ let h = $$('.px-navh', nav).find(e => e.dataset.h === k.slice(2)); if (!h){ h = document.createElement('div'); h.className = 'px-navh'; h.dataset.h = k.slice(2); h.textContent = k.slice(2); } nav.appendChild(h); }
      else nav.appendChild(links.find(a => a.dataset.r === k));
    });
    links.forEach(a => { if (NAV_INSIDE[a.dataset.r]){ a.hidden = true; nav.appendChild(a); } });
    ordering = false;
    markNav();
  }
  function markNav(){
    const r = route().name, host = NAV_INSIDE[r];
    if (host) $$('#nav a[data-r]').forEach(a => a.classList.toggle('on', a.dataset.r === host));
  }
  // trang cũ nằm trong trang mới: thêm đầu trang + thanh tab của trang mới, ẩn tiêu đề cũ (nội dung giữ nguyên)
  function embedOld(){
    const r = route(), main = $('#main'); if (!main || $('#pxEmb', main)) return;
    if (r.name !== 'thi' && r.name !== 'so') return;
    const box = document.createElement('div'); box.id = 'pxEmb';
    box.innerHTML = r.name === 'thi' ? thiHead('cu', true) : loiHead(r.arg || 'ghi', true);
    const old = $('.h1', main);
    if (old){ old.hidden = true; const ld = old.nextElementSibling; if (ld && ld.classList.contains('lead')) ld.hidden = true; }
    if (r.name === 'so'){ const tb = $('.tabs', main); if (tb) tb.hidden = true; }
    if (r.name === 'thi'){
      // xếp các đề cũ theo từng thứ tiếng (chỉ di chuyển thẻ, không bỏ thẻ nào)
      const grid = $('.cards3', main);
      if (grid){
        const langOf = c => { const t = (($('b', c) || {}).textContent || '') + ' ' + (($('.glyph', c) || {}).textContent || ''); return /TOEIC|Coursera|\bEN\b/.test(t) ? 'en' : /Hàn|TOPIK|한/.test(t) ? 'ko' : /HSK|Hán/.test(t) ? 'zh' : 'chung'; };
        const cards = $$('.bigcard', grid);
        [['zh', '中 Tiếng Trung'], ['ko', '한 Tiếng Hàn'], ['en', 'EN Tiếng Anh'], ['chung', 'Chung · cả 3 thứ tiếng']].forEach(([l, n]) => {
          const mine = cards.filter(c => langOf(c) === l); if (!mine.length) return;
          const h = document.createElement('h3'); h.className = 'px-lh'; h.textContent = n;
          const g = document.createElement('div'); g.className = 'cards3'; mine.forEach(c => g.appendChild(c));
          grid.parentNode.insertBefore(h, grid); grid.parentNode.insertBefore(g, grid);
        });
        grid.hidden = true;
      }
    }
    if (old) old.parentNode.insertBefore(box, old); else main.insertBefore(box, main.firstChild);
    markNav();
  }

  /* ================================================================ ▶ BẮT ĐẦU HÔM NAY ================ */
  const QK = 'px-queue';
  function todaySteps(){
    const t = TODAY(), wd = new Date().getDay();
    const steps = [];
    const due = dueErr().length;
    let cards = 0; try { const s = JSON.parse(localStorage.getItem('hoc-v1')) || {}; cards = Object.values(s.cards || {}).filter(c => c && c.due && c.due <= Date.now()).length; } catch (e) {}
    steps.push(due ? { k: 'loi', t: `Ôn ${due} lỗi đến hạn`, min: Math.min(10, 2 + Math.ceil(due / 3)), href: '#/so-loi/on' } : { k: 'the', t: 'Ôn thẻ đến hạn', min: 8, href: '#/on' });
    if (wd !== 0){
      const langs = ['zh', 'ko', 'en'].filter(l => lessonOn(t, l));
      if (langs.length) steps.push({ k: 'bai', t: 'Bài tối nay · ' + langs.map(l => LG[l]).join(' + '), min: langs.reduce((s, l) => s + ((lessonOn(t, l) || {}).min || 60), 0), href: '#/ngay/' + t });
      else steps.push({ k: 'bai', t: 'Bài tối nay', min: 60, href: '#/ngay/' + t });
    }
    steps.push({ k: 'mini', t: 'Đề mini 10 câu', min: 10, href: '#/phong-thi/mini' });
    steps.push({ k: 'cv', t: '5 câu mang đi làm', min: 5, href: '#/cong-viec/hom-nay' });
    return steps;
  }
  function heroHTML(){
    const q = st.get(QK, null), steps = q && q.d === TODAY() ? q.steps : todaySteps();
    const done = q && q.d === TODAY() ? q.done || [] : [];
    const min = steps.reduce((s, x) => s + (done.includes(x.k) ? 0 : x.min), 0);
    const all = done.length >= steps.length;
    return `<div class="px-hero" id="pxHero"><button class="go" type="button" id="pxGo">${all ? '✓ Xong hôm nay' : done.length ? '▶ Học tiếp' : '▶ Bắt đầu hôm nay'}</button>
      <div style="flex:1;min-width:260px"><ol>${steps.map((s, i) => `<li class="${done.includes(s.k) ? 'done' : ''}"><i>${i + 1}</i>${esc(s.t)} · ${s.min}′</li>`).join('')}</ol>
      <small>${all ? 'Đã đi hết các bước. Muốn thêm thì vào Phòng thi hoặc Sổ lỗi.' : `Khoảng ${min} phút · bấm một lần, máy dẫn đi từng bước — không cần chọn gì.`}</small></div></div>`;
  }
  function ensureHero(){
    const r = route(); if (r.name !== 'home') return;
    const main = $('#main'); if (!main || $('#pxHero', main)) return;
    const box = document.createElement('div'); box.innerHTML = heroHTML();
    const h1 = main.firstElementChild;
    main.insertBefore(box.firstElementChild, h1 && h1.classList.contains('hello') ? h1.nextSibling : h1);
    $('#pxGo').onclick = startQueue;
  }
  function startQueue(){
    let q = st.get(QK, null);
    if (!q || q.d !== TODAY()) q = { d: TODAY(), steps: todaySteps(), done: [], i: 0 };
    const nx = q.steps.findIndex(s => !(q.done || []).includes(s.k));
    if (nx < 0){ toast('Hôm nay đã xong hết các bước 🎉'); return; }
    q.i = nx; q.on = true; st.set(QK, q); location.hash = q.steps[nx].href; paintQ();
  }
  function paintQ(){
    let bar = $('#pxQ'); const q = st.get(QK, null);
    if (!q || !q.on || q.d !== TODAY()){ if (bar) bar.remove(); return; }
    if (!bar){ bar = document.createElement('div'); bar.id = 'pxQ'; document.body.appendChild(bar); }
    const s = q.steps[q.i]; if (!s){ bar.remove(); return; }
    bar.innerHTML = `<span>Bước ${q.i + 1}/${q.steps.length} · <b>${esc(s.t)}</b></span><button type="button" id="pxQn">${q.i + 1 < q.steps.length ? 'Xong → bước tiếp' : 'Xong hôm nay ✓'}</button><button type="button" class="q" id="pxQs">dừng</button>`;
    $('#pxQn').onclick = () => {
      q.done = [...new Set((q.done || []).concat(s.k))];
      const nx = q.steps.findIndex(x => !q.done.includes(x.k));
      if (nx < 0){ q.on = false; st.set(QK, q); paintQ(); toast('Xong hôm nay! Dấu son để ở Trang chủ nhé.'); location.hash = '#/'; return; }
      q.i = nx; st.set(QK, q); location.hash = q.steps[nx].href; paintQ();
    };
    $('#pxQs').onclick = () => { q.on = false; st.set(QK, q); paintQ(); };
  }

  /* ================================================================ 考 PHÒNG THI ================ */
  const TK = 'px-thi-v1';            // { tests: {code: test}, hist: [...], files: [meta] }
  const T = st.get(TK, { tests: {}, hist: [] });
  const saveT = () => { const codes = Object.keys(T.tests); if (codes.length > 40) codes.sort((a, b) => T.tests[a].made - T.tests[b].made).slice(0, codes.length - 40).forEach(c => delete T.tests[c]); st.set(TK, T); };
  const EXK = 'px-exam';             // bài đang làm (đồng hồ chạy theo giờ thật, tải lại trang không dừng)
  const KINDS = {
    en: [['p5', 'TOEIC Part 5 · điền câu', 30], ['p6', 'TOEIC Part 6 · điền đoạn văn', 120], ['p7', 'TOEIC Part 7 · đọc hiểu', 75], ['rd', 'TOEIC Reading đầy đủ (Part 5+6+7)', 45], ['gr', 'Ngữ pháp & từ vựng mức IELTS 6.5', 40]],
    zh: [['hskd', 'HSK · đọc hiểu (chọn từ, ghép câu, đoạn ngắn)', 60], ['hskv', 'HSK · từ vựng & ngữ pháp', 40], ['hskr', 'HSK · đọc đoạn văn dài', 90]],
    ko: [['tpkr', 'TOPIK · đọc hiểu', 70], ['tpkg', 'TOPIK · từ vựng & ngữ pháp', 45]],
  };
  const LEVELS = {
    en: ['dễ (TOEIC 450–600)', 'vừa (TOEIC 600–750)', 'khó (TOEIC 750–900)', 'rất khó (TOEIC 900+ · IELTS 7+)'],
    zh: ['HSK1', 'HSK2', 'HSK3', 'HSK4'],
    ko: ['TOPIK I (cấp 1–2)', 'TOPIK II (cấp 3)', 'TOPIK II (cấp 4)', 'TOPIK II (cấp 5–6)'],
  };
  const TOPICS = [['cv', 'công việc (hợp đồng, mua sắm, công trường)'], ['dl', 'đời sống – xã hội'], ['vh', 'văn hoá – nghệ thuật'], ['mix', 'trộn ngẫu nhiên']];
  const PREF = st.get('px-thi-pref', { lang: 'en', kind: 'p5', lv: 1, n: 20, tp: 'cv', src: 'ai' });

  function cvSample(lang, k){ return shuffle(CV[lang] || []).slice(0, k).map(x => x.w + (x.m ? ` (${x.m})` : '')).join('; '); }
  function genPrompt(lang, kind, lv, tp, count){
    const level = LEVELS[lang][lv], topic = (TOPICS.find(x => x[0] === tp) || TOPICS[3])[1];
    const work = tp === 'cv' ? ` Lồng tự nhiên một số từ/cụm sau (người học làm hợp đồng – mua sắm ở dự án nhà máy điện LNG, liên danh với công ty Trung Quốc): ${cvSample(lang, 10)}.` : '';
    const why = '"why": giải thích bằng tiếng Việt 1–3 câu: vì sao đáp án đúng, bẫy ở các phương án sai';
    const rules = lang === 'zh' ? ` Đề tiếng Trung giản thể, KHÔNG ghi pinyin trong câu hỏi, phương án, đoạn văn. Chỉ dùng từ vựng và ngữ pháp trong phạm vi ${level} (HSK 3.0).`
      : lang === 'ko' ? ` Đề tiếng Hàn, đúng định dạng câu hỏi ${level} (phần đọc). Không ghi phiên âm.` : ' Đề tiếng Anh, đúng định dạng ETS/TOEIC, câu mới hoàn toàn (không chép đề có bản quyền).';
    const mcq = `{"q":"...","o":["...","...","...","..."],"a":0,${why}}`;
    if (kind === 'p6') return { psg: true, p: `Soạn 1 đoạn văn TOEIC Part 6 (email/thông báo/thư công việc, 120–180 từ) mức ${level}, chủ đề ${topic}. Đánh dấu 4 chỗ trống bằng [1] [2] [3] [4]; một chỗ là chèn cả câu. 4 câu hỏi trắc nghiệm tương ứng.${work}${rules}
Chỉ trả JSON: {"passage":{"title":"...","text":"..."},"items":[${mcq}, … đủ 4 câu]}` };
    if (kind === 'p7' || kind === 'hskr' || (kind === 'tpkr' && lv >= 1)) {
      const len = lang === 'en' ? (lv >= 2 ? '350–500 từ' : '220–350 từ') : lang === 'zh' ? ['80–120 chữ', '120–180 chữ', '200–300 chữ', '300–450 chữ'][lv] : ['150–250 âm tiết', '250–400 âm tiết', '400–600 âm tiết', '600–800 âm tiết'][lv];
      const nq = Math.max(3, Math.min(5, count));
      return { psg: true, p: `Soạn 1 bài đọc hiểu ${lang === 'en' ? 'TOEIC Part 7 (email, quảng cáo, bài báo, thông báo hoặc chuỗi tin nhắn công việc)' : ''} dài ${len}, mức ${level}, chủ đề ${topic}, kèm ${nq} câu hỏi trắc nghiệm (hỏi ý chính, chi tiết, suy luận, từ đồng nghĩa trong bài).${work}${rules}
Chỉ trả JSON: {"passage":{"title":"...","text":"..."},"items":[${mcq}, …]}` };
    }
    const fmt = { p5: 'TOEIC Part 5 (câu chưa hoàn chỉnh, 4 phương án: từ loại, thì, giới từ, liên từ, từ vựng, đại từ…)', gr: 'ngữ pháp và từ vựng nâng cao (collocation, đảo ngữ, mệnh đề, câu điều kiện, từ đồng nghĩa sắc thái)',
      hskd: 'kiểu đề đọc HSK (chọn từ điền chỗ trống, chọn câu trả lời phù hợp, hiểu câu ngắn)', hskv: 'từ vựng và ngữ pháp HSK (lượng từ, bổ ngữ, trợ từ 了/过/着, câu chữ 把/被, so sánh…)',
      tpkr: 'kiểu đề đọc TOPIK (chọn từ điền, chọn nội dung giống câu/đoạn, chủ đề chính)', tpkg: 'từ vựng và ngữ pháp TOPIK (đuôi câu, tiểu từ, liên kết câu -아/어서, -(으)니까, -는데…)' }[kind] || 'trắc nghiệm';
    return { psg: false, p: `Soạn ${count} câu trắc nghiệm ${fmt}, mức ${level}, chủ đề ${topic}. Mỗi câu khác hẳn nhau về điểm kiểm tra; đáp án đúng rải đều A/B/C/D.${work}${rules}
Chỉ trả JSON: {"items":[${mcq}, …]}` };
  }
  const okItem = x => x && typeof x.q === 'string' && Array.isArray(x.o) && x.o.length >= 2 && x.o.length <= 5 && Number.isInteger(+x.a) && +x.a >= 0 && +x.a < x.o.length;
  async function buildAI(lang, kind, lv, tp, n, onp){
    const test = { lang, kind, lv, tp, items: [], psgs: [] };
    let plan = [];
    if (kind === 'rd'){
      const p5 = Math.round(n * .3), p6 = Math.max(1, Math.round(n * .16 / 4)), rest = n - p5 - p6 * 4;
      for (let k = p5; k > 0; k -= 10) plan.push(['p5', Math.min(10, k)]);
      for (let i = 0; i < p6; i++) plan.push(['p6', 4]);
      for (let k = rest; k > 0; k -= 4) plan.push(['p7', Math.min(5, Math.max(2, k))]);
    } else if (['p6', 'p7', 'hskr'].includes(kind) || (kind === 'tpkr' && lv >= 1)) {
      const per = kind === 'p6' ? 4 : 4; for (let k = n; k > 0; k -= per) plan.push([kind, Math.min(per, Math.max(2, k))]);
    } else { for (let k = n; k > 0; k -= 10) plan.push([kind, Math.min(10, k)]); }
    let done = 0, fails = 0;
    const run = async ([k, c]) => {
      for (let tries = 0; tries < 2; tries++){
        try {
          const g = genPrompt(lang, k, lv, tp, c);
          const r = await AI.ask(g.p, { json: true });
          const d = r.data || {};
          const its = (d.items || []).filter(okItem).map(x => ({ t: 'mcq', q: x.q.trim(), o: x.o.map(String), a: +x.a, why: x.why || '', part: k }));
          its.splice(c);
          if (!its.length) throw new Error('trống');
          if (g.psg && d.passage && d.passage.text){ const pi = test.psgs.push({ title: d.passage.title || '', text: d.passage.text }) - 1; its.forEach(x => { x.psg = pi; }); }
          return its;
        } catch (e) { if (e.setup) throw e; if (tries) { fails++; return []; } }
      }
      return [];
    };
    // chạy 3 lượt song song cho nhanh, giữ đúng thứ tự Part
    const out = new Array(plan.length);
    let i = 0;
    await Promise.all([0, 1, 2].map(async () => { while (i < plan.length){ const my = i++; out[my] = await run(plan[my]); done++; if (onp) onp(done / plan.length); } }));
    out.forEach(a => test.items.push(...(a || [])));
    test.items = test.items.slice(0, Math.max(n, test.items.length));
    if (!test.items.length) throw new Error('AI chưa soạn được đề (máy chủ bận?). Thử lại sau ít phút hoặc chọn "kho bài đã học".');
    test.fails = fails;
    return test;
  }
  function buildPool(lang, n){
    const P = poolFrom(lang);
    if (!P.items.length) return null;
    // giữ trọn cụm câu của cùng một bài đọc
    const groups = {}; const singles = [];
    P.items.forEach(x => { if (x.psg != null) (groups[x.psg] = groups[x.psg] || []).push(x); else singles.push(x); });
    const chosen = []; const gs = shuffle(Object.values(groups)); const ss = shuffle(singles);
    let gi = 0, si = 0;
    while (chosen.length < n && (gi < gs.length || si < ss.length)){
      if (gi < gs.length && (chosen.length % 4 === 0 || si >= ss.length) && chosen.length + gs[gi].length <= n + 2) chosen.push(...gs[gi++]);
      else if (si < ss.length) chosen.push(ss[si++]); else gi++;
    }
    const used = [...new Set(chosen.filter(x => x.psg != null).map(x => x.psg))];
    const map = {}; const psgs = used.map((p, k) => { map[p] = k; return P.psgs[p]; });
    return { lang, kind: 'bai', items: chosen.map(x => Object.assign({}, x, x.psg != null ? { psg: map[x.psg] } : {})), psgs };
  }
  function finalize(test, title, mins){
    const code = `${LG[test.lang] === '中' ? 'ZH' : LG[test.lang] === '한' ? 'KO' : 'EN'}-${TODAY().slice(5).replace('-', '')}-${Math.random().toString(36).slice(2, 5).toUpperCase()}`;
    // gom câu theo bài đọc để in liền nhau
    return Object.assign(test, { code, title, dur: mins, made: Date.now(), items: test.items.map((x, i) => Object.assign(x, { n: i + 1 })) });
  }
  function autoMins(lang, kind, n){ const per = (KINDS[lang].find(k => k[0] === kind) || [0, 0, 50])[2]; return Math.max(5, Math.round(n * per / 60)); }

  function thiHead(sub, bare){
    const tabs = [['lam', 'Làm đề', '#/phong-thi/lam'], ['cu', 'Đề luyện thi (HSK · TOPIK · TOEIC)', '#/thi'], ['in', 'In đề & chấm ảnh', '#/phong-thi/in'], ['kho', 'Kho đề của tôi', '#/phong-thi/kho'], ['co-san', 'Đề chính thức', '#/phong-thi/co-san'], ['lich-su', 'Lịch sử', '#/phong-thi/lich-su']];
    return `<div class="px-wrap"><h1 class="h1">考 Phòng thi</h1>
      <p class="lead">Mọi việc luyện đề ở một chỗ, tách riêng từng thứ tiếng: làm ngay trên trang có đồng hồ, làm các đề có sẵn của phòng học, hoặc tải đề về in rồi chụp bài làm cho AI chấm. Câu sai tự vào <a href="#/so-loi">Sổ lỗi trung tâm</a>.</p>
      <div class="px-tabs">${tabs.map(([k, n, h]) => `<a href="${h}" class="${sub === k ? 'on' : ''}">${n}</a>`).join('')}</div>${bare ? '</div>' : ''}`;
  }
  function formHTML(forPrint){
    const p = PREF, kinds = KINDS[p.lang];
    if (!kinds.some(k => k[0] === p.kind)) p.kind = kinds[0][0];
    return `<div class="px-box"><h3>${forPrint ? '⎙ Soạn đề để in' : '▶ Làm đề ngay trên trang'}</h3>
      <div class="px-tabs" style="margin:0 0 6px">${['en', 'zh', 'ko'].map(l => `<button type="button" data-lang="${l}" class="${p.lang === l ? 'on' : ''}">${LG[l]} ${LN[l]}</button>`).join('')}</div>
      <div class="px-row"><select id="fKind">${kinds.map(k => `<option value="${k[0]}" ${k[0] === p.kind ? 'selected' : ''}>${k[1]}</option>`).join('')}${forPrint ? '' : '<option value="bai" ' + (p.kind === 'bai' ? 'selected' : '') + '>Kho bài đã học (không cần AI, có cả câu nghe)</option>'}</select>
        <select id="fLv">${LEVELS[p.lang].map((l, i) => `<option value="${i}" ${i === +p.lv ? 'selected' : ''}>${l}</option>`).join('')}</select></div>
      <div class="px-row"><label class="px-mut">số câu <select id="fN">${[10, 20, 30, 40, 60, 100].map(n => `<option ${n === +p.n ? 'selected' : ''}>${n}</option>`).join('')}</select></label>
        <label class="px-mut">chủ đề <select id="fTp">${TOPICS.map(t => `<option value="${t[0]}" ${t[0] === p.tp ? 'selected' : ''}>${t[1]}</option>`).join('')}</select></label>
        <label class="px-mut">thời gian <select id="fMin"><option value="0">tự tính như thi thật</option>${[5, 10, 15, 20, 30, 45, 60, 75, 90, 120].map(m => `<option value="${m}">${m} phút</option>`).join('')}</select></label></div>
      <div class="px-row"><button class="btn" type="button" id="fGo">${forPrint ? '⎙ Soạn & tải đề (PDF)' : '▶ Bắt đầu thi'}</button><span class="px-mut" id="fMsg"></span></div>
      <div class="px-prog" id="fProg" hidden><i></i></div>
      ${forPrint ? '<p class="px-mut" style="margin-top:8px">Đề in có mã đề và phiếu trả lời ở trang cuối; đáp án giữ lại trong máy. Làm xong, chụp phiếu trả lời gửi ở mục “Nộp bài chấm” bên dưới.</p>' : '<p class="px-mut" style="margin-top:8px">Khi thi: toàn màn hình, đồng hồ chạy liên tục (không có nút tạm dừng, tải lại trang vẫn tính giờ), hết giờ tự nộp.</p>'}</div>`;
  }
  function bindForm(forPrint){
    $$('[data-lang]').forEach(b => b.onclick = () => { PREF.lang = b.dataset.lang; st.set('px-thi-pref', PREF); VIEWS.thi($('#main'), forPrint ? 'in' : 'lam'); });
    const sync = () => { PREF.kind = $('#fKind').value; PREF.lv = +$('#fLv').value; PREF.n = +$('#fN').value; PREF.tp = $('#fTp').value; st.set('px-thi-pref', PREF); $('#fLv').disabled = $('#fTp').disabled = PREF.kind === 'bai'; };
    ['#fKind', '#fLv', '#fN', '#fTp'].forEach(s => $(s).onchange = sync); sync();
    $('#fGo').onclick = async () => {
      sync();
      const msg = $('#fMsg'), prog = $('#fProg'), go = $('#fGo');
      const mins = +$('#fMin').value || autoMins(PREF.lang, PREF.kind, PREF.n);
      let test;
      if (PREF.kind === 'bai'){
        await weeks(); test = buildPool(PREF.lang, PREF.n);
        if (!test){ msg.textContent = 'Chưa có bài đã học cho thứ tiếng này.'; return; }
        finalize(test, `${LN[PREF.lang]} · trộn từ bài đã học · ${test.items.length} câu`, mins);
      } else {
        if (!AI.ready()){ $('#main').insertAdjacentHTML('afterbegin', aiSetupHTML()); bindAiSetup(() => VIEWS.thi($('#main'), forPrint ? 'in' : 'lam')); return; }
        go.disabled = true; prog.hidden = false; msg.textContent = 'AI đang soạn đề… (đề dài có thể mất 1–3 phút)';
        try {
          test = await buildAI(PREF.lang, PREF.kind, PREF.lv, PREF.tp, PREF.n, f => { $('i', prog).style.width = Math.round(f * 100) + '%'; });
          finalize(test, `${(KINDS[PREF.lang].find(k => k[0] === PREF.kind) || [])[1]} · ${LEVELS[PREF.lang][PREF.lv]} · ${test.items.length} câu`, mins);
        } catch (e) { go.disabled = false; prog.hidden = true; msg.innerHTML = `<span class="px-err">${esc(e.message)}</span>`; if (e.setup){ $('#main').insertAdjacentHTML('afterbegin', aiSetupHTML(e.setup)); bindAiSetup(); } return; }
      }
      T.tests[test.code] = test; saveT();
      if (forPrint){ test.printed = true; saveT(); printTest(test); VIEWS.thi($('#main'), 'in'); }
      else startExam(test);
    };
  }

  /* ---------- chạy đề ---------- */
  let EX = st.get(EXK, null), tick = 0;
  function startExam(test){
    EX = { code: test.code, test, ans: {}, flag: {}, i: 0, start: Date.now(), end: Date.now() + test.dur * 6e4 };
    st.set(EXK, EX);
    try { document.documentElement.requestFullscreen && document.documentElement.requestFullscreen().catch(() => {}); } catch (e) {}
    location.hash = '#/phong-thi/dang-thi'; if (route().arg === 'dang-thi') VIEWS.thi($('#main'), 'dang-thi');
  }
  function runView(main){
    if (!EX){ location.hash = '#/phong-thi'; return; }
    document.body.classList.add('px-full');
    const t = EX.test, it = t.items[EX.i], zh = t.lang === 'zh';
    const ps = it.psg != null ? t.psgs[it.psg] : null;
    const isA = n => EX.ans[n] != null && EX.ans[n] !== '';
    main.innerHTML = `<div class="px-wrap"><div class="ex-top"><span class="tm" id="exTm">--:--</span><span class="tt">${esc(t.title)}<small>mã đề ${esc(t.code)} · đã làm ${Object.keys(EX.ans).filter(isA).length}/${t.items.length}</small></span>
        <button class="btn small ghost" type="button" id="exFs">⛶ toàn màn hình</button><button class="btn small" type="button" id="exSub">Nộp bài</button></div>
      <div class="ex-run"><div>
        ${ps ? `<div class="ex-psg ${zh ? 'zh' : ''}">${ps.title ? `<h4>${esc(ps.title)}</h4>` : ''}${esc(ps.text)}</div>` : ''}
        <div class="ex-q"><span class="n">Câu ${it.n}/${t.items.length}${it.part ? ' · ' + esc(it.part.toUpperCase()) : ''}</span>
          ${it.say ? `<p><button class="btn small ghost" type="button" id="exSay">♪ nghe</button> <span class="px-mut">bấm để nghe (nghe tối đa 2 lần như thi thật)</span></p>` : ''}
          <div class="qq ${zh ? 'zh' : ''}">${esc(it.q)}</div>
          ${it.t === 'mcq' ? `<div class="ex-opts ${zh ? 'zh' : ''}">${it.o.map((o, k) => `<button type="button" data-o="${k}" class="${EX.ans[it.n] === k ? 'on' : ''}">${'ABCDE'[k]}. ${esc(o)}</button>`).join('')}</div>`
            : it.t === 'tf' ? `<div class="ex-opts"><button type="button" data-o="1" class="${EX.ans[it.n] === 1 ? 'on' : ''}">Đúng</button><button type="button" data-o="0" class="${EX.ans[it.n] === 0 ? 'on' : ''}">Sai</button></div>`
            : `<div class="px-row"><input class="px-in" id="exFill" value="${esc(EX.ans[it.n] || '')}" placeholder="gõ câu trả lời" autocomplete="off"></div>`}
          <div class="ex-nav"><button class="btn ghost small" type="button" id="exPrev" ${EX.i ? '' : 'disabled'}>← câu trước</button><button class="btn ghost small" type="button" id="exFlag">${EX.flag[it.n] ? '⚑ bỏ đánh dấu' : '⚐ đánh dấu xem lại'}</button><button class="btn small" type="button" id="exNext">${EX.i + 1 < t.items.length ? 'câu sau →' : 'xem lại & nộp'}</button></div>
        </div></div>
        <div class="ex-pal"><b style="display:block;margin-bottom:8px">Bảng câu</b><div class="g">${t.items.map((x, k) => `<button type="button" data-j="${k}" class="${isA(x.n) ? 'a' : ''} ${EX.flag[x.n] ? 'f' : ''} ${k === EX.i ? 'c' : ''}">${x.n}</button>`).join('')}</div>
          <p class="px-mut" style="margin-top:8px">xanh = đã làm · viền cam = đánh dấu · phím ← → chuyển câu, 1–4 chọn đáp án</p></div></div></div>`;
    const save = () => st.set(EXK, EX);
    $$('[data-o]').forEach(b => b.onclick = () => { EX.ans[it.n] = +b.dataset.o; save(); runView(main); });
    const f = $('#exFill'); if (f){ f.oninput = () => { EX.ans[it.n] = f.value; save(); }; f.focus(); }
    $$('[data-j]').forEach(b => b.onclick = () => { EX.i = +b.dataset.j; save(); runView(main); });
    $('#exPrev').onclick = () => { if (EX.i){ EX.i--; save(); runView(main); } };
    $('#exNext').onclick = () => { if (EX.i + 1 < t.items.length){ EX.i++; save(); runView(main); } else submitAsk(); };
    $('#exFlag').onclick = () => { EX.flag[it.n] = !EX.flag[it.n]; save(); runView(main); };
    $('#exSub').onclick = submitAsk;
    $('#exFs').onclick = () => { if (document.fullscreenElement) document.exitFullscreen(); else document.documentElement.requestFullscreen().catch(() => {}); };
    const sy = $('#exSay'); if (sy){ let c = 0; sy.onclick = () => { if (c >= 2){ toast('Đã nghe 2 lần.'); return; } c++; speak(it.say, it.sayLang || t.lang); }; }
    clearInterval(tick); const upd = () => { const el = $('#exTm'); if (!el || !EX) { clearInterval(tick); return; } const left = (EX.end - Date.now()) / 1000; el.textContent = fmtT(left); el.className = 'tm' + (left < 60 ? ' bad' : left < 300 ? ' warn' : ''); if (left <= 0){ clearInterval(tick); toast('Hết giờ — tự nộp bài.'); grade(); } };
    upd(); tick = setInterval(upd, 500);
  }
  function submitAsk(){
    const t = EX.test, left = t.items.filter(x => EX.ans[x.n] == null || EX.ans[x.n] === '').length, fl = Object.values(EX.flag).filter(Boolean).length;
    if (confirm(`Nộp bài?${left ? `\nCòn ${left} câu chưa làm.` : ''}${fl ? `\nCó ${fl} câu đánh dấu xem lại.` : ''}`)) grade();
  }
  const norm = s => String(s == null ? '' : s).toLowerCase().replace(/[\s.,!?;:。，！？；：、"'“”‘’()（）]/g, '');
  function isRight(x, v){
    if (v == null || v === '') return false;
    if (x.t === 'mcq') return +v === +x.a;
    if (x.t === 'tf') return !!+v === !!x.a;
    return [].concat(x.a).some(a => norm(a) === norm(v));
  }
  const rightText = x => x.t === 'mcq' ? `${'ABCDE'[x.a]}. ${x.o[x.a]}` : x.t === 'tf' ? (x.a ? 'Đúng' : 'Sai') : [].concat(x.a).join(' / ');
  const mineText = (x, v) => v == null || v === '' ? '(bỏ trống)' : x.t === 'mcq' ? `${'ABCDE'[v]}. ${x.o[v] || ''}` : x.t === 'tf' ? (+v ? 'Đúng' : 'Sai') : String(v);
  function scaleNote(lang, pct, kind){
    if (lang === 'en'){ const r = Math.round((5 + pct * 490) / 5) * 5; return `≈ ${r}/495 điểm Reading TOEIC (ước lượng thô theo tỉ lệ đúng; thang thật của ETS mỗi đề một khác)`; }
    if (lang === 'zh') return pct >= .6 ? `đạt ngưỡng đỗ HSK (≥ 60%) cho phần này` : `chưa tới ngưỡng đỗ HSK (60%) — còn thiếu ${Math.ceil((.6 - pct) * 100)}%`;
    return `TOPIK II tham khảo: cấp 3 ≈ 40%, cấp 4 ≈ 50%, cấp 5 ≈ 63%, cấp 6 ≈ 77% tổng điểm`;
  }
  function grade(){
    if (!EX) return;
    clearInterval(tick);
    const t = EX.test; let ok = 0;
    const res = t.items.map(x => { const r = isRight(x, EX.ans[x.n]); if (r) ok++; return r; });
    const used = Math.round((Math.min(Date.now(), EX.end) - EX.start) / 1000);
    t.items.forEach((x, k) => { if (!res[k] && EX.ans[x.n] != null && EX.ans[x.n] !== '') addErr({ lang: t.lang, src: 'thi', q: (x.psg != null && t.psgs[x.psg] ? `[${t.psgs[x.psg].title || 'bài đọc'}] ` : '') + x.q + (x.t === 'mcq' ? '\n' + x.o.map((o, i) => `${'ABCDE'[i]}. ${o}`).join('\n') : ''), mine: mineText(x, EX.ans[x.n]), right: rightText(x), why: x.why || '', ref: t.code }); });
    const h = { code: t.code, title: t.title, lang: t.lang, n: t.items.length, ok, sec: used, at: Date.now(), ans: EX.ans };
    T.hist.unshift(h); T.hist = T.hist.slice(0, 200); saveT();
    st.set(EXK, null); const done = EX; EX = null;
    document.body.classList.remove('px-full'); if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
    location.hash = '#/phong-thi/ket-qua/' + encodeURIComponent(t.code);
    if (route().arg === 'ket-qua') VIEWS.thi($('#main'), 'ket-qua');
  }
  function resultView(main, code){
    const t = T.tests[code], h = T.hist.find(x => x.code === code);
    if (!t || !h){ main.innerHTML = thiHead('lich-su') + '<p class="px-mut">Không tìm thấy bài này.</p></div>'; return; }
    const pct = h.ok / h.n, zh = t.lang === 'zh';
    main.innerHTML = thiHead('') + `<div class="px-box ex-score"><span class="big">${h.ok}/${h.n}</span><div><b>${Math.round(pct * 100)}% · làm trong ${fmtT(h.sec)}</b><br><span class="px-mut">${esc(scaleNote(t.lang, pct, t.kind))}</span><br><span class="px-mut">Câu làm sai đã vào <a href="#/so-loi">Sổ lỗi trung tâm</a> (câu bỏ trống thì không — xem lại ở dưới).</span></div>
        <div style="margin-left:auto;display:flex;gap:8px;flex-wrap:wrap"><button class="btn ghost small" type="button" id="rsWrong">chỉ xem câu sai</button><button class="btn small" type="button" id="rsAgain">làm lại đề này</button></div></div>
      <div id="rsList">${t.items.map(x => { const v = h.ans[x.n], r = isRight(x, v), ps = x.psg != null ? t.psgs[x.psg] : null;
        return `<div class="ex-q" style="margin-bottom:10px" data-r="${r ? 1 : 0}"><span class="n">Câu ${x.n} · ${r ? '✓ đúng' : '✕ sai'}</span>${ps ? `<details><summary class="px-mut">${esc(ps.title || 'bài đọc')}</summary><div class="ex-psg ${zh ? 'zh' : ''}">${esc(ps.text)}</div></details>` : ''}
          <div class="qq ${zh ? 'zh' : ''}" style="font-size:16px">${esc(x.q)}</div>
          ${x.t === 'mcq' ? `<div class="ex-opts ${zh ? 'zh' : ''}">${x.o.map((o, k) => `<button type="button" disabled class="${k === x.a ? 'right' : k === +v && !r ? 'wrong' : ''}">${'ABCDE'[k]}. ${esc(o)}</button>`).join('')}</div>` : `<p>Bạn: <b>${esc(mineText(x, v))}</b> · Đúng: <b class="px-ok">${esc(rightText(x))}</b></p>`}
          ${x.why ? `<div class="ex-why">${esc(x.why)}</div>` : ''}</div>`; }).join('')}</div></div>`;
    $('#rsWrong').onclick = e => { const on = e.target.dataset.on !== '1'; e.target.dataset.on = on ? '1' : '0'; e.target.textContent = on ? 'xem tất cả' : 'chỉ xem câu sai'; $$('#rsList [data-r="1"]').forEach(d => { d.hidden = on; }); };
    $('#rsAgain').onclick = () => startExam(Object.assign({}, t));
  }

  /* ---------- in đề ---------- */
  function printTest(t){
    const zh = t.lang === 'zh', items = t.items.filter(x => !x.say);
    let lastP = -1, body = '';
    items.forEach((x, k) => {
      if (x.psg != null && x.psg !== lastP){ const p = t.psgs[x.psg]; body += `<div class="psg">${p.title ? `<h3>${esc(p.title)}</h3>` : ''}<p>${esc(p.text).replace(/\n/g, '<br>')}</p></div>`; }
      lastP = x.psg != null ? x.psg : lastP;
      body += `<div class="q"><b>${k + 1}.</b> ${esc(x.q).replace(/\n/g, '<br>')}${x.t === 'mcq' ? `<ol type="A">${x.o.map(o => `<li>${esc(o)}</li>`).join('')}</ol>` : x.t === 'tf' ? '<div class="ln">Đúng / Sai</div>' : '<div class="ln">…………………………………………</div>'}</div>`;
    });
    const sheet = `<div class="sheet"><h2>PHIẾU TRẢ LỜI · mã đề ${esc(t.code)}</h2><p>Khoanh hoặc tô đáp án. Chụp rõ trang này rồi nộp trong Phòng thi → “Nộp bài chấm”.</p>
      <div class="bub">${items.map((x, k) => `<div><b>${k + 1}</b>${x.t === 'mcq' ? x.o.map((o, j) => `<span>${'ABCDE'[j]}</span>`).join('') : x.t === 'tf' ? '<span>Đ</span><span>S</span>' : '<i>______________</i>'}</div>`).join('')}</div></div>`;
    const html = `<!DOCTYPE html><html lang="vi"><head><meta charset="utf-8"><title>${esc(t.code)} · ${esc(t.title)}</title>
      <style>@page{size:A4;margin:16mm 15mm}body{font:12pt/1.55 'Times New Roman',${zh ? "'SimSun','Noto Serif SC'," : ''}serif;color:#000}
      header{display:flex;justify-content:space-between;border-bottom:2px solid #000;padding-bottom:6px;margin-bottom:12px}header b{font-size:14pt}
      .psg{border:1px solid #888;padding:8px 12px;margin:14px 0 8px;break-inside:avoid}.psg h3{margin:0 0 4px;font-size:12pt}
      .q{margin:8px 0;break-inside:avoid}.q ol{margin:3px 0 0 22px;padding:0;columns:2;column-gap:28px}.ln{margin:4px 0 0 18px}
      .sheet{break-before:page}.sheet h2{font-size:14pt}.bub{display:grid;grid-template-columns:repeat(4,1fr);gap:6px 18px}
      .bub div{display:flex;gap:6px;align-items:center}.bub b{width:26px;text-align:right}.bub span{display:inline-grid;place-items:center;width:20px;height:20px;border:1px solid #000;border-radius:50%;font-size:9pt}
      .tip{font:11pt sans-serif;background:#ffe;padding:8px;border:1px dashed #aa0;margin-bottom:10px}@media print{.tip{display:none}}</style></head>
      <body><p class="tip">Bấm Ctrl+P → “Lưu dưới dạng PDF” để tải về, hoặc chọn máy in. (Dòng này không in ra.)</p>
      <header><div><b>${esc(t.title)}</b><br>Thời gian: ${t.dur} phút · ${items.length} câu</div><div>Mã đề: <b>${esc(t.code)}</b><br>Họ tên: ……………………</div></header>
      ${body}${sheet}<script>setTimeout(()=>print(),600)<\/script></body></html>`;
    const w = window.open('', '_blank');
    if (!w){ toast('Trình duyệt chặn cửa sổ in — cho phép cửa sổ bật lên rồi bấm lại.'); return; }
    w.document.write(html); w.document.close();
  }

  /* ---------- kho đề của tôi (IndexedDB) ---------- */
  const IDB = { db: null,
    open(){ return this.db ? Promise.resolve(this.db) : new Promise((ok, no) => { const r = indexedDB.open('hoc-plus', 1); r.onupgradeneeded = () => r.result.createObjectStore('files', { keyPath: 'id' }); r.onsuccess = () => { this.db = r.result; ok(this.db); }; r.onerror = () => no(r.error); }); },
    async all(){ const db = await this.open(); return new Promise(ok => { const out = []; const c = db.transaction('files').objectStore('files').openCursor(); c.onsuccess = e => { const cur = e.target.result; if (cur){ const v = cur.value; out.push({ id: v.id, name: v.name, lang: v.lang, size: v.size, type: v.type, at: v.at, key: v.key ? v.key.name : '' }); cur.continue(); } else ok(out.sort((a, b) => b.at - a.at)); }; }); },
    async get(id){ const db = await this.open(); return new Promise(ok => { const r = db.transaction('files').objectStore('files').get(id); r.onsuccess = () => ok(r.result); }); },
    async put(v){ const db = await this.open(); return new Promise((ok, no) => { const tx = db.transaction('files', 'readwrite'); tx.objectStore('files').put(v); tx.oncomplete = ok; tx.onerror = () => no(tx.error); }); },
    async del(id){ const db = await this.open(); return new Promise(ok => { const tx = db.transaction('files', 'readwrite'); tx.objectStore('files').delete(id); tx.oncomplete = ok; }); },
  };
  const kb = n => n > 1048576 ? (n / 1048576).toFixed(1) + ' MB' : Math.max(1, Math.round(n / 1024)) + ' KB';
  async function khoView(main){
    const files = await IDB.all().catch(() => []);
    main.innerHTML = thiHead('kho') + `<div class="px-box"><h3>＋ Thêm đề tìm được trên mạng</h3>
      <p class="px-mut">PDF, Word, ảnh… lưu ngay trong trình duyệt này (không tải lên đâu cả). Có file đáp án thì thêm kèm để AI chấm chính xác hơn. AI đọc được PDF và ảnh; file Word muốn AI chấm thì lưu thành PDF trước.</p>
      <div class="px-row"><input type="file" id="kFile" accept=".pdf,.doc,.docx,image/*"><select id="kLang">${['en', 'zh', 'ko'].map(l => `<option value="${l}">${LN[l]}</option>`).join('')}</select></div>
      <div class="px-row"><span class="px-mut">đáp án (không bắt buộc):</span><input type="file" id="kKey" accept=".pdf,image/*,.txt"><button class="btn small" type="button" id="kAdd">Lưu vào kho</button></div></div>
      <ul class="px-list">${files.map(f => `<li><span class="px-chip">${LG[f.lang] || ''}</span><span class="f"><b>${esc(f.name)}</b><br><span class="px-mut">${kb(f.size)} · ${new Date(f.at).toLocaleDateString('vi-VN')}${f.key ? ' · có đáp án: ' + esc(f.key) : ' · chưa có đáp án'}</span></span>
        <button class="btn small ghost" type="button" data-dl="${f.id}">⤓ tải về</button><button class="btn small ghost" type="button" data-pr="${f.id}">⎙ mở / in</button><a class="btn small" href="#/phong-thi/in/${f.id}">✓ nộp bài chấm</a><button class="btn small ghost" type="button" data-rm="${f.id}">xoá</button></li>`).join('') || '<li><span class="f px-mut">Kho trống. Thêm đề ở trên — hoặc dùng “In đề & chấm ảnh” để AI soạn đề mới.</span></li>'}</ul></div>`;
    $('#kAdd').onclick = async () => {
      const f = $('#kFile').files[0]; if (!f){ toast('Chọn file đề trước đã.'); return; }
      if (f.size > 40 * 1048576){ toast('File quá lớn (> 40 MB).'); return; }
      const k = $('#kKey').files[0];
      await IDB.put({ id: uid(), name: f.name, type: f.type, size: f.size, lang: $('#kLang').value, at: Date.now(), blob: f, key: k ? { name: k.name, type: k.type, blob: k } : null });
      toast('Đã lưu vào kho.'); khoView(main);
    };
    const open = async (id, dl) => { const v = await IDB.get(id); if (!v) return; const u = URL.createObjectURL(v.blob); if (dl){ const a = document.createElement('a'); a.href = u; a.download = v.name; a.click(); } else window.open(u, '_blank'); setTimeout(() => URL.revokeObjectURL(u), 60000); };
    $$('[data-dl]').forEach(b => b.onclick = () => open(b.dataset.dl, true));
    $$('[data-pr]').forEach(b => b.onclick = () => open(b.dataset.pr, false));
    $$('[data-rm]').forEach(b => b.onclick = async () => { if (confirm('Xoá đề này khỏi kho?')){ await IDB.del(b.dataset.rm); khoView(main); } });
  }

  /* ---------- in đề & nộp ảnh chấm ---------- */
  async function inView(main, pick){
    const printed = Object.values(T.tests).filter(t => t.printed || t.kind !== 'bai').sort((a, b) => b.made - a.made).slice(0, 25);
    const files = await IDB.all().catch(() => []);
    main.innerHTML = thiHead('in') + formHTML(true) + `<div class="px-box"><h3>✓ Nộp bài chấm (chụp ảnh bài làm)</h3>
      <p class="px-mut">Chọn đề đã làm → chọn ảnh phiếu trả lời / bài làm (nhiều ảnh được, hoặc dán ảnh bằng Ctrl+V) → AI chấm. Đề AI soạn ở đây đã có sẵn đáp án nên chấm chuẩn nhất; đề ngoài không có đáp án thì AI tự giải rồi chấm (nên kiểm tra lại câu nào thấy lạ).</p>
      <div class="px-row"><select id="gTest" style="flex:1"><option value="">— chọn đề —</option>
        <optgroup label="Đề AI soạn để in">${printed.map(t => `<option value="t:${esc(t.code)}">${esc(t.code)} · ${esc(t.title)}</option>`).join('')}</optgroup>
        <optgroup label="Kho đề của tôi">${files.map(f => `<option value="f:${f.id}" ${pick === f.id ? 'selected' : ''}>${esc(f.name)}${f.key ? ' (có đáp án)' : ''}</option>`).join('')}</optgroup>
        <option value="x">Đề ngoài — chụp cả đề lẫn bài làm</option></select></div>
      <div class="px-row"><input type="file" id="gImgs" accept="image/*,.pdf" multiple><button class="btn" type="button" id="gGo">AI chấm</button></div>
      <div class="px-imgs" id="gPrev"></div><div id="gOut"></div></div>
      <div class="px-box"><h3>Đề đã soạn để in</h3><ul class="px-list">${printed.map(t => `<li><span class="px-chip">${LG[t.lang]}</span><span class="f"><b>${esc(t.code)}</b> · ${esc(t.title)}<br><span class="px-mut">${new Date(t.made).toLocaleString('vi-VN')} · ${t.dur} phút</span></span><button class="btn small ghost" type="button" data-rp="${esc(t.code)}">⎙ in lại</button><button class="btn small ghost" type="button" data-key="${esc(t.code)}">xem đáp án</button><button class="btn small ghost" type="button" data-run="${esc(t.code)}">làm trên máy</button></li>`).join('') || '<li><span class="f px-mut">Chưa có đề nào.</span></li>'}</ul></div></div>`;
    bindForm(true);
    $$('[data-rp]').forEach(b => b.onclick = () => printTest(T.tests[b.dataset.rp]));
    $$('[data-run]').forEach(b => b.onclick = () => startExam(T.tests[b.dataset.run]));
    $$('[data-key]').forEach(b => b.onclick = () => { const t = T.tests[b.dataset.key]; alert(`Đáp án ${t.code}:\n` + t.items.filter(x => !x.say).map((x, k) => `${k + 1}. ${x.t === 'mcq' ? 'ABCDE'[x.a] : rightText(x)}`).join('   ')); });
    const imgs = [];
    const addImg = f => { if (!f || imgs.length >= 10) return; imgs.push(f); const u = URL.createObjectURL(f); $('#gPrev').insertAdjacentHTML('beforeend', f.type.startsWith('image/') ? `<img src="${u}" alt="">` : `<span class="px-chip">${esc(f.name)}</span>`); };
    $('#gImgs').onchange = e => [...e.target.files].forEach(addImg);
    main.onpaste = e => { [...(e.clipboardData || {}).items || []].forEach(i => { if (i.type.startsWith('image/')) addImg(i.getAsFile()); }); };
    $('#gGo').onclick = async () => {
      const sel = $('#gTest').value, out = $('#gOut');
      if (!sel){ toast('Chọn đề trước đã.'); return; }
      if (!imgs.length){ toast('Thêm ảnh bài làm.'); return; }
      if (!AI.gem()){ out.innerHTML = aiSetupHTML('gem'); bindAiSetup(); return; }
      out.innerHTML = '<p class="px-mut">◌ AI đang đọc bài làm…</p>'; $('#gGo').disabled = true;
      try {
        const parts = await Promise.all(imgs.map(fileB64));
        if (sel.startsWith('t:')) await gradePrinted(T.tests[sel.slice(2)], parts, out);
        else await gradeFree(sel, parts, out);
      } catch (e) { out.innerHTML = `<div class="px-err">${esc(e.message)}</div>`; }
      $('#gGo').disabled = false;
    };
  }
  async function gradePrinted(t, parts, out){
    const items = t.items.filter(x => !x.say);
    const r = await AI.ask(`Các ảnh là phiếu trả lời / bài làm viết tay của đề mã ${t.code} gồm ${items.length} câu (đánh số 1–${items.length}). Mỗi câu trắc nghiệm có các lựa chọn A B C D (câu Đúng/Sai ghi Đ hoặc S; câu điền ghi chữ).
Đọc thật kỹ học viên đã khoanh/tô/viết gì ở từng câu. Câu bỏ trống, gạch xoá không rõ hoặc không đọc được thì để "". Không đoán.
Chỉ trả JSON: {"answers":[{"n":1,"mine":"B"},…]}`, { json: true, files: parts });
    const map = {}; ((r.data || {}).answers || []).forEach(a => { map[+a.n] = String(a.mine || '').trim(); });
    let ok = 0; const rows = [];
    items.forEach((x, k) => {
      const n = k + 1, m = map[n] || '';
      let v = m === '' ? null : x.t === 'mcq' ? 'ABCDE'.indexOf(m.toUpperCase()[0]) : x.t === 'tf' ? (/^(đ|d|t|true|đúng)/i.test(m) ? 1 : 0) : m;
      if (x.t === 'mcq' && v < 0) v = null;
      const good = isRight(x, v); if (good) ok++;
      else addErr({ lang: t.lang, src: 'anh', q: (x.psg != null && t.psgs[x.psg] ? `[${t.psgs[x.psg].title || 'bài đọc'}] ` : '') + x.q + (x.t === 'mcq' ? '\n' + x.o.map((o, i) => `${'ABCDE'[i]}. ${o}`).join('\n') : ''), mine: mineText(x, v), right: rightText(x), why: x.why || '', ref: t.code });
      rows.push(`<tr class="${good ? '' : 'w'}"><td>${n}</td><td>${esc(m || '—')}</td><td>${esc(x.t === 'mcq' ? 'ABCDE'[x.a] : rightText(x))}</td><td>${good ? '✓' : '✕'}</td><td>${good ? '' : esc(x.why || '')}</td></tr>`);
    });
    T.hist.unshift({ code: t.code, title: t.title + ' (bài giấy)', lang: t.lang, n: items.length, ok, sec: 0, at: Date.now(), ans: {} }); saveT();
    out.innerHTML = `<div class="ex-score" style="margin:10px 0"><span class="big">${ok}/${items.length}</span><span>${Math.round(ok / items.length * 100)}% · ${esc(scaleNote(t.lang, ok / items.length, t.kind))}<br><span class="px-mut">AI đọc chữ viết tay có thể nhầm — câu nào thấy sai lạ thì xem lại ảnh. Câu sai đã vào Sổ lỗi.</span></span></div>
      <table class="px-table"><tr><th>câu</th><th>bạn</th><th>đúng</th><th></th><th>giải thích</th></tr>${rows.join('')}</table>`;
  }
  async function gradeFree(sel, parts, out){
    let lang = 'en', name = 'đề ngoài', extra = [];
    if (sel.startsWith('f:')){
      const f = await IDB.get(sel.slice(2)); if (!f) throw new Error('Không thấy đề trong kho.');
      lang = f.lang; name = f.name;
      const okType = t => /pdf|image\//.test(t || '');
      if (okType(f.type)) extra.push(await fileB64(new File([f.blob], f.name, { type: f.type })));
      else toast('File Word: AI không đọc trực tiếp được — chụp ảnh đề hoặc lưu PDF.');
      if (f.key && okType(f.key.type) || f.key && /text/.test(f.key.type)) extra.push(await fileB64(new File([f.key.blob], f.key.name, { type: f.key.type || 'text/plain' })));
    }
    const r = await AI.ask(`Bạn là giám khảo ${LN[lang]}. Tài liệu gửi kèm gồm: ${sel.startsWith('f:') ? 'đề thi (và đáp án nếu có), sau đó là ' : ''}ảnh bài làm của học viên${sel === 'x' ? ' (ảnh có thể gồm cả trang đề)' : ''}.
Việc cần làm: xác định từng câu hỏi, đáp án đúng (nếu có file đáp án thì theo đáp án; không có thì tự giải cẩn thận), đọc câu trả lời của học viên, chấm.
Chỉ trả JSON: {"items":[{"n":"số câu","q":"tóm tắt câu hỏi ≤ 25 từ, giữ nguyên ngôn ngữ đề","mine":"học viên chọn/viết","right":"đáp án đúng","ok":true,"why":"nếu sai: giải thích tiếng Việt vì sao, bẫy ở đâu"}],"note":"nhận xét chung tiếng Việt 2–3 câu","sure":"cao|vừa|thấp (độ chắc chắn của đáp án tự giải)"}`, { json: true, files: extra.concat(parts) });
    const d = r.data || {}, its = (d.items || []).filter(x => x && x.n != null);
    if (!its.length) throw new Error('AI không đọc được bài làm — thử ảnh rõ hơn, đủ sáng, chụp thẳng.');
    let ok = 0;
    its.forEach(x => { const good = x.ok === true || x.ok === 'true'; if (good) ok++; else addErr({ lang, src: 'anh', q: String(x.q || ''), mine: String(x.mine || ''), right: String(x.right || ''), why: String(x.why || ''), ref: name }); });
    T.hist.unshift({ code: 'ngoài', title: name, lang, n: its.length, ok, sec: 0, at: Date.now(), ans: {} }); saveT();
    out.innerHTML = `<div class="ex-score" style="margin:10px 0"><span class="big">${ok}/${its.length}</span><span>${esc(d.note || '')}<br><span class="px-mut">${sel.startsWith('f:') && extra.length > 1 ? 'Chấm theo file đáp án.' : 'AI tự giải để chấm — độ chắc chắn: ' + esc(d.sure || '?') + '. Câu nào nghi ngờ hãy hỏi lại trong Sổ lỗi.'}</span></span></div>
      <table class="px-table"><tr><th>câu</th><th>câu hỏi</th><th>bạn</th><th>đúng</th><th></th><th>giải thích</th></tr>${its.map(x => `<tr class="${x.ok === true || x.ok === 'true' ? '' : 'w'}"><td>${esc(x.n)}</td><td>${esc(x.q)}</td><td>${esc(x.mine)}</td><td>${esc(x.right)}</td><td>${x.ok === true || x.ok === 'true' ? '✓' : '✕'}</td><td>${esc(x.why || '')}</td></tr>`).join('')}</table>`;
  }

  function coSanView(main){
    const card = (col, g, b, s, href, ext) => `<div class="px-card ${col}"><b>${g} ${b}</b><span class="px-mut" style="color:inherit;opacity:.85">${s}</span><a class="btn small" href="${href}" ${ext ? 'target="_blank" rel="noopener"' : ''}>${ext ? 'mở ↗' : 'làm đề'}</a></div>`;
    main.innerHTML = thiHead('co-san') + `<h3 style="margin:4px 0 10px">Đề chính thức miễn phí (tải PDF về in, có đáp án)</h3><div class="px-grid">
      ${card('butter', 'EN', 'ETS · TOEIC Listening & Reading sample test', 'Đề mẫu chính thức của ETS (PDF + audio + đáp án). In ra làm, chụp bài nộp ở “In đề & chấm ảnh” (thêm file vào Kho đề trước).', 'https://www.ets.org/toeic/test-takers/listening-reading/prepare/sample-test.html', 1)}
      ${card('mint', '한', 'TOPIK · 기출문제 (đề thi các kỳ trước)', 'Đề + đáp án + file nghe chính thức của NIIED trên topik.go.kr — mục 학습자료 → 기출문제. Lần đầu mở có thể bị đưa về trang chủ, bấm lại lần nữa.', 'https://www.topik.go.kr', 1)}
      ${card('peach', '中', 'HSK · đề mẫu chính thức (chinesetest.cn)', 'Trang thi chính thức của Hán khảo quốc tế; đề mẫu HSK 3.0 và đề cũ. Đề HSK1 bạn đã lưu trong Drive cũng ở trang Đề luyện thi.', 'https://www.chinesetest.cn', 1)}</div>
      <p class="px-mut" style="margin-top:14px">Phòng thi không tự chép hàng loạt đề từ các trang chia sẻ không rõ bản quyền; đề tìm được ở đâu bạn cứ thêm vào <a href="#/phong-thi/kho">Kho đề của tôi</a> để in và chấm.</p></div>`;
  }
  function histView(main){
    const f = st.get('px-hist-l', '');
    const rows = T.hist.filter(h => !f || h.lang === f);
    main.innerHTML = thiHead('lich-su') + `<div class="px-tabs">${[['', 'tất cả'], ['en', 'EN Tiếng Anh'], ['zh', '中 Tiếng Trung'], ['ko', '한 Tiếng Hàn']].map(([k, n]) => `<button type="button" data-hl="${k}" class="${f === k ? 'on' : ''}">${n}</button>`).join('')}</div>
      <ul class="px-list">${rows.map(h => `<li><span class="px-chip">${LG[h.lang] || ''}</span><span class="f"><b>${h.ok}/${h.n}</b> · ${esc(h.title)}<br><span class="px-mut">${new Date(h.at).toLocaleString('vi-VN')}${h.sec ? ' · ' + fmtT(h.sec) : ''}</span></span>${T.tests[h.code] && h.sec ? `<a class="btn small ghost" href="#/phong-thi/ket-qua/${encodeURIComponent(h.code)}">xem lại</a>` : ''}</li>`).join('') || '<li><span class="f px-mut">Chưa làm đề nào.</span></li>'}</ul></div>`;
    $$('[data-hl]', main).forEach(b => b.onclick = () => { st.set('px-hist-l', b.dataset.hl); histView(main); });
  }
  async function miniStart(){
    await weeks();
    const t = TODAY(); const langs = ['zh', 'ko', 'en'].filter(l => lessonOn(t, l));
    const ls = langs.length ? langs : ['zh', 'ko', 'en'];
    let items = [], psgs = [];
    ls.forEach(l => { const p = buildPool(l, Math.ceil(10 / ls.length) + 1); if (!p) return; p.items.filter(x => x.psg == null && !x.say).slice(0, Math.ceil(10 / ls.length)).forEach(x => items.push(Object.assign({}, x, { sayLang: l }))); });
    items = shuffle(items).slice(0, 10);
    if (!items.length){ toast('Chưa có bài đã học để soạn đề mini.'); location.hash = '#/phong-thi'; return; }
    const test = finalize({ lang: ls[0], kind: 'bai', items, psgs }, 'Đề mini hôm nay · 10 câu trộn từ bài đã học', 10);
    T.tests[test.code] = test; saveT(); startExam(test);
  }
  VIEWS.thi = async (main, arg) => {
    if (arg !== 'dang-thi') document.body.classList.remove('px-full');
    if (EX && arg !== 'dang-thi' && arg !== 'ket-qua'){ if (EX.end > Date.now()){ location.hash = '#/phong-thi/dang-thi'; return; } grade(); return; }
    if (arg === 'dang-thi') return runView(main);
    if (arg === 'ket-qua') return resultView(main, route().rest[0]);
    if (arg === 'mini'){ main.innerHTML = '<p class="px-mut">◌ đang soạn đề mini…</p>'; return miniStart(); }
    if (arg === 'in') return inView(main, route().rest[0]);
    if (arg === 'kho') return khoView(main);
    if (arg === 'co-san') return coSanView(main);
    if (arg === 'lich-su') return histView(main);
    main.innerHTML = thiHead('lam') + formHTML(false) + `<div class="px-box"><h3>Gần đây</h3><ul class="px-list">${T.hist.slice(0, 5).map(h => `<li><span class="px-chip">${LG[h.lang] || ''}</span><span class="f"><b>${h.ok}/${h.n}</b> · ${esc(h.title)} <span class="px-mut">· ${new Date(h.at).toLocaleDateString('vi-VN')}</span></span></li>`).join('') || '<li><span class="f px-mut">Chưa làm đề nào.</span></li>'}</ul></div></div>`;
    bindForm(false);
  };
  addEventListener('keydown', e => {
    if (!EX || route().arg !== 'dang-thi' || e.target.closest('input, textarea, select')) return;
    const it = EX.test.items[EX.i];
    if (e.key === 'ArrowRight' && EX.i + 1 < EX.test.items.length){ EX.i++; st.set(EXK, EX); runView($('#main')); }
    else if (e.key === 'ArrowLeft' && EX.i){ EX.i--; st.set(EXK, EX); runView($('#main')); }
    else if (/^[1-5]$/.test(e.key) && it.t === 'mcq' && +e.key <= it.o.length){ EX.ans[it.n] = +e.key - 1; st.set(EXK, EX); runView($('#main')); }
  });

  /* ================================================================ 错 SỔ LỖI TRUNG TÂM ================ */
  const CHAT = st.get('px-loi-chat', []);
  let CTX = null;      // lỗi đang hỏi AI
  let FL = st.get('px-loi-f', { lang: '', src: '' });
  VIEWS.loi = (main, arg) => {
    importLesson();
    if (arg === 'on') return reviewView(main);
    const list = L.items.filter(x => (!FL.lang || x.lang === FL.lang) && (!FL.src || x.src === FL.src));
    const due = dueErr().length;
    const cnt = k => L.items.filter(x => x.src === k).length;
    main.innerHTML = loiHead('trung-tam') + `
      <div class="sl-cols"><div>
        <div class="px-box" style="display:flex;gap:14px;align-items:center;flex-wrap:wrap"><button class="btn" type="button" id="slGo" ${due ? '' : 'disabled'}>▶ Ôn ${due} lỗi đến hạn</button>
          <span class="px-mut">${L.items.length} lỗi · ${Object.keys(SRC).map(k => `${SRC[k]} ${cnt(k)}`).join(' · ')}</span></div>
        <div class="px-box"><h3>＋ Thêm lỗi từ web ngoài (study4, Coursera, đề giấy…)</h3>
          <p class="px-mut">Dán câu sai (câu hỏi, bạn chọn gì, đáp án đúng nếu biết) hoặc dán/chọn ảnh chụp màn hình. AI giải thích bẫy rồi đưa vào sổ.</p>
          <div class="px-row"><textarea id="slTxt" placeholder="Ví dụ: The manager asked that all reports ___ by Friday. (A) submit (B) be submitted … Tôi chọn A, đáp án B."></textarea></div>
          <div class="px-row"><input type="file" id="slImg" accept="image/*" multiple><select id="slLang"><option value="">tự nhận ngôn ngữ</option>${['en', 'zh', 'ko'].map(l => `<option value="${l}">${LN[l]}</option>`).join('')}</select><button class="btn small" type="button" id="slAdd">AI phân tích & thêm</button></div>
          <div class="px-imgs" id="slPrev"></div><div id="slOut"></div></div>
        <div class="px-tabs">${[['', 'mọi thứ tiếng'], ['en', 'EN Tiếng Anh'], ['zh', '中 Tiếng Trung'], ['ko', '한 Tiếng Hàn']].map(([k, n]) => `<button type="button" data-fl="${k}" class="${FL.lang === k ? 'on' : ''}">${n}</button>`).join('')}</div>
        <div class="px-tabs">${[['', 'mọi nguồn']].concat(Object.entries(SRC)).map(([k, n]) => `<button type="button" data-fs="${k}" class="${FL.src === k ? 'on' : ''}">${n}</button>`).join('')}</div>
        <div id="slList">${list.slice(0, 120).map(itemHTML).join('') || '<p class="px-mut">Chưa có lỗi nào ở đây.</p>'}${list.length > 120 ? `<p class="px-mut">… và ${list.length - 120} lỗi cũ hơn.</p>` : ''}</div>
      </div>${chatHTML()}</div></div>`;
    $('#slGo').onclick = () => { location.hash = '#/so-loi/on'; };
    $$('[data-fl]').forEach(b => b.onclick = () => { FL.lang = b.dataset.fl; st.set('px-loi-f', FL); VIEWS.loi(main); });
    $$('[data-fs]').forEach(b => b.onclick = () => { FL.src = b.dataset.fs; st.set('px-loi-f', FL); VIEWS.loi(main); });
    bindItems(main); bindChat();
    const imgs = [];
    const addImg = f => { if (!f || imgs.length >= 6) return; imgs.push(f); $('#slPrev').insertAdjacentHTML('beforeend', `<img src="${URL.createObjectURL(f)}" alt="">`); };
    $('#slImg').onchange = e => [...e.target.files].forEach(addImg);
    $('#slTxt').onpaste = e => { [...(e.clipboardData || {}).items || []].forEach(i => { if (i.type.startsWith('image/')) addImg(i.getAsFile()); }); };
    $('#slAdd').onclick = async () => {
      const txt = $('#slTxt').value.trim(), out = $('#slOut');
      if (!txt && !imgs.length){ toast('Dán câu sai hoặc thêm ảnh.'); return; }
      if (imgs.length && !AI.gem()){ out.innerHTML = aiSetupHTML('gem'); bindAiSetup(); return; }
      if (!AI.ready()){ out.innerHTML = aiSetupHTML(); bindAiSetup(); return; }
      out.innerHTML = '<p class="px-mut">◌ AI đang phân tích…</p>';
      try {
        const files = await Promise.all(imgs.map(fileB64));
        const r = await AI.ask(`Học viên người Việt dán (các) câu làm sai ở web luyện thi bên ngoài${files.length ? ' (xem ảnh)' : ''}:\n${txt}\n\nVới MỖI câu: xác định ngôn ngữ (en/zh/ko), chép lại câu hỏi (kèm phương án nếu có), học viên chọn gì, đáp án đúng (nếu học viên không ghi thì tự giải cẩn thận), giải thích tiếng Việt: vì sao đúng, BẪY ở đâu, mẹo nhớ ngắn.${$('#slLang').value ? ' Ngôn ngữ: ' + $('#slLang').value + '.' : ''}
Chỉ trả JSON: {"items":[{"lang":"en","q":"...","mine":"...","right":"...","why":"..."}]}`, { json: true, files });
        const its = ((r.data || {}).items || []).filter(x => x && (x.q || x.right));
        its.forEach(x => addErr({ lang: ['en', 'zh', 'ko'].includes(x.lang) ? x.lang : ($('#slLang').value || 'en'), src: 'ngoai', q: String(x.q || ''), mine: String(x.mine || ''), right: String(x.right || ''), why: String(x.why || '') }));
        toast(its.length ? `Đã thêm ${its.length} lỗi.` : 'AI không tách được câu nào.'); VIEWS.loi(main);
      } catch (e) { out.innerHTML = `<div class="px-err">${esc(e.message)}</div>`; if (e.setup){ out.insertAdjacentHTML('beforeend', aiSetupHTML(e.setup)); bindAiSetup(); } }
    };
  };
  function loiHead(sub, bare){
    const tabs = [['trung-tam', 'Sổ lỗi (mọi nguồn)', '#/so-loi'], ['ghi', 'Ghi chép & mẹo nhớ', '#/so/ghi'], ['loi', 'Lỗi trong bài (bản gốc)', '#/so/loi'], ['luu', 'Sao lưu', '#/so/luu']];
    return `<div class="px-wrap"><h1 class="h1">错 Sổ lỗi trung tâm</h1>
      <p class="lead">Mọi câu từng sai — trong bài học, Phòng thi, bài chấm ảnh, đề làm ở web ngoài, ghi chú video — ở một chỗ, lọc riêng từng thứ tiếng, tự hẹn ngày ôn lại (1 → 3 → 7 → 16 → 35 → 80 → 150 ngày). Sổ tay ghi chép và sao lưu cũng ở đây.</p>
      <div class="px-tabs">${tabs.map(([k, n, h]) => `<a href="${h}" class="${sub === k ? 'on' : ''}">${n}</a>`).join('')}</div>${bare ? '</div>' : ''}`;
  }
  function itemHTML(x){
    const zh = x.lang === 'zh';
    return `<div class="sl-item" data-id="${x.id}"><div class="q ${zh ? 'zh' : ''}">${esc(x.q)}</div>
      ${x.mine ? `<div>bạn: <span class="m">${esc(x.mine)}</span></div>` : ''}${x.right ? `<div>đúng: <span class="r">${esc(x.right)}</span></div>` : ''}${x.why ? `<div class="w">${esc(x.why)}</div>` : ''}
      <div class="meta"><span class="px-chip">${LG[x.lang] || ''} · ${SRC[x.src] || x.src}</span><span>${new Date(x.t).toLocaleDateString('vi-VN')}</span><span>${x.lv >= IV.length ? '✓ đã thuộc' : 'ôn lại ' + (x.due <= TODAY() ? 'hôm nay' : x.due.split('-').reverse().slice(0, 2).join('/'))}</span>
        ${x.link ? `<a href="${esc(x.link)}">mở video ↗</a>` : ''}<span style="flex:1"></span><button type="button" data-ask="${x.id}">✦ hỏi AI</button><button type="button" data-why="${x.id}" ${x.why ? 'hidden' : ''}>giải thích</button><button type="button" data-know="${x.id}">đã thuộc</button><button type="button" data-del="${x.id}">xoá</button></div></div>`;
  }
  function bindItems(main){
    const find = id => L.items.find(x => x.id === id);
    $$('[data-ask]', main).forEach(b => b.onclick = () => { CTX = find(b.dataset.ask); paintCtx(); $('#slQ').focus(); });
    $$('[data-why]', main).forEach(b => b.onclick = async () => {
      const x = find(b.dataset.why); if (!x) return; b.textContent = '…';
      try { const r = await AI.ask(`Giải thích ngắn bằng tiếng Việt (3–5 câu): vì sao đáp án đúng là đúng, học viên sai ở đâu, mẹo nhớ.\nCâu: ${x.q}\nHọc viên: ${x.mine}\nĐúng: ${x.right}`); x.why = r.text.trim(); saveL(); VIEWS.loi($('#main')); }
      catch (e) { toast(e.message); b.textContent = 'giải thích'; }
    });
    $$('[data-know]', main).forEach(b => b.onclick = () => { const x = find(b.dataset.know); x.lv = IV.length; x.due = dstr(new Date(Date.now() + 150 * DAY)); saveL(); toast('Đánh dấu đã thuộc — 150 ngày nữa nhắc lại một lần.'); VIEWS.loi($('#main')); });
    $$('[data-del]', main).forEach(b => b.onclick = () => { if (!confirm('Xoá lỗi này khỏi sổ?')) return; L.items = L.items.filter(x => x.id !== b.dataset.del); saveL(); VIEWS.loi($('#main')); });
  }
  function chatHTML(){
    return `<aside class="sl-chat"><h3>✦ Hỏi AI về lỗi sai</h3><div class="sl-log" id="slLog">${CHAT.map(m => `<div class="m ${m.r === 'me' ? 'me' : 'ai'}">${esc(m.t)}${m.by ? `<small>${esc(m.by)}</small>` : ''}</div>`).join('') || '<p class="px-mut">Bấm “✦ hỏi AI” ở một lỗi để hỏi về đúng câu đó, hoặc hỏi tự do: vì sao dùng 了 ở đây, khi nào dùng be submitted…</p>'}</div>
      <div class="sl-ctx" id="slCtx" hidden></div>
      <div class="sl-in"><textarea id="slQ" rows="1" placeholder="Hỏi… (Enter để gửi)"></textarea><button class="btn small" type="button" id="slSend">gửi</button></div>
      <div style="padding:0 12px 10px;display:flex;gap:10px"><button type="button" class="px-mut" id="slClr">xoá cuộc trò chuyện</button><button type="button" class="px-mut" id="slSet">⚙ AI</button></div></aside>`;
  }
  function paintCtx(){ const c = $('#slCtx'); if (!c) return; c.hidden = !CTX; if (CTX) c.innerHTML = `<span>đang hỏi về: ${esc(CTX.q.split('\n')[0])}</span><button type="button" id="slCtxX">✕</button>`; const x = $('#slCtxX'); if (x) x.onclick = () => { CTX = null; paintCtx(); }; }
  function bindChat(){
    const q = $('#slQ'), log = $('#slLog'); if (!q) return;
    log.scrollTop = log.scrollHeight; paintCtx();
    const send = async () => {
      const t = q.value.trim(); if (!t) return; q.value = '';
      const prompt = CTX ? `Bối cảnh — một lỗi trong sổ của học viên:\nCâu: ${CTX.q}\nHọc viên trả lời: ${CTX.mine}\nĐáp án đúng: ${CTX.right}\n${CTX.why ? 'Giải thích đã có: ' + CTX.why + '\n' : ''}\nCâu hỏi của học viên: ${t}\nTrả lời bằng tiếng Việt, ngắn gọn, có ví dụ.` : `Bạn là gia sư ngoại ngữ (Anh, Trung, Hàn) cho người Việt. Trả lời bằng tiếng Việt, ngắn gọn, có ví dụ.\n${t}`;
      CHAT.push({ r: 'me', t }); log.insertAdjacentHTML('beforeend', `<div class="m me">${esc(t)}</div><div class="m ai" id="slWait">◌ …</div>`); log.scrollTop = log.scrollHeight;
      try { const r = await AI.ask(prompt, { history: CHAT.slice(-9, -1).map(m => ({ r: m.r, t: m.t })) }); CHAT.push({ r: 'ai', t: r.text.trim(), by: r.by }); }
      catch (e) { CHAT.push({ r: 'ai', t: '✕ ' + e.message }); }
      st.set('px-loi-chat', CHAT.slice(-40)); CHAT.splice(0, Math.max(0, CHAT.length - 40));
      const w = $('#slWait'); if (w){ const m = CHAT[CHAT.length - 1]; w.removeAttribute('id'); w.innerHTML = esc(m.t) + (m.by ? `<small>${esc(m.by)}</small>` : ''); log.scrollTop = log.scrollHeight; }
    };
    q.onkeydown = e => { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing){ e.preventDefault(); send(); } };
    $('#slSend').onclick = send;
    $('#slClr').onclick = () => { CHAT.length = 0; st.set('px-loi-chat', []); log.innerHTML = ''; };
    $('#slSet').onclick = () => { log.insertAdjacentHTML('beforeend', aiSetupHTML()); bindAiSetup(); log.scrollTop = log.scrollHeight; };
  }
  let RV = null;
  function reviewView(main){
    if (!RV || !RV.q.length) RV = { q: shuffle(dueErr()).slice(0, 30).map(x => x.id), i: 0, ok: 0, show: false };
    const x = L.items.find(y => y.id === RV.q[RV.i]);
    if (!x){ main.innerHTML = `<div class="px-wrap"><h1 class="h1">✓ Ôn lỗi xong</h1><p class="lead">${RV.q.length ? `Nhớ ${RV.ok}/${RV.q.length} câu. Câu chưa nhớ sẽ quay lại ngày mai.` : 'Hôm nay không có lỗi nào đến hạn.'}</p><a class="btn" href="#/so-loi">Về Sổ lỗi</a></div>`; RV = null; return; }
    const zh = x.lang === 'zh';
    main.innerHTML = `<div class="px-wrap" style="max-width:760px"><p class="px-mut">Ôn lỗi · ${RV.i + 1}/${RV.q.length} · ${SRC[x.src] || ''}</p>
      <div class="ex-q"><div class="qq ${zh ? 'zh' : ''}">${esc(x.q)}</div>
        ${RV.show ? `<p>lần trước bạn: <span style="color:var(--rose-ink);text-decoration:line-through">${esc(x.mine)}</span></p><p>đúng: <b style="color:var(--mint-ink)">${esc(x.right)}</b></p>${x.why ? `<div class="ex-why">${esc(x.why)}</div>` : ''}
          <div class="ex-nav"><button class="btn ghost" type="button" id="rvNo">✕ vẫn nhầm (ôn lại mai)</button><button class="btn" type="button" id="rvYes">✓ nhớ rồi</button></div>`
        : `<div class="px-row"><input class="px-in" id="rvIn" placeholder="tự trả lời lại trước (không bắt buộc), rồi Enter" autocomplete="off"></div><div class="ex-nav"><span></span><button class="btn" type="button" id="rvShow">xem đáp án</button></div>`}</div></div>`;
    if (!RV.show){ const show = () => { RV.show = true; reviewView(main); }; $('#rvShow').onclick = show; const i = $('#rvIn'); i.focus(); i.onkeydown = e => { if (e.key === 'Enter') show(); }; return; }
    const next = good => {
      if (good){ x.lv = Math.min(IV.length, (x.lv || 0) + 1); x.ok = (x.ok || 0) + 1; RV.ok++; x.due = dstr(new Date(Date.now() + (IV[Math.min(x.lv, IV.length - 1)] || 150) * DAY)); }
      else { x.lv = 0; x.due = dstr(new Date(Date.now() + DAY)); }
      saveL(); RV.i++; RV.show = false; reviewView(main);
    };
    $('#rvYes').onclick = () => next(true); $('#rvNo').onclick = () => next(false);
  }

  /* ================================================================ ▶ XEM VIDEO ================ */
  const VK = 'px-vid-v1';
  const V = st.get(VK, { list: [] });
  const saveV = () => st.set(VK, V);
  let YTP = null, vCur = null, vTick = 0;
  const ytId = s => { s = String(s || '').trim(); const m = s.match(/(?:youtu\.be\/|v=|embed\/|shorts\/|live\/)([\w-]{11})/); return m ? m[1] : /^[\w-]{11}$/.test(s) ? s : null; };
  const ytT = s => { const m = String(s || '').match(/[?&]t=(\d+)/); return m ? +m[1] : 0; };
  function ytApi(){ return window.YT && window.YT.Player ? Promise.resolve() : new Promise(ok => { const prev = window.onYouTubeIframeAPIReady; window.onYouTubeIframeAPIReady = () => { if (prev) prev(); ok(); }; if (!$('#ytApi')){ const s = document.createElement('script'); s.id = 'ytApi'; s.src = 'https://www.youtube.com/iframe_api'; document.head.appendChild(s); } }); }
  async function suggested(){
    await weeks(); const out = [];
    const t = TODAY();
    for (let k = 0; k < 7; k++){ const d = dstr(new Date(Date.now() + k * DAY)); ['zh', 'ko', 'en'].forEach(l => { const ls = lessonOn(d, l); if (ls && ls.video && ytId(ls.video) && !out.some(o => o.id === ytId(ls.video))) out.push({ id: ytId(ls.video), url: ls.video, title: `${LN[l]} · ${ls.title || 'bài ' + d}`, d, lang: l }); }); }
    // video các bài trước chưa xem hết
    Object.values(WK || {}).forEach(w => Object.entries(w.days || {}).forEach(([d, x]) => { if (d < t) ['zh', 'ko', 'en'].forEach(l => { const ls = x[l]; const id = ls && ytId(ls.video); if (id && !out.some(o => o.id === id)){ const v = V.list.find(y => y.id === id); if (!v || !v.dur || v.pos < v.dur - 30) out.push({ id, url: ls.video, title: `${LN[l]} · ${ls.title || ''}`, d, lang: l, old: 1 }); } }); }));
    return out.slice(0, 12);
  }
  VIEWS.xem = async (main, arg) => {
    clearInterval(vTick); YTP = null;
    if (arg){ return playView(main, arg); }
    main.innerHTML = `<div class="px-wrap"><h1 class="h1">播 Xem video</h1><p class="lead">Xem ngay trong Phòng học, không phải mở YouTube: dán link video đang học dở hoặc muốn học hôm nay, hoặc chọn video của bài tuần. Máy nhớ chỗ đang xem; ghi chú gắn mốc thời gian.</p>
      <div class="px-box"><div class="px-row"><input id="vdUrl" placeholder="dán link YouTube (youtube.com/watch?v=… · youtu.be/…)"><button class="btn" type="button" id="vdGo">▶ xem</button></div></div>
      <h3 style="margin:6px 0 10px">Đang xem dở</h3><div class="vd-list" id="vdMine">${V.list.slice().sort((a, b) => b.at - a.at).slice(0, 12).map(vCard).join('') || '<p class="px-mut">Chưa có.</p>'}</div>
      <h3 style="margin:22px 0 10px">Video của bài tuần</h3><div class="vd-list" id="vdSug"><p class="px-mut">◌ …</p></div></div>`;
    const go = () => { const id = ytId($('#vdUrl').value); if (!id){ toast('Link YouTube chưa đúng.'); return; } const t0 = ytT($('#vdUrl').value); let v = V.list.find(x => x.id === id); if (!v){ v = { id, url: $('#vdUrl').value.trim(), title: '', pos: t0, dur: 0, at: Date.now(), notes: [] }; V.list.push(v); saveV(); } else if (t0) { v.pos = t0; saveV(); } location.hash = '#/xem/' + id; };
    $('#vdGo').onclick = go; $('#vdUrl').onkeydown = e => { if (e.key === 'Enter') go(); };
    bindCards(main);
    const sug = await suggested(); const box = $('#vdSug'); if (!box) return;
    box.innerHTML = sug.map(s => vCard(Object.assign({}, V.list.find(x => x.id === s.id) || {}, s))).join('') || '<p class="px-mut">Bài tuần này chưa có video (bot soạn bài sáng thứ Hai chỉ gắn video đã kiểm tra có thật).</p>';
    bindCards(main, sug);
  };
  function vCard(v){ const pct = v.dur ? Math.min(100, Math.round(v.pos / v.dur * 100)) : 0; return `<button type="button" class="it" data-vid="${esc(v.id)}"><img src="https://i.ytimg.com/vi/${esc(v.id)}/mqdefault.jpg" alt="" loading="lazy"><div class="bar"><i style="width:${pct}%"></i></div><div><b>${esc(v.title || 'video')}</b><br><span class="px-mut">${v.pos ? 'dừng ở ' + fmtT(v.pos) : 'chưa xem'}${v.notes && v.notes.length ? ' · ' + v.notes.length + ' ghi chú' : ''}${v.d ? ' · bài ' + v.d.slice(8) + '/' + v.d.slice(5, 7) : ''}</span></div></button>`; }
  function bindCards(main, sug){ $$('[data-vid]', main).forEach(b => b.onclick = () => { const id = b.dataset.vid; if (!V.list.some(x => x.id === id)){ const s = (sug || []).find(x => x.id === id) || {}; V.list.push({ id, url: s.url || '', title: s.title || '', pos: 0, dur: 0, at: Date.now(), notes: [] }); saveV(); } location.hash = '#/xem/' + id; }); }
  async function playView(main, id){
    let v = V.list.find(x => x.id === id);
    if (!v){ v = { id, url: '', title: '', pos: 0, dur: 0, at: Date.now(), notes: [] }; V.list.push(v); saveV(); }
    vCur = v; v.at = Date.now(); saveV();
    main.innerHTML = `<div class="px-wrap" style="max-width:1400px"><div class="px-row" style="margin:0 0 12px"><a class="btn small ghost" href="#/xem">← danh sách</a><b style="flex:1" id="vdT">${esc(v.title || '')}</b>
        <button class="btn small ghost" type="button" id="vdWide">▭ rạp (ẩn menu)</button><button class="btn small" type="button" id="vdFs">⛶ toàn màn hình</button></div>
      <div class="vd-wrap" id="vdWrap"><div class="vd-player"><div id="vdP"></div></div>
        <div class="vd-notes"><b>Ghi chú theo mốc thời gian</b><ul id="vdN"></ul>
          <textarea id="vdIn" placeholder="ghi chú… (Enter để lưu tại thời điểm đang xem, Shift+Enter xuống dòng)"></textarea>
          <div class="px-row" style="margin:0"><button class="btn small" type="button" id="vdAdd">＋ ghi tại <span id="vdAt">0:00</span></button><label class="px-mut"><input type="checkbox" id="vdPause" ${st.get('vd-pause', true) ? 'checked' : ''}> dừng video khi gõ</label></div>
          <p class="px-mut">Bấm mốc giờ để tua tới đó. “⊕ ôn” đưa ghi chú vào Sổ lỗi để được nhắc ôn lại (kèm link tua đúng đoạn).</p></div></div></div>`;
    const paintN = () => { const ul = $('#vdN'); if (!ul) return; ul.innerHTML = v.notes.slice().sort((a, b) => a.t - b.t).map(n => `<li><button class="t" type="button" data-t="${n.t}">${fmtT(n.t)}</button><span>${esc(n.s)}</span><button class="x" type="button" data-sr="${n.id}" title="Đưa vào Sổ lỗi để ôn">${n.sr ? '✓' : '⊕ ôn'}</button><button class="x" type="button" data-nx="${n.id}">✕</button></li>`).join('') || '<li class="px-mut">Chưa có ghi chú.</li>';
      $$('[data-t]', ul).forEach(b => b.onclick = () => { if (YTP && YTP.seekTo){ YTP.seekTo(+b.dataset.t, true); YTP.playVideo(); } });
      $$('[data-nx]', ul).forEach(b => b.onclick = () => { v.notes = v.notes.filter(n => n.id !== b.dataset.nx); saveV(); paintN(); });
      $$('[data-sr]', ul).forEach(b => b.onclick = () => { const n = v.notes.find(x => x.id === b.dataset.sr); if (!n || n.sr) return; addErr({ lang: 'zh', src: 'video', q: `${v.title || 'Video'} · ${fmtT(n.t)}\n${n.s}`, right: 'Xem lại đoạn video này và tự nói lại ý chính.', link: `#/xem/${v.id}` }); n.sr = 1; saveV(); paintN(); toast('Đã đưa vào Sổ lỗi để ôn.'); });
    };
    paintN();
    const add = () => { const s = $('#vdIn').value.trim(); if (!s) return; const t = YTP && YTP.getCurrentTime ? Math.floor(YTP.getCurrentTime()) : 0; v.notes.push({ id: uid(), t, s }); saveV(); $('#vdIn').value = ''; paintN(); if (YTP && $('#vdPause').checked && YTP.playVideo) YTP.playVideo(); };
    $('#vdAdd').onclick = add;
    $('#vdIn').onkeydown = e => { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing){ e.preventDefault(); add(); } };
    $('#vdIn').onfocus = () => { if (YTP && $('#vdPause').checked && YTP.pauseVideo && YTP.getPlayerState && YTP.getPlayerState() === 1) YTP.pauseVideo(); };
    $('#vdPause').onchange = e => st.set('vd-pause', e.target.checked);
    $('#vdFs').onclick = () => { const w = $('#vdWrap'); if (document.fullscreenElement) document.exitFullscreen(); else w.requestFullscreen().catch(() => {}); };
    $('#vdWide').onclick = () => { document.body.classList.toggle('px-full'); };
    await ytApi();
    if (route().name !== 'xem' || route().arg !== id) return;
    YTP = new YT.Player('vdP', { videoId: id, playerVars: { start: Math.max(0, Math.floor(v.pos || 0) - 2), rel: 0, modestbranding: 1, playsinline: 1 },
      events: { onReady: e => { try { const d = e.target.getVideoData(); if (d && d.title && !v.title){ v.title = d.title; saveV(); $('#vdT').textContent = d.title; } v.dur = e.target.getDuration() || v.dur; } catch (er) {} } } });
    clearInterval(vTick);
    vTick = setInterval(() => {
      if (route().name !== 'xem'){ clearInterval(vTick); document.body.classList.remove('px-full'); return; }
      if (!YTP || !YTP.getCurrentTime) return;
      const t = YTP.getCurrentTime(); const at = $('#vdAt'); if (at) at.textContent = fmtT(t);
      if (Math.abs(t - (v.pos || 0)) >= 3){ v.pos = Math.floor(t); v.dur = YTP.getDuration() || v.dur; saveV(); }
    }, 1000);
  }

  /* ================================================================ 工 TỪ CÔNG VIỆC ================ */
  const CK = 'px-cv-v1';
  const CS = st.get(CK, { lang: 'zh', tp: '', cards: {} });
  const saveC = () => st.set(CK, CS);
  function todayPhrases(){
    const t = TODAY(); let h = 0; for (const c of t) h = (h * 31 + c.charCodeAt(0)) >>> 0;
    const pick = (arr, k) => { const a = arr.slice(); const out = []; let x = h; while (out.length < k && a.length){ x = (x * 1103515245 + 12345) >>> 0; out.push(a.splice(x % a.length, 1)[0]); } return out; };
    return { zh: pick(CV.zh, 3), en: pick(CV.en, 1), ko: pick(CV.ko, 1) };
  }
  function cvItem(x, lang){
    return `<div class="cv-it"><div class="w ${lang}">${esc(x.w)} <button type="button" class="cv-say" data-say="${esc(x.w)}" data-l="${lang}">♪</button></div>
      ${x.p ? `<div class="p">${esc(x.p)}</div>` : ''}${x.hv ? `<div class="hv">${x.h ? esc(x.h) + ' · ' : ''}${esc(x.hv)}</div>` : ''}<div class="m">${esc(x.m)}</div>
      ${x.ex ? `<div class="cv-ex"><span class="${lang === 'zh' ? 'zh' : ''}">${esc(x.ex)}</span> <button type="button" class="cv-say" data-say="${esc(x.ex)}" data-l="${lang}">♪</button>${x.exp ? `<small>${esc(x.exp)}</small>` : ''}<small>${esc(x.exv)}</small></div>` : ''}</div>`;
  }
  VIEWS.cv = (main, arg) => {
    const bindSay = () => $$('[data-say]', main).forEach(b => b.onclick = () => speak(b.dataset.say, b.dataset.l));
    if (arg === 'hom-nay'){
      const P = todayPhrases();
      main.innerHTML = `<div class="px-wrap"><h1 class="h1">工 5 câu mang đi làm hôm nay</h1><p class="lead">Đọc to 2–3 lần, rồi dùng thật ngay trong ngày: 3 câu tiếng Trung nói với đồng nghiệp POWERCHINA, 1 cụm tiếng Anh cho biên bản họp / email, 1 câu tiếng Hàn.</p>
        <div class="cv-list">${P.zh.map(x => cvItem(x, 'zh')).join('')}${P.en.map(x => cvItem(x, 'en')).join('')}${P.ko.map(x => cvItem(x, 'ko')).join('')}</div>
        <p style="margin-top:16px"><a class="btn ghost" href="#/cong-viec">Xem toàn bộ từ công việc →</a></p></div>`;
      bindSay(); return;
    }
    const lang = CS.lang, all = CV[lang] || [], list = all.filter(x => !CS.tp || x.tp === CS.tp);
    const mode = arg === 'the' || arg === 'nhanh' ? arg : arg === 'bai-ai' ? 'ai' : 'ds';
    let body = '';
    if (mode === 'ds') body = `<div class="cv-list">${list.map(x => cvItem(x, lang)).join('')}</div>`;
    main.innerHTML = `<div class="px-wrap"><h1 class="h1">工 Từ công việc</h1><p class="lead">Từ và câu lấy thẳng từ việc bạn làm mỗi ngày — biên bản họp, hợp đồng, mua sắm, thương thảo, thanh toán, công trường nhà máy điện. Học ở đây, dùng ngay ở cơ quan. Phòng thi cũng lồng các từ này khi chọn chủ đề “công việc”.</p>
      <div class="px-tabs">${['zh', 'en', 'ko'].map(l => `<button type="button" data-cl="${l}" class="${lang === l ? 'on' : ''}">${LG[l]} ${LN[l]} (${(CV[l] || []).length})</button>`).join('')}</div>
      <div class="px-tabs">${[['', 'mọi chủ đề']].concat(CV.topics.map(t => [t[0], t[2] + ' ' + t[1]])).map(([k, n]) => `<button type="button" data-ct="${k}" class="${CS.tp === k ? 'on' : ''}">${n}</button>`).join('')}</div>
      <div class="px-tabs"><a href="#/cong-viec" class="${mode === 'ds' ? 'on' : ''}">danh sách</a><a href="#/cong-viec/the" class="${mode === 'the' ? 'on' : ''}">thẻ ôn (nhìn nghĩa → nhớ từ)</a><a href="#/cong-viec/nhanh" class="${mode === 'nhanh' ? 'on' : ''}">trắc nghiệm 10 câu</a><a href="#/cong-viec/hom-nay">5 câu hôm nay</a><a href="#/cong-viec/bai-ai" class="${mode === 'ai' ? 'on' : ''}">✦ bài AI theo công việc</a></div>
      <div id="cvBody">${body}</div></div>`;
    $$('[data-cl]', main).forEach(b => b.onclick = () => { CS.lang = b.dataset.cl; saveC(); VIEWS.cv(main, arg); });
    $$('[data-ct]', main).forEach(b => b.onclick = () => { CS.tp = b.dataset.ct; saveC(); VIEWS.cv(main, arg); });
    bindSay();
    if (mode === 'the') flash(list, lang);
    if (mode === 'nhanh') quick(list.length >= 4 ? list : all, all, lang);
    if (mode === 'ai') aiLesson(lang);
  };

  /* ---------- ✦ bài AI theo công việc: AI miễn phí soạn ngay trên máy, không tốn lượt Claude ---------- */
  const AIL_TP = [['hd', 'Hợp đồng (điều khoản, thương thảo, thay đổi, khiếu nại)'], ['ks', 'Kiểm soát dự án (tiến độ, chi phí, báo cáo, biên bản họp)'], ['dt', 'Đấu thầu & mua sắm (mời chào giá, đánh giá, trao thầu)'], ['tt', 'Thanh toán & quyết toán (HSTT, nghiệm thu khối lượng, bảo lãnh)']];
  const AIL_LV = { en: 'mức IELTS 6.5 / TOEIC 750–850', zh: 'mức HSK 2–3 (HSK 3.0), câu ngắn, từ chuyên ngành có giải thích', ko: 'mức TOPIK II cấp 3–4' };
  function ailPrompt(lang, tp){
    const topic = (AIL_TP.find(t => t[0] === tp) || AIL_TP[0])[1];
    const ph = lang === 'zh' ? 'pinyin có dấu' : lang === 'ko' ? 'phát âm thực tế nếu khác chữ viết, kèm Hán tự + Hán-Việt nếu là từ gốc Hán' : 'phiên âm IPA ngắn';
    return `Soạn MỘT bài học ${LN[lang]} ${AIL_LV[lang]} cho người Việt làm phòng hợp đồng & kiểm soát dự án của liên danh EPC (LILAMA – POWERCHINA) xây nhà máy điện khí LNG, chủ đề: ${topic}.
Gợi ý từ nên dùng: ${cvSample(lang, 8)}.
Yêu cầu: tình huống công việc thật (email, điều khoản, biên bản họp, báo cáo tiến độ, thư mời chào giá…); giải thích bằng tiếng Việt; đúng ngữ pháp chuẩn, không bịa thuật ngữ.${lang === 'zh' ? ' Câu tiếng Trung giản thể; trong "read" và "qs" không ghi pinyin.' : ''}
Chỉ trả JSON:
{"title":"tên bài ngắn","intro":"3–5 câu tiếng Việt: bài này học gì, dùng ở đâu trong công việc",
"vocab":[{"w":"từ/cụm","p":"${ph}","m":"nghĩa tiếng Việt","ex":"câu ví dụ trong công việc","exv":"dịch"}] (10–12 mục),
"grammar":[{"t":"mẫu ngữ pháp/cấu trúc","vi":"giải thích tiếng Việt, khi nào dùng, bẫy hay gặp","ex":[["câu","phiên âm hoặc \\"\\"","nghĩa"]]}] (2–3 mục, mỗi mục 2 ví dụ),
"read":{"title":"...","sents":[["câu gốc","dịch tiếng Việt"]]} (8–14 câu, là một văn bản công việc liền mạch),
"qs":[{"q":"...","o":["...","...","...","..."],"a":0,"why":"giải thích tiếng Việt"}] (8 câu: 4 hỏi về bài đọc, 4 về từ & ngữ pháp vừa học; đáp án rải đều),
"rw":[{"q":"câu tiếng Việt cần dịch sang ${LN[lang].toLowerCase()}","a":["đáp án 1","cách viết khác"]}] (4 câu),
"write":"một đề viết ngắn 60–120 từ/chữ: viết email, đoạn biên bản hoặc điều khoản theo tình huống cụ thể"}`;
  }
  async function aiLesson(lang){
    const box = $('#cvBody');
    const tp = st.get('px-ail-tp', 'hd');
    const key = `px-ail-${TODAY()}-${lang}-${tp}`;
    const L0 = st.get(key, null);
    box.innerHTML = `<div class="px-box"><h3>✦ Bài học AI theo công việc · ${LN[lang]}</h3>
      <p class="px-mut">AI miễn phí (máy chủ AI chung / Gemini) soạn ngay trên máy — không tốn lượt Claude. Mỗi ngày mỗi chủ đề một bài, lưu lại trên máy; muốn bài khác thì bấm “soạn bài khác”. Bài chính của tuần vẫn do bot sáng thứ Hai soạn.</p>
      <div class="px-tabs" style="margin:8px 0 0">${AIL_TP.map(t => `<button type="button" data-tp="${t[0]}" class="${tp === t[0] ? 'on' : ''}">${t[1].split(' (')[0]}</button>`).join('')}</div>
      <div class="px-row"><button class="btn" type="button" id="ailGo">${L0 ? '↻ soạn bài khác' : '✦ soạn bài hôm nay'}</button><span class="px-mut" id="ailMsg"></span></div></div><div id="ailOut"></div>`;
    $$('[data-tp]', box).forEach(b => b.onclick = () => { st.set('px-ail-tp', b.dataset.tp); aiLesson(lang); });
    const run = async () => {
      if (!AI.ready()){ $('#ailOut').innerHTML = aiSetupHTML(); bindAiSetup(() => aiLesson(lang)); return; }
      $('#ailGo').disabled = true; $('#ailMsg').textContent = 'AI đang soạn bài… (khoảng 20–60 giây)';
      try {
        const r = await AI.ask(ailPrompt(lang, tp), { json: true });
        const d = r.data || {};
        if (!Array.isArray(d.vocab) || !d.read) throw new Error('AI trả bài thiếu phần — bấm soạn lại.');
        d.by = r.by; st.set(key, d);
        try { Object.keys(localStorage).filter(k => k.startsWith('px-ail-') && k.slice(7, 17) < dstr(new Date(Date.now() - 14 * DAY))).forEach(k => localStorage.removeItem(k)); } catch (e) {}
        aiLesson(lang);
      } catch (e) { $('#ailGo').disabled = false; $('#ailMsg').innerHTML = `<span class="px-err">${esc(e.message)}</span>`; }
    };
    $('#ailGo').onclick = run;
    if (L0) renderAil(L0, lang, key);
  }
  function renderAil(d, lang, key){
    const out = $('#ailOut'), zh = lang === 'zh' ? 'zh' : '';
    const arr = a => Array.isArray(a) ? a : [];
    out.innerHTML = `<div class="px-box"><h3>${esc(d.title || 'Bài học')}</h3><p style="white-space:pre-wrap">${esc(d.intro || '')}</p>${d.by ? `<p class="px-mut">soạn bởi ${esc(d.by)}</p>` : ''}</div>
      <h3 class="px-lh">1 · Từ mới</h3><div class="cv-list">${arr(d.vocab).map(v => cvItem({ w: v.w, p: v.p, m: v.m, ex: v.ex, exv: v.exv }, lang)).join('')}</div>
      <h3 class="px-lh">2 · Ngữ pháp & cấu trúc</h3>${arr(d.grammar).map(g => `<div class="px-box"><b>${esc(g.t)}</b><p style="white-space:pre-wrap;margin-top:4px">${esc(g.vi)}</p>${arr(g.ex).map(e => `<div class="cv-it" style="box-shadow:none;margin-top:6px"><span class="${zh}">${esc(e[0])}</span> <button type="button" class="cv-say" data-say="${esc(e[0])}" data-l="${lang}">♪</button>${e[1] ? `<br><span class="px-mut">${esc(e[1])}</span>` : ''}<br><span class="px-mut">${esc(e[2] || '')}</span></div>`).join('')}</div>`).join('')}
      <h3 class="px-lh">3 · Bài đọc · ${esc((d.read || {}).title || '')} <button class="btn small ghost" type="button" id="ailTr">hiện / ẩn bản dịch</button> <button class="btn small ghost" type="button" id="ailSay">♪ nghe cả bài</button></h3>
      <div class="px-box">${arr((d.read || {}).sents).map(x => `<p class="${zh}" style="margin:6px 0;${zh ? 'font-family:var(--han);font-size:19px' : 'font-size:16.5px'}">${esc(x[0])}<br><span class="px-mut ail-tr" hidden style="font-family:var(--sans);font-size:14px">${esc(x[1])}</span></p>`).join('')}</div>
      <h3 class="px-lh">4 · Trắc nghiệm</h3>${arr(d.qs).filter(okItem).map((q, i) => `<div class="ex-q" style="margin-bottom:10px"><span class="n">Câu ${i + 1}</span><div class="qq ${zh}" style="font-size:16.5px">${esc(q.q)}</div><div class="ex-opts ${zh}">${q.o.map((o, k) => `<button type="button" data-q="${i}" data-k="${k}">${'ABCD'[k]}. ${esc(o)}</button>`).join('')}</div><div class="ex-why" hidden data-w="${i}">${esc(q.why || '')}</div></div>`).join('')}
      <h3 class="px-lh">5 · Viết lại câu (Việt → ${esc(LN[lang])})</h3>${arr(d.rw).map((x, i) => `<div class="ex-q" style="margin-bottom:10px"><div class="qq" style="font-size:16px">${esc(x.q)}</div><div class="px-row"><textarea class="px-in ${zh}" data-rw="${i}" rows="2"></textarea></div><div class="px-row"><button class="btn small ghost" type="button" data-rws="${i}">xem đáp án</button><button class="btn small" type="button" data-rwa="${i}">✦ AI chấm</button></div><div class="ex-why" hidden data-rwo="${i}"></div></div>`).join('')}
      ${d.write ? `<h3 class="px-lh">6 · Viết</h3><div class="ex-q"><p style="white-space:pre-wrap">${esc(d.write)}</p><div class="px-row"><textarea class="px-in ${zh}" id="ailW" rows="6"></textarea></div><div class="px-row"><button class="btn small" type="button" id="ailWg">✦ AI chữa bài</button></div><div class="ex-why" hidden id="ailWo"></div></div>` : ''}`;
    $$('[data-say]', out).forEach(b => b.onclick = () => speak(b.dataset.say, b.dataset.l));
    $('#ailTr').onclick = () => $$('.ail-tr', out).forEach(e => { e.hidden = !e.hidden; });
    $('#ailSay').onclick = () => speak(arr((d.read || {}).sents).map(x => x[0]).join(lang === 'en' ? ' ' : ''), lang);
    const qs = arr(d.qs).filter(okItem);
    $$('[data-q]', out).forEach(b => b.onclick = () => {
      const i = +b.dataset.q, q = qs[i], k = +b.dataset.k;
      $$(`[data-q="${i}"]`, out).forEach(x => { x.disabled = true; if (+x.dataset.k === +q.a) x.classList.add('right'); });
      if (k !== +q.a){ b.classList.add('wrong'); addErr({ lang, src: 'bai', q: q.q + '\n' + q.o.map((o, j) => `${'ABCD'[j]}. ${o}`).join('\n'), mine: `${'ABCD'[k]}. ${q.o[k]}`, right: `${'ABCD'[q.a]}. ${q.o[q.a]}`, why: q.why || '' }); }
      $(`[data-w="${i}"]`, out).hidden = false;
    });
    const rws = arr(d.rw);
    $$('[data-rws]', out).forEach(b => b.onclick = () => { const i = +b.dataset.rws, o = $(`[data-rwo="${i}"]`, out); o.hidden = false; o.textContent = 'Đáp án tham khảo: ' + [].concat(rws[i].a || []).join(' / '); });
    const grade = async (task, mine, o) => {
      if (!mine.trim()){ toast('Viết câu trả lời trước đã.'); return; }
      o.hidden = false; o.textContent = '◌ AI đang chấm…';
      try { const r = await AI.ask(`Chấm bài ${LN[lang]} của học viên người Việt (bối cảnh: hợp đồng, kiểm soát dự án, đấu thầu ở dự án EPC). Đề: ${task}\nBài làm: ${mine}\nTrả lời tiếng Việt, ngắn gọn: [Đúng/Sai/Gần đúng] → lỗi cụ thể (ngữ pháp, từ, văn phong công việc) → bản sửa tự nhiên${lang === 'zh' ? ' kèm pinyin' : ''}.`); o.textContent = r.text.trim(); return r.text; }
      catch (e) { o.textContent = '✕ ' + e.message; }
    };
    $$('[data-rwa]', out).forEach(b => b.onclick = async () => {
      const i = +b.dataset.rwa, mine = $(`[data-rw="${i}"]`, out).value;
      const t = await grade(`Dịch sang ${LN[lang]}: ${rws[i].q} (đáp án tham khảo: ${[].concat(rws[i].a || []).join(' / ')})`, mine, $(`[data-rwo="${i}"]`, out));
      if (t && !/^\s*\[?\s*Đúng\]?/i.test(t)) addErr({ lang, src: 'bai', q: 'Dịch: ' + rws[i].q, mine, right: [].concat(rws[i].a || []).join(' / '), why: t.trim().slice(0, 800) });
    });
    const wg = $('#ailWg'); if (wg) wg.onclick = () => grade(d.write, $('#ailW').value, $('#ailWo'));
  }
  function flash(list, lang){
    const now = Date.now();
    const due = shuffle(list.filter(x => !CS.cards[x.id] || CS.cards[x.id].due <= now)).slice(0, 15);
    let i = 0, ok = 0;
    const box = $('#cvBody');
    const show = back => {
      const x = due[i];
      if (!x){ box.innerHTML = `<div class="cv-flash"><b>✓ Xong ${due.length} thẻ (${ok} nhớ).</b><p class="px-mut">${due.length ? 'Thẻ chưa nhớ quay lại ngày mai.' : 'Không có thẻ đến hạn ở chủ đề này.'}</p></div>`; return; }
      box.innerHTML = `<div class="cv-flash"><p class="px-mut">${i + 1}/${due.length}</p><div class="front">${esc(x.m)}</div>${back ? `<div class="back">${cvItem(x, lang)}</div><div class="ex-nav" style="justify-content:center"><button class="btn ghost" type="button" id="fNo">chưa nhớ</button><button class="btn" type="button" id="fOk">nhớ rồi</button></div>` : `<p class="px-mut" style="margin-top:12px">Nói to từ ${LN[lang].toLowerCase()} trong đầu trước…</p><button class="btn" type="button" id="fShow" style="margin-top:12px">lật thẻ</button>`}</div>`;
      if (!back){ $('#fShow').onclick = () => show(true); return; }
      $$('[data-say]', box).forEach(b => b.onclick = () => speak(b.dataset.say, b.dataset.l));
      speak(x.w, lang);
      const rate = g => { const c = CS.cards[x.id] || { lv: 0 }; c.lv = g ? Math.min(6, c.lv + 1) : 0; c.due = Date.now() + (g ? [1, 3, 7, 16, 35, 80, 150][c.lv] : 1) * DAY - 36e5; CS.cards[x.id] = c; saveC(); if (g) ok++; i++; show(false); };
      $('#fOk').onclick = () => rate(true); $('#fNo').onclick = () => rate(false);
    };
    show(false);
  }
  function quick(list, all, lang){
    const qs = shuffle(list).slice(0, 10); let i = 0, ok = 0;
    const box = $('#cvBody');
    const show = () => {
      const x = qs[i];
      if (!x){ box.innerHTML = `<div class="cv-flash"><b>${ok}/${qs.length} câu đúng.</b><p class="px-mut">Câu sai đã vào Sổ lỗi.</p><button class="btn" type="button" id="qAgain" style="margin-top:10px">làm lượt khác</button></div>`; $('#qAgain').onclick = () => quick(list, all, lang); return; }
      const opts = shuffle([x].concat(shuffle(all.filter(y => y.id !== x.id)).slice(0, 3)));
      const rev = i % 2 === 1;   // xen kẽ: nhìn từ chọn nghĩa / nhìn nghĩa chọn từ
      box.innerHTML = `<div class="cv-flash" style="text-align:left"><p class="px-mut">${i + 1}/${qs.length} · ${rev ? 'chọn từ đúng nghĩa' : 'chọn nghĩa đúng'}</p><div class="front ${lang === 'zh' && !rev ? 'han' : ''}" style="${lang === 'zh' && !rev ? 'font-family:var(--han);font-size:28px' : ''}">${esc(rev ? x.m : x.w)}</div>
        <div class="ex-opts ${lang === 'zh' && rev ? 'zh' : ''}" style="margin-top:14px">${opts.map((o, k) => `<button type="button" data-k="${k}">${esc(rev ? o.w : o.m)}</button>`).join('')}</div><div id="qWhy"></div></div>`;
      $$('[data-k]', box).forEach(b => b.onclick = () => {
        const pick = opts[+b.dataset.k], good = pick.id === x.id;
        $$('[data-k]', box).forEach(bb => { bb.disabled = true; if (opts[+bb.dataset.k].id === x.id) bb.classList.add('right'); });
        if (!good){ b.classList.add('wrong'); addErr({ lang, src: 'bai', q: (rev ? 'Từ nào nghĩa là: ' + x.m : 'Nghĩa của: ' + x.w), mine: rev ? pick.w : pick.m, right: rev ? x.w : x.m, why: x.ex ? `${x.ex}${x.exp ? ' (' + x.exp + ')' : ''} — ${x.exv}` : '' }); } else ok++;
        $('#qWhy').innerHTML = cvItem(x, lang) + `<div class="ex-nav"><span></span><button class="btn" type="button" id="qNext">tiếp →</button></div>`;
        $$('#qWhy [data-say]').forEach(s => s.onclick = () => speak(s.dataset.say, s.dataset.l));
        $('#qNext').onclick = () => { i++; show(); };
      });
    };
    show();
  }

  /* ================================================================ khởi động ================ */
  function boot(){
    const s = document.createElement('style'); s.textContent = css; document.head.appendChild(s);
    addNav();
    const main = $('#main');
    if (main) new MutationObserver(() => { ensureHero(); embedOld(); markNav(); }).observe(main, { childList: true });
    weeks().then(() => { const h = $('#pxHero'); if (h && !st.get(QK, null)){ h.outerHTML = heroHTML(); const g = $('#pxGo'); if (g) g.onclick = startQueue; } });
    ensureHero(); embedOld(); markNav(); paintQ();
    addEventListener('hashchange', () => { markNav(); paintQ(); if (route().name !== 'phong-thi' && route().name !== 'xem') document.body.classList.remove('px-full'); });
    // đang thi dở (tải lại trang): quay về bài
    if (EX && route().name !== 'phong-thi'){ toast('Bạn đang thi dở — đồng hồ vẫn chạy. Mở Phòng thi để làm tiếp.'); }
  }
  // phòng học còn khoá (màn hình đen) → đợi mở khoá rồi mới hiện thanh bước / nhắc thi dở
  function start(){
    if (!document.body.classList.contains('hoc-locked')) return boot();
    const mo = new MutationObserver(() => { if (!document.body.classList.contains('hoc-locked')){ mo.disconnect(); boot(); } });
    mo.observe(document.body, { attributes: true, attributeFilter: ['class'] });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
