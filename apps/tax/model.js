// 절세 계산: 한 해 넣을 돈을 계좌들에 어떻게 나누면 세금이 가장 적은지 찾습니다. 단위는 만원입니다.
import { RULES as R } from './rules.js';

export const ACCOUNTS = ['taxable', 'isa', 'newIsa', 'saving', 'irp'];
export const ASSETS = ['kr', 'global', 'bond'];
const LOCAL = 1 + R.local;

// ── 소득세 어림 ──
export function incomeTax(base) {
  let [tax, from] = [0, 0];
  for (const [to, rate] of R.brackets) {
    if (base <= from) break;
    tax += (Math.min(base, to) - from) * rate;
    from = to;
  }
  return tax;
}
const salaryDeduction = (g) => Math.min(2000, g <= 500 ? g * 0.7 : g <= 1500 ? 350 + (g - 500) * 0.4 : g <= 4500 ? 750 + (g - 1500) * 0.15 : g <= 10000 ? 1200 + (g - 4500) * 0.05 : 1475 + (g - 10000) * 0.02);
function salaryCredit(tax, g) {
  const cap = g <= 3300 ? 74 : g <= 7000 ? Math.max(66, 74 - (g - 3300) * 0.008) : g <= 12000 ? Math.max(50, 66 - (g - 7000) / 2) : Math.max(20, 50 - (g - 12000) / 2);
  return Math.min(cap, tax <= 130 ? tax * 0.55 : 71.5 + (tax - 130) * 0.3);
}
/** 혼자 사는 사람 기준 어림. extra만큼 소득공제를 더 받았을 때의 소득세(지방소득세 제외) */
export function estimateTax({ type, income }, extra = 0) {
  if (type === 'none' || !(income > 0)) return 0;
  if (type === 'other') return incomeTax(Math.max(0, income - 150 - extra));
  const social = Math.min(income, 7900) * 0.05 + income * 0.05; // 국민연금과 건강·고용보험 어림
  const tax = incomeTax(Math.max(0, income - salaryDeduction(income) - 150 - social - extra));
  return Math.max(0, tax - salaryCredit(tax, income));
}

// ── 자격 ──
export function eligibility(p) {
  const earns = p.type !== 'none' && p.income > 0;
  const adult = p.age >= 19 || (p.age >= 15 && earns);
  const isa = adult && !p.bigIncome;
  const under = (salary, other) => (p.type === 'other' ? p.income <= other : p.income <= salary);
  const young = p.age >= 15 && p.age <= R.newIsa.youthAge;
  return {
    isa,
    lowIncome: earns && under(R.isa.lowSalary, R.isa.lowIncome),
    youthIsa: isa && young && earns && under(R.newIsa.youthSalary, R.newIsa.youthIncome),
    youthPension: young && earns,
    highCredit: earns && under(R.pension.highSalary, R.pension.highIncome)
  };
}
export const limits = (p) => {
  const ok = eligibility(p).isa;
  return {
    isa: ok ? Math.min(R.isa.yearly, R.isa.total / p.years) : 0,
    newIsa: ok ? Math.min(R.newIsa.yearly, R.newIsa.total / p.years) : 0,
    pension: Math.min(R.pension.yearly, p.lock)
  };
};
export const payRate = (p) => R.pension.payRates.find(([age]) => Math.max(R.pension.startAge, p.age + p.years) >= age)[1] * LOCAL;

/** 해마다 1을 넣었을 때 기간 끝의 값. 나눠 받은 배당·이자는 세금을 떼고 다시 넣습니다. */
function grow({ years, growth, income, tax }) {
  let [value, basis, received] = [0, 0, 0];
  for (let t = 0; t < years; t++) {
    value += 1;
    basis += 1;
    const pay = value * income;
    received += pay;
    value = value * (1 + growth) + pay * (1 - tax);
    basis += pay * (1 - tax);
  }
  return { value, basis, received };
}
/** 해외주식을 직접 살 때: 해마다 이익 250만원까지 팔았다 다시 사서 기본공제를 씁니다. */
function direct(x, p) {
  const a = p.returns.global;
  let [value, basis] = [0, 0];
  for (let t = 0; t < p.years; t++) {
    value += x;
    basis += x;
    const pay = value * a.income * (1 - R.usDividend);
    value = value * (1 + a.growth) + pay;
    basis += pay;
    basis += Math.min(R.foreignFree, Math.max(0, value - basis));
  }
  return value - Math.max(0, value - basis) * R.foreignGain * LOCAL;
}
/** how: 일반 계좌의 해외 자산을 상장 ETF('etf')로 살지 직접('direct') 살지. 비우면 나은 쪽 */
export function prepare(p, how) {
  const w = R.withholding * LOCAL;
  const unit = {};
  for (const a of ASSETS) {
    const r = p.returns[a];
    unit[a] = { free: grow({ years: p.years, ...r, tax: 0 }), taxed: grow({ years: p.years, ...r, tax: w }) };
  }
  // 상장 ETF로 산 해외 자산은 팔 때 이익에도 15.4%를 냅니다
  const g = unit.global.taxed;
  const cache = new Map();
  const abroad = (x) => {
    if (!cache.has(x)) {
      const etf = x * (g.value - (g.value - g.basis) * w);
      const own = x && how !== 'etf' ? direct(x, p) : 0;
      cache.set(x, own > etf || (x && how === 'direct') ? { value: own, how: 'direct' } : { value: etf, how: 'etf' });
    }
    return cache.get(x);
  };
  const youth = (max) => Math.max(0, Math.min(p.years, max - p.age + 1));
  const tax0 = p.paidTax ?? estimateTax(p);
  return { p, unit, abroad, w, e: eligibility(p), pay: payRate(p), tax0, youthYears: youth(R.newIsa.youthAge) };
}
const sum = (o) => ASSETS.reduce((s, a) => s + o[a], 0);

/** x[계좌][자산] = 한 해 넣는 돈. 기간 끝에 손에 쥐는 돈과 그동안 돌려받은 세금을 더합니다. */
export function evaluate(x, c) {
  const { p, unit, e } = c;
  const parts = {};
  parts.taxable = x.taxable.kr * unit.kr.taxed.value + x.taxable.bond * unit.bond.taxed.value + c.abroad(x.taxable.global).value;
  const free = (acc) => ASSETS.reduce((s, a) => s + x[acc][a] * unit[a].free.value, 0);
  // ISA: 국내 주식의 매매 이익은 원래 세금이 없으므로 배당만, 나머지는 이익 전부가 대상
  const isaGain = x.isa.kr * unit.kr.free.received + ['global', 'bond'].reduce((s, a) => s + x.isa[a] * (unit[a].free.value - p.years), 0);
  parts.isa = free('isa') - Math.max(0, isaGain - (e.lowIncome ? R.isa.freeLow : R.isa.free)) * R.isa.rate * LOCAL;
  parts.newIsa = free('newIsa');
  // 연금: 공제받은 원금과 이익 전부에 연금소득세, 공제받지 않은 원금은 세금 없음
  const [saving, irp] = [sum(x.saving), sum(x.irp)];
  const okSaving = Math.min(saving, R.pension.saving);
  const okIrp = Math.min(irp, R.pension.both - okSaving);
  const deduct = Math.min(R.newIsa.youthMax, sum(x.newIsa) * R.newIsa.youthDeduct);
  let refund = 0;
  let used = 0;
  for (let t = 0; t < p.years; t++) {
    const young = t < c.youthYears;
    const cut = e.youthIsa && young && deduct ? Math.min(c.tax0, estimateTax(p) - estimateTax(p, deduct)) : 0;
    const rate = e.highCredit ? R.pension.rateHigh : R.pension.rate;
    const irpRate = e.youthPension && young ? R.pension.rateHigh : rate;
    const want = okSaving * rate + okIrp * irpRate;
    const got = Math.min(c.tax0 - cut, want);
    used += want > 0 ? (got / want) * (okSaving + okIrp) : 0;
    refund += (cut + got) * LOCAL;
  }
  const pensionValue = free('saving') + free('irp');
  parts.pension = pensionValue - Math.max(0, pensionValue - (p.years * (saving + irp) - used)) * c.pay;
  const total = parts.taxable + parts.isa + parts.newIsa + parts.pension + refund;
  // 값이 같으면 규칙이 단순한 계좌를 먼저 쓰도록 아주 작은 차이를 둡니다
  const tie = 1e-7 * (irp * 3 + saving * 2 + sum(x.isa));
  return { total, score: total - tie, parts, refund, pensionValue };
}
export const allowed = (acc, a) => acc !== 'newIsa' || a === 'kr';
export function feasible(x, lim) {
  const E = 1e-9;
  return sum(x.isa) <= lim.isa + E && sum(x.newIsa) <= lim.newIsa + E && sum(x.saving) + sum(x.irp) <= lim.pension + E && x.newIsa.global === 0 && x.newIsa.bond === 0;
}
export const empty = () => Object.fromEntries(ACCOUNTS.map((k) => [k, { kr: 0, global: 0, bond: 0 }]));
export const stepFor = (money) => (money <= 300 ? 10 : money <= 3000 ? 50 : money <= 8000 ? 100 : 200);

/** 한 해 넣을 돈을 step 단위로 자산별로 나눕니다. */
export function split(money, mix, step) {
  const units = Math.max(1, Math.round(money / step));
  const all = ASSETS.reduce((s, a) => s + mix[a], 0) || 1;
  const raw = ASSETS.map((a) => (units * mix[a]) / all);
  const out = raw.map(Math.floor);
  const order = raw.map((v, i) => [v - out[i], i]).sort((a, b) => b[0] - a[0]);
  for (let k = 0; out.reduce((a, b) => a + b, 0) < units; k++) out[order[k][1]]++;
  return Object.fromEntries(ASSETS.map((a, i) => [a, out[i] * step]));
}
/** 해외 자산을 사는 두 방법과 서로 다른 출발점에서 각각 찾아 가장 나은 답을 고릅니다. */
export function optimize(p, use = ACCOUNTS) {
  const orders = [ACCOUNTS, ['newIsa', 'saving', 'irp', 'isa', 'taxable'], ['saving', 'irp', 'isa', 'newIsa', 'taxable'], ['isa', 'newIsa', 'saving', 'irp', 'taxable']];
  const all = ['etf', 'direct'].flatMap((how) => orders.map((order) => search(p, use, how, order)));
  return all.reduce((a, b) => (b.score > a.score + 1e-9 ? b : a));
}
/** order 순서로 채운 뒤, 옮기거나 맞바꿔서 나아지는 동안 계속 고칩니다. */
function search(p, use, how, order) {
  const step = stepFor(p.money);
  const c = prepare(p, how);
  const lim = limits(p);
  const x = empty();
  Object.assign(x.taxable, split(p.money, p.mix, step));
  const accounts = ACCOUNTS.filter((k) => k === 'taxable' || use.includes(k));
  const move = (from, to, a, d) => {
    x[from][a] -= d;
    x[to][a] += d;
  };
  for (const to of order) {
    if (to === 'taxable') break;
    if (!accounts.includes(to)) continue;
    for (const a of ['global', 'kr', 'bond']) {
      while (allowed(to, a) && x.taxable[a] >= step) {
        move('taxable', to, a, step);
        if (feasible(x, lim) && (to !== 'saving' || sum(x.saving) <= R.pension.saving)) continue;
        move(to, 'taxable', a, step);
        break;
      }
    }
  }
  let best = evaluate(x, c);
  for (let turn = 0; turn < 500; turn++) {
    let pick = null;
    const test = (undo, redo) => {
      redo();
      if (feasible(x, lim)) {
        const r = evaluate(x, c);
        if (r.score > best.score + 1e-9 && (!pick || r.score > pick.r.score)) pick = { r, redo };
      }
      undo();
    };
    for (const from of accounts) for (const to of accounts) {
      if (from === to) continue;
      for (const a of ASSETS) {
        if (!allowed(to, a) || !x[from][a]) continue;
        for (const d of new Set([step, 4 * step, 12 * step, x[from][a]])) if (d <= x[from][a]) test(() => move(to, from, a, d), () => move(from, to, a, d));
        // a를 from→to로 옮기면서 자리를 비우려고 b를 to→next로 보냅니다 (next가 from이면 맞바꾸기)
        for (const b of ASSETS) for (const next of accounts) {
          if (a === b || next === to || !allowed(next, b) || !x[to][b]) continue;
          const most = Math.min(x[from][a], x[to][b]);
          for (const d of new Set([step, 4 * step, most])) {
            if (d > most) continue;
            test(() => { move(to, from, a, d); move(next, to, b, d); }, () => { move(from, to, a, d); move(to, next, b, d); });
          }
        }
      }
    }
    if (!pick) break;
    pick.redo();
    best = pick.r;
  }
  return { x, step, ...best, c, lim, how: c.abroad(x.taxable.global).how };
}
