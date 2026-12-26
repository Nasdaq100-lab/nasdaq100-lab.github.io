import { eligibility, evaluate, empty, limits, optimize, split, stepFor } from './model.js';
import { BASIS, CHECKED, SCHEMES, link } from './rules.js';
import { STATUS } from './status.js';

window.StockLabShell.init('tax', '절세 계좌 찾기');

const ACC_LABEL = {
  newIsa: '생산적금융 ISA (국내주식 전용)',
  isa: '일반 ISA (중개형)',
  saving: '연금저축',
  irp: 'IRP (개인형 퇴직연금)',
  taxable: '일반 계좌 (과세)'
};

const banner = document.getElementById('law-status-banner');
if (!STATUS.ok) banner.classList.add('is-warn');
banner.innerHTML = `
  <div>
    <strong>${STATUS.ok ? '세법 조문 대조 완료' : '세법 조문 변동 감지'}</strong> · ${BASIS}
  </div>
  <span class="mono" style="font-size:12px; font-weight:700;">최근 원문 확인: ${STATUS.date || CHECKED}</span>
`;

document.getElementById('scheme-grid').innerHTML = SCHEMES.map((s) => `
  <article class="scheme-card">
    <div class="scheme-head">
      <h3>${s.name}</h3>
      <a class="law-link" href="${link(s)}" target="_blank" rel="noopener noreferrer">${s.law} ${s.article} ↗</a>
    </div>
    <p>${s.what}</p>
    <div class="scheme-meta">${s.who}${s.until ? ` (기한: ~${s.until})` : ''}</div>
  </article>
`).join('');

const DEFAULT_RETURNS = {
  kr: { growth: 0.04, income: 0.025 },
  global: { growth: 0.06, income: 0.012 },
  bond: { growth: 0, income: 0.03 }
};

const fmtMan = (v) => `${Math.round(v).toLocaleString('ko-KR')}만 원`;

function run() {
  const age = Math.max(15, Math.min(80, Number(document.getElementById('f-age').value) || 34));
  const type = document.getElementById('f-type').value;
  const income = Number(document.getElementById('f-income').value) || 0;
  const money = Number(document.getElementById('f-money').value) || 1000;
  const lock = Number(document.getElementById('f-lock').value) || 0;
  const years = Number(document.getElementById('f-years').value) || 5;
  const bigIncome = document.getElementById('f-big').checked;
  const mix = {
    kr: Math.max(0, Number(document.getElementById('f-kr').value) || 0),
    global: Math.max(0, Number(document.getElementById('f-global').value) || 0),
    bond: Math.max(0, Number(document.getElementById('f-bond').value) || 0)
  };

  document.getElementById('v-income').textContent = fmtMan(income);
  document.getElementById('v-money').textContent = fmtMan(money);
  document.getElementById('v-lock').textContent = fmtMan(lock);
  document.getElementById('v-years').textContent = `${years}년`;

  const p = { age, type, income, bigIncome, years, money, lock, mix, returns: DEFAULT_RETURNS };
  const best = optimize(p);

  const baseAlloc = empty();
  Object.assign(baseAlloc.taxable, split(p.money, p.mix, stepFor(p.money)));
  const baseEval = evaluate(baseAlloc, best.c);
  const saved = best.total - baseEval.total;
  const principal = p.money * p.years;

  const e = eligibility(p);
  const lim = limits(p);
  const tags = [
    e.isa ? (e.lowIncome ? '서민형 ISA(비과세 400만)' : '일반형 ISA(비과세 200만)') : 'ISA 가입 불가',
    e.youthIsa ? '청년 생산적금융 ISA 소득공제 대상' : (e.isa ? '생산적금융 ISA 가능' : ''),
    e.highCredit ? '연금 세액공제 16.5%' : '연금 세액공제 13.2%',
    `일반계좌 해외주식 권장: ${best.how === 'direct' ? '직접투자(250만 공제 활용)' : '국내상장 ETF'}`
  ].filter(Boolean);
  document.getElementById('tax-elig-note').textContent = tags.join(' · ');

  document.getElementById('tax-kpis').innerHTML = `
    <div class="kpi-box">
      <span class="kpi-label">최적 배분 세후 수령액 (${years}년)</span>
      <strong class="kpi-value c-accent">${fmtMan(best.total)}</strong>
      <span class="kpi-note mono">총 투입 원금 ${fmtMan(principal)}</span>
    </div>
    <div class="kpi-box">
      <span class="kpi-label">일반 계좌 대비 절세 이득</span>
      <strong class="kpi-value c-good">+${fmtMan(saved)}</strong>
      <span class="kpi-note mono">환급 세액 합계 ${fmtMan(best.refund)}</span>
    </div>
    <div class="kpi-box">
      <span class="kpi-label">연간 ISA · 연금 가용 한도</span>
      <strong class="kpi-value">${fmtMan(lim.isa + lim.newIsa + lim.pension)}</strong>
      <span class="kpi-note mono">ISA ${Math.round(lim.isa)} · 생산적 ${Math.round(lim.newIsa)} · 연금 ${Math.round(lim.pension)}</span>
    </div>
  `;

  const order = ['newIsa', 'isa', 'saving', 'irp', 'taxable'];
  document.getElementById('tax-alloc-body').innerHTML = order.map((acc) => {
    const row = best.x[acc];
    const rowSum = row.kr + row.global + row.bond;
    const dim = rowSum === 0 ? 'style="opacity:0.45;"' : '';
    return `
      <tr ${dim}>
        <td><strong>${ACC_LABEL[acc]}</strong></td>
        <td class="mono">${row.kr ? fmtMan(row.kr) : '-'}</td>
        <td class="mono">${row.global ? fmtMan(row.global) : '-'}</td>
        <td class="mono">${row.bond ? fmtMan(row.bond) : '-'}</td>
        <td class="mono c-accent"><strong>${rowSum ? fmtMan(rowSum) : '0만 원'}</strong></td>
      </tr>
    `;
  }).join('');
}

['f-age', 'f-type', 'f-income', 'f-money', 'f-lock', 'f-years', 'f-kr', 'f-global', 'f-bond', 'f-big'].forEach((id) => {
  document.getElementById(id).addEventListener('input', run);
  document.getElementById(id).addEventListener('change', run);
});
run();
