// Nạp dữ liệu của Phòng học (data.js, ko.js) để các công cụ dòng lệnh dùng chung
import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url';
const here = path.dirname(fileURLToPath(import.meta.url));
const win = {};
new Function('window', fs.readFileSync(path.join(here, '..', 'data.js'), 'utf8'))(win);
new Function('window', fs.readFileSync(path.join(here, '..', 'ko.js'), 'utf8'))(win);
// lộ trình (Thứ 2–Thứ 7) bắt đầu 22/12/2026: nhập môn 22/12–8/1 (bài cũ 30/11–18/12 dời ngày) + lộ trình 2027 từ 9/1 — xem tools/build-lo-trinh.mjs
if (fs.existsSync(path.join(here, '..', 'lo-trinh.js'))) new Function('window', fs.readFileSync(path.join(here, '..', 'lo-trinh.js'), 'utf8'))(win);
export const D = win.HOC_DATA, KD = win.KO_DATA, PLAN = win.HOC_PLAN || null, ROOT = path.join(here, '..');
export const EXTRA = new Set('一二三四五六七八九十两零了李文中北京王小语大兴'.split(''));
export function charsUpTo(l){ const s = new Set(EXTRA); D.words.filter(w => w.l <= Math.max(1, l)).forEach(w => [...w.h].forEach(c => s.add(c))); return s; }
export function koGrammarOf(u){ const sc1 = KD.grammar.filter(g => g.lv === 'SC1'); if (u < 1 || u > 14) return []; const a = Math.floor((u - 1) * sc1.length / 14), b = Math.floor(u * sc1.length / 14); return sc1.slice(a, Math.max(a + 1, b)); }
// Thứ 2 → Thứ 7 (6 ngày)
export function weekDates(monday){ const out = []; const d = new Date(monday + 'T00:00:00Z'); for (let i = 0; i < 6; i++){ const x = new Date(d); x.setUTCDate(d.getUTCDate() + i); out.push(x.toISOString().slice(0, 10)); } return out; }

// buổi tiếng Trung có bị giới hạn chữ HSK1 không (chỉ giai đoạn HSK1)
export function zhLimited(zh){ if (!zh) return false; if (zh.lv) return zh.lv === 'HSK1'; return zh.l >= 0 && zh.l <= 15 && !/HSK2|HSK3|HSK4/.test(zh.t || ''); }
