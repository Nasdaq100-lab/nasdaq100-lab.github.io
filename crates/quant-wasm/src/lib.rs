//! Zero-dependency Rust -> WebAssembly quantitative finance engine.
//!
//! Exports C-ABI functions for:
//! - Black-Scholes pricing & 5 Greeks (Delta, Gamma, Vega, Theta, Rho)
//! - Cox-Ross-Rubinstein (CRR) binomial tree for European & American options
//! - Implied volatility solver (hybrid Newton-Raphson + bisection)
//! - Fixed-income analytics (Price, Macaulay/Modified Duration, Convexity, DV01)
//! - High-speed Monte Carlo GBM simulation (xoshiro256** + Box-Muller)
//! - Efficient Frontier Monte Carlo + Equal Risk Contribution (Risk Parity) optimizer
//! - Daily leveraged ETF path & volatility-drag analytics

use std::alloc::{alloc, dealloc, Layout};
use std::f64::consts::{FRAC_1_SQRT_2, PI};
use std::slice;

const SQRT_2PI: f64 = 2.5066282746310002;

// ---------------------------------------------------------------------------
// Linear memory helpers for JS <-> WASM f64 buffers
// ---------------------------------------------------------------------------

#[no_mangle]
pub extern "C" fn alloc_f64(len: usize) -> *mut f64 {
    if len == 0 {
        return std::ptr::null_mut();
    }
    let layout = match Layout::array::<f64>(len) {
        Ok(l) => l,
        Err(_) => return std::ptr::null_mut(),
    };
    unsafe { alloc(layout) as *mut f64 }
}

#[no_mangle]
pub extern "C" fn dealloc_f64(ptr: *mut f64, len: usize) {
    if ptr.is_null() || len == 0 {
        return;
    }
    if let Ok(layout) = Layout::array::<f64>(len) {
        unsafe { dealloc(ptr as *mut u8, layout) };
    }
}

// ---------------------------------------------------------------------------
// Math & PRNG primitives (deterministic xoshiro256**)
// ---------------------------------------------------------------------------

#[inline]
fn norm_pdf(x: f64) -> f64 {
    (-0.5 * x * x).exp() / SQRT_2PI
}

/// Abramowitz & Stegun 7.1.26 erf approximation (max error < 1.5e-7).
#[inline]
fn erf_approx(x: f64) -> f64 {
    let sign = if x < 0.0 { -1.0 } else { 1.0 };
    let ax = x.abs();
    let t = 1.0 / (1.0 + 0.3275911 * ax);
    let y = 1.0
        - (((((1.061405429 * t - 1.453152027) * t) + 1.421413741) * t - 0.284496736) * t
            + 0.254829592)
            * t
            * (-ax * ax).exp();
    sign * y
}

#[inline]
fn norm_cdf(x: f64) -> f64 {
    0.5 * (1.0 + erf_approx(x * FRAC_1_SQRT_2))
}

struct Xoshiro256 {
    s: [u64; 4],
}

impl Xoshiro256 {
    fn from_seed(mut seed: u64) -> Self {
        if seed == 0 {
            seed = 0x9e37_79b9_7f4a_7c15;
        }
        let mut s = [0u64; 4];
        for slot in &mut s {
            // SplitMix64 seeding
            seed = seed.wrapping_add(0x9e37_79b9_7f4a_7c15);
            let mut z = seed;
            z = (z ^ (z >> 30)).wrapping_mul(0xbf58_476d_1ce4_e5b9);
            z = (z ^ (z >> 27)).wrapping_mul(0x94d0_49bb_1331_11eb);
            *slot = z ^ (z >> 31);
        }
        Self { s }
    }

    #[inline]
    fn next_u64(&mut self) -> u64 {
        let result = (self.s[1].wrapping_mul(5)).rotate_left(7).wrapping_mul(9);
        let t = self.s[1] << 17;
        self.s[2] ^= self.s[0];
        self.s[3] ^= self.s[1];
        self.s[1] ^= self.s[2];
        self.s[0] ^= self.s[3];
        self.s[2] ^= t;
        self.s[3] = self.s[3].rotate_left(45);
        result
    }

    #[inline]
    fn next_f64(&mut self) -> f64 {
        // Uniform in (0, 1) excluding exact 0.0 for safe log()
        let v = (self.next_u64() >> 11) as f64 * (1.0 / 9007199254740992.0);
        if v <= 1e-15 { 1e-15 } else { v }
    }

    #[inline]
    fn next_normal(&mut self) -> f64 {
        let u1 = self.next_f64();
        let u2 = self.next_f64();
        (-2.0 * u1.ln()).sqrt() * (2.0 * PI * u2).cos()
    }
}

// ---------------------------------------------------------------------------
// 1. Black-Scholes pricing & Greeks
// ---------------------------------------------------------------------------

#[no_mangle]
pub extern "C" fn bs_price(
    is_call: i32,
    s: f64,
    k: f64,
    t: f64,
    r: f64,
    q: f64,
    sigma: f64,
) -> f64 {
    if s <= 0.0 || k <= 0.0 {
        return 0.0;
    }
    if t <= 0.0 || sigma <= 0.0 {
        let disc_s = s * (-q * t.max(0.0)).exp();
        let disc_k = k * (-r * t.max(0.0)).exp();
        return if is_call != 0 {
            (disc_s - disc_k).max(0.0)
        } else {
            (disc_k - disc_s).max(0.0)
        };
    }
    let sqrt_t = t.sqrt();
    let d1 = ((s / k).ln() + (r - q + 0.5 * sigma * sigma) * t) / (sigma * sqrt_t);
    let d2 = d1 - sigma * sqrt_t;
    let df_q = (-q * t).exp();
    let df_r = (-r * t).exp();
    if is_call != 0 {
        s * df_q * norm_cdf(d1) - k * df_r * norm_cdf(d2)
    } else {
        k * df_r * norm_cdf(-d2) - s * df_q * norm_cdf(-d1)
    }
}

/// Writes [price, delta, gamma, vega_per_1pct, theta_per_day, rho_per_1pct] to out_ptr (len >= 6).
#[no_mangle]
pub extern "C" fn bs_greeks(
    is_call: i32,
    s: f64,
    k: f64,
    t: f64,
    r: f64,
    q: f64,
    sigma: f64,
    out_ptr: *mut f64,
) {
    if out_ptr.is_null() {
        return;
    }
    let out = unsafe { slice::from_raw_parts_mut(out_ptr, 6) };
    let price = bs_price(is_call, s, k, t, r, q, sigma);
    if s <= 0.0 || k <= 0.0 || t <= 0.0 || sigma <= 0.0 {
        out[0] = price;
        out[1] = if is_call != 0 {
            if s > k { 1.0 } else { 0.0 }
        } else if s < k {
            -1.0
        } else {
            0.0
        };
        out[2] = 0.0;
        out[3] = 0.0;
        out[4] = 0.0;
        out[5] = 0.0;
        return;
    }
    let sqrt_t = t.sqrt();
    let d1 = ((s / k).ln() + (r - q + 0.5 * sigma * sigma) * t) / (sigma * sqrt_t);
    let d2 = d1 - sigma * sqrt_t;
    let df_q = (-q * t).exp();
    let df_r = (-r * t).exp();
    let pdf_d1 = norm_pdf(d1);

    let delta = if is_call != 0 {
        df_q * norm_cdf(d1)
    } else {
        df_q * (norm_cdf(d1) - 1.0)
    };
    let gamma = df_q * pdf_d1 / (s * sigma * sqrt_t);
    let vega = (s * df_q * pdf_d1 * sqrt_t) / 100.0;
    let theta_annual = if is_call != 0 {
        -(s * df_q * pdf_d1 * sigma) / (2.0 * sqrt_t) - r * k * df_r * norm_cdf(d2)
            + q * s * df_q * norm_cdf(d1)
    } else {
        -(s * df_q * pdf_d1 * sigma) / (2.0 * sqrt_t) + r * k * df_r * norm_cdf(-d2)
            - q * s * df_q * norm_cdf(-d1)
    };
    let rho = if is_call != 0 {
        (k * t * df_r * norm_cdf(d2)) / 100.0
    } else {
        (-k * t * df_r * norm_cdf(-d2)) / 100.0
    };

    out[0] = price;
    out[1] = delta;
    out[2] = gamma;
    out[3] = vega;
    out[4] = theta_annual / 365.0;
    out[5] = rho;
}

// ---------------------------------------------------------------------------
// 2. Cox-Ross-Rubinstein (CRR) Binomial Tree (European & American)
// ---------------------------------------------------------------------------

#[no_mangle]
pub extern "C" fn crr_binomial(
    is_call: i32,
    is_american: i32,
    s: f64,
    k: f64,
    t: f64,
    r: f64,
    q: f64,
    sigma: f64,
    steps: u32,
) -> f64 {
    if s <= 0.0 || k <= 0.0 {
        return 0.0;
    }
    let n = steps.clamp(1, 2000) as usize;
    if t <= 0.0 || sigma <= 0.0 {
        return bs_price(is_call, s, k, t, r, q, sigma);
    }
    let dt = t / (n as f64);
    let u = (sigma * dt.sqrt()).exp();
    let d = 1.0 / u;
    let disc = (-r * dt).exp();
    let p = (((r - q) * dt).exp() - d) / (u - d);
    let p = p.clamp(0.0, 1.0);
    let q_prob = 1.0 - p;

    let mut vals = vec![0.0f64; n + 1];
    for i in 0..=n {
        let spot = s * u.powi((n - i) as i32) * d.powi(i as i32);
        vals[i] = if is_call != 0 {
            (spot - k).max(0.0)
        } else {
            (k - spot).max(0.0)
        };
    }

    for step in (0..n).rev() {
        for i in 0..=step {
            let cont = disc * (p * vals[i] + q_prob * vals[i + 1]);
            if is_american != 0 {
                let spot = s * u.powi((step - i) as i32) * d.powi(i as i32);
                let exer = if is_call != 0 {
                    (spot - k).max(0.0)
                } else {
                    (k - spot).max(0.0)
                };
                vals[i] = cont.max(exer);
            } else {
                vals[i] = cont;
            }
        }
    }
    vals[0]
}

// ---------------------------------------------------------------------------
// 3. Implied Volatility Solver (Hybrid Newton-Raphson + Bisection)
// ---------------------------------------------------------------------------

#[no_mangle]
pub extern "C" fn implied_volatility(
    is_call: i32,
    market_price: f64,
    s: f64,
    k: f64,
    t: f64,
    r: f64,
    q: f64,
) -> f64 {
    if market_price <= 0.0 || s <= 0.0 || k <= 0.0 || t <= 0.0 {
        return f64::NAN;
    }
    let mut lo = 1e-5;
    let mut hi = 5.0;
    let mut sigma = 0.25;
    let sqrt_t = t.sqrt();
    let df_q = (-q * t).exp();

    for _ in 0..64 {
        let price = bs_price(is_call, s, k, t, r, q, sigma);
        let diff = price - market_price;
        if diff.abs() < 1e-8 {
            return sigma;
        }
        if diff > 0.0 {
            hi = sigma;
        } else {
            lo = sigma;
        }
        let d1 = ((s / k).ln() + (r - q + 0.5 * sigma * sigma) * t) / (sigma * sqrt_t);
        let vega = s * df_q * norm_pdf(d1) * sqrt_t;
        if vega > 1e-10 {
            let next = sigma - diff / vega;
            if next > lo && next < hi {
                sigma = next;
            } else {
                sigma = 0.5 * (lo + hi);
            }
        } else {
            sigma = 0.5 * (lo + hi);
        }
    }
    sigma
}

// ---------------------------------------------------------------------------
// 4. Fixed-Income Bond Analytics
// ---------------------------------------------------------------------------

/// Writes [price, mac_duration, mod_duration, convexity, dv01] to out_ptr (len >= 5).
#[no_mangle]
pub extern "C" fn bond_metrics(
    face: f64,
    coupon_rate: f64,
    ytm: f64,
    years: f64,
    freq: u32,
    out_ptr: *mut f64,
) {
    if out_ptr.is_null() {
        return;
    }
    let out = unsafe { slice::from_raw_parts_mut(out_ptr, 5) };
    let m = freq.clamp(1, 12) as f64;
    let periods = (years * m).round().max(1.0) as u32;
    let c = face * coupon_rate / m;
    let y = ytm / m;

    let mut price = 0.0;
    let mut weighted_t = 0.0;
    let mut conv_sum = 0.0;

    for i in 1..=periods {
        let cf = if i == periods { c + face } else { c };
        let df = (1.0 + y).powi(-(i as i32));
        let pv = cf * df;
        price += pv;
        let t_yr = (i as f64) / m;
        weighted_t += t_yr * pv;
        let fi = i as f64;
        conv_sum += pv * fi * (fi + 1.0) / ((1.0 + y) * (1.0 + y) * m * m);
    }

    let mac_dur = if price > 0.0 { weighted_t / price } else { 0.0 };
    let mod_dur = mac_dur / (1.0 + y);
    let convexity = if price > 0.0 { conv_sum / price } else { 0.0 };
    let dv01 = price * mod_dur * 0.0001;

    out[0] = price;
    out[1] = mac_dur;
    out[2] = mod_dur;
    out[3] = convexity;
    out[4] = dv01;
}

// ---------------------------------------------------------------------------
// 5. High-Speed Monte Carlo GBM Simulation
// ---------------------------------------------------------------------------

/// Writes [mean, median, p05, p95, cvar95, prob_loss] to out_ptr (len >= 6).
#[no_mangle]
pub extern "C" fn monte_carlo_gbm(
    s0: f64,
    mu: f64,
    sigma: f64,
    years: f64,
    steps: u32,
    paths: u32,
    seed: u64,
    out_ptr: *mut f64,
) {
    if out_ptr.is_null() || paths == 0 || steps == 0 {
        return;
    }
    let out = unsafe { slice::from_raw_parts_mut(out_ptr, 6) };
    let n_paths = paths.clamp(10, 100_000) as usize;
    let n_steps = steps.clamp(1, 2520) as usize;
    let dt = years / (n_steps as f64);
    let drift = (mu - 0.5 * sigma * sigma) * dt;
    let vol_step = sigma * dt.sqrt();

    let mut rng = Xoshiro256::from_seed(seed);
    let mut terminals = Vec::with_capacity(n_paths);
    let mut sum = 0.0;
    let mut loss_count = 0usize;

    for _ in 0..n_paths {
        let mut log_s = s0.ln();
        for _ in 0..n_steps {
            log_s += drift + vol_step * rng.next_normal();
        }
        let end_val = log_s.exp();
        sum += end_val;
        if end_val < s0 {
            loss_count += 1;
        }
        terminals.push(end_val);
    }

    terminals.sort_by(|a, b| a.total_cmp(b));
    let mean = sum / (n_paths as f64);
    let median = terminals[n_paths / 2];
    let idx05 = ((n_paths as f64) * 0.05).floor() as usize;
    let idx95 = (((n_paths as f64) * 0.95).floor() as usize).min(n_paths - 1);
    let p05 = terminals[idx05];
    let p95 = terminals[idx95];

    let tail_n = (idx05 + 1).max(1);
    let cvar95: f64 = terminals[..tail_n].iter().sum::<f64>() / (tail_n as f64);
    let prob_loss = (loss_count as f64) / (n_paths as f64);

    out[0] = mean;
    out[1] = median;
    out[2] = p05;
    out[3] = p95;
    out[4] = cvar95;
    out[5] = prob_loss;
}

// ---------------------------------------------------------------------------
// 6. Efficient Frontier Monte Carlo + Equal Risk Contribution (Risk Parity)
// ---------------------------------------------------------------------------

fn portfolio_stats(w: &[f64], mu: &[f64], cov: &[f64], rf: f64) -> (f64, f64, f64) {
    let n = w.len();
    let mut ret = 0.0;
    for i in 0..n {
        ret += w[i] * mu[i];
    }
    let mut var = 0.0;
    for i in 0..n {
        let wi = w[i];
        let row = i * n;
        for j in 0..n {
            var += wi * w[j] * cov[row + j];
        }
    }
    let vol = var.max(1e-18).sqrt();
    let sharpe = (ret - rf) / vol;
    (ret, vol, sharpe)
}

/// Cyclical coordinate-style iterative Equal Risk Contribution (Risk Parity) solver.
fn solve_risk_parity(cov: &[f64], n: usize) -> Vec<f64> {
    let mut w = vec![1.0 / (n as f64); n];
    // Start from inverse-volatility weights for fast convergence
    let mut inv_vol_sum = 0.0;
    for i in 0..n {
        let iv = 1.0 / cov[i * n + i].max(1e-12).sqrt();
        w[i] = iv;
        inv_vol_sum += iv;
    }
    for x in &mut w {
        *x /= inv_vol_sum;
    }

    let target_rc = 1.0 / (n as f64);
    let mut sigma_w = vec![0.0f64; n];
    for _ in 0..200 {
        let mut port_var = 0.0;
        for i in 0..n {
            let mut s = 0.0;
            let row = i * n;
            for j in 0..n {
                s += cov[row + j] * w[j];
            }
            sigma_w[i] = s;
            port_var += w[i] * s;
        }
        if port_var <= 1e-18 {
            break;
        }
        let mut max_err = 0.0f64;
        let mut w_sum = 0.0;
        for i in 0..n {
            let rc_share = (w[i] * sigma_w[i]) / port_var;
            let err = (rc_share - target_rc).abs();
            if err > max_err {
                max_err = err;
            }
            let ratio = (target_rc / rc_share.max(1e-12)).sqrt().clamp(0.5, 2.0);
            w[i] = (w[i] * ratio).max(1e-6);
            w_sum += w[i];
        }
        for x in &mut w {
            *x /= w_sum;
        }
        if max_err < 1e-7 {
            break;
        }
    }
    w
}

/// Runs `n_portfolios` Dirichlet Monte Carlo portfolios + Risk Parity optimization.
///
/// Output layouts:
/// - `out_pts_ptr`: `max_pts * 3` floats storing `[ret, vol, sharpe]` for scatter plot
/// - `out_best_ptr`: `3 * (n_assets + 3)` floats:
///   [0..n+3]: Max Sharpe weights (n) + [ret, vol, sharpe]
///   [n+3..2*(n+3)]: Min Variance weights (n) + [ret, vol, sharpe]
///   [2*(n+3)..3*(n+3)]: Risk Parity weights (n) + [ret, vol, sharpe]
///
/// Returns actual number of scatter points written.
#[no_mangle]
pub extern "C" fn efficient_frontier_mc(
    n_assets: usize,
    mu_ptr: *const f64,
    cov_ptr: *const f64,
    rf: f64,
    n_portfolios: u32,
    max_pts: u32,
    seed: u64,
    out_pts_ptr: *mut f64,
    out_best_ptr: *mut f64,
) -> u32 {
    if n_assets == 0
        || n_assets > 32
        || mu_ptr.is_null()
        || cov_ptr.is_null()
        || out_pts_ptr.is_null()
        || out_best_ptr.is_null()
    {
        return 0;
    }
    let mu = unsafe { slice::from_raw_parts(mu_ptr, n_assets) };
    let cov = unsafe { slice::from_raw_parts(cov_ptr, n_assets * n_assets) };
    let total = n_portfolios.clamp(100, 100_000) as usize;
    let cap_pts = (max_pts as usize).min(total);
    let out_pts = unsafe { slice::from_raw_parts_mut(out_pts_ptr, cap_pts * 3) };
    let block = n_assets + 3;
    let out_best = unsafe { slice::from_raw_parts_mut(out_best_ptr, block * 3) };

    let mut rng = Xoshiro256::from_seed(seed);
    let mut w = vec![0.0f64; n_assets];

    let mut best_sharpe_val = f64::NEG_INFINITY;
    let mut best_sharpe_w = vec![1.0 / (n_assets as f64); n_assets];
    let mut best_sharpe_stats = (0.0, 0.0, 0.0);

    let mut min_vol_val = f64::INFINITY;
    let mut min_vol_w = vec![1.0 / (n_assets as f64); n_assets];
    let mut min_vol_stats = (0.0, 0.0, 0.0);

    let stride = (total / cap_pts.max(1)).max(1);
    let mut written = 0usize;

    for iter in 0..total {
        // Sample Dirichlet(1,...,1) via -ln(U) and occasional concentrated corners
        let mut sum = 0.0;
        let power = if iter % 5 == 0 { 2.5 } else { 1.0 };
        for i in 0..n_assets {
            let e = (-rng.next_f64().ln()).powf(power);
            w[i] = e;
            sum += e;
        }
        for i in 0..n_assets {
            w[i] /= sum;
        }

        let (ret, vol, sharpe) = portfolio_stats(&w, mu, cov, rf);
        if sharpe > best_sharpe_val {
            best_sharpe_val = sharpe;
            best_sharpe_w.copy_from_slice(&w);
            best_sharpe_stats = (ret, vol, sharpe);
        }
        if vol < min_vol_val {
            min_vol_val = vol;
            min_vol_w.copy_from_slice(&w);
            min_vol_stats = (ret, vol, sharpe);
        }

        if iter % stride == 0 && written < cap_pts {
            let base = written * 3;
            out_pts[base] = ret;
            out_pts[base + 1] = vol;
            out_pts[base + 2] = sharpe;
            written += 1;
        }
    }

    let rp_w = solve_risk_parity(cov, n_assets);
    let rp_stats = portfolio_stats(&rp_w, mu, cov, rf);

    // Pack Max Sharpe
    out_best[0..n_assets].copy_from_slice(&best_sharpe_w);
    out_best[n_assets] = best_sharpe_stats.0;
    out_best[n_assets + 1] = best_sharpe_stats.1;
    out_best[n_assets + 2] = best_sharpe_stats.2;

    // Pack Min Variance
    let o1 = block;
    out_best[o1..o1 + n_assets].copy_from_slice(&min_vol_w);
    out_best[o1 + n_assets] = min_vol_stats.0;
    out_best[o1 + n_assets + 1] = min_vol_stats.1;
    out_best[o1 + n_assets + 2] = min_vol_stats.2;

    // Pack Risk Parity
    let o2 = block * 2;
    out_best[o2..o2 + n_assets].copy_from_slice(&rp_w);
    out_best[o2 + n_assets] = rp_stats.0;
    out_best[o2 + n_assets + 1] = rp_stats.1;
    out_best[o2 + n_assets + 2] = rp_stats.2;

    written as u32
}

// ---------------------------------------------------------------------------
// 7. Daily Leveraged ETF Path & Volatility Drag Analytics
// ---------------------------------------------------------------------------

/// Writes [final_multiple, cagr, max_drawdown, annual_vol, vol_drag_approx] to out_ptr (len >= 5).
#[no_mangle]
pub extern "C" fn leverage_path_metrics(
    len: usize,
    prices_ptr: *const f64,
    lev: f64,
    expense_annual: f64,
    out_ptr: *mut f64,
) {
    if len < 2 || prices_ptr.is_null() || out_ptr.is_null() {
        return;
    }
    let prices = unsafe { slice::from_raw_parts(prices_ptr, len) };
    let out = unsafe { slice::from_raw_parts_mut(out_ptr, 5) };

    let daily_fee = expense_annual / 252.0;
    let mut nav = 1.0;
    let mut peak = 1.0;
    let mut max_dd = 0.0;
    let mut sum_r = 0.0;
    let mut sum_r2 = 0.0;
    let n_ret = (len - 1) as f64;

    for i in 1..len {
        let r = if prices[i - 1] > 0.0 {
            (prices[i] - prices[i - 1]) / prices[i - 1]
        } else {
            0.0
        };
        sum_r += r;
        sum_r2 += r * r;
        let lev_r = (lev * r - daily_fee).max(-0.9999);
        nav *= 1.0 + lev_r;
        if nav > peak {
            peak = nav;
        }
        let dd = (peak - nav) / peak;
        if dd > max_dd {
            max_dd = dd;
        }
    }

    let mean_r = sum_r / n_ret;
    let var_r = (sum_r2 / n_ret - mean_r * mean_r).max(0.0);
    let ann_vol = var_r.sqrt() * 252.0f64.sqrt();
    let years = n_ret / 252.0;
    let cagr = if years > 0.0 && nav > 0.0 {
        nav.powf(1.0 / years) - 1.0
    } else {
        -1.0
    };
    let vol_drag = 0.5 * lev * (lev - 1.0) * ann_vol * ann_vol;

    out[0] = nav;
    out[1] = cagr;
    out[2] = max_dd;
    out[3] = ann_vol;
    out[4] = vol_drag;
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_bs_put_call_parity() {
        let s = 100.0;
        let k = 100.0;
        let t = 1.0;
        let r = 0.05;
        let q = 0.01;
        let sigma = 0.2;
        let c = bs_price(1, s, k, t, r, q, sigma);
        let p = bs_price(0, s, k, t, r, q, sigma);
        let lhs = c - p;
        let rhs = s * (-q * t).exp() - k * (-r * t).exp();
        assert!((lhs - rhs).abs() < 1e-6, "parity mismatch: {lhs} vs {rhs}");
    }

    #[test]
    fn test_american_put_ge_european() {
        let eu = crr_binomial(0, 0, 100.0, 110.0, 1.0, 0.05, 0.0, 0.25, 200);
        let am = crr_binomial(0, 1, 100.0, 110.0, 1.0, 0.05, 0.0, 0.25, 200);
        assert!(am >= eu - 1e-9);
    }

    #[test]
    fn test_iv_roundtrip() {
        let price = bs_price(1, 105.0, 100.0, 0.5, 0.04, 0.0, 0.32);
        let iv = implied_volatility(1, price, 105.0, 100.0, 0.5, 0.04, 0.0);
        assert!((iv - 0.32).abs() < 1e-5, "iv={iv}");
    }

    #[test]
    fn test_risk_parity_equal_rc() {
        let cov = [0.04, 0.006, 0.006, 0.09];
        let w = solve_risk_parity(&cov, 2);
        assert!((w[0] + w[1] - 1.0).abs() < 1e-6);
        let sw0 = cov[0] * w[0] + cov[1] * w[1];
        let sw1 = cov[2] * w[0] + cov[3] * w[1];
        let rc0 = w[0] * sw0;
        let rc1 = w[1] * sw1;
        assert!((rc0 - rc1).abs() < 1e-6, "rc0={rc0} rc1={rc1}");
    }
}
