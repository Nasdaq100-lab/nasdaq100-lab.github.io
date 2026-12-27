(() => {
  'use strict';

  // Relative paths for direct GitHub Pages deployment
  const APP_BASE = '';
  const LOCAL_APPS = new Set(['globe', 'research-radar', 'terminal', 'live-market-desk', 'sql-screener', 'portfolio-opt', 'leverage', 'dca', 'calculators', 'tax', 'option-calc', 'damodaran', 'bond-curve', 'ledger', 'kr-policy', 'fiscal-model', 'ecos-rg', 'empire']);

  function escapeHtml(s) {
    return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  const TOOLS = [
    // 계산기 (3)
    {
      id: 'tax',
      name: '절세 계좌 찾기',
      desc: 'ISA, 생산적금융 ISA, 연금저축, IRP에 어떻게 나눠 담으면 세금이 가장 적은지 찾습니다.',
      category: 'calc',
      categoryLabel: '계산기',
      kind: '직접 입력',
      href: 'apps/tax/',
      keywords: ['ISA', '연금저축', 'IRP', '세금', '절세', '계좌', '생산적금융'],
      icon: '<path d="M12 2v20M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/>'
    },
    {
      id: 'calculators',
      name: '주식 계산기 5종',
      desc: '물타기 평단가, 세금 뺀 실수익, 환율 손익, 손절 기준 매수 수량, 인증 카드',
      category: 'calc',
      categoryLabel: '계산기',
      kind: '직접 입력',
      href: 'apps/calculators/',
      keywords: ['물타기', '평단가', '수수료', '환율', '손절', '인증 카드', '계산기'],
      icon: '<rect width="16" height="20" x="4" y="2" rx="2"/><line x1="8" x2="16" y1="6" y2="6"/><line x1="8" x2="10" y1="11" y2="11"/><line x1="14" x2="16" y1="11" y2="11"/><line x1="8" x2="10" y1="16" y2="16"/><line x1="14" x2="16" y1="16" y2="16"/>'
    },
    {
      id: 'option-calc',
      name: '옵션 계산기',
      desc: '이론 가격과 그릭스를 구하고, 여러 옵션을 묶은 만기 손익을 그림으로 봅니다.',
      category: 'calc',
      categoryLabel: '계산기',
      kind: '직접 입력',
      href: 'apps/option-calc/',
      keywords: ['옵션', '그릭스', '블랙숄즈', '만기 손익', '콜', '풋', '스트래들', '아이언 콘도르'],
      icon: '<path d="M3 17h6l4-10h8"/><circle cx="9" cy="17" r="2"/><circle cx="13" cy="7" r="2"/>'
    },
    {
      id: 'damodaran',
      name: '다모다란 DCF · WACC 연구실',
      desc: '2단계 FCFF 적정주가, CRP 기반 WACC, 5×5 민감도 히트맵, 시장 기대성장률(Reverse DCF)을 계산합니다.',
      category: 'calc',
      categoryLabel: '계산기',
      kind: '직접 입력',
      href: 'apps/damodaran/',
      keywords: ['다모다란', 'DCF', 'WACC', '밸류에이션', '적정주가', 'FCFF', 'Reverse DCF', '기업가치', '밸리'],
      icon: '<path d="M12 20V10M18 20V4M6 20v-4"/>'
    },
    {
      id: 'ledger',
      name: '복식부기 플레인텍스트 원장',
      desc: 'GnuCash·Beancount 방식의 100% 로컬 복식부기 자산관리·가계부(.beancount 내보내기 지원).',
      category: 'calc',
      categoryLabel: '계산기',
      kind: '내 기록',
      href: 'apps/ledger/',
      keywords: ['복식부기', '가계부', '회계', '원장', 'Beancount', 'Ledger', 'GnuCash', '순자산', '저축률'],
      icon: '<path d="M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H20v20H6.5a2.5 2.5 0 0 1 0-5H20"/>'
    },

    // 연습과 분석 (7)
    {
      id: 'dca',
      name: '적립식 투자 비교',
      desc: '목돈을 한 번에 살 때와 매달 나눠 살 때를 여러 시장에서 비교합니다.',
      category: 'analysis',
      categoryLabel: '연습과 분석',
      kind: '시뮬레이션',
      href: 'apps/dca/',
      keywords: ['적립식', 'DCA', '거치식', '목돈', '분할 매수', '몬테카를로'],
      icon: '<path d="M3 3v18h18"/><rect x="7" y="12" width="3" height="6" rx="1"/><rect x="12" y="9" width="3" height="9" rx="1"/><rect x="17" y="5" width="3" height="13" rx="1"/>'
    },
    {
      id: 'leverage',
      name: '레버리지 ETF 실험',
      desc: 'NASDAQ-100·S&P 500·KOSPI 200·SOX 실제 지수와 내 CSV로 2배·3배·곱버스 ETF를 백테스트합니다.',
      category: 'analysis',
      categoryLabel: '연습과 분석',
      kind: '실제 지수 백테스트 · CSV',
      csv: true,
      href: 'apps/leverage/',
      keywords: ['레버리지', 'ETF', '2배', '3배', '인버스', '곱버스', '변동성 끌림', 'TQQQ', 'SOXL', '백테스트', 'NASDAQ', 'KOSPI'],
      icon: '<path d="M22 12h-4l-3 9L9 3l-3 9H2"/>'
    },
    {
      id: 'options',
      name: '당일 만기 옵션 연습',
      desc: 'SPX 0DTE 크레딧 스프레드를 가상으로 돌려 보고, 계약 수와 손익을 계산합니다.',
      category: 'analysis',
      categoryLabel: '연습과 분석',
      kind: '시뮬레이션',
      href: 'apps/options/',
      keywords: ['SPX', '0DTE', '당일 만기', '크레딧 스프레드', '옵션', '켈리', '백테스트'],
      icon: '<circle cx="12" cy="12" r="9"/><polyline points="12 7 12 12 15.5 14"/>'
    },
    {
      id: 'backtest',
      name: '전략 백테스트',
      desc: '여섯 가지 전략을 수수료까지 넣어 비교합니다. 가격 CSV를 넣을 수 있습니다.',
      category: 'analysis',
      categoryLabel: '연습과 분석',
      kind: '예시 자료 또는 내 CSV',
      csv: true,
      href: 'apps/backtest/',
      keywords: ['백테스트', '전략', 'CSV', '수수료', '리스크 패리티', '퀀트', '모멘텀'],
      icon: '<path d="M3 3v18h18"/><path d="m7 14 4-4 3 3 5-6"/>'
    },
    {
      id: 'audit',
      name: '포트폴리오 점검',
      desc: '최대 낙폭, 샤프 지수, VaR, 종목 쏠림을 한 번에 봅니다.',
      category: 'analysis',
      categoryLabel: '연습과 분석',
      kind: '예시 자료 또는 내 CSV',
      csv: true,
      href: 'apps/audit/',
      keywords: ['포트폴리오', 'MDD', '최대 낙폭', '샤프 지수', 'VaR', 'CSV', '상관관계'],
      icon: '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><path d="m9 12 2 2 4-4"/>'
    },
    {
      id: 'factors',
      name: '팩터 점수표',
      desc: '가치·모멘텀·퀄리티 같은 기준에 무게를 주고 순위가 어떻게 바뀌는지 봅니다.',
      category: 'analysis',
      categoryLabel: '연습과 분석',
      kind: '예시 자료',
      href: 'apps/factors/',
      keywords: ['팩터', '가치', '모멘텀', '퀄리티', '스크리너', '점수표', 'GARP'],
      icon: '<line x1="4" x2="20" y1="6" y2="6"/><line x1="4" x2="20" y1="12" y2="12"/><line x1="4" x2="20" y1="18" y2="18"/><circle cx="9" cy="6" r="2"/><circle cx="15" cy="12" r="2"/><circle cx="11" cy="18" r="2"/>'
    },
    {
      id: 'predict',
      name: '예측 연습장',
      desc: '"70% 확률로 오른다" 같은 예측을 적고, 실제로 얼마나 맞았는지 셉니다.',
      category: 'analysis',
      categoryLabel: '연습과 분석',
      kind: '내 기록',
      href: 'apps/predict/',
      keywords: ['예측', '확률', '브라이어', '기록', '캘리브레이션', '보정'],
      icon: '<path d="M9 11l3 3L22 4"/><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"/>'
    },
    {
      id: 'fiscal-model',
      name: '재정준칙·국민연금 모델',
      desc: '보험료율·소득대체율·기금수익률을 바꿔 국민연금 소진 시점과 Aaron 조건을 실험합니다.',
      category: 'analysis',
      categoryLabel: '연습과 분석',
      kind: '시뮬레이션',
      hiddenByDefault: true,
      href: 'apps/fiscal-model/',
      keywords: ['국민연금', '재정준칙', '기금', '소득대체율', '출산율', '거시경제', '연금'],
      icon: '<path d="M12 2v20M2 12h20"/><circle cx="12" cy="12" r="8"/>'
    },
    {
      id: 'ecos-rg',
      name: '거시 r−g 국가채무 시뮬레이터',
      desc: '국채금리(r)와 명목성장률(g) 차이로 20년 국가채무 비율 몬테카를로 팬차트를 봅니다.',
      category: 'analysis',
      categoryLabel: '연습과 분석',
      kind: '시뮬레이션',
      hiddenByDefault: true,
      href: 'apps/ecos-rg/',
      keywords: ['국가채무', '금리', 'GDP', 'ECOS', '몬테카를로', '재정수지', 'r-g'],
      icon: '<path d="M3 3v18h18"/><path d="M7 15c3-5 6-2 10-9"/><path d="M7 18c3-3 6 0 10-4" opacity="0.5"/>'
    },
    {
      id: 'bond-curve',
      name: '채권·금리 커브·듀레이션 랩',
      desc: 'QuantLib 스타일 채권 이론가, 수정 듀레이션·볼록성(Convexity)·DV01과 장단기 수익률 곡선을 봅니다.',
      category: 'analysis',
      categoryLabel: '연습과 분석',
      kind: '시뮬레이션',
      href: 'apps/bond-curve/',
      keywords: ['채권', 'QuantLib', '듀레이션', '볼록성', '금리 커브', 'YTM', 'TLT', '국채', 'DV01'],
      icon: '<path d="M3 18c4-1 8-9 18-12"/><circle cx="8" cy="15" r="2"/><circle cx="16" cy="8" r="2"/>'
    },
    {
      id: 'terminal',
      name: 'OPEN TERMINAL (금융 터미널)',
      desc: '커맨드 바(>), 무료 실시간 API(환율·Bybit·World Bank·심리지수), TradingView 차트·기술적 신호, BIS 리서치 통합 터미널.',
      category: 'analysis',
      categoryLabel: '연습과 분석',
      kind: '실시간 공개 API',
      href: 'apps/terminal/',
      keywords: ['터미널', '블룸버그', '로이터', '실시간', 'BIS', 'WorldBank', '환율', 'TradingView', 'NVDA', '삼성전자'],
      icon: '<rect x="2" y="3" width="20" height="18" rx="2"/><polyline points="7 9 10 12 7 15"/><line x1="12" y1="15" x2="17" y2="15"/>'
    },
    {
      id: 'live-market-desk',
      name: '글로벌 라이브 마켓 데스크',
      desc: '아시아·유럽·미국 현물지수, 24시간 무기한 선물(EWY·니케이·항셍·영국), 거래소 개장 상태판을 실시간으로 봅니다.',
      category: 'analysis',
      categoryLabel: '연습과 분석',
      kind: '실시간 공개 API',
      href: 'apps/live-market-desk/',
      keywords: ['실시간', '글로벌', '시황', '거래시간', 'KRX', 'JPX', 'EWY', 'KOSPI', 'DAX', '야간선물'],
      icon: '<circle cx="12" cy="12" r="10"/><line x1="2" y1="12" x2="22" y2="12"/><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/>'
    },
    {
      id: 'sql-screener',
      name: 'SQL 금융 스크리너 · 무결성 검증',
      desc: 'eval 없는 안전 SQL 엔진으로 한·미 종목 멀티플과 내 CSV를 필터링·집계하고 이상 데이터를 사전 감사합니다.',
      category: 'analysis',
      categoryLabel: '연습과 분석',
      kind: '예시 자료 또는 내 CSV',
      csv: true,
      href: 'apps/sql-screener/',
      keywords: ['SQL', '스크리너', 'Quadratic', 'Koyfin', 'TIKR', 'PER', 'PBR', 'ROE', 'CSV', '무결성'],
      icon: '<ellipse cx="12" cy="5" rx="9" ry="3"/><path d="M3 5v14c0 1.66 4.03 3 9 3s9-1.34 9-3V5"/><path d="M3 12c0 1.66 4.03 3 9 3s9-1.34 9-3"/>'
    },
    {
      id: 'research-radar',
      name: '퀀트 논문 · 리서치 레이더',
      desc: 'OpenAlex 실시간 최신 퀀트 논문 조회, 공개 증권사·기관 리포트 허브, 핵심 논문 모델(변동성 타겟팅·OU·켈리) 실행기.',
      category: 'analysis',
      categoryLabel: '연습과 분석',
      kind: '실시간 공개 API',
      href: 'apps/research-radar/',
      keywords: ['논문', '퀀트', 'OpenAlex', 'arXiv', '리포트', '증권사', '변동성 타겟팅', '켈리', 'AI'],
      icon: '<path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z"/><path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z"/>'
    },
    {
      id: 'portfolio-opt',
      name: '효율적 투자선 · 리스크 패리티 (Rust WASM)',
      desc: '순수 Rust WebAssembly 엔진으로 30,000개 포트폴리오 효율적 투자선, 최대 샤프, 최소 변동성, 리스크 패리티(ERC), 10년 GBM CVaR을 밀리초 단위로 계산합니다.',
      category: 'analysis',
      categoryLabel: '연습과 분석',
      kind: '시뮬레이션',
      href: 'apps/portfolio-opt/',
      keywords: ['Rust', 'WASM', 'WebAssembly', '효율적 투자선', '리스크 패리티', 'ERC', '샤프', '포트폴리오', '최적화', '몬테카를로', 'CVaR'],
      icon: '<path d="M3 3v18h18"/><circle cx="9" cy="14" r="2"/><circle cx="13" cy="9" r="2"/><circle cx="18" cy="6" r="2"/><path d="M6 17c3-6 7-10 13-11"/>'
    },
    {
      id: 'globe',
      name: '글로벌 금융 3D 지구본',
      desc: '전 세계 14대 금융 허브의 실시간 개장 상태, 태양 주야간 경계선, 자본 흐름 아크, 환율·GDP·CPI를 3D 지구본으로 탐색합니다.',
      category: 'analysis',
      categoryLabel: '연습과 분석',
      kind: '실시간 공개 API',
      href: 'apps/globe/',
      keywords: ['3D', '지구본', '글로벌', '금융허브', '개장', '환율', 'GDP', 'CPI', '뉴욕', '런던', '서울', '도쿄'],
      icon: '<circle cx="12" cy="12" r="10"/><path d="M2 12h20"/><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/>'
    },

    // 게임 (4)
    {
      id: 'market12',
      name: '시장 12',
      desc: '가상의 1,000만 원으로 뉴스를 읽으며 12개월을 버티는 투자 게임입니다.',
      category: 'game',
      categoryLabel: '게임',
      kind: '게임',
      href: 'apps/market12/',
      keywords: ['시장 12', '게임', '뉴스', '12개월', '모의투자', '시나리오'],
      icon: '<rect x="2" y="6" width="20" height="12" rx="3"/><path d="M6 12h4M8 10v4"/><circle cx="15.5" cy="10.5" r="1"/><circle cx="17.5" cy="13.5" r="1"/>'
    },
    {
      id: 'fed-game',
      name: '미국 연준 시뮬레이션 게임',
      desc: '의장이 되어 4년 동안 금리를 정합니다. 물가와 실업률을 함께 지켜야 합니다.',
      category: 'game',
      categoryLabel: '게임',
      kind: '게임',
      href: 'apps/fed-game/',
      keywords: ['연준', 'FOMC', '금리', '물가', '실업률', '테일러 룰', '거시경제', '게임'],
      icon: '<path d="M3 21h18"/><path d="M4 18h16"/><path d="M6 18V9"/><path d="M10 18V9"/><path d="M14 18V9"/><path d="M18 18V9"/><path d="M2 9l10-6 10 6Z"/>'
    },
    {
      id: 'kr-policy',
      name: '한국 경제정책 시뮬레이션',
      desc: '16분기 동안 한국은행·기재부·금융위 3대 정책축을 조율해 물가·환율·가계부채를 관리합니다.',
      category: 'game',
      categoryLabel: '게임',
      kind: '게임',
      href: 'apps/kr-policy/',
      keywords: ['한국은행', '기재부', '금융위', '기준금리', '환율', '가계부채', '부동산', '게임'],
      icon: '<circle cx="12" cy="12" r="9"/><path d="M8 14s1.5 2 4 2 4-2 4-2"/><line x1="9" x2="9.01" y1="9" y2="9"/><line x1="15" x2="15.01" y1="9" y2="9"/>'
    },
    {
      id: 'empire',
      name: '금융제국',
      desc: '한강 금융가에서 작은 투자사로 시작해 자산 배분과 경영으로 금융 제국을 키우는 게임입니다.',
      category: 'game',
      categoryLabel: '게임',
      kind: '게임',
      href: 'apps/empire/',
      keywords: ['금융제국', '경영', '시뮬레이션', '자산 배분', '빌딩', '게임'],
      icon: '<path d="M3 21h18"/><path d="M6 21V7l6-4 6 4v14"/><path d="M10 11h4M10 15h4"/>'
    }
  ];

  // State
  const state = {
    category: 'all',
    kind: 'all',
    query: ''
  };

  // DOM References
  const grid = document.getElementById('tools-grid');
  const emptyState = document.getElementById('empty-state');
  const resultMeta = document.getElementById('result-meta');
  const searchInput = document.getElementById('tool-search');
  const searchClear = document.getElementById('search-clear');
  const resetBtn = document.getElementById('reset-filters-btn');
  const tabBtns = document.querySelectorAll('.tab-btn');
  const kindChips = document.querySelectorAll('.kind-chip');

  function renderTools() {
    const q = state.query.trim().toLowerCase();

    const filtered = TOOLS.filter((tool) => {
      if (tool.hiddenByDefault && !q) return false;
      if (state.category !== 'all' && tool.category !== state.category) return false;
      if (state.kind !== 'all') {
        if (state.kind === 'CSV') {
          if (!tool.csv) return false;
        } else if (tool.kind !== state.kind) {
          return false;
        }
      }
      if (q) {
        const haystack = [tool.name, tool.desc, tool.kind, tool.categoryLabel, ...tool.keywords]
          .join(' ')
          .toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    });

    resultMeta.textContent = `총 ${filtered.length}개 도구 표시 중`;

    if (filtered.length === 0) {
      grid.innerHTML = '';
      emptyState.hidden = false;
      return;
    }

    emptyState.hidden = true;
    grid.innerHTML = filtered
      .map((tool) => {
        const isLocal = LOCAL_APPS.has(tool.id);
        const url = APP_BASE + tool.href;
        const targetAttr = '';
        const badgeClass = tool.csv ? 'tool-badge csv' : 'tool-badge';
        const redesignedBadge = isLocal ? '<span class="tool-badge" style="background:var(--accent-soft);color:var(--accent);border-color:transparent;">리디자인</span>' : '';
        return `
          <a class="tool-card" href="${escapeHtml(url)}"${targetAttr}>
            <div>
              <div class="tool-card-top">
                <span class="tool-icon cat-${escapeHtml(tool.category)}" aria-hidden="true">
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                    ${tool.icon}
                  </svg>
                </span>
                <div class="tool-badges">
                  ${redesignedBadge}
                  <span class="${badgeClass}">${escapeHtml(tool.kind)}</span>
                </div>
              </div>
              <div class="tool-body" style="margin-top: 16px;">
                <h3>${escapeHtml(tool.name)}</h3>
                <p>${escapeHtml(tool.desc)}</p>
              </div>
            </div>
            <div class="tool-footer">
              <span class="tool-cat-label">${escapeHtml(tool.categoryLabel)}</span>
              <span class="tool-open">
                바로 열기
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                  <path d="M7 17 17 7M7 7h10v10"/>
                </svg>
              </span>
            </div>
          </a>
        `;
      })
      .join('');
  }

  // Category Tab Handlers
  tabBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      state.category = btn.dataset.category;
      tabBtns.forEach((b) => {
        const active = b === btn;
        b.classList.toggle('is-active', active);
        b.setAttribute('aria-selected', String(active));
      });
      renderTools();
    });
  });

  // Kind Filter Handlers
  kindChips.forEach((chip) => {
    chip.addEventListener('click', () => {
      state.kind = chip.dataset.kind;
      kindChips.forEach((c) => c.classList.toggle('is-active', c === chip));
      renderTools();
    });
  });

  // Search Input Handlers
  searchInput.addEventListener('input', () => {
    state.query = searchInput.value;
    searchClear.hidden = state.query.length === 0;
    renderTools();
  });

  searchClear.addEventListener('click', () => {
    searchInput.value = '';
    state.query = '';
    searchClear.hidden = true;
    searchInput.focus();
    renderTools();
  });

  resetBtn.addEventListener('click', () => {
    state.category = 'all';
    state.kind = 'all';
    state.query = '';
    searchInput.value = '';
    searchClear.hidden = true;
    tabBtns.forEach((b) => {
      const active = b.dataset.category === 'all';
      b.classList.toggle('is-active', active);
      b.setAttribute('aria-selected', String(active));
    });
    kindChips.forEach((c) => c.classList.toggle('is-active', c.dataset.kind === 'all'));
    renderTools();
  });

  // Header Search Trigger & "/" Keyboard Shortcut
  const headerSearchBtn = document.getElementById('header-search-btn');
  function focusSearch() {
    document.getElementById('tools').scrollIntoView({ behavior: 'smooth', block: 'start' });
    setTimeout(() => searchInput.focus({ preventScroll: true }), 260);
  }
  headerSearchBtn.addEventListener('click', focusSearch);

  document.addEventListener('keydown', (e) => {
    const tag = document.activeElement && document.activeElement.tagName;
    if (e.key === '/' && tag !== 'INPUT' && tag !== 'TEXTAREA') {
      e.preventDefault();
      focusSearch();
    } else if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
      e.preventDefault();
      focusSearch();
    }
  });

  // Theme Toggle
  const themeToggle = document.getElementById('theme-toggle');
  themeToggle.addEventListener('click', () => {
    const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
    const next = isDark ? 'light' : 'dark';
    if (next === 'dark') {
      document.documentElement.setAttribute('data-theme', 'dark');
    } else {
      document.documentElement.removeAttribute('data-theme');
    }
    try {
      localStorage.setItem('stocklab-theme', next);
    } catch (e) {}
    updateMiniLab();
  });

  // Mobile Menu Drawer
  const mobileBtn = document.getElementById('mobile-menu-btn');
  const mobileDrawer = document.getElementById('mobile-drawer');
  mobileBtn.addEventListener('click', () => {
    const open = mobileBtn.getAttribute('aria-expanded') === 'true';
    mobileBtn.setAttribute('aria-expanded', String(!open));
    mobileDrawer.hidden = open;
  });

  mobileDrawer.querySelectorAll('a').forEach((link) => {
    link.addEventListener('click', () => {
      mobileBtn.setAttribute('aria-expanded', 'false');
      mobileDrawer.hidden = true;
    });
  });

  // Interactive Mini Lab: Leverage Volatility Drag Calculator
  const volSlider = document.getElementById('vol-slider');
  const yearsSlider = document.getElementById('years-slider');
  const volOutput = document.getElementById('vol-output');
  const yearsOutput = document.getElementById('years-output');
  const kpi2x = document.getElementById('kpi-2x');
  const kpi2xKrw = document.getElementById('kpi-2x-krw');
  const kpi3x = document.getElementById('kpi-3x');
  const kpi3xKrw = document.getElementById('kpi-3x-krw');
  const chartTag = document.getElementById('chart-tag');
  const dragChart = document.getElementById('drag-chart');

  function calcRemaining(leverage, sigma, years) {
    // Expected geometric drag when underlying total return = 0%
    return Math.exp(-0.5 * leverage * (leverage - 1) * sigma * sigma * years);
  }

  function updateMiniLab() {
    const volPct = Number(volSlider.value);
    const years = Number(yearsSlider.value);
    const sigma = volPct / 100;

    volOutput.textContent = `${volPct}%`;
    yearsOutput.textContent = `${years}년`;
    chartTag.textContent = `σ=${volPct}% · T=${years}Y`;

    const r1 = 1;
    const r2 = calcRemaining(2, sigma, years);
    const r3 = calcRemaining(3, sigma, years);

    const loss2 = (r2 - 1) * 100;
    const loss3 = (r3 - 1) * 100;

    kpi2x.textContent = `${loss2.toFixed(1)}%`;
    kpi2xKrw.textContent = `약 ${Math.round(r2 * 1000).toLocaleString('ko-KR')}만 원`;
    kpi3x.textContent = `${loss3.toFixed(1)}%`;
    kpi3xKrw.textContent = `약 ${Math.round(r3 * 1000).toLocaleString('ko-KR')}만 원`;

    const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
    const textMuted = isDark ? '#94a3b8' : '#64748b';
    const textMain = isDark ? '#f1f5f9' : '#0f172a';
    const trackBg = isDark ? 'rgba(255,255,255,0.07)' : 'rgba(15,23,42,0.06)';
    const c1 = isDark ? '#60a5fa' : '#1d4ed8';
    const c2 = isDark ? '#fbbf24' : '#d97706';
    const c3 = isDark ? '#f87171' : '#dc2626';

    const rows = [
      { label: '1배 지수', ratio: r1, color: c1, y: 24 },
      { label: '2배 ETF', ratio: r2, color: c2, y: 74 },
      { label: '3배 ETF', ratio: r3, color: c3, y: 124 }
    ];

    const barX = 76;
    const maxW = 276;

    dragChart.innerHTML = rows
      .map((row) => {
        const w = Math.max(8, Math.round(row.ratio * maxW));
        const pctLabel = `${(row.ratio * 100).toFixed(1)}%`;
        return `
          <text x="0" y="${row.y + 16}" fill="${textMuted}" font-size="12" font-weight="600">${row.label}</text>
          <rect x="${barX}" y="${row.y}" width="${maxW}" height="24" rx="7" fill="${trackBg}"/>
          <rect x="${barX}" y="${row.y}" width="${w}" height="24" rx="7" fill="${row.color}"/>
          <text x="${barX + maxW + 10}" y="${row.y + 16}" fill="${textMain}" font-family="ui-monospace, Menlo, monospace" font-size="12" font-weight="700">${pctLabel}</text>
        `;
      })
      .join('');
  }

  volSlider.addEventListener('input', updateMiniLab);
  yearsSlider.addEventListener('input', updateMiniLab);

  // Initial render
  renderTools();
  updateMiniLab();
})();
