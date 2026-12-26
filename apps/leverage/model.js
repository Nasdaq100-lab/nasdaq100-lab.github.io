// 레버리지 ETF: 매일 지수 움직임의 L배를 따라가는 상품. 비율은 모두 소수(0.1 = 10%)입니다.
import { normals } from '../ui.js';
export const DAYS = 252;

/** 처음과 끝, 변동성이 정확히 맞는 지수의 하루 로그수익률 */
export function indexPath({ years, total, vol, seed }) {
  const n = Math.max(2, Math.round(years * DAYS));
  const z = normals(seed);
  const raw = Array.from({ length: n }, z);
  const avg = raw.reduce((a, b) => a + b, 0) / n;
  const sd = Math.sqrt(raw.reduce((a, b) => a + (b - avg) ** 2, 0) / n);
  return raw.map((x) => ((x - avg) / sd) * (vol / Math.sqrt(DAYS)) + Math.log(1 + total) / n);
}
/** 하루 비용: 보수 + 빌린 돈의 이자. 인버스(L<0)는 반대로 이자를 받습니다. */
const cost = (L, fee, rate) => fee + (L - 1) * rate;
export function follow({ returns, L, fee, rate }) {
  const day = cost(L, fee, rate) / DAYS;
  const idx = [1];
  const etf = [1];
  returns.forEach((x, i) => {
    idx.push(idx[i] * Math.exp(x));
    etf.push(etf[i] * Math.max(0, 1 + L * (Math.exp(x) - 1) - day));
  });
  return { idx, etf };
}
/** 지수 수익률과 변동성만으로 구하는 근사 수익률 */
export const expected = ({ total, vol, years, L, fee, rate }) => (1 + total) ** L * Math.exp((-(L * (L - 1)) / 2) * vol ** 2 * years - cost(L, fee, rate) * years) - 1;
/** 상품이 본전이 되는 지수 수익률 */
export const breakEven = ({ vol, years, L, fee, rate }) => Math.exp((((L * (L - 1)) / 2) * vol ** 2 * years + cost(L, fee, rate) * years) / L) - 1;
