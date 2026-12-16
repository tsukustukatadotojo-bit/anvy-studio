// Kiểm tra tệp bài tuần: node hoc/tools/check-week.mjs hoc/tuan/2026-12-07.json
import fs from 'fs'; import path from 'path';
import { D, charsUpTo, weekDates, zhLimited } from './load.mjs';
const file = process.argv[2];
if (!file) { console.error('Cần đường dẫn tệp tuần'); process.exit(1); }
const errs = [], warns = [];
let W; try { W = JSON.parse(fs.readFileSync(file, 'utf8')); } catch (e) { console.error('JSON hỏng: ' + e.message); process.exit(1); }
const monday = path.basename(file, '.json');
if (W.week !== monday) errs.push(`"week" phải là ${monday}`);
const dates = weekDates(monday); const byD = Object.fromEntries(D.days.map(x => [x.d, x]));
const HAN = /\p{Script=Han}/u, PYM = /[āǎēěīǐōǒūǔǖǘǚǜ]/; // dấu ngang và dấu móc chỉ có trong pinyin (tiếng Việt không dùng)
const str = v => typeof v === 'string' && v.trim().length > 0;
function hanOf(ex){ const out = []; const push = v => { if (typeof v === 'string') out.push(v); else if (Array.isArray(v)) v.forEach(push); }; push(ex.q); push(ex.o); push(ex.text); push(ex.toks); (ex.sents || []).forEach(x => push(x[0])); if (ex.t === 'fill' || ex.t === 'order' || ex.t === 'tr' || ex.t === 'rw') push(ex.a); (ex.qs || []).forEach(q => out.push(...hanOf(q))); return out; }
function checkEx(ex, where, lang, allowed){
  if (!ex || typeof ex !== 'object') { errs.push(`${where}: bài tập rỗng`); return; }
  const t = ex.t;
  if (t === 'mcq') { if (!Array.isArray(ex.o) || ex.o.length < 2 || ex.o.length > 5) errs.push(`${where}: mcq cần 2–5 lựa chọn`); else { if (!Number.isInteger(ex.a) || ex.a < 0 || ex.a >= ex.o.length) errs.push(`${where}: "a" phải là chỉ số lựa chọn đúng`); if (new Set(ex.o.map(String)).size !== ex.o.length) errs.push(`${where}: lựa chọn bị trùng`); } if (!str(ex.q) && !str(ex.say)) errs.push(`${where}: thiếu "q"`); }
  else if (t === 'tf') { if (typeof ex.a !== 'boolean') errs.push(`${where}: tf cần "a" true/false`); if (!str(ex.q)) errs.push(`${where}: thiếu "q"`); }
  else if (t === 'fill') { if (!Array.isArray(ex.a) || !ex.a.length || !ex.a.every(str)) errs.push(`${where}: fill cần "a" là mảng đáp án`); if (!str(ex.q)) errs.push(`${where}: thiếu "q"`); }
  else if (t === 'order') { if (!Array.isArray(ex.toks) || ex.toks.length < 3) errs.push(`${where}: order cần ít nhất 3 mảnh`); else { const n = s => String(s).replace(/[\s，。！？、,.!?：:；;“”"'…]/g, ''); if (n(ex.toks.join('')) .split('').sort().join('') !== n(ex.a).split('').sort().join('')) errs.push(`${where}: các mảnh không ghép đúng thành "a"`); } }
  else if (t === 'tr') { if (!str(ex.q) || !str(ex.a)) errs.push(`${where}: tr cần "q" và "a"`); }
  else if (t === 'rw') { if (!str(ex.q)) errs.push(`${where}: rw thiếu "q"`); if (!Array.isArray(ex.a) || !ex.a.length || !ex.a.every(str)) errs.push(`${where}: rw cần "a" là mảng đáp án`); if (!['vi2x', 'x2vi', 'tf', 'para', 'word'].includes(ex.k)) errs.push(`${where}: rw "k" phải là vi2x | x2vi | tf | para | word`); if (!['zh', 'ko', 'en', 'vi'].includes(ex.to)) errs.push(`${where}: rw "to" phải là zh | ko | en | vi`); }
  else if (t === 'read') { if (!str(ex.text) && !(Array.isArray(ex.sents) && ex.sents.length && ex.sents.every(x => Array.isArray(x) && str(x[0]) && str(x[1])))) errs.push(`${where}: read cần "text" hoặc "sents" dạng [["câu","dịch"]]`); (ex.gloss || []).forEach((g, i) => { if (!Array.isArray(g) || !str(g[0])) errs.push(`${where}.gloss[${i}]: dạng ["từ","phiên âm","nghĩa"]`); }); if (!Array.isArray(ex.qs) || !ex.qs.length) errs.push(`${where}: read cần câu hỏi "qs"`); else ex.qs.forEach((q, i) => { if (!['mcq', 'tf'].includes(q.t)) errs.push(`${where}.qs[${i}]: chỉ dùng mcq/tf`); checkEx(q, `${where}.qs[${i}]`, lang, allowed); }); }
  else errs.push(`${where}: dạng "${t}" không hỗ trợ`);
  if (!['read', 'tr', 'order', 'fill', 'rw'].includes(t) && !str(ex.why)) warns.push(`${where}: nên có "why"`);
  if (lang === 'zh') {
    for (const s of [ex.q, ex.text, ...(ex.sents || []).map(x => x[0])].filter(Boolean)) if (HAN.test(s) && PYM.test(s)) errs.push(`${where}: có pinyin cạnh chữ Hán trong câu hỏi/bài đọc`);
    if (allowed && !ex.ext && !(ex.t === 'rw' && ex.to === 'vi')) { const bad = new Set(); hanOf(ex).forEach(s => [...s].forEach(c => { if (HAN.test(c) && !allowed.has(c)) bad.add(c); })); if (bad.size) errs.push(`${where}: chữ vượt bài ${[...bad].join('')}`); }
  }
}
const counts = {};
for (const [ds, day] of Object.entries(W.days || {})) {
  if (!dates.includes(ds)) { errs.push(`ngày ${ds} không thuộc tuần ${monday}`); continue; }
  const plan = byD[ds];
  if (plan && plan.off) { errs.push(`${ds} là ngày nghỉ (${plan.off})`); continue; }
  for (const [lang, L] of Object.entries(day)) {
    if (!['zh', 'ko', 'en'].includes(lang)) { errs.push(`${ds}: ngôn ngữ "${lang}" không hợp lệ`); continue; }
    const w = `${ds}.${lang}`;
    if (!str(L.title)) errs.push(`${w}: thiếu "title"`);
    if (!Array.isArray(L.ex) || !L.ex.length) errs.push(`${w}: cần ít nhất một bài tập trong "ex"`);
    (L.vocab || []).forEach((v, i) => { if (!str(v.w) || !str(v.m)) errs.push(`${w}.vocab[${i}]: cần "w" và "m"`); });
    (L.grammar || []).forEach((g, i) => { if (!str(g.t)) errs.push(`${w}.grammar[${i}]: cần "t"`); (g.ex || []).forEach((e, j) => { if (!Array.isArray(e) || !str(e[0])) errs.push(`${w}.grammar[${i}].ex[${j}]: dạng ["câu","pinyin","nghĩa"]`); }); });
    (L.steps || []).forEach((s, i) => { if (!Array.isArray(s) || !str(s[0]) || typeof s[1] !== 'number') errs.push(`${w}.steps[${i}]: dạng ["tên", phút]`); });
    let allowed = null;
    if (lang === 'zh' && plan && zhLimited(plan.zh)) allowed = charsUpTo(plan.zh.l || 1);
    if (plan && !plan[lang]) warns.push(`${w}: lộ trình ngày này không có buổi ${lang}`);
    (L.ex || []).forEach((ex, i) => checkEx(ex, `${w}.ex[${i}]`, lang, allowed));
    counts[w] = (L.ex || []).reduce((a, e) => a + (e.t === 'read' ? (e.qs || []).length : 1), 0);
  }
}
for (const [lang, list] of Object.entries(W.test || {})) {
  if (!Array.isArray(list)) { errs.push(`test.${lang} phải là mảng`); continue; }
  const last = dates[5]; const zdays = D.days.filter(x => x.d <= last && x.zh); const plan = zdays[zdays.length - 1];
  const allowed = lang === 'zh' && plan && zhLimited(plan.zh) ? charsUpTo(Math.max(1, ...zdays.filter(x => zhLimited(x.zh)).map(x => x.zh.l || 0))) : null;
  list.forEach((ex, i) => checkEx(ex, `test.${lang}[${i}]`, lang, allowed));
}
console.log('Số câu mỗi buổi:', JSON.stringify(counts));
if (warns.length) console.log('Lưu ý:\n- ' + warns.slice(0, 30).join('\n- '));
if (errs.length) { console.log('LỖI:\n- ' + errs.join('\n- ')); process.exit(1); }
console.log('OK');
