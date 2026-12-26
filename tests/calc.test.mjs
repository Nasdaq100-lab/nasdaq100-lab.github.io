import assert from 'node:assert/strict';
import { test } from 'node:test';
import { strategyPayoff, strategyProfile } from '../apps/option-calc/quant/derivatives.js';
import { PRICERS, priceOption } from '../apps/option-calc/quant/pricers.js';

const near = (a, b, e = 1e-3) => assert.ok(Math.abs(a - b) < e, `${a} ≠ ${b}`);
const p = { S: 100, K: 100, T: 1, r: 0.05, q: 0, sigma: 0.2 };

test('블랙–숄즈 교과서 값과 풋–콜 패리티', () => {
  const [c, u] = ['call', 'put'].map((type) => priceOption('bsm', { ...p, type }));
  near(c.price, 10.4506);
  near(u.price, 5.5735);
  near(c.price - u.price, 100 - 100 * Math.exp(-0.05));
  near(c.delta, 0.6368);
});
test('미국형 풋은 유럽형보다 싸지 않다', () => {
  assert.ok(priceOption('american', { ...p, type: 'put' }).price >= priceOption('bsm', { ...p, type: 'put' }).price);
});
test('모든 모형이 값을 낸다', () => {
  for (const m of Object.keys(PRICERS)) for (const type of ['call', 'put']) assert.ok(Number.isFinite(priceOption(m, { ...p, type }).price), m);
});
test('전략의 최대 이익·손실과 손익분기점', () => {
  const bull = [{ type: 'call', K: 100, qty: 1, premium: 4 }, { type: 'call', K: 105, qty: -1, premium: 2 }];
  const r = strategyProfile(bull);
  assert.deepEqual([r.max, r.min, r.breakEven], [3, -2, [102]]);
  assert.equal(strategyPayoff(bull, 110), 3);
  assert.equal(strategyProfile([{ type: 'call', K: 100, qty: 1, premium: 4 }]).max, Infinity);
});

// ── 적립식 비교 ──
import { drawdown, run, shapePrices, trials } from '../apps/dca/model.js';
test('적립식: 값이 그대로면 나눠 사는 쪽은 이자만큼 더 많다', () => {
  const r = run({ prices: Array(13).fill(1), total: 1200, split: 12, cashRate: 0, fee: 0 });
  near(r.lump.at(-1), 1200);
  near(r.dca.at(-1), 1200);
  assert.ok(run({ prices: Array(13).fill(1), total: 1200, split: 12, cashRate: 0.03, fee: 0 }).dca.at(-1) > 1200);
});
test('적립식: 떨어지는 시장은 나눠 사기, 오르는 시장은 한 번에 사기가 낫다', () => {
  const at = (id) => run({ prices: shapePrices(id, 36), total: 1200, split: 12, cashRate: 0, fee: 0 });
  assert.ok(at('down').dca.at(-1) > at('down').lump.at(-1));
  assert.ok(at('up').dca.at(-1) < at('up').lump.at(-1));
  near(drawdown([1, 2, 1, 3]), -0.5);
});
test('적립식: 무작위 시장의 평균이 넣은 수익률과 맞고, 오르는 시장은 한 번에 사기가 자주 이긴다', () => {
  const t = trials({ months: 36, mean: 0.07, vol: 0.18, total: 1200, split: 12, cashRate: 0.025, fee: 0 });
  assert.ok(t.win > 0.5 && t.win < 0.75, String(t.win));
  near(t.lump.mid / (1200 * 1.07 ** 3 * Math.exp((-(0.18 ** 2) * 3) / 2)), 1, 0.03);
});

// ── 레버리지 ETF ──
import { breakEven, expected, follow, indexPath } from '../apps/leverage/model.js';
test('레버리지: 지수의 끝값이 정확하고, 하루씩 계산한 값이 근사식과 맞는다', () => {
  for (const L of [2, 3, -1, -2]) for (const total of [-0.2, 0, 0.3]) {
    const o = { L, total, years: 1, vol: 0.2, fee: 0.009, rate: 0.04 };
    const r = follow({ returns: indexPath({ ...o, seed: 5 }), ...o });
    near(r.idx.at(-1), 1 + total, 1e-9);
    near(r.etf.at(-1) - 1, expected(o), 0.02);
  }
});
test('레버리지: 본전 지점에서 수익률이 0이다', () => {
  for (const L of [2, 3, -1, -2]) {
    const o = { L, years: 2, vol: 0.25, fee: 0.01, rate: 0.03 };
    near(expected({ ...o, total: breakEven(o) }), 0, 1e-9);
  }
});

// ── 절세 ──
import { ACCOUNTS, ASSETS, eligibility, empty, estimateTax, evaluate, feasible, incomeTax, limits, optimize, prepare } from '../apps/tax/model.js';
const returns = { kr: { growth: 0.04, income: 0.025 }, global: { growth: 0.06, income: 0.012 }, bond: { growth: 0, income: 0.03 } };
const who = (o) => ({ age: 40, type: 'salary', income: 6000, bigIncome: false, years: 5, money: 1000, lock: 1000, mix: { kr: 40, global: 40, bond: 20 }, returns, ...o });
const put = (acc, a, v) => { const x = empty(); x[acc][a] = v; return x; };

test('소득세율표: 누진공제로 구한 값과 같다', () => {
  near(incomeTax(5000), 5000 * 0.15 - 126);
  near(incomeTax(8800), 8800 * 0.24 - 576);
  near(incomeTax(15000), 15000 * 0.35 - 1544);
  assert.equal(estimateTax({ type: 'none', income: 0 }), 0);
});
test('자격: 나이, 소득, 금융소득종합과세', () => {
  assert.equal(eligibility(who({ bigIncome: true })).isa, false);
  assert.equal(limits(who({ bigIncome: true })).newIsa, 0);
  assert.equal(eligibility(who({ age: 17, type: 'none', income: 0 })).isa, false);
  assert.equal(eligibility(who({ age: 34, income: 7500 })).youthIsa, true);
  assert.equal(eligibility(who({ age: 35, income: 7500 })).youthIsa, false);
  assert.equal(eligibility(who({ age: 30, income: 7501 })).youthIsa, false);
  assert.equal(eligibility(who({ type: 'other', income: 4500 })).highCredit, true);
  assert.equal(limits(who({ years: 10 })).isa, 1000);
});
test('일반 ISA: 이익 200만원까지 0%, 넘으면 9.9%', () => {
  const p = who({ years: 3 });
  const c = prepare(p);
  const gain = 1000 * (c.unit.bond.free.value - 3);
  assert.ok(gain < 200);
  near(evaluate(put('isa', 'bond', 1000), c).total, 1000 * c.unit.bond.free.value);
  const big = 2000 * (c.unit.global.free.value - 3);
  near(evaluate(put('isa', 'global', 2000), c).total, 2000 * c.unit.global.free.value - (big - 200) * 0.099);
});
test('생산적금융 ISA는 배당세 15.4%만큼 일반 계좌보다 낫다', () => {
  const p = who({ years: 3, returns: { ...returns, kr: { growth: 0, income: 0.02 } } });
  const c = prepare(p);
  near(evaluate(put('newIsa', 'kr', 100), c).total, 100 * (1.02 + 1.02 ** 2 + 1.02 ** 3));
  const r = 1 + 0.02 * 0.846;
  near(evaluate(put('taxable', 'kr', 100), c).total, 100 * (r + r ** 2 + r ** 3));
});
test('연금: 총급여 6,000만원이면 600만원에 79.2만원, 5,500만원 이하이면 99만원을 돌려받는다', () => {
  const at = (o) => evaluate(put('saving', 'bond', 600), prepare(who({ years: 3, ...o }))).refund / 3;
  near(at({}), 79.2);
  near(at({ income: 5500 }), 99);
  near(at({ paidTax: 10 }), 11); // 낸 세금보다 많이 돌려받을 수 없음
  near(at({ type: 'none', income: 0 }), 0);
  near(evaluate(put('irp', 'bond', 900), prepare(who({ years: 3, age: 30, income: 9000 }))).refund / 3, 900 * 0.165); // 청년 IRP
});
test('소득이 없으면 연금 원금에는 세금이 없다', () => {
  const p = who({ type: 'none', income: 0, returns: { ...returns, bond: { growth: 0, income: 0 } } });
  near(evaluate(put('saving', 'bond', 100), prepare(p)).total, 500);
});
test('찾은 배분이 모든 경우를 다 따져 본 답과 같다', () => {
  const ways = (n, k) => (k === 1 ? [[n]] : Array.from({ length: n + 1 }, (_, i) => ways(n - i, k - 1).map((w) => [i, ...w])).flat());
  for (const o of [{}, { age: 30, income: 4000 }, { bigIncome: true }, { type: 'none', income: 0 }, { income: 12000, years: 10, lock: 200 }, { age: 28, income: 9000, paidTax: 30 }]) {
    const p = who({ money: 2000, mix: { kr: 40, global: 40, bond: 20 }, lock: 800, ...o });
    const [c, lim] = [prepare(p), limits(p)];
    // 50만원 단위로 찾은 답은 400만원 단위로 다 따져 본 답보다 나쁘지 않아야 합니다
    let top = -Infinity;
    for (const k of ways(2, 5)) for (const g of ways(2, 5)) for (const b of ways(1, 5)) {
      const x = empty();
      [k, g, b].forEach((w, i) => w.forEach((n, j) => { x[ACCOUNTS[j]][ASSETS[i]] = n * 400; }));
      if (feasible(x, lim)) top = Math.max(top, evaluate(x, c).score);
    }
    const r = optimize(p);
    assert.ok(r.score >= top - 1e-6, `${JSON.stringify(o)} ${r.score} < ${top}`);
    assert.ok(feasible(r.x, lim));
    near(ACCOUNTS.reduce((s, a) => s + ASSETS.reduce((t, k) => t + r.x[a][k], 0), 0), 2000);
  }
});

// ── 세법 확인 장치 ──
import { articles, newest, plain } from '../scripts/watch-law.mjs';
test('법 원문에서 조문과 가장 새 판을 찾는다', () => {
  const t = plain('<p>제91조의18(계좌) ① 한도 &lt;개정&gt;</p><div>200만원</div><p>제92조 삭제</p><p>제91조의29(새 계좌) 2억원</p><p>제91조의18(부칙) 다른 글</p>');
  const a = articles(t);
  assert.match(a['제91조의18'], /200만원/);
  assert.match(a['제91조의29'], /2억원/);
  const v = newest('[시행 2027. 1. 1.] [법률 제3호, 2026. 12. 22., 일부개정]\n[시행 2026. 5. 12.] [법률 제2호, 2026. 5. 12., 일부개정]');
  assert.deepEqual(v, { start: '20270101', kind: '법률', no: '3', made: '20261222' });
});
