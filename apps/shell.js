(() => {
  'use strict';

  // Sync theme with homepage localStorage key 'stocklab-theme'
  try {
    const saved = localStorage.getItem('stocklab-theme');
    if (saved === 'dark' || (!saved && window.matchMedia('(prefers-color-scheme: dark)').matches)) {
      document.documentElement.setAttribute('data-theme', 'dark');
    }
  } catch (e) {}

  const REDESIGNED_APPS = [
    { id: 'research-radar', name: '퀀트 논문·리서치 레이더', href: '../research-radar/', tag: '실시간 논문' },
    { id: 'terminal', name: 'OPEN TERMINAL', href: '../terminal/', tag: '실시간 터미널' },
    { id: 'live-market-desk', name: '글로벌 라이브 데스크', href: '../live-market-desk/', tag: '개장·시세' },
    { id: 'sql-screener', name: 'SQL 금융 스크리너', href: '../sql-screener/', tag: 'SQL·검증' },
    { id: 'damodaran', name: '다모다란 DCF · WACC', href: '../damodaran/', tag: '밸류에이션' },
    { id: 'leverage', name: '레버리지 ETF 실험', href: '../leverage/', tag: '실제 지수 백테스트' },
    { id: 'bond-curve', name: '채권·금리 커브 랩', href: '../bond-curve/', tag: 'QuantLib' },
    { id: 'ledger', name: '복식부기 원장', href: '../ledger/', tag: 'Beancount' },
    { id: 'tax', name: '절세 계좌 찾기', href: '../tax/', tag: '2027 세법 조문' },
    { id: 'dca', name: '적립식 투자 비교', href: '../dca/', tag: '시뮬레이션' },
    { id: 'calculators', name: '주식 계산기 5종', href: '../calculators/', tag: '직접 입력' },
    { id: 'option-calc', name: '옵션 계산기', href: '../option-calc/', tag: '그릭스·손익' },
    { id: 'kr-policy', name: '한국 경제정책 시뮬', href: '../kr-policy/', tag: '게임' },
    { id: 'fiscal-model', name: '재정준칙·국민연금', href: '../fiscal-model/', tag: '거시 분석' },
    { id: 'ecos-rg', name: '거시 r−g 국가채무', href: '../ecos-rg/', tag: '몬테카를로' },
    { id: 'empire', name: '금융제국', href: '../empire/', tag: '게임' }
  ];

  window.StockLabShell = {
    init(currentAppId, currentTitle) {
      const header = document.getElementById('app-topbar');
      if (!header) return;

      const menuLinks = REDESIGNED_APPS.map((app) => {
        const cls = app.id === currentAppId ? 'is-current' : '';
        return `<a class="${cls}" href="${app.href}"><span>${app.name}</span><span class="sw-tag">${app.tag}</span></a>`;
      }).join('');

      header.innerHTML = `
        <div class="app-topbar-inner">
          <div class="topbar-left">
            <a class="back-home" href="../../index.html">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m15 18-6-6 6-6"/></svg>
              <span>주식 실험실</span>
            </a>
            <span class="topbar-divider" aria-hidden="true"></span>
            <span class="topbar-app-name">${currentTitle}</span>
          </div>
          <div class="topbar-right">
            <div class="app-switcher">
              <button type="button" class="switcher-btn" id="switcher-btn" aria-expanded="false" aria-controls="switcher-menu">
                <span>다른 도구</span>
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>
              </button>
              <div class="switcher-menu" id="switcher-menu" hidden>
                ${menuLinks}
              </div>
            </div>
            <button type="button" class="icon-btn" id="lab-theme-toggle" aria-label="테마 전환" title="라이트/다크 모드 전환">
              <svg class="icon-sun" width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <circle cx="12" cy="12" r="4"></circle>
                <path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41"></path>
              </svg>
              <svg class="icon-moon" width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"></path>
              </svg>
            </button>
          </div>
        </div>
      `;

      const swBtn = document.getElementById('switcher-btn');
      const swMenu = document.getElementById('switcher-menu');
      swBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        const open = swBtn.getAttribute('aria-expanded') === 'true';
        swBtn.setAttribute('aria-expanded', String(!open));
        swMenu.hidden = open;
      });
      document.addEventListener('click', () => {
        swBtn.setAttribute('aria-expanded', 'false');
        swMenu.hidden = true;
      });

      const themeBtn = document.getElementById('lab-theme-toggle');
      themeBtn.addEventListener('click', () => {
        const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
        const next = isDark ? 'light' : 'dark';
        if (next === 'dark') {
          document.documentElement.setAttribute('data-theme', 'dark');
        } else {
          document.documentElement.removeAttribute('data-theme');
        }
        try { localStorage.setItem('stocklab-theme', next); } catch (e) {}
        window.dispatchEvent(new CustomEvent('stocklab:themechange', { detail: { theme: next } }));
      });
    },

    isDark() {
      return document.documentElement.getAttribute('data-theme') === 'dark';
    },

    fmtKRW(v) {
      return `${Math.round(v).toLocaleString('ko-KR')}원`;
    },

    fmtPct(v, digits = 1) {
      const sign = v > 0 ? '+' : '';
      return `${sign}${v.toFixed(digits)}%`;
    }
  };
})();
