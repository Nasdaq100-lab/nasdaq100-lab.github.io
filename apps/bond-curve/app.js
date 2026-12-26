(() => {
  'use strict';

  window.StockLabShell.init('bond-curve', '채권·금리 커브·듀레이션 랩');

  const BOND_PRESETS = {
    us10: { face: 10000, freq: 2, coupon: 4.0, ytm: 4.3, mat: 10 },
    tlt25: { face: 10000, freq: 2, coupon: 3.75, ytm: 4.6, mat: 25 },
    kr3: { face: 10000, freq: 2, coupon: 3.0, ytm: 2.9, mat: 3 },
    zero: { face: 10000, freq: 1, coupon: 0.0, ytm: 4.5, mat: 15 }
  };

  const CURVES = {
    normal:   { note: '정상적 우상향 곡선: 장기 채권일수록 기간 프리미엄이 붙어 금리가 높습니다.', pts: [['3M', 3.4], ['1Y', 3.6], ['2Y', 3.85], ['5Y', 4.1], ['10Y', 4.45], ['30Y', 4.85]] },
    inverted: { note: '장단기 금리 역전(10Y < 2Y): 긴축 고금리로 경기 둔화·금리 인하 기대가 반영된 신호입니다.', pts: [['3M', 5.35], ['1Y', 5.1], ['2Y', 4.85], ['5Y', 4.35], ['10Y', 4.15], ['30Y', 4.3]] },
    flat:     { note: '평탄화 곡선: 통화정책 전환기(인상 종료 또는 인하 직전)에 자주 나타납니다.', pts: [['3M', 4.15], ['1Y', 4.18], ['2Y', 4.2], ['5Y', 4.22], ['10Y', 4.25], ['30Y', 4.32]] },
    steep:    { note: '가파른 우상향(Bull/Bear Steepening): 단기 금리가 인하되면서 경기 회복 기대가 커진 구간입니다.', pts: [['3M', 2.2], ['1Y', 2.5], ['2Y', 2.9], ['5Y', 3.65], ['10Y', 4.35], ['30Y', 4.95]] }
  };

  let curCurve = 'normal';

  function priceBond(face, couponPct, ytmPct, matYears, freq) {
    const n = Math.max(1, Math.round(matYears * freq));
    const c = (face * (couponPct / 100)) / freq;
    const r = (ytmPct / 100) / freq;
    let pv = 0, macNum = 0, convNum = 0;

    for (let t = 1; t <= n; t++) {
      const cf = t === n ? (c + face) : c;
      const df = Math.pow(1 + r, -t);
      const pvT = cf * df;
      pv += pvT;
      macNum += (t / freq) * pvT;
      convNum += (t * (t + 1) / (freq * freq)) * pvT;
    }

    const macDur = macNum / Math.max(1e-9, pv);
    const modDur = macDur / (1 + r);
    const convexity = convNum / (Math.max(1e-9, pv) * Math.pow(1 + r, 2));
    const dv01 = pv * modDur * 0.0001;
    return { price: pv, macDur, modDur, convexity, dv01 };
  }

  function render() {
    const face = Math.max(100, +document.getElementById('b-face').value || 10000);
    const freq = +document.getElementById('b-freq').value || 2;
    const coupon = +document.getElementById('b-coupon').value;
    const ytm = +document.getElementById('b-ytm').value;
    const mat = +document.getElementById('b-mat').value;

    document.getElementById('v-coupon').textContent = `${coupon.toFixed(2)}%`;
    document.getElementById('v-ytm').textContent = `${ytm.toFixed(2)}%`;
    document.getElementById('v-mat').textContent = `${mat}년`;

    const res = priceBond(face, coupon, ytm, mat, freq);
    const premPct = (res.price / face - 1) * 100;

    document.getElementById('bond-kpis').innerHTML = `
      <div class="kpi-box">
        <span class="kpi-label">채권 이론 가격</span>
        <strong class="kpi-value c-accent">${res.price.toLocaleString('ko-KR', { maximumFractionDigits: 1 })}</strong>
        <span class="kpi-note mono">액면 대비 ${window.StockLabShell.fmtPct(premPct, 2)}</span>
      </div>
      <div class="kpi-box">
        <span class="kpi-label">수정 듀레이션 (ModDur)</span>
        <strong class="kpi-value">${res.modDur.toFixed(2)}년</strong>
        <span class="kpi-note mono">금리 +1%p 시 약 -${res.modDur.toFixed(1)}%</span>
      </div>
      <div class="kpi-box">
        <span class="kpi-label">볼록성 (Convexity)</span>
        <strong class="kpi-value c-good">${res.convexity.toFixed(1)}</strong>
        <span class="kpi-note">금리 급락 시 추가 상승 쿠션</span>
      </div>
      <div class="kpi-box">
        <span class="kpi-label">DV01 (금리 1bp 변동)</span>
        <strong class="kpi-value c-warn">${res.dv01.toFixed(2)}</strong>
        <span class="kpi-note mono">매콜리 듀레이션 ${res.macDur.toFixed(2)}년</span>
      </div>
    `;

    const isDark = window.StockLabShell.isDark();
    const grid = isDark ? 'rgba(255,255,255,0.08)' : 'rgba(15,23,42,0.08)';
    const axis = isDark ? '#94a3b8' : '#64748b';
    const cMain = isDark ? '#60a5fa' : '#1d4ed8';
    const cLin = isDark ? '#fbbf24' : '#d97706';

    // 1. Shock SVG (-200bp .. +200bp)
    const shocks = [];
    for (let bp = -200; bp <= 200; bp += 20) {
      const ny = Math.max(0.1, ytm + bp / 100);
      const exactP = priceBond(face, coupon, ny, mat, freq).price;
      const exactPct = (exactP / res.price - 1) * 100;
      const linPct = (-res.modDur * (bp / 100));
      shocks.push({ bp, exactPct, linPct });
    }

    const W = 760, H = 260, pad = { top: 18, right: 24, bottom: 30, left: 56 };
    const pW = W - pad.left - pad.right, pH = H - pad.top - pad.bottom;
    const allY = shocks.flatMap((s) => [s.exactPct, s.linPct]);
    const minY = Math.min(-10, ...allY) * 1.1;
    const maxY = Math.max(10, ...allY) * 1.1;
    const xOf = (i) => pad.left + (i / (shocks.length - 1)) * pW;
    const yOf = (v) => pad.top + (1 - (v - minY) / (maxY - minY)) * pH;

    let sp = [];
    for (let t = 0; t <= 4; t++) {
      const v = minY + (t / 4) * (maxY - minY);
      const y = yOf(v);
      sp.push(`<line x1="${pad.left}" y1="${y}" x2="${W - pad.right}" y2="${y}" stroke="${grid}"/>`);
      sp.push(`<text x="${pad.left - 8}" y="${y + 4}" text-anchor="end" fill="${axis}" font-size="11" font-family="ui-monospace, Menlo, monospace">${v >= 0 ? '+' : ''}${v.toFixed(0)}%</text>`);
    }
    sp.push(`<line x1="${pad.left}" y1="${yOf(0)}" x2="${W - pad.right}" y2="${yOf(0)}" stroke="${axis}" stroke-dasharray="3 3" opacity="0.6"/>`);
    [0, 5, 10, 15, 20].forEach((idx) => {
      const bp = shocks[idx].bp;
      sp.push(`<text x="${xOf(idx)}" y="${H - 8}" text-anchor="middle" fill="${axis}" font-size="11" font-family="ui-monospace, Menlo, monospace">${bp >= 0 ? '+' : ''}${bp}bp</text>`);
    });
    const dLin = shocks.map((s, i) => `${i === 0 ? 'M' : 'L'}${xOf(i).toFixed(1)},${yOf(s.linPct).toFixed(1)}`).join(' ');
    const dEx = shocks.map((s, i) => `${i === 0 ? 'M' : 'L'}${xOf(i).toFixed(1)},${yOf(s.exactPct).toFixed(1)}`).join(' ');
    sp.push(`<path d="${dLin}" fill="none" stroke="${cLin}" stroke-width="1.8" stroke-dasharray="5 4"/>`);
    sp.push(`<path d="${dEx}" fill="none" stroke="${cMain}" stroke-width="2.6"/>`);
    document.getElementById('shock-svg').innerHTML = sp.join('');

    // 2. Yield Curve SVG
    const cv = CURVES[curCurve];
    document.getElementById('curve-note').textContent = cv.note;
    const y2 = cv.pts[2][1], y10 = cv.pts[4][1];
    const spreadBp = Math.round((y10 - y2) * 100);
    const sb = document.getElementById('spread-badge');
    sb.textContent = `10Y − 2Y 스프레드: ${spreadBp >= 0 ? '+' : ''}${spreadBp}bp`;
    sb.style.color = spreadBp < 0 ? 'var(--bad)' : 'var(--good)';
    sb.style.background = spreadBp < 0 ? 'var(--bad-soft)' : 'var(--good-soft)';

    const cW = 760, cH = 220, cPad = { top: 20, right: 30, bottom: 32, left: 52 };
    const cpW = cW - cPad.left - cPad.right, cpH = cH - cPad.top - cPad.bottom;
    const cx = (i) => cPad.left + (i / (cv.pts.length - 1)) * cpW;
    const cy = (v) => cPad.top + (1 - (v - 1.5) / 4.5) * cpH;

    let cp = [];
    [2, 3, 4, 5, 6].forEach((lvl) => {
      const y = cy(lvl);
      cp.push(`<line x1="${cPad.left}" y1="${y}" x2="${cW - cPad.right}" y2="${y}" stroke="${grid}"/>`);
      cp.push(`<text x="${cPad.left - 8}" y="${y + 4}" text-anchor="end" fill="${axis}" font-size="11" font-family="ui-monospace, Menlo, monospace">${lvl.toFixed(1)}%</text>`);
    });
    const dCurve = cv.pts.map((p, i) => `${i === 0 ? 'M' : 'L'}${cx(i).toFixed(1)},${cy(p[1]).toFixed(1)}`).join(' ');
    cp.push(`<path d="${dCurve}" fill="none" stroke="${cMain}" stroke-width="2.8" stroke-linejoin="round"/>`);
    cv.pts.forEach((p, i) => {
      const x = cx(i), y = cy(p[1]);
      cp.push(`<circle cx="${x}" cy="${y}" r="4.5" fill="${cMain}"/>`);
      cp.push(`<text x="${x}" y="${y - 10}" text-anchor="middle" fill="${axis}" font-size="11" font-weight="700" font-family="ui-monospace, Menlo, monospace">${p[1].toFixed(2)}%</text>`);
      cp.push(`<text x="${x}" y="${cH - 10}" text-anchor="middle" fill="${axis}" font-size="11.5" font-weight="700">${p[0]}</text>`);
    });
    document.getElementById('curve-svg').innerHTML = cp.join('');
  }

  document.querySelectorAll('#bond-presets .pill-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      const p = BOND_PRESETS[btn.dataset.bp];
      document.querySelectorAll('#bond-presets .pill-btn').forEach((b) => b.classList.toggle('is-active', b === btn));
      document.getElementById('b-face').value = p.face;
      document.getElementById('b-freq').value = p.freq;
      document.getElementById('b-coupon').value = p.coupon;
      document.getElementById('b-ytm').value = p.ytm;
      document.getElementById('b-mat').value = p.mat;
      render();
    });
  });

  document.querySelectorAll('#curve-presets .pill-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      curCurve = btn.dataset.cv;
      document.querySelectorAll('#curve-presets .pill-btn').forEach((b) => b.classList.toggle('is-active', b === btn));
      render();
    });
  });

  ['b-face', 'b-freq', 'b-coupon', 'b-ytm', 'b-mat'].forEach((id) => document.getElementById(id).addEventListener('input', render));
  window.addEventListener('stocklab:themechange', render);
  render();
})();
