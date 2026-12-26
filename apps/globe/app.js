(() => {
  'use strict';

  window.StockLabShell.init('globe', '글로벌 금융 3D 지구본');

  const HUBS = [
    { id: 'seoul', name: '서울', country: '대한민국', iso: 'KOR', region: 'asia', lat: 37.56, lon: 126.97, tz: 'Asia/Seoul', exch: 'KRX (한국거래소)', idx: 'KOSPI · KOSDAQ', cb: '한국은행 (BOK)', curr: 'KRW', open: [9, 0], close: [15, 30], night: [[18, 0], [5, 0]] },
    { id: 'tokyo', name: '도쿄', country: '일본', iso: 'JPN', region: 'asia', lat: 35.68, lon: 139.77, tz: 'Asia/Tokyo', exch: 'JPX (도쿄증권거래소)', idx: 'Nikkei 225 · TOPIX', cb: '일본은행 (BOJ)', curr: 'JPY', open: [9, 0], close: [15, 30], lunch: [[11, 30], [12, 30]] },
    { id: 'hongkong', name: '홍콩', country: '홍콩', iso: 'HKG', region: 'asia', lat: 22.28, lon: 114.16, tz: 'Asia/Hong_Kong', exch: 'HKEX', idx: 'Hang Seng (HSI)', cb: 'HKMA (달러 페그)', curr: 'HKD', open: [9, 30], close: [16, 0], lunch: [[12, 0], [13, 0]] },
    { id: 'shanghai', name: '상하이', country: '중국', iso: 'CHN', region: 'asia', lat: 31.23, lon: 121.47, tz: 'Asia/Shanghai', exch: 'SSE (상하이거래소)', idx: 'SSE Composite · CSI 300', cb: '중국인민은행 (PBoC)', curr: 'CNY', open: [9, 30], close: [15, 0], lunch: [[11, 30], [13, 0]] },
    { id: 'taipei', name: '타이베이', country: '대만', iso: 'TWN', region: 'asia', lat: 25.03, lon: 121.56, tz: 'Asia/Taipei', exch: 'TWSE', idx: 'TAIEX (대만 가권)', cb: '대만 중앙은행 (CBC)', curr: 'TWD', open: [9, 0], close: [13, 30] },
    { id: 'singapore', name: '싱가포르', country: '싱가포르', iso: 'SGP', region: 'asia', lat: 1.28, lon: 103.85, tz: 'Asia/Singapore', exch: 'SGX', idx: 'STI · 아시아 FX 허브', cb: 'MAS (싱가포르 통화청)', curr: 'SGD', open: [9, 0], close: [17, 0] },
    { id: 'sydney', name: '시드니', country: '호주', iso: 'AUS', region: 'asia', lat: -33.87, lon: 151.21, tz: 'Australia/Sydney', exch: 'ASX', idx: 'S&P/ASX 200', cb: '호주중앙은행 (RBA)', curr: 'AUD', open: [10, 0], close: [16, 0] },
    { id: 'mumbai', name: '뭄바이', country: '인도', iso: 'IND', region: 'asia', lat: 19.07, lon: 72.88, tz: 'Asia/Kolkata', exch: 'NSE / BSE', idx: 'NIFTY 50 · SENSEX', cb: '인도중앙은행 (RBI)', curr: 'INR', open: [9, 15], close: [15, 30] },
    { id: 'frankfurt', name: '프랑크푸르트', country: '독일', iso: 'DEU', region: 'europe', lat: 50.11, lon: 8.68, tz: 'Europe/Berlin', exch: 'Xetra / Eurex', idx: 'DAX 40 · EURO STOXX 50', cb: '유럽중앙은행 (ECB)', curr: 'EUR', open: [9, 0], close: [17, 30] },
    { id: 'london', name: '런던', country: '영국', iso: 'GBR', region: 'europe', lat: 51.51, lon: -0.13, tz: 'Europe/London', exch: 'LSE (런던거래소)', idx: 'FTSE 100 · 글로벌 FX', cb: '영란은행 (BOE)', curr: 'GBP', open: [8, 0], close: [16, 30] },
    { id: 'paris', name: '파리', country: '프랑스', iso: 'FRA', region: 'europe', lat: 48.86, lon: 2.35, tz: 'Europe/Paris', exch: 'Euronext Paris', idx: 'CAC 40', cb: '유럽중앙은행 (ECB)', curr: 'EUR', open: [9, 0], close: [17, 30] },
    { id: 'zurich', name: '취리히', country: '스위스', iso: 'CHE', region: 'europe', lat: 47.37, lon: 8.54, tz: 'Europe/Zurich', exch: 'SIX · 바젤(BIS) 인접', idx: 'SMI · 안전자산 프랑', cb: '스위스국립은행 (SNB)', curr: 'CHF', open: [9, 0], close: [17, 30] },
    { id: 'newyork', name: '뉴욕', country: '미국', iso: 'USA', region: 'americas', lat: 40.71, lon: -74.01, tz: 'America/New_York', exch: 'NYSE · NASDAQ', idx: 'S&P 500 · NASDAQ-100', cb: '미국 연준 (Fed / FOMC)', curr: 'USD', open: [9, 30], close: [16, 0] },
    { id: 'chicago', name: '시카고', country: '미국', iso: 'USA', region: 'americas', lat: 41.88, lon: -87.63, tz: 'America/Chicago', exch: 'CME · CBOE', idx: 'SPX 0DTE · VIX · 국채선물', cb: '미국 연준 (Fed)', curr: 'USD', open: [8, 30], close: [15, 0] }
  ];

  // Capital flow arcs between major hubs
  const ARCS = [
    ['newyork', 'london'], ['london', 'frankfurt'], ['frankfurt', 'tokyo'],
    ['tokyo', 'seoul'], ['seoul', 'hongkong'], ['hongkong', 'singapore'],
    ['singapore', 'sydney'], ['newyork', 'seoul'], ['newyork', 'tokyo'],
    ['london', 'zurich'], ['chicago', 'newyork'], ['singapore', 'mumbai']
  ];

  // Simplified continent outlines [lon, lat] for crisp lightweight vector globe
  const CONTINENTS = [
    // North America
    [[-165,65],[-140,70],[-110,70],[-80,62],[-65,45],[-75,35],[-81,25],[-90,21],[-97,26],[-105,20],[-117,32],[-125,49],[-150,60],[-165,65]],
    // South America
    [[-78,9],[-62,10],[-50,0],[-35,-6],[-40,-22],[-54,-34],[-68,-54],[-75,-45],[-71,-18],[-81,-5],[-78,9]],
    // Europe
    [[-9,37],[0,43],[-4,48],[2,51],[8,54],[10,58],[18,68],[32,69],[42,60],[38,46],[28,41],[16,40],[8,44],[0,39],[-9,37]],
    // Africa
    [[-17,15],[-5,35],[10,37],[32,31],[43,12],[51,11],[40,-10],[33,-26],[20,-35],[12,-18],[9,4],[-8,5],[-17,15]],
    // Asia
    [[38,46],[58,58],[75,68],[115,72],[145,66],[165,60],[142,46],[130,40],[126,35],[122,31],[115,22],[105,10],[100,14],[90,22],[77,8],[68,24],[56,26],[48,30],[36,37],[38,46]],
    // Japan
    [[130,31],[136,34],[141,38],[145,44],[140,42],[135,36],[130,31]],
    // Australia
    [[114,-22],[130,-12],[142,-11],[153,-28],[148,-38],[136,-35],[115,-34],[114,-22]]
  ];

  const state = {
    selectedId: 'seoul',
    region: 'all',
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
    fxRates: {},
    macro: {},
    projectedHubs: []
  };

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
    state.selectedId = hub.id;
    state.autoSpin = false;
    document.getElementById('toggle-spin').classList.remove('is-on');
    state.targetLon = (-hub.lon) * Math.PI / 180;
    state.targetLat = (hub.lat * 0.72) * Math.PI / 180;
    renderHubList();
    renderDetail();
  }

  function renderHubList() {
    const now = new Date();
    const list = HUBS.filter((h) => {
      if (state.region === 'all') return true;
      if (state.region === 'open') return getHubStatus(h, now).code === 'open';
      return h.region === state.region;
    });

    const wrap = document.getElementById('hub-list');
    wrap.innerHTML = list.map((h) => {
      const st = getHubStatus(h, now);
      const active = h.id === state.selectedId ? 'is-active' : '';
      return `
        <button type="button" class="hub-item ${active}" data-id="${h.id}">
          <div>
            <strong>${h.name} · ${h.country}</strong>
            <small class="mono">${st.localTime} · ${h.idx.split('·')[0].trim()}</small>
          </div>
          <span class="st-dot ${st.code}">${st.label}</span>
        </button>
      `;
    }).join('') || '<p style="font-size:12.5px; color:var(--text-muted); padding:10px;">현재 해당 조건의 개장 중인 시장이 없습니다.</p>';

    wrap.querySelectorAll('.hub-item').forEach((btn) => {
      btn.addEventListener('click', () => {
        const hub = HUBS.find((x) => x.id === btn.dataset.id);
        if (hub) flyToHub(hub);
      });
    });
  }

  function renderDetail() {
    const hub = HUBS.find((h) => h.id === state.selectedId) || HUBS[0];
    const st = getHubStatus(hub, new Date());
    const fxVal = hub.curr === 'USD'
      ? '1.0000 (기축)'
      : (state.fxRates[hub.curr] ? `1 USD = ${Number(state.fxRates[hub.curr]).toLocaleString('ko-KR', { maximumFractionDigits: 2 })} ${hub.curr}` : '조회 중');
    const m = state.macro[hub.iso] || {};
    const gdpStr = m.gdp != null ? `${m.gdp >= 0 ? '+' : ''}${Number(m.gdp).toFixed(2)}% (${m.year || ''})` : '조회 중';
    const cpiStr = m.cpi != null ? `${Number(m.cpi).toFixed(2)}%` : '조회 중';

    document.getElementById('hub-detail-card').innerHTML = `
      <div class="detail-city-head">
        <div>
          <span class="rail-kicker mono">${hub.exch}</span>
          <h2>${hub.name}, ${hub.country}</h2>
        </div>
        <span class="st-dot ${st.code}">${st.label}</span>
      </div>
      <div style="font-size:12.5px; color:var(--text-secondary);">
        현지 시각 <strong class="mono">${st.localTime} (${st.weekday})</strong> · 중앙은행 <strong>${hub.cb}</strong>
      </div>
      <div class="detail-meta-grid">
        <div class="detail-kv"><span>대표 지수</span><strong>${hub.idx}</strong></div>
        <div class="detail-kv"><span>환율 (${hub.curr})</span><strong class="mono">${fxVal}</strong></div>
        <div class="detail-kv"><span>GDP 성장률 (WB)</span><strong class="mono">${gdpStr}</strong></div>
        <div class="detail-kv"><span>CPI 물가 (WB)</span><strong class="mono">${cpiStr}</strong></div>
      </div>
    `;
  }

  // Live APIs (ECB FX + World Bank Macro + Bybit 24h)
  async function loadLiveData() {
    try {
      const r = await fetch('https://api.frankfurter.app/latest?from=USD&to=KRW,JPY,EUR,GBP,CNY,AUD,CHF,SGD,HKD,INR');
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

    try {
      const isos = 'KOR;JPN;HKG;CHN;SGP;AUS;IND;DEU;GBR;FRA;CHE;USA';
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
          state.macro[r.countryiso3code].year = r.date;
        });
        (cRows || []).forEach((r) => {
          state.macro[r.countryiso3code] = state.macro[r.countryiso3code] || {};
          state.macro[r.countryiso3code].cpi = r.value;
        });
        renderDetail();
      }
    } catch (e) {}
  }

  // --- 3D Canvas Globe Renderer ---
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

    // Tilt by rotLat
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
      state.rotLon -= 0.0018;
    }

    const w = canvas.parentElement.clientWidth;
    const h = canvas.parentElement.clientHeight;
    const cx = w / 2, cy = h / 2;
    const R = Math.min(w, h) * 0.39 * state.zoom;

    ctx.clearRect(0, 0, w, h);

    // Outer Atmospheric Glow
    const glow = ctx.createRadialGradient(cx, cy, R * 0.88, cx, cy, R * 1.18);
    glow.addColorStop(0, 'rgba(59, 130, 246, 0.24)');
    glow.addColorStop(1, 'rgba(59, 130, 246, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(cx, cy, R * 1.18, 0, Math.PI * 2);
    ctx.fill();

    // Globe Ocean Sphere
    const ocean = ctx.createRadialGradient(cx - R * 0.3, cy - R * 0.3, R * 0.1, cx, cy, R);
    ocean.addColorStop(0, '#162d4d');
    ocean.addColorStop(0.7, '#0d1b30');
    ocean.addColorStop(1, '#070f1c');
    ctx.fillStyle = ocean;
    ctx.beginPath();
    ctx.arc(cx, cy, R, 0, Math.PI * 2);
    ctx.fill();

    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, R, 0, Math.PI * 2);
    ctx.clip();

    // Lat/Lon Graticule
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.14)';
    ctx.lineWidth = 0.8;
    for (let lat = -60; lat <= 60; lat += 30) {
      ctx.beginPath();
      let started = false;
      for (let lon = -180; lon <= 180; lon += 6) {
        const p = project(lat, lon, cx, cy, R);
        if (p.visible) {
          if (!started) { ctx.moveTo(p.x, p.y); started = true; }
          else ctx.lineTo(p.x, p.y);
        } else started = false;
      }
      ctx.stroke();
    }
    for (let lon = -180; lon < 180; lon += 30) {
      ctx.beginPath();
      let started = false;
      for (let lat = -84; lat <= 84; lat += 6) {
        const p = project(lat, lon, cx, cy, R);
        if (p.visible) {
          if (!started) { ctx.moveTo(p.x, p.y); started = true; }
          else ctx.lineTo(p.x, p.y);
        } else started = false;
      }
      ctx.stroke();
    }

    // Continents
    ctx.fillStyle = 'rgba(56, 189, 248, 0.17)';
    ctx.strokeStyle = 'rgba(96, 165, 250, 0.42)';
    ctx.lineWidth = 1.1;
    CONTINENTS.forEach((poly) => {
      ctx.beginPath();
      let anyVisible = false;
      poly.forEach(([lon, lat], idx) => {
        const p = project(lat, lon, cx, cy, R);
        if (p.visible) anyVisible = true;
        if (idx === 0) ctx.moveTo(p.x, p.y);
        else ctx.lineTo(p.x, p.y);
      });
      if (anyVisible) {
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }
    });

    // Day/Night Solar Terminator Shade
    if (state.showDayNight) {
      const sun = getSunVector(new Date());
      const shadeGrad = ctx.createRadialGradient(
        cx + sun.x * R * 0.75, cy - sun.y * R * 0.75, R * 0.2,
        cx, cy, R * 1.1
      );
      shadeGrad.addColorStop(0, 'rgba(255, 248, 220, 0.08)');
      shadeGrad.addColorStop(0.58, 'rgba(0, 0, 0, 0)');
      shadeGrad.addColorStop(1, 'rgba(2, 6, 14, 0.56)');
      ctx.fillStyle = shadeGrad;
      ctx.fillRect(cx - R, cy - R, R * 2, R * 2);
    }

    // Capital Flow Arcs
    if (state.showArcs) {
      ARCS.forEach(([idA, idB], idx) => {
        const a = HUBS.find((h) => h.id === idA);
        const b = HUBS.find((h) => h.id === idB);
        if (!a || !b) return;
        const pA = project(a.lat, a.lon, cx, cy, R);
        const pB = project(b.lat, b.lon, cx, cy, R);
        if (!pA.visible && !pB.visible) return;
        const midLat = (a.lat + b.lat) / 2;
        const midLon = (a.lon + b.lon) / 2;
        const pM = project(midLat, midLon, cx, cy, R * 1.16);

        ctx.strokeStyle = 'rgba(96, 165, 250, 0.34)';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(pA.x, pA.y);
        ctx.quadraticCurveTo(pM.x, pM.y, pB.x, pB.y);
        ctx.stroke();

        // Moving capital pulse packet
        const t = (pulseT * 0.25 + idx * 0.17) % 1;
        const px = (1 - t) * (1 - t) * pA.x + 2 * (1 - t) * t * pM.x + t * t * pB.x;
        const py = (1 - t) * (1 - t) * pA.y + 2 * (1 - t) * t * pM.y + t * t * pB.y;
        ctx.fillStyle = '#38bdf8';
        ctx.beginPath();
        ctx.arc(px, py, 2.2, 0, Math.PI * 2);
        ctx.fill();
      });
    }

    ctx.restore();

    // Rim highlight
    ctx.strokeStyle = 'rgba(96, 165, 250, 0.45)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.arc(cx, cy, R, 0, Math.PI * 2);
    ctx.stroke();

    // Financial Hub Markers
    const now = new Date();
    state.projectedHubs = [];
    HUBS.forEach((hub) => {
      const p = project(hub.lat, hub.lon, cx, cy, R);
      if (!p.visible) return;
      const st = getHubStatus(hub, now);
      const isSel = hub.id === state.selectedId;
      const col = st.code === 'open' ? '#34d399' : st.code === 'night' ? '#60a5fa' : st.code === 'lunch' ? '#fbbf24' : '#94a3b8';

      state.projectedHubs.push({ hub, x: p.x, y: p.y });

      if (st.code === 'open' || isSel) {
        const ringR = (isSel ? 11 : 8) + Math.sin(pulseT * 2.5) * 3;
        ctx.strokeStyle = isSel ? '#f59e0b' : col;
        ctx.lineWidth = isSel ? 2 : 1.2;
        ctx.beginPath();
        ctx.arc(p.x, p.y, ringR, 0, Math.PI * 2);
        ctx.stroke();
      }

      ctx.fillStyle = isSel ? '#f59e0b' : col;
      ctx.beginPath();
      ctx.arc(p.x, p.y, isSel ? 5.5 : 4, 0, Math.PI * 2);
      ctx.fill();

      ctx.font = `${isSel ? '700 12px' : '600 11px'} Pretendard, system-ui, sans-serif`;
      ctx.fillStyle = isSel ? '#fef3c7' : '#e2e8f0';
      ctx.fillText(hub.name, p.x + 8, p.y + 4);
    });

    requestAnimationFrame(drawFrame);
  }

  // Pointer Drag & Click Hit-Test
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
      let hit = null, bestD = 18;
      state.projectedHubs.forEach((ph) => {
        const d = Math.hypot(ph.x - mx, ph.y - my);
        if (d < bestD) { bestD = d; hit = ph.hub; }
      });
      if (hit) flyToHub(hit);
    }
  });

  canvas.addEventListener('wheel', (e) => {
    e.preventDefault();
    state.zoom = Math.max(0.75, Math.min(1.65, state.zoom - e.deltaY * 0.0008));
  }, { passive: false });

  // Toggles & Filters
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
  setInterval(() => { renderHubList(); renderDetail(); }, 30000);
  renderHubList();
  renderDetail();
  loadLiveData();
  requestAnimationFrame(drawFrame);
})();
