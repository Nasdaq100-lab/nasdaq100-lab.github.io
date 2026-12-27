import { initQuantWasm, isWasmActive, efficientFrontierMc, monteCarloGbm } from '../quant-wasm-bridge.js';

const PRESETS = {
  nasdaq: {
    label: '나스닥100·분산',
    assets: [
      { name: '나스닥 100', mu: 12.0, vol: 22.0 },
      { name: 'S&P 500', mu: 9.2, vol: 16.0 },
      { name: '미국 장기채', mu: 4.6, vol: 13.5 },
      { name: '금 (Gold)', mu: 6.2, vol: 14.0 },
      { name: '단기 국채', mu: 3.6, vol: 1.5 }
    ],
    corr: [
      [1.00, 0.88, -0.10, 0.08, 0.00],
      [0.88, 1.00, -0.15, 0.10, 0.00],
      [-0.10, -0.15, 1.00, 0.22, 0.15],
      [0.08, 0.10, 0.22, 1.00, 0.05],
      [0.00, 0.00, 0.15, 0.05, 1.00]
    ]
  },
  allweather: {
    label: '올웨더',
    assets: [
      { name: '미국 주식', mu: 9.0, vol: 16.5 },
      { name: '미국 장기채', mu: 4.8, vol: 14.0 },
      { name: '미국 중기채', mu: 4.1, vol: 6.5 },
      { name: '금 (Gold)', mu: 6.0, vol: 14.5 },
      { name: '원자재', mu: 5.5, vol: 18.0 }
    ],
    corr: [
      [1.00, -0.18, -0.08, 0.08, 0.30],
      [-0.18, 1.00, 0.78, 0.20, -0.15],
      [-0.08, 0.78, 1.00, 0.18, -0.05],
      [0.08, 0.20, 0.18, 1.00, 0.35],
      [0.30, -0.15, -0.05, 0.35, 1.00]
    ]
  },
  krus: {
    label: '한·미 글로벌',
    assets: [
      { name: '미국 주식', mu: 9.5, vol: 16.5 },
      { name: '한국 주식', mu: 7.8, vol: 20.0 },
      { name: '미국 국채', mu: 4.4, vol: 11.0 },
      { name: '한국 국채', mu: 3.5, vol: 5.5 },
      { name: '금 (Gold)', mu: 6.0, vol: 14.0 }
    ],
    corr: [
      [1.00, 0.62, -0.12, -0.05, 0.08],
      [0.62, 1.00, -0.08, -0.10, 0.12],
      [-0.12, -0.08, 1.00, 0.45, 0.22],
      [-0.05, -0.10, 0.45, 1.00, 0.10],
      [0.08, 0.12, 0.22, 0.10, 1.00]
    ]
  },
  growth: {
    label: '성장·크립토 혼합',
    assets: [
      { name: '나스닥 100', mu: 12.0, vol: 22.0 },
      { name: '반도체 지수', mu: 14.5, vol: 31.0 },
      { name: '미국 장기채', mu: 4.5, vol: 13.5 },
      { name: '금 (Gold)', mu: 6.2, vol: 14.0 },
      { name: '비트코인', mu: 18.0, vol: 58.0 }
    ],
    corr: [
      [1.00, 0.84, -0.10, 0.08, 0.38],
      [0.84, 1.00, -0.08, 0.06, 0.35],
      [-0.10, -0.08, 1.00, 0.22, -0.05],
      [0.08, 0.06, 0.22, 1.00, 0.18],
      [0.38, 0.35, -0.05, 0.18, 1.00]
    ]
  }
};

let currentPresetKey = 'nasdaq';
let assets = [];
let corrMatrix = [];
let lastResult = null;
let lastMc = null;

const elRows = document.getElementById('asset-rows');
const elStatus = document.getElementById('engine-status');
const elBench = document.getElementById('bench-readout');
const elCards = document.getElementById('strategy-cards');
const elMc = document.getElementById('mc-summary');
const canvas = document.getElementById('frontier-canvas');

function el(tag, attrs = {}, ...children) {
  const node = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (k === 'text') node.textContent = v;
    else if (k === 'className') node.className = v;
    else if (k === 'style' && typeof v === 'object') Object.assign(node.style, v);
    else node.setAttribute(k, String(v));
  }
  for (const c of children) {
    if (c != null) node.append(typeof c === 'string' ? document.createTextNode(c) : c);
  }
  return node;
}

function loadPreset(key) {
  currentPresetKey = key;
  const p = PRESETS[key];
  assets = p.assets.map((a) => ({ ...a }));
  corrMatrix = p.corr.map((row) => row.slice());
  renderAssetInputs();
  document.querySelectorAll('#opt-presets button').forEach((b) => {
    b.classList.toggle('is-active', b.dataset.preset === key);
  });
}

function renderAssetInputs() {
  elRows.replaceChildren();
  assets.forEach((a, idx) => {
    const muIn = el('input', { type: 'number', step: '0.1', value: a.mu.toFixed(1), className: 'input mono', 'aria-label': `${a.name} 기대수익률` });
    const volIn = el('input', { type: 'number', step: '0.5', min: '0.5', value: a.vol.toFixed(1), className: 'input mono', 'aria-label': `${a.name} 변동성` });
    muIn.addEventListener('change', () => { assets[idx].mu = Number(muIn.value) || 0; });
    volIn.addEventListener('change', () => { assets[idx].vol = Math.max(0.5, Number(volIn.value) || 1); });
    elRows.append(el('tr', {}, el('td', { text: a.name }), el('td', {}, muIn), el('td', {}, volIn)));
  });
}

function buildCovFlat() {
  const n = assets.length;
  const flat = new Float64Array(n * n);
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < n; j++) {
      const si = assets[i].vol / 100;
      const sj = assets[j].vol / 100;
      flat[i * n + j] = si * sj * corrMatrix[i][j];
    }
  }
  return flat;
}

function drawFrontier(res) {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const rect = canvas.getBoundingClientRect();
  const w = Math.max(320, Math.floor(rect.width));
  const h = Math.max(260, Math.floor(rect.height));
  canvas.width = w * dpr;
  canvas.height = h * dpr;
  const ctx = canvas.getContext('2d');
  ctx.scale(dpr, dpr);

  const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
  const gridColor = isDark ? 'rgba(255,255,255,0.08)' : 'rgba(15,23,42,0.08)';
  const labelColor = isDark ? '#94a3b8' : '#475569';

  ctx.clearRect(0, 0, w, h);
  const pad = { l: 52, r: 22, t: 20, b: 36 };
  const pw = w - pad.l - pad.r;
  const ph = h - pad.t - pad.b;

  let minV = Infinity, maxV = -Infinity, minR = Infinity, maxR = -Infinity, minS = Infinity, maxS = -Infinity;
  for (const pt of res.points) {
    if (pt.vol < minV) minV = pt.vol;
    if (pt.vol > maxV) maxV = pt.vol;
    if (pt.ret < minR) minR = pt.ret;
    if (pt.ret > maxR) maxR = pt.ret;
    if (pt.sharpe < minS) minS = pt.sharpe;
    if (pt.sharpe > maxS) maxS = pt.sharpe;
  }
  const vSpan = Math.max(0.01, (maxV - minV) * 1.12);
  const rSpan = Math.max(0.01, (maxR - minR) * 1.15);
  const v0 = Math.max(0, minV - vSpan * 0.05);
  const r0 = minR - rSpan * 0.07;

  const sx = (v) => pad.l + ((v - v0) / vSpan) * pw;
  const sy = (r) => pad.t + ph - ((r - r0) / rSpan) * ph;

  // Grid & axis labels
  ctx.strokeStyle = gridColor;
  ctx.lineWidth = 1;
  ctx.font = '11px ui-monospace, SFMono-Regular, Menlo, monospace';
  ctx.fillStyle = labelColor;
  for (let i = 0; i <= 4; i++) {
    const gx = pad.l + (pw * i) / 4;
    const gy = pad.t + (ph * i) / 4;
    ctx.beginPath(); ctx.moveTo(gx, pad.t); ctx.lineTo(gx, pad.t + ph); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(pad.l, gy); ctx.lineTo(pad.l + pw, gy); ctx.stroke();
    const vVal = ((v0 + (vSpan * i) / 4) * 100).toFixed(1) + '%';
    const rVal = ((r0 + (rSpan * (4 - i)) / 4) * 100).toFixed(1) + '%';
    ctx.textAlign = 'center';
    ctx.fillText(vVal, gx, h - 14);
    ctx.textAlign = 'right';
    ctx.fillText(rVal, pad.l - 8, gy + 4);
  }

  // Scatter points
  const sSpan = Math.max(1e-6, maxS - minS);
  for (const pt of res.points) {
    const t = Math.max(0, Math.min(1, (pt.sharpe - minS) / sSpan));
    const hue = 215 - t * 145; // blue -> teal -> emerald
    ctx.fillStyle = `hsla(${hue.toFixed(0)}, 78%, ${isDark ? 58 : 48}%, 0.45)`;
    ctx.beginPath();
    ctx.arc(sx(pt.vol), sy(pt.ret), 2.1, 0, Math.PI * 2);
    ctx.fill();
  }

  // Highlight optimal portfolios
  const markers = [
    { item: res.maxSharpe, label: '최대 샤프', color: '#ef4444' },
    { item: res.minVar, label: '최소 변동성', color: '#3b82f6' },
    { item: res.riskParity, label: '리스크 패리티', color: '#10b981' }
  ];
  for (const m of markers) {
    const x = sx(m.item.vol);
    const y = sy(m.item.ret);
    ctx.fillStyle = m.color;
    ctx.strokeStyle = isDark ? '#0f172a' : '#ffffff';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(x, y, 6.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.font = 'bold 11.5px system-ui, sans-serif';
    ctx.textAlign = x > w - 110 ? 'right' : 'left';
    ctx.fillText(m.label, x > w - 110 ? x - 10 : x + 10, y - 8);
  }
}

function renderStrategyCards(res) {
  const defs = [
    { title: '최대 샤프 (Max Sharpe)', tag: '수익/위험 최적', color: '#ef4444', data: res.maxSharpe },
    { title: '최소 변동성 (Min Var)', tag: '방어형 최소위험', color: '#3b82f6', data: res.minVar },
    { title: '리스크 패리티 (ERC)', tag: '동일 위험기여도', color: '#10b981', data: res.riskParity }
  ];
  elCards.replaceChildren();
  for (const d of defs) {
    const card = el('div', { className: 'strat-card' },
      el('h3', {},
        el('span', { text: d.title }),
        el('span', { text: d.tag, style: { fontSize: '11px', color: d.color, fontWeight: '700' } })
      ),
      el('div', { className: 'strat-metrics mono' },
        el('div', {}, el('span', { text: '기대수익' }), el('strong', { text: (d.data.ret * 100).toFixed(2) + '%' })),
        el('div', {}, el('span', { text: '연 변동성' }), el('strong', { text: (d.data.vol * 100).toFixed(2) + '%' })),
        el('div', {}, el('span', { text: '샤프 지수' }), el('strong', { text: d.data.sharpe.toFixed(2) }))
      )
    );
    assets.forEach((a, i) => {
      const pct = (d.data.weights[i] * 100);
      card.append(
        el('div', { className: 'w-bar' },
          el('span', { text: a.name }),
          el('div', { className: 'w-track' }, el('div', { className: 'w-fill', style: { width: `${pct.toFixed(1)}%`, background: d.color } })),
          el('span', { className: 'mono', text: pct.toFixed(1) + '%', style: { textAlign: 'right' } })
        )
      );
    });
    elCards.append(card);
  }
}

function renderMcSummary(capital, horizon, mcRp, mcMs) {
  const fmt = (v) => Math.round(v).toLocaleString('ko-KR') + '만원';
  const items = [
    { label: `리스크 패리티 ${horizon}년 중앙값`, val: fmt(mcRp.median) },
    { label: '리스크 패리티 하위 5% (CVaR)', val: fmt(mcRp.cvar95) },
    { label: `최대 샤프 ${horizon}년 중앙값`, val: fmt(mcMs.median) },
    { label: '최대 샤프 원금 손실 확률', val: (mcMs.probLoss * 100).toFixed(1) + '%' }
  ];
  elMc.replaceChildren(...items.map((it) =>
    el('div', { className: 'mc-box' }, el('span', { text: it.label }), el('strong', { className: 'mono', text: it.val }))
  ));
}

function runOptimization() {
  const rf = (Number(document.getElementById('opt-rf').value) || 0) / 100;
  const nPortfolios = Number(document.getElementById('opt-n').value) || 15000;
  const horizon = Math.max(1, Math.min(30, Number(document.getElementById('opt-horizon').value) || 10));
  const capital = Math.max(100, Number(document.getElementById('opt-capital').value) || 10000);

  const mu = assets.map((a) => a.mu / 100);
  const covFlat = buildCovFlat();

  const res = efficientFrontierMc(mu, covFlat, rf, nPortfolios, 2500, 20261227);
  const mcRp = monteCarloGbm(capital, res.riskParity.ret, res.riskParity.vol, horizon, horizon * 12, 5000, 101);
  const mcMs = monteCarloGbm(capital, res.maxSharpe.ret, res.maxSharpe.vol, horizon, horizon * 12, 5000, 202);

  lastResult = res;
  lastMc = { capital, horizon, mcRp, mcMs };

  elBench.textContent = `${res.engine === 'rust-wasm' ? '⚡ Rust WASM' : 'JS'} · ${nPortfolios.toLocaleString('ko-KR')}개 조합 + 10,000경로 · ${res.elapsedMs.toFixed(1)} ms`;
  drawFrontier(res);
  renderStrategyCards(res);
  renderMcSummary(capital, horizon, mcRp, mcMs);
}

document.getElementById('opt-presets').addEventListener('click', (e) => {
  const btn = e.target.closest('button[data-preset]');
  if (!btn) return;
  loadPreset(btn.dataset.preset);
  runOptimization();
});

document.getElementById('run-btn').addEventListener('click', runOptimization);

document.getElementById('export-md-btn').addEventListener('click', () => {
  if (!lastResult) return;
  const lines = [
    `# 효율적 투자선 · 리스크 패리티 분석 리포트 (${PRESETS[currentPresetKey].label})`,
    `- 연산 엔진: ${lastResult.engine} (${lastResult.elapsedMs.toFixed(1)} ms)`,
    `- 탐색 포트폴리오: ${lastResult.nPortfolios.toLocaleString('ko-KR')}개`,
    '',
    '| 전략 | 기대수익률 | 연 변동성 | 샤프 지수 | ' + assets.map((a) => a.name).join(' | ') + ' |',
    '|---|---:|---:|---:|' + assets.map(() => '---:').join('|') + '|'
  ];
  for (const [name, s] of [['최대 샤프', lastResult.maxSharpe], ['최소 변동성', lastResult.minVar], ['리스크 패리티', lastResult.riskParity]]) {
    lines.push(`| ${name} | ${(s.ret * 100).toFixed(2)}% | ${(s.vol * 100).toFixed(2)}% | ${s.sharpe.toFixed(2)} | ${s.weights.map((w) => (w * 100).toFixed(1) + '%').join(' | ')} |`);
  }
  const blob = new Blob([lines.join('\n') + '\n'], { type: 'text/markdown;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `portfolio-opt-${currentPresetKey}.md`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
});

window.addEventListener('resize', () => { if (lastResult) drawFrontier(lastResult); });
window.addEventListener('stocklab:themechange', () => { if (lastResult) drawFrontier(lastResult); });

(async () => {
  loadPreset('nasdaq');
  await initQuantWasm();
  if (isWasmActive()) {
    elStatus.textContent = '⚡ Rust WASM 가속 활성';
    elStatus.classList.remove('fallback');
  } else {
    elStatus.textContent = 'JS 폴백 모드';
    elStatus.classList.add('fallback');
  }
  runOptimization();
})();
