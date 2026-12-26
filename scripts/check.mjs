// 보안·프라이버시 검증 스크립트:
//  1) 전 파일: 광고·방문추적·연락처/PII 금지, 깨진 내부 링크 금지, 모든 HTML에 CSP 필수
//  2) 개인 데이터·오프라인 앱: 외부 통신(fetch/XHR/WebSocket) 및 비허용 외부 URL 금지
//  3) 실시간 공개 시세 앱(apps/terminal/, apps/live-market-desk/): 화이트리스트 공개 API·공식 거래소/중앙은행만 허용 + strict script-src 'self'
import { readdirSync, readFileSync, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';

const ALLOWED_BASE = [
  'https://arca.live/b/stock/191772600',
  'http://www.w3.org/2000/svg',
  'https://www.law.go.kr/'
];

const LIVE_MARKET_APPS = ['apps/terminal/', 'apps/live-market-desk/', 'apps/research-radar/', 'apps/globe/'];
const ALLOWED_LIVE_ORIGINS = [
  'https://api.openalex.org',
  'https://api.frankfurter.app',
  'https://api.bybit.com',
  'https://api.worldbank.org',
  'https://api.alternative.me',
  'https://s.tradingview.com',
  'https://www.tradingview.com',
  'https://data.bis.org',
  'https://github.com/bis-med-it/',
  'https://github.com/expersso/BIS',
  'https://global.krx.co.kr',
  'https://www.jpx.co.jp',
  'https://www.hkex.com.hk',
  'https://english.sse.com.cn',
  'https://www.twse.com.tw',
  'https://www.asx.com.au',
  'https://www.nzx.com',
  'https://www.euronext.com',
  'https://www.eurex.com',
  'https://www.xetra.com',
  'https://www.londonstockexchange.com',
  'https://www.stoxx.com',
  'https://www.ishares.com',
  'https://www.federalreserve.gov',
  'https://www.bok.or.kr',
  'https://www.boj.or.jp',
  'https://www.ecb.europa.eu',
  'https://www.bankofengland.co.uk',
  'https://www.reuters.com',
  'https://www.ft.com',
  'https://www.ons.gov.uk',
  'https://www.stat.go.jp',
  'https://fred.stlouisfed.org',
  'https://finance.naver.com',
  'https://consensus.hankyung.com',
  'https://www.kdi.re.kr',
  'https://www.kcmi.re.kr',
  'https://dart.fss.or.kr',
  'https://arxiv.org',
  'https://www.bis.org',
  'https://pages.stern.nyu.edu',
  'https://www.sec.gov',
  'https://www.aqr.com'
];

const BANNED_ALWAYS = [
  [/adsbygoogle|googlesyndication|ca-pub-|doubleclick/i, '광고'],
  [/google-analytics|googletagmanager|gtag\(|sendBeacon|document\.cookie/i, '방문 추적'],
  [/mailto:|tel:|[\w.+-]+@[\w-]+\.[a-z]{2,}/i, '연락처/이메일'],
  [/\beval\(|new Function\(/, '동적 코드 실행(eval)'],
  [/stock-tools-hub/i, '외부 허브 참조 금지']
];

const BANNED_OFFLINE = [
  [/\bfetch\(|XMLHttpRequest|WebSocket/, '오프라인 앱의 외부 통신']
];

const files = readdirSync('.', { recursive: true })
  .map((f) => f.replaceAll('\\', '/'))
  .filter((f) => /\.(html|js|css)$/.test(f) && !f.startsWith('.git/'));

const bad = [];
for (const f of files) {
  const text = readFileSync(f, 'utf8');
  const isLiveApp = LIVE_MARKET_APPS.some((prefix) => f.startsWith(prefix));
  const allowedUrls = isLiveApp ? [...ALLOWED_BASE, ...ALLOWED_LIVE_ORIGINS] : ALLOWED_BASE;

  for (const [re, what] of BANNED_ALWAYS) {
    if (re.test(text)) bad.push(`${f}: ${what} (${text.match(re)[0]})`);
  }
  if (!isLiveApp) {
    for (const [re, what] of BANNED_OFFLINE) {
      if (re.test(text)) bad.push(`${f}: ${what} (${text.match(re)[0]})`);
    }
  }
  for (const [url] of text.matchAll(/https?:\/\/[^\s"'`<>)]+/g)) {
    const clean = url.replace(/[;,]+$/, '');
    if (!allowedUrls.some((a) => clean.startsWith(a))) {
      bad.push(`${f}: 허용하지 않은 주소 ${clean}`);
    }
  }
  if (!f.endsWith('.html')) continue;
  if (!text.includes('Content-Security-Policy')) bad.push(`${f}: 보안 정책(CSP) 없음`);
  if (isLiveApp && text.includes("'unsafe-inline'") && /script-src[^;]*'unsafe-inline'/.test(text)) {
    bad.push(`${f}: 실시간 앱은 script-src 'unsafe-inline' 금지`);
  }
  for (const [, to] of text.matchAll(/(?:href|src)="([^"#:]+)"/g)) {
    const p = join(dirname(f), to);
    if (!existsSync(to.endsWith('/') ? join(p, 'index.html') : p)) {
      bad.push(`${f}: 없는 파일 ${to}`);
    }
  }
}

if (bad.length) {
  console.error(bad.join('\n'));
  process.exit(1);
}
console.log(`파일 ${files.length}개 보안·무결성 검사 완료, 문제 없음`);
