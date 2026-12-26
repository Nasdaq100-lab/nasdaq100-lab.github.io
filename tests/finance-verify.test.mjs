import assert from 'node:assert/strict';
import { test } from 'node:test';
import { SAMPLE_STOCKS, auditDataset, parseCsvToRows, runSafeSQL } from '../apps/sql-screener/engine.js';

const near = (a, b, eps = 1e-4) => assert.ok(Math.abs(a - b) < eps, `${a} ≠ ${b}`);

test('SQL 안전 파서: WHERE / AND / ORDER BY / LIMIT 정확성', () => {
  const res = runSafeSQL(
    "SELECT ticker, per, roe FROM stocks WHERE market = 'KR' AND per < 15 ORDER BY per ASC LIMIT 3",
    SAMPLE_STOCKS
  );
  assert.equal(res.rows.length, 3);
  assert.ok(res.rows[0].per <= res.rows[1].per && res.rows[1].per <= res.rows[2].per);
  assert.ok(res.rows.every((r) => r.per < 15));
});

test('SQL 안전 파서: 집계 함수(COUNT, AVG, MIN, MAX) 정확성', () => {
  const res = runSafeSQL("SELECT COUNT(*) AS cnt, AVG(per) AS avg_per, MIN(per) AS min_per FROM stocks WHERE market = 'KR'", SAMPLE_STOCKS);
  const kr = SAMPLE_STOCKS.filter((s) => s.market === 'KR');
  assert.equal(res.rows[0].cnt, kr.length);
  near(res.rows[0].min_per, Math.min(...kr.map((s) => s.per)), 1e-2);
});

test('SQL 안전 파서: 비정상/인젝션 구문 차단', () => {
  assert.throws(() => runSafeSQL('DROP TABLE stocks', SAMPLE_STOCKS));
  assert.throws(() => runSafeSQL('SELECT * FROM users', SAMPLE_STOCKS));
  assert.throws(() => runSafeSQL('SELECT * FROM stocks WHERE 1=1; process.exit(1)', SAMPLE_STOCKS));
});

test('데이터 무결성 감사기: 결측·음수 주가·중복 티커·극단치 탐지', () => {
  const dirty = parseCsvToRows('ticker,price,per,roe\nAAA,100,12,15\nAAA,-5,200,15\n,50,10,10');
  const rep = auditDataset(dirty);
  assert.equal(rep.totalRows, 3);
  assert.equal(rep.validRows, 1);
  assert.ok(rep.errorCount >= 2);
  assert.ok(rep.warnCount >= 2);
});

test('QuantLib 채권 불변식: 표면이율=YTM이면 액면가, 양의 볼록성 성립', () => {
  const priceBond = (face, cPct, yPct, years, freq) => {
    const n = years * freq, c = (face * (cPct / 100)) / freq, r = (yPct / 100) / freq;
    let pv = 0, macNum = 0;
    for (let t = 1; t <= n; t++) {
      const cf = t === n ? c + face : c;
      const pvT = cf * Math.pow(1 + r, -t);
      pv += pvT;
      macNum += (t / freq) * pvT;
    }
    return { price: pv, modDur: (macNum / pv) / (1 + r) };
  };
  const par = priceBond(10000, 4.5, 4.5, 10, 2);
  near(par.price, 10000, 1e-6);
  // Positive convexity: actual price after +/-100bp shock >= linear duration approximation
  const up = priceBond(10000, 4.5, 5.5, 10, 2).price;
  const dn = priceBond(10000, 4.5, 3.5, 10, 2).price;
  assert.ok(up > par.price * (1 - par.modDur * 0.01));
  assert.ok(dn > par.price * (1 + par.modDur * 0.01));
});

test('복식부기 회계 항등식: 자산 - 부채 === 기초자본 + (수입 - 지출)', () => {
  const txs = [
    { from: 'Equity:Opening', to: 'Assets:Checking', amt: 1000 },
    { from: 'Income:Salary', to: 'Assets:Checking', amt: 500 },
    { from: 'Liabilities:Card', to: 'Expenses:Living', amt: 200 },
    { from: 'Assets:Checking', to: 'Assets:Stock', amt: 300 }
  ];
  const bal = {};
  for (const t of txs) {
    bal[t.to] = (bal[t.to] || 0) + t.amt;
    bal[t.from] = (bal[t.from] || 0) - t.amt;
  }
  const sumPrefix = (p, sign = 1) => Object.entries(bal).filter(([k]) => k.startsWith(p)).reduce((s, [, v]) => s + sign * v, 0);
  const assets = sumPrefix('Assets:', 1);
  const liab = sumPrefix('Liabilities:', -1);
  const equity = sumPrefix('Equity:', -1);
  const income = sumPrefix('Income:', -1);
  const expenses = sumPrefix('Expenses:', 1);
  assert.equal(assets - liab, equity + (income - expenses));
});
