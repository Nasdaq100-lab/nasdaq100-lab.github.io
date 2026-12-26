(() => {
  'use strict';

  window.StockLabShell.init('research-radar', '퀀트 논문 · 리서치 레이더');

  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  let activeTopic = 'quantitative finance portfolio backtesting';
  let activeModel = 'voltarget';

  // Main Tabs
  document.querySelectorAll('.lab-tab').forEach((btn) => {
    btn.addEventListener('click', () => {
      const t = btn.dataset.tab;
      document.querySelectorAll('.lab-tab').forEach((b) => b.classList.toggle('is-active', b === btn));
      ['papers', 'models', 'reports'].forEach((id) => {
        document.getElementById(`tab-${id}`).hidden = id !== t;
      });
      if (t === 'models') renderModel();
    });
  });

  // 1. Live OpenAlex Quant Paper Fetcher (CORS-enabled, zero API key)
  async function loadPapers() {
    const status = document.getElementById('radar-status');
    const countEl = document.getElementById('paper-count');
    const listEl = document.getElementById('paper-list');
    status.textContent = 'OpenAlex 조회 중...';
    listEl.innerHTML = '<div class="paper-card"><p style="margin:0; color:var(--text-muted);">최신 학술 논문을 불러오는 중입니다...</p></div>';

    try {
      const url = `https://api.openalex.org/works?search=${encodeURIComponent(activeTopic)}&filter=from_publication_date:2024-01-01&sort=publication_date:desc&per-page=10`;
      const res = await fetch(url);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const json = await res.json();
      const items = Array.isArray(json.results) ? json.results : [];

      countEl.textContent = `최신 ${items.length}편 (OpenAlex LIVE)`;
      status.textContent = `실시간 연동 정상 (${new Date().toISOString().slice(0, 10)})`;

      if (!items.length) {
        listEl.innerHTML = '<div class="paper-card"><p style="margin:0;">검색된 논문이 없습니다.</p></div>';
        return;
      }

      listEl.innerHTML = items.map((w) => {
        const title = w.title || 'Untitled Paper';
        const date = w.publication_date || String(w.publication_year || '-');
        const authors = (w.authorships || []).slice(0, 3).map((a) => a.author?.display_name).filter(Boolean).join(', ') || 'Unknown';
        const cites = Number(w.cited_by_count || 0);
        const venue = w.primary_location?.source?.display_name || 'Preprint / Open Archive';
        const rawLink = w.doi || w.primary_location?.landing_page_url || w.id || '';
        const safeHref = /^https:\/\//.test(rawLink) ? rawLink : '#';
        return `
          <article class="paper-card">
            <div class="paper-head">
              <h3 class="paper-title"><a href="${esc(safeHref)}" target="_blank" rel="noopener noreferrer">${esc(title)} ↗</a></h3>
              <span class="mono" style="font-size:11.5px; color:var(--accent); white-space:nowrap;">${esc(date)}</span>
            </div>
            <div class="paper-meta">
              <span>저자: ${esc(authors)}</span>
              <span>출처: ${esc(venue)}</span>
              <span class="mono">인용 ${cites}회</span>
            </div>
          </article>
        `;
      }).join('');
    } catch (e) {
      status.textContent = '네트워크 지연 (재시도 가능)';
      countEl.textContent = '연결 대기';
      listEl.innerHTML = '<div class="paper-card"><p style="margin:0; color:var(--warn);">OpenAlex API 응답이 지연되고 있습니다. 상단 "최신 논문 새로고침" 버튼을 다시 눌러 주세요.</p></div>';
    }
  }

  document.querySelectorAll('#topic-pills .pill-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      activeTopic = btn.dataset.q;
      document.querySelectorAll('#topic-pills .pill-btn').forEach((b) => b.classList.toggle('is-active', b === btn));
      loadPapers();
    });
  });

  document.getElementById('btn-reload-papers').addEventListener('click', loadPapers);

  // 2. Executable Quant Paper Models
  const modelState = {
    vtTarget: 15, vtRealized: 32, vtCap: 150,
    ouTheta: 0.12, ouSigma: 2.0,
    kellyWin: 54, kellyPayoff: 1.25, kellyFrac: 0.5
  };

  function renderModelControls() {
    const wrap = document.getElementById('model-controls');
    if (activeModel === 'voltarget') {
      wrap.innerHTML = `
        <div class="field"><div class="field-row"><label for="m-vt-t">목표 연 변동성 (σ*)</label><span class="field-val mono" id="mv-1">${modelState.vtTarget}%</span></div><input type="range" id="m-vt-t" min="5" max="30" step="1" value="${modelState.vtTarget}"></div>
        <div class="field"><div class="field-row"><label for="m-vt-r">최근 실현 변동성 (σ_t)</label><span class="field-val mono" id="mv-2">${modelState.vtRealized}%</span></div><input type="range" id="m-vt-r" min="8" max="65" step="1" value="${modelState.vtRealized}"></div>
        <div class="field"><div class="field-row"><label for="m-vt-c">최대 레버리지 한도</label><span class="field-val mono" id="mv-3">${modelState.vtCap}%</span></div><input type="range" id="m-vt-c" min="100" max="200" step="10" value="${modelState.vtCap}"></div>
      `;
      ['m-vt-t', 'm-vt-r', 'm-vt-c'].forEach((id, idx) => {
        document.getElementById(id).addEventListener('input', (e) => {
          const keys = ['vtTarget', 'vtRealized', 'vtCap'];
          modelState[keys[idx]] = Number(e.target.value);
          renderModel();
        });
      });
    } else if (activeModel === 'ou') {
      wrap.innerHTML = `
        <div class="field"><div class="field-row"><label for="m-ou-th">회귀 속도 (θ, 일간)</label><span class="field-val mono" id="mv-1">${modelState.ouTheta.toFixed(2)}</span></div><input type="range" id="m-ou-th" min="0.02" max="0.50" step="0.01" value="${modelState.ouTheta}"></div>
        <div class="field"><div class="field-row"><label for="m-ou-s">초기 괴리 (Z-Score)</label><span class="field-val mono" id="mv-2">${modelState.ouSigma.toFixed(1)}σ</span></div><input type="range" id="m-ou-s" min="0.5" max="3.5" step="0.1" value="${modelState.ouSigma}"></div>
      `;
      document.getElementById('m-ou-th').addEventListener('input', (e) => { modelState.ouTheta = Number(e.target.value); renderModel(); });
      document.getElementById('m-ou-s').addEventListener('input', (e) => { modelState.ouSigma = Number(e.target.value); renderModel(); });
    } else {
      wrap.innerHTML = `
        <div class="field"><div class="field-row"><label for="m-k-w">승률 (p)</label><span class="field-val mono" id="mv-1">${modelState.kellyWin}%</span></div><input type="range" id="m-k-w" min="35" max="75" step="1" value="${modelState.kellyWin}"></div>
        <div class="field"><div class="field-row"><label for="m-k-b">손익비 (b = 평균이익/평균손실)</label><span class="field-val mono" id="mv-2">${modelState.kellyPayoff.toFixed(2)}</span></div><input type="range" id="m-k-b" min="0.6" max="3.0" step="0.05" value="${modelState.kellyPayoff}"></div>
        <div class="field"><div class="field-row"><label for="m-k-f">부분 켈리 계수 (Fractional)</label><span class="field-val mono" id="mv-3">${(modelState.kellyFrac * 100).toFixed(0)}%</span></div><input type="range" id="m-k-f" min="0.1" max="1.0" step="0.05" value="${modelState.kellyFrac}"></div>
      `;
      document.getElementById('m-k-w').addEventListener('input', (e) => { modelState.kellyWin = Number(e.target.value); renderModel(); });
      document.getElementById('m-k-b').addEventListener('input', (e) => { modelState.kellyPayoff = Number(e.target.value); renderModel(); });
      document.getElementById('m-k-f').addEventListener('input', (e) => { modelState.kellyFrac = Number(e.target.value); renderModel(); });
    }
  }

  function renderModel() {
    const isDark = window.StockLabShell.isDark();
    const grid = isDark ? 'rgba(255,255,255,0.08)' : 'rgba(15,23,42,0.08)';
    const axis = isDark ? '#94a3b8' : '#64748b';
    const col = isDark ? '#60a5fa' : '#1d4ed8';
    const col2 = isDark ? '#34d399' : '#059669';
    const W = 760, H = 280, pad = { top: 20, right: 24, bottom: 32, left: 56 };
    const pW = W - pad.left - pad.right, pH = H - pad.top - pad.bottom;

    if (activeModel === 'voltarget') {
      const { vtTarget, vtRealized, vtCap } = modelState;
      const el1 = document.getElementById('mv-1'); if (el1) el1.textContent = `${vtTarget}%`;
      const el2 = document.getElementById('mv-2'); if (el2) el2.textContent = `${vtRealized}%`;
      const el3 = document.getElementById('mv-3'); if (el3) el3.textContent = `${vtCap}%`;

      const rawW = (vtTarget / Math.max(1, vtRealized)) * 100;
      const weight = Math.min(vtCap, rawW);
      const cash = Math.max(0, 100 - weight);

      document.getElementById('model-kpis').innerHTML = `
        <div class="kpi-box"><span class="kpi-label">권장 위험자산 비중 (w_t)</span><strong class="kpi-value c-accent">${weight.toFixed(1)}%</strong><span class="kpi-note mono">w = min(한도, σ* / σ_t)</span></div>
        <div class="kpi-box"><span class="kpi-label">현금(안전자산) 비중</span><strong class="kpi-value c-good">${cash.toFixed(1)}%</strong><span class="kpi-note">고변동 국면 자동 방어</span></div>
        <div class="kpi-box"><span class="kpi-label">예상 포트폴리오 변동성</span><strong class="kpi-value">${((weight / 100) * vtRealized).toFixed(1)}%</strong><span class="kpi-note">목표 ${vtTarget}% 기준</span></div>
      `;
      document.getElementById('model-chart-title').textContent = '실현 변동성(σ) 변화에 따른 최적 투자 비중 곡선';
      document.getElementById('model-chart-desc').textContent = 'Barroso & Santa-Clara (2015, JFE): 시장 변동성이 급등할수록 비중을 축소해 모멘텀·주식 크래시를 방어합니다.';

      const pts = [];
      for (let v = 8; v <= 64; v += 2) pts.push([v, Math.min(vtCap, (vtTarget / v) * 100)]);
      const xOf = (v) => pad.left + ((v - 8) / 56) * pW;
      const yOf = (w) => pad.top + (1 - w / vtCap) * pH;
      let svg = '';
      for (let t = 0; t <= 4; t++) {
        const w = (t / 4) * vtCap;
        const y = yOf(w);
        svg += `<line x1="${pad.left}" y1="${y}" x2="${W - pad.right}" y2="${y}" stroke="${grid}"/>`;
        svg += `<text x="${pad.left - 8}" y="${y + 4}" text-anchor="end" fill="${axis}" font-size="11" font-family="ui-monospace, Menlo, monospace">${Math.round(w)}%</text>`;
      }
      const d = pts.map(([v, w], i) => `${i === 0 ? 'M' : 'L'}${xOf(v).toFixed(1)},${yOf(w).toFixed(1)}`).join(' ');
      svg += `<path d="${d}" fill="none" stroke="${col}" stroke-width="2.6"/>`;
      svg += `<circle cx="${xOf(vtRealized).toFixed(1)}" cy="${yOf(weight).toFixed(1)}" r="6" fill="${col2}"/>`;
      document.getElementById('model-svg').innerHTML = svg;

      document.getElementById('ai-prompt-box').textContent =
        `Barroso & Santa-Clara (2015) 변동성 타겟팅 전략(목표 변동성 ${vtTarget}%, 현재 실현변동성 ${vtRealized}%, 최대 한도 ${vtCap}%)을 Python으로 백테스트하고, 일일 리밸런싱 시 거래비용(편도 10bp)을 반영한 샤프 지수와 MDD를 비교하는 코드를 작성해 줘.`;
    } else if (activeModel === 'ou') {
      const { ouTheta, ouSigma } = modelState;
      const el1 = document.getElementById('mv-1'); if (el1) el1.textContent = ouTheta.toFixed(2);
      const el2 = document.getElementById('mv-2'); if (el2) el2.textContent = `${ouSigma.toFixed(1)}σ`;

      const halfLife = Math.log(2) / ouTheta;
      document.getElementById('model-kpis').innerHTML = `
        <div class="kpi-box"><span class="kpi-label">기대 반감기 (Half-Life)</span><strong class="kpi-value c-accent">${halfLife.toFixed(1)}거래일</strong><span class="kpi-note mono">HL = ln(2) / θ</span></div>
        <div class="kpi-box"><span class="kpi-label">10일 후 잔존 괴리</span><strong class="kpi-value c-good">${(ouSigma * Math.exp(-ouTheta * 10)).toFixed(2)}σ</strong><span class="kpi-note">초기 ${ouSigma.toFixed(1)}σ 대비</span></div>
        <div class="kpi-box"><span class="kpi-label">적정 페어트레이딩 호라이즌</span><strong class="kpi-value">${Math.round(halfLife * 2)}일</strong><span class="kpi-note">반감기의 약 2배 보유</span></div>
      `;
      document.getElementById('model-chart-title').textContent = 'Ornstein-Uhlenbeck 기대 평균회귀 경로 (30거래일)';
      document.getElementById('model-chart-desc').textContent = '페어트레이딩·통계적 차익거래에서 스프레드 괴리가 평균(0)으로 수렴하는 속도를 추정합니다.';

      const xOf = (day) => pad.left + (day / 30) * pW;
      const yOf = (z) => pad.top + (1 - z / 3.6) * pH;
      let svg = '';
      [0, 1, 2, 3].forEach((z) => {
        const y = yOf(z);
        svg += `<line x1="${pad.left}" y1="${y}" x2="${W - pad.right}" y2="${y}" stroke="${grid}"/>`;
        svg += `<text x="${pad.left - 8}" y="${y + 4}" text-anchor="end" fill="${axis}" font-size="11" font-family="ui-monospace, Menlo, monospace">${z}σ</text>`;
      });
      let d = '';
      for (let day = 0; day <= 30; day++) {
        const z = ouSigma * Math.exp(-ouTheta * day);
        d += `${day === 0 ? 'M' : 'L'}${xOf(day).toFixed(1)},${yOf(z).toFixed(1)} `;
      }
      svg += `<path d="${d}" fill="none" stroke="${col}" stroke-width="2.6"/>`;
      if (halfLife <= 30) {
        svg += `<circle cx="${xOf(halfLife).toFixed(1)}" cy="${yOf(ouSigma / 2).toFixed(1)}" r="5.5" fill="${col2}"/>`;
      }
      document.getElementById('model-svg').innerHTML = svg;

      document.getElementById('ai-prompt-box').textContent =
        `Ornstein-Uhlenbeck 평균회귀 모델(θ=${ouTheta.toFixed(2)}, 반감기 ${halfLife.toFixed(1)}일, 진입 ${ouSigma.toFixed(1)}σ)을 두 상관 ETF 페어에 적용해 ADF 공적분 검정과 진입/청산 백테스트를 수행하는 Python 코드를 작성해 줘.`;
    } else {
      const { kellyWin, kellyPayoff, kellyFrac } = modelState;
      const el1 = document.getElementById('mv-1'); if (el1) el1.textContent = `${kellyWin}%`;
      const el2 = document.getElementById('mv-2'); if (el2) el2.textContent = kellyPayoff.toFixed(2);
      const el3 = document.getElementById('mv-3'); if (el3) el3.textContent = `${(kellyFrac * 100).toFixed(0)}%`;

      const p = kellyWin / 100, q = 1 - p, b = kellyPayoff;
      const fullK = Math.max(0, (p * b - q) / b);
      const adjK = fullK * kellyFrac;
      const ev = p * b - q;

      document.getElementById('model-kpis').innerHTML = `
        <div class="kpi-box"><span class="kpi-label">풀 켈리 최적 비중 (f*)</span><strong class="kpi-value">${(fullK * 100).toFixed(1)}%</strong><span class="kpi-note mono">f* = (pb − q) / b</span></div>
        <div class="kpi-box"><span class="kpi-label">권장 부분 켈리 비중</span><strong class="kpi-value c-accent">${(adjK * 100).toFixed(1)}%</strong><span class="kpi-note">변동성·추정오차 방어</span></div>
        <div class="kpi-box"><span class="kpi-label">1회 거래 기대값 (EV)</span><strong class="kpi-value ${ev > 0 ? 'c-good' : 'c-bad'}">${ev >= 0 ? '+' : ''}${ev.toFixed(3)}R</strong><span class="kpi-note">양수일 때만 우위 존재</span></div>
      `;
      document.getElementById('model-chart-title').textContent = '베팅 비중(f)별 기하 성장률 (Log-Wealth Growth Curve)';
      document.getElementById('model-chart-desc').textContent = '풀 켈리(f*)를 넘겨 과도하게 베팅하면 기대수익이 양수여도 복리 성장률이 급락해 파산 위험이 커집니다.';

      const pts = [];
      for (let f = 0; f <= 0.95; f += 0.025) {
        const g = p * Math.log(1 + f * b) + q * Math.log(Math.max(1e-6, 1 - f));
        pts.push([f, g * 100]);
      }
      const ys = pts.map((x) => x[1]);
      const minY = Math.min(-5, ...ys), maxY = Math.max(3, ...ys) * 1.15;
      const xOf = (f) => pad.left + (f / 0.95) * pW;
      const yOf = (g) => pad.top + (1 - (g - minY) / (maxY - minY)) * pH;
      let svg = `<line x1="${pad.left}" y1="${yOf(0)}" x2="${W - pad.right}" y2="${yOf(0)}" stroke="${axis}" stroke-dasharray="4 4" opacity="0.6"/>`;
      const d = pts.map(([f, g], i) => `${i === 0 ? 'M' : 'L'}${xOf(f).toFixed(1)},${yOf(g).toFixed(1)}`).join(' ');
      svg += `<path d="${d}" fill="none" stroke="${col}" stroke-width="2.6"/>`;
      if (adjK > 0 && adjK < 0.95) {
        const gAdj = (p * Math.log(1 + adjK * b) + q * Math.log(1 - adjK)) * 100;
        svg += `<circle cx="${xOf(adjK).toFixed(1)}" cy="${yOf(gAdj).toFixed(1)}" r="6" fill="${col2}"/>`;
      }
      document.getElementById('model-svg').innerHTML = svg;

      document.getElementById('ai-prompt-box').textContent =
        `승률 ${kellyWin}%, 손익비 ${kellyPayoff.toFixed(2)}, 부분 켈리 ${(kellyFrac * 100).toFixed(0)}%(권장 비중 ${(adjK * 100).toFixed(1)}%) 전략을 팻테일(Student-t) 분포에서 10,000회 몬테카를로 시뮬레이션해 최대 낙폭(MDD) 분포를 검증하는 Python 코드를 작성해 줘.`;
    }
  }

  document.querySelectorAll('#model-selector button').forEach((btn) => {
    btn.addEventListener('click', () => {
      activeModel = btn.dataset.m;
      document.querySelectorAll('#model-selector button').forEach((b) => b.classList.toggle('is-active', b === btn));
      renderModelControls();
      renderModel();
    });
  });

  document.getElementById('copy-prompt-btn').addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(document.getElementById('ai-prompt-box').textContent);
      document.getElementById('copy-prompt-btn').textContent = '복사 완료!';
      setTimeout(() => { document.getElementById('copy-prompt-btn').textContent = 'AI 프롬프트 복사'; }, 1500);
    } catch (e) {}
  });

  window.addEventListener('stocklab:themechange', renderModel);

  renderModelControls();
  loadPapers();
})();
