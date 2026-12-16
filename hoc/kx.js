/* kx — tinh đồ. Vào: bấm 3 lần liên tiếp vào con dấu 学 ở góc trái, hoặc #/kx.
   Giải mã: bấm đúp vào con dấu ở tâm bản đồ. Trong chế độ giải mã, bấm một điểm để đánh dấu đã đạt.
   Vị trí hiện tại tự chạy theo ngày trên máy (năm → vòng, ngày trong năm → góc). */
(function(){
  // năm: [năm, can chi]
  const Y = [[2002, '壬午'], [2024, '甲辰'], [2026, '丙午'], [2027, '丁未'], [2028, '戊申'], [2029, '己酉'], [2030, '庚戌'], [2031, '辛亥'], [2032, '壬子']];
  // điểm: [mã, năm, góc (độ), chữ, nghĩa, loại]  loại: m = mốc chính · s = kỳ vọng · o = tuỳ chọn · p = đã qua
  const N = [
    ['a0', 2002, 0, '始', 'Khởi đầu', 'p'],
    ['a1', 2024, 200, '言', 'IELTS 6.5', 'p'],
    ['a2', 2026, 115, '远', 'Đi xa: công tác miền Trung', 'p'],
    ['a3', 2026, 250, '碑', 'Tượng đài cũ: cô gái biết chăm mình', 'p'],
    ['a4', 2026, 335, '立', 'Lập lộ trình', 'p'],
    ['b1', 2027, 40, '律', 'Một năm kỷ luật thép', 'm'],
    ['b2', 2027, 95, '英', 'TOEIC ≈ 800+ (ngang IELTS 6.5)', 'm'],
    ['b3', 2027, 150, '汉', 'HSK3', 'm'],
    ['b4', 2027, 195, '汉⁺', 'HSK4', 's'],
    ['b5', 2027, 245, '韩', 'TOPIK II cấp 4', 'm'],
    ['b6', 2027, 285, '韩⁺', 'TOPIK II cấp 5', 's'],
    ['b7', 2027, 320, '驭', 'Bằng lái hạng B', 'm'],
    ['c1', 2028, 20, '京', 'Về Hà Nội, ổn định', 'm'],
    ['c2', 2028, 80, '琴', 'Học đàn', 'm'],
    ['c3', 2028, 140, '弓', 'Bắn cung · bắn súng trở lại', 'm'],
    ['c4', 2028, 205, '车', 'Mua xe', 'm'],
    ['c5', 2028, 270, '秘', 'Những dự định riêng', 'm'],
    ['d1', 2029, 60, '研', 'Vào học thạc sĩ', 'm'],
    ['d2', 2029, 170, '旗', 'Xin vào Đảng', 'm'],
    ['e1', 2030, 110, '续', 'Giữa chặng thạc sĩ · dự bị', 'm'],
    ['f1', 2031, 40, '硕', 'Hoàn thành thạc sĩ', 'm'],
    ['f2', 2031, 160, '徽', 'Đảng viên chính thức', 'm'],
    ['g1', 2032, 230, '印', 'Thi công chức (nếu còn muốn)', 'o']
  ];
  const KEY = 'hoc-kx';
  const load = () => { try { return JSON.parse(localStorage.getItem(KEY) || '{}'); } catch (e) { return {}; } };
  const save = v => { try { localStorage.setItem(KEY, JSON.stringify(v)); } catch (e) {} };
  let decoded = false;

  function rng(seed){ let h = 2166136261; for (const ch of String(seed)) h = Math.imul(h ^ ch.charCodeAt(0), 16777619); return () => { h += 0x6D2B79F5; let t = h; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  const C = 500, R0 = 46, STEP = 46;
  const ring = y => R0 + Y.findIndex(x => x[0] === y) * STEP;
  const pt = (r, deg) => { const a = (deg - 90) * Math.PI / 180; return [C + r * Math.cos(a), C + r * Math.sin(a)]; };
  const f = n => n.toFixed(1);
  const esc = t => String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

  function nowPos(){
    const d = new Date(), y = d.getFullYear();
    const start = new Date(y, 0, 1), end = new Date(y + 1, 0, 1);
    const frac = (d - start) / (end - start);
    let i = Y.findIndex(x => x[0] === y);
    if (i < 0) { // năm không có vòng riêng: nội suy giữa hai vòng gần nhất
      const j = Y.findIndex(x => x[0] > y);
      if (j < 0) return { y, r: R0 + (Y.length - 1) * STEP + 24, deg: frac * 360 };
      const a = Y[j - 1], b = Y[j]; const t = (y + frac - a[0]) / (b[0] - a[0]);
      return { y, r: ring(a[0]) + t * STEP, deg: frac * 360 };
    }
    return { y, r: ring(y), deg: frac * 360, exact: true };
  }

  function svg(){
    const r = rng('kx-2002'); const done = load(); const now = nowPos(); const out = [];
    const ink = 'var(--ink, #2d2a26)';
    // nền: đường đồng mức méo
    for (let k = 0; k < 26; k++){
      const cx = 120 + r() * 760, cy = 120 + r() * 760, base = 30 + r() * 120, pts = [];
      for (let a = 0; a <= 360; a += 15){ const rr = base * (0.75 + r() * 0.5); pts.push(pt.call(null, rr, a).map((v, i) => v - C + (i ? cy : cx))); }
      out.push(`<path d="M${pts.map(p => f(p[0]) + ' ' + f(p[1])).join(' L')}Z" fill="none" stroke="${ink}" stroke-opacity=".07" stroke-width=".8"/>`);
    }
    // lưới toạ độ + vạch chia độ
    for (let a = 0; a < 360; a += 10){ const [x1, y1] = pt(18, a), [x2, y2] = pt(R0 + (Y.length) * STEP + 20, a); out.push(`<line x1="${f(x1)}" y1="${f(y1)}" x2="${f(x2)}" y2="${f(y2)}" stroke="${ink}" stroke-opacity="${a % 30 ? .035 : .08}" stroke-width=".6"/>`); }
    // các vòng năm
    Y.forEach(([y, cc], i) => {
      const rr = ring(y); const cur = now.exact && now.y === y; const past = y < now.y;
      out.push(`<circle cx="${C}" cy="${C}" r="${rr}" fill="none" stroke="${cur ? 'var(--rose-ink,#a32f5c)' : ink}" stroke-opacity="${cur ? .55 : past ? .25 : .14}" stroke-width="${cur ? 1.6 : .9}" ${y >= 2027 && !cur && !past ? 'stroke-dasharray="2 5"' : ''}/>`);
      for (let t = 0; t < 72; t++){ const [x1, y1] = pt(rr - 3, t * 5), [x2, y2] = pt(rr + (t % 6 ? 3 : 7), t * 5); out.push(`<line x1="${f(x1)}" y1="${f(y1)}" x2="${f(x2)}" y2="${f(y2)}" stroke="${ink}" stroke-opacity=".12" stroke-width=".5"/>`); }
      const [lx, ly] = pt(rr, 352 - i * 7);
      out.push(`<text x="${f(lx)}" y="${f(ly)}" class="dz-cc ${cur ? 'cur' : ''}">${cc}${decoded ? ' · ' + y : ''}</text>`);
    });
    // dây nhiễu: đường cong ngẫu nhiên nối các điểm giả
    const decoy = '乾坤震巽坎離艮兌一二三五七九甲乙丙丁戊己庚辛壬癸子丑寅卯辰巳午未申酉戌亥'.split('');
    const fake = [];
    for (let k = 0; k < 46; k++){ const rr = R0 + r() * (Y.length - 1) * STEP, a = r() * 360; fake.push(pt(rr, a)); }
    for (let k = 0; k < 38; k++){
      const p = fake[Math.floor(r() * fake.length)], q = fake[Math.floor(r() * fake.length)];
      const mx = (p[0] + q[0]) / 2 + (r() - .5) * 240, my = (p[1] + q[1]) / 2 + (r() - .5) * 240;
      out.push(`<path d="M${f(p[0])} ${f(p[1])} Q${f(mx)} ${f(my)} ${f(q[0])} ${f(q[1])}" fill="none" stroke="${ink}" stroke-opacity="${.08 + r() * .1}" stroke-width="${.6 + r() * .8}" ${r() < .5 ? 'stroke-dasharray="1 4"' : ''}/>`);
    }
    fake.forEach(([x, y], i) => {
      out.push(`<circle cx="${f(x)}" cy="${f(y)}" r="${1.5 + r() * 2.5}" fill="${ink}" fill-opacity=".18"/>`);
      if (i % 2 === 0) out.push(`<text x="${f(x + 6)}" y="${f(y - 5)}" class="dz-dz">${decoy[Math.floor(r() * decoy.length)]}${r() < .4 ? Math.floor(r() * 90) : ''}</text>`);
    });
    // đường chính: nối các điểm theo thứ tự thời gian, đi vòng ngoằn ngoèo
    const real = N.map(n => ({ n, p: pt(ring(n[1]), n[2]) }));
    let d = `M${C} ${C}`; let prev = [C, C];
    real.forEach(({ p }, i) => {
      const k1 = [prev[0] + (r() - .5) * 180, prev[1] + (r() - .5) * 180], k2 = [p[0] + (r() - .5) * 160, p[1] + (r() - .5) * 160];
      d += ` C${f(k1[0])} ${f(k1[1])} ${f(k2[0])} ${f(k2[1])} ${f(p[0])} ${f(p[1])}`; prev = p;
    });
    out.push(`<path d="${d}" fill="none" stroke="${ink}" stroke-opacity=".38" stroke-width="1.3"/>`);
    // ba đường mồi cùng độ đậm với đường thật, để nhìn lướt không phân biệt được
    for (let k = 0; k < 3; k++){
      let dd = '', q = fake[Math.floor(r() * fake.length)]; dd = `M${f(q[0])} ${f(q[1])}`;
      for (let j = 0; j < 7; j++){ const nx = fake[Math.floor(r() * fake.length)]; dd += ` C${f(q[0] + (r() - .5) * 200)} ${f(q[1] + (r() - .5) * 200)} ${f(nx[0] + (r() - .5) * 160)} ${f(nx[1] + (r() - .5) * 160)} ${f(nx[0])} ${f(nx[1])}`; q = nx; }
      out.push(`<path d="${dd}" fill="none" stroke="${ink}" stroke-opacity=".3" stroke-width="1.2"/>`);
      fake.slice(k * 9, k * 9 + 5).forEach(([x, y], j) => out.push(`<g class="dz-n fut" transform="translate(${f(x)},${f(y)})"><circle r="5"/><text x="9" y="4" class="dz-ch">${decoy[(k * 7 + j * 3) % decoy.length]}</text></g>`));
    }
    // các điểm thật (lẫn trong điểm giả: cùng kiểu chữ, chỉ hơi đậm hơn)
    real.forEach(({ n, p }) => {
      const [id, y, , ch, vi, kind] = n; const ok = !!done[id] || kind === 'p' && y < now.y || kind === 'p' && y === now.y;
      const fut = y > now.y;
      out.push(`<g class="dz-n ${ok ? 'ok' : ''} ${fut ? 'fut' : ''} k-${kind}" data-id="${id}" transform="translate(${f(p[0])},${f(p[1])})">
        <circle r="${kind === 'm' || kind === 'p' ? 6 : 4.5}" ${kind === 'o' ? 'stroke-dasharray="2 2"' : ''}/>${ok ? '<path d="M-3 0 L-1 2.5 L3.5 -3" class="tick"/>' : ''}
        <text x="9" y="4" class="dz-ch">${esc(ch)}</text>${decoded ? `<text x="9" y="19" class="dz-vi">${esc(vi)}</text>` : ''}</g>`);
    });
    // vị trí hôm nay
    const [hx, hy] = pt(now.r, now.deg);
    out.push(`<g class="dz-here" transform="translate(${f(hx)},${f(hy)})"><circle r="11" class="pulse"/><circle r="4.5"/></g>`);
    // con dấu ở tâm
    out.push(`<g class="dz-seal" id="dzSeal"><rect x="${C - 17}" y="${C - 17}" width="34" height="34" rx="5"/><text x="${C}" y="${C + 7}">道</text></g>`);
    // khung toạ độ
    for (let i = 0; i <= 10; i++){ out.push(`<text x="${12 + i * 97.6}" y="14" class="dz-dz">${String.fromCharCode(65 + i)}${Math.floor(r() * 9)}</text><text x="4" y="${30 + i * 96}" class="dz-dz">${i * 17 % 90}°</text>`); }
    return `<svg viewBox="0 0 1000 1000" class="dz-svg" role="img" aria-label="Sơ đồ">${out.join('')}</svg>`;
  }

  function view(main){
    main.innerHTML = `<div class="dz"><div class="dz-head"><b>${decoded ? 'Bản đồ · đã giải mã' : '道 · 圖'}</b><small>${decoded ? 'Vòng = năm (can chi). Chấm đỏ = hôm nay. Bấm một điểm để đánh dấu đã đạt. Bấm đúp con dấu để khoá lại.' : '— · — · —'}</small></div>${svg()}</div>`;
    const seal = main.querySelector('#dzSeal');
    seal.addEventListener('dblclick', () => { decoded = !decoded; view(main); });
    main.querySelectorAll('.dz-n').forEach(g => g.addEventListener('click', () => {
      if (!decoded) return; const id = g.dataset.id; if (!id) return; const v = load(); if (v[id]) delete v[id]; else v[id] = new Date().toISOString().slice(0, 10); save(v); view(main);
    }));
  }
  window.HOC_VIEWS = Object.assign(window.HOC_VIEWS || {}, { kx: view });

  // lối vào kín: bấm 3 lần liên tiếp vào con dấu 学
  let n = 0, tm = 0;
  document.addEventListener('click', e => {
    if (!e.target.closest || !e.target.closest('.brand .seal')) return;
    n = Date.now() - tm < 600 ? n + 1 : 1; tm = Date.now();
    if (n >= 3) { n = 0; decoded = false; location.hash = '#/kx'; }
  });
})();
