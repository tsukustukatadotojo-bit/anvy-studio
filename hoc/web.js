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
    ['duo', 'Duolingo · tiếng Trung', 'https://vi.duolingo.com/learn', '🦉', 'Giữ chuỗi 🔥 · 1 bài mỗi ngày', 'mint'],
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
  @media (max-width:1150px){ .wb-mine{grid-template-columns:repeat(2,1fr)} }
  .wl-hero{position:relative;overflow:hidden;border-radius:28px;padding:26px 28px;margin:2px 0 16px;display:flex;gap:20px;align-items:center;justify-content:space-between;flex-wrap:wrap;box-shadow:var(--sh)}
  .wl-hero.wl-sky{background:linear-gradient(120deg,var(--sky),#e9f2ff 60%,var(--lilac))}
  .wl-hero.wl-peach{background:linear-gradient(120deg,var(--peach),#fff1e4 55%,var(--rose))}
  .wl-hero.wl-mint{background:linear-gradient(120deg,var(--mint),#ecfbf3 55%,var(--sky))}
  .wl-wm{position:absolute;right:-10px;bottom:-60px;font-family:var(--han);font-size:240px;line-height:1;opacity:.12;pointer-events:none;font-weight:700}
  .wl-hero::before,.wl-hero::after{content:"";position:absolute;border-radius:50%;background:rgba(255,255,255,.45);pointer-events:none}
  .wl-hero::before{width:140px;height:140px;left:-40px;top:-50px}.wl-hero::after{width:70px;height:70px;left:45%;bottom:-30px}
  .wl-hl{position:relative;z-index:1;min-width:280px;flex:1}
  .wl-kick{font-size:12.5px;font-weight:800;letter-spacing:.06em;text-transform:uppercase;opacity:.7}
  .wl-h1{font-size:44px;font-weight:800;letter-spacing:-.03em;line-height:1.05;margin:4px 0 8px}
  .wl-q{font-size:17px;font-weight:600}.wl-q span[lang=zh],.wl-q span[lang=ko]{font-family:var(--han);font-size:20px}
  .wl-q small{display:block;font-size:13px;font-weight:500;opacity:.75;margin-top:2px}
  .wl-stats{position:relative;z-index:1;display:flex;gap:12px}
  .wl-st{background:rgba(255,255,255,.72);backdrop-filter:blur(6px);border-radius:20px;padding:12px 16px;min-width:112px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:4px;position:relative;overflow:hidden}
  .wl-st b{font-size:30px;font-weight:800;line-height:1}.wl-st b i{font-style:normal;font-size:16px;opacity:.6;margin-left:2px}
  .wl-st span{font-size:12px;font-weight:700;opacity:.7}
  .wl-st em{position:absolute;left:0;bottom:0;height:4px;width:var(--p);background:var(--ink)}
  .wl-wk{display:flex;gap:3px;margin-top:2px}.wl-wk i{width:9px;height:9px;border-radius:3px;background:rgba(0,0,0,.12)}.wl-wk i.on{background:#f0a400}
  .wl-go{margin-left:auto;font-size:12px;font-weight:800;opacity:.55}
  .wb-task:hover .wl-go{opacity:1}
  .wl-cnt{font-size:12.5px;font-weight:700;color:var(--ink-3)}
  .wl-g0 .wb-it .ic{background:var(--butter)}.wl-g1 .wb-it .ic{background:var(--mint)}.wl-g2 .wb-it .ic{background:var(--lilac)}
  .wb-it:hover .ic{transform:rotate(-6deg) scale(1.08)}.wb-it .ic{transition:transform .15s}
  .wb-task{border-radius:12px;padding:8px 8px}.wb-task:hover{background:var(--panel)}
  .pt-wrap{background:var(--card);border-radius:var(--r-lg);box-shadow:var(--sh);padding:16px 18px;margin-bottom:22px}
  .pt-bar{height:10px;border-radius:99px;background:var(--panel);overflow:hidden;margin-bottom:14px}.pt-bar i{display:block;height:100%;background:linear-gradient(90deg,#4f8cff,#7c5cff);border-radius:99px}
  .pt-row{display:grid;grid-template-columns:1.5fr repeat(4,1fr);gap:12px}
  .pt-c{border:1px solid var(--line);border-radius:18px;padding:13px 14px;display:flex;flex-direction:column;gap:8px;background:var(--card)}
  .pt-c.big{background:linear-gradient(135deg,var(--sky),var(--lilac));border-color:transparent}
  .pt-c.td{outline:3px solid #4f8cff}.pt-c.dn{opacity:.55}
  .pt-ch{display:flex;justify-content:space-between;align-items:baseline}.pt-ch b{font-size:16px;font-weight:800}.pt-c.big .pt-ch b{font-size:22px}
  .pt-d{font-size:12px;font-weight:700;color:var(--ink-3)}
  .pt-c ul{margin:0;padding-left:16px;font-size:13px;line-height:1.4}.pt-c.big ul{font-size:14.5px;font-weight:600}
  .pt-cf{margin-top:auto;display:flex;justify-content:space-between;align-items:center;gap:6px}
  .pt-sk{font-size:11px;font-weight:800;border-radius:99px;padding:3px 9px;background:var(--panel)}
  .pt-sk.sky{background:var(--sky)}.pt-sk.mint{background:var(--mint)}.pt-sk.butter{background:var(--butter)}.pt-sk.peach{background:var(--peach)}.pt-sk.lilac{background:var(--lilac)}
  .pt-ck{font:inherit;font-size:12px;font-weight:800;border:0;border-radius:99px;padding:5px 11px;background:var(--ink);color:#fff;cursor:pointer;white-space:nowrap}.pt-c.dn .pt-ck{background:var(--mint-ink)}
  .pt-ob{font-size:12px;font-weight:800;border-radius:99px;padding:5px 10px;background:var(--butter);color:var(--ink);text-decoration:none;margin-left:auto;white-space:nowrap}
  .pt-ft{display:flex;align-items:center;gap:12px;margin-top:14px;flex-wrap:wrap}
  .pt-open{font-weight:800;font-size:13.5px;color:#fff;background:#2f6bff;border-radius:99px;padding:8px 16px;text-decoration:none}
  .pt-tg{font:inherit;font-size:13px;font-weight:700;border:1px solid var(--line-2);background:var(--card);border-radius:99px;padding:7px 14px;cursor:pointer}
  .pt-note{font-size:12px;color:var(--ink-3);margin-left:auto}
  .pt-all{display:flex;flex-direction:column;gap:2px}
  .pt-li{display:grid;grid-template-columns:26px 30px 78px 1fr auto;gap:8px;align-items:center;padding:6px 8px;border-radius:10px;font-size:13px}.pt-li:hover{background:var(--panel)}
  .pt-li.dn .pt-t{text-decoration:line-through;color:var(--ink-3)}.pt-li.td{background:var(--sky)}
  .pt-b{width:22px;height:22px;border-radius:7px;border:2px solid var(--line-2);background:none;cursor:pointer;font-weight:800;padding:0}.pt-li.dn .pt-b{background:var(--mint);border-color:var(--mint-ink)}
  @media (max-width:1150px){ .pt-row{grid-template-columns:1fr 1fr} .pt-row .pt-c.big{grid-column:1/-1} }
  @media (max-width:1150px){ .wl-h1{font-size:34px} .wl-wm{font-size:170px} }`;
  document.head.appendChild(css);

  function addNav(){
    const nav = $('#nav'); if (!nav) return;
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
  /* nhiệm vụ hôm nay của từng thứ tiếng: [tên trang / id, việc làm] theo thứ (0 = CN) */
  const LPLAN = {
    en: { 1: [['quizlet', 'Lướt 1 bộ thẻ IELTS · 15 phút'], ['Daily Dictation', 'Chép chính tả 1 đoạn']], 2: [['prep', 'Học 1 bài trên lộ trình'], ['parroto', 'Ôn từ + nghe chép']], 3: [['quizlet', '1 bộ thẻ IELTS'], ['Write & Improve (Cambridge)', 'Viết 1 đoạn 120 từ, cho máy chấm']], 4: [['prep', 'Học 1 bài'], ['parroto', 'Ôn từ + nghe chép']], 5: [['quizlet', '1 bộ thẻ IELTS'], ['BBC Learning English', '1 bài 6 phút']], 6: [['Study4', 'Làm 1 đề IELTS/TOEIC bấm giờ'], ['prep', 'Chữa lỗi sai trong đề']], 0: [['quizlet', 'Ôn nhẹ 1 bộ thẻ']] },
    zh: { 1: [['lop', 'Học lại buổi vừa học trên lớp'], ['HSK Online', 'Làm 10 câu đúng trình độ']], 2: [['Baolingo', 'Nghe chép 10 phút'], ['Hanzii · Trung–Việt', 'Tra & lưu 5 từ mới']], 3: [['lop', 'Học lại buổi vừa học'], ['Mandarin Bean', 'Đọc 1 bài ngắn']], 4: [['Baolingo', 'Nghe chép 10 phút'], ['Chinese Grammar Wiki', '1 điểm ngữ pháp của bài']], 5: [['lop', 'Học lại buổi vừa học'], ['StudyCLI · thi thử HSK 3.0', '1 phần đề thi thử']], 6: [['Mock Tangce · thi thử chính thức', 'Làm 1 đề có bấm giờ']], 0: [['Hanzi Yuan · 汉字源', 'Xem nguồn gốc 3 chữ vừa học']] },
    ko: { 1: [['How to Study Korean', 'Đọc 1 bài']], 2: [['Talk To Me In Korean', '1 bài nghe ngắn']], 3: [['How to Study Korean', 'Đọc 1 bài']], 4: [['Nuri-Sejong (King Sejong)', '1 bài trên lớp online']], 5: [['한국어기초사전 · Hàn–Việt', 'Tra & lưu 5 từ']], 6: [['TOPIK Guide', 'Làm 1 phần đề TOPIK']], 0: [['Talk To Me In Korean', 'Nghe thư giãn 1 bài']] },
  };
  /* Duolingo: nhiệm vụ giữ chuỗi mỗi ngày trên trang 中文 */
  Object.values(LPLAN.zh).forEach(a => { if (!a.some(t => t[0] === 'duo')) a.unshift(['duo', 'Giữ chuỗi 🔥 · làm 1 bài Duolingo']); });
  const LMINE = { en: ['prep', 'quizlet', 'parroto'], zh: ['duo', 'prep', 'lop'], ko: [] };
  const LNAME = { en: ['English', 'Tiếng Anh · IELTS / TOEIC', 'A', 'sky', 'Little by little, a little becomes a lot.', 'Từng chút một, ít sẽ thành nhiều.'],
    zh: ['中文', 'Tiếng Trung · HSK', '学', 'peach', '学而时习之，不亦说乎', 'Học rồi thường xuyên ôn lại, chẳng phải vui sao? — Luận Ngữ'],
    ko: ['한국어', 'Tiếng Hàn · TOPIK', '한', 'mint', '천 리 길도 한 걸음부터', 'Đường nghìn dặm cũng bắt đầu từ một bước chân.'] };
  const DOW = ['Chủ nhật', 'Thứ 2', 'Thứ 3', 'Thứ 4', 'Thứ 5', 'Thứ 6', 'Thứ 7'];
  function viewLang(main, lg){
    const top = typeof window.topHTML === 'function' ? window.topHTML() : '';
    const N = LNAME[lg];
    const link = (id, url, cls, inner) => `<a class="${cls}" data-id="${esc(id)}" href="${esc(url)}" ${url.startsWith('#') ? '' : 'target="_blank" rel="noopener noreferrer"'}>${inner}</a>`;
    const item = it => link(it[0], it[1], 'wb-it', `<span class="ic">${esc(it[2])}</span><span><b>${esc(it[0])}</b><small>${esc(it[3])}</small></span>${S.last[it[0]] ? '' : '<span class="new">chưa thử</span>'}`);
    const mine = MINE.filter(m => LMINE[lg].includes(m[0]));
    const all = SITES[lg].flatMap(g => g[1]);
    const find = id => { const m = MINE.find(x => x[0] === id); if (m) return { id, name: m[1], url: m[2] }; const x = all.find(y => y[0] === id); return x ? { id, name: x[0], url: x[1] } : null; };
    const dow = new Date().getDay();
    let plan = (LPLAN[lg][dow] || []).slice();
    const PT = PREPS[lg] && PREPS[lg].PT(), ptToday = PT ? PT.rows.find(r => r[1] === TODAY()) : null;
    if (ptToday){ plan = plan.filter(p => p[0] !== 'prep'); plan.unshift(['prep', `Buổi ${ptToday[0]} · ${ptToday[2][0]}`]); }
    const tasks = plan.map(([id, doo]) => Object.assign(find(id) || {}, { doo })).filter(t => t.url);
    const isToday = id => S.last[id] && dstr(new Date(S.last[id])) === TODAY();
    const done = tasks.filter(t => isToday(t.id)).length;
    const tried = all.filter(x => S.last[x[0]]).length + mine.filter(m => S.last[m[0]]).length, tot = all.length + mine.length;
    const ids = new Set([...all.map(x => x[0]), ...mine.map(m => m[0])]);
    const wk = Array.from({ length: 7 }, (_, k) => { const d = new Date(); d.setDate(d.getDate() - 6 + k); const ds = dstr(d); return [...ids].some(i => S.last[i] && dstr(new Date(S.last[i])) === ds) || (k === 6 && false); });
    const st = streak();
    const ring = (v, t) => { const r = 26, c = 2 * Math.PI * r, f = t ? v / t : 0; return `<svg width="68" height="68" viewBox="0 0 68 68"><circle cx="34" cy="34" r="${r}" fill="none" stroke="rgba(0,0,0,.1)" stroke-width="7"/><circle cx="34" cy="34" r="${r}" fill="none" stroke="currentColor" stroke-width="7" stroke-linecap="round" stroke-dasharray="${c * f} ${c}" transform="rotate(-90 34 34)"/><text x="34" y="39" text-anchor="middle" font-size="15" font-weight="800" fill="currentColor">${v}/${t}</text></svg>`; };
    main.innerHTML = top + `
      <div class="wl-hero wl-${N[3]}"><span class="wl-wm" aria-hidden="true">${esc(N[2])}</span>
        <div class="wl-hl"><div class="wl-kick">Web luyện đề · ${esc(N[1])}</div><h1 class="wl-h1">${esc(N[0])}</h1>
          <p class="wl-q"><span lang="${lg === 'en' ? 'en' : lg === 'zh' ? 'zh' : 'ko'}">${esc(N[4])}</span><small>${esc(N[5])}</small></p></div>
        <div class="wl-stats">
          <div class="wl-st"><b>${st}<i>🔥</i></b><span>ngày liên tục</span><div class="wl-wk">${wk.map(o => `<i class="${o ? 'on' : ''}"></i>`).join('')}</div></div>
          <div class="wl-st ring">${ring(done, tasks.length)}<span>nhiệm vụ hôm nay</span></div>
          <div class="wl-st"><b>${tried}<i>/${tot}</i></b><span>trang đã thử</span><em style="--p:${tot ? Math.round(tried / tot * 100) : 0}%"></em></div>
        </div>
      </div>
      <div class="wb-top">
        <div class="wb-today"><h3>Nhiệm vụ hôm nay · ${DOW[dow]} ${done === tasks.length && tasks.length ? '· xong hết 🎉' : ''}</h3>
          ${tasks.map(t => link(t.id, t.url, 'wb-task ' + (isToday(t.id) ? 'done' : ''), `<span class="ck">${isToday(t.id) ? '✓' : ''}</span><span class="tx"><b>${esc(t.name)}</b> — ${esc(t.doo)}</span><span class="wl-go">mở ↗</span>`)).join('') || '<p class="lp-muted">Hôm nay nghỉ — mở bất kỳ trang nào bên dưới cũng được tính.</p>'}
        </div>
      </div>
      ${PREPS[lg] ? prepBlock(lg) : ''}
      ${mine.length ? `<div class="wb-h"><h2>★ Của tôi · đã đăng ký</h2></div><div class="wb-mine" style="grid-template-columns:repeat(${Math.max(mine.length, 3)},1fr)">${mine.map(m => { const cold = !S.last[m[0]] || Date.now() - S.last[m[0]] > 3 * 864e5;
        return link(m[0], m[2], `wb-big ${m[5]} ${cold ? 'cold' : ''}`, `<span class="go">Mở ↗</span><span class="lg">${esc(m[3])}</span><span class="nm">${esc(m[1])}</span><span class="do">${esc(m[4])}</span><span class="ag">${ago(S.last[m[0]])}</span>`); }).join('')}</div>` : ''}
      ${SITES[lg].map(([h, list], gi) => `<div class="wb-h"><h2>${h}</h2><span class="wl-cnt">${list.filter(x => S.last[x[0]]).length}/${list.length} đã thử</span></div><div class="wb-grid wl-g${gi}">${list.map(item).join('')}</div>`).join('')}
      ${lg === 'en' ? `<div class="wb-h"><h2>⚒ Cho công việc</h2><span class="wl-cnt">tiếng Anh chuyên ngành &amp; công cụ</span></div>
      <div class="wb-grid wb-work">${WORK.map(w => link(w[0], w[2], 'wb-it', `<span class="ic">${esc(w[3])}</span><span><b>${esc(w[1])}</b><small>${esc(w[4])}</small></span>`)).join('')}</div>` : ''}
      `;
    $$('a[data-id]', main).forEach(a => a.addEventListener('click', () => { hit(a.dataset.id); if (!a.getAttribute('href').startsWith('#')) setTimeout(() => viewLang(main, lg), 300); }));
    $$('#nav a[data-r]').forEach(a => a.classList.toggle('on', a.dataset.r === 'web-' + lg));
    $$('[data-pt]', main).forEach(b => b.addEventListener('click', e => { e.preventDefault(); const n = b.dataset.pt, P = pts(lg); P.done[n] = !P.done[n]; ptSave(lg); viewLang(main, lg); }));
    const tg = $('#pt-all', main); if (tg) tg.addEventListener('click', () => { const P = pts(lg); P.open = !P.open; ptSave(lg); viewLang(main, lg); });
  }

  /* ---- Lộ trình Prep TOEIC: lịch 52 buổi, tự tick khi học xong ---- */
  /* ---- và Lộ trình Prep HSK (chặng HSK 1) trên trang 中文 ---- */
  const PREPS = { en: { PT: () => window.PREP_TOEIC, key: 'prep-toeic-v1' }, zh: { PT: () => window.PREP_HSK, key: 'prep-hsk-v1' } };
  const PTST = {};
  function pts(lg){ if (PTST[lg]) return PTST[lg]; let o; try { o = JSON.parse(localStorage.getItem(PREPS[lg].key)); } catch (e) {} o = o || { done: {}, open: false };
    const PT = PREPS[lg].PT(); if (PT && !o.seeded){ Object.entries(PT.prepDone || {}).forEach(([n, v]) => { if (v >= 6) o.done[n] = true; }); o.seeded = 1; } return (PTST[lg] = o); }
  function ptSave(lg){ try { localStorage.setItem(PREPS[lg].key, JSON.stringify(pts(lg))); } catch (e) {} }
  const SKC = { Listening: 'sky', Reading: 'mint', Vocabulary: 'butter', Speaking: 'peach', Writing: 'lilac', Pronunciation: 'peach', Grammar: 'sky' };
  const fmtD = d => { const x = new Date(d + 'T00:00:00'); return `${DOW[x.getDay()].replace('Chủ nhật', 'CN')}, ${x.getDate()}/${x.getMonth() + 1}`; };
  function prepBlock(lg){
    const PT = PREPS[lg].PT(); if (!PT) return ''; const PTS = pts(lg);
    const R = PT.rows, tot = R.length, nd = R.filter(r => PTS.done[r[0]]).length, t = TODAY();
    const nxt = R.find(r => !PTS.done[r[0]]);
    const late = R.filter(r => !PTS.done[r[0]] && r[1] < t).length;
    const card = (r, big) => { const dn = !!PTS.done[r[0]], td = r[1] === t;
      return `<div class="pt-c ${dn ? 'dn' : ''} ${td ? 'td' : ''} ${big ? 'big' : ''}"><div class="pt-ch"><b>Buổi ${r[0]}</b><span class="pt-d">${td ? 'Hôm nay' : fmtD(r[1])}</span></div>
        <ul>${r[2].map(x => `<li>${esc(x)}</li>`).join('')}</ul>
        <div class="pt-cf"><span class="pt-sk ${SKC[r[3]] || ''}">${esc(r[3])}</span>${lg === 'zh' && window.PREP_HSK_BAI ? `<a class="pt-ob" href="#/hsk-prep/${r[0]}/bai">Ôn bài</a>` : ''}<button class="pt-ck" data-pt="${r[0]}" title="Đánh dấu đã học">${dn ? '✓ Đã học' : 'Tick xong'}</button></div></div>`; };
    const up = nxt ? R.filter(r => r[0] > nxt[0]).slice(0, 4) : [];
    const months = {}; R.forEach(r => { const k = r[1].slice(0, 7); (months[k] = months[k] || []).push(r); });
    return `<div class="wb-h"><h2>🎯 Lộ trình Prep · ${esc(PT.course)}</h2><span class="wl-cnt">${nd}/${tot} buổi${late ? ` · <b style="color:#b4232c">trễ ${late} buổi</b>` : ''}</span></div>
      <div class="pt-wrap">
        <div class="pt-bar"><i style="width:${Math.round(nd / tot * 100)}%"></i></div>
        <div class="pt-row">${nxt ? card(nxt, true) : '<div class="pt-c big dn"><b>Xong cả lộ trình 🎉</b></div>'}${up.map(r => card(r)).join('')}</div>
        <div class="pt-ft"><a class="pt-open" data-id="prep" href="https://app.prepedu.com/vi/learning-dashboard" target="_blank" rel="noopener noreferrer">Vào học trên Prep ↗</a>
          ${lg === 'zh' && window.PREP_HSK_BAI ? '<a class="pt-tg" style="text-decoration:none;color:var(--ink)" href="#/hsk-prep">📘 Bài ôn 13 buổi</a>' : ''}
          <button id="pt-all" class="pt-tg">${PTS.open ? 'Thu gọn' : `Xem cả ${tot} buổi`}</button>
          <span class="pt-note">Lịch lấy từ Prep ngày ${fmtD(PT.synced)} · cúp ${PT.cups[0]}/${PT.cups[1]} · units ${PT.units[0]}/${PT.units[1]}</span></div>
        ${PTS.open ? Object.entries(months).map(([k, rs]) => `<div class="wb-sec">Tháng ${+k.slice(5)}/${k.slice(0, 4)}</div><div class="pt-all">${rs.map(r => `<label class="pt-li ${PTS.done[r[0]] ? 'dn' : ''} ${r[1] === t ? 'td' : ''}"><button class="pt-b" data-pt="${r[0]}">${PTS.done[r[0]] ? '✓' : ''}</button><b>${r[0]}</b><span class="pt-d">${fmtD(r[1])}</span><span class="pt-t">${esc(r[2].join(' · '))}</span><span class="pt-sk ${SKC[r[3]] || ''}">${esc(r[3])}</span></label>`).join('')}</div>`).join('') : ''}
      </div>`;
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
      `;
    $$('.tabs [data-t]', main).forEach(b => b.onclick = () => { tab = b.dataset.t; try { localStorage.setItem('web-tab', tab); } catch (e) {} view(main); });
    $$('a[data-id]', main).forEach(a => a.addEventListener('click', () => { hit(a.dataset.id); if (!a.getAttribute('href').startsWith('#')) setTimeout(() => view(main), 300); }));
    $$('#nav a[data-r]').forEach(a => a.classList.toggle('on', a.dataset.r === 'web'));
  }
})();
