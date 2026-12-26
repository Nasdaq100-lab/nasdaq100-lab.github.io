// 새 도구들이 함께 쓰는 화면 도우미: 숫자 표시, 선 그림, 어두운 화면 단추.
export const $ = (s) => document.querySelector(s);
export const num = (v, d = 0) => (Number.isFinite(v) ? v.toLocaleString('ko-KR', { maximumFractionDigits: d, minimumFractionDigits: d }) : '–');
export const pct = (v, d = 1) => (Number.isFinite(v) ? `${v > 0 ? '+' : ''}${num(v * 100, d)}%` : '–');
/** 만원 단위 → "1억 2,300만원" */
export function won(man) {
  const v = Math.round(Math.abs(man));
  const eok = Math.floor(v / 10000);
  const rest = v % 10000;
  return `${man < 0 && v ? '−' : ''}${eok ? `${num(eok)}억${rest ? ` ${num(rest)}만` : ''}` : `${num(rest)}만`}원`;
}
const COLORS = ['var(--accent)', '#d97706', '#7c8798'];
/** series: [{ name, values }] 간격이 같은 값들. label(i 비율) → 가로축 글자 */
export function lines(el, series, { label, format, base }) {
  const W = Math.max(280, el.clientWidth || 700);
  const [H, L, B, R] = [280, 62, 28, 10];
  const all = series.flatMap((s) => s.values).concat(base ?? []);
  let [lo, hi] = [Math.min(...all), Math.max(...all)];
  const pad = (hi - lo || 1) * 0.06;
  lo -= pad;
  hi += pad;
  const X = (i, n) => L + (i / (n - 1)) * (W - L - R);
  const Y = (v) => 10 + ((hi - v) / (hi - lo)) * (H - B - 10);
  const ticks = [0.05, 0.35, 0.65, 0.95].map((t) => lo + (hi - lo) * t);
  el.innerHTML = `<ul class="legend">${series.map((s, k) => `<li><i style="border-color:${COLORS[k]}"></i>${s.name}</li>`).join('')}</ul>
    <svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${series.map((s) => s.name).join(', ')} 비교 그림"><g font-size="12" fill="var(--text-muted)">
    ${ticks.map((v) => `<line x1="${L}" x2="${W - R}" y1="${Y(v)}" y2="${Y(v)}" stroke="var(--border)"/><text x="${L - 6}" y="${Y(v) + 4}" text-anchor="end">${format(v)}</text>`).join('')}
    ${base === undefined ? '' : `<line x1="${L}" x2="${W - R}" y1="${Y(base)}" y2="${Y(base)}" stroke="var(--text-soft)" stroke-dasharray="4 4"/>`}
    ${[0, 0.5, 1].map((t) => `<text x="${L + t * (W - L - R)}" y="${H - 8}" text-anchor="${t === 0 ? 'start' : t === 1 ? 'end' : 'middle'}">${label(t)}</text>`).join('')}</g>
    ${series.map((s, k) => `<path fill="none" stroke="${COLORS[k]}" stroke-width="2.2" stroke-linejoin="round" d="${s.values.map((v, i) => `${i ? 'L' : 'M'}${X(i, s.values.length).toFixed(1)},${Y(v).toFixed(1)}`).join('')}"/>`).join('')}</svg>`;
}
/** 시작값이 같으면 결과도 같은 난수 (정규분포) */
export function normals(seed) {
  let a = seed >>> 0;
  const u = () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  return () => Math.sqrt(-2 * Math.log(1 - u())) * Math.cos(2 * Math.PI * u());
}
export function guard(el, fn) {
  try {
    fn();
  } catch (err) {
    el.innerHTML = '<p class="error"></p>';
    el.firstChild.textContent = err.message;
  }
}
/** 입력칸 값을 읽습니다. 범위를 벗어나면 고칠 방법을 알려 줍니다. */
export function read(id) {
  const el = $(`#${id}`);
  const v = el.valueAsNumber;
  const name = el.closest('label').firstChild.textContent.trim();
  if (!Number.isFinite(v)) throw new RangeError(`"${name}" 칸에 숫자를 넣어 주세요.`);
  if (el.min !== '' && v < Number(el.min)) throw new RangeError(`"${name}"은(는) ${el.min} 이상으로 넣어 주세요.`);
  if (el.max !== '' && v > Number(el.max)) throw new RangeError(`"${name}"은(는) ${el.max} 이하로 넣어 주세요.`);
  return v;
}
export function start(draw) {
  $('#theme-btn').addEventListener('click', () => {
    const dark = document.documentElement.dataset.theme !== 'dark';
    document.documentElement.dataset.theme = dark ? 'dark' : 'light';
    $('#theme-btn').textContent = dark ? '라이트' : '다크';
  });
  document.addEventListener('input', draw);
  let width = innerWidth;
  addEventListener('resize', () => {
    if (innerWidth !== width) draw();
    width = innerWidth;
  });
  draw();
}
