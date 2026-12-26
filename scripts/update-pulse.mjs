// GitHub Actions daily pulse updater (runs in CI, writes static data/pulse.json)
import { mkdirSync, writeFileSync } from 'node:fs';

async function getJson(url) {
  const r = await fetch(url, { headers: { 'user-agent': 'nasdaq100-lab-pulse/1.0' }, signal: AbortSignal.timeout(20000) });
  if (!r.ok) throw new Error(`HTTP ${r.status}`);
  return r.json();
}

const kstDate = new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10);
const pulse = {
  updatedDate: kstDate,
  updatedAt: new Date().toISOString(),
  fx: { usdKrw: null, date: null },
  sentiment: { value: null, label: null },
  latestPapers: []
};

try {
  const fx = await getJson('https://api.frankfurter.app/latest?from=USD&to=KRW');
  pulse.fx = { usdKrw: Number(fx?.rates?.KRW) || null, date: fx?.date || null };
} catch {}

try {
  const fg = await getJson('https://api.alternative.me/fng/?limit=1');
  const item = fg?.data?.[0];
  if (item) pulse.sentiment = { value: Number(item.value), label: item.value_classification };
} catch {}

try {
  const oa = await getJson('https://api.openalex.org/works?search=quantitative+finance+portfolio&filter=from_publication_date:2025-01-01&sort=publication_date:desc&per-page=3');
  pulse.latestPapers = (oa?.results || []).map((w) => ({
    title: w.title || '',
    date: w.publication_date || String(w.publication_year || '')
  }));
} catch {}

mkdirSync('data', { recursive: true });
writeFileSync('data/pulse.json', JSON.stringify(pulse, null, 2) + '\n');
console.log(`Updated data/pulse.json (${kstDate}, papers=${pulse.latestPapers.length})`);
