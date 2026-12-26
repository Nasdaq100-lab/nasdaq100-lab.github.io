// Fetches real Yahoo Finance 1D/1W/1M/1Y index returns & BIS official Central Bank Policy Rates
// Outputs static apps/globe/market-data.json (run locally or via GitHub Actions)
import { writeFileSync } from 'node:fs';

const INDICES = [
  { iso: 'KOR', city: '서울', country: '대한민국', symbol: '^KS11', label: 'KOSPI', bis: 'KR', lat: 37.56, lon: 126.97 },
  { iso: 'USA', city: '뉴욕', country: '미국', symbol: '^GSPC', label: 'S&P 500', bis: 'US', lat: 39.8, lon: -98.5 },
  { iso: 'JPN', city: '도쿄', country: '일본', symbol: '^N225', label: 'Nikkei 225', bis: 'JP', lat: 36.2, lon: 138.25 },
  { iso: 'CHN', city: '상하이', country: '중국', symbol: '000001.SS', label: 'SSE', bis: 'CN', lat: 35.8, lon: 104.1 },
  { iso: 'HKG', city: '홍콩', country: '홍콩', symbol: '^HSI', label: 'Hang Seng', bis: 'HK', lat: 22.28, lon: 114.16 },
  { iso: 'TWN', city: '타이베이', country: '대만', symbol: '^TWII', label: 'TAIEX', bis: 'TW', lat: 23.7, lon: 121.0 },
  { iso: 'SGP', city: '싱가포르', country: '싱가포르', symbol: '^STI', label: 'STI', bis: 'SG', lat: 1.35, lon: 103.82 },
  { iso: 'AUS', city: '시드니', country: '호주', symbol: '^AXJO', label: 'ASX 200', bis: 'AU', lat: -25.2, lon: 133.7 },
  { iso: 'IND', city: '뭄바이', country: '인도', symbol: '^NSEI', label: 'NIFTY 50', bis: 'IN', lat: 21.1, lon: 79.0 },
  { iso: 'DEU', city: '프랑크푸르트', country: '독일', symbol: '^GDAXI', label: 'DAX 40', bis: 'XM', lat: 51.1, lon: 10.4 },
  { iso: 'GBR', city: '런던', country: '영국', symbol: '^FTSE', label: 'FTSE 100', bis: 'GB', lat: 54.5, lon: -2.5 },
  { iso: 'FRA', city: '파리', country: '프랑스', symbol: '^FCHI', label: 'CAC 40', bis: 'XM', lat: 46.6, lon: 2.2 },
  { iso: 'CHE', city: '취리히', country: '스위스', symbol: '^SSMI', label: 'SMI', bis: 'CH', lat: 46.8, lon: 8.2 },
  { iso: 'CAN', city: '토론토', country: '캐나다', symbol: '^GSPTSE', label: 'TSX', bis: 'CA', lat: 56.1, lon: -106.3 },
  { iso: 'BRA', city: '상파울루', country: '브라질', symbol: '^BVSP', label: 'Bovespa', bis: 'BR', lat: -14.2, lon: -51.9 },
  { iso: 'MEX', city: '멕시코시티', country: '멕시코', symbol: '^MXX', label: 'IPC', bis: 'MX', lat: 23.6, lon: -102.5 }
];

async function fetchYahoo(symbol) {
  const url = `https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(symbol)}?range=1y&interval=1d`;
  const r = await fetch(url, {
    headers: { 'user-agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)' },
    signal: AbortSignal.timeout(15000)
  });
  if (!r.ok) throw new Error(`HTTP ${r.status}`);
  const j = await r.json();
  const res = j?.chart?.result?.[0];
  const rawCloses = res?.indicators?.quote?.[0]?.close || [];
  const timestamps = res?.timestamp || [];
  const clean = [];
  for (let i = 0; i < rawCloses.length; i++) {
    if (Number.isFinite(rawCloses[i]) && rawCloses[i] > 0) {
      clean.push({ ts: timestamps[i], c: rawCloses[i] });
    }
  }
  if (clean.length < 2) throw new Error('insufficient points');

  const last = clean[clean.length - 1];
  const atBack = (tradingDays) => clean[Math.max(0, clean.length - 1 - tradingDays)].c;
  const pct = (prev) => Number((((last.c / prev) - 1) * 100).toFixed(2));

  return {
    price: Number(last.c.toFixed(2)),
    asOf: new Date(last.ts * 1000).toISOString().slice(0, 10),
    r1d: pct(atBack(1)),
    r1w: pct(atBack(5)),
    r1m: pct(atBack(21)),
    r1y: pct(clean[0].c)
  };
}

async function fetchBisPolicyRates() {
  const rates = {};
  try {
    const url = 'https://stats.bis.org/api/v2/data/dataflow/BIS/WS_CBPOL/1.0/M.KR+US+JP+XM+GB+CH+CN+AU+IN+CA+BR+MX+HK?lastNObservations=1&format=sdmx-json';
    const r = await fetch(url, { headers: { 'user-agent': 'nasdaq100-lab/1.0' }, signal: AbortSignal.timeout(20000) });
    if (!r.ok) throw new Error(`BIS HTTP ${r.status}`);
    const j = await r.json();
    const areaDim = j?.data?.structures?.[0]?.dimensions?.series?.find((d) => d.id === 'REF_AREA');
    const areaVals = areaDim?.values || [];
    const series = j?.data?.dataSets?.[0]?.series || {};
    const areaIdx = j?.data?.structures?.[0]?.dimensions?.series?.findIndex((d) => d.id === 'REF_AREA');

    for (const [k, s] of Object.entries(series)) {
      const parts = k.split(':');
      const code = areaVals[Number(parts[areaIdx])]?.id;
      const obs = s.observations || {};
      const firstKey = Object.keys(obs)[0];
      const val = firstKey !== undefined ? Number(obs[firstKey]?.[0]) : null;
      if (code && Number.isFinite(val)) rates[code] = Number(val.toFixed(2));
    }
  } catch (e) {
    console.warn('BIS API fallback:', e.message);
  }
  return rates;
}

// Fallback reference policy rates when BIS SDMX API is temporarily 503
const FALLBACK_POLICY_RATES = {
  US: 4.38, KR: 3.00, JP: 0.50, XM: 3.15, GB: 4.75, CH: 0.50,
  CN: 3.10, AU: 4.35, IN: 6.50, CA: 3.25, BR: 12.25, MX: 10.00, HK: 4.75, TW: 2.00
};

const bisRates = await fetchBisPolicyRates();
const countries = {};
let okCount = 0;

for (const item of INDICES) {
  let y = null;
  try {
    y = await fetchYahoo(item.symbol);
    okCount++;
  } catch (e) {
    console.warn(`Yahoo failed for ${item.symbol}:`, e.message);
  }
  const liveBis = bisRates[item.bis];
  countries[item.iso] = {
    ...item,
    price: y?.price ?? null,
    asOf: y?.asOf ?? null,
    r1d: y?.r1d ?? null,
    r1w: y?.r1w ?? null,
    r1m: y?.r1m ?? null,
    r1y: y?.r1y ?? null,
    policyRate: liveBis ?? FALLBACK_POLICY_RATES[item.bis] ?? null,
    policyRateSource: liveBis != null ? 'BIS Live' : 'BIS Ref'
  };
}

const out = {
  updatedAt: new Date().toISOString(),
  updatedDate: new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10),
  source: 'Yahoo Finance (1D/1W/1M/1Y) · BIS WS_CBPOL Policy Rates',
  okCount,
  bisCount: Object.keys(bisRates).length,
  countries
};

writeFileSync('apps/globe/market-data.json', JSON.stringify(out, null, 2) + '\n');
console.log(`Saved apps/globe/market-data.json (Yahoo=${okCount}/${INDICES.length}, BIS=${Object.keys(bisRates).length})`);
