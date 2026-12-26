import { $, guard, lines, num, pct, read, start, won } from '../ui.js';
import { SHAPES, drawdown, run, shapePrices, trials } from './model.js';

let shape = 'dip';
$('#shapes').innerHTML = Object.entries(SHAPES).map(([k, [name]]) => `<button type="button" data-shape="${k}">${name}</button>`).join('');
$('#shapes').addEventListener('click', (e) => {
  if (!e.target.dataset.shape) return;
  shape = e.target.dataset.shape;
  draw();
});
const row = (name, ...cells) => `<tr><th>${name}</th>${cells.map((c) => `<td>${c}</td>`).join('')}</tr>`;
const table = (head, body) => `<table class="out"><thead><tr><th></th>${head.map((h) => `<th>${h}</th>`).join('')}</tr></thead><tbody>${body}</tbody></table>`;

function draw() {
  document.querySelectorAll('[data-shape]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.shape === shape)));
  guard($('#shape-out'), () => {
    $('#chart').innerHTML = '';
    const months = Math.round(read('years') * 12);
    const o = { total: read('total'), split: Math.round(read('split')), cashRate: read('cash') / 100, fee: read('fee') / 100 };
    if (o.split > months) throw new RangeError(`나눠 사는 달 수가 지켜볼 기간(${months}달)보다 깁니다. 둘 중 하나를 바꿔 주세요.`);
    const r = run({ prices: shapePrices(shape, months), ...o });
    const [a, b] = [r.lump.at(-1), r.dca.at(-1)];
    const gap = Math.abs(a - b);
    $('#shape-out').innerHTML = `<p class="big">${gap < 0.5 ? '두 방법의 결과가 거의 같습니다.' : `${a > b ? '한 번에 산' : '나눠 산'} 쪽이 ${won(gap)} 더 많습니다.`}</p>
      ${table(['한 번에', `${o.split}달에 나눠`], row('마지막 금액', won(a), won(b)) + row('수익률', pct(a / o.total - 1), pct(b / o.total - 1)) + row('가장 크게 떨어진 폭', pct(drawdown(r.lump)), pct(drawdown(r.dca))))}`;
    lines($('#chart'), [{ name: '한 번에', values: r.lump }, { name: '나눠서', values: r.dca }], { base: o.total, format: (v) => num(v), label: (t) => (t ? `${num(t * months)}달` : '시작') });
  });
  guard($('#trials'), () => {
    const months = Math.round(read('years') * 12);
    const t = trials({ months, mean: read('mean') / 100, vol: read('vol') / 100, total: read('total'), split: Math.min(months, Math.round(read('split'))), cashRate: read('cash') / 100, fee: read('fee') / 100 });
    $('#trials').innerHTML = `<p class="big">2,000번 중 ${num(t.win * 100)}%는 한 번에 산 쪽이 더 많았습니다.</p>
      ${table(['한 번에', '나눠서'], row('운이 나쁠 때 (하위 10%)', won(t.lump.bad), won(t.dca.bad)) + row('가운데', won(t.lump.mid), won(t.dca.mid)) + row('운이 좋을 때 (상위 10%)', won(t.lump.good), won(t.dca.good)))}`;
  });
}
start(draw);
