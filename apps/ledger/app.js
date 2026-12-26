(() => {
  'use strict';

  window.StockLabShell.init('ledger', '복식부기 플레인텍스트 원장');

  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  const STORAGE_KEY = 'stocklab-ledger-v1';
  const DEMO_TX = [
    { id: 1, date: '2026-12-01', desc: '기초 통장 잔액 세팅', from: 'Equity:Opening', to: 'Assets:Checking', amt: 12000000 },
    { id: 2, date: '2026-12-01', desc: '기초 ETF 평가 자산', from: 'Equity:Opening', to: 'Assets:Stock:ETF', amt: 28000000 },
    { id: 3, date: '2026-12-05', desc: '월 급여 입금', from: 'Income:Salary', to: 'Assets:Checking', amt: 4500000 },
    { id: 4, date: '2026-12-07', desc: '월세 및 관리비', from: 'Assets:Checking', to: 'Expenses:Housing', amt: 850000 },
    { id: 5, date: '2026-12-10', desc: 'ISA 계좌 월 적립 이체', from: 'Assets:Checking', to: 'Assets:ISA', amt: 1200000 },
    { id: 6, date: '2026-12-12', desc: 'QQQ·S&P500 적립 매수', from: 'Assets:Checking', to: 'Assets:Stock:ETF', amt: 1000000 },
    { id: 7, date: '2026-12-15', desc: '식비·생활비 (신용카드)', from: 'Liabilities:Card', to: 'Expenses:Living', amt: 720000 },
    { id: 8, date: '2026-12-20', desc: 'ETF 분기 배당금 입금', from: 'Income:Dividend', to: 'Assets:Brokerage', amt: 185000 }
  ];

  function loadTx() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) return JSON.parse(raw);
    } catch (e) {}
    return DEMO_TX.slice();
  }

  function saveTx(list) {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(list)); } catch (e) {}
  }

  let transactions = loadTx();
  document.getElementById('tx-date').value = new Date().toISOString().slice(0, 10);

  function toBeancount(list) {
    const lines = [
      '; 주식 실험실 복식부기 플레인텍스트 원장 (Beancount 형식)',
      'option "operating_currency" "KRW"',
      ''
    ];
    const sorted = [...list].sort((a, b) => a.date.localeCompare(b.date));
    sorted.forEach((tx) => {
      lines.push(`${tx.date} * "${tx.desc.replace(/"/g, "'")}"`);
      lines.push(`  ${tx.to.padEnd(24)} ${tx.amt.toLocaleString('en-US')} KRW`);
      lines.push(`  ${tx.from.padEnd(24)} -${tx.amt.toLocaleString('en-US')} KRW`);
      lines.push('');
    });
    return lines.join('\n');
  }

  function render() {
    const balances = {};
    transactions.forEach((tx) => {
      balances[tx.to] = (balances[tx.to] || 0) + tx.amt;
      balances[tx.from] = (balances[tx.from] || 0) - tx.amt;
    });

    let assets = 0, liabilities = 0, income = 0, expenses = 0;
    Object.entries(balances).forEach(([acc, val]) => {
      if (acc.startsWith('Assets:')) assets += val;
      else if (acc.startsWith('Liabilities:')) liabilities += (-val); // credit balance is liability
      else if (acc.startsWith('Income:')) income += (-val);
      else if (acc.startsWith('Expenses:')) expenses += val;
    });

    const netWorth = assets - liabilities;
    const savingsRate = income > 0 ? ((income - expenses) / income) * 100 : 0;

    document.getElementById('ledger-kpis').innerHTML = `
      <div class="kpi-box"><span class="kpi-label">순자산 (자산 − 부채)</span><strong class="kpi-value c-accent">${window.StockLabShell.fmtKRW(netWorth)}</strong><span class="kpi-note mono">총자산 ${window.StockLabShell.fmtKRW(assets)}</span></div>
      <div class="kpi-box"><span class="kpi-label">총 부채</span><strong class="kpi-value ${liabilities > 0 ? 'c-warn' : ''}">${window.StockLabShell.fmtKRW(liabilities)}</strong><span class="kpi-note">카드 미결제·대출 합계</span></div>
      <div class="kpi-box"><span class="kpi-label">기간 총 수입</span><strong class="kpi-value c-good">${window.StockLabShell.fmtKRW(income)}</strong><span class="kpi-note mono">지출 ${window.StockLabShell.fmtKRW(expenses)}</span></div>
      <div class="kpi-box"><span class="kpi-label">저축률 (수입 대비)</span><strong class="kpi-value ${savingsRate >= 30 ? 'c-good' : 'c-warn'}">${savingsRate.toFixed(1)}%</strong><span class="kpi-note mono">잉여 ${window.StockLabShell.fmtKRW(income - expenses)}</span></div>
    `;

    // Balance Table
    const accRows = Object.entries(balances)
      .filter(([, v]) => v !== 0)
      .sort(([a], [b]) => a.localeCompare(b));
    document.getElementById('balance-tbody').innerHTML = accRows.map(([acc, v]) => {
      const displayVal = (acc.startsWith('Liabilities:') || acc.startsWith('Income:') || acc.startsWith('Equity:')) ? -v : v;
      return `<tr><td class="mono">${acc}</td><td class="mono"><strong>${window.StockLabShell.fmtKRW(displayVal)}</strong></td></tr>`;
    }).join('') || '<tr><td colspan="2" style="text-align:center; color:var(--text-muted);">기록된 계정이 없습니다.</td></tr>';

    // Beancount Preview
    document.getElementById('beancount-preview').textContent = toBeancount(transactions);

    // Journal Table
    const sorted = [...transactions].sort((a, b) => b.date.localeCompare(a.date) || b.id - a.id);
    document.getElementById('journal-tbody').innerHTML = sorted.map((tx) => `
      <tr>
        <td class="mono">${esc(tx.date)}</td>
        <td><strong>${esc(tx.desc)}</strong></td>
        <td class="mono">${esc(tx.from)}</td>
        <td class="mono">${esc(tx.to)}</td>
        <td class="mono c-accent"><strong>${window.StockLabShell.fmtKRW(tx.amt)}</strong></td>
        <td><button type="button" class="del-btn" data-id="${Number(tx.id)}">삭제</button></td>
      </tr>
    `).join('') || '<tr><td colspan="6" style="text-align:center; color:var(--text-muted);">거래 내역이 없습니다.</td></tr>';

    document.querySelectorAll('.del-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = Number(btn.dataset.id);
        transactions = transactions.filter((t) => t.id !== id);
        saveTx(transactions);
        render();
      });
    });
  }

  document.getElementById('tx-form').addEventListener('submit', (e) => {
    e.preventDefault();
    const date = document.getElementById('tx-date').value;
    const desc = document.getElementById('tx-desc').value.trim();
    const from = document.getElementById('tx-from').value;
    const to = document.getElementById('tx-to').value;
    const amt = Math.round(Number(document.getElementById('tx-amt').value) || 0);
    if (!desc || amt <= 0 || from === to) return;
    transactions.push({ id: Date.now(), date, desc, from, to, amt });
    saveTx(transactions);
    document.getElementById('tx-desc').value = '';
    render();
  });

  document.getElementById('load-demo-btn').addEventListener('click', () => {
    transactions = DEMO_TX.slice();
    saveTx(transactions);
    render();
  });

  document.getElementById('clear-all-btn').addEventListener('click', () => {
    transactions = [];
    saveTx(transactions);
    render();
  });

  document.getElementById('export-bean-btn').addEventListener('click', () => {
    const blob = new Blob([toBeancount(transactions)], { type: 'text/plain;charset=utf-8' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'stocklab-ledger.beancount';
    a.click();
    URL.revokeObjectURL(a.href);
  });

  render();
})();
