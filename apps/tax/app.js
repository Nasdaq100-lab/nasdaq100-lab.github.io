import { eligibility, evaluate, empty, limits, optimize, split, stepFor } from './model.js';
import { BASIS, CHECKED, SCHEMES, link } from './rules.js';
import { STATUS } from './status.js';

window.StockLabShell.init('tax', '절세 계좌 찾기');

const ACC_LABEL = {
  newIsa: '생산적금융 ISA',
  isa: '일반 ISA (중개형)',
  saving: '연금저축',
  irp: 'IRP (퇴직연금)',
  taxable: '일반 계좌 (과세)'
};

const banner = document.getElementById('law-status-banner');
if (!STATUS.ok) banner.classList.add('is-warn');
banner.innerHTML = `
  <div><strong>${STATUS.ok ? '세법 조문 대조 완료' : '세법 조문 변동 감지'}</strong> · ${BASIS}</div>
  <span class="mono" style="font-size:12px; font-weight:700;">최근 확인: ${STATUS.date || CHECKED}</span>
`;

document.getElementById('scheme-grid').innerHTML = SCHEMES.map((s) => `
  <article class="scheme-card">
    <div class="scheme-head">
      <h3>${s.name}</h3>
      <a class="law-link" href="${link(s)}" target="_blank" rel="noopener noreferrer">${s.law} ${s.article} ↗</a>
    </div>
    <ul class="scheme-points">
      <li><strong>핵심 혜택:</strong> ${s.what}</li>
      <li><strong>가입·한도:</strong> ${s.who}${s.until ? ` (기한 ~${s.until})` : ''}</li>
    </ul>
  </article>
`).join('');

const DEFAULT_RETURNS = {
  kr: { growth: 0.04, income: 0.025 },
  global: { growth: 0.06, income: 0.012 },
  bond: { growth: 0, income: 0.03 }
};

const fmtMan = (v) => `${Math.round(v).toLocaleString('ko-KR')}만 원`;

// Two-way sync between direct number inputs and range sliders
const PAIRS = [
  ['n-income', 'f-income'],
  ['n-money', 'f-money'],
  ['n-lock', 'f-lock'],
  ['n-years', 'f-years']
];

PAIRS.forEach(([numId, rangeId]) => {
  const numEl = document.getElementById(numId);
  const rangeEl = document.getElementById(rangeId);
  rangeEl.addEventListener('input', () => {
    numEl.value = rangeEl.value;
    run();
  });
  numEl.addEventListener('input', () => {
    const v = Number(numEl.value);
    if (Number.isFinite(v)) {
      rangeEl.value = String(Math.min(Number(rangeEl.max), Math.max(Number(rangeEl.min), v)));
    }
    run();
  });
});

function run() {
  const age = Math.max(15, Math.min(90, Number(document.getElementById('f-age').value) || 34));
  const type = document.getElementById('f-type').value;
  const income = Math.max(0, Number(document.getElementById('n-income').value) || 0);
  const money = Math.max(100, Number(document.getElementById('n-money').value) || 1000);
  const lock = Math.max(0, Math.min(1800, Number(document.getElementById('n-lock').value) || 0));
  const years = Math.max(1, Math.min(40, Number(document.getElementById('n-years').value) || 5));
  const bigIncome = document.getElementById('f-big').checked;
  const mix = {
    kr: Math.max(0, Number(document.getElementById('f-kr').value) || 0),
    global: Math.max(0, Number(document.getElementById('f-global').value) || 0),
    bond: Math.max(0, Number(document.getElementById('f-bond').value) || 0)
  };
  const mixSum = mix.kr + mix.global + mix.bond;
  const mixNote = document.getElementById('mix-sum-note');
  mixNote.textContent = mixSum === 100 ? '자산 비중 합계: 100%' : `자산 비중 합계: ${mixSum}% (비율대로 자동 환산됨)`;

  const p = { age, type, income, bigIncome, years, money, lock, mix, returns: DEFAULT_RETURNS };
  const best = optimize(p);

  const baseAlloc = empty();
  Object.assign(baseAlloc.taxable, split(p.money, p.mix, stepFor(p.money)));
  const baseEval = evaluate(baseAlloc, best.c);
  const saved = best.total - baseEval.total;
  const principal = p.money * p.years;

  const order = ['newIsa', 'isa', 'saving', 'irp', 'taxable'];
  const activeParts = order
    .map((acc) => {
      const s = best.x[acc].kr + best.x[acc].global + best.x[acc].bond;
      return s > 0 ? `${ACC_LABEL[acc]} ${Math.round(s).toLocaleString('ko-KR')}만` : null;
    })
    .filter(Boolean);

  document.getElementById('tax-headline').textContent =
    `추천 배분: ${activeParts.join(' + ')} → ${years}년간 약 +${fmtMan(saved)} 절세`;

  const e = eligibility(p);
  const lim = limits(p);
  const chips = [
    e.isa ? (e.lowIncome ? '서민형 ISA (비과세 400만)' : '일반형 ISA (비과세 200만)') : 'ISA 가입 불가',
    e.youthIsa ? '청년 생산적금융 ISA 소득공제 적용' : (e.isa ? '생산적금융 ISA 가능' : ''),
    e.highCredit ? '연금 세액공제 16.5%' : '연금 세액공제 13.2%',
    `일반계좌 해외주식: ${best.how === 'direct' ? '직접투자(250만 공제)' : '국내상장 ETF'} 유리`
  ].filter(Boolean);

  document.getElementById('tax-elig-chips').innerHTML = chips.map((c) => `<span class="elig-chip">${c}</span>`).join('');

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
      <span class="kpi-label">연간 절세 계좌 가용 한도</span>
      <strong class="kpi-value">${fmtMan(lim.isa + lim.newIsa + lim.pension)}</strong>
      <span class="kpi-note mono">ISA ${Math.round(lim.isa)} · 생산적 ${Math.round(lim.newIsa)} · 연금 ${Math.round(lim.pension)}</span>
    </div>
  `;

  document.getElementById('tax-alloc-body').innerHTML = order.map((acc) => {
    const row = best.x[acc];
    const rowSum = row.kr + row.global + row.bond;
    const dim = rowSum === 0 ? 'style="opacity:0.42;"' : '';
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

['f-age', 'f-type', 'f-kr', 'f-global', 'f-bond', 'f-big'].forEach((id) => {
  document.getElementById(id).addEventListener('input', run);
  document.getElementById(id).addEventListener('change', run);
});
run();
