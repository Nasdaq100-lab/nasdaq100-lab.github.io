// Safe Browser SQL Engine & Financial Data Integrity Auditor (zero eval / zero new Function)

export const SAMPLE_STOCKS = [
  { ticker: 'NVDA', name: 'NVIDIA', market: 'US', sector: '반도체', price: 138, mcap_b: 3380, opm: 62.4, per: 48.2, pbr: 42.5, ev_ebitda: 39.1, roe: 118.0, div_yield: 0.03, debt_eq: 17.2, beta: 1.65 },
  { ticker: 'AAPL', name: 'Apple', market: 'US', sector: '빅테크', price: 248, mcap_b: 3750, opm: 31.2, per: 35.8, pbr: 54.0, ev_ebitda: 27.4, roe: 147.0, div_yield: 0.42, debt_eq: 151.0, beta: 1.18 },
  { ticker: 'MSFT', name: 'Microsoft', market: 'US', sector: '빅테크', price: 438, mcap_b: 3250, opm: 44.6, per: 34.2, pbr: 11.8, ev_ebitda: 24.5, roe: 36.2, div_yield: 0.75, debt_eq: 32.0, beta: 0.92 },
  { ticker: 'GOOGL', name: 'Alphabet', market: 'US', sector: '빅테크', price: 192, mcap_b: 2360, opm: 32.1, per: 24.5, pbr: 7.4, ev_ebitda: 17.2, roe: 31.8, div_yield: 0.41, debt_eq: 9.5, beta: 1.04 },
  { ticker: 'META', name: 'Meta Platforms', market: 'US', sector: '빅테크', price: 602, mcap_b: 1520, opm: 41.5, per: 27.9, pbr: 9.1, ev_ebitda: 18.6, roe: 35.4, div_yield: 0.33, debt_eq: 24.1, beta: 1.24 },
  { ticker: 'TSM', name: 'TSMC (ADR)', market: 'US', sector: '반도체', price: 201, mcap_b: 1040, opm: 45.2, per: 29.4, pbr: 7.8, ev_ebitda: 16.4, roe: 28.5, div_yield: 1.25, debt_eq: 25.0, beta: 1.28 },
  { ticker: 'AVGO', name: 'Broadcom', market: 'US', sector: '반도체', price: 232, mcap_b: 1080, opm: 34.8, per: 41.0, pbr: 15.6, ev_ebitda: 28.9, roe: 38.0, div_yield: 1.02, debt_eq: 112.0, beta: 1.21 },
  { ticker: 'JPM', name: 'JPMorgan Chase', market: 'US', sector: '금융', price: 242, mcap_b: 685, opm: 38.0, per: 13.4, pbr: 2.1, ev_ebitda: 9.8, roe: 16.4, div_yield: 2.10, debt_eq: 128.0, beta: 1.08 },
  { ticker: 'JNJ', name: 'Johnson & Johnson', market: 'US', sector: '헬스케어', price: 146, mcap_b: 352, opm: 26.5, per: 14.8, pbr: 4.8, ev_ebitda: 11.9, roe: 22.1, div_yield: 3.40, debt_eq: 51.0, beta: 0.54 },
  { ticker: 'KO', name: 'Coca-Cola', market: 'US', sector: '필수소비재', price: 63, mcap_b: 271, opm: 29.8, per: 22.4, pbr: 10.2, ev_ebitda: 18.4, roe: 41.0, div_yield: 3.10, debt_eq: 162.0, beta: 0.60 },
  { ticker: '005930', name: '삼성전자', market: 'KR', sector: '반도체', price: 54000, mcap_b: 235, opm: 12.4, per: 11.2, pbr: 0.96, ev_ebitda: 4.8, roe: 9.1, div_yield: 2.65, debt_eq: 27.4, beta: 1.08 },
  { ticker: '000660', name: 'SK하이닉스', market: 'KR', sector: '반도체', price: 176000, mcap_b: 92, opm: 32.8, per: 8.6, pbr: 1.72, ev_ebitda: 4.2, roe: 24.5, div_yield: 0.85, debt_eq: 68.0, beta: 1.38 },
  { ticker: '005380', name: '현대차', market: 'KR', sector: '자동차', price: 215000, mcap_b: 32, opm: 8.9, per: 4.6, pbr: 0.58, ev_ebitda: 5.1, roe: 13.2, div_yield: 5.40, debt_eq: 165.0, beta: 1.02 },
  { ticker: '105560', name: 'KB금융', market: 'KR', sector: '금융', price: 86000, mcap_b: 24, opm: 35.0, per: 6.4, pbr: 0.56, ev_ebitda: 5.5, roe: 9.4, div_yield: 3.80, debt_eq: 142.0, beta: 0.94 },
  { ticker: '035420', name: 'NAVER', market: 'KR', sector: '플랫폼', price: 202000, mcap_b: 23, opm: 18.2, per: 19.5, pbr: 1.28, ev_ebitda: 10.4, roe: 7.8, div_yield: 0.62, debt_eq: 41.0, beta: 1.12 },
  { ticker: '032830', name: '삼성생명', market: 'KR', sector: '금융', price: 96000, mcap_b: 14, opm: 15.0, per: 8.9, pbr: 0.45, ev_ebitda: 6.2, roe: 5.8, div_yield: 4.10, debt_eq: 95.0, beta: 0.82 }
];

export function auditDataset(rows) {
  const issues = [];
  const seen = new Set();
  let validCount = 0;

  rows.forEach((row, idx) => {
    const line = idx + 1;
    const tk = String(row.ticker ?? '').trim();
    if (!tk) issues.push({ level: 'error', row: line, msg: '티커(ticker) 누락' });
    else if (seen.has(tk)) issues.push({ level: 'warn', row: line, msg: `중복 티커 감지: ${tk}` });
    else seen.add(tk);

    const price = Number(row.price);
    if (!Number.isFinite(price) || price <= 0) {
      issues.push({ level: 'error', row: line, msg: `${tk || '#' + line}: 유효하지 않은 주가 (${row.price})` });
    }
    const per = Number(row.per);
    if (Number.isFinite(per) && (per < 0 || per > 150)) {
      issues.push({ level: 'warn', row: line, msg: `${tk}: 극단치 PER (${per}) — 적자 또는 고밸류 확인 필요` });
    }
    const roe = Number(row.roe);
    if (Number.isFinite(roe) && (roe < -50 || roe > 120)) {
      issues.push({ level: 'warn', row: line, msg: `${tk}: 극단치 ROE (${roe}%) — 자사주 소각/자본잠식 여부 확인` });
    }
    if (tk && Number.isFinite(price) && price > 0) validCount++;
  });

  return {
    totalRows: rows.length,
    validRows: validCount,
    errorCount: issues.filter((i) => i.level === 'error').length,
    warnCount: issues.filter((i) => i.level === 'warn').length,
    issues
  };
}

function parseValue(token) {
  const t = token.trim();
  if ((t.startsWith("'") && t.endsWith("'")) || (t.startsWith('"') && t.endsWith('"'))) {
    return t.slice(1, -1);
  }
  const n = Number(t);
  return Number.isFinite(n) ? n : t;
}

function evalCondition(row, condStr) {
  const m = condStr.trim().match(/^([a-zA-Z0-9_]+)\s*(=|!=|>=|<=|>|<|LIKE)\s*(.+)$/i);
  if (!m) throw new Error(`지원하지 않는 WHERE 조건: ${condStr}`);
  const [, col, opRaw, valRaw] = m;
  const op = opRaw.toUpperCase();
  const actual = row[col];
  const target = parseValue(valRaw);

  if (op === 'LIKE') {
    const pattern = String(target).replace(/%/g, '').toLowerCase();
    return String(actual ?? '').toLowerCase().includes(pattern);
  }
  const aNum = Number(actual);
  const tNum = Number(target);
  const bothNum = actual !== '' && actual !== null && actual !== undefined && Number.isFinite(aNum) && Number.isFinite(tNum) && typeof target === 'number';
  const lhs = bothNum ? aNum : String(actual ?? '');
  const rhs = bothNum ? tNum : String(target);

  if (op === '=') return lhs === rhs;
  if (op === '!=') return lhs !== rhs;
  if (op === '>') return lhs > rhs;
  if (op === '>=') return lhs >= rhs;
  if (op === '<') return lhs < rhs;
  if (op === '<=') return lhs <= rhs;
  return false;
}

export function runSafeSQL(query, rows) {
  const q = String(query || '').trim().replace(/;+$/, '');
  if (q.includes(';')) {
    throw new Error('보안 정책상 단일 SELECT 문만 실행할 수 있습니다.');
  }
  const m = q.match(/^SELECT\s+(.+?)\s+FROM\s+stocks(?:\s+WHERE\s+(.+?))?(?:\s+ORDER\s+BY\s+([a-zA-Z0-9_]+)(?:\s+(ASC|DESC))?)?(?:\s+LIMIT\s+(\d+))?$/i);
  if (!m) {
    throw new Error('SQL 구문 형식: SELECT 컬럼 FROM stocks [WHERE 조건] [ORDER BY 컬럼 ASC|DESC] [LIMIT N]');
  }

  const [, selectPart, wherePart, orderCol, orderDir, limitStr] = m;
  let result = rows.slice();

  // WHERE (supports OR groups of AND clauses)
  if (wherePart) {
    const orGroups = wherePart.split(/\s+OR\s+/i);
    result = result.filter((row) =>
      orGroups.some((grp) => grp.split(/\s+AND\s+/i).every((cond) => evalCondition(row, cond)))
    );
  }

  // ORDER BY
  if (orderCol) {
    const dir = (orderDir || 'ASC').toUpperCase() === 'DESC' ? -1 : 1;
    result.sort((a, b) => {
      const av = a[orderCol], bv = b[orderCol];
      if (typeof av === 'number' && typeof bv === 'number') return (av - bv) * dir;
      return String(av ?? '').localeCompare(String(bv ?? '')) * dir;
    });
  }

  // LIMIT
  if (limitStr) {
    result = result.slice(0, Math.max(0, Number(limitStr)));
  }

  // Aggregate SELECT check (COUNT, AVG, MIN, MAX, SUM)
  const colsRaw = selectPart.split(',').map((s) => s.trim());
  const isAgg = colsRaw.some((c) => /^(COUNT|AVG|MIN|MAX|SUM)\(/i.test(c));
  if (isAgg) {
    const aggRow = {};
    const columns = [];
    colsRaw.forEach((expr) => {
      const am = expr.match(/^(COUNT|AVG|MIN|MAX|SUM)\(\s*([a-zA-Z0-9_*]+)\s*\)(?:\s+AS\s+([a-zA-Z0-9_]+))?$/i);
      if (!am) throw new Error(`집계 함수 형식 오류: ${expr}`);
      const fn = am[1].toUpperCase();
      const field = am[2];
      const alias = am[3] || `${fn}(${field})`;
      columns.push(alias);
      if (fn === 'COUNT') {
        aggRow[alias] = result.length;
      } else {
        const nums = result.map((r) => Number(r[field])).filter(Number.isFinite);
        if (!nums.length) aggRow[alias] = null;
        else if (fn === 'SUM') aggRow[alias] = Number(nums.reduce((a, b) => a + b, 0).toFixed(2));
        else if (fn === 'AVG') aggRow[alias] = Number((nums.reduce((a, b) => a + b, 0) / nums.length).toFixed(2));
        else if (fn === 'MIN') aggRow[alias] = Math.min(...nums);
        else if (fn === 'MAX') aggRow[alias] = Math.max(...nums);
      }
    });
    return { columns, rows: [aggRow], isAggregate: true };
  }

  const allCols = rows.length ? Object.keys(rows[0]) : [];
  const columns = selectPart.trim() === '*' ? allCols : colsRaw;
  const projected = result.map((r) => {
    const out = {};
    columns.forEach((c) => { out[c] = r[c]; });
    return out;
  });

  return { columns, rows: projected, isAggregate: false };
}

export function parseCsvToRows(text) {
  const lines = String(text || '').trim().split(/\r?\n/).filter(Boolean);
  if (lines.length < 2) throw new Error('헤더 포함 최소 2행 이상의 CSV가 필요합니다.');
  const headers = lines[0].split(',').map((h) => h.trim().replace(/[^a-zA-Z0-9_]/g, ''));
  return lines.slice(1).map((line) => {
    const vals = line.split(',').map((v) => v.trim());
    const obj = {};
    headers.forEach((h, i) => {
      if (!h) return;
      const raw = vals[i] ?? '';
      const num = Number(raw);
      obj[h] = raw !== '' && Number.isFinite(num) ? num : raw;
    });
    return obj;
  });
}
