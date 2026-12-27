import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  initQuantWasm,
  isWasmActive,
  bsGreeks,
  crrBinomial,
  impliedVolatility,
  bondMetrics,
  monteCarloGbm,
  efficientFrontierMc,
  leveragePathMetrics
} from '../apps/quant-wasm-bridge.js';

const wasmBytes = readFileSync(new URL('../assets/quant_core.wasm', import.meta.url));

test('Rust WASM 엔진 초기화 및 활성화 확인', async () => {
  const exports = await initQuantWasm(wasmBytes);
  assert.ok(exports, 'WASM exports should be loaded');
  assert.equal(isWasmActive(), true);
});

test('Rust WASM: 블랙-숄즈 풋-콜 패리티 및 그릭스 검증', async () => {
  await initQuantWasm(wasmBytes);
  const call = bsGreeks(true, 100, 100, 1, 0.05, 0.01, 0.2);
  const put = bsGreeks(false, 100, 100, 1, 0.05, 0.01, 0.2);
  assert.equal(call.engine, 'rust-wasm');
  const parity = (call.price - put.price) - (100 * Math.exp(-0.01) - 100 * Math.exp(-0.05));
  assert.ok(Math.abs(parity) < 1e-6, `put-call parity mismatch: ${parity}`);
  assert.ok(call.delta > 0.5 && call.delta < 0.7);
  assert.ok(Math.abs((call.delta - put.delta) - Math.exp(-0.01)) < 1e-6);
  assert.ok(Math.abs(call.gamma - put.gamma) < 1e-6);
});

test('Rust WASM: CRR 이항트리 미국형 풋 >= 유럽형 풋 & 내재변동성 역산', async () => {
  await initQuantWasm(wasmBytes);
  const eu = crrBinomial(false, false, 100, 110, 1.0, 0.05, 0.0, 0.25, 300);
  const am = crrBinomial(false, true, 100, 110, 1.0, 0.05, 0.0, 0.25, 300);
  assert.ok(am >= eu - 1e-9, `American put (${am}) < European put (${eu})`);

  const call = bsGreeks(true, 105, 100, 0.5, 0.04, 0.0, 0.31);
  const iv = impliedVolatility(true, call.price, 105, 100, 0.5, 0.04, 0.0);
  assert.ok(Math.abs(iv - 0.31) < 1e-5, `IV roundtrip error: ${iv}`);
});

test('Rust WASM: 채권 듀레이션/볼록성 및 GBM 몬테카를로 일관성', async () => {
  await initQuantWasm(wasmBytes);
  const b = bondMetrics(1000, 0.05, 0.05, 10, 2);
  assert.equal(b.engine, 'rust-wasm');
  assert.ok(Math.abs(b.price - 1000) < 1e-6);
  assert.ok(b.convexity > 0 && b.dv01 > 0);

  const mc = monteCarloGbm(100, 0.08, 0.2, 1.0, 252, 5000, 777);
  assert.equal(mc.engine, 'rust-wasm');
  assert.ok(mc.mean > 102 && mc.mean < 116, `unexpected mean: ${mc.mean}`);
  assert.ok(mc.cvar95 <= mc.p05 + 1e-9);
});

test('Rust WASM: 효율적 투자선 몬테카를로 & 리스크 패리티(ERC) 최적화', async () => {
  await initQuantWasm(wasmBytes);
  const mu = [0.11, 0.08, 0.045, 0.06];
  const cov = [
    0.0484, 0.024, 0.001, 0.008,
    0.024, 0.0256, 0.0015, 0.006,
    0.001, 0.0015, 0.0049, 0.002,
    0.008, 0.006, 0.002, 0.0196
  ];
  const res = efficientFrontierMc(mu, cov, 0.035, 10000, 1500, 2026);
  assert.equal(res.engine, 'rust-wasm');
  assert.ok(res.points.length > 500);
  assert.ok(res.maxSharpe.sharpe >= res.minVar.sharpe);
  assert.ok(res.minVar.vol <= res.maxSharpe.vol + 1e-9);
  const sumW = (arr) => arr.reduce((a, b) => a + b, 0);
  assert.ok(Math.abs(sumW(res.maxSharpe.weights) - 1) < 1e-6);
  assert.ok(Math.abs(sumW(res.riskParity.weights) - 1) < 1e-6);
  // Low-vol bond asset (index 2) must receive larger weight than high-vol tech asset (index 0) in Risk Parity
  assert.ok(res.riskParity.weights[2] > res.riskParity.weights[0]);
});

test('Rust WASM: 레버리지 ETF 변동성 끌림 지표 검증', async () => {
  await initQuantWasm(wasmBytes);
  // Alternating +5% / -4.7619% returns back to flat 100
  const prices = [100];
  for (let i = 0; i < 100; i++) {
    prices.push(i % 2 === 0 ? 105 : 100);
  }
  const m = leveragePathMetrics(prices, 3.0, 0.0095);
  assert.equal(m.engine, 'rust-wasm');
  assert.ok(m.finalMultiple < 1.0, '3x leveraged ETF must decay on flat oscillating index');
  assert.ok(m.volDragApprox > 0);
});
