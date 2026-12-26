// Fetches Natural Earth 110m real country boundaries (Public Domain) and compacts into apps/globe/world-110m.json
import { writeFileSync } from 'node:fs';

const URL = 'https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson/ne_110m_admin_0_countries.geojson';

const res = await fetch(URL, { headers: { 'user-agent': 'nasdaq100-lab-globe/1.0' }, signal: AbortSignal.timeout(30000) });
if (!res.ok) throw new Error(`HTTP ${res.status}`);
const gj = await res.json();

// Compact coordinates to 1 decimal place for fast 60fps canvas rendering
function roundRing(ring) {
  const out = [];
  for (let i = 0; i < ring.length; i++) {
    const lon = Math.round(ring[i][0] * 10) / 10;
    const lat = Math.round(ring[i][1] * 10) / 10;
    if (!out.length || out[out.length - 1][0] !== lon || out[out.length - 1][1] !== lat) {
      out.push([lon, lat]);
    }
  }
  return out;
}

const features = [];
for (const f of gj.features || []) {
  const p = f.properties || {};
  const iso = p.ISO_A3 && p.ISO_A3 !== '-99' ? p.ISO_A3 : (p.ADM0_A3 || p.SOV_A3 || '');
  if (!iso || iso === 'ATA') continue; // skip Antarctica for cleaner financial view
  const geom = f.geometry;
  if (!geom) continue;
  const polys = [];
  if (geom.type === 'Polygon') {
    if (geom.coordinates[0]) polys.push(roundRing(geom.coordinates[0]));
  } else if (geom.type === 'MultiPolygon') {
    for (const poly of geom.coordinates) {
      if (poly[0] && poly[0].length >= 4) polys.push(roundRing(poly[0]));
    }
  }
  if (!polys.length) continue;
  features.push({ iso, name: p.NAME || iso, polys });
}

writeFileSync('apps/globe/world-110m.json', JSON.stringify({ countries: features }));
console.log(`Saved apps/globe/world-110m.json (${features.length} countries)`);
