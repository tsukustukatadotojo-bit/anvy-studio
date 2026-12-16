// In lịch một tuần (Thứ 2–Thứ 7) cho người soạn bài: node hoc/tools/plan-week.mjs 2027-01-04
import { D, KD, PLAN, charsUpTo, koGrammarOf, weekDates, zhLimited } from './load.mjs';
const monday = process.argv[2];
if (!/^\d{4}-\d{2}-\d{2}$/.test(monday || '') || new Date(monday + 'T00:00:00Z').getUTCDay() !== 1) { console.error('Cần ngày Thứ 2 dạng YYYY-MM-DD'); process.exit(1); }
const byD = Object.fromEntries(D.days.map(x => [x.d, x]));
const dates = weekDates(monday);
const unitT = u => (KD.units.find(x => x.u === u) || {}).t || '';
const out = { week: monday, note: 'Mỗi tối 19:00–22:00 (Thứ 7 19:00–21:00). "order" là thứ tự học trong tối; "min" là số phút của từng buổi — soạn đúng khối lượng theo số phút.', days: [] };
if (PLAN) {
  out.goals = PLAN.goals.map(g => `${g.n}: ${g.must}${g.hope ? ' (kỳ vọng ' + g.hope + ')' : ''} — ${g.when}`);
  out.milestones = PLAN.milestones.filter(m => m.d >= dates[0] && m.d <= new Date(new Date(dates[5] + 'T00:00:00Z').getTime() + 8 * 864e5).toISOString().slice(0, 10)).map(m => `${m.d}: ${m.t}`);
}
for (const ds of dates) {
  const x = byD[ds];
  if (!x) { out.days.push({ d: ds, note: 'ngoài lộ trình đã dựng sẵn — tiếp tục theo tien-do.json' }); continue; }
  if (x.off) { out.days.push({ d: ds, off: x.off }); continue; }
  const day = { d: ds, wd: x.wd, order: x.order || ['zh', 'ko', 'en'].filter(l => x[l]), totalMin: x.min };
  if (x.zh) {
    const l = x.zh.l || 0;
    day.zh = Object.assign({}, x.zh);
    if (zhLimited(x.zh) && l >= 1 && l <= 15) {
      day.zh.lessonWords = D.words.filter(w => w.l === l).map(w => `${w.h} ${w.p} — ${w.m} (${w.hv})`);
      day.zh.grammar = (D.grammar.find(g => g.l === l) || {}).points || [];
      day.zh.allowedChars = [...charsUpTo(l)].join('');
    } else if (x.zh.lv === 'HSK2' || x.zh.lv === 'HSK3') day.zh.note = 'Giai đoạn HSK2/HSK3: dùng danh sách từ + ngữ pháp HSK 3.0 trong Drive và PPT Hán ngữ (xem hướng dẫn soạn bài).';
    else if (x.zh.lv === 'HSK4') day.zh.note = 'Giai đoạn HSK4 (kỳ vọng): đọc tien-do.json (zh.hsk4Decision). Chưa quyết định thì soạn đọc – viết mở rộng HSK3 + từ vựng công việc.';
  }
  if (x.ko) {
    day.ko = Object.assign({}, x.ko);
    day.ko.sessions = (x.ko.parts || [[x.ko.u, x.ko.s]]).map(([u, s]) => `Bài ${u} (${unitT(u)}) · suất ${s + 1}`);
    const us = [...new Set((x.ko.parts || [[x.ko.u]]).map(p => p[0]))];
    const sc1 = us.filter(u => u >= 1 && u <= 14);
    if (sc1.length) { day.ko.unitWords = KD.words.filter(w => sc1.includes(w.u)).map(w => `${w.k} — ${w.m}${w.h ? ' · ' + w.h + ' ' + w.hv : ''}${w.p ? ' · đọc ' + w.p : ''}`); day.ko.grammar = sc1.flatMap(u => koGrammarOf(u)).map(g => `${g.f}: ${g.m}`); }
    else day.ko.grammarBank = KD.grammar.filter(g => g.lv === x.ko.lv).map(g => `${g.f}: ${g.m}`);
  }
  if (x.en) day.en = x.en;
  out.days.push(day);
}
console.log(JSON.stringify(out, null, 1));
