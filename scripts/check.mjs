// README의 약속(광고·추적·연락처·바깥 연결 없음)을 지키는지 검사합니다.
import { readdirSync, readFileSync, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';

const ALLOWED = ['https://arca.live/b/stock/191772600', 'http://www.w3.org/2000/svg', 'https://www.law.go.kr/'];
const BANNED = [
  [/adsbygoogle|googlesyndication|ca-pub-|doubleclick/i, '광고'],
  [/google-analytics|googletagmanager|gtag\(|sendBeacon|document\.cookie/i, '방문 추적'],
  [/mailto:|tel:|[\w.+-]+@[\w-]+\.[a-z]{2,}/i, '연락처'],
  [/\bfetch\(|XMLHttpRequest|WebSocket/, '바깥 연결']
];
const files = readdirSync('.', { recursive: true }).map((f) => f.replaceAll('\\', '/')).filter((f) => /\.(html|js|css)$/.test(f) && !f.startsWith('.git/'));
const bad = [];
for (const f of files) {
  const text = readFileSync(f, 'utf8');
  for (const [re, what] of BANNED) if (re.test(text)) bad.push(`${f}: ${what} (${text.match(re)[0]})`);
  for (const [url] of text.matchAll(/https?:\/\/[^\s"'`<>)]+/g)) if (!ALLOWED.some((a) => url.startsWith(a))) bad.push(`${f}: 허용하지 않은 주소 ${url}`);
  if (!f.endsWith('.html')) continue;
  if (!text.includes('Content-Security-Policy')) bad.push(`${f}: 보안 정책 없음`);
  for (const [, to] of text.matchAll(/(?:href|src)="([^"#:]+)"/g)) {
    const p = join(dirname(f), to);
    if (!existsSync(to.endsWith('/') ? join(p, 'index.html') : p)) bad.push(`${f}: 없는 파일 ${to}`);
  }
}
if (bad.length) {
  console.error(bad.join('\n'));
  process.exit(1);
}
console.log(`파일 ${files.length}개 검사, 문제 없음`);
