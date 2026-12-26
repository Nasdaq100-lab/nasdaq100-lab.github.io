(() => {
  'use strict';

  window.StockLabShell.init('damodaran', '다모다란 DCF · WACC 연구실');

  const PRESETS = {
    bigtech: { rev: 10000, price: 150, shares: 200, cash: 2500, debt: 1200, tax: 21, g5: 15, opm: 28, stc: 2.2, tg: 3.0, rf: 4.2, erp: 4.6, crp: 0.0, beta: 1.15, kd: 5.2 },
    kr_semi: { rev: 700000, price: 75000, shares: 6000, cash: 950000, debt: 180000, tax: 22, g5: 10, opm: 18, stc: 1.3, tg: 2.5, rf: 3.3, erp: 4.6, crp: 0.75, beta: 1.10, kd: 4.2 },
    value:   { rev: 12000, price: 82, shares: 150, cash: 1800, debt: 3500, tax: 24, g5: 4.5, opm: 15, stc: 1.6, tg: 2.0, rf: 4.2, erp: 4.6, crp: 0.0, beta: 0.85, kd: 5.0 },
    saas:    { rev: 2500, price: 95, shares: 120, cash: 1100, debt: 200, tax: 21, g5: 28, opm: 24, stc: 2.8, tg: 3.5, rf: 4.2, erp: 4.6, crp: 0.0, beta: 1.35, kd: 5.8 }
  };

  function readInputs() {
    return {
      rev: Math.max(1, +document.getElementById('d-rev').value || 1000),
      price: Math.max(0.01, +document.getElementById('d-price').value || 100),
      shares: Math.max(0.01, +document.getElementById('d-shares').value || 100),
      cash: Math.max(0, +document.getElementById('d-cash').value || 0),
      debt: Math.max(0, +document.getElementById('d-debt').value || 0),
      tax: Math.max(0, Math.min(50, +document.getElementById('d-tax').value || 21)) / 100,
      g5: (+document.getElementById('d-g5').value || 10) / 100,
      opm: (+document.getElementById('d-opm').value || 20) / 100,
      stc: Math.max(0.2, +document.getElementById('d-stc').value || 2.0),
      tg: (+document.getElementById('d-tg').value || 3.0) / 100,
      rf: (+document.getElementById('d-rf').value || 4.2) / 100,
      erp: (+document.getElementById('d-erp').value || 4.6) / 100,
      crp: (+document.getElementById('d-crp').value || 0) / 100,
      beta: Math.max(0.2, +document.getElementById('d-beta').value || 1.0),
      kd: (+document.getElementById('d-kd').value || 5.0) / 100
    };
  }

  function computeDCF(inp, overrideWacc = null, overrideTg = null, overrideG5 = null) {
    const mktCap = inp.price * inp.shares;
    const totalCap = Math.max(1, mktCap + inp.debt);
    const wE = mktCap / totalCap;
    const wD = inp.debt / totalCap;
    const ke = inp.rf + inp.beta * (inp.erp + inp.crp);
    const kdAfter = inp.kd * (1 - inp.tax);
    const wacc = overrideWacc !== null ? overrideWacc : (wE * ke + wD * kdAfter);
    const tg = overrideTg !== null ? overrideTg : inp.tg;
    const g5 = overrideG5 !== null ? overrideG5 : inp.g5;

    const effWacc = Math.max(tg + 0.008, wacc);
    const rows = [];
    let prevRev = inp.rev;
    let sumPvFcff = 0;

    for (let yr = 1; yr <= 5; yr++) {
      // Smoothly taper growth toward terminal growth in year 5
      const yrG = yr <= 3 ? g5 : g5 - (g5 - tg) * ((yr - 3) / 3);
      const rev = prevRev * (1 + yrG);
      const nopat = rev * inp.opm * (1 - inp.tax);
      const reinvest = Math.max(0, (rev - prevRev) / inp.stc);
      const fcff = nopat - reinvest;
      const pv = fcff / Math.pow(1 + effWacc, yr);
      sumPvFcff += pv;
      rows.push({ yr, rev, nopat, reinvest, fcff, pv });
      prevRev = rev;
    }

    // Terminal value (Damodaran stable reinvestment = g / ROIC, approximated by WACC)
    const rev6 = prevRev * (1 + tg);
    const nopat6 = rev6 * inp.opm * (1 - inp.tax);
    const stableReinvestRate = Math.min(0.65, Math.max(0, tg / Math.max(0.04, effWacc)));
    const fcff6 = nopat6 * (1 - stableReinvestRate);
    const tv = fcff6 / (effWacc - tg);
    const pvTv = tv / Math.pow(1 + effWacc, 5);

    const opValue = sumPvFcff + pvTv;
    const eqValue = opValue + inp.cash - inp.debt;
    const fairPrice = eqValue / inp.shares;
    const upside = (fairPrice / inp.price - 1) * 100;

    return { ke, kdAfter, wacc: effWacc, rows, sumPvFcff, pvTv, opValue, eqValue, fairPrice, upside, mktCap };
  }

  function solveImpliedGrowth(inp) {
    let lo = -0.15, hi = 0.65;
    for (let i = 0; i < 36; i++) {
      const mid = (lo + hi) / 2;
      const res = computeDCF(inp, null, null, mid);
      if (res.fairPrice < inp.price) lo = mid;
      else hi = mid;
    }
    return ((lo + hi) / 2) * 100;
  }

  let lastReport = null;

  function render() {
    const inp = readInputs();
    document.getElementById('v-g5').textContent = `${(inp.g5 * 100).toFixed(1)}%`;
    document.getElementById('v-opm').textContent = `${(inp.opm * 100).toFixed(1)}%`;
    document.getElementById('v-stc').textContent = `${inp.stc.toFixed(1)}x`;
    document.getElementById('v-tg').textContent = `${(inp.tg * 100).toFixed(2)}%`;

    const res = computeDCF(inp);
    const impliedG = solveImpliedGrowth(inp);
    lastReport = { inp, res, impliedG };

    const upCls = res.upside >= 10 ? 'c-good' : res.upside <= -10 ? 'c-bad' : 'c-warn';
    const verdict = res.upside >= 15 ? '저평가 구간' : res.upside <= -15 ? '고평가 구간' : '적정 가치 부근';

    document.getElementById('dcf-kpis').innerHTML = `
      <div class="kpi-box">
        <span class="kpi-label">1주당 적정주가 (내재가치)</span>
        <strong class="kpi-value c-accent">${res.fairPrice.toLocaleString('ko-KR', { maximumFractionDigits: 1 })}</strong>
        <span class="kpi-note mono">현재가 ${inp.price.toLocaleString('ko-KR')}</span>
      </div>
      <div class="kpi-box">
        <span class="kpi-label">상승 여력 (안전마진)</span>
        <strong class="kpi-value ${upCls}">${window.StockLabShell.fmtPct(res.upside)}</strong>
        <span class="kpi-note">${verdict}</span>
      </div>
      <div class="kpi-box">
        <span class="kpi-label">가중평균자본비용 (WACC)</span>
        <strong class="kpi-value">${(res.wacc * 100).toFixed(2)}%</strong>
        <span class="kpi-note mono">Ke ${(res.ke * 100).toFixed(2)}% · Kd(세후) ${(res.kdAfter * 100).toFixed(2)}%</span>
      </div>
      <div class="kpi-box">
        <span class="kpi-label">영구가치 (TV) 비중</span>
        <strong class="kpi-value">${((res.pvTv / Math.max(1, res.opValue)) * 100).toFixed(1)}%</strong>
        <span class="kpi-note">영업가치 중 5년 이후 비중</span>
      </div>
    `;

    // Value Bridge
    const maxB = Math.max(1, res.opValue, res.eqValue, res.mktCap);
    const bridgeRows = [
      { name: '5년 FCFF 현가', val: res.sumPvFcff, col: 'var(--accent)' },
      { name: '영구가치 현가', val: res.pvTv, col: 'var(--purple)' },
      { name: '+ 현금성자산', val: inp.cash, col: 'var(--good)' },
      { name: '− 총 차입금', val: -inp.debt, col: 'var(--bad)' },
      { name: '= 주주가치 합계', val: res.eqValue, col: 'var(--accent)' }
    ];
    document.getElementById('value-bridge').innerHTML = bridgeRows.map((b) => {
      const w = Math.min(100, Math.max(3, (Math.abs(b.val) / maxB) * 100));
      return `
        <div class="wf-bar-row">
          <span style="font-weight:600; color:var(--text-secondary);">${b.name}</span>
          <div class="wf-track"><div class="wf-fill" style="width:${w.toFixed(1)}%; background:${b.col};"></div></div>
          <strong class="mono" style="text-align:right;">${Math.round(b.val).toLocaleString('ko-KR')}</strong>
        </div>
      `;
    }).join('');

    // Reverse DCF Box
    const gap = impliedG - inp.g5 * 100;
    document.getElementById('reverse-dcf-box').innerHTML = `
      <div class="kpi-box" style="margin-bottom:10px;">
        <span class="kpi-label">현재 주가가 반영한 향후 5년 연 매출성장률</span>
        <strong class="kpi-value c-accent">${impliedG.toFixed(1)}% / 년</strong>
        <span class="kpi-note">내 가정(${(inp.g5 * 100).toFixed(1)}%) 대비 ${gap >= 0 ? `+${gap.toFixed(1)}%p 더 높은 성장` : `${gap.toFixed(1)}%p 낮은 성장`}을 시장이 요구 중</span>
      </div>
      <p style="margin:0; font-size:13px; color:var(--text-secondary);">
        ${gap > 2
          ? '시장이 내 가정보다 훨씬 높은 고성장을 이미 주가에 선반영하고 있습니다. 실적 서프라이즈가 없다면 멀티플 조정 위험을 점검하세요.'
          : gap < -2
            ? '시장이 보수적인 성장률을 반영하고 있어, 내 가정이 실현된다면 안전마진이 확보되는 구간입니다.'
            : '현재 주가는 입력한 성장률·마진 가정과 대체로 균형을 이루고 있습니다.'}
      </p>
    `;

    // 5x5 Sensitivity Matrix (WACC -1%..+1% vs Terminal g -0.5%..+0.5%)
    const wSteps = [-0.01, -0.005, 0, 0.005, 0.01].map((d) => Math.max(0.03, res.wacc + d));
    const gSteps = [-0.005, -0.0025, 0, 0.0025, 0.005].map((d) => Math.max(0.005, inp.tg + d));

    const headCols = gSteps.map((g) => `<th class="mono">g ${(g * 100).toFixed(2)}%</th>`).join('');
    const bodyRows = wSteps.map((w, wi) => {
      const cells = gSteps.map((g, gi) => {
        const sim = computeDCF(inp, w, g);
        const cls = sim.upside >= 10 ? 'heat-cell-up' : sim.upside <= -10 ? 'heat-cell-dn' : 'heat-cell-mid';
        const ctr = (wi === 2 && gi === 2) ? ' heat-center' : '';
        return `<td class="mono ${cls}${ctr}">${sim.fairPrice.toLocaleString('ko-KR', { maximumFractionDigits: 1 })}</td>`;
      }).join('');
      return `<tr><th class="mono">WACC ${(w * 100).toFixed(2)}%</th>${cells}</tr>`;
    }).join('');

    document.getElementById('sensitivity-wrap').innerHTML = `
      <table class="heat-table">
        <thead><tr><th>WACC \\ 영구성장률</th>${headCols}</tr></thead>
        <tbody>${bodyRows}</tbody>
      </table>
    `;

    // 5-Year FCFF Table
    document.getElementById('fcff-tbody').innerHTML = res.rows.map((r) => `
      <tr>
        <td class="mono"><strong>Year ${r.yr}</strong></td>
        <td class="mono">${Math.round(r.rev).toLocaleString('ko-KR')}</td>
        <td class="mono">${Math.round(r.nopat).toLocaleString('ko-KR')}</td>
        <td class="mono c-warn">-${Math.round(r.reinvest).toLocaleString('ko-KR')}</td>
        <td class="mono c-good"><strong>${Math.round(r.fcff).toLocaleString('ko-KR')}</strong></td>
        <td class="mono c-accent">${Math.round(r.pv).toLocaleString('ko-KR')}</td>
      </tr>
    `).join('');
  }

  // Presets
  document.querySelectorAll('#dcf-presets .pill-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      const p = PRESETS[btn.dataset.preset];
      if (!p) return;
      document.querySelectorAll('#dcf-presets .pill-btn').forEach((b) => b.classList.toggle('is-active', b === btn));
      Object.entries(p).forEach(([k, v]) => {
        const el = document.getElementById(`d-${k}`);
        if (el) el.value = v;
      });
      render();
    });
  });

  document.querySelectorAll('input').forEach((el) => el.addEventListener('input', render));

  // Export Markdown Report
  document.getElementById('export-md-btn').addEventListener('click', () => {
    if (!lastReport) return;
    const { inp, res, impliedG } = lastReport;
    const md = [
      '# 다모다란 DCF 밸류에이션 리포트',
      '',
      `- 현재 주가: ${inp.price}`,
      `- 1주당 적정주가(내재가치): ${res.fairPrice.toFixed(2)} (${res.upside >= 0 ? '+' : ''}${res.upside.toFixed(1)}%)`,
      `- WACC: ${(res.wacc * 100).toFixed(2)}% (Ke ${(res.ke * 100).toFixed(2)}%, 세후 Kd ${(res.kdAfter * 100).toFixed(2)}%)`,
      `- 시장 반영 5년 기대 매출성장률 (Reverse DCF): ${impliedG.toFixed(1)}%`,
      '',
      '## 5년 추정 FCFF',
      '| 연도 | 매출 | NOPAT | 재투자 | FCFF | 현재가치 |',
      '|---|---:|---:|---:|---:|---:|',
      ...res.rows.map((r) => `| Year ${r.yr} | ${Math.round(r.rev)} | ${Math.round(r.nopat)} | ${Math.round(r.reinvest)} | ${Math.round(r.fcff)} | ${Math.round(r.pv)} |`)
    ].join('\n');
    const blob = new Blob([md], { type: 'text/markdown;charset=utf-8' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'damodaran-dcf-report.md';
    a.click();
    URL.revokeObjectURL(a.href);
  });

  render();
})();
