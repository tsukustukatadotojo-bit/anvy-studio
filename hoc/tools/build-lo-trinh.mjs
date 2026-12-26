// Dựng lộ trình 2027 cho Phòng học → hoc/lo-trinh.js
// Lịch thật của Vy: làm Thứ 2–Thứ 7 7:00–17:30, học 19:00–22:00 (Thứ 7 19:00–21:00), Chủ nhật nghỉ.
// Chạy lại sau khi sửa: node hoc/tools/build-lo-trinh.mjs
import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url';
const here = path.dirname(fileURLToPath(import.meta.url)); const ROOT = path.join(here, '..');
const win = {};
new Function('window', fs.readFileSync(path.join(ROOT, 'data.js'), 'utf8'))(win);
new Function('window', fs.readFileSync(path.join(ROOT, 'ko.js'), 'utf8'))(win);
const D = win.HOC_DATA, KD = win.KO_DATA;

/* ---------- mốc thời gian ---------- */
// Ngày bắt đầu học tập trung: 22/12/2026. Giai đoạn nhập môn (bài soạn 30/11–18/12 cũ: ngữ âm, HSK1 bài 1–7, Hangul)
// được giữ nguyên nội dung, xếp lại lần lượt từ 22/12 (Thứ 2–Thứ 7, bỏ CN & ngày nghỉ); lộ trình 2027 nối ngay sau.
const START = '2026-12-22', PRE_FROM = '2026-11-30', PRE_TO = '2026-12-18', TO = '2027-12-31';
const E2 = '2027-03-22';          // tiếng Anh chuyển sang luyện đề TOEIC
const TOEIC_EXAM = '2027-06-27';  // thi TOEIC thật (cuối tuần 26–27/6, chọn ngày cụ thể khi đăng ký)
const H2 = '2027-07-05';          // nửa cuối năm: dồn giờ cho tiếng Hàn
const ZH_EXAM = '2027-07-18';     // thi HSK3 thật (kỳ tháng 7)
const KO_EXAM = '2027-10-17';     // TOPIK II thật — kỳ PBT tháng 10 (dự phòng tháng 11)
const ZH4_TEST = '2027-11-29';    // từ tuần này: thi thử HSK4 (nếu theo HSK4)
const OFF = { '2027-01-01': 'Nghỉ Tết Dương lịch', '2027-04-30': 'Nghỉ lễ 30/4', '2027-05-01': 'Nghỉ lễ 1/5', '2027-09-02': 'Nghỉ lễ Quốc khánh 2/9' };
for (let d = new Date('2027-02-04T00:00:00Z'); d <= new Date('2027-02-13T00:00:00Z'); d.setUTCDate(d.getUTCDate() + 1)) OFF[d.toISOString().slice(0, 10)] = 'Nghỉ Tết Nguyên đán';

const WD = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'];
const iso = d => d.toISOString().slice(0, 10);

/* ---------- giai đoạn nhập môn: dời nguyên các buổi cũ sang từ 22/12 ---------- */
const PRE_SRC = D.days.filter(x => x.d >= PRE_FROM && x.d <= PRE_TO && !x.off);
const preDays = [], MOVED = {};
let cur = new Date(START + 'T00:00:00Z');
const nextStudy = () => { for (;;) { const ds = iso(cur), w = cur.getUTCDay(); cur.setUTCDate(cur.getUTCDate() + 1); if (w === 0) continue; if (OFF[ds]) { preDays.push({ d: ds, wd: WD[w], off: OFF[ds] }); continue; } return [ds, w]; } };
PRE_SRC.forEach(x => { const [ds, w] = nextStudy(); MOVED[x.d] = ds; preDays.push(Object.assign(JSON.parse(JSON.stringify(x)), { d: ds, wd: WD[w], was: x.d })); });
const FROM = iso(cur);   // lộ trình 2027 bắt đầu ngay sau giai đoạn nhập môn

/* ---------- tiếng Trung ---------- */
const oldNew = {}; D.days.forEach(x => { if (x.zh && x.zh.kind === 'new') oldNew[x.zh.t.slice(0, 4) + ':' + x.zh.l] = x.zh; });
const newZ = (lv, l) => { const o = oldNew[lv + ':' + l]; if (!o) throw new Error('thiếu bài ' + lv + ' ' + l); return { kind: 'new', lv, l, t: o.t, f: o.f + ' | Buổi 120′: học bài mới rồi luyện ngay trong buổi (trắc nghiệm, xếp câu, viết lại câu, đọc)', v: o.v }; };
const zq = [];
for (let l = 8; l <= 15; l++) zq.push(newZ('HSK1', l));
zq.push({ kind: 'review', lv: 'HSK1', l: 15, t: 'HSK1 · Ôn tập bài 1–15', f: 'Ôn toàn bộ từ, chữ, ngữ pháp HSK1; đọc không pinyin; sửa các lỗi hay gặp trong sổ' });
zq.push({ kind: 'test', lv: 'HSK1', l: 15, t: 'HSK1 · Thi thử + chữa đề', f: 'Đề kiểu HSK1 có giờ (nghe + đọc), chữa từng câu, ghi lỗi vào sổ' });
for (let l = 16; l <= 23; l++) zq.push(newZ('HSK2', l));
zq.push({ kind: 'review', lv: 'HSK2', l: 23, t: 'HSK2 · Ôn tập bài 16–23', f: 'Ôn từ + ngữ pháp, đọc hiểu, viết lại đoạn' });
for (let l = 24; l <= 30; l++) zq.push(newZ('HSK2', l));
zq.push({ kind: 'test', lv: 'HSK2', l: 30, t: 'HSK2 · Ôn tập bài 24–30 + thi thử HSK2', f: 'Đề kiểu HSK2 có giờ, chữa đề, chốt sổ lỗi trước khi sang HSK3' });
for (let l = 1; l <= 10; l++) zq.push(newZ('HSK3', l));
zq.push({ kind: 'review', lv: 'HSK3', l: 10, t: 'HSK3 · Ôn tập bài 1–10 (Hán ngữ 3)', f: 'Ôn từ + ngữ pháp, đọc hiểu dài, viết lại đoạn' });
for (let l = 11; l <= 20; l++) zq.push(newZ('HSK3', l));
zq.push({ kind: 'review', lv: 'HSK3', l: 20, t: 'HSK3 · Ôn tổng bài 1–20', f: 'Ôn toàn bộ ngữ pháp HSK3 theo nhóm (bổ ngữ, 把, 被, so sánh…); đọc hiểu dài' });
for (let i = 1; i <= 3; i++) zq.push({ kind: 'test', lv: 'HSK3', l: 20, t: `HSK3 · Thi thử ${i} + chữa đề`, f: 'Đề kiểu HSK3 đầy đủ có giờ (nghe, đọc, viết), chữa từng câu, ghi lỗi' });
let zh4 = 0;
const zhFill = ds => ds < ZH_EXAM
  ? { kind: 'test', lv: 'HSK3', l: 20, t: 'HSK3 · Luyện đề + vá điểm yếu', f: 'Một phần đề HSK3 có giờ, ôn lại đúng các lỗi trong sổ, nói 3 câu mới với đồng nghiệp người Trung mỗi ngày' }
  : ds >= ZH4_TEST
    ? { kind: 'test', lv: 'HSK4', l: 40 + zh4, t: 'HSK4 · Thi thử + chữa đề', f: 'Đề kiểu HSK4 có giờ, chữa đề (nếu chưa theo HSK4 thì làm đề HSK3 để giữ nhịp)' }
    : { kind: 'new', lv: 'HSK4', l: 40 + (++zh4), t: `HSK4 (kỳ vọng) · Bài ${zh4}`, f: 'Từ vựng + ngữ pháp mới cấp 4; giáo trình chốt ở mốc 30/6 (HSK 3.0 cấp 4 hoặc Hán ngữ 5). Nếu mốc 30/6 quyết định củng cố HSK3 thì buổi này là đọc – viết mở rộng HSK3' };
let zLast = { lv: 'HSK1', l: 7, name: 'Bài 7' };
function zhNew(ds, min){
  const x = zq.length && ds < ZH_EXAM ? zq.shift() : zhFill(ds);
  if (x.kind === 'new') zLast = { lv: x.lv, l: x.l, name: x.lv === 'HSK4' ? 'Bài ' + (x.l - 40) : 'Bài ' + x.l };
  return Object.assign({}, x, { min });
}
const zhPractice = min => ({ kind: 'practice', lv: zLast.lv, l: zLast.l, t: `${zLast.lv} · Ôn + đọc hiểu: ${zLast.name}`, f: 'Ôn từ & ngữ pháp các bài trong tuần, đọc hiểu không pinyin, tập viết chữ, nghe chép 5 câu', min });
const zhWeek = min => ({ kind: 'review', lv: zLast.lv, l: zLast.l, t: `${zLast.lv} · Đề cuối tuần + 5 lỗi đắt giá`, f: 'Đề tổng hợp cả tuần có giờ, chữa bài, chép 5 lỗi đắt giá vào sổ', min });

/* ---------- tiếng Hàn: hàng đợi các "suất" 60 phút ---------- */
const unitT = u => (KD.units.find(x => x.u === u) || {}).t || '';
const unitLv = u => (KD.units.find(x => x.u === u) || {}).lv || 'TC4';
const kq = [];
const addU = (u, labels) => labels.forEach((lab, s) => kq.push({ u, s, lv: unitLv(u), lab }));
const L_SC1 = ['Từ vựng mới + ngữ pháp 1', 'Ngữ pháp 2 + luyện câu', 'Đọc hiểu + nghe + viết, kiểm tra bài'];
const L_SC2 = ['Từ vựng mới', 'Ngữ pháp 1 + luyện câu', 'Ngữ pháp 2 + đọc hiểu', 'Nghe + viết đoạn + kiểm tra bài'];
const L_TC3 = ['Từ vựng chủ đề (gốc Hán)', 'Ngữ pháp 1', 'Ngữ pháp 2', 'Nghe kiểu TOPIK II', 'Đọc kiểu TOPIK II', 'Đọc báo ngắn + từ mở rộng', 'Ôn + đề mini', 'Viết câu 51–53 + kiểm tra bài'];
const L_TC4 = ['Từ vựng chủ đề (gốc Hán)', 'Ngữ pháp 1', 'Ngữ pháp 2', 'Nghe kiểu TOPIK II', 'Đọc báo – nghị luận', 'Đọc kiểu TOPIK II', 'Viết câu 53–54', 'Đọc báo dài + tóm tắt', 'Ôn + đề mini', 'Kiểm tra bài + sửa lỗi'];
for (let u = 1; u <= 14; u++) addU(u, L_SC1);
addU(15, ['Ôn từ vựng Sơ cấp 1', 'Ôn ngữ pháp Sơ cấp 1', 'Đề TOPIK I mini']);
for (let u = 16; u <= 28; u++) addU(u, L_SC2);
addU(29, ['Ôn từ vựng', 'Ôn ngữ pháp', 'Đọc hiểu tổng hợp', 'Nghe tổng hợp']);
addU(30, ['Đề TOPIK I: nghe', 'Đề TOPIK I: đọc', 'Chữa đề', 'Ôn lỗi trong sổ']);
for (let u = 31; u <= 42; u++) addU(u, L_TC3);
addU(43, ['Ôn từ vựng', 'Ôn ngữ pháp', 'Đọc tổng hợp', 'Nghe tổng hợp']);
addU(44, ['Đề TOPIK II: nghe', 'Đề TOPIK II: đọc', 'Viết câu 51–53', 'Chữa đề', 'Ôn lỗi trong sổ']);
for (let u = 45; u <= 53; u++) addU(u, L_TC4);
addU(54, ['Cấu trúc bài 54', 'Mở bài – kết bài', 'Lập luận + ví dụ', 'Viết bài 1', 'Chữa bài 1', 'Viết bài 2', 'Chữa bài 2', 'Cụm từ nghị luận']);
addU(55, ['Ôn từ vựng', 'Ôn ngữ pháp', 'Đọc tổng hợp', 'Nghe tổng hợp', 'Viết 51–54']);
addU(56, ['Đề 1: nghe + viết', 'Đề 1: đọc', 'Chữa đề 1', 'Đề 2: nghe + viết', 'Đề 2: đọc', 'Chữa đề 2', 'Đề 3: nghe + viết', 'Đề 3: đọc', 'Chữa đề 3']);
const KQ_TOTAL = kq.length;
let kf = 0;
const koFill = ds => ds <= KO_EXAM
  ? { u: 56, s: 9 + kf, lv: 'TC4', name: 'Luyện đề TOPIK II', lab: ['Đề TOPIK II: nghe', 'Đề TOPIK II: đọc', 'Đề TOPIK II: viết 51–54', 'Chữa đề + sổ lỗi'][kf++ % 4] }
  : { u: 56, s: 9 + kf, lv: 'TC4', name: 'Sau kỳ thi tháng 10', lab: ['Hướng TOPIK 5: đọc báo', 'Hướng TOPIK 5: nghe tin tức', 'Hướng TOPIK 5: viết luận 54', 'Ôn từ vựng cấp 5'][kf++ % 4] };
const koDone = {}; let koLast = { lv: 'SC1', u: 1 };
function koBlock(ds, n){
  const parts = []; for (let i = 0; i < n; i++){ const p = kq.length ? kq.shift() : koFill(ds); parts.push(p); koDone[p.u] = ds; koLast = p; }
  const groups = []; parts.forEach(p => { const g = groups[groups.length - 1]; if (g && g.u === p.u && g.name === p.name) g.labs.push(p.lab); else groups.push({ u: p.u, name: p.name, labs: [p.lab] }); });
  const t = groups.map(g => (g.name ? g.name : g.u >= 1 && g.u <= 14 || g.u >= 16 && g.u <= 28 || g.u >= 31 && g.u <= 42 || g.u >= 45 && g.u <= 53 ? `Bài ${g.u}: ${unitT(g.u)}` : unitT(g.u)) + ' · ' + g.labs.join(' + ')).join(' → ');
  return { t, lv: parts[0].lv, u: parts[0].u, s: parts[0].s, min: n * 60, parts: parts.map(p => [p.u, p.s]) };
}
const koWeek = (min, cur) => ({ t: 'Đề cuối tuần tiếng Hàn + 5 lỗi đắt giá', lv: cur.lv, u: cur.u, s: 9, min, f: 'Đề tổng hợp cả tuần kiểu TOPIK, chữa bài, chép lỗi vào sổ' });
const koMock = min => ({ t: 'Thi thử TOPIK II (một phần đề có giờ) + chữa', lv: 'TC4', u: 56, s: 0, min, f: 'Luân phiên: nghe + viết (110′) / đọc (70′) theo đúng giờ thi thật' });

/* ---------- tiếng Anh ---------- */
const GRAM = ['Thì & sự hoà hợp thì', 'Bị động & cấu trúc nhờ vả', 'Mệnh đề quan hệ & rút gọn', 'Câu điều kiện & giả định', 'V-ing hay to V', 'So sánh & câu nhấn mạnh', 'Đảo ngữ', 'Liên từ & từ nối (although, despite, whereas…)', 'Mạo từ, lượng từ, danh từ đếm được', 'Giới từ đi kèm & collocation', 'Mệnh đề danh từ & câu gián tiếp', 'Phân từ & mệnh đề trạng ngữ rút gọn'];
const VOC = ['Hợp đồng & pháp lý', 'Mua sắm & đấu thầu', 'Tài chính & thanh toán', 'Dự án xây dựng & tiến độ', 'Năng lượng & môi trường', 'Nhân sự & tuyển dụng', 'Họp & đàm phán', 'Logistics & xuất nhập khẩu', 'Công nghệ & chuyển đổi số', 'Sức khoẻ & đời sống', 'Giáo dục & xã hội', 'Kinh tế & tin tức'];
const IELTS = ['Đô thị hoá & nhà ở', 'Biến đổi khí hậu', 'Năng lượng tái tạo', 'Giáo dục đại học', 'Công nghệ & việc làm', 'Y tế cộng đồng', 'Du lịch & văn hoá', 'Toàn cầu hoá', 'Truyền thông & tin giả', 'Dân số già', 'Giao thông đô thị', 'Nghệ thuật & tài trợ công', 'Khoa học & đạo đức', 'Thực phẩm & nông nghiệp', 'Kinh tế chia sẻ', 'Bình đẳng giới ở nơi làm việc', 'Trí tuệ nhân tạo', 'Bảo tồn di sản', 'Nước & tài nguyên', 'Tiêu dùng & quảng cáo', 'Thể thao & sức khoẻ', 'Lao động di cư', 'Đổi mới sáng tạo', 'Hạnh phúc & năng suất'];
let gi = 0, vi = 0, ii = 0;
function enBlock(kind, ds, min){
  if (kind === 'ielts' || (ds > TOEIC_EXAM && kind !== 'wk')) { const tp = IELTS[ii++ % IELTS.length]; return { t: `IELTS 6.5 · ${tp}`, f: 'Đọc học thuật 700–900 từ + 15 từ/collocation mức 6.5 + viết lại một đoạn 150 từ (giữ nền sau kỳ TOEIC)', part: 'ielts', lv: 'IELTS 6.5', min }; }
  const p2 = ds >= E2, lv = p2 ? '850+' : '750–850';
  if (kind === 'gram') return p2 ? { t: 'TOEIC · Part 5–6 có giờ + phân tích bẫy', f: '30 câu Part 5 + 2 đoạn Part 6 trong 20 phút, chữa từng bẫy', part: 'p6', lv, min }
    : { t: `Ngữ pháp trọng điểm: ${GRAM[gi++ % GRAM.length]}`, f: 'Ôn lại bản chất ở mức IELTS 6.5 → Part 5 đúng điểm ngữ pháp đó → viết lại câu', part: 'p5', lv, min };
  if (kind === 'vocab') return p2 ? { t: 'TOEIC · Part 7 đọc đơn – kép – ba có giờ', f: 'Đọc có giờ, câu NOT/suy luận/đối chiếu chéo; ghi từ mới vào thẻ', part: 'p7m', lv, min }
    : { t: `Từ vựng chủ đề: ${VOC[vi++ % VOC.length]}`, f: '15–20 từ/collocation mức IELTS 6.5 + Part 6/7 cùng chủ đề + viết lại đoạn', part: vi % 2 ? 'p5v' : 'p7', lv, min };
  if (kind === 'listen') return p2 ? { t: 'Nghe TOEIC Part 1–4 có giờ', f: 'Part 1–4 theo đúng tốc độ thi, chữa từng câu, chép câu nghe sai', part: 'listen', lv, min }
    : { t: 'Nghe TOEIC Part 1–4 + viết lại đoạn', f: 'Part 2 hỏi – đáp, Part 3–4 hội thoại/bài nói (nghe giọng máy); sau đó dịch một đoạn Việt → Anh 80–150 từ', part: 'listen', lv, min };
  if (kind === 'full') return { t: 'Đề TOEIC đầy đủ (Listening + Reading) có giờ', f: '200 câu trong 120 phút như thi thật; chữa vào buổi tiếng Anh kế tiếp', part: 'full', lv, min };
  return { t: 'Đề TOEIC cuối tuần + 5 lỗi đắt giá', f: 'Đề mini trộn cả tuần, chữa bài, chép 5 lỗi đắt giá vào sổ', part: 'p7m', lv, min };
}

/* ---------- dựng từng ngày ---------- */
const days = preDays.slice(); let wk = 0;
for (let d = new Date(FROM + 'T00:00:00Z'); iso(d) <= TO; d.setUTCDate(d.getUTCDate() + 1)){
  const ds = iso(d), w = d.getUTCDay(); if (w === 0) continue;
  if (w === 1) wk++;
  if (OFF[ds]) { days.push({ d: ds, wd: WD[w], off: OFF[ds] }); continue; }
  // Thứ 2 trước kỳ HSK3 (5/7, 12/7): nếu tiếng Trung còn bài/đề chưa xếp thì giữ khung cũ (Trung 120′ bài mới + Hàn 60′)
  const h2 = ds >= H2 && !(w === 1 && ds < ZH_EXAM && zq.length); const x = { d: ds, wd: WD[w] }; let order = [];
  const put = (l, v) => { x[l] = v; order.push(l); };
  if (!h2){
    if (w === 1) { put('zh', zhNew(ds, 120)); put('ko', koBlock(ds, 1)); }
    if (w === 2) { put('ko', koBlock(ds, 2)); put('en', enBlock('gram', ds, 60)); }
    if (w === 3) { put('zh', zhNew(ds, 120)); put('ko', koBlock(ds, 1)); }
    if (w === 4) { put('ko', koBlock(ds, 2)); put('en', enBlock('vocab', ds, 60)); }
    if (w === 5) { put('en', enBlock('listen', ds, 60)); put('zh', zhPractice(60)); put('ko', koBlock(ds, 1)); }
    if (w === 6){
      const cur = koLast;
      if (ds === '2027-06-26') { put('en', { t: 'Trước ngày thi TOEIC: ôn nhẹ các bẫy trong sổ, ngủ sớm', f: 'Không làm đề mới', part: 'p5', lv: '850+', min: 30 }); }
      else if (ds >= '2027-04-03' && ds < TOEIC_EXAM && wk % 2 === 0) put('en', enBlock('full', ds, 120));
      else { put('zh', zhWeek(40)); put('ko', koWeek(40, cur)); put('en', enBlock('wk', ds, 40)); }
    }
  } else {
    if (w === 1) { put('ko', koBlock(ds, 2)); put('zh', zhPractice(60)); }
    if (w === 2) put('ko', koBlock(ds, 3));
    if (w === 3) { put('zh', zhNew(ds, 120)); put('ko', koBlock(ds, 1)); }
    if (w === 4) put('ko', koBlock(ds, 3));
    if (w === 5) { put('ko', koBlock(ds, 2)); put('en', enBlock('ielts', ds, 60)); }
    if (w === 6){
      const cur = koLast;
      if (ds === '2027-07-17') { put('zh', Object.assign(zhWeek(30), { t: 'Trước ngày thi HSK3: ôn nhẹ sổ lỗi, ngủ sớm', f: 'Không làm đề mới' })); put('ko', koWeek(60, cur)); }
      else if (ds === '2027-10-16') put('ko', { t: 'Trước ngày thi TOPIK II: ôn nhẹ sổ lỗi + cụm từ viết 54, ngủ sớm', lv: 'TC4', u: 56, s: 0, min: 30, f: 'Không làm đề mới' });
      else if (ds >= '2027-08-07' && ds < KO_EXAM && wk % 2 === 1) put('ko', koMock(120));
      else { put('zh', zhWeek(40)); put('ko', koWeek(80, cur)); }
    }
  }
  x.order = order; x.min = order.reduce((a, l) => a + x[l].min, 0);
  days.push(x);
}
if (zq.length) console.warn('CẢNH BÁO: còn ' + zq.length + ' buổi tiếng Trung chưa xếp trước ' + ZH_EXAM);

/* ---------- giai đoạn tiếng Hàn (cho trang TOPIK) ---------- */
const span = lv => { const ds = days.filter(x => x.ko && (x.ko.parts || []).some(([u]) => unitLv(u) === lv && u !== 56)); return ds.length ? [ds[0].d, ds[ds.length - 1].d] : null; };
const tc4 = span('TC4'); const mock = tc4 ? days.filter(x => x.d > tc4[1] && x.d <= KO_EXAM) : [];
const stg = (lv, t, sp, goal, pace) => sp ? { lv, t, from: sp[0], to: sp[1], goal, pace } : null;
const hg = preDays.filter(x => x.ko && x.ko.lv === 'Hangul' && x.ko.s >= 0);
const koStages = [Object.assign({}, KD.stages[0], hg.length ? { from: hg[0].d, to: hg[hg.length - 1].d } : {}),
  stg('SC1', 'Sơ cấp 1 · TOPIK I cấp 1', span('SC1'), '≈ 800 từ, 37 mẫu ngữ pháp; tự giới thiệu, mua sắm, hẹn gặp; đọc biển hiệu, tin nhắn ngắn', '7 giờ/tuần · mỗi bài 3 suất 60′'),
  stg('SC2', 'Sơ cấp 2 · TOPIK I cấp 2', span('SC2'), '≈ 1.500–2.000 từ; đọc đoạn 200–300 chữ; thi thử TOPIK I ≥ 140/200 (cấp 2)', '7 giờ/tuần · mỗi bài 4 suất 60′'),
  stg('TC3', 'Trung cấp 3 · TOPIK II cấp 3', span('TC3'), '≈ 3.000 từ; câu gián tiếp, bị động/sai khiến; viết câu 51–53; thi thử TOPIK II ≥ 120/300', '7 giờ/tuần, từ 5/7 lên 11 giờ/tuần · mỗi bài 8 suất'),
  stg('TC4', 'Trung cấp 4 · TOPIK II cấp 4', span('TC4'), '≈ 4.000–5.000 từ; đọc báo, nghị luận; viết câu 54 (600–700 chữ); thi thử TOPIK II ≥ 150/300', '11 giờ/tuần · mỗi bài 10 suất'),
  mock.length ? { lv: 'TOPIK II', t: 'Luyện đề & thi thật', from: mock[0].d, to: KO_EXAM, goal: 'Đề có giờ mỗi tuần, chữa kỹ; thi kỳ PBT tháng 10/2027 (dự phòng tháng 11). Chỉ tiêu cấp 4 (≥ 150/300), kỳ vọng cấp 5 (≥ 190/300)', pace: '11 giờ/tuần + thi thử Thứ 7' } : null
].filter(Boolean);

/* ---------- mốc ---------- */
const firstZ = re => (days.find(x => x.zh && re.test(x.zh.t)) || {}).d;
const lastKoU = u => koDone[u];
const milestones = [
  { d: firstZ(/HSK1 · Thi thử/), k: 'mock', t: 'Thi thử HSK1 trong Phòng học' },
  { d: lastKoU(15), k: 'mock', t: 'Xong Sơ cấp 1 tiếng Hàn — đề TOPIK I mini' },
  { d: firstZ(/thi thử HSK2/), k: 'mock', t: 'Xong HSK2 — thi thử HSK2' },
  { d: '2027-03-31', k: 'check', t: 'Mốc kiểm tra 1: HSK2 xong · tiếng Hàn đang ở Sơ cấp 2 · đề TOEIC gốc ≥ 750. Chậm hơn kế hoạch thì cắt giờ tiếng Anh dồn cho tiếng Hàn' },
  { d: lastKoU(30), k: 'mock', t: 'Xong Sơ cấp 2 — thi thử TOPIK I (mục tiêu ≥ 140/200, cấp 2)' },
  { d: firstZ(/HSK3 · Thi thử 1/), k: 'mock', t: 'Xong 20 bài HSK3 — bắt đầu 3 đề thi thử' },
  { d: TOEIC_EXAM, k: 'exam', t: 'Thi TOEIC thật (chỉ tiêu ≈ 800+, kỳ vọng 850+) — đăng ký trước 3–4 tuần' },
  { d: '2027-06-30', k: 'check', t: 'Mốc kiểm tra 2: thi thử TOPIK II ≥ 120 (cấp 3) · chốt theo HSK4 hay củng cố HSK3' },
  { d: '2027-07-05', k: 'life', t: 'Đăng ký học lái xe hạng B (thực hành sáng Chủ nhật); tiếng Hàn lên 11 giờ/tuần' },
  { d: ZH_EXAM, k: 'exam', t: 'Thi HSK3 thật (kỳ tháng 7)' },
  { d: lastKoU(44), k: 'mock', t: 'Xong Trung cấp 3 — đề TOPIK II (đọc + viết 51–53)' },
  { d: '2027-09-30', k: 'check', t: 'Mốc kiểm tra 3: thi thử TOPIK II ≥ 150 (cấp 4). Dưới 150 thì đăng ký thêm kỳ tháng 11' },
  { d: KO_EXAM, k: 'exam', t: 'Thi TOPIK II thật — kỳ PBT tháng 10 (dự phòng tháng 11). Chỉ tiêu cấp 4, kỳ vọng cấp 5' },
  { d: '2027-11-30', k: 'exam', t: 'Sát hạch bằng lái hạng B (tháng 11–12)' },
  { d: '2027-12-19', k: 'exam', t: 'Thi HSK4 (nếu theo HSK4 từ mốc 30/6)' },
  { d: '2027-12-31', k: 'check', t: 'Tổng kết năm — đủ chỉ tiêu thì chuẩn bị về Hà Nội' }
].filter(m => m.d).sort((a, b) => a.d < b.d ? -1 : 1);

const PLAN = {
  from: START, plan2027: FROM, moved: MOVED, built: new Date().toISOString().slice(0, 10),
  schedule: { work: 'Thứ 2–Thứ 7, 7:00–17:30', study: '19:00–22:00 · Thứ 7 19:00–21:00', morning: '6:30–6:45 ôn thẻ 15 phút + vitamin', sunday: 'Chủ nhật nghỉ hẳn: giặt giũ, dọn dẹp, xem phim', sleep: 'Ngủ trước 23:00' },
  goals: [
    { l: 'ko', n: 'Tiếng Hàn', must: 'TOPIK II cấp 4 (≥ 150/300)', hope: 'Cấp 5 (≥ 190/300)', when: 'Kỳ PBT tháng 10/2027, dự phòng tháng 11' },
    { l: 'zh', n: 'Tiếng Trung', must: 'HSK3', hope: 'HSK4', when: 'HSK3 tháng 7/2027 · HSK4 tháng 12/2027 nếu theo' },
    { l: 'en', n: 'Tiếng Anh', must: 'TOEIC ≈ 800+ (trình độ ngang IELTS 6.5)', hope: '850+', when: 'Cuối tháng 6/2027' },
    { l: 'car', n: 'Lái xe', must: 'Bằng hạng B (ô tô đến 8 chỗ)', hope: '', when: 'Học từ tháng 7, sát hạch tháng 11–12/2027' }
  ],
  templates: [
    { n: `${preDays[0].d.slice(8)}/${preDays[0].d.slice(5, 7)} – ${preDays[preDays.length - 1].d.slice(8)}/${preDays[preDays.length - 1].d.slice(5, 7)}: nhập môn`, rows: [['T2–T7', 'Trung 90′ (ngữ âm → HSK1 bài 1–7) · Anh 45′ (TOEIC Part 5–7) · Hàn 45′ (Hangul)'], ['CN', 'Nghỉ']], sum: 'Bài soạn giữ nguyên như cũ, chỉ dời ngày học' },
    { n: `${FROM.slice(8)}/${FROM.slice(5, 7)}/${FROM.slice(0, 4)} – 3/7/2027`, rows: [['T2', 'Trung 120′ (bài mới) · Hàn 60′'], ['T3', 'Hàn 120′ · Anh 60′ (ngữ pháp → Part 5–6)'], ['T4', 'Trung 120′ (bài mới) · Hàn 60′'], ['T5', 'Hàn 120′ · Anh 60′ (từ vựng → Part 7)'], ['T6', 'Anh 60′ (nghe) · Trung 60′ (ôn) · Hàn 60′'], ['T7', '19:00–21:00: đề cuối tuần cả 3 thứ tiếng (từ 4/2027: cách tuần một đề TOEIC đầy đủ)'], ['CN', 'Nghỉ']], sum: 'Hàn 7 giờ · Trung 5 giờ · Anh 3 giờ mỗi tuần, chưa kể Thứ 7' },
    { n: '5/7 – 31/12/2027', rows: [['T2', 'Hàn 120′ · Trung 60′ (ôn)'], ['T3', 'Hàn 180′'], ['T4', 'Trung 120′ (bài mới) · Hàn 60′'], ['T5', 'Hàn 180′'], ['T6', 'Hàn 120′ · Anh 60′ (IELTS 6.5)'], ['T7', '19:00–21:00: cách tuần một đề TOPIK II có giờ (từ 8/2027)'], ['CN', 'Sáng học lái xe (từ 7/2027) · còn lại nghỉ']], sum: 'Hàn 11 giờ · Trung 3 giờ · Anh 1 giờ mỗi tuần, chưa kể Thứ 7' }
  ],
  rules: ['Không quyết định lại mỗi ngày: 19:00 là ngồi vào bàn', 'Ngày mệt chỉ làm phiên bản 20 phút (nút “Mệt — bản nhẹ”), không bỏ hẳn', 'Không bao giờ bỏ hai ngày liên tiếp', 'Điện thoại để xa trong giờ học; chia hiệp 50′ học, 10′ nghỉ', 'Ngủ trước 23:00 · Chủ nhật nghỉ trọn ngày', 'Trong giờ làm: nói ít nhất 3 câu tiếng Trung mới với đồng nghiệp; biên bản họp tiếng Anh là bài luyện viết'],
  priority: 'Khi thiếu thời gian: TOPIK 4 > HSK3 > TOEIC > HSK4 > TOPIK 5',
  milestones, koStages, days
};
const out = `/* Lộ trình 2027 của Phòng học — sinh tự động bởi tools/build-lo-trinh.mjs (${PLAN.built}). Đừng sửa tay: sửa script rồi chạy lại. */
window.HOC_PLAN=${JSON.stringify(PLAN)};
(function(){var P=window.HOC_PLAN,D=window.HOC_DATA,K=window.KO_DATA;if(D&&D.days)D.days=P.days;if(K)K.stages=P.koStages;})();
`;
fs.writeFileSync(path.join(ROOT, 'lo-trinh.js'), out);
console.log('Nhập môn dời:', JSON.stringify(MOVED), '→ lộ trình 2027 từ', FROM);
console.log(`lo-trinh.js: ${days.length} ngày (${days.filter(x => x.off).length} nghỉ), tiếng Hàn ${KQ_TOTAL} suất, còn dư ${kq.length}`);
console.log('Giai đoạn tiếng Hàn:', koStages.map(s => `${s.lv} ${s.from}→${s.to}`).join(' | '));
console.log('Mốc:\n' + milestones.map(m => `  ${m.d} [${m.k}] ${m.t}`).join('\n'));
