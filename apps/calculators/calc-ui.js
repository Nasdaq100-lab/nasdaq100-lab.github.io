(() => {
  'use strict';

  window.StockLabShell.init('calculators', '주식 계산기 5종');

  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  document.querySelectorAll('.lab-tab').forEach((btn) => {
    btn.addEventListener('click', () => {
      const target = btn.dataset.tab;
      document.querySelectorAll('.lab-tab').forEach((b) => {
        const active = b === btn;
        b.classList.toggle('is-active', active);
        b.setAttribute('aria-selected', String(active));
      });
      ['avg', 'net', 'fx', 'pos', 'card'].forEach((id) => {
        document.getElementById(`tab-${id}`).hidden = id !== target;
      });
    });
  });

  function calcAll() {
    // 1. Avg
    const p1 = +document.getElementById('avg-p1').value || 0;
    const q1 = +document.getElementById('avg-q1').value || 0;
    const p2 = +document.getElementById('avg-p2').value || 0;
    const q2 = +document.getElementById('avg-q2').value || 0;
    const totQ = q1 + q2;
    const totAmt = p1 * q1 + p2 * q2;
    const avg = totQ > 0 ? totAmt / totQ : 0;
    const dropPct = p1 > 0 ? ((avg - p1) / p1) * 100 : 0;
    document.getElementById('avg-out').innerHTML = `
      <h2 class="card-title">물타기 계산 결과</h2>
      <div class="grid-2">
        <div class="kpi-box"><span class="kpi-label">최종 평단가</span><strong class="kpi-value c-accent">${window.StockLabShell.fmtKRW(avg)}</strong><span class="kpi-note mono">기존 대비 ${window.StockLabShell.fmtPct(dropPct)}</span></div>
        <div class="kpi-box"><span class="kpi-label">총 매수 금액</span><strong class="kpi-value">${window.StockLabShell.fmtKRW(totAmt)}</strong><span class="kpi-note mono">총 ${totQ.toLocaleString('ko-KR')}주</span></div>
      </div>`;

    // 2. Net
    const nb = +document.getElementById('net-buy').value || 0;
    const ns = +document.getElementById('net-sell').value || 0;
    const nq = +document.getElementById('net-qty').value || 0;
    const nf = (+document.getElementById('net-fee').value || 0) / 100;
    const nt = (+document.getElementById('net-tax').value || 0) / 100;
    const buyAmt = nb * nq, sellAmt = ns * nq;
    const fees = buyAmt * nf + sellAmt * nf + sellAmt * nt;
    const netProfit = sellAmt - buyAmt - fees;
    const netRet = buyAmt > 0 ? (netProfit / buyAmt) * 100 : 0;
    document.getElementById('net-out').innerHTML = `
      <h2 class="card-title">세후 실수익 결과</h2>
      <div class="grid-2">
        <div class="kpi-box"><span class="kpi-label">실현 손익 (세후)</span><strong class="kpi-value ${netProfit >= 0 ? 'c-good' : 'c-bad'}">${window.StockLabShell.fmtKRW(netProfit)}</strong><span class="kpi-note mono">${window.StockLabShell.fmtPct(netRet, 2)}</span></div>
        <div class="kpi-box"><span class="kpi-label">총 수수료 + 거래세</span><strong class="kpi-value c-warn">${window.StockLabShell.fmtKRW(fees)}</strong><span class="kpi-note mono">매도금 ${window.StockLabShell.fmtKRW(sellAmt)}</span></div>
      </div>`;

    // 3. FX
    const fp1 = Math.max(0.0001, +document.getElementById('fx-p1').value || 1);
    const fp2 = Math.max(0, +document.getElementById('fx-p2').value || 0);
    const fr1 = Math.max(0.0001, +document.getElementById('fx-r1').value || 1);
    const fr2 = Math.max(0, +document.getElementById('fx-r2').value || 0);
    const stockRet = (fp2 / fp1 - 1) * 100;
    const fxRet = (fr2 / fr1 - 1) * 100;
    const krwRet = ((fp2 * fr2) / (fp1 * fr1) - 1) * 100;
    document.getElementById('fx-out').innerHTML = `
      <h2 class="card-title">원화 환산 수익률</h2>
      <div class="grid-3">
        <div class="kpi-box"><span class="kpi-label">주가 수익률 ($)</span><strong class="kpi-value ${stockRet >= 0 ? 'c-good' : 'c-bad'}">${window.StockLabShell.fmtPct(stockRet)}</strong></div>
        <div class="kpi-box"><span class="kpi-label">환율 변동</span><strong class="kpi-value ${fxRet >= 0 ? 'c-good' : 'c-bad'}">${window.StockLabShell.fmtPct(fxRet)}</strong></div>
        <div class="kpi-box"><span class="kpi-label">원화 최종 수익률</span><strong class="kpi-value c-accent">${window.StockLabShell.fmtPct(krwRet)}</strong></div>
      </div>`;

    // 4. Position
    const cap = +document.getElementById('pos-cap').value || 0;
    const riskPct = (+document.getElementById('pos-risk').value || 0) / 100;
    const entry = +document.getElementById('pos-entry').value || 0;
    const stop = +document.getElementById('pos-stop').value || 0;
    const target = +document.getElementById('pos-target').value || 0;
    const riskWon = cap * riskPct;
    const perShareRisk = Math.max(1, entry - stop);
    const qty = Math.floor(riskWon / perShareRisk);
    const rr = (target - entry) / perShareRisk;
    document.getElementById('pos-out').innerHTML = `
      <h2 class="card-title">권장 포지션 크기</h2>
      <div class="grid-2">
        <div class="kpi-box"><span class="kpi-label">권장 매수 수량</span><strong class="kpi-value c-accent">${qty.toLocaleString('ko-KR')}주</strong><span class="kpi-note mono">투입금 ${window.StockLabShell.fmtKRW(qty * entry)}</span></div>
        <div class="kpi-box"><span class="kpi-label">손익비 (R:R)</span><strong class="kpi-value ${rr >= 2 ? 'c-good' : 'c-warn'}">1 : ${rr.toFixed(2)}</strong><span class="kpi-note mono">허용 손실 ${window.StockLabShell.fmtKRW(riskWon)}</span></div>
      </div>`;

    // 5. Card
    const cname = document.getElementById('card-name').value || 'TICKER';
    const cb = Math.max(0.0001, +document.getElementById('card-buy').value || 1);
    const cn = Math.max(0, +document.getElementById('card-now').value || 0);
    const cq = +document.getElementById('card-qty').value || 0;
    const cu = document.getElementById('card-unit').value || '$';
    const cret = (cn / cb - 1) * 100;
    const cprofit = (cn - cb) * cq;
    document.getElementById('cert-preview').innerHTML = `
      <div class="cert-ticker">${esc(cname)}</div>
      <div class="cert-ret" style="color:${cret >= 0 ? '#34d399' : '#f87171'}">${window.StockLabShell.fmtPct(cret, 2)}</div>
      <div class="cert-grid">
        <div><span>평단가 → 현재가</span><strong class="mono">${esc(cu)}${cb.toLocaleString('ko-KR')} → ${esc(cu)}${cn.toLocaleString('ko-KR')}</strong></div>
        <div><span>평가 손익 (${cq.toLocaleString('ko-KR')}주)</span><strong class="mono">${cprofit >= 0 ? '+' : ''}${esc(cu)}${Math.round(cprofit).toLocaleString('ko-KR')}</strong></div>
      </div>`;
  }

  document.querySelectorAll('input').forEach((el) => el.addEventListener('input', calcAll));
  calcAll();
})();
