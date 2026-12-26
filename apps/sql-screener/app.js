import { SAMPLE_STOCKS, auditDataset, parseCsvToRows, runSafeSQL } from './engine.js';

window.StockLabShell.init('sql-screener', 'SQL 금융 스크리너');

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

const PRESETS = [
  { label: '저평가 고ROE 가치주 (PER<25 & ROE>12)', sql: 'SELECT ticker, name, market, sector, per, pbr, roe, div_yield FROM stocks WHERE per < 25 AND roe > 12 ORDER BY per ASC' },
  { label: '한국 저PBR·고배당 스크리닝 (PBR<1)', sql: "SELECT ticker, name, sector, price, per, pbr, roe, div_yield FROM stocks WHERE market = 'KR' AND pbr < 1.0 ORDER BY div_yield DESC" },
  { label: 'AI·반도체 멀티플 비교 (EV/EBITDA순)', sql: "SELECT ticker, name, market, opm, per, ev_ebitda, roe, beta FROM stocks WHERE sector = '반도체' ORDER BY ev_ebitda ASC" },
  { label: '저부채 우량 방어주 (배당≥2% & 부채<130)', sql: 'SELECT ticker, name, market, div_yield, debt_eq, beta, per FROM stocks WHERE div_yield >= 2.0 AND debt_eq < 130 ORDER BY div_yield DESC' },
  { label: '미국 종목 평균 PER·ROE·배당률 집계', sql: "SELECT COUNT(*) AS cnt, AVG(per) AS avg_per, AVG(roe) AS avg_roe, AVG(div_yield) AS avg_div FROM stocks WHERE market = 'US'" },
  { label: '한국 종목 평균 PER·PBR·배당률 집계', sql: "SELECT COUNT(*) AS cnt, AVG(per) AS avg_per, AVG(pbr) AS avg_pbr, AVG(div_yield) AS avg_div FROM stocks WHERE market = 'KR'" }
];

let currentData = SAMPLE_STOCKS.slice();
let lastResult = null;

function renderAudit() {
  const report = auditDataset(currentData);
  document.getElementById('audit-summary').textContent =
    `총 ${report.totalRows}행 · 정상 ${report.validRows}행 · 경고 ${report.warnCount}건 · 오류 ${report.errorCount}건`;

  const listEl = document.getElementById('audit-list');
  if (!report.issues.length) {
    listEl.innerHTML = '<li class="audit-item ok">모든 행의 무결성 검증을 통과했습니다 (결측·중복·극단치 없음).</li>';
  } else {
    listEl.innerHTML = report.issues
      .map((i) => `<li class="audit-item ${i.level}">[${i.level === 'error' ? '오류' : '주의'} · ${i.row}행] ${esc(i.msg)}</li>`)
      .join('');
  }
}

function executeQuery() {
  const sql = document.getElementById('sql-input').value;
  const errEl = document.getElementById('sql-error');
  try {
    const res = runSafeSQL(sql, currentData);
    lastResult = res;
    errEl.hidden = true;

    const avgPer = res.isAggregate
      ? '-'
      : (() => {
          const vals = res.rows.map((r) => Number(r.per)).filter(Number.isFinite);
          return vals.length ? (vals.reduce((a, b) => a + b, 0) / vals.length).toFixed(1) + 'x' : '-';
        })();
    const avgRoe = res.isAggregate
      ? '-'
      : (() => {
          const vals = res.rows.map((r) => Number(r.roe)).filter(Number.isFinite);
          return vals.length ? (vals.reduce((a, b) => a + b, 0) / vals.length).toFixed(1) + '%' : '-';
        })();

    document.getElementById('sql-kpis').innerHTML = `
      <div class="kpi-box"><span class="kpi-label">조회된 행 수</span><strong class="kpi-value c-accent">${res.rows.length}건</strong><span class="kpi-note mono">전체 ${currentData.length}건 중</span></div>
      <div class="kpi-box"><span class="kpi-label">결과 평균 PER</span><strong class="kpi-value">${avgPer}</strong><span class="kpi-note">PER 컬럼 포함 시 자동 산출</span></div>
      <div class="kpi-box"><span class="kpi-label">결과 평균 ROE</span><strong class="kpi-value c-good">${avgRoe}</strong><span class="kpi-note">ROE 컬럼 포함 시 자동 산출</span></div>
    `;

    document.getElementById('result-sub').textContent = res.isAggregate
      ? '집계 함수(COUNT/AVG/MIN/MAX/SUM) 연산 결과입니다.'
      : `총 ${res.rows.length}개 종목이 조건에 일치합니다.`;

    const thead = res.columns.map((c) => `<th>${esc(c)}</th>`).join('');
    const tbody = res.rows
      .map((row) => `<tr>${res.columns.map((c) => {
        const v = row[c];
        const cls = typeof v === 'number' ? 'mono' : '';
        return `<td class="${cls}">${v === undefined || v === null ? '-' : esc(typeof v === 'number' ? v.toLocaleString('ko-KR') : v)}</td>`;
      }).join('')}</tr>`)
      .join('');

    document.getElementById('result-table-wrap').innerHTML = `
      <table class="data-table">
        <thead><tr>${thead}</tr></thead>
        <tbody>${tbody || `<tr><td colspan="${Math.max(1, res.columns.length)}" style="text-align:center; color:var(--text-muted);">조건에 맞는 결과가 없습니다.</td></tr>`}</tbody>
      </table>
    `;
  } catch (e) {
    errEl.textContent = e.message;
    errEl.hidden = false;
  }
}

// Render Presets
const presetWrap = document.getElementById('sql-presets');
presetWrap.innerHTML = PRESETS.map((p, i) => `<button type="button" class="pill-btn" data-idx="${i}" style="text-align:left; border-radius:10px;">${esc(p.label)}</button>`).join('');
presetWrap.querySelectorAll('button').forEach((btn) => {
  btn.addEventListener('click', () => {
    document.getElementById('sql-input').value = PRESETS[Number(btn.dataset.idx)].sql;
    executeQuery();
  });
});

document.getElementById('run-sql-btn').addEventListener('click', executeQuery);
document.getElementById('sql-input').addEventListener('keydown', (e) => {
  if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') executeQuery();
});

document.getElementById('csv-upload').addEventListener('change', (e) => {
  const file = e.target.files && e.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = () => {
    try {
      currentData = parseCsvToRows(String(reader.result || ''));
      renderAudit();
      document.getElementById('sql-input').value = 'SELECT * FROM stocks LIMIT 25';
      executeQuery();
    } catch (err) {
      const errEl = document.getElementById('sql-error');
      errEl.textContent = err.message;
      errEl.hidden = false;
    }
  };
  reader.readAsText(file);
});

document.getElementById('restore-sample-btn').addEventListener('click', () => {
  currentData = SAMPLE_STOCKS.slice();
  renderAudit();
  executeQuery();
});

document.getElementById('export-csv-btn').addEventListener('click', () => {
  if (!lastResult) return;
  const lines = [
    lastResult.columns.join(','),
    ...lastResult.rows.map((r) => lastResult.columns.map((c) => JSON.stringify(r[c] ?? '')).join(','))
  ];
  const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = 'sql-screener-result.csv';
  a.click();
  URL.revokeObjectURL(a.href);
});

document.getElementById('export-json-btn').addEventListener('click', () => {
  if (!lastResult) return;
  const blob = new Blob([JSON.stringify(lastResult.rows, null, 2)], { type: 'application/json;charset=utf-8' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = 'sql-screener-result.json';
  a.click();
  URL.revokeObjectURL(a.href);
});

renderAudit();
executeQuery();
