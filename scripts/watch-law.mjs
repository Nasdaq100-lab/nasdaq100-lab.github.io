// 국가법령정보센터에서 세법 원문을 받아 apps/tax/rules.js의 숫자가 아직 맞는지 확인합니다.
//  1) 우리가 쓰는 조문에 그 숫자가 적힌 문구가 그대로 있는지
//  2) 법이나 시행령이 새로 공포됐는지   3) 저축 관련 조문이 새로 생겼는지(새 절세 제도)
// 결과는 apps/tax/status.js(화면에 표시)와 scripts/law-seen.json(지난번 상태)에 씁니다.
// 숫자를 저절로 바꾸지는 않습니다. 잘못 읽은 숫자가 계산에 들어가는 것보다 사람이 확인하는 편이 안전합니다.
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { EXTRA_WATCH, SCHEMES } from '../apps/tax/rules.js';

const HOST = 'https://www.law.go.kr';
const LAWS = { 조세특례제한법: '001584', 소득세법: '001565', '조세특례제한법 시행령': '004920', '소득세법 시행령': '003956' };
const SEEN = 'scripts/law-seen.json';

async function get(path) {
  for (let i = 0; ; i++) {
    try {
      const r = await fetch(HOST + path, { headers: { 'user-agent': 'Mozilla/5.0 (law check)' }, signal: AbortSignal.timeout(60000) });
      if (!r.ok) throw new Error(`HTTP ${r.status}`);
      return await r.text();
    } catch (err) {
      if (i >= 3) throw new Error(`${decodeURI(path)}: ${err.cause?.code ?? err.message}`);
      await new Promise((ok) => setTimeout(ok, 5000 * (i + 1)));
    }
  }
}
export const plain = (html) => html.replace(/<(script|style)\b[\s\S]*?<\/\1>/gi, ' ').replace(/<(br|p|div|tr|li|h\d)[^>]*>/gi, '\n').replace(/<[^>]+>/g, ' ')
  .replace(/&nbsp;/g, ' ').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&amp;/g, '&').replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(n))
  .replace(/[ \t\r]+/g, ' ').replace(/ ?\n\s*/g, '\n');
/** 본문을 { '제91조의18': '...' }로 나눕니다. */
export function articles(text) {
  const out = {};
  for (const part of text.split(/\n(?=제\d+조(?:의\d+)?\()/)) {
    const key = part.match(/^(제\d+조(?:의\d+)?)\(/)?.[1];
    if (key && !(key in out)) out[key] = part; // 뒤쪽 부칙에 같은 번호가 또 나옵니다
  }
  return out;
}
/** 공포일이 가장 늦은 판 */
export function newest(text) {
  const all = [...text.matchAll(/\[시행 (\d+)\. ?(\d+)\. ?(\d+)\.\] \[(\S+) 제(\d+)호, (\d+)\. ?(\d+)\. ?(\d+)\.,/g)]
    .map(([, a, b, c, kind, no, d, e, f]) => ({ start: a + b.padStart(2, 0) + c.padStart(2, 0), kind, no, made: d + e.padStart(2, 0) + f.padStart(2, 0) }));
  return all.sort((x, y) => y.made.localeCompare(x.made) || y.start.localeCompare(x.start))[0];
}
const day = (s) => `${s.slice(0, 4)}-${s.slice(4, 6)}-${s.slice(6)}`;

async function main() {
  const seen = existsSync(SEEN) ? JSON.parse(readFileSync(SEEN, 'utf8')) : { laws: {}, saving: null };
  const next = { laws: Object.fromEntries(Object.keys(LAWS).map((k) => [k, null])), saving: seen.saving };
  const wrong = []; // 계산이 틀릴 수 있음
  const news = []; // 확인해 볼 것
  const watch = [...SCHEMES, ...EXTRA_WATCH];
  await Promise.all(Object.entries(LAWS).map(async ([name, id]) => {
    const last = newest(plain(await get(`/lsRvsRsnListP.do?lsId=${id}`)));
    if (!last) throw new Error(`${name}: 개정 목록을 읽지 못했습니다`);
    next.laws[name] = `${last.kind} 제${last.no}호`;
    if (seen.laws[name] && seen.laws[name] !== next.laws[name]) news.push(`${name}이 새로 공포됐습니다: ${next.laws[name]}, ${day(last.made)} 공포, ${day(last.start)} 시행`);
    const list = watch.filter((w) => w.law === name);
    if (!list.length) return;
    const page = await get(`/${encodeURIComponent('법령')}/${encodeURIComponent(name)}/(${last.start},${last.no},${last.made})`);
    const seq = page.match(/lsiSeq["' ]*(?:value=|:)\s*["'](\d+)/)?.[1];
    if (!seq) throw new Error(`${name}: 문서 번호를 찾지 못했습니다`);
    const art = articles(plain(await get(`/LSW/lsInfoR.do?lsiSeq=${seq}&efYd=${last.start}&chrClsCd=010202&ancYnChk=0&nwJoYnInfo=Y&efYn=Y`)));
    if (Object.keys(art).length < 100) throw new Error(`${name}: 본문을 제대로 받지 못했습니다`);
    for (const w of list) {
      const lost = w.watch.filter((m) => !art[w.article]?.includes(m));
      if (lost.length) wrong.push(`${name} ${w.article}${w.name ? ` (${w.name})` : ''}: 이 문구가 없어졌습니다 — ${lost.join(' / ')}`);
    }
    if (name === '조세특례제한법') {
      next.saving = Object.entries(art).filter(([k]) => /^제(8[6-9]|9[01])조/.test(k)).map(([k, t]) => t.match(/^제\d+조(?:의\d+)?\([^)\n]*\)?/)?.[0] ?? k);
      if (seen.saving) for (const t of next.saving) if (!seen.saving.includes(t)) news.push(`저축 관련 조문이 새로 생겼거나 이름이 바뀌었습니다: ${t}`);
    }
  }));
  const date = new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10);
  const status = { date, ok: !wrong.length, notes: wrong.length ? ['계산에 쓰는 법 조문이 바뀌었습니다. 숫자를 고칠 때까지 결과를 참고만 하세요.'] : [] };
  writeFileSync('apps/tax/status.js', `// scripts/watch-law.mjs가 매주 고쳐 씁니다. 손으로 고치지 마세요.\nexport const STATUS = ${JSON.stringify(status)};\n`);
  writeFileSync(SEEN, `${JSON.stringify(next, null, 1)}\n`);
  const report = [wrong.length && `## 숫자를 고쳐야 합니다\n${wrong.map((s) => `- ${s}`).join('\n')}`, news.length && `## 확인해 볼 것\n${news.map((s) => `- ${s}`).join('\n')}`].filter(Boolean).join('\n\n');
  writeFileSync('law-report.md', report);
  console.log(report || `조문 ${watch.length}개 확인, 바뀐 것 없음`);
}
if (process.argv[1]?.endsWith('watch-law.mjs')) await main();
