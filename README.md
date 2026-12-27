# 주식 실험실

설치하지 않고 브라우저에서 바로 쓰는 주식·옵션·매크로·퀀트 연습 도구 23종(+ 숨김 매크로 실험 2종)입니다.

## 주요 신규 기능 · Rust WebAssembly 퀀트 엔진

- **`crates/quant-wasm` → `assets/quant_core.wasm` + `assets/quant-wasm-bin.js`**: 외부 크레이트 의존성 0개의 순수 Rust로 작성된 WebAssembly 금융 연산 코어입니다. 블랙-숄즈 그릭스, CRR 미국형/유럽형 이항트리, 내재변동성(IV) 솔버, 채권 듀레이션/볼록성, GBM 몬테카를로, 30,000개 포트폴리오 효율적 투자선 및 리스크 패리티(ERC) 최적화를 100% 오프라인(`connect-src 'none'`, zero-fetch)으로 밀리초 단위에 처리합니다.
- **`apps/portfolio-opt` 효율적 투자선 · 리스크 패리티 연구실**: Rust WASM 엔진 기반으로 최대 샤프, 최소 변동성, 리스크 패리티 비중과 10년 GBM 몬테카를로 CVaR을 시각화합니다.

```bash
# Rust WASM 코어 재빌드 (선택)
cd crates/quant-wasm
cargo test
cargo build --target wasm32-unknown-unknown --release
cp target/wasm32-unknown-unknown/release/quant_wasm.wasm ../../assets/quant_core.wasm
cd ../..
node scripts/build-wasm-bundle.mjs
```

| 도구 | 하는 일 |
|---|---|
| `apps/portfolio-opt` 효율적 투자선 · 리스크 패리티 | Rust WASM으로 30,000개 포트폴리오 효율적 투자선, 최대 샤프, 리스크 패리티(ERC), 10년 CVaR을 계산합니다. |
| `apps/globe` 글로벌 금융 3D 지구본 | 전 세계 금융 허브 개장 상태, 주야간 경계선, 실시간 시세를 3D 지구본으로 탐색합니다. |
| `apps/terminal` OPEN TERMINAL | 무료 공개 API(환율·Bybit·World Bank·심리지수), TradingView 차트, BIS 리서치 통합 터미널. |
| `apps/live-market-desk` 글로벌 라이브 마켓 데스크 | 아시아·유럽·미국 현물지수, 24시간 선물, 거래소 개장 상태판을 실시간으로 봅니다. |
| `apps/research-radar` 퀀트 논문 · 리서치 레이더 | OpenAlex 최신 퀀트 논문 조회와 핵심 모델(변동성 타겟팅·OU·켈리) 실행기. |
| `apps/sql-screener` SQL 금융 스크리너 | eval 없는 안전 SQL 파서로 종목 멀티플과 내 CSV를 필터링·집계하고 무결성을 감사합니다. |
| `apps/damodaran` 다모다란 DCF · WACC 연구실 | 2단계 FCFF 적정주가, WACC, 5×5 민감도 히트맵, Reverse DCF를 계산합니다. |
| `apps/bond-curve` 채권·금리 커브·듀레이션 랩 | 채권 이론가, 수정 듀레이션, 볼록성(Convexity), DV01과 수익률 곡선을 봅니다. |
| `apps/ledger` 복식부기 플레인텍스트 원장 | 100% 로컬 복식부기 자산관리·가계부(`.beancount` 내보내기 지원). |
| `apps/tax` 절세 계좌 찾기 | ISA, 생산적금융 ISA, 연금저축, IRP에 어떻게 나눠 담으면 세금이 가장 적은지 찾습니다. |
| `apps/dca` 적립식 투자 비교 | 목돈을 한 번에 살 때와 매달 나눠 살 때를 여러 시장에서 비교합니다. |
| `apps/leverage` 레버리지 ETF 실험 | 지수가 제자리로 돌아와도 2배·3배 상품은 왜 손해가 나는지 봅니다. |
| `apps/calculators` 주식 계산기 5종 | 물타기 평단가, 세금 뺀 실수익, 환율 손익, 손절 기준 매수 수량, 인증 카드 |
| `apps/option-calc` 옵션 계산기 | 이론 가격과 그릭스를 구하고, 여러 옵션을 묶은 만기 손익을 그림으로 봅니다. |
| `apps/market12` 시장 12 | 가상의 1,000만 원으로 뉴스를 읽으며 12개월을 버티는 투자 게임입니다. |
| `apps/options` 당일 만기 옵션 연습 | SPX 0DTE 크레딧 스프레드를 가상으로 돌려 보고, 계약 수와 손익을 계산합니다. |
| `apps/backtest` 전략 백테스트 | 여섯 가지 전략을 수수료까지 넣어 비교합니다. 가격 CSV를 넣을 수 있습니다. |
| `apps/audit` 포트폴리오 점검 | 최대 낙폭, 샤프 지수, VaR, 종목 쏠림을 한 번에 봅니다. |
| `apps/factors` 팩터 점수표 | 가치·모멘텀·퀄리티 같은 기준에 무게를 주고 순위가 어떻게 바뀌는지 봅니다. |
| `apps/predict` 예측 연습장 | "70% 확률로 오른다" 같은 예측을 적고, 실제로 얼마나 맞았는지 셉니다. |
| `apps/fed-game` 미국 연준 시뮬레이션 게임 | 의장이 되어 4년 동안 금리를 정합니다. 물가와 실업률을 함께 지켜야 합니다. |

## 약속

- 광고, 후원 링크, 개인 소개, 연락처를 넣지 않습니다.
- 방문 분석 도구와 쿠키를 쓰지 않습니다. 바깥 서버로 자료를 보내지 않습니다.
- 바깥 링크는 원작자 출처와 법 원문(국가법령정보센터)에만 씁니다.

`node scripts/check.mjs`가 이 약속을 검사하고, 저장소에 올릴 때마다 옵션 계산 시험(`node --test`)과 함께 자동으로 돕니다.

## 세법이 바뀌면

절세 계좌 찾기의 숫자는 `apps/tax/rules.js` 한 곳에 있습니다. `.github/workflows/law.yml`이 매주 월요일 국가법령정보센터에서 조세특례제한법과 소득세법 원문을 받아 다음을 확인합니다.

- 계산에 쓰는 조문에 그 숫자가 그대로 있는지. 없어지면 화면 위쪽에 주의 문구가 나옵니다.
- 법이나 시행령이 새로 공포됐는지, 저축 관련 조문이 새로 생겼는지. 그러면 이슈가 하나 만들어집니다.

숫자를 저절로 바꾸지는 않습니다. 이슈를 보고 `rules.js`의 숫자, `watch` 문구, `CHECKED` 날짜를 고치면 됩니다. 직접 확인하려면 `node scripts/watch-law.mjs`를 실행하세요.

## 내 컴퓨터에서 열기

```
python -m http.server 8000
```

그다음 브라우저에서 `http://localhost:8000`을 엽니다.

## 출처와 라이선스

- 당일 만기 옵션 연습의 전략 사양은 [최하영 님이 아카라이브 주식 채널에 공개한 글](https://arca.live/b/stock/191772600?category=Docs&p=1)을 바탕으로 했습니다.
- 코드는 MIT 라이선스입니다. 다만 `apps/audit`, `apps/market12`, `apps/option-calc`는 Apache License 2.0([LICENSE-APACHE](LICENSE-APACHE))입니다.

나스닥(Nasdaq, Inc.)이나 다른 거래소와 관계없는 개인 프로젝트입니다. 교육·연습용이며 투자 권유가 아닙니다.
