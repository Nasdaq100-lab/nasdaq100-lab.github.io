(() => {
  'use strict';

  window.StockLabShell.init('globe', '글로벌 금융 3D 지구본');

  const HUBS = [
    { iso: 'KOR', id: 'seoul', name: '서울', country: '대한민국', region: 'asia', lat: 37.56, lon: 126.97, tz: 'Asia/Seoul', exch: 'KRX', idx: 'KOSPI', cb: '한국은행 (BOK)', curr: 'KRW', open: [9, 0], close: [15, 30], night: [[18, 0], [5, 0]] },
    { iso: 'USA', id: 'newyork', name: '뉴욕', country: '미국', region: 'americas', lat: 39.8, lon: -98.5, tz: 'America/New_York', exch: 'NYSE · NASDAQ', idx: 'S&P 500', cb: '미국 연준 (Fed)', curr: 'USD', open: [9, 30], close: [16, 0] },
    { iso: 'JPN', id: 'tokyo', name: '도쿄', country: '일본', region: 'asia', lat: 36.2, lon: 138.25, tz: 'Asia/Tokyo', exch: 'JPX', idx: 'Nikkei 225', cb: '일본은행 (BOJ)', curr: 'JPY', open: [9, 0], close: [15, 30], lunch: [[11, 30], [12, 30]] },
    { iso: 'CHN', id: 'shanghai', name: '상하이', country: '중국', region: 'asia', lat: 35.8, lon: 104.1, tz: 'Asia/Shanghai', exch: 'SSE', idx: 'SSE', cb: '중국인민은행 (PBoC)', curr: 'CNY', open: [9, 30], close: [15, 0], lunch: [[11, 30], [13, 0]] },
    { iso: 'HKG', id: 'hongkong', name: '홍콩', country: '홍콩', region: 'asia', lat: 22.28, lon: 114.16, tz: 'Asia/Hong_Kong', exch: 'HKEX', idx: 'Hang Seng', cb: 'HKMA', curr: 'HKD', open: [9, 30], close: [16, 0], lunch: [[12, 0], [13, 0]] },
    { iso: 'TWN', id: 'taipei', name: '타이베이', country: '대만', region: 'asia', lat: 23.7, lon: 121.0, tz: 'Asia/Taipei', exch: 'TWSE', idx: 'TAIEX', cb: '대만 중앙은행', curr: 'TWD', open: [9, 0], close: [13, 30] },
    { iso: 'SGP', id: 'singapore', name: '싱가포르', country: '싱가포르', region: 'asia', lat: 1.35, lon: 103.82, tz: 'Asia/Singapore', exch: 'SGX', idx: 'STI', cb: 'MAS', curr: 'SGD', open: [9, 0], close: [17, 0] },
    { iso: 'AUS', id: 'sydney', name: '시드니', country: '호주', region: 'asia', lat: -25.2, lon: 133.7, tz: 'Australia/Sydney', exch: 'ASX', idx: 'ASX 200', cb: '호주중앙은행 (RBA)', curr: 'AUD', open: [10, 0], close: [16, 0] },
    { iso: 'IND', id: 'mumbai', name: '뭄바이', country: '인도', region: 'asia', lat: 21.1, lon: 79.0, tz: 'Asia/Kolkata', exch: 'NSE', idx: 'NIFTY 50', cb: '인도중앙은행 (RBI)', curr: 'INR', open: [9, 15], close: [15, 30] },
    { iso: 'DEU', id: 'frankfurt', name: '프랑크푸르트', country: '독일', region: 'europe', lat: 51.1, lon: 10.4, tz: 'Europe/Berlin', exch: 'Xetra / Eurex', idx: 'DAX 40', cb: '유럽중앙은행 (ECB)', curr: 'EUR', open: [9, 0], close: [17, 30] },
    { iso: 'GBR', id: 'london', name: '런던', country: '영국', region: 'europe', lat: 54.5, lon: -2.5, tz: 'Europe/London', exch: 'LSE', idx: 'FTSE 100', cb: '영란은행 (BOE)', curr: 'GBP', open: [8, 0], close: [16, 30] },
    { iso: 'FRA', id: 'paris', name: '파리', country: '프랑스', region: 'europe', lat: 46.6, lon: 2.2, tz: 'Europe/Paris', exch: 'Euronext', idx: 'CAC 40', cb: '유럽중앙은행 (ECB)', curr: 'EUR', open: [9, 0], close: [17, 30] },
    { iso: 'CHE', id: 'zurich', name: '취리히', country: '스위스', region: 'europe', lat: 46.8, lon: 8.2, tz: 'Europe/Zurich', exch: 'SIX · BIS 인접', idx: 'SMI', cb: '스위스국립은행 (SNB)', curr: 'CHF', open: [9, 0], close: [17, 30] },
    { iso: 'CAN', id: 'toronto', name: '토론토', country: '캐나다', region: 'americas', lat: 56.1, lon: -106.3, tz: 'America/Toronto', exch: 'TSX', idx: 'TSX', cb: '캐나다은행 (BoC)', curr: 'CAD', open: [9, 30], close: [16, 0] },
    { iso: 'BRA', id: 'saopaulo', name: '상파울루', country: '브라질', region: 'americas', lat: -14.2, lon: -51.9, tz: 'America/Sao_Paulo', exch: 'B3', idx: 'Bovespa', cb: '브라질중앙은행 (BCB)', curr: 'BRL', open: [10, 0], close: [17, 0] },
    { iso: 'MEX', id: 'mexico', name: '멕시코시티', country: '멕시코', region: 'americas', lat: 23.6, lon: -102.5, tz: 'America/Mexico_City', exch: 'BMV', idx: 'IPC', cb: '멕시코은행 (Banxico)', curr: 'MXN', open: [8, 30], close: [15, 0] }
  ];

  const ARCS = [
    ['USA', 'GBR'], ['GBR', 'DEU'], ['DEU', 'JPN'], ['JPN', 'KOR'],
    ['KOR', 'HKG'], ['HKG', 'SGP'], ['SGP', 'AUS'], ['USA', 'KOR'],
    ['USA', 'JPN'], ['SGP', 'IND'], ['USA', 'BRA'], ['GBR', 'CHE']
  ];

  const TF_SCALE = { r1d: 2.5, r1w: 5, r1m: 10, r1y: 30 };

  const state = {
    selectedIso: 'KOR',
    tf: 'r1d',
    region: 'all',
    showLabels: true,
    autoSpin: true,
    showArcs: true,
    showDayNight: true,
    rotLon: -126.97 * Math.PI / 180,
    rotLat: 24 * Math.PI / 180,
    targetLon: null,
    targetLat: null,
    zoom: 1,
    dragging: false,
    lastX: 0,
    lastY: 0,
    worldCountries: [],
    markets: {},
    fxRates: {},
    macro: {},
    projectedHubs: []
  };

  function getHeatColor(val, tf) {
    if (val === null || val === undefined || !Number.isFinite(val)) {
      return { fill: 'rgba(30, 58, 95, 0.72)', stroke: 'rgba(148, 163, 184, 0.35)' };
    }
    const cap = TF_SCALE[tf] || 5;
    const norm = Math.max(-1, Math.min(1, val / cap));
    if (norm >= 0) {
      const a = 0.32 + norm * 0.58;
      const g = Math.round(145 + norm * 65);
      const b = Math.round(115 - norm * 35);
      return { fill: `rgba(16, ${g}, ${b}, ${a.toFixed(2)})`, stroke: 'rgba(110, 231, 183, 0.75)' };
    } else {
      const intensity = -norm;
      const a = 0.32 + intensity * 0.58;
      const r = Math.round(195 + intensity * 45);
      const g = Math.round(75 - intensity * 40);
      return { fill: `rgba(${r}, ${g}, 72, ${a.toFixed(2)})`, stroke: 'rgba(252, 165, 165, 0.75)' };
    }
  }

  function getHubStatus(hub, now) {
    const parts = new Intl.DateTimeFormat('en-US', {
      timeZone: hub.tz, weekday: 'short', hour: '2-digit', minute: '2-digit', hour12: false
    }).formatToParts(now);
    const map = Object.fromEntries(parts.map((p) => [p.type, p.value]));
    const wk = map.weekday;
    const mins = Number(map.hour) * 60 + Number(map.minute);
    const isWeekend = wk === 'Sat' || wk === 'Sun';
    const toM = ([h, m]) => h * 60 + m;

    let code = 'closed', label = '마감';
    if (!isWeekend) {
      if (mins >= toM(hub.open) && mins < toM(hub.close)) {
        if (hub.lunch && mins >= toM(hub.lunch[0]) && mins < toM(hub.lunch[1])) {
          code = 'lunch'; label = '점심 휴장';
        } else {
          code = 'open'; label = '개장 중';
        }
      } else if (hub.night && (mins >= toM(hub.night[0]) || mins < toM(hub.night[1]))) {
        code = 'night'; label = '야간 파생';
      }
    }
    return { code, label, localTime: `${map.hour}:${map.minute}`, weekday: wk };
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
    let list = HUBS.filter((h) => {
      if (state.region === 'all' || state.region === 'top') return true;
      return h.region === state.region;
    });
    if (state.region === 'top') {
      list = [...list].sort((a, b) => {
        const va = state.markets[a.iso]?.[state.tf] ?? -999;
        const vb = state.markets[b.iso]?.[state.tf] ?? -999;
        return vb - va;
      });
    }

    const wrap = document.getElementById('hub-list');
    wrap.innerHTML = list.map((h) => {
      const m = state.markets[h.iso] || {};
      const val = m[state.tf];
      const st = getHubStatus(h, now);
      const active = h.iso === state.selectedIso ? 'is-active' : '';
      const retCls = val > 0 ? 'c-good' : val < 0 ? 'c-bad' : '';
      return `
        <button type="button" class="hub-item ${active}" data-iso="${h.iso}">
          <div>
            <strong>${h.country} · ${h.idx}</strong>
            <small class="mono">${m.price ? m.price.toLocaleString('ko-KR') : st.localTime} · ${st.label}</small>
          </div>
          <span class="mono ${retCls}" style="font-size:12.5px; font-weight:800;">${fmtRet(val)}</span>
        </button>
      `;
    }).join('');

    wrap.querySelectorAll('.hub-item').forEach((btn) => {
      btn.addEventListener('click', () => {
        const hub = HUBS.find((x) => x.iso === btn.dataset.iso);
        if (hub) flyToHub(hub);
      });
    });
  }

  function renderDetail() {
    const hub = HUBS.find((h) => h.iso === state.selectedIso) || HUBS[0];
    const m = state.markets[hub.iso] || {};
    const st = getHubStatus(hub, new Date());
    const fxVal = hub.curr === 'USD'
      ? '1.0000 (기축)'
      : (state.fxRates[hub.curr] ? `${Number(state.fxRates[hub.curr]).toLocaleString('ko-KR', { maximumFractionDigits: 2 })} ${hub.curr}/$` : '조회 중');
    const wb = state.macro[hub.iso] || {};
    const gdpStr = wb.gdp != null ? `${wb.gdp >= 0 ? '+' : ''}${Number(wb.gdp).toFixed(2)}%` : '조회 중';
    const cpiStr = wb.cpi != null ? `${Number(wb.cpi).toFixed(2)}%` : '조회 중';
    const polStr = m.policyRate != null ? `${m.policyRate.toFixed(2)}%` : '-';

    const tfDefs = [['r1d', '1D'], ['r1w', '1W'], ['r1m', '1M'], ['r1y', '1Y']];
    const retGrid = tfDefs.map(([k, lbl]) => {
      const v = m[k];
      const cls = v > 0 ? 'c-good' : v < 0 ? 'c-bad' : '';
      const cur = state.tf === k ? 'is-cur' : '';
      return `<div class="ret-pill ${cur}"><span>${lbl}</span><strong class="mono ${cls}">${fmtRet(v)}</strong></div>`;
    }).join('');

    document.getElementById('hub-detail-card').innerHTML = `
      <div class="detail-city-head">
        <div>
          <span class="rail-kicker mono">${hub.exch} · ${m.symbol || hub.idx}</span>
          <h2>${hub.country} (${hub.name})</h2>
        </div>
        <span class="st-dot ${st.code}">${st.label}</span>
      </div>
      <div style="display:flex; justify-content:space-between; align-items:baseline; margin-bottom:6px;">
        <strong class="mono" style="font-size:22px; color:var(--accent);">${m.price ? m.price.toLocaleString('ko-KR') : '--'}</strong>
        <span class="mono" style="font-size:11px; color:var(--text-muted);">${hub.idx} · 기준 ${m.asOf || '-'}</span>
      </div>
      <div class="ret-4grid">${retGrid}</div>
      <div class="detail-meta-grid">
        <div class="detail-kv"><span>중앙은행 기준금리 (BIS)</span><strong class="mono c-accent">${polStr}</strong></div>
        <div class="detail-kv"><span>실시간 환율 (${hub.curr})</span><strong class="mono">${fxVal}</strong></div>
        <div class="detail-kv"><span>GDP 성장률 (WB)</span><strong class="mono">${gdpStr}</strong></div>
        <div class="detail-kv"><span>CPI 물가 (WB)</span><strong class="mono">${cpiStr}</strong></div>
      </div>
      <div style="font-size:12px; color:var(--text-muted);">중앙은행: <strong>${hub.cb}</strong> · 현지 ${st.localTime} (${st.weekday})</div>
    `;
  }

  // Load Local Real World GeoJSON + Live Yahoo/BIS Market Snapshot + Live Browser APIs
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
        if (md.updatedDate) {
          document.getElementById('data-asof').textContent = `YAHOO · BIS · 기준 ${md.updatedDate}`;
        }
        renderHubList();
        renderDetail();
      }
    } catch (e) {}

    // Live ECB FX
    try {
      const r = await fetch('https://api.frankfurter.app/latest?from=USD&to=KRW,JPY,EUR,GBP,CNY,AUD,CHF,SGD,HKD,INR,CAD,BRL,MXN');
      if (r.ok) {
        const d = await r.json();
        if (d.rates) {
          state.fxRates = d.rates;
          document.getElementById('g-krw').textContent = `${Number(d.rates.KRW).toLocaleString('ko-KR', { maximumFractionDigits: 1 })}원`;
          document.getElementById('g-jpy').textContent = `${Number(d.rates.JPY).toFixed(2)}엔`;
          document.getElementById('g-eur').textContent = (1 / Number(d.rates.EUR)).toFixed(4);
          renderDetail();
        }
      }
    } catch (e) {}

    // Live Bybit 24h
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

    // Live World Bank Macro
    try {
      const isos = 'KOR;JPN;HKG;CHN;SGP;AUS;IND;DEU;GBR;FRA;CHE;USA;CAN;BRA;MEX';
      const [gRes, cRes] = await Promise.all([
        fetch(`https://api.worldbank.org/v2/country/${isos}/indicator/NY.GDP.MKTP.KD.ZG?format=json&mrv=1`),
        fetch(`https://api.worldbank.org/v2/country/${isos}/indicator/FP.CPI.TOTL.ZG?format=json&mrv=1`)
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

    // Earth Atmospheric Halo
    const glow = ctx.createRadialGradient(cx, cy, R * 0.9, cx, cy, R * 1.18);
    glow.addColorStop(0, 'rgba(56, 189, 248, 0.28)');
    glow.addColorStop(1, 'rgba(56, 189, 248, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(cx, cy, R * 1.18, 0, Math.PI * 2);
    ctx.fill();

    // Realistic Deep Ocean Sphere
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

    // Subtle Graticule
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

    // Real 176-Country Choropleth Polygons (Natural Earth 110m)
    for (let cIdx = 0; cIdx < state.worldCountries.length; cIdx++) {
      const c = state.worldCountries[cIdx];
      const m = state.markets[c.iso];
      const val = m ? m[state.tf] : null;
      const isSel = c.iso === state.selectedIso;
      const style = getHeatColor(val, state.tf);

      ctx.fillStyle = style.fill;
      ctx.strokeStyle = isSel ? '#f59e0b' : style.stroke;
      ctx.lineWidth = isSel ? 1.8 : 0.75;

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

    // Day/Night Solar Terminator
    if (state.showDayNight) {
      const sun = getSunVector(new Date());
      const shadeGrad = ctx.createRadialGradient(cx + sun.x * R * 0.75, cy - sun.y * R * 0.75, R * 0.25, cx, cy, R * 1.12);
      shadeGrad.addColorStop(0, 'rgba(255, 250, 230, 0.08)');
      shadeGrad.addColorStop(0.6, 'rgba(0, 0, 0, 0)');
      shadeGrad.addColorStop(1, 'rgba(2, 6, 15, 0.46)');
      ctx.fillStyle = shadeGrad;
      ctx.fillRect(cx - R, cy - R, R * 2, R * 2);
    }

    // Capital Flow Arcs
    if (state.showArcs) {
      ARCS.forEach(([isoA, isoB], idx) => {
        const a = HUBS.find((h) => h.iso === isoA);
        const b = HUBS.find((h) => h.iso === isoB);
        if (!a || !b) return;
        const pA = project(a.lat, a.lon, cx, cy, R);
        const pB = project(b.lat, b.lon, cx, cy, R);
        if (!pA.visible && !pB.visible) return;
        const pM = project((a.lat + b.lat) / 2, (a.lon + b.lon) / 2, cx, cy, R * 1.14);

        ctx.strokeStyle = 'rgba(125, 211, 252, 0.28)';
        ctx.lineWidth = 1.1;
        ctx.beginPath();
        ctx.moveTo(pA.x, pA.y);
        ctx.quadraticCurveTo(pM.x, pM.y, pB.x, pB.y);
        ctx.stroke();

        const t = (pulseT * 0.22 + idx * 0.17) % 1;
        const px = (1 - t) * (1 - t) * pA.x + 2 * (1 - t) * t * pM.x + t * t * pB.x;
        const py = (1 - t) * (1 - t) * pA.y + 2 * (1 - t) * t * pM.y + t * t * pB.y;
        ctx.fillStyle = '#7dd3fc';
        ctx.beginPath();
        ctx.arc(px, py, 2, 0, Math.PI * 2);
        ctx.fill();
      });
    }

    ctx.restore();

    // Rim highlight
    ctx.strokeStyle = 'rgba(125, 211, 252, 0.42)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.arc(cx, cy, R, 0, Math.PI * 2);
    ctx.stroke();

    // Floating Country Index Badges above each visible country
    state.projectedHubs = [];
    HUBS.forEach((hub) => {
      const p = project(hub.lat, hub.lon, cx, cy, R);
      if (!p.visible || p.z < 0.12) return;
      const m = state.markets[hub.iso] || {};
      const val = m[state.tf];
      const isSel = hub.iso === state.selectedIso;
      const dotCol = isSel ? '#f59e0b' : (val > 0 ? '#34d399' : val < 0 ? '#f87171' : '#94a3b8');

      state.projectedHubs.push({ hub, x: p.x, y: p.y });

      ctx.fillStyle = dotCol;
      ctx.beginPath();
      ctx.arc(p.x, p.y, isSel ? 5 : 3.6, 0, Math.PI * 2);
      ctx.fill();

      if (state.showLabels) {
        const retText = val != null ? `${val >= 0 ? '+' : ''}${val.toFixed(1)}%` : '';
        const text = `${hub.idx} ${retText}`.trim();
        ctx.font = `${isSel ? '700 11px' : '600 10.5px'} ui-monospace, Menlo, sans-serif`;
        const tw = ctx.measureText(text).width;
        const bx = p.x - tw / 2 - 6;
        const by = p.y - 24;
        const bw = tw + 12;
        const bh = 18;

        ctx.fillStyle = isSel ? 'rgba(245, 158, 11, 0.92)' : 'rgba(9, 13, 18, 0.82)';
        ctx.strokeStyle = isSel ? '#fef3c7' : dotCol;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.roundRect(bx, by, bw, bh, 6);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = isSel ? '#090d12' : (val > 0 ? '#6ee7b7' : val < 0 ? '#fca5a5' : '#e2e8f0');
        ctx.fillText(text, bx + 6, by + 12.5);
      }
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
      let hit = null, bestD = 28;
      state.projectedHubs.forEach((ph) => {
        const d = Math.min(Math.hypot(ph.x - mx, ph.y - my), Math.hypot(ph.x - mx, (ph.y - 15) - my));
        if (d < bestD) { bestD = d; hit = ph.hub; }
      });
      if (hit) flyToHub(hit);
    }
  });

  canvas.addEventListener('wheel', (e) => {
    e.preventDefault();
    state.zoom = Math.max(0.75, Math.min(1.75, state.zoom - e.deltaY * 0.0008));
  }, { passive: false });

  // Timeframe Switcher (1D / 1W / 1M / 1Y)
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
  document.getElementById('toggle-labels').addEventListener('click', (e) => {
    state.showLabels = !state.showLabels;
    e.currentTarget.classList.toggle('is-on', state.showLabels);
  });
  document.getElementById('toggle-spin').addEventListener('click', (e) => {
    state.autoSpin = !state.autoSpin;
    e.currentTarget.classList.toggle('is-on', state.autoSpin);
  });
  document.getElementById('toggle-arcs').addEventListener('click', (e) => {
    state.showArcs = !state.showArcs;
    e.currentTarget.classList.toggle('is-on', state.showArcs);
  });
  document.getElementById('toggle-daynight').addEventListener('click', (e) => {
    state.showDayNight = !state.showDayNight;
    e.currentTarget.classList.toggle('is-on', state.showDayNight);
  });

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

  tickClock();
  setInterval(tickClock, 1000);
  renderHubList();
  renderDetail();
  loadAllData();
  requestAnimationFrame(drawFrame);
})();
