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
