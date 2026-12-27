// Rust -> WebAssembly Quantitative Engine Bridge (100% offline, zero fetch)
// Uses inline base64 WASM payload from assets/quant-wasm-bin.js when available,
// with deterministic pure-JS fallback so every app works even if WASM is disabled.

let wasmReadyPromise = null;
let wasmExports = null;

function decodeBase64ToBytes(b64) {
  if (typeof Uint8Array === 'undefined') return null;
  if (typeof Buffer !== 'undefined') {
    const buf = Buffer.from(b64, 'base64');
    return new Uint8Array(buf.buffer, buf.byteOffset, buf.byteLength);
  }
  const bin = atob(b64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return bytes;
}

export async function initQuantWasm(explicitBytes) {
  if (wasmExports) return wasmExports;
  if (wasmReadyPromise && !explicitBytes) return wasmReadyPromise;

  const runner = async () => {
    try {
      let bytes = explicitBytes || null;
      if (!bytes && typeof globalThis !== 'undefined' && typeof globalThis.__QUANT_WASM_B64__ === 'string') {
        bytes = decodeBase64ToBytes(globalThis.__QUANT_WASM_B64__);
      }
      if (!bytes || typeof WebAssembly === 'undefined') return null;
      const { instance } = await WebAssembly.instantiate(bytes, {});
      wasmExports = instance.exports;
      return wasmExports;
    } catch {
      return null;
    }
  };

  wasmReadyPromise = runner();
  return wasmReadyPromise;
}

export function isWasmActive() {
  return Boolean(wasmExports);
}

// ---------------------------------------------------------------------------
// High-level JS API backed by Rust WASM (with pure-JS fallback)
// ---------------------------------------------------------------------------

function withF64Buffer(exports, len, fn) {
  const ptr = exports.alloc_f64(len);
  if (!ptr) throw new Error('WASM alloc_f64 failed');
  try {
    return fn(ptr);
  } finally {
    exports.dealloc_f64(ptr, len);
  }
}

export function bsGreeks(isCall, s, k, t, r, q, sigma) {
  if (wasmExports) {
    return withF64Buffer(wasmExports, 6, (outPtr) => {
      wasmExports.bs_greeks(isCall ? 1 : 0, s, k, t, r, q, sigma, outPtr);
      const view = new Float64Array(wasmExports.memory.buffer, outPtr, 6);
      return {
        engine: 'rust-wasm',
        price: view[0],
        delta: view[1],
        gamma: view[2],
        vega: view[3],
        theta: view[4],
        rho: view[5]
      };
    });
  }
  return jsBsGreeks(isCall, s, k, t, r, q, sigma);
}

export function crrBinomial(isCall, isAmerican, s, k, t, r, q, sigma, steps = 200) {
  if (wasmExports) {
    return wasmExports.crr_binomial(isCall ? 1 : 0, isAmerican ? 1 : 0, s, k, t, r, q, sigma, steps);
  }
  return jsCrrBinomial(isCall, isAmerican, s, k, t, r, q, sigma, steps);
}

export function impliedVolatility(isCall, marketPrice, s, k, t, r, q) {
  if (wasmExports) {
    return wasmExports.implied_volatility(isCall ? 1 : 0, marketPrice, s, k, t, r, q);
  }
  return NaN;
}

export function bondMetrics(face, couponRate, ytm, years, freq = 2) {
  if (wasmExports) {
    return withF64Buffer(wasmExports, 5, (outPtr) => {
      wasmExports.bond_metrics(face, couponRate, ytm, years, freq, outPtr);
      const v = new Float64Array(wasmExports.memory.buffer, outPtr, 5);
      return { engine: 'rust-wasm', price: v[0], macDuration: v[1], modDuration: v[2], convexity: v[3], dv01: v[4] };
    });
  }
  return jsBondMetrics(face, couponRate, ytm, years, freq);
}

export function monteCarloGbm(s0, mu, sigma, years, steps, paths, seed = 42) {
  if (wasmExports) {
    return withF64Buffer(wasmExports, 6, (outPtr) => {
      wasmExports.monte_carlo_gbm(s0, mu, sigma, years, steps, paths, BigInt(seed), outPtr);
      const v = new Float64Array(wasmExports.memory.buffer, outPtr, 6);
      return {
        engine: 'rust-wasm',
        mean: v[0],
        median: v[1],
        p05: v[2],
        p95: v[3],
        cvar95: v[4],
        probLoss: v[5]
      };
    });
  }
  return jsMonteCarloGbm(s0, mu, sigma, years, steps, paths, seed);
}

export function efficientFrontierMc(mu, covFlat, rf, nPortfolios = 10000, maxPts = 2500, seed = 2026) {
  const n = mu.length;
  const t0 = typeof performance !== 'undefined' ? performance.now() : Date.now();
  if (wasmExports) {
    const cap = Math.min(maxPts, nPortfolios);
    const block = n + 3;
    const res = withF64Buffer(wasmExports, n, (muPtr) =>
      withF64Buffer(wasmExports, n * n, (covPtr) =>
        withF64Buffer(wasmExports, cap * 3, (ptsPtr) =>
          withF64Buffer(wasmExports, block * 3, (bestPtr) => {
            new Float64Array(wasmExports.memory.buffer, muPtr, n).set(mu);
            new Float64Array(wasmExports.memory.buffer, covPtr, n * n).set(covFlat);
            const written = wasmExports.efficient_frontier_mc(
              n,
              muPtr,
              covPtr,
              rf,
              nPortfolios,
              cap,
              BigInt(seed),
              ptsPtr,
              bestPtr
            );
            const ptsView = new Float64Array(wasmExports.memory.buffer, ptsPtr, written * 3);
            const bestView = new Float64Array(wasmExports.memory.buffer, bestPtr, block * 3);
            const points = [];
            for (let i = 0; i < written; i++) {
              points.push({ ret: ptsView[i * 3], vol: ptsView[i * 3 + 1], sharpe: ptsView[i * 3 + 2] });
            }
            const unpack = (offset) => ({
              weights: Array.from(bestView.slice(offset, offset + n)),
              ret: bestView[offset + n],
              vol: bestView[offset + n + 1],
              sharpe: bestView[offset + n + 2]
            });
            return {
              engine: 'rust-wasm',
              nPortfolios,
              points,
              maxSharpe: unpack(0),
              minVar: unpack(block),
              riskParity: unpack(block * 2)
            };
          })
        )
      )
    );
    res.elapsedMs = (typeof performance !== 'undefined' ? performance.now() : Date.now()) - t0;
    return res;
  }
  const res = jsEfficientFrontierMc(mu, covFlat, rf, nPortfolios, maxPts, seed);
  res.elapsedMs = (typeof performance !== 'undefined' ? performance.now() : Date.now()) - t0;
  return res;
}

export function leveragePathMetrics(prices, lev, expenseAnnual = 0.0095) {
  if (wasmExports) {
    return withF64Buffer(wasmExports, prices.length, (pPtr) =>
      withF64Buffer(wasmExports, 5, (outPtr) => {
        new Float64Array(wasmExports.memory.buffer, pPtr, prices.length).set(prices);
        wasmExports.leverage_path_metrics(prices.length, pPtr, lev, expenseAnnual, outPtr);
        const v = new Float64Array(wasmExports.memory.buffer, outPtr, 5);
        return {
          engine: 'rust-wasm',
          finalMultiple: v[0],
          cagr: v[1],
          maxDrawdown: v[2],
          annualVol: v[3],
          volDragApprox: v[4]
        };
      })
    );
  }
  return jsLeveragePathMetrics(prices, lev, expenseAnnual);
}

// ---------------------------------------------------------------------------
// Deterministic Pure-JS Fallbacks
// ---------------------------------------------------------------------------

function normCdf(x) {
  const sign = x < 0 ? -1 : 1;
  const ax = Math.abs(x) / Math.SQRT2;
  const t = 1 / (1 + 0.3275911 * ax);
  const y = 1 - (((((1.061405429 * t - 1.453152027) * t + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t) * Math.exp(-ax * ax);
  return 0.5 * (1 + sign * y);
}

function normPdf(x) {
  return Math.exp(-0.5 * x * x) / Math.sqrt(2 * Math.PI);
}

function jsBsGreeks(isCall, s, k, t, r, q, sigma) {
  if (t <= 0 || sigma <= 0) {
    const p = isCall ? Math.max(0, s - k) : Math.max(0, k - s);
    return { engine: 'js-fallback', price: p, delta: isCall ? (s > k ? 1 : 0) : (s < k ? -1 : 0), gamma: 0, vega: 0, theta: 0, rho: 0 };
  }
  const st = Math.sqrt(t);
  const d1 = (Math.log(s / k) + (r - q + 0.5 * sigma * sigma) * t) / (sigma * st);
  const d2 = d1 - sigma * st;
  const dq = Math.exp(-q * t);
  const dr = Math.exp(-r * t);
  const pdf = normPdf(d1);
  const price = isCall ? s * dq * normCdf(d1) - k * dr * normCdf(d2) : k * dr * normCdf(-d2) - s * dq * normCdf(-d1);
  const delta = isCall ? dq * normCdf(d1) : dq * (normCdf(d1) - 1);
  const gamma = dq * pdf / (s * sigma * st);
  const vega = (s * dq * pdf * st) / 100;
  const thetaAnn = isCall
    ? -(s * dq * pdf * sigma) / (2 * st) - r * k * dr * normCdf(d2) + q * s * dq * normCdf(d1)
    : -(s * dq * pdf * sigma) / (2 * st) + r * k * dr * normCdf(-d2) - q * s * dq * normCdf(-d1);
  const rho = isCall ? (k * t * dr * normCdf(d2)) / 100 : (-k * t * dr * normCdf(-d2)) / 100;
  return { engine: 'js-fallback', price, delta, gamma, vega, theta: thetaAnn / 365, rho };
}

function jsCrrBinomial(isCall, isAmerican, s, k, t, r, q, sigma, steps) {
  const n = Math.max(1, Math.min(2000, steps | 0));
  const dt = t / n;
  const u = Math.exp(sigma * Math.sqrt(dt));
  const d = 1 / u;
  const disc = Math.exp(-r * dt);
  const p = Math.max(0, Math.min(1, (Math.exp((r - q) * dt) - d) / (u - d)));
  const vals = new Float64Array(n + 1);
  for (let i = 0; i <= n; i++) {
    const spot = s * Math.pow(u, n - i) * Math.pow(d, i);
    vals[i] = isCall ? Math.max(0, spot - k) : Math.max(0, k - spot);
  }
  for (let step = n - 1; step >= 0; step--) {
    for (let i = 0; i <= step; i++) {
      let v = disc * (p * vals[i] + (1 - p) * vals[i + 1]);
      if (isAmerican) {
        const spot = s * Math.pow(u, step - i) * Math.pow(d, i);
        const ex = isCall ? Math.max(0, spot - k) : Math.max(0, k - spot);
        if (ex > v) v = ex;
      }
      vals[i] = v;
    }
  }
  return vals[0];
}

function jsBondMetrics(face, couponRate, ytm, years, freq) {
  const m = Math.max(1, Math.min(12, freq | 0));
  const periods = Math.max(1, Math.round(years * m));
  const c = (face * couponRate) / m;
  const y = ytm / m;
  let price = 0;
  let wt = 0;
  let conv = 0;
  for (let i = 1; i <= periods; i++) {
    const cf = i === periods ? c + face : c;
    const pv = cf * Math.pow(1 + y, -i);
    price += pv;
    wt += (i / m) * pv;
    conv += (pv * i * (i + 1)) / ((1 + y) * (1 + y) * m * m);
  }
  const mac = price > 0 ? wt / price : 0;
  const mod = mac / (1 + y);
  return { engine: 'js-fallback', price, macDuration: mac, modDuration: mod, convexity: price > 0 ? conv / price : 0, dv01: price * mod * 0.0001 };
}

function mulberry32(a) {
  return function () {
    let t = (a += 0x6d2b79f5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return (((t ^ (t >>> 14)) >>> 0) + 0.5) / 4294967296;
  };
}

function jsMonteCarloGbm(s0, mu, sigma, years, steps, paths, seed) {
  const rng = mulberry32(seed | 0);
  const dt = years / steps;
  const drift = (mu - 0.5 * sigma * sigma) * dt;
  const vs = sigma * Math.sqrt(dt);
  const out = new Float64Array(paths);
  let sum = 0;
  let losses = 0;
  for (let p = 0; p < paths; p++) {
    let ls = Math.log(s0);
    for (let s = 0; s < steps; s++) {
      const z = Math.sqrt(-2 * Math.log(rng())) * Math.cos(2 * Math.PI * rng());
      ls += drift + vs * z;
    }
    const v = Math.exp(ls);
    out[p] = v;
    sum += v;
    if (v < s0) losses++;
  }
  out.sort();
  const i05 = Math.floor(paths * 0.05);
  const i95 = Math.min(paths - 1, Math.floor(paths * 0.95));
  let tail = 0;
  for (let i = 0; i <= i05; i++) tail += out[i];
  return {
    engine: 'js-fallback',
    mean: sum / paths,
    median: out[paths >> 1],
    p05: out[i05],
    p95: out[i95],
    cvar95: tail / (i05 + 1),
    probLoss: losses / paths
  };
}

function jsEfficientFrontierMc(mu, covFlat, rf, nPortfolios, maxPts, seed) {
  const n = mu.length;
  const rng = mulberry32(seed | 0);
  const stats = (w) => {
    let ret = 0;
    for (let i = 0; i < n; i++) ret += w[i] * mu[i];
    let v = 0;
    for (let i = 0; i < n; i++) {
      for (let j = 0; j < n; j++) v += w[i] * w[j] * covFlat[i * n + j];
    }
    const vol = Math.sqrt(Math.max(1e-18, v));
    return { ret, vol, sharpe: (ret - rf) / vol };
  };
  let bestS = { weights: new Array(n).fill(1 / n), ret: 0, vol: 1, sharpe: -Infinity };
  let minV = { weights: new Array(n).fill(1 / n), ret: 0, vol: Infinity, sharpe: 0 };
  const cap = Math.min(maxPts, nPortfolios);
  const stride = Math.max(1, Math.floor(nPortfolios / cap));
  const points = [];
  const w = new Array(n);
  for (let it = 0; it < nPortfolios; it++) {
    let sum = 0;
    const pwr = it % 5 === 0 ? 2.5 : 1.0;
    for (let i = 0; i < n; i++) {
      w[i] = Math.pow(-Math.log(rng()), pwr);
      sum += w[i];
    }
    for (let i = 0; i < n; i++) w[i] /= sum;
    const st = stats(w);
    if (st.sharpe > bestS.sharpe) bestS = { weights: w.slice(), ...st };
    if (st.vol < minV.vol) minV = { weights: w.slice(), ...st };
    if (it % stride === 0 && points.length < cap) points.push(st);
  }
  // Risk parity iterative fallback
  let rw = new Array(n);
  let ivSum = 0;
  for (let i = 0; i < n; i++) {
    rw[i] = 1 / Math.sqrt(Math.max(1e-12, covFlat[i * n + i]));
    ivSum += rw[i];
  }
  for (let i = 0; i < n; i++) rw[i] /= ivSum;
  for (let k = 0; k < 200; k++) {
    let pv = 0;
    const sw = new Array(n).fill(0);
    for (let i = 0; i < n; i++) {
      for (let j = 0; j < n; j++) sw[i] += covFlat[i * n + j] * rw[j];
      pv += rw[i] * sw[i];
    }
    let wSum = 0;
    for (let i = 0; i < n; i++) {
      const rc = (rw[i] * sw[i]) / Math.max(1e-18, pv);
      rw[i] = Math.max(1e-6, rw[i] * Math.max(0.5, Math.min(2, Math.sqrt((1 / n) / Math.max(1e-12, rc)))));
      wSum += rw[i];
    }
    for (let i = 0; i < n; i++) rw[i] /= wSum;
  }
  return { engine: 'js-fallback', nPortfolios, points, maxSharpe: bestS, minVar: minV, riskParity: { weights: rw, ...stats(rw) } };
}

function jsLeveragePathMetrics(prices, lev, expenseAnnual) {
  const dailyFee = expenseAnnual / 252;
  let nav = 1;
  let peak = 1;
  let mdd = 0;
  let sumR = 0;
  let sumR2 = 0;
  const n = prices.length - 1;
  for (let i = 1; i < prices.length; i++) {
    const r = prices[i - 1] > 0 ? (prices[i] - prices[i - 1]) / prices[i - 1] : 0;
    sumR += r;
    sumR2 += r * r;
    nav *= 1 + Math.max(-0.9999, lev * r - dailyFee);
    if (nav > peak) peak = nav;
    const dd = (peak - nav) / peak;
    if (dd > mdd) mdd = dd;
  }
  const mean = sumR / n;
  const annVol = Math.sqrt(Math.max(0, sumR2 / n - mean * mean)) * Math.sqrt(252);
  const years = n / 252;
  return {
    engine: 'js-fallback',
    finalMultiple: nav,
    cagr: years > 0 && nav > 0 ? Math.pow(nav, 1 / years) - 1 : -1,
    maxDrawdown: mdd,
    annualVol: annVol,
    volDragApprox: 0.5 * lev * (lev - 1) * annVol * annVol
  };
}
