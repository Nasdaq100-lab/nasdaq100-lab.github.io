import { $, guard, num, read, start, won } from '../ui.js';
import { ASSETS, eligibility, estimateTax, optimize, payRate } from './model.js';
import { BASIS, CHECKED, SCHEMES, link } from './rules.js';
import { STATUS } from './status.js';

const today = new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10);
const korean = (d) => d.replace(/(\d+)-0?(\d+)-0?(\d+)/, '$1년 $2월 $3일');
const LABEL = { taxable: '일반 계좌', isa: '일반 ISA', newIsa: '생산적금융 ISA', saving: '연금저축', irp: 'IRP' };
const ASSET = { kr: '국내 주식', global: '해외 주식', bond: '예금·채권' };

function person() {
  const mix = Object.fromEntries(ASSETS.map((a) => [a, read(a)]));
  const all = mix.kr + mix.global + mix.bond;
  if (Math.abs(all - 100) > 0.5) throw new RangeError(`투자 비중을 더하면 ${num(all)}%입니다. 100%가 되게 맞춰 주세요.`);
  const type = $('#type').value;
  const money = read('money');
  return {
    age: read('age'), type, income: type === 'none' ? 0 : read('income'), bigIncome: $('#big').checked, money, years: Math.round(read('years')), lock: read('lock'), mix,
    paidTax: $('#paid').value === '' || type === 'none' ? undefined : read('paid'),
    returns: { kr: { growth: read('krG') / 100, income: read('krD') / 100 }, global: { growth: read('globalG') / 100, income: read('globalD') / 100 }, bond: { growth: 0, income: read('bondD') / 100 } }
  };
}
const taxOf = (p) => p.paidTax ?? estimateTax(p);
function why(id, r, p) {
  const e = eligibility(p);
  if ((id === 'saving' || id === 'irp') && !(taxOf(p) > 0)) return `돌려받을 세금은 없지만, 이익에 붙는 세금을 연금을 받을 때 ${num(payRate(p) * 100, 1)}%로 냅니다.`;
  return {
    newIsa: `배당에 세금이 없습니다.${e.youthIsa ? ' 34세까지 넣은 돈의 10%를 소득공제도 받습니다.' : ''}`,
    isa: `이익 ${e.lowIncome ? 400 : 200}만원까지 세금이 없고, 넘으면 9.9%입니다.`,
    saving: `넣은 돈의 ${e.highCredit ? '16.5' : '13.2'}%를 돌려받고, 받을 때 ${num(payRate(p) * 100, 1)}%를 냅니다.`,
    irp: `넣은 돈의 ${e.highCredit || e.youthPension ? '16.5' : '13.2'}%를 돌려받고, 받을 때 ${num(payRate(p) * 100, 1)}%를 냅니다. 주식 비중은 70%까지입니다.`,
    taxable: r.x.taxable.global ? (r.how === 'direct' ? '해외 주식은 직접 사서 해마다 250만원 공제를 씁니다.' : '해외 주식은 국내 상장 ETF가 세금이 적습니다.') : '언제든 꺼낼 수 있습니다.'
  }[id];
}
function draw() {
  const type = $('#type').value;
  $('#income-label').hidden = type === 'none';
  $('#income-label span').textContent = type === 'other' ? '종합소득금액 (연, 만원)' : '총급여 (연, 만원)';
  $('#compare').innerHTML = '';
  guard($('#answer'), () => {
    const p = person();
    const e = eligibility(p);
    const best = optimize(p);
    const none = optimize(p, []);
    const rows = Object.keys(LABEL).filter((k) => ASSETS.some((a) => best.x[k][a])).sort((a, b) => (a === 'taxable') - (b === 'taxable'))
      .map((k) => `<tr><th>${LABEL[k]}</th><td class="left">${ASSETS.filter((a) => best.x[k][a]).map((a) => `${ASSET[a]} ${won(best.x[k][a])}`).join('<br>')}</td><td class="left">${why(k, best, p)}</td></tr>`);
    const gain = best.total - none.total;
    const notes = [];
    if (p.bigIncome) notes.push('최근 3년 안에 금융소득종합과세 대상이었으면 ISA 두 가지에 새로 가입할 수 없어 뺐습니다.');
    else if (!e.isa) notes.push('ISA는 19세 이상이거나 소득이 있는 15세 이상만 가입할 수 있어 뺐습니다.');
    if (best.x.newIsa.kr && today < '2027-01-01') notes.push('생산적금융 ISA는 2027년 1월 1일부터 가입할 수 있습니다. 금융회사마다 시작하는 날이 다를 수 있습니다.');
    if (p.type === 'none' && e.isa) notes.push('소득이 없으면 ISA 비과세 한도를 200만원으로 봅니다. 400만원(서민형) 가입이 되는지는 금융회사에서 확인하세요.');
    if ((best.parts.pension || 0) > 0 && p.age + p.years < 55) notes.push(`연금에 넣은 돈은 55세까지 ${55 - p.age}년을 묶어 두어야 합니다. 그 전에 깨면 공제받은 돈과 이익에 16.5%를 냅니다.`);
    if (best.x.irp.kr + best.x.irp.global > 0.7 * (best.x.irp.kr + best.x.irp.global + best.x.irp.bond)) notes.push('IRP는 주식 같은 위험자산을 70%까지만 담을 수 있습니다. 나머지는 예금·채권형으로 바꿔 담아야 합니다.');
    if (best.x.saving.bond) notes.push('연금저축에는 예금을 담을 수 없습니다. 채권형 펀드나 ETF를 고르거나, 예금은 IRP에 담으세요.');
    if (best.pensionValue > 15000) notes.push('연금이 많이 쌓여 한 해에 받는 돈이 1,500만원을 넘을 수 있습니다. 오래 나눠 받아야 낮은 세율이 유지됩니다.');
    const { taxed, free } = none.c.unit.kr;
    const yearly = (none.x.taxable.kr * p.years * p.returns.kr.income) + (none.x.taxable.bond * p.years * p.returns.bond.income) + (none.x.taxable.global * p.years * p.returns.global.income);
    if (taxed && free && yearly > 2000) notes.push('일반 계좌에서 이자와 배당이 한 해 2,000만원을 넘을 수 있습니다. 그러면 세금이 이 계산보다 많고 다음 3년 동안 ISA에 가입할 수 없습니다.');
    const tax = taxOf(p);
    $('#answer').innerHTML = `<p class="big">${gain < 0.5 ? '이 조건에서는 절세 계좌를 써도 차이가 거의 없습니다.' : `일반 계좌만 쓸 때보다 ${p.years}년 뒤 <span class="up">${won(gain)}</span> 더 남습니다.`}</p>
      <div class="scroll"><table class="out"><thead><tr><th>계좌</th><th class="left">한 해에 넣을 돈</th><th class="left">이유</th></tr></thead><tbody>${rows.join('')}</tbody></table></div>
      <p class="about">그중 ${p.years}년 동안 연말정산 등으로 돌려받는 세금은 모두 ${won(best.refund)}입니다. ${p.type === 'none' ? '소득이 없으면 돌려받을 세금도 없습니다.' : `한 해 소득세는 ${won(tax)}으로 ${p.paidTax === undefined ? '어림했습니다' : '넣으셨습니다'}.`} 금액은 ${best.step}만원 단위로 나눴습니다.</p>
      ${notes.map((n) => `<p class="warn">${n}</p>`).join('')}`;
    const list = [['일반 계좌만', none], ['ISA 두 가지만', optimize(p, ['isa', 'newIsa'])], ['연금 계좌만', optimize(p, ['saving', 'irp'])], ['모두 써서 가장 좋은 배분', best]];
    $('#compare').innerHTML = `<table class="out"><thead><tr><th>방법</th><th>${p.years}년 뒤</th><th>일반 계좌보다</th></tr></thead><tbody>${list.map(([n, r]) => `<tr${r === best ? ' class="best"' : ''}><th>${n}</th><td>${won(r.total)}</td><td>${r === none ? '–' : `+${won(Math.max(0, r.total - none.total))}`}</td></tr>`).join('')}</tbody></table>`;
  });
}
$('#status').textContent = STATUS.ok
  ? `법 원문과 숫자가 같은지 ${korean(STATUS.date ?? CHECKED)}에 확인했습니다.`
  : `주의: ${STATUS.notes.join(' ')} (${korean(STATUS.date)} 확인)`;
if (!STATUS.ok) $('#status').style.fontWeight = '700';
$('#basis').textContent = `${BASIS} 기준입니다. 매주 국가법령정보센터의 원문과 자동으로 견줘 보고, 달라지면 이 화면 위쪽에 알립니다.`;
const state = (s) => (s.until && today > s.until ? '끝남' : today < s.from ? `${korean(s.from)} 시작` : s.until ? `${korean(s.until)}까지` : '이용 가능');
$('#schemes').innerHTML = SCHEMES.map((s) => ({ s, over: Boolean(s.until && today > s.until) })).sort((a, b) => a.over - b.over)
  .map(({ s }) => `<div class="scheme"><h3>${s.name}<span class="state">${state(s)}</span></h3><p>${s.what}</p><p class="about">${s.who}${s.note ? ` ${s.note}` : ''}</p><a href="${encodeURI(link(s))}" target="_blank" rel="noopener noreferrer">법 원문 보기: ${s.law} ${s.article}</a></div>`).join('');
start(draw);
