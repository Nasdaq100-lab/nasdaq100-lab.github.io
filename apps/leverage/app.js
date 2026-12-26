(() => {
  'use strict';

  window.StockLabShell.init('leverage', '레버리지 ETF 실험');

  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  const SERIES_META = [
    { key: '1',  mult: 1,  label: '1배 기초지수', colorLight: '#1d4ed8', colorDark: '#60a5fa' },
    { key: '2',  mult: 2,  label: '2배 레버리지', colorLight: '#059669', colorDark: '#34d399' },
    { key: '3',  mult: 3,  label: '3배 레버리지', colorLight: '#d97706', colorDark: '#fbbf24' },
    { key: '-1', mult: -1, label: '인버스 (-1배)', colorLight: '#7c3aed', colorDark: '#a78bfa' },
    { key: '-2', mult: -2, label: '곱버스 (-2배)', colorLight: '#dc2626', colorDark: '#f87171' }
  ];

  const state = {
    mode: 'real',
    datasetId: 'ndx_2022_2024',
    customDataset: null,
    initCapitalMan: 1000,
    monthlyDcaMan: 0,
    terPct: 0.95,
    borrowPct: 4.5,
    logScale: false,
    visible: { '1': true, '2': true, '3': true, '-1': false, '-2': true },
    lastBacktest: null,
    simSeed: 42
  };

  function getColor(meta) {
    return window.StockLabShell.isDark() ? meta.colorDark : meta.colorLight;
  }

  // Mode Tabs
  document.querySelectorAll('.lab-tab').forEach((tab) => {
    tab.addEventListener('click', () => {
      state.mode = tab.dataset.mode;
      document.querySelectorAll('.lab-tab').forEach((t) => {
        const active = t === tab;
        t.classList.toggle('is-active', active);
        t.setAttribute('aria-selected', String(active));
      });
      document.getElementById('panel-real').hidden = state.mode !== 'real';
      document.getElementById('panel-sim').hidden = state.mode !== 'sim';
      if (state.mode === 'sim') renderSim();
    });
  });

  // Render Regime Selector Buttons
  const regimeGrid = document.getElementById('regime-grid');
  function renderRegimeButtons() {
    const entries = Object.values(window.LEVERAGE_DATASETS);
    regimeGrid.innerHTML = entries
      .map((ds) => {
        const active = !state.customDataset && state.datasetId === ds.id ? 'is-active' : '';
        return `
          <button type="button" class="regime-btn ${active}" data-id="${ds.id}">
            <strong>${ds.indexName}</strong>
            <span>${ds.periodLabel.split('·')[0].trim()}</span>
          </button>
        `;
      })
      .join('');

    regimeGrid.querySelectorAll('.regime-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.customDataset = null;
        state.datasetId = btn.dataset.id;
        document.getElementById('csv-status').textContent = '';
        renderRegimeButtons();
        runRealBacktest();
      });
    });
  }

  // Render Series Toggle Chips
  const seriesToggles = document.getElementById('series-toggles');
  function renderSeriesToggles() {
    seriesToggles.innerHTML = SERIES_META.map((m) => {
      const on = state.visible[m.key] ? 'is-on' : '';
      return `
        <button type="button" class="series-chip ${on}" data-key="${m.key}">
          <span class="legend-dot" style="background:${getColor(m)}; margin:0;"></span>
          <span>${m.label}</span>
        </button>
      `;
    }).join('');

    seriesToggles.querySelectorAll('.series-chip').forEach((btn) => {
      btn.addEventListener('click', () => {
        const k = btn.dataset.key;
        const activeCount = Object.values(state.visible).filter(Boolean).length;
        if (state.visible[k] && activeCount <= 1) return;
        state.visible[k] = !state.visible[k];
        renderSeriesToggles();
        renderRealCharts();
      });
    });
  }

  // CSV Upload Handler
  document.getElementById('csv-file-input').addEventListener('change', (e) => {
    const file = e.target.files && e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const text = String(reader.result || '');
      const lines = text.trim().split(/\r?\n/);
      const pts = [];
      for (let i = 0; i < lines.length; i++) {
        const cols = lines[i].split(',').map((s) => s.trim());
        if (cols.length < 2) continue;
        const price = Number(cols[1].replace(/[^0-9.\-]/g, ''));
        if (!Number.isFinite(price) || price <= 0) continue;
        pts.push([cols[0], price]);
      }
      if (pts.length < 3) {
        document.getElementById('csv-status').textContent = '유효한 Date,Close 데이터가 3행 이상 필요합니다.';
        return;
      }
      const freq = pts.length > 80 ? 252 : 12;
      state.customDataset = {
        id: 'custom',
        indexName: file.name.replace(/\.csv$/i, ''),
        etfNames: { '1': '1배 기초', '2': '2배 레버리지', '3': '3배 레버리지', '-1': '인버스 (-1배)', '-2': '곱버스 (-2배)' },
        periodLabel: `${pts[0][0]} ~ ${pts[pts.length - 1][0]} · 내 CSV (${pts.length}개 구간)`,
        summary: `업로드한 ${file.name} 파일의 실제 가격 시계열(${pts.length}개 데이터 포인트)을 브라우저 로컬에서 직접 백테스트했습니다.`,
        freqPerYear: freq,
        points: pts
      };
      document.getElementById('csv-status').textContent = `불러옴: ${file.name} (${pts.length}행)`;
      renderRegimeButtons();
      runRealBacktest();
    };
    reader.readAsText(file);
  });

  // Backtest Core Engine
  function computeBacktest(dataset) {
    const pts = dataset.points;
    const freq = dataset.freqPerYear || 12;
    const dt = 1 / freq;
    const initWon = state.initCapitalMan * 10000;
    const addPerStep = (state.monthlyDcaMan * 10000) * (12 / freq);
    const years = Math.max(0.1, (pts.length - 1) / freq);

    const results = {};

    SERIES_META.forEach((meta) => {
      const L = meta.mult;
      const ter = (Math.abs(L) === 1 ? 0.002 : state.terPct / 100);
      const borrowExposure = Math.max(0, Math.abs(L) - 1);
      const stepCost = (ter + borrowExposure * (state.borrowPct / 100)) * dt;

      let value = initWon;
      let totalInvested = initWon;
      let peak = value;
      let maxDD = 0;

      const values = [value];
      const drawdowns = [0];

      for (let i = 1; i < pts.length; i++) {
        const r = (pts[i][1] - pts[i - 1][1]) / pts[i - 1][1];
        const levRet = L * r - stepCost;
        value = Math.max(0, value * (1 + levRet));
        if (addPerStep > 0) {
          value += addPerStep;
          totalInvested += addPerStep;
        }
        if (value > peak) peak = value;
        const dd = peak > 0 ? (value / peak - 1) : 0;
        if (dd < maxDD) maxDD = dd;
        values.push(value);
        drawdowns.push(dd);
      }

      const finalVal = values[values.length - 1];
      const totalRet = (finalVal / totalInvested - 1) * 100;
      const cagr = finalVal > 0 ? (Math.pow(finalVal / totalInvested, 1 / years) - 1) * 100 : -100;

      // Naive L * index return for drag comparison (lump-sum reference)
      const baseTotalRet = (pts[pts.length - 1][1] / pts[0][1] - 1) * 100;
      const naiveRet = L * baseTotalRet;
      const dragDiff = totalRet - naiveRet;

      results[meta.key] = {
        meta,
        displayName: (dataset.etfNames && dataset.etfNames[meta.key]) || meta.label,
        values,
        drawdowns,
        totalInvested,
        finalVal,
        totalRet,
        cagr,
        maxDD: maxDD * 100,
        dragDiff
      };
    });

    return {
      dataset,
      dates: pts.map((p) => p[0]),
      years,
      results
    };
  }

  function runRealBacktest() {
    const ds = state.customDataset || window.LEVERAGE_DATASETS[state.datasetId];
    state.lastBacktest = computeBacktest(ds);

    // Insight Banner
    document.getElementById('regime-insight').innerHTML =
      `<strong>${esc(ds.indexName)} (${esc(ds.periodLabel)})</strong> — ${esc(ds.summary)}`;

    // KPI Cards (1x, 2x, 3x, -2x)
    const r = state.lastBacktest.results;
    const kpiKeys = ['1', '2', '3', '-2'];
    document.getElementById('real-kpis').innerHTML = kpiKeys
      .map((k) => {
        const item = r[k];
        const cls = item.totalRet >= 0 ? 'c-good' : 'c-bad';
        return `
          <div class="kpi-box">
            <span class="kpi-label">${item.displayName}</span>
            <strong class="kpi-value ${cls}">${window.StockLabShell.fmtPct(item.totalRet)}</strong>
            <span class="kpi-note mono">${Math.round(item.finalVal / 10000).toLocaleString('ko-KR')}만 원 · MDD ${item.maxDD.toFixed(1)}%</span>
          </div>
        `;
      })
      .join('');

    // Table
    document.getElementById('real-table-body').innerHTML = SERIES_META.map((m) => {
      const item = r[m.key];
      const retCls = item.totalRet >= 0 ? 'c-good' : 'c-bad';
      const dragCls = item.dragDiff >= 0 ? 'c-good' : 'c-warn';
      const dragText = m.mult === 1 ? '기준 (0.0%p)' : `${item.dragDiff >= 0 ? '+' : ''}${item.dragDiff.toFixed(1)}%p`;
      return `
        <tr>
          <td><span class="legend-dot" style="background:${getColor(m)}"></span><strong>${item.displayName}</strong></td>
          <td class="mono">${window.StockLabShell.fmtKRW(item.finalVal)}</td>
          <td class="mono ${retCls}"><strong>${window.StockLabShell.fmtPct(item.totalRet)}</strong></td>
          <td class="mono">${window.StockLabShell.fmtPct(item.cagr)}</td>
          <td class="mono c-bad">${item.maxDD.toFixed(1)}%</td>
          <td class="mono ${dragCls}">${dragText}</td>
        </tr>
      `;
    }).join('');

    renderRealCharts();
  }

  function renderRealCharts() {
    if (!state.lastBacktest) return;
    const { dates, results } = state.lastBacktest;
    const activeSeries = SERIES_META.filter((m) => state.visible[m.key]).map((m) => results[m.key]);

    const isDark = window.StockLabShell.isDark();
    const gridColor = isDark ? 'rgba(255,255,255,0.08)' : 'rgba(15,23,42,0.08)';
    const axisColor = isDark ? '#94a3b8' : '#64748b';

    // --- 1. Equity Curve SVG ---
    const W = 780, H = 310;
    const pad = { top: 18, right: 20, bottom: 32, left: 66 };
    const plotW = W - pad.left - pad.right;
    const plotH = H - pad.top - pad.bottom;

    let allVals = [];
    activeSeries.forEach((s) => allVals.push(...s.values));
    let minV = Math.min(...allVals);
    let maxV = Math.max(...allVals);
    if (state.logScale) {
      minV = Math.max(10000, minV * 0.85);
      maxV = maxV * 1.12;
    } else {
      minV = Math.max(0, minV * 0.9);
      maxV = maxV * 1.08;
    }
    if (maxV <= minV) maxV = minV + 10000;

    const xOf = (i) => pad.left + (i / Math.max(1, dates.length - 1)) * plotW;
    const yOf = (v) => {
      if (state.logScale) {
        const lv = Math.log10(Math.max(minV, v));
        const lmin = Math.log10(minV);
        const lmax = Math.log10(maxV);
        return pad.top + (1 - (lv - lmin) / (lmax - lmin)) * plotH;
      }
      return pad.top + (1 - (v - minV) / (maxV - minV)) * plotH;
    };

    let svgParts = [];
    // Horizontal gridlines
    for (let t = 0; t <= 4; t++) {
      const frac = t / 4;
      const val = state.logScale
        ? Math.pow(10, Math.log10(minV) + frac * (Math.log10(maxV) - Math.log10(minV)))
        : minV + frac * (maxV - minV);
      const y = yOf(val);
      svgParts.push(`<line x1="${pad.left}" y1="${y}" x2="${W - pad.right}" y2="${y}" stroke="${gridColor}" stroke-width="1"/>`);
      svgParts.push(`<text x="${pad.left - 8}" y="${y + 4}" text-anchor="end" fill="${axisColor}" font-size="11" font-family="ui-monospace, Menlo, monospace">${Math.round(val / 10000).toLocaleString('ko-KR')}만</text>`);
    }

    // X-axis date ticks (5 ticks)
    const tickCount = Math.min(5, dates.length);
    for (let k = 0; k < tickCount; k++) {
      const idx = Math.round((k / Math.max(1, tickCount - 1)) * (dates.length - 1));
      const x = xOf(idx);
      svgParts.push(`<text x="${x}" y="${H - 8}" text-anchor="middle" fill="${axisColor}" font-size="11" font-family="ui-monospace, Menlo, monospace">${dates[idx]}</text>`);
    }

    // Series Paths
    activeSeries.forEach((s) => {
      const d = s.values
        .map((v, i) => `${i === 0 ? 'M' : 'L'}${xOf(i).toFixed(1)},${yOf(v).toFixed(1)}`)
        .join(' ');
      const col = getColor(s.meta);
      const strokeW = s.meta.mult === 1 ? 2.6 : 2.1;
      svgParts.push(`<path d="${d}" fill="none" stroke="${col}" stroke-width="${strokeW}" stroke-linejoin="round" stroke-linecap="round"/>`);
    });

    // Crosshair line placeholder
    svgParts.push(`<line id="eq-crosshair" x1="0" y1="${pad.top}" x2="0" y2="${H - pad.bottom}" stroke="${axisColor}" stroke-dasharray="3 3" stroke-width="1" opacity="0"/>`);
    svgParts.push(`<rect id="eq-hit" x="${pad.left}" y="${pad.top}" width="${plotW}" height="${plotH}" fill="transparent" style="cursor:crosshair;"/>`);

    const eqSvg = document.getElementById('equity-svg');
    eqSvg.innerHTML = svgParts.join('');

    // Hover Tooltip Interaction
    const hit = document.getElementById('eq-hit');
    const crosshair = document.getElementById('eq-crosshair');
    const tooltip = document.getElementById('equity-tooltip');
    const box = document.getElementById('equity-chart-box');

    hit.addEventListener('mousemove', (ev) => {
      const rect = eqSvg.getBoundingClientRect();
      const relX = ((ev.clientX - rect.left) / rect.width) * W;
      const ratio = Math.max(0, Math.min(1, (relX - pad.left) / plotW));
      const idx = Math.round(ratio * (dates.length - 1));
      const cx = xOf(idx);

      crosshair.setAttribute('x1', cx);
      crosshair.setAttribute('x2', cx);
      crosshair.setAttribute('opacity', '0.8');

      const rowsHtml = activeSeries
        .map((s) => {
          const val = s.values[idx];
          const init = s.values[0];
          const pct = (val / init - 1) * 100;
          return `<div style="display:flex; justify-content:space-between; gap:12px;">
            <span><span class="legend-dot" style="background:${getColor(s.meta)}"></span>${s.displayName}</span>
            <strong class="mono">${Math.round(val / 10000).toLocaleString('ko-KR')}만 (${pct >= 0 ? '+' : ''}${pct.toFixed(1)}%)</strong>
          </div>`;
        })
        .join('');

      tooltip.innerHTML = `<div class="mono" style="font-weight:700; margin-bottom:4px; color:var(--accent);">${dates[idx]}</div>${rowsHtml}`;
      tooltip.classList.add('is-visible');

      const boxRect = box.getBoundingClientRect();
      const leftPx = ev.clientX - boxRect.left + 14;
      const topPx = Math.max(10, ev.clientY - boxRect.top - 24);
      const maxLeft = boxRect.width - tooltip.offsetWidth - 12;
      tooltip.style.left = `${Math.min(leftPx, Math.max(10, maxLeft))}px`;
      tooltip.style.top = `${topPx}px`;
    });

    hit.addEventListener('mouseleave', () => {
      crosshair.setAttribute('opacity', '0');
      tooltip.classList.remove('is-visible');
    });

    // --- 2. Drawdown Underwater SVG ---
    const dW = 780, dH = 180;
    const dPad = { top: 14, right: 20, bottom: 28, left: 66 };
    const dPlotW = dW - dPad.left - dPad.right;
    const dPlotH = dH - dPad.top - dPad.bottom;
    const dxOf = (i) => dPad.left + (i / Math.max(1, dates.length - 1)) * dPlotW;
    const dyOf = (dd) => dPad.top + (-dd) * dPlotH; // dd is in [-1, 0]

    let ddParts = [];
    [0, -0.25, -0.5, -0.75, -1].forEach((lvl) => {
      const y = dyOf(lvl);
      ddParts.push(`<line x1="${dPad.left}" y1="${y}" x2="${dW - dPad.right}" y2="${y}" stroke="${gridColor}" stroke-width="1"/>`);
      ddParts.push(`<text x="${dPad.left - 8}" y="${y + 4}" text-anchor="end" fill="${axisColor}" font-size="11" font-family="ui-monospace, Menlo, monospace">${Math.round(lvl * 100)}%</text>`);
    });

    activeSeries.forEach((s) => {
      const d = s.drawdowns
        .map((v, i) => `${i === 0 ? 'M' : 'L'}${dxOf(i).toFixed(1)},${dyOf(v).toFixed(1)}`)
        .join(' ');
      ddParts.push(`<path d="${d}" fill="none" stroke="${getColor(s.meta)}" stroke-width="1.8" stroke-linejoin="round"/>`);
    });

    document.getElementById('dd-svg').innerHTML = ddParts.join('');
  }

  // Controls Wiring
  function bindRange(id, valId, stateKey, fmt) {
    const el = document.getElementById(id);
    const out = document.getElementById(valId);
    el.addEventListener('input', () => {
      state[stateKey] = Number(el.value);
      out.textContent = fmt(state[stateKey]);
      runRealBacktest();
    });
  }

  bindRange('init-capital', 'init-capital-val', 'initCapitalMan', (v) => `${v.toLocaleString('ko-KR')}만 원`);
  bindRange('monthly-dca', 'monthly-dca-val', 'monthlyDcaMan', (v) => `${v.toLocaleString('ko-KR')}만 원`);
  bindRange('ter-slider', 'ter-val', 'terPct', (v) => `${v.toFixed(2)}%`);
  bindRange('borrow-slider', 'borrow-val', 'borrowPct', (v) => `${v.toFixed(2)}%`);

  document.getElementById('scale-linear').addEventListener('click', () => {
    state.logScale = false;
    document.getElementById('scale-linear').classList.add('is-active');
    document.getElementById('scale-log').classList.remove('is-active');
    renderRealCharts();
  });

  document.getElementById('scale-log').addEventListener('click', () => {
    state.logScale = true;
    document.getElementById('scale-log').classList.add('is-active');
    document.getElementById('scale-linear').classList.remove('is-active');
    renderRealCharts();
  });

  // CSV Export
  document.getElementById('export-csv-btn').addEventListener('click', () => {
    if (!state.lastBacktest) return;
    const { dates, results, dataset } = state.lastBacktest;
    const header = ['Date', ...SERIES_META.map((m) => results[m.key].displayName)].join(',');
    const rows = dates.map((d, i) => [d, ...SERIES_META.map((m) => Math.round(results[m.key].values[i]))].join(','));
    const blob = new Blob([[header, ...rows].join('\n')], { type: 'text/csv;charset=utf-8' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `leverage-backtest-${dataset.id}.csv`;
    a.click();
    URL.revokeObjectURL(a.href);
  });

  // --- MODE 2: SYNTHETIC VOLATILITY DRAG SIMULATOR ---
  function mulberry32(seed) {
    let a = seed >>> 0;
    return () => {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function renderSim() {
    const years = Number(document.getElementById('sim-years').value);
    const annRet = Number(document.getElementById('sim-ret').value) / 100;
    const annVol = Number(document.getElementById('sim-vol').value) / 100;
    const annCost = Number(document.getElementById('sim-cost').value) / 100;

    document.getElementById('sim-years-val').textContent = `${years}년`;
    document.getElementById('sim-ret-val').textContent = `${Math.round(annRet * 100)}%`;
    document.getElementById('sim-vol-val').textContent = `${Math.round(annVol * 100)}%`;
    document.getElementById('sim-cost-val').textContent = `${(annCost * 100).toFixed(1)}%`;

    const steps = years * 252;
    const dt = 1 / 252;
    const rand = mulberry32(state.simSeed);

    // Generate daily log returns via Box-Muller
    const dailyRets = [];
    for (let i = 0; i < steps; i++) {
      const u1 = Math.max(1e-7, rand());
      const u2 = rand();
      const z = Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2);
      const r = Math.exp((annRet - 0.5 * annVol * annVol) * dt + annVol * Math.sqrt(dt) * z) - 1;
      dailyRets.push(r);
    }

    const paths = {};
    SERIES_META.forEach((m) => {
      let v = 100;
      const arr = [v];
      const stepCost = Math.abs(m.mult) === 1 ? 0 : (annCost * dt);
      for (let i = 0; i < steps; i++) {
        v = Math.max(0.01, v * (1 + m.mult * dailyRets[i] - stepCost));
        if (i % Math.max(1, Math.floor(steps / 180)) === 0 || i === steps - 1) arr.push(v);
      }
      paths[m.key] = arr;
    });

    document.getElementById('sim-kpis').innerHTML = ['1', '2', '3', '-2'].map((k) => {
      const m = SERIES_META.find((x) => x.key === k);
      const end = paths[k][paths[k].length - 1];
      const ret = end - 100;
      return `
        <div class="kpi-box">
          <span class="kpi-label">${m.label}</span>
          <strong class="kpi-value ${ret >= 0 ? 'c-good' : 'c-bad'}">${window.StockLabShell.fmtPct(ret)}</strong>
          <span class="kpi-note mono">초기 100 → ${end.toFixed(1)}</span>
        </div>
      `;
    }).join('');

    const W = 780, H = 320, pad = { top: 18, right: 20, bottom: 28, left: 56 };
    const pW = W - pad.left - pad.right, pH = H - pad.top - pad.bottom;
    const all = Object.values(paths).flat();
    const minV = 0, maxV = Math.max(140, Math.max(...all) * 1.08);
    const len = paths['1'].length;
    const xOf = (i) => pad.left + (i / (len - 1)) * pW;
    const yOf = (v) => pad.top + (1 - (v - minV) / (maxV - minV)) * pH;
    const isDark = window.StockLabShell.isDark();
    const gridColor = isDark ? 'rgba(255,255,255,0.08)' : 'rgba(15,23,42,0.08)';
    const axisColor = isDark ? '#94a3b8' : '#64748b';

    let parts = [];
    for (let t = 0; t <= 4; t++) {
      const v = minV + (t / 4) * (maxV - minV);
      const y = yOf(v);
      parts.push(`<line x1="${pad.left}" y1="${y}" x2="${W - pad.right}" y2="${y}" stroke="${gridColor}"/>`);
      parts.push(`<text x="${pad.left - 8}" y="${y + 4}" text-anchor="end" fill="${axisColor}" font-size="11" font-family="ui-monospace, Menlo, monospace">${Math.round(v)}</text>`);
    }
    // Baseline 100
    parts.push(`<line x1="${pad.left}" y1="${yOf(100)}" x2="${W - pad.right}" y2="${yOf(100)}" stroke="${axisColor}" stroke-dasharray="4 4" opacity="0.5"/>`);

    SERIES_META.forEach((m) => {
      const d = paths[m.key].map((v, i) => `${i === 0 ? 'M' : 'L'}${xOf(i).toFixed(1)},${yOf(v).toFixed(1)}`).join(' ');
      parts.push(`<path d="${d}" fill="none" stroke="${getColor(m)}" stroke-width="${m.mult === 1 ? 2.5 : 1.9}"/>`);
    });

    document.getElementById('sim-svg').innerHTML = parts.join('');
  }

  ['sim-years', 'sim-ret', 'sim-vol', 'sim-cost'].forEach((id) => {
    document.getElementById(id).addEventListener('input', renderSim);
  });
  document.getElementById('reroll-sim-btn').addEventListener('click', () => {
    state.simSeed = Math.floor(Math.random() * 100000);
    renderSim();
  });

  window.addEventListener('stocklab:themechange', () => {
    renderSeriesToggles();
    runRealBacktest();
    if (state.mode === 'sim') renderSim();
  });

  // Initial Render
  renderRegimeButtons();
  renderSeriesToggles();
  runRealBacktest();
})();
