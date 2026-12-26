import { $, guard, lines, num, pct, read, start } from '../ui.js';
import { breakEven, expected, follow, indexPath } from './model.js';

let seed = 3;
const name = (L) => ({ 2: '2배', 3: '3배', '-1': '인버스', '-2': '곱버스' })[L];
const color = (v) => `<span class="${v >= 0 ? 'up' : 'down'}">${pct(v)}</span>`;
function draw() {
  const L = Number($('#L').value);
  const back = 1 / 0.9 - 1;
  $('#two').innerHTML = `<table class="out"><thead><tr><th></th><th>지수</th><th>${name(L)} 상품</th></tr></thead><tbody>
    <tr><th>시작</th><td>100</td><td>100</td></tr><tr><th>첫날 지수가 10% 떨어짐</th><td>90</td><td>${num(100 * (1 - 0.1 * L), 1)}</td></tr>
    <tr><th>다음 날 지수가 ${num(back * 100, 1)}% 올라 제자리</th><td>100</td><td><strong>${num(100 * (1 - 0.1 * L) * (1 + back * L), 1)}</strong></td></tr></tbody></table>
    <p class="about">상품은 하루 움직임만 ${L}배로 따라갑니다. 떨어진 뒤에는 줄어든 돈으로 다시 시작하므로, 지수가 돌아와도 본전이 안 됩니다. 비용을 빼지 않은 계산입니다.</p>`;
  guard($('#out'), () => {
    $('#chart').innerHTML = '';
    const o = { L, years: read('years'), total: read('total') / 100, vol: read('vol') / 100, fee: read('fee') / 100, rate: read('rate') / 100 };
    const r = follow({ returns: indexPath({ ...o, seed }), ...o });
    const got = r.etf.at(-1) - 1;
    const need = breakEven(o);
    $('#out').innerHTML = `<p class="big">지수가 ${pct(o.total)}일 때 ${name(L)} 상품은 ${color(got)}입니다.</p>
      <table class="out"><tbody><tr><th>지수 수익률에 그냥 ${L}배를 하면</th><td>${pct(o.total * L || 0)}</td></tr><tr><th>상품이 가장 낮았을 때</th><td>${pct(Math.min(...r.etf) - 1)}</td></tr>
      <tr><th>상품이 본전이 되는 지수 수익률</th><td>${pct(need)}</td></tr></tbody></table>`;
    lines($('#chart'), [{ name: `${name(L)} 상품`, values: r.etf.map((v) => v * 100) }, { name: '지수', values: r.idx.map((v) => v * 100) }], { base: 100, format: (v) => num(v), label: (t) => (t ? `${num(t * o.years, o.years < 2 ? 1 : 0)}년` : '시작') });
    const vols = [0.1, 0.2, 0.3, 0.4, 0.6];
    $('#grid-about').textContent = `${num(o.years, o.years % 1 ? 1 : 0)}년 동안 ${name(L)} 상품의 수익률입니다. 가로는 지수 변동성, 세로는 지수 수익률입니다.`;
    $('#grid').innerHTML = `<table class="out"><thead><tr><th>지수</th>${vols.map((v) => `<th>변동성 ${v * 100}%</th>`).join('')}</tr></thead><tbody>${[-0.3, -0.1, 0, 0.1, 0.2, 0.3].map((t) => `<tr><th>${pct(t, 0)}</th>${vols.map((vol) => `<td>${color(expected({ ...o, total: t, vol }))}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
  });
}
$('#again').addEventListener('click', () => {
  seed++;
  draw();
});
start(draw);
