// 옵션 계산기: 이론 가격·그릭스와 전략의 만기 손익. 계산식은 quant/ 폴더에 있습니다.
import { strategyPayoff, strategyProfile } from './quant/derivatives.js';
import { EXTRA_DEFAULTS, PRICERS, priceOption } from './quant/pricers.js';

const MODELS = {
  bsm: ['블랙–숄즈–머튼 (기본)', '만기에만 행사하는 주식·지수 옵션의 기본 모형입니다. 변동성과 금리가 만기까지 그대로라고 봅니다.'],
  american: ['미국형', '만기 전 아무 때나 행사할 수 있는 옵션입니다. 미국 개별 주식과 ETF 옵션이 여기에 해당합니다.'],
  black76: ['선물옵션 (Black-76)', '선물이 기초자산인 옵션입니다. 기초자산 가격 칸에 선물가격을 넣습니다.'],
  digital: ['디지털', '만기에 조건이 맞으면 정해진 금액을 받는 옵션입니다.'],
  barrier: ['배리어', '기초자산이 정해진 가격에 닿으면 사라지거나 생기는 옵션입니다.'],
  merton: ['점프 (Merton)', '가격이 가끔 크게 뛴다고 봅니다.'],
  heston: ['변동성이 움직이는 모형 (Heston)', '변동성 자체가 움직인다고 봅니다. 변동성 칸에는 지금의 변동성을 넣습니다.']
};
// [이름, 처음 값, 화면 배수]
const BASE = { S: ['기초자산 가격', 100, 1], K: ['행사가', 100, 1], days: ['만기까지 (일)', 30, 1], r: ['무위험 금리 (연 %)', 3, 100], q: ['배당률 (연 %)', 0, 100], sigma: ['변동성 (연 %)', 20, 100] };
const EXTRA = {
  payout: ['받는 금액', 1], H: ['배리어 가격', 1], barrier: ['배리어 종류', 0], lambda: ['1년에 뛰는 횟수', 1], jumpMean: ['평균 점프 폭 (%)', 100], jumpVol: ['점프 폭의 흔들림 (%)', 100],
  kappa: ['되돌아오는 빠르기', 1], theta: ['장기 변동성 (%)', 100], xi: ['변동성의 변동성', 1], rho: ['가격과 변동성의 상관', 1]
};
const BARRIER = { 'down-out': '아래로 닿으면 사라짐', 'down-in': '아래로 닿으면 생김', 'up-out': '위로 닿으면 사라짐', 'up-in': '위로 닿으면 생김' };
const TYPES = { call: '콜', put: '풋', underlying: '기초자산' };
// [종류, 행사가(기초자산 가격의 배수), 수량]
const STRATEGIES = {
  straddle: ['스트래들 사기', [['call', 1, 1], ['put', 1, 1]]],
  bull: ['콜 상승 스프레드', [['call', 1, 1], ['call', 1.05, -1]]],
  credit: ['풋 크레딧 스프레드', [['put', 0.95, -1], ['put', 0.9, 1]]],
  condor: ['아이언 콘도르', [['put', 0.9, 1], ['put', 0.95, -1], ['call', 1.05, -1], ['call', 1.1, 1]]],
  covered: ['커버드 콜', [['underlying', 0, 1], ['call', 1.05, -1]]],
  protect: ['보호 풋', [['underlying', 0, 1], ['put', 0.95, 1]]]
};
const $ = (s) => document.querySelector(s);
const f = (v, d = 2) => (Number.isFinite(v) ? v.toLocaleString('ko-KR', { maximumFractionDigits: d, minimumFractionDigits: Math.min(d, 2) }) : '–');
const values = { ...EXTRA_DEFAULTS, jumpMean: EXTRA_DEFAULTS.jumpMean * 100, jumpVol: EXTRA_DEFAULTS.jumpVol * 100, theta: Math.sqrt(EXTRA_DEFAULTS.theta) * 100 };
for (const [k, [, v]] of Object.entries(BASE)) values[k] = v;
let model = 'bsm';
let legs = [];

function drawFields() {
  const m = PRICERS[model];
  const num = (k, label, off) => `<label>${label}<input type="number" step="any" inputmode="decimal" data-v="${k}" value="${+Number(values[k]).toFixed(4)}" ${off ? 'disabled' : ''}></label>`;
  $('#fields').innerHTML = `<label>모형<select id="model">${Object.entries(MODELS).map(([k, [n]]) => `<option value="${k}" ${k === model ? 'selected' : ''}>${n}</option>`).join('')}</select></label>`
    + Object.entries(BASE).map(([k, [label]]) => num(k, label, k === 'q' && m.noCarry)).join('')
    + m.extra.map((k) => (k === 'barrier'
      ? `<label>${EXTRA[k][0]}<select data-v="barrier">${Object.entries(BARRIER).map(([v, t]) => `<option value="${v}" ${v === values.barrier ? 'selected' : ''}>${t}</option>`).join('')}</select></label>`
      : num(k, EXTRA[k][0]))).join('');
  $('#about').textContent = MODELS[model][1];
}
function params() {
  const p = { T: values.days / 365 };
  for (const k of ['S', 'K', 'r', 'q', 'sigma']) p[k] = values[k] / BASE[k][2];
  for (const k of PRICERS[model].extra) p[k] = k === 'barrier' ? values[k] : k === 'theta' ? (values[k] / 100) ** 2 : values[k] / EXTRA[k][1];
  return p;
}
function guard(el, fn) {
  try {
    el.innerHTML = fn();
  } catch (err) {
    el.innerHTML = '<p class="error"></p>';
    el.firstChild.textContent = err.message;
  }
}
function drawPrice() {
  guard($('#price'), () => {
    const [c, p] = ['call', 'put'].map((type) => priceOption(model, { ...params(), type }));
    const row = (label, k, d) => `<tr><th>${label}</th><td>${f(c[k], d)}</td><td>${f(p[k], d)}</td></tr>`;
    return `<table class="out"><thead><tr><th></th><th>콜</th><th>풋</th></tr></thead><tbody>${row('<strong>이론 가격</strong>', 'price', 4)}${row('델타: 기초자산이 1 오를 때', 'delta', 4)}${row('감마: 델타가 바뀌는 정도', 'gamma', 5)}${row('베가: 변동성이 1%p 오를 때', 'vega', 4)}${row('세타: 하루가 지날 때', 'theta', 4)}${row('로: 금리가 1%p 오를 때', 'rho', 4)}</tbody></table>`;
  });
}

function pick(id) {
  const S = values.S > 0 ? values.S : 100;
  legs = STRATEGIES[id][1].map(([type, k, qty]) => ({ type, K: type === 'underlying' ? 0 : +(S * k).toPrecision(5), qty }));
  mark(id);
  drawLegs();
  drawProfile();
}
const mark = (id) => document.querySelectorAll('[data-strat]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.strat === id)));
function drawLegs() {
  $('#legs').innerHTML = legs.map((l, i) => `<div class="leg" data-i="${i}"><label>종류<select data-k="type">${Object.entries(TYPES).map(([k, t]) => `<option value="${k}" ${k === l.type ? 'selected' : ''}>${t}</option>`).join('')}</select></label>
    <label>행사가<input type="number" step="any" inputmode="decimal" data-k="K" value="${l.K}" ${l.type === 'underlying' ? 'disabled' : ''}></label>
    <label>수량 (팔면 −)<input type="number" step="1" data-k="qty" value="${l.qty}"></label><button type="button" data-del aria-label="이 줄 빼기">빼기</button></div>`).join('');
}
function chart(priced, marks) {
  const pad = Math.max(values.S * 0.05, (Math.max(...marks) - Math.min(...marks)) * 0.25);
  const lo = Math.max(0, Math.min(...marks) - pad);
  const hi = Math.max(...marks) + pad;
  const ks = priced.filter((l) => l.K > lo && l.K < hi).map((l) => l.K);
  const xs = [...new Set([...Array.from({ length: 101 }, (_, i) => lo + ((hi - lo) * i) / 100), ...ks])].sort((a, b) => a - b);
  const ys = xs.map((x) => strategyPayoff(priced, x));
  const W = Math.max(280, $('#chart').clientWidth || 560); // 화면 폭에 맞춰 그려 글자 크기가 그대로입니다
  const [H, L, B] = [260, 48, 28];
  const top = Math.max(...ys, 0);
  const bottom = Math.min(...ys, 0);
  const room = (top - bottom || 1) * 0.08;
  const X = (x) => L + ((x - lo) / (hi - lo)) * (W - L - 12);
  const Y = (y) => 10 + ((top + room - y) / (top - bottom + 2 * room)) * (H - B - 10);
  const line = xs.map((x, i) => `${i ? 'L' : 'M'}${X(x).toFixed(1)},${Y(ys[i]).toFixed(1)}`).join('');
  const label = (x) => f(x, x < 1000 ? 1 : 0);
  return `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="만기 때 기초자산 가격에 따른 손익 그림"><g font-size="12" fill="var(--text-muted)">
    <line x1="${L}" x2="${W - 12}" y1="${Y(0)}" y2="${Y(0)}" stroke="var(--text-soft)"/><text x="${L - 8}" y="${Y(0) + 4}" text-anchor="end">0</text>
    ${[top, bottom].filter((v) => Math.abs(Y(v) - Y(0)) > 16).map((v) => `<text x="${L - 8}" y="${Y(v) + 4}" text-anchor="end">${f(v, 1)}</text>`).join('')}
    <line x1="${X(values.S)}" x2="${X(values.S)}" y1="10" y2="${H - B}" stroke="var(--text-soft)" stroke-dasharray="4 4"/><text x="${X(values.S) + 5}" y="${H - B - 6}">지금</text>
    ${[0, 0.25, 0.5, 0.75, 1].map((t) => lo + (hi - lo) * t).map((x, i) => `<text x="${X(x)}" y="${H - 8}" text-anchor="${i === 0 ? 'start' : i === 4 ? 'end' : 'middle'}">${label(x)}</text>`).join('')}</g>
    <path d="${line}" fill="none" stroke="var(--accent)" stroke-width="2.5" stroke-linejoin="round"/></svg>`;
}
function drawProfile() {
  $('#chart').innerHTML = '';
  guard($('#profile'), () => {
    if (!legs.length || legs.some((l) => !Number.isFinite(l.qty) || (l.type !== 'underlying' && !(l.K > 0)))) throw new RangeError('행사가와 수량을 넣어 주세요');
    const p = { S: values.S, T: values.days / 365, r: values.r / 100, q: values.q / 100, sigma: values.sigma / 100 };
    const priced = legs.map((l) => ({ ...l, premium: l.type === 'underlying' ? p.S : priceOption('bsm', { ...p, K: l.K, type: l.type }).price }));
    const r = strategyProfile(priced);
    const cost = priced.reduce((a, l) => a + l.qty * l.premium, 0);
    $('#chart').innerHTML = chart(priced, [p.S, ...priced.filter((l) => l.type !== 'underlying').map((l) => l.K), ...r.breakEven]);
    const lim = (v) => (Number.isFinite(v) ? f(v) : '제한 없음');
    const row = (a, b) => `<tr><th>${a}</th><td>${b}</td></tr>`;
    return `<table class="out"><tbody>${row(cost >= 0 ? '처음에 내는 돈' : '처음에 받는 돈', f(Math.abs(cost)))}${row('가장 큰 이익', lim(r.max))}${row('가장 큰 손실', lim(r.min))}${row('손익분기점', r.breakEven.map((x) => f(x)).join(' / ') || '–')}</tbody></table>`;
  });
}

$('#fields').addEventListener('input', (e) => {
  const t = e.target;
  if (t.id === 'model') {
    model = t.value;
    drawFields();
    $('#model').focus();
  } else values[t.dataset.v] = t.dataset.v === 'barrier' ? t.value : t.valueAsNumber;
  drawPrice();
  drawProfile();
});
$('#chips').innerHTML = Object.entries(STRATEGIES).map(([k, [n]]) => `<button type="button" data-strat="${k}">${n}</button>`).join('');
$('#chips').addEventListener('click', (e) => e.target.dataset.strat && pick(e.target.dataset.strat));
$('#legs').addEventListener('input', (e) => {
  const l = legs[Number(e.target.closest('.leg').dataset.i)];
  const k = e.target.dataset.k;
  l[k] = k === 'type' ? e.target.value : e.target.valueAsNumber;
  if (k === 'type') {
    if (l.type !== 'underlying' && !(l.K > 0)) l.K = values.S;
    drawLegs();
  }
  mark(null);
  drawProfile();
});
$('#legs').addEventListener('click', (e) => {
  if (e.target.dataset.del === undefined) return;
  legs.splice(Number(e.target.closest('.leg').dataset.i), 1);
  mark(null);
  drawLegs();
  drawProfile();
});
let width = innerWidth;
addEventListener('resize', () => {
  if (innerWidth !== width) drawProfile();
  width = innerWidth;
});
$('#add').addEventListener('click', () => {
  if (legs.length >= 8) return;
  legs.push({ type: 'call', K: values.S, qty: 1 });
  mark(null);
  drawLegs();
  drawProfile();
});
$('#theme-btn').addEventListener('click', () => {
  const dark = document.documentElement.dataset.theme !== 'dark';
  document.documentElement.dataset.theme = dark ? 'dark' : 'light';
  $('#theme-btn').textContent = dark ? '라이트' : '다크';
});
drawFields();
drawPrice();
pick('straddle');
