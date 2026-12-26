// 한 번에 사기와 나눠 사기 비교. 돈의 단위는 만원입니다.
import { normals } from '../ui.js';

/** prices: 매달 첫날 가격(처음 = 1). 나눠 살 때 아직 안 쓴 돈은 예금에 두고 이자를 받습니다. */
export function run({ prices, total, split, cashRate, fee }) {
  const n = Math.min(split, prices.length - 1);
  const m = (1 + cashRate) ** (1 / 12);
  const lumpUnits = (total * (1 - fee)) / prices[0];
  let cash = total;
  let units = 0;
  const lump = [];
  const dca = [];
  prices.forEach((p, i) => {
    if (i) cash *= m;
    if (i < n) {
      const buy = cash / (n - i); // 남은 돈을 남은 횟수로 나눠 이자까지 모두 씁니다
      cash -= buy;
      units += (buy * (1 - fee)) / p;
    }
    lump.push(lumpUnits * p);
    dca.push(units * p + cash);
  });
  return { lump, dca };
}
export const drawdown = (v) => {
  let top = v[0];
  let worst = 0;
  for (const x of v) {
    top = Math.max(top, x);
    worst = Math.min(worst, x / top - 1);
  }
  return worst;
};
// 정해진 모양의 시장: t는 0(시작)~1(끝), 값은 처음 가격의 배수
const line = (...pts) => (t) => {
  const i = Math.max(1, pts.findIndex(([x]) => x >= t));
  const [[x0, y0], [x1, y1]] = [pts[i - 1], pts[i]];
  return y0 + ((y1 - y0) * (t - x0)) / (x1 - x0);
};
export const SHAPES = {
  up: ['꾸준히 오름', line([0, 1], [1, 1.4])],
  dip: ['떨어졌다가 회복', line([0, 1], [0.3, 0.65], [1, 1.15])],
  flat: ['오르내리다 제자리', (t) => 1 + 0.15 * Math.sin(t * Math.PI * 4)],
  down: ['계속 떨어짐', line([0, 1], [1, 0.7])],
  peak: ['올랐다가 폭락', line([0, 1], [0.6, 1.45], [1, 0.9])]
};
export const shapePrices = (id, months) => Array.from({ length: months + 1 }, (_, i) => SHAPES[id][1](i / months));

/** 같은 평균·변동성을 가진 시장을 무작위로 여러 번 만들어 비교합니다. */
export function trials({ count = 2000, months, mean, vol, seed = 7, ...rest }) {
  const z = normals(seed);
  const drift = Math.log(1 + mean) / 12 - vol ** 2 / 24;
  const out = { lump: [], dca: [], wins: 0 };
  for (let k = 0; k < count; k++) {
    const prices = [1];
    for (let i = 0; i < months; i++) prices.push(prices[i] * Math.exp(drift + (vol / Math.sqrt(12)) * z()));
    const r = run({ prices, ...rest });
    const [a, b] = [r.lump.at(-1), r.dca.at(-1)];
    out.lump.push(a);
    out.dca.push(b);
    if (a > b) out.wins++;
  }
  const q = (v, p) => [...v].sort((x, y) => x - y)[Math.floor(p * (v.length - 1))];
  const sum = (v) => ({ bad: q(v, 0.1), mid: q(v, 0.5), good: q(v, 0.9) });
  return { win: out.wins / count, lump: sum(out.lump), dca: sum(out.dca) };
}
