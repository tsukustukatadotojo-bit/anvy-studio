// In lịch một tuần cho người soạn bài: node hoc/tools/plan-week.mjs 2026-12-07
import { D, KD, charsUpTo, koGrammarOf, weekDates } from './load.mjs';
const monday = process.argv[2];
if (!/^\d{4}-\d{2}-\d{2}$/.test(monday || '') || new Date(monday + 'T00:00:00Z').getUTCDay() !== 1) { console.error('Cần ngày Thứ 2 dạng YYYY-MM-DD'); process.exit(1); }
const byD = Object.fromEntries(D.days.map(x => [x.d, x]));
const out = { week: monday, days: [] };
for (const ds of weekDates(monday)) {
  const x = byD[ds];
  if (!x) { out.days.push({ d: ds, note: 'ngoài lộ trình đã dựng sẵn — tiếp tục theo tien-do.json' }); continue; }
  if (x.off) { out.days.push({ d: ds, off: x.off }); continue; }
  const day = { d: ds, wd: x.wd };
  if (x.zh) {
    const l = x.zh.l || 0;
    day.zh = Object.assign({}, x.zh);
    if (l >= 1 && l <= 15) {
      day.zh.lessonWords = D.words.filter(w => w.l === l).map(w => `${w.h} ${w.p} — ${w.m} (${w.hv})`);
      day.zh.grammar = (D.grammar.find(g => g.l === l) || {}).points || [];
      day.zh.allowedChars = [...charsUpTo(l)].join('');
    } else if (/HSK2|HSK3/.test(x.zh.t)) day.zh.note = 'Giai đoạn HSK2/HSK3: dùng danh sách từ + ngữ pháp HSK 3.0 trong Drive (xem hướng dẫn soạn bài).';
  }
  if (x.ko) {
    day.ko = Object.assign({}, x.ko);
    if (x.ko.u >= 1 && x.ko.u <= 14) { day.ko.unitWords = KD.words.filter(w => w.u === x.ko.u).map(w => `${w.k} — ${w.m}${w.h ? ' · ' + w.h + ' ' + w.hv : ''}${w.p ? ' · đọc ' + w.p : ''}`); day.ko.grammar = koGrammarOf(x.ko.u).map(g => `${g.f}: ${g.m}`); }
    if (x.ko.u === 0 && x.ko.s >= 0) day.ko.readingWords = KD.words.filter(w => w.u === 0).map(w => w.k + ' ' + w.m);
  }
  if (x.en) day.en = x.en;
  out.days.push(day);
}
console.log(JSON.stringify(out, null, 1));
