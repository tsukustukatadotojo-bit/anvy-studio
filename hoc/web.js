/* Phòng học · 🚀 Bệ phóng (12/2026) — mục MỚI, nằm riêng trong file này, không sửa mục cũ.
   Một chỗ bấm là mở: web đã đăng ký (Prep, Quizlet IELTS, Parroto), web làm đề / luyện đề / học từ (Anh · Trung · Hàn), web cho công việc.
   Ghi lại lần mở gần nhất + chuỗi ngày liên tục + nhiệm vụ hôm nay theo thứ. Lưu ở trình duyệt, khoá 'web-v1'. */
(() => {
  'use strict';
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const esc = t => String(t == null ? '' : t).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const pad = n => String(n).padStart(2, '0');
  const dstr = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const TODAY = () => dstr(new Date());
  const KEY = 'web-v1';
  const S = (() => { try { return Object.assign({ last: {}, days: [], n: {} }, JSON.parse(localStorage.getItem(KEY)) || {}); } catch (e) { return { last: {}, days: [], n: {} }; } })();
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} };

  /* [id, tên, link, chữ trên ô, việc nên làm, màu] */
  const MINE = [
    ['prep', 'Prep', 'https://app.prepedu.com/vi/learning-dashboard', 'P', 'Học 1 bài trên lộ trình Prep', 'sky'],
    ['quizlet', 'Quizlet · IELTS', 'https://quizlet.com/user/HaVy1208/sets', 'Q', 'Lướt 1 bộ thẻ IELTS (15 phút)', 'lilac'],
    ['parroto', 'Parroto · từ vựng', 'https://parroto.app/vocabulary', 'Pa', 'Ôn từ + nghe chép 1 đoạn', 'mint'],
    ['lop', 'Lớp C&E · tiếng Trung', '#/lop', '班', 'Học lại buổi vừa học trên lớp', 'peach'],
  ];
  const WORK = [
    ['sprint', 'Sprint Zero', 'https://sprint-zero-opal.vercel.app/#/level/w1-l01/from-home', 'SZ', 'Học kiến thức mới cho công việc'],
    ['camie', 'Camie Kit', 'https://kit.camie.vn/', 'CK', 'Bộ công cụ hỗ trợ công việc'],
  ];
  const SITES = {
 "en": [
  [
   "✎ Làm đề · thi thử",
   [
    [
     "Study4",
     "https://study4.com/tests/",
     "S4",
     "IELTS · TOEIC"
    ],
    [
     "IELTS Online Tests",
     "https://ieltsonlinetests.com/",
     "IO",
     "IELTS"
    ],
    [
     "TOEIC Test Pro",
     "https://toeic-testpro.com/",
     "TP",
     "TOEIC"
    ],
    [
     "EngExam",
     "https://www.engexam.info/",
     "EE",
     "IELTS · TOEIC · TOEFL"
    ],
    [
     "Exam English",
     "https://www.examenglish.com/",
     "EX",
     "A1–C2"
    ],
    [
     "Test-English",
     "https://test-english.com/",
     "TE",
     "A1–C1"
    ]
   ]
  ],
  [
   "♪ Nghe · nói · chép chính tả",
   [
    [
     "Parroto",
     "https://parroto.app/vi/dashboard",
     "PR",
     "dictation · shadowing"
    ],
    [
     "Corodomo",
     "https://corodomo.com/",
     "CO",
     "video · dictation · shadowing"
    ],
    [
     "ShadowingEnglish",
     "https://shadowingenglish.com/vi",
     "SE",
     "shadowing qua YouTube"
    ],
    [
     "Daily Dictation",
     "https://dailydictation.com/",
     "DD",
     "nghe chép chính tả"
    ],
    [
     "ELLLO",
     "https://elllo.org/",
     "EL",
     "nghe hội thoại thật"
    ]
   ]
  ],
  [
   "▤ Từ vựng · học · tra cứu",
   [
    [
     "British Council LearnEnglish",
     "https://learnenglish.britishcouncil.org/",
     "BC",
     "cơ bản → nâng cao"
    ],
    [
     "BBC Learning English",
     "https://www.bbc.co.uk/learningenglish/",
     "BBC",
     "A2 → C1"
    ],
    [
     "Write & Improve (Cambridge)",
     "https://writeandimprove.com/",
     "W&I",
     "viết"
    ],
    [
     "Perfect English Grammar",
     "https://www.perfect-english-grammar.com/",
     "PG",
     "ngữ pháp"
    ],
    [
     "VOA Learning English",
     "https://learningenglish.voanews.com/",
     "VOA",
     "đọc · nghe"
    ],
    [
     "YouGlish",
     "https://youglish.com/",
     "YG",
     "phát âm"
    ],
    [
     "Oxford Learner's Dictionaries",
     "https://www.oxfordlearnersdictionaries.com/",
     "OX",
     "tra cứu"
    ]
   ]
  ]
 ],
 "zh": [
  [
   "✎ Làm đề · thi thử",
   [
    [
     "Chinese Test · HSK chính thức",
     "https://www.chinesetest.cn/",
     "考",
     "HSK 1–9"
    ],
    [
     "Mock Tangce · thi thử chính thức",
     "https://mock.tangce.cn/",
     "模",
     "HSK 1–6"
    ],
    [
     "StudyCLI · thi thử HSK 3.0",
     "https://studycli.org/vi/chinese-tools/hsk-1-practice-test/",
     "CLI",
     "HSK 3.0"
    ],
    [
     "HSK Online",
     "https://hskonline.com/vi",
     "HO",
     "HSK 1–6"
    ],
    [
     "Mandarin Bean",
     "https://mandarinbean.com/",
     "豆",
     "HSK 1–6"
    ],
    [
     "HSK Academy",
     "https://hsk.academy/",
     "HA",
     "HSK 1–6"
    ]
   ]
  ],
  [
   "♪ Nghe · nói · chép chính tả",
   [
    [
     "Baolingo",
     "https://baolingo.app/",
     "宝",
     "dictation · shadowing · HSK"
    ],
    [
     "Corodomo",
     "https://corodomo.com/",
     "CO",
     "video · dictation · shadowing"
    ]
   ]
  ],
  [
   "▤ Từ vựng · học · tra cứu",
   [
    [
     "Chinese Grammar Wiki",
     "https://resources.allsetlearning.com/chinese/grammar/",
     "语",
     "A1 → C1"
    ],
    [
     "Hanzi Yuan · 汉字源",
     "https://hanziyuan.net/",
     "源",
     "nguồn gốc chữ"
    ],
    [
     "Hanzii · Trung–Việt",
     "https://hanzii.net/",
     "汉",
     "tra cứu"
    ],
    [
     "Arch Chinese",
     "https://www.archchinese.com/",
     "笔",
     "viết chữ"
    ],
    [
     "Yoyo Chinese · bảng pinyin",
     "https://yoyochinese.com/chinese-learning-tools/Mandarin-Chinese-pronunciation-lesson/pinyin-chart-table",
     "拼",
     "nhập môn"
    ],
    [
     "Chinese Reading Practice",
     "https://chinesereadingpractice.com/",
     "读",
     "HSK 1 → 6"
    ],
    [
     "MDBG",
     "https://www.mdbg.net/chinese/dictionary",
     "MD",
     "tra cứu"
    ]
   ]
  ]
 ],
 "ko": [
  [
   "✎ Làm đề · thi thử",
   [
    [
     "TOPIK chính thức · 기출문제",
     "https://www.topik.go.kr/",
     "시",
     "TOPIK I · II"
    ],
    [
     "TOPIK Guide",
     "https://www.topikguide.com/",
     "TG",
     "TOPIK I · II"
    ],
    [
     "Arno · TOPIK",
     "https://goarno.io/vi/topik",
     "AR",
     "TOPIK"
    ],
    [
     "Korean Topik",
     "https://www.koreantopik.com/",
     "KT",
     "TOPIK 3–6"
    ]
   ]
  ],
  [
   "♪ Nghe · nói · chép chính tả",
   [
    [
     "Corodomo",
     "https://corodomo.com/",
     "CO",
     "video · dictation · shadowing"
    ]
   ]
  ],
  [
   "▤ Từ vựng · học · tra cứu",
   [
    [
     "How to Study Korean",
     "https://www.howtostudykorean.com/",
     "HS",
     "từ 0 → cao cấp"
    ],
    [
     "Nuri-Sejong (King Sejong)",
     "https://nuri.iksi.or.kr/",
     "세",
     "sơ → cao cấp"
    ],
    [
     "Talk To Me In Korean",
     "https://talktomeinkorean.com/",
     "TT",
     "cơ bản → trung cấp"
    ],
    [
     "한국어기초사전 · Hàn–Việt",
     "https://krdict.korean.go.kr/vie/mainAction",
     "사",
     "tra cứu"
    ],
    [
     "Naver từ điển Hàn–Việt",
     "https://dict.naver.com/kovidict/",
     "N",
     "tra cứu"
    ]
   ]
  ]
 ]
};
  /* nhiệm vụ hôm nay theo thứ (0 = CN) — lớp tiếng Trung T2-4-6 */
  const PLAN = { 1: ['lop', 'quizlet'], 2: ['prep', 'parroto'], 3: ['lop', 'quizlet'], 4: ['prep', 'parroto'], 5: ['lop', 'quizlet'], 6: ['prep', 'Study4'], 0: ['quizlet'] };

  const ago = t => { if (!t) return 'chưa mở lần nào'; const d = Math.round((Date.now() - t) / 864e5); return d <= 0 ? 'đã mở hôm nay ✓' : d === 1 ? 'mở hôm qua' : `${d} ngày chưa mở`; };
  function streak(){ const set = new Set(S.days); let n = 0; const d = new Date(); if (!set.has(dstr(d))) d.setDate(d.getDate() - 1); while (set.has(dstr(d))){ n++; d.setDate(d.getDate() - 1); } return n; }
  function hit(id){ S.last[id] = Date.now(); S.n[id] = (S.n[id] || 0) + 1; const t = TODAY(); if (!S.days.includes(t)) S.days = [...S.days, t].slice(-400); save(); }

  const css = document.createElement('style');
  css.textContent = `
  .wb-top{display:flex;gap:14px;align-items:stretch;margin:6px 0 18px;flex-wrap:wrap}
  .wb-streak{background:var(--ink);color:#fff;border-radius:var(--r-lg);padding:16px 20px;min-width:190px}
  .wb-streak b{display:block;font-size:38px;line-height:1;font-weight:800;letter-spacing:-.02em}
  .wb-streak span{font-size:13px;opacity:.8}
  .wb-week{display:flex;gap:5px;margin-top:10px}.wb-week i{width:16px;height:16px;border-radius:5px;background:rgba(255,255,255,.18)}.wb-week i.on{background:#ffd76a}
  .wb-today{flex:1;min-width:300px;background:var(--card);border-radius:var(--r-lg);box-shadow:var(--sh);padding:16px 18px}
  .wb-today h3{font-size:15px;font-weight:800;margin-bottom:8px}
  .wb-task{display:flex;align-items:center;gap:10px;padding:7px 0;border-bottom:1px dashed var(--line);text-decoration:none;color:var(--ink)}
  .wb-task:last-child{border:0}.wb-task .ck{width:22px;height:22px;border-radius:7px;border:2px solid var(--line-2);display:grid;place-items:center;font-size:13px;flex:none}
  .wb-task.done .ck{background:var(--mint);border-color:var(--mint-ink)}.wb-task.done .tx{text-decoration:line-through;color:var(--ink-3)}
  .wb-mine{display:grid;grid-template-columns:repeat(4,1fr);gap:14px;margin-bottom:22px}
  .wb-big{position:relative;display:flex;flex-direction:column;gap:8px;text-decoration:none;color:var(--ink);border-radius:22px;padding:18px;min-height:168px;box-shadow:var(--sh);transition:transform .15s,box-shadow .15s}
  .wb-big:hover{transform:translateY(-4px) rotate(-.4deg);box-shadow:0 14px 30px rgba(0,0,0,.12)}
  .wb-big .lg{width:52px;height:52px;border-radius:16px;background:rgba(255,255,255,.75);display:grid;place-items:center;font-weight:800;font-size:20px}
  .wb-big .nm{font-size:18px;font-weight:800;letter-spacing:-.01em}
  .wb-big .do{font-size:13.5px;line-height:1.35}
  .wb-big .ag{margin-top:auto;font-size:12px;font-weight:700;opacity:.75}
  .wb-big .go{position:absolute;top:16px;right:16px;font-size:13px;font-weight:800;background:rgba(255,255,255,.8);border-radius:999px;padding:4px 10px}
  .wb-big.cold .ag{color:#b4232c;opacity:1}
  .wb-big.sky{background:var(--sky)}.wb-big.lilac{background:var(--lilac)}.wb-big.mint{background:var(--mint)}.wb-big.peach{background:var(--peach)}
  .wb-h{display:flex;align-items:center;justify-content:space-between;margin:6px 0 10px}
  .wb-h h2{font-size:17px;font-weight:800}
  .wb-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(220px,1fr));gap:10px;margin-bottom:16px}
  .wb-it{display:flex;gap:11px;align-items:center;background:var(--card);border:1px solid var(--line);border-radius:15px;padding:11px 13px;text-decoration:none;color:var(--ink);transition:border-color .15s,transform .15s}
  .wb-it:hover{border-color:var(--ink);transform:translateY(-2px)}
  .wb-it .ic{width:38px;height:38px;border-radius:11px;background:var(--panel);display:grid;place-items:center;font-weight:800;font-size:13px;flex:none}
  .wb-it b{display:block;font-size:14px;font-weight:800}.wb-it small{display:block;color:var(--ink-3);font-size:12px}
  .wb-it .new{margin-left:auto;font-size:10.5px;font-weight:800;color:var(--rose-ink);background:var(--rose);border-radius:999px;padding:2px 7px;flex:none}
  .wb-sec{font-size:12.5px;font-weight:800;color:var(--ink-3);margin:12px 0 8px;letter-spacing:.02em}
  .wb-work .wb-it{background:var(--butter);border-color:transparent}
  @media (max-width:1150px){ .wb-mine{grid-template-columns:repeat(2,1fr)} }`;
  document.head.appendChild(css);

  function addNav(){
    const nav = $('#nav'); if (!nav || nav.querySelector('[data-r="web"]')) return;
    const a = document.createElement('a'); a.href = '#/web'; a.dataset.r = 'web'; a.innerHTML = '<span class="ic butter">🚀</span>Bệ phóng · web học &amp; luyện đề';
    nav.appendChild(a);
    [['web-zh', '考', 'peach', 'Web luyện đề · 中文'], ['web-ko', '시', 'mint', 'Web luyện đề · 한국어'], ['web-en', 'S4', 'sky', 'Web luyện đề · English']].forEach(([r, ic, c, t]) => {
      if (nav.querySelector(`[data-r="${r}"]`)) return;
      const b = document.createElement('a'); b.href = '#/' + r; b.dataset.r = r; b.innerHTML = `<span class="ic ${c}">${ic}</span>${t}`; nav.appendChild(b);
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', addNav); else addNav();
  setTimeout(addNav, 400);

  let tab = (() => { try { return localStorage.getItem('web-tab') || 'en'; } catch (e) { return 'en'; } })();
  window.HOC_VIEWS = Object.assign(window.HOC_VIEWS || {}, { web: main => view(main), 'web-en': main => viewLang(main, 'en'), 'web-zh': main => viewLang(main, 'zh'), 'web-ko': main => viewLang(main, 'ko') });

  /* trang riêng cho từng ngôn ngữ — nằm đúng trong nhóm Tiếng Trung / Hàn / Anh của thanh trái */
  const LMINE = { en: ['prep', 'quizlet', 'parroto'], zh: ['lop'], ko: [] };
  const LNAME = { en: ['English', 'Tiếng Anh · IELTS / TOEIC'], zh: ['中文', 'Tiếng Trung · HSK'], ko: ['한국어', 'Tiếng Hàn · TOPIK'] };
  function viewLang(main, lg){
    const top = typeof window.topHTML === 'function' ? window.topHTML() : '';
    const link = (id, url, cls, inner) => `<a class="${cls}" data-id="${esc(id)}" href="${esc(url)}" ${url.startsWith('#') ? '' : 'target="_blank" rel="noopener noreferrer"'}>${inner}</a>`;
    const item = it => link(it[0], it[1], 'wb-it', `<span class="ic">${esc(it[2])}</span><span><b>${esc(it[0])}</b><small>${esc(it[3])}</small></span>${S.last[it[0]] ? '' : '<span class="new">chưa thử</span>'}`);
    const mine = MINE.filter(m => LMINE[lg].includes(m[0]));
    const total = SITES[lg].reduce((n, g) => n + g[1].length, 0);
    main.innerHTML = top + `<h1 class="h1">Web luyện đề · ${esc(LNAME[lg][0])}</h1>
      <p class="lead">${esc(LNAME[lg][1])} — ${total} trang làm đề, luyện nghe và học từ. Bấm là mở tab mới; trang nào chưa thử có nhãn đỏ.</p>
      ${mine.length ? `<div class="wb-h"><h2>★ Của tôi · đã đăng ký</h2></div><div class="wb-mine" style="grid-template-columns:repeat(${Math.max(mine.length, 3)},1fr)">${mine.map(m => { const cold = !S.last[m[0]] || Date.now() - S.last[m[0]] > 3 * 864e5;
        return link(m[0], m[2], `wb-big ${m[5]} ${cold ? 'cold' : ''}`, `<span class="go">Mở ↗</span><span class="lg">${esc(m[3])}</span><span class="nm">${esc(m[1])}</span><span class="do">${esc(m[4])}</span><span class="ag">${ago(S.last[m[0]])}</span>`); }).join('')}</div>` : ''}
      ${SITES[lg].map(([h, list]) => `<div class="wb-h"><h2>${h}</h2><span class="lp-muted" style="font-size:13px">${list.length} trang</span></div><div class="wb-grid">${list.map(item).join('')}</div>`).join('')}
      <p class="lp-muted" style="margin-top:6px;font-size:13px">Xem cả 3 thứ tiếng + nhiệm vụ hôm nay ở <a href="#/web">🚀 Bệ phóng</a>.</p>`;
    $$('a[data-id]', main).forEach(a => a.addEventListener('click', () => { hit(a.dataset.id); if (!a.getAttribute('href').startsWith('#')) setTimeout(() => viewLang(main, lg), 300); }));
    $$('#nav a[data-r]').forEach(a => a.classList.toggle('on', a.dataset.r === 'web-' + lg));
  }

  function view(main){
    const top = typeof window.topHTML === 'function' ? window.topHTML() : '';
    const dow = new Date().getDay(); const plan = PLAN[dow] || [];
    const byId = Object.fromEntries([...MINE.map(m => [m[0], { id: m[0], name: m[1], url: m[2], doo: m[4] }]), ['Study4', { id: 'Study4', name: 'Study4', url: 'https://study4.com/tests/', doo: 'Làm 1 đề IELTS/TOEIC có bấm giờ' }]]);
    const todayDone = id => S.last[id] && dstr(new Date(S.last[id])) === TODAY();
    const st = streak();
    const week = Array.from({ length: 7 }, (_, k) => { const d = new Date(); d.setDate(d.getDate() - 6 + k); return S.days.includes(dstr(d)); });
    const link = (id, url, cls, inner) => `<a class="${cls}" data-id="${esc(id)}" href="${esc(url)}" ${url.startsWith('#') ? '' : 'target="_blank" rel="noopener noreferrer"'}>${inner}</a>`;
    const item = it => link(it[0], it[1], 'wb-it', `<span class="ic">${esc(it[2])}</span><span><b>${esc(it[0])}</b><small>${esc(it[3])}</small></span>${S.last[it[0]] ? '' : '<span class="new">chưa thử</span>'}`);
    main.innerHTML = top + `<h1 class="h1">Bệ phóng</h1>
      <p class="lead">Bấm là mở — web đã đăng ký, web làm đề, luyện đề, học từ và cho công việc. Mỗi lần bấm được tính vào chuỗi ngày học.</p>
      <div class="wb-top">
        <div class="wb-streak"><b>${st} 🔥</b><span>ngày liên tục có mở web học</span><div class="wb-week">${week.map(o => `<i class="${o ? 'on' : ''}"></i>`).join('')}</div></div>
        <div class="wb-today"><h3>Nhiệm vụ hôm nay · ${['Chủ nhật', 'Thứ 2', 'Thứ 3', 'Thứ 4', 'Thứ 5', 'Thứ 6', 'Thứ 7'][dow]}</h3>
          ${plan.map(id => { const x = byId[id]; return x ? link(x.id, x.url, 'wb-task ' + (todayDone(x.id) ? 'done' : ''), `<span class="ck">${todayDone(x.id) ? '✓' : ''}</span><span class="tx"><b>${esc(x.name)}</b> — ${esc(x.doo)}</span>`) : ''; }).join('')}
        </div>
      </div>
      <div class="wb-h"><h2>★ Của tôi · đã đăng ký</h2></div>
      <div class="wb-mine">${MINE.map(m => { const cold = !S.last[m[0]] || Date.now() - S.last[m[0]] > 3 * 864e5;
        return link(m[0], m[2], `wb-big ${m[5]} ${cold ? 'cold' : ''}`, `<span class="go">Mở ↗</span><span class="lg">${esc(m[3])}</span><span class="nm">${esc(m[1])}</span><span class="do">${esc(m[4])}</span><span class="ag">${ago(S.last[m[0]])}</span>`); }).join('')}</div>
      <div class="wb-h"><h2>Làm đề · luyện đề · học từ</h2><div class="tabs" style="margin:0">${[['en', 'English'], ['zh', '中文'], ['ko', '한국어']].map(t => `<button data-t="${t[0]}" class="${t[0] === tab ? 'on' : ''}">${t[1]}</button>`).join('')}</div></div>
      ${SITES[tab].map(([h, list]) => `<div class="wb-sec">${h}</div><div class="wb-grid">${list.map(item).join('')}</div>`).join('')}
      <div class="wb-h"><h2>⚒ Cho công việc</h2></div>
      <div class="wb-grid wb-work">${WORK.map(w => link(w[0], w[2], 'wb-it', `<span class="ic">${esc(w[3])}</span><span><b>${esc(w[1])}</b><small>${esc(w[4])}</small></span>`)).join('')}</div>`;
    $$('.tabs [data-t]', main).forEach(b => b.onclick = () => { tab = b.dataset.t; try { localStorage.setItem('web-tab', tab); } catch (e) {} view(main); });
    $$('a[data-id]', main).forEach(a => a.addEventListener('click', () => { hit(a.dataset.id); if (!a.getAttribute('href').startsWith('#')) setTimeout(() => view(main), 300); }));
    $$('#nav a[data-r]').forEach(a => a.classList.toggle('on', a.dataset.r === 'web'));
  }
})();
