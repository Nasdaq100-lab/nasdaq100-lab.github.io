(() => {
  'use strict';

  window.StockLabShell.init('globe', '글로벌 금융 3D 지구본');

  const I18N = {
    ko: {
      title: '글로벌 금융 3D 지구본',
      tf: { r1d: '일간 1D', r1w: '주간 1W', r1m: '월간 1M', r1y: '연간 1Y' },
      regions: { all: '전체', top: '상승순', asia: '아시아', europe: '유럽', americas: '미주', mea: '중동·아프리카' },
      toggles: { labels: '지수 라벨', spin: '자동 회전', arcs: '자본 아크', daynight: '주야간' },
      hint: '드래그 회전 · 휠 확대 · 클릭 상세 / 더블클릭 TradingView 차트 열기',
      baro: '글로벌 24시간 실시간 바로미터',
      links: '연계 분석 도구 바로 열기',
      lnkTerm: 'OPEN TERMINAL 열기 →',
      lnkDesk: '글로벌 라이브 데스크 →',
      lnkLev: '실제 지수 레버리지 백테스트 →',
      tvChartBtn: '📈 인터랙티브 차트',
      tvExtBtn: 'TradingView ↗',
      tvTabs: { chart: '고급 차트', tech: '기술적 분석', mini: '요약 차트' },
      tvSigTitle: 'TV 기술적 신호',
      tvSig: { STRONG_BUY: '강력 매수', BUY: '매수', NEUTRAL: '중립', SELL: '매도', STRONG_SELL: '강력 매도' },
      st: { open: '개장 중', night: '야간 파생', lunch: '점심 휴장', closed: '마감' },
      kv: { rate: '중앙은행 기준금리 (BIS)', fx: '실시간 환율', gdp: 'GDP 성장률 (WB)', cpi: 'CPI 물가 (WB)', cb: '중앙은행', local: '현지', asof: '기준', base: '기축통화', loading: '조회 중' }
    },
    en: {
      title: 'Global Finance 3D Globe',
      tf: { r1d: '1D', r1w: '1W', r1m: '1M', r1y: '1Y' },
      regions: { all: 'All', top: 'Top', asia: 'Asia', europe: 'Europe', americas: 'Americas', mea: 'MEA' },
      toggles: { labels: 'Labels', spin: 'Auto Spin', arcs: 'Flows', daynight: 'Day/Night' },
      hint: 'Drag to rotate · Scroll to zoom · Click for details / Double-click for TradingView chart',
      baro: '24/7 Global Live Barometer',
      links: 'Integrated Analytics Tools',
      lnkTerm: 'Open OPEN TERMINAL →',
      lnkDesk: 'Global Live Market Desk →',
      lnkLev: 'Real-Index Leverage Backtest →',
      tvChartBtn: '📈 Interactive Chart',
      tvExtBtn: 'TradingView ↗',
      tvTabs: { chart: 'Advanced Chart', tech: 'Technical Analysis', mini: 'Overview' },
      tvSigTitle: 'TV Tech Signal',
      tvSig: { STRONG_BUY: 'Strong Buy', BUY: 'Buy', NEUTRAL: 'Neutral', SELL: 'Sell', STRONG_SELL: 'Strong Sell' },
      st: { open: 'OPEN', night: 'NIGHT', lunch: 'LUNCH', closed: 'CLOSED' },
      kv: { rate: 'Policy Rate (BIS)', fx: 'Live FX Rate', gdp: 'GDP Growth (WB)', cpi: 'CPI Inflation (WB)', cb: 'Central Bank', local: 'Local', asof: 'As of', base: 'Reserve Currency', loading: 'Loading' }
    },
    zh: {
      title: '全球金融 3D 地球仪',
      tf: { r1d: '日涨跌', r1w: '周涨跌', r1m: '月涨跌', r1y: '年涨跌' },
      regions: { all: '全部', top: '涨幅榜', asia: '亚太', europe: '欧洲', americas: '美洲', mea: '中东非洲' },
      toggles: { labels: '指数标签', spin: '自动旋转', arcs: '资金流', daynight: '昼夜阴影' },
      hint: '拖动旋转 · 滚轮缩放 · 单击详情 / 双击打开 TradingView 图表',
      baro: '全球 24 小时实时风向标',
      links: '联动分析工具',
      lnkTerm: '打开 OPEN TERMINAL →',
      lnkDesk: '全球实时行情台 →',
      lnkLev: '真实指数杠杆回测 →',
      tvChartBtn: '📈 交互式图表',
      tvExtBtn: 'TradingView ↗',
      tvTabs: { chart: '高级图表', tech: '技术分析', mini: '概览图表' },
      tvSigTitle: 'TV 技术评级',
      tvSig: { STRONG_BUY: '强力买入', BUY: '买入', NEUTRAL: '中立', SELL: '卖出', STRONG_SELL: '强力卖出' },
      st: { open: '交易中', night: '夜盘', lunch: '午间休市', closed: '休市' },
      kv: { rate: '央行基准利率 (BIS)', fx: '实时汇率', gdp: 'GDP 增速 (WB)', cpi: 'CPI 通胀 (WB)', cb: '中央银行', local: '当地', asof: '截至', base: '储备货币', loading: '加载中' }
    }
  };

  const ARCS = [
    ['USA', 'GBR'], ['GBR', 'DEU'], ['DEU', 'JPN'], ['JPN', 'KOR'],
    ['KOR', 'HKG'], ['HKG', 'SGP'], ['SGP', 'AUS'], ['USA', 'KOR'],
    ['USA', 'JPN'], ['SGP', 'IND'], ['USA', 'BRA'], ['GBR', 'CHE'],
    ['DEU', 'SAU'], ['GBR', 'ZAF']
  ];

  // Priority hubs always shown as floating labels even when zoomed out
  const PRIORITY_ISOS = new Set(['USA', 'KOR', 'JPN', 'CHN', 'HKG', 'IND', 'AUS', 'GBR', 'DEU', 'FRA', 'CHE', 'CAN', 'BRA', 'SAU', 'ZAF', 'SGP', 'TWN']);
  const TF_SCALE = { r1d: 2.5, r1w: 5, r1m: 10, r1y: 30 };

  let savedLang = 'ko';
  try { savedLang = localStorage.getItem('stocklab-lang') || 'ko'; } catch (e) {}
  if (!I18N[savedLang]) savedLang = 'ko';

  const state = {
    lang: savedLang,
    selectedIso: 'KOR',
    tf: 'r1d',
    region: 'all',
    showLabels: true,
    autoSpin: true,
    showArcs: true,
    showDayNight: true,
    rotLon: -127.8 * Math.PI / 180,
    rotLat: 24 * Math.PI / 180,
    targetLon: null,
    targetLat: null,
    zoom: 1,
    dragging: false,
    lastX: 0,
    lastY: 0,
    worldCountries: [],
    markets: {},
    hubList: [],
    fxRates: {},
    macro: {},
    projectedHubs: []
  };

  const t = () => I18N[state.lang] || I18N.ko;
  const countryName = (m) => m[state.lang] || m.ko || m.en || m.iso;

  function applyStaticI18n() {
    const tr = t();
    document.getElementById('ui-title').textContent = tr.title;
    document.getElementById('tf-1d').textContent = tr.tf.r1d;
    document.getElementById('tf-1w').textContent = tr.tf.r1w;
    document.getElementById('tf-1m').textContent = tr.tf.r1m;
    document.getElementById('tf-1y').textContent = tr.tf.r1y;
    document.getElementById('rf-all').textContent = `${tr.regions.all} ${state.hubList.length || 42}`;
    document.getElementById('rf-top').textContent = tr.regions.top;
    document.getElementById('rf-asia').textContent = tr.regions.asia;
    document.getElementById('rf-europe').textContent = tr.regions.europe;
    document.getElementById('rf-americas').textContent = tr.regions.americas;
    document.getElementById('rf-mea').textContent = tr.regions.mea;
    document.getElementById('toggle-labels').textContent = tr.toggles.labels;
    document.getElementById('toggle-spin').textContent = tr.toggles.spin;
    document.getElementById('toggle-arcs').textContent = tr.toggles.arcs;
    document.getElementById('toggle-daynight').textContent = tr.toggles.daynight;
    document.getElementById('ui-hint').textContent = tr.hint;
    document.getElementById('ui-baro-title').textContent = tr.baro;
    document.getElementById('ui-links-title').textContent = tr.links;
    document.getElementById('lnk-term').textContent = tr.lnkTerm;
    document.getElementById('lnk-desk').textContent = tr.lnkDesk;
    document.getElementById('lnk-lev').textContent = tr.lnkLev;
    document.getElementById('tv-tab-chart').textContent = tr.tvTabs.chart;
    document.getElementById('tv-tab-tech').textContent = tr.tvTabs.tech;
    document.getElementById('tv-tab-mini').textContent = tr.tvTabs.mini;
    document.querySelectorAll('#lang-switch .lg-btn').forEach((b) => b.classList.toggle('is-active', b.dataset.lang === state.lang));
  }

  function getHeatColor(val, tf) {
    if (val === null || val === undefined || !Number.isFinite(val)) {
      return { fill: 'rgba(28, 52, 84, 0.72)', stroke: 'rgba(148, 163, 184, 0.30)' };
    }
    const cap = TF_SCALE[tf] || 5;
    const norm = Math.max(-1, Math.min(1, val / cap));
    if (norm >= 0) {
      const a = 0.34 + norm * 0.56;
      const g = Math.round(145 + norm * 65);
      const b = Math.round(115 - norm * 35);
      return { fill: `rgba(16, ${g}, ${b}, ${a.toFixed(2)})`, stroke: 'rgba(110, 231, 183, 0.78)' };
    }
    const intensity = -norm;
    const a = 0.34 + intensity * 0.56;
    const r = Math.round(195 + intensity * 45);
    const g = Math.round(75 - intensity * 40);
    return { fill: `rgba(${r}, ${g}, 72, ${a.toFixed(2)})`, stroke: 'rgba(252, 165, 165, 0.78)' };
  }

  function getHubStatus(hub, now) {
    try {
      const parts = new Intl.DateTimeFormat('en-US', {
        timeZone: hub.tz, weekday: 'short', hour: '2-digit', minute: '2-digit', hour12: false
      }).formatToParts(now);
      const map = Object.fromEntries(parts.map((p) => [p.type, p.value]));
      const wk = map.weekday;
      const mins = Number(map.hour) * 60 + Number(map.minute);
      const isWeekend = wk === 'Sat' || wk === 'Sun';
      const toM = ([h, m]) => h * 60 + m;

      let code = 'closed';
      if (!isWeekend && hub.open && hub.close) {
        if (mins >= toM(hub.open) && mins < toM(hub.close)) {
          if (hub.lunch && mins >= toM(hub.lunch[0]) && mins < toM(hub.lunch[1])) code = 'lunch';
          else code = 'open';
        } else if (hub.night && (mins >= toM(hub.night[0]) || mins < toM(hub.night[1]))) {
          code = 'night';
        }
      }
      return { code, label: t().st[code], localTime: `${map.hour}:${map.minute}`, weekday: wk };
    } catch {
      return { code: 'closed', label: t().st.closed, localTime: '--:--', weekday: '' };
    }
  }

  function flyToHub(hub) {
    state.selectedIso = hub.iso;
    state.autoSpin = false;
    document.getElementById('toggle-spin').classList.remove('is-on');
    state.targetLon = (-hub.lon) * Math.PI / 180;
    state.targetLat = (hub.lat * 0.72) * Math.PI / 180;
    renderHubList();
    renderDetail();
  }

  function fmtRet(v) {
    if (v === null || v === undefined || !Number.isFinite(v)) return '--';
    return `${v >= 0 ? '+' : ''}${v.toFixed(2)}%`;
  }

  function renderHubList() {
    const now = new Date();
    let list = state.hubList.filter((h) => {
      if (state.region === 'all' || state.region === 'top') return true;
      return h.region === state.region;
    });
    if (state.region === 'top') {
      list = [...list].sort((a, b) => (b[state.tf] ?? -999) - (a[state.tf] ?? -999));
    }

    const wrap = document.getElementById('hub-list');
    wrap.innerHTML = list.map((h) => {
      const val = h[state.tf];
      const st = getHubStatus(h, now);
      const active = h.iso === state.selectedIso ? 'is-active' : '';
      const retCls = val > 0 ? 'c-good' : val < 0 ? 'c-bad' : '';
      return `
        <button type="button" class="hub-item ${active}" data-iso="${h.iso}">
          <div>
            <strong>${countryName(h)} · ${h.label}</strong>
            <small class="mono">${h.price ? h.price.toLocaleString('en-US') : st.localTime} · ${st.label}</small>
          </div>
          <span class="mono ${retCls}" style="font-size:12.5px; font-weight:800;">${fmtRet(val)}</span>
        </button>
      `;
    }).join('');

    wrap.querySelectorAll('.hub-item').forEach((btn) => {
      btn.addEventListener('click', () => {
        const hub = state.markets[btn.dataset.iso];
        if (hub) flyToHub(hub);
      });
    });
  }

  function renderDetail() {
    const hub = state.markets[state.selectedIso] || state.hubList[0];
    if (!hub) return;
    const tr = t();
    const st = getHubStatus(hub, new Date());
    const fxVal = hub.curr === 'USD'
      ? `1.0000 (${tr.kv.base})`
      : (state.fxRates[hub.curr] ? `${Number(state.fxRates[hub.curr]).toLocaleString('en-US', { maximumFractionDigits: 2 })} ${hub.curr}/$` : tr.kv.loading);
    const wb = state.macro[hub.iso] || {};
    const gdpStr = wb.gdp != null ? `${wb.gdp >= 0 ? '+' : ''}${Number(wb.gdp).toFixed(2)}%` : tr.kv.loading;
    const cpiStr = wb.cpi != null ? `${Number(wb.cpi).toFixed(2)}%` : tr.kv.loading;
    const polStr = hub.policyRate != null ? `${hub.policyRate.toFixed(2)}%` : '-';

    const tfDefs = [['r1d', '1D'], ['r1w', '1W'], ['r1m', '1M'], ['r1y', '1Y']];
    const retGrid = tfDefs.map(([k, lbl]) => {
      const v = hub[k];
      const cls = v > 0 ? 'c-good' : v < 0 ? 'c-bad' : '';
      const cur = state.tf === k ? 'is-cur' : '';
      return `<div class="ret-pill ${cur}"><span>${lbl}</span><strong class="mono ${cls}">${fmtRet(v)}</strong></div>`;
    }).join('');

    const tvSym = hub.tv || hub.symbol;
    const tvUrl = `https://www.tradingview.com/chart/?symbol=${encodeURIComponent(tvSym)}`;
    const sigHtml = hub.tvSignal
      ? `<div class="tv-signal-row">
           <span>${tr.tvSigTitle} <strong class="mono">${hub.tvRsi != null ? `· RSI ${hub.tvRsi}` : ''}</strong></span>
           <span class="tv-sig-badge ${hub.tvSignal}">${tr.tvSig[hub.tvSignal] || hub.tvSignal}</span>
         </div>`
      : '';

    document.getElementById('hub-detail-card').innerHTML = `
      <div class="detail-city-head">
        <div>
          <span class="rail-kicker mono">${hub.exch} · ${tvSym}</span>
          <h2>${countryName(hub)}</h2>
        </div>
        <span class="st-dot ${st.code}">${st.label}</span>
      </div>
      <div style="display:flex; justify-content:space-between; align-items:baseline; margin-bottom:6px;">
        <strong class="mono" style="font-size:22px; color:var(--accent);">${hub.price ? hub.price.toLocaleString('en-US') : '--'}</strong>
        <span class="mono" style="font-size:11px; color:var(--text-muted);">${hub.label} · ${tr.kv.asof} ${hub.asOf || '-'}</span>
      </div>
      <div class="ret-4grid">${retGrid}</div>
      ${sigHtml}
      <div class="detail-meta-grid">
        <div class="detail-kv"><span>${tr.kv.rate}</span><strong class="mono c-accent">${polStr}</strong></div>
        <div class="detail-kv"><span>${tr.kv.fx} (${hub.curr})</span><strong class="mono">${fxVal}</strong></div>
        <div class="detail-kv"><span>${tr.kv.gdp}</span><strong class="mono">${gdpStr}</strong></div>
        <div class="detail-kv"><span>${tr.kv.cpi}</span><strong class="mono">${cpiStr}</strong></div>
      </div>
      <div style="font-size:12px; color:var(--text-muted);">${tr.kv.cb}: <strong>${hub.cb}</strong> · ${tr.kv.local} ${st.localTime} (${st.weekday})</div>
      <div class="detail-tv-actions">
        <button type="button" class="btn btn-primary btn-sm" id="btn-open-tv-chart">${tr.tvChartBtn}</button>
        <a class="btn btn-secondary btn-sm" href="${tvUrl}" target="_blank" rel="noopener noreferrer">${tr.tvExtBtn}</a>
      </div>
    `;

    const openBtn = document.getElementById('btn-open-tv-chart');
    if (openBtn) openBtn.addEventListener('click', () => openTvModal(hub, 'chart'));
  }

  // --- TradingView Interactive Chart & Technical Analysis Modal ---
  let activeTvHub = null;
  let activeTvTab = 'chart';
  const tvModal = document.getElementById('tv-modal');
  const tvStage = document.getElementById('tv-modal-stage');

  function tvLocale() {
    if (state.lang === 'en') return 'en';
    if (state.lang === 'zh') return 'zh_CN';
    return 'kr';
  }

  function renderTvStage() {
    if (!activeTvHub) return;
    const tvSym = activeTvHub.tv || activeTvHub.symbol;
    const theme = document.documentElement.getAttribute('data-theme') === 'light' ? 'light' : 'dark';
    const loc = tvLocale();
    let src = '';
    if (activeTvTab === 'chart') {
      src = `https://s.tradingview.com/widgetembed/?symbol=${encodeURIComponent(tvSym)}&interval=D&hidesidetoolbar=0&symboledit=1&saveimage=0&theme=${theme}&style=1&timezone=Asia%2FSeoul&locale=${loc}`;
    } else if (activeTvTab === 'tech') {
      const cfg = encodeURIComponent(JSON.stringify({ interval: '1D', width: '100%', isTransparent: false, height: '100%', symbol: tvSym, showIntervalTabs: true, displayMode: 'single', locale: loc, colorTheme: theme }));
      src = `https://s.tradingview.com/embed-widget/technical-analysis/?locale=${loc}#${cfg}`;
    } else {
      const cfg = encodeURIComponent(JSON.stringify({ symbol: tvSym, width: '100%', height: '100%', locale: loc, dateRange: '12M', colorTheme: theme, isTransparent: false, autosize: true }));
      src = `https://s.tradingview.com/embed-widget/mini-symbol-overview/?locale=${loc}#${cfg}`;
    }
    tvStage.innerHTML = `<iframe title="${tvSym} ${activeTvTab}" src="${src}" sandbox="allow-scripts allow-same-origin allow-popups" referrerpolicy="no-referrer" allowtransparency="true"></iframe>`;
  }

  function openTvModal(hub, tab) {
    activeTvHub = hub;
    activeTvTab = tab || 'chart';
    const tvSym = hub.tv || hub.symbol;
    document.getElementById('tv-modal-sym').textContent = `${hub.exch} · ${tvSym}`;
    document.getElementById('tv-modal-title').textContent = `${countryName(hub)} · ${hub.label}`;
    document.getElementById('tv-modal-ext').href = `https://www.tradingview.com/chart/?symbol=${encodeURIComponent(tvSym)}`;
    document.querySelectorAll('.tv-tab').forEach((b) => b.classList.toggle('is-active', b.dataset.tvtab === activeTvTab));
    tvModal.hidden = false;
    renderTvStage();
  }

  function closeTvModal() {
    tvModal.hidden = true;
    tvStage.innerHTML = '';
  }

  document.getElementById('tv-modal-close').addEventListener('click', closeTvModal);
  tvModal.addEventListener('click', (e) => { if (e.target === tvModal) closeTvModal(); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !tvModal.hidden) closeTvModal(); });
  document.querySelectorAll('.tv-tab').forEach((btn) => {
    btn.addEventListener('click', () => {
      activeTvTab = btn.dataset.tvtab;
      document.querySelectorAll('.tv-tab').forEach((b) => b.classList.toggle('is-active', b === btn));
      renderTvStage();
    });
  });

  async function loadLiveFeeds() {
    try {
      const r = await fetch('https://api.frankfurter.app/latest?from=USD&to=KRW,JPY,EUR,GBP,CNY,AUD,CHF,SGD,HKD,INR,CAD,BRL,MXN,NZD,IDR,MYR,THB,PHP,SEK,NOK,DKK,PLN,TRY,ILS,ZAR');
      if (r.ok) {
        const d = await r.json();
        if (d.rates) {
          state.fxRates = d.rates;
          document.getElementById('g-krw').textContent = `${Number(d.rates.KRW).toLocaleString('en-US', { maximumFractionDigits: 1 })}`;
          document.getElementById('g-jpy').textContent = `${Number(d.rates.JPY).toFixed(2)}`;
          document.getElementById('g-eur').textContent = (1 / Number(d.rates.EUR)).toFixed(4);
          renderDetail();
        }
      }
    } catch (e) {}

    const pairs = [['EWYUSDT', 'g-ewy', 2], ['BTCUSDT', 'g-btc', 0], ['PAXGUSDT', 'g-gold', 1]];
    await Promise.all(pairs.map(async ([sym, id, dec]) => {
      try {
        const r = await fetch(`https://api.bybit.com/v5/market/tickers?category=linear&symbol=${sym}`);
        if (!r.ok) return;
        const j = await r.json();
        const row = j?.result?.list?.[0];
        if (!row) return;
        const px = Number(row.lastPrice);
        const pct = Number(row.price24hPcnt) * 100;
        const el = document.getElementById(id);
        el.textContent = `$${px.toLocaleString('en-US', { minimumFractionDigits: dec, maximumFractionDigits: dec })} (${pct >= 0 ? '+' : ''}${pct.toFixed(1)}%)`;
        el.style.color = pct >= 0 ? 'var(--good)' : 'var(--bad)';
      } catch (e) {}
    }));
  }

  async function loadAllData() {
    try {
      const [geoRes, mktRes] = await Promise.all([
        fetch('./world-110m.json'),
        fetch('./market-data.json')
      ]);
      if (geoRes.ok) {
        const gj = await geoRes.json();
        state.worldCountries = gj.countries || [];
      }
      if (mktRes.ok) {
        const md = await mktRes.json();
        state.markets = md.countries || {};
        state.hubList = Object.values(state.markets);
        if (md.updatedDate) {
          document.getElementById('data-asof').textContent = `TV · YAHOO · BIS · ${md.okCount}/${md.totalCount} · ${md.updatedDate}`;
        }
        applyStaticI18n();
        renderHubList();
        renderDetail();
      }
    } catch (e) {}

    await loadLiveFeeds();

    // Live World Bank Macro for all tracked countries
    try {
      const isos = state.hubList.map((h) => h.iso).filter((c) => c !== 'TWN').join(';');
      const [gRes, cRes] = await Promise.all([
        fetch(`https://api.worldbank.org/v2/country/${isos}/indicator/NY.GDP.MKTP.KD.ZG?format=json&mrv=1&per_page=100`),
        fetch(`https://api.worldbank.org/v2/country/${isos}/indicator/FP.CPI.TOTL.ZG?format=json&mrv=1&per_page=100`)
      ]);
      if (gRes.ok && cRes.ok) {
        const [, gRows] = await gRes.json();
        const [, cRows] = await cRes.json();
        (gRows || []).forEach((r) => {
          state.macro[r.countryiso3code] = state.macro[r.countryiso3code] || {};
          state.macro[r.countryiso3code].gdp = r.value;
        });
        (cRows || []).forEach((r) => {
          state.macro[r.countryiso3code] = state.macro[r.countryiso3code] || {};
          state.macro[r.countryiso3code].cpi = r.value;
        });
        renderDetail();
      }
    } catch (e) {}
  }

  // --- 3D Canvas Earth Renderer ---
  const canvas = document.getElementById('globe-canvas');
  const ctx = canvas.getContext('2d');

  function resize() {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const rect = canvas.parentElement.getBoundingClientRect();
    canvas.width = Math.max(300, Math.floor(rect.width * dpr));
    canvas.height = Math.max(400, Math.floor(rect.height * dpr));
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  window.addEventListener('resize', resize);
  resize();

  function project(latDeg, lonDeg, cx, cy, R) {
    const lat = latDeg * Math.PI / 180;
    const lon = lonDeg * Math.PI / 180 + state.rotLon;
    const cosLat = Math.cos(lat);
    const x0 = cosLat * Math.sin(lon);
    const y0 = Math.sin(lat);
    const z0 = cosLat * Math.cos(lon);
    const cosT = Math.cos(state.rotLat), sinT = Math.sin(state.rotLat);
    const y1 = y0 * cosT - z0 * sinT;
    const z1 = y0 * sinT + z0 * cosT;
    return { x: cx + x0 * R, y: cy - y1 * R, z: z1, visible: z1 > 0 };
  }

  function getSunVector(now) {
    const utcH = now.getUTCHours() + now.getUTCMinutes() / 60;
    const sunLon = (12 - utcH) * 15 * Math.PI / 180;
    const dayOfYear = Math.floor((now - new Date(now.getUTCFullYear(), 0, 0)) / 86400000);
    const sunLat = -23.44 * Math.cos(2 * Math.PI * (dayOfYear + 10) / 365) * Math.PI / 180;
    return {
      x: Math.cos(sunLat) * Math.sin(sunLon + state.rotLon),
      y: Math.sin(sunLat),
      z: Math.cos(sunLat) * Math.cos(sunLon + state.rotLon)
    };
  }

  let pulseT = 0;

  function drawFrame() {
    pulseT += 0.02;
    if (state.targetLon !== null && state.targetLat !== null) {
      let dLon = state.targetLon - state.rotLon;
      while (dLon > Math.PI) dLon -= 2 * Math.PI;
      while (dLon < -Math.PI) dLon += 2 * Math.PI;
      state.rotLon += dLon * 0.1;
      state.rotLat += (state.targetLat - state.rotLat) * 0.1;
      if (Math.abs(dLon) < 0.004 && Math.abs(state.targetLat - state.rotLat) < 0.004) {
        state.targetLon = null;
        state.targetLat = null;
      }
    } else if (state.autoSpin && !state.dragging) {
      state.rotLon -= 0.0014;
    }

    const w = canvas.parentElement.clientWidth;
    const h = canvas.parentElement.clientHeight;
    const cx = w / 2, cy = h / 2;
    const R = Math.min(w, h) * 0.40 * state.zoom;

    ctx.clearRect(0, 0, w, h);

    // Atmosphere
    const glow = ctx.createRadialGradient(cx, cy, R * 0.9, cx, cy, R * 1.18);
    glow.addColorStop(0, 'rgba(56, 189, 248, 0.28)');
    glow.addColorStop(1, 'rgba(56, 189, 248, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(cx, cy, R * 1.18, 0, Math.PI * 2);
    ctx.fill();

    // Ocean
    const ocean = ctx.createRadialGradient(cx - R * 0.28, cy - R * 0.28, R * 0.08, cx, cy, R);
    ocean.addColorStop(0, '#133763');
    ocean.addColorStop(0.55, '#0b2242');
    ocean.addColorStop(1, '#051022');
    ctx.fillStyle = ocean;
    ctx.beginPath();
    ctx.arc(cx, cy, R, 0, Math.PI * 2);
    ctx.fill();

    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, R, 0, Math.PI * 2);
    ctx.clip();

    // Graticule
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.11)';
    ctx.lineWidth = 0.7;
    for (let lat = -60; lat <= 60; lat += 30) {
      ctx.beginPath();
      let st = false;
      for (let lon = -180; lon <= 180; lon += 6) {
        const p = project(lat, lon, cx, cy, R);
        if (p.visible) { if (!st) { ctx.moveTo(p.x, p.y); st = true; } else ctx.lineTo(p.x, p.y); }
        else st = false;
      }
      ctx.stroke();
    }
    for (let lon = -180; lon < 180; lon += 30) {
      ctx.beginPath();
      let st = false;
      for (let lat = -84; lat <= 84; lat += 6) {
        const p = project(lat, lon, cx, cy, R);
        if (p.visible) { if (!st) { ctx.moveTo(p.x, p.y); st = true; } else ctx.lineTo(p.x, p.y); }
        else st = false;
      }
      ctx.stroke();
    }

    // 176 Real Country Polygons (42 colored with live heatmap!)
    for (let cIdx = 0; cIdx < state.worldCountries.length; cIdx++) {
      const c = state.worldCountries[cIdx];
      const m = state.markets[c.iso];
      const val = m ? m[state.tf] : null;
      const isSel = c.iso === state.selectedIso;
      const style = getHeatColor(val, state.tf);

      ctx.fillStyle = style.fill;
      ctx.strokeStyle = isSel ? '#f59e0b' : style.stroke;
      ctx.lineWidth = isSel ? 1.8 : 0.7;

      for (let pIdx = 0; pIdx < c.polys.length; pIdx++) {
        const ring = c.polys[pIdx];
        ctx.beginPath();
        let visCount = 0;
        for (let i = 0; i < ring.length; i++) {
          const pt = project(ring[i][1], ring[i][0], cx, cy, R);
          if (pt.visible) visCount++;
          if (i === 0) ctx.moveTo(pt.x, pt.y);
          else ctx.lineTo(pt.x, pt.y);
        }
        if (visCount >= 2) {
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
        }
      }
    }

    // Day/Night Terminator
    if (state.showDayNight) {
      const sun = getSunVector(new Date());
      const shadeGrad = ctx.createRadialGradient(cx + sun.x * R * 0.75, cy - sun.y * R * 0.75, R * 0.25, cx, cy, R * 1.12);
      shadeGrad.addColorStop(0, 'rgba(255, 250, 230, 0.08)');
      shadeGrad.addColorStop(0.6, 'rgba(0, 0, 0, 0)');
      shadeGrad.addColorStop(1, 'rgba(2, 6, 15, 0.44)');
      ctx.fillStyle = shadeGrad;
      ctx.fillRect(cx - R, cy - R, R * 2, R * 2);
    }

    // Capital Flow Arcs
    if (state.showArcs) {
      ARCS.forEach(([isoA, isoB], idx) => {
        const a = state.markets[isoA];
        const b = state.markets[isoB];
        if (!a || !b) return;
        const pA = project(a.lat, a.lon, cx, cy, R);
        const pB = project(b.lat, b.lon, cx, cy, R);
        if (!pA.visible && !pB.visible) return;
        const pM = project((a.lat + b.lat) / 2, (a.lon + b.lon) / 2, cx, cy, R * 1.14);

        ctx.strokeStyle = 'rgba(125, 211, 252, 0.25)';
        ctx.lineWidth = 1.05;
        ctx.beginPath();
        ctx.moveTo(pA.x, pA.y);
        ctx.quadraticCurveTo(pM.x, pM.y, pB.x, pB.y);
        ctx.stroke();

        const u = (pulseT * 0.22 + idx * 0.17) % 1;
        const px = (1 - u) * (1 - u) * pA.x + 2 * (1 - u) * u * pM.x + u * u * pB.x;
        const py = (1 - u) * (1 - u) * pA.y + 2 * (1 - u) * u * pM.y + u * u * pB.y;
        ctx.fillStyle = '#7dd3fc';
        ctx.beginPath();
        ctx.arc(px, py, 2, 0, Math.PI * 2);
        ctx.fill();
      });
    }

    ctx.restore();

    ctx.strokeStyle = 'rgba(125, 211, 252, 0.42)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.arc(cx, cy, R, 0, Math.PI * 2);
    ctx.stroke();

    // Floating Country Index Badges (collision-avoided + zoom-responsive)
    state.projectedHubs = [];
    const placedBoxes = [];

    const orderedHubs = [...state.hubList].sort((a, b) => {
      if (a.iso === state.selectedIso) return -1;
      if (b.iso === state.selectedIso) return 1;
      return (PRIORITY_ISOS.has(b.iso) ? 1 : 0) - (PRIORITY_ISOS.has(a.iso) ? 1 : 0);
    });

    orderedHubs.forEach((hub) => {
      const p = project(hub.lat, hub.lon, cx, cy, R);
      if (!p.visible || p.z < 0.12) return;
      const val = hub[state.tf];
      const isSel = hub.iso === state.selectedIso;
      const dotCol = isSel ? '#f59e0b' : (val > 0 ? '#34d399' : val < 0 ? '#f87171' : '#94a3b8');

      state.projectedHubs.push({ hub, x: p.x, y: p.y });

      ctx.fillStyle = dotCol;
      ctx.beginPath();
      ctx.arc(p.x, p.y, isSel ? 4.8 : 3.2, 0, Math.PI * 2);
      ctx.fill();

      if (!state.showLabels) return;
      if (!isSel && !PRIORITY_ISOS.has(hub.iso) && state.zoom < 1.18) return;

      const retText = val != null ? `${val >= 0 ? '+' : ''}${val.toFixed(1)}%` : '';
      const text = `${hub.label} ${retText}`.trim();
      ctx.font = `${isSel ? '700 11px' : '600 10px'} ui-monospace, Menlo, sans-serif`;
      const tw = ctx.measureText(text).width;
      const bx = p.x - tw / 2 - 5;
      const by = p.y - 23;
      const bw = tw + 10;
      const bh = 17;

      const overlaps = !isSel && placedBoxes.some((b) => !(bx + bw < b.x || bx > b.x + b.w || by + bh < b.y || by > b.y + b.h));
      if (overlaps) return;
      placedBoxes.push({ x: bx - 2, y: by - 2, w: bw + 4, h: bh + 4 });

      ctx.fillStyle = isSel ? 'rgba(245, 158, 11, 0.94)' : 'rgba(9, 13, 18, 0.82)';
      ctx.strokeStyle = isSel ? '#fef3c7' : dotCol;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.roundRect(bx, by, bw, bh, 5);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = isSel ? '#090d12' : (val > 0 ? '#6ee7b7' : val < 0 ? '#fca5a5' : '#e2e8f0');
      ctx.fillText(text, bx + 5, by + 12);
    });

    requestAnimationFrame(drawFrame);
  }

  // Pointer Drag & Hit-Test
  let downX = 0, downY = 0;
  canvas.addEventListener('pointerdown', (e) => {
    state.dragging = true;
    state.targetLon = null;
    state.targetLat = null;
    downX = state.lastX = e.clientX;
    downY = state.lastY = e.clientY;
    canvas.setPointerCapture(e.pointerId);
  });

  canvas.addEventListener('pointermove', (e) => {
    if (!state.dragging) return;
    const dx = e.clientX - state.lastX;
    const dy = e.clientY - state.lastY;
    state.rotLon += dx * 0.007;
    state.rotLat = Math.max(-1.15, Math.min(1.15, state.rotLat + dy * 0.007));
    state.lastX = e.clientX;
    state.lastY = e.clientY;
  });

  canvas.addEventListener('pointerup', (e) => {
    state.dragging = false;
    const moved = Math.hypot(e.clientX - downX, e.clientY - downY);
    if (moved < 6) {
      const rect = canvas.getBoundingClientRect();
      const mx = e.clientX - rect.left;
      const my = e.clientY - rect.top;
      let hit = null, bestD = 26;
      state.projectedHubs.forEach((ph) => {
        const d = Math.min(Math.hypot(ph.x - mx, ph.y - my), Math.hypot(ph.x - mx, (ph.y - 14) - my));
        if (d < bestD) { bestD = d; hit = ph.hub; }
      });
      if (hit) flyToHub(hit);
    }
  });

  canvas.addEventListener('dblclick', (e) => {
    const rect = canvas.getBoundingClientRect();
    const mx = e.clientX - rect.left;
    const my = e.clientY - rect.top;
    let hit = null, bestD = 32;
    state.projectedHubs.forEach((ph) => {
      const d = Math.min(Math.hypot(ph.x - mx, ph.y - my), Math.hypot(ph.x - mx, (ph.y - 14) - my));
      if (d < bestD) { bestD = d; hit = ph.hub; }
    });
    if (hit) {
      flyToHub(hit);
      openTvModal(hit, 'chart');
    }
  });

  canvas.addEventListener('wheel', (e) => {
    e.preventDefault();
    state.zoom = Math.max(0.75, Math.min(2.1, state.zoom - e.deltaY * 0.0008));
  }, { passive: false });

  // Language Switcher (KO / EN / ZH)
  document.querySelectorAll('#lang-switch .lg-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.lang = btn.dataset.lang;
      try { localStorage.setItem('stocklab-lang', state.lang); } catch (e) {}
      applyStaticI18n();
      renderHubList();
      renderDetail();
    });
  });

  // Timeframe Switcher
  document.querySelectorAll('#tf-bar .tf-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.tf = btn.dataset.tf;
      document.querySelectorAll('#tf-bar .tf-btn').forEach((b) => b.classList.toggle('is-active', b === btn));
      const cap = TF_SCALE[state.tf];
      document.getElementById('leg-min').textContent = `-${cap}%`;
      document.getElementById('leg-max').textContent = `+${cap}%`;
      renderHubList();
      renderDetail();
    });
  });

  // Toggles & Filters
  document.getElementById('toggle-labels').addEventListener('click', (e) => { state.showLabels = !state.showLabels; e.currentTarget.classList.toggle('is-on', state.showLabels); });
  document.getElementById('toggle-spin').addEventListener('click', (e) => { state.autoSpin = !state.autoSpin; e.currentTarget.classList.toggle('is-on', state.autoSpin); });
  document.getElementById('toggle-arcs').addEventListener('click', (e) => { state.showArcs = !state.showArcs; e.currentTarget.classList.toggle('is-on', state.showArcs); });
  document.getElementById('toggle-daynight').addEventListener('click', (e) => { state.showDayNight = !state.showDayNight; e.currentTarget.classList.toggle('is-on', state.showDayNight); });
  document.getElementById('btn-live-refresh').addEventListener('click', loadLiveFeeds);

  document.querySelectorAll('#region-filters .rf-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.region = btn.dataset.region;
      document.querySelectorAll('#region-filters .rf-btn').forEach((b) => b.classList.toggle('is-active', b === btn));
      renderHubList();
    });
  });

  function tickClock() {
    const now = new Date();
    const utc = new Intl.DateTimeFormat('en-GB', { timeZone: 'UTC', hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false }).format(now);
    const kst = new Intl.DateTimeFormat('ko-KR', { timeZone: 'Asia/Seoul', hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false }).format(now);
    document.getElementById('stage-clock').textContent = `UTC ${utc} · KST ${kst}`;
  }

  applyStaticI18n();
  tickClock();
  setInterval(tickClock, 1000);
  setInterval(loadLiveFeeds, 60000);
  setInterval(() => { renderHubList(); renderDetail(); }, 30000);
  loadAllData();
  requestAnimationFrame(drawFrame);
})();
