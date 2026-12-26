    (function () {
      'use strict';

      const STORAGE_KEY = 'sct_state_v1';

      const DEFAULT_STATE = {
        activeTab: 'avg',
        theme: 'light',
        palette: 'kr', // 'kr' (red up / blue down) | 'global' (green up / red down)
        avg: {
          currency: 'KRW',
          initPrice: 72000,
          initQty: 100,
          currentPrice: 58000,
          rows: [
            { price: 60000, qty: 50 },
            { price: 55000, qty: 50 }
          ]
        },
        tax: {
          market: 'KR',
          buyPrice: 70000,
          sellPrice: 77000,
          qty: 100,
          buyFee: 0.015,
          sellFee: 0.015,
          tradeTax: 0.20,
          fxRate: 1400,
          fxSpread: 0.1,
          priorGain: 0,
          cgtRate: 22,
          deduction: 2500000
        },
        fx: {
          principal: 10000,
          baseRate: 1400,
          stockCenter: 0,
          changeCenter: 0,
          stockStep: 5,
          rateStep: 2,
          selectedRow: 2,
          selectedCol: 2
        },
        risk: {
          currency: 'KRW',
          account: 20000000,
          maxPct: 1,
          entry: 70000,
          stop: 66500,
          target: 80500
        },
        card: {
          ticker: '예시 종목',
          market: 'KR',
          avg: 65000,
          curr: 71500,
          qty: 100,
          type: '평가손익',
          memo: '예시 메모',
          ratioOnly: false,
          maskAmt: false,
          cardTheme: 'dark'
        }
      };

      const KR_PRESETS = [
        { label: '코스피 0.20%', tradeTax: 0.20, buyFee: 0.015, sellFee: 0.015 },
        { label: '코스닥 0.20%', tradeTax: 0.20, buyFee: 0.015, sellFee: 0.015 },
        { label: '코넥스 0.10%', tradeTax: 0.10, buyFee: 0.015, sellFee: 0.015 },
        { label: 'ETF/ETN 0%', tradeTax: 0.0, buyFee: 0.0036, sellFee: 0.0036 },
        { label: '수수료 우대 0.0036%', buyFee: 0.0036, sellFee: 0.0036 }
      ];

      const US_PRESETS = [
        { label: '기본 (0.25% + SEC 0.00206%)', buyFee: 0.25, sellFee: 0.25, tradeTax: 0.00206 },
        { label: '이벤트 (0.07% + SEC 0.00206%)', buyFee: 0.07, sellFee: 0.07, tradeTax: 0.00206 },
        { label: '저수수료 (0.04% + SEC 0.00206%)', buyFee: 0.04, sellFee: 0.04, tradeTax: 0.00206 }
      ];

      function clone(obj) {
        return JSON.parse(JSON.stringify(obj));
      }

      function loadState() {
        const base = clone(DEFAULT_STATE);
        try {
          if (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches) {
            base.theme = 'dark';
          }
        } catch (e) {}
        try {
          const raw = localStorage.getItem(STORAGE_KEY);
          if (!raw) return base;
          const saved = JSON.parse(raw);
          return {
            ...base,
            ...saved,
            avg: { ...base.avg, ...(saved.avg || {}), rows: Array.isArray(saved?.avg?.rows) ? saved.avg.rows : base.avg.rows },
            tax: { ...base.tax, ...(saved.tax || {}) },
            fx: { ...base.fx, ...(saved.fx || {}) },
            risk: { ...base.risk, ...(saved.risk || {}) },
            card: { ...base.card, ...(saved.card || {}) }
          };
        } catch (e) {
          return base;
        }
      }

      let state = loadState();

      function saveState() {
        try {
          localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
        } catch (e) {}
      }

      // Formatting helpers
      function n(val, fallback = 0) {
        const parsed = parseFloat(val);
        return Number.isFinite(parsed) ? parsed : fallback;
      }

      function fmtMoney(val, cur = 'KRW', signed = false) {
        if (!Number.isFinite(val)) return '-';
        const sign = val < 0 ? '-' : (signed && val > 0 ? '+' : '');
        const abs = Math.abs(val);
        if (cur === 'USD') {
          return sign + '$' + abs.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
        }
        return sign + Math.round(abs).toLocaleString('ko-KR') + '원';
      }

      function fmtPrice(val, cur = 'KRW') {
        if (!Number.isFinite(val)) return '-';
        if (cur === 'USD') {
          return '$' + val.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 4 });
        }
        return Math.round(val).toLocaleString('ko-KR') + '원';
      }

      function fmtQty(val) {
        if (!Number.isFinite(val)) return '-';
        return Number.isInteger(val) ? val.toLocaleString('ko-KR') : val.toLocaleString('ko-KR', { maximumFractionDigits: 4 });
      }

      function fmtPct(val, signed = true, digits = 2) {
        if (!Number.isFinite(val)) return '-';
        const sign = val > 0 && signed ? '+' : '';
        return sign + val.toFixed(digits) + '%';
      }

      function el(id) { return document.getElementById(id); }

      let toastTimer = null;
      function showToast(msg) {
        const t = el('toast');
        t.textContent = msg;
        t.classList.add('show');
        clearTimeout(toastTimer);
        toastTimer = setTimeout(() => t.classList.remove('show'), 2200);
      }

      function copyToClipboard(text, label) {
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(text).then(
            () => showToast(label || '복사되었습니다'),
            () => fallbackCopy(text, label)
          );
        } else {
          fallbackCopy(text, label);
        }
      }

      function fallbackCopy(text, label) {
        const ta = document.createElement('textarea');
        ta.value = text;
        ta.style.position = 'fixed';
        ta.style.left = '-9999px';
        document.body.appendChild(ta);
        ta.select();
        try {
          document.execCommand('copy');
          showToast(label || '복사되었습니다');
        } catch (e) {
          showToast('복사에 실패했습니다. 직접 선택해 주세요.');
        }
        document.body.removeChild(ta);
      }

      // Theme & Palette
      function applyTheme() {
        document.documentElement.setAttribute('data-theme', state.theme);
        document.documentElement.setAttribute('data-palette', state.palette);
        const icon = el('themeIcon');
        if (state.theme === 'dark') {
          icon.innerHTML = '<circle cx="12" cy="12" r="4"></circle><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41"></path>';
        } else {
          icon.innerHTML = '<path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"></path>';
        }
        el('paletteLabel').textContent = state.palette === 'kr' ? 'KR 빨강/파랑' : '글로벌 초록/빨강';
      }

      // Tabs
      function switchTab(tabId) {
        state.activeTab = tabId;
        document.querySelectorAll('.tab-btn').forEach(btn => {
          const active = btn.dataset.tab === tabId;
          btn.classList.toggle('active', active);
          btn.setAttribute('aria-selected', String(active));
        });
        document.querySelectorAll('.panel').forEach(p => {
          p.classList.toggle('active', p.id === 'panel-' + tabId);
        });
        saveState();
        if (tabId === 'card') renderCard();
      }

      // ============================================================
      // 1. 물타기·평단가·본전 계산기
      // ============================================================
      function renderAvgRows() {
        const list = el('avgBuyList');
        list.innerHTML = '';
        state.avg.rows.forEach((row, idx) => {
          const div = document.createElement('div');
          div.className = 'buy-row';
          div.innerHTML = `
            <div class="idx">${idx + 1}</div>
            <input type="number" step="any" min="0" data-avg-row="${idx}" data-field="price" value="${row.price ?? ''}" placeholder="매수 단가" aria-label="${idx + 1}차 매수 단가" />
            <input type="number" step="any" min="0" data-avg-row="${idx}" data-field="qty" value="${row.qty ?? ''}" placeholder="수량" aria-label="${idx + 1}차 매수 수량" />
            <button type="button" class="btn btn-sm btn-danger-ghost" data-avg-del="${idx}" title="삭제" aria-label="${idx + 1}차 삭제">✕</button>
          `;
          list.appendChild(div);
        });

        list.querySelectorAll('input').forEach(inp => {
          inp.addEventListener('input', () => {
            const i = Number(inp.dataset.avgRow);
            const f = inp.dataset.field;
            state.avg.rows[i][f] = inp.value === '' ? '' : n(inp.value, 0);
            saveState();
            calcAvg();
          });
        });
        list.querySelectorAll('button[data-avg-del]').forEach(btn => {
          btn.addEventListener('click', () => {
            const i = Number(btn.dataset.avgDel);
            state.avg.rows.splice(i, 1);
            saveState();
            renderAvgRows();
            calcAvg();
          });
        });
      }

      function syncAvgInputs() {
        const cur = state.avg.currency;
        const sym = cur === 'USD' ? '$' : '₩';
        el('avgCurPrefix1').textContent = sym;
        el('avgCurPrefix2').textContent = sym;
        document.querySelectorAll('[data-avg-cur]').forEach(b => b.classList.toggle('active', b.dataset.avgCur === cur));
        el('avgInitPrice').value = state.avg.initPrice;
        el('avgInitQty').value = state.avg.initQty;
        el('avgCurrentPrice').value = state.avg.currentPrice;
        renderAvgRows();
        calcAvg();
      }

      function calcAvg() {
        const cur = state.avg.currency;
        const initPrice = Math.max(0, n(state.avg.initPrice));
        const initQty = Math.max(0, n(state.avg.initQty));
        const initCost = initPrice * initQty;

        let cumQty = initQty;
        let cumCost = initCost;
        let lastBuyPrice = initPrice;

        const steps = [];
        if (initQty > 0) {
          steps.push({ label: '기존', price: initPrice, qty: initQty, avg: initPrice });
        }

        let addCost = 0;
        state.avg.rows.forEach((row, idx) => {
          const p = Math.max(0, n(row.price));
          const q = Math.max(0, n(row.qty));
          if (q > 0 && p >= 0) {
            cumQty += q;
            const c = p * q;
            cumCost += c;
            addCost += c;
            lastBuyPrice = p;
            steps.push({ label: (idx + 1) + '차', price: p, qty: cumQty, avg: cumQty > 0 ? cumCost / cumQty : 0 });
          }
        });

        const newAvg = cumQty > 0 ? cumCost / cumQty : 0;
        const refInput = state.avg.currentPrice !== '' && n(state.avg.currentPrice) > 0;
        const refPrice = refInput ? n(state.avg.currentPrice) : lastBuyPrice;

        el('avgNewPrice').textContent = cumQty > 0 ? fmtPrice(newAvg, cur) : '-';
        if (initPrice > 0 && cumQty > 0) {
          const diffPct = ((newAvg - initPrice) / initPrice) * 100;
          const dEl = el('avgDelta');
          dEl.textContent = `${fmtPrice(newAvg - initPrice, cur)} (${fmtPct(diffPct)})`;
          dEl.className = 'kpi-sub ' + (diffPct < 0 ? 'txt-loss' : diffPct > 0 ? 'txt-gain' : '');
        } else {
          el('avgDelta').textContent = '-';
          el('avgDelta').className = 'kpi-sub';
        }

        const beBox = el('avgBreakevenBox');
        const pnlBox = el('avgPnlBox');
        beBox.className = 'kpi';
        pnlBox.className = 'kpi';

        if (cumQty > 0 && refPrice > 0) {
          const needPct = ((newAvg - refPrice) / refPrice) * 100;
          const pnlVal = (refPrice - newAvg) * cumQty;
          const pnlPct = newAvg > 0 ? ((refPrice - newAvg) / newAvg) * 100 : 0;

          el('avgBreakevenPct').textContent = needPct <= 0 ? '수익권 (0.00%)' : fmtPct(needPct, true);
          el('avgBreakevenPct').className = 'kpi-val ' + (needPct <= 0 ? 'txt-gain' : 'txt-loss');
          el('avgRefPriceNote').textContent = (refInput ? '현재가 ' : '마지막 매수가 ') + fmtPrice(refPrice, cur) + ' 기준';

          el('avgPnlVal').textContent = fmtMoney(pnlVal, cur, true);
          el('avgPnlVal').className = 'kpi-val ' + (pnlVal > 0 ? 'txt-gain' : pnlVal < 0 ? 'txt-loss' : '');
          el('avgPnlPct').textContent = fmtPct(pnlPct, true);
          el('avgPnlPct').className = 'kpi-sub ' + (pnlVal > 0 ? 'txt-gain' : pnlVal < 0 ? 'txt-loss' : '');
          if (pnlVal > 0) pnlBox.classList.add('is-gain');
          if (pnlVal < 0) pnlBox.classList.add('is-loss');
        } else {
          el('avgBreakevenPct').textContent = '-';
          el('avgBreakevenPct').className = 'kpi-val';
          el('avgRefPriceNote').textContent = '-';
          el('avgPnlVal').textContent = '-';
          el('avgPnlVal').className = 'kpi-val';
          el('avgPnlPct').textContent = '-';
        }

        el('avgInitCost').textContent = fmtMoney(initCost, cur);
        el('avgAddCost').textContent = fmtMoney(addCost, cur);
        el('avgTotalCost').textContent = fmtMoney(cumCost, cur);
        el('avgTotalQty').textContent = fmtQty(cumQty) + '주';

        const tbody = el('avgStepTable');
        tbody.innerHTML = steps.length ? steps.map(s => {
          const be = refPrice > 0 ? ((s.avg - refPrice) / refPrice) * 100 : 0;
          const beText = be <= 0 ? '<span class="txt-gain">수익권</span>' : `<span class="txt-loss">${fmtPct(be, true)}</span>`;
          return `<tr>
            <td><strong>${s.label}</strong></td>
            <td>${fmtPrice(s.price, cur)}</td>
            <td>${fmtQty(s.qty)}</td>
            <td><strong>${fmtPrice(s.avg, cur)}</strong></td>
            <td>${refPrice > 0 ? beText : '-'}</td>
          </tr>`;
        }).join('') : '<tr><td colspan="5" style="text-align:center;color:var(--text-subtle);">수량을 입력하세요</td></tr>';

        return { cur, newAvg, refPrice, cumQty };
      }

      // ============================================================
      // 2. 수수료·세금 반영 실수익 계산기
      // ============================================================
      function renderTaxPresets() {
        const row = el('taxPresetRow');
        const list = state.tax.market === 'KR' ? KR_PRESETS : US_PRESETS;
        row.innerHTML = '';
        list.forEach(p => {
          const b = document.createElement('button');
          b.type = 'button';
          b.className = 'chip';
          b.textContent = p.label;
          b.addEventListener('click', () => {
            if (p.buyFee !== undefined) state.tax.buyFee = p.buyFee;
            if (p.sellFee !== undefined) state.tax.sellFee = p.sellFee;
            if (p.tradeTax !== undefined) state.tax.tradeTax = p.tradeTax;
            syncTaxInputs();
            saveState();
            showToast(`프리셋 적용: ${p.label}`);
          });
          row.appendChild(b);
        });
      }

      function syncTaxInputs() {
        const isUS = state.tax.market === 'US';
        const sym = isUS ? '$' : '₩';
        document.querySelectorAll('[data-tax-market]').forEach(b => b.classList.toggle('active', b.dataset.taxMarket === state.tax.market));
        el('taxPrefix1').textContent = sym;
        el('taxPrefix2').textContent = sym;
        el('taxTradeLabel').textContent = isUS ? 'SEC Fee (매도·최소 $0.01)' : '증권거래세·농특세 (매도)';
        el('taxUsExtras').style.display = isUS ? 'block' : 'none';
        el('taxSummarySubtitle').textContent = isUS ? '해외주식(미국) 기준 · 추정 환율 반영' : '국내주식 매매 기준';

        el('taxBuyPrice').value = state.tax.buyPrice;
        el('taxSellPrice').value = state.tax.sellPrice;
        el('taxQty').value = state.tax.qty;
        el('taxBuyFee').value = state.tax.buyFee;
        el('taxSellFee').value = state.tax.sellFee;
        el('taxTradeTax').value = state.tax.tradeTax;
        el('taxFxRate').value = state.tax.fxRate;
        el('taxFxSpread').value = state.tax.fxSpread;
        el('taxPriorGain').value = state.tax.priorGain;
        el('taxCgtRate').value = state.tax.cgtRate;
        el('taxDeduction').value = state.tax.deduction;

        renderTaxPresets();
        calcTax();
      }

      function calcTax() {
        const isUS = state.tax.market === 'US';
        const cur = isUS ? 'USD' : 'KRW';
        const buyPrice = Math.max(0, n(state.tax.buyPrice));
        const sellPrice = Math.max(0, n(state.tax.sellPrice));
        const qty = Math.max(0, n(state.tax.qty));
        const buyFeeRate = Math.max(0, n(state.tax.buyFee)) / 100;
        const sellFeeRate = Math.max(0, n(state.tax.sellFee)) / 100;
        const tradeTaxRate = Math.max(0, n(state.tax.tradeTax)) / 100;

        const grossBuy = buyPrice * qty;
        const grossSell = sellPrice * qty;
        const buyFee = grossBuy * buyFeeRate;
        const sellFee = grossSell * sellFeeRate;
        let tradeTax = grossSell * tradeTaxRate;
        if (isUS && grossSell > 0 && tradeTaxRate > 0 && tradeTax < 0.01) {
          tradeTax = 0.01; // SEC fee min $0.01
        }

        const totalFees = buyFee + sellFee + tradeTax;
        const preTaxProfit = grossSell - grossBuy - totalFees;

        // Break-even sell price: S * (1 - sellFee - tradeTax) = buyPrice * (1 + buyFee)
        const denom = 1 - sellFeeRate - tradeTaxRate;
        const beSell = (buyPrice > 0 && denom > 0) ? (buyPrice * (1 + buyFeeRate)) / denom : 0;
        const beGainPct = buyPrice > 0 ? ((beSell - buyPrice) / buyPrice) * 100 : 0;

        let netProfit = preTaxProfit;
        let fxSpreadCostKrw = 0;
        let estCgtKrw = 0;
        let netProfitKrw = 0;
        let totalCostDisplay = fmtMoney(totalFees, cur);
        let costPct = grossBuy > 0 ? (totalFees / grossBuy) * 100 : 0;

        const rows = [
          ['총 매수금액', fmtMoney(grossBuy, cur)],
          ['총 매도금액', fmtMoney(grossSell, cur)],
          ['매수 수수료', fmtMoney(buyFee, cur)],
          ['매도 수수료', fmtMoney(sellFee, cur)],
          [isUS ? 'SEC Fee (매도)' : '증권거래세·농특세', fmtMoney(tradeTax, cur)],
          ['세전·수수료 후 손익', fmtMoney(preTaxProfit, cur, true), preTaxProfit > 0 ? 'txt-gain' : preTaxProfit < 0 ? 'txt-loss' : '']
        ];

        if (isUS) {
          const fx = Math.max(1, n(state.tax.fxRate, 1400));
          const spread = Math.max(0, n(state.tax.fxSpread)) / 100;
          const priorGain = n(state.tax.priorGain);
          const deduction = Math.max(0, n(state.tax.deduction, 2500000));
          const cgtRate = Math.max(0, n(state.tax.cgtRate, 22)) / 100;

          const tradeGainKrw = preTaxProfit * fx;
          fxSpreadCostKrw = (grossBuy + grossSell) * fx * spread;
          const annualGainKrw = priorGain + tradeGainKrw;
          const taxableBase = Math.max(0, annualGainKrw - deduction);
          const taxWithTrade = taxableBase * cgtRate;
          const taxWithoutTrade = Math.max(0, priorGain - deduction) * cgtRate;
          estCgtKrw = Math.max(0, taxWithTrade - taxWithoutTrade);

          netProfitKrw = tradeGainKrw - fxSpreadCostKrw - estCgtKrw;
          const netPct = grossBuy > 0 ? (netProfitKrw / (grossBuy * fx)) * 100 : 0;

          rows.push(['환전 스프레드 추정 (왕복)', fmtMoney(fxSpreadCostKrw, 'KRW')]);
          rows.push(['연간 합산 양도손익 (추정)', fmtMoney(annualGainKrw, 'KRW', true)]);
          rows.push(['과세표준 (기본공제 후)', fmtMoney(taxableBase, 'KRW')]);
          rows.push(['이번 매매분 추가 양도세 추정', fmtMoney(estCgtKrw, 'KRW')]);
          rows.push(['최종 원화 세후 순손익', fmtMoney(netProfitKrw, 'KRW', true), netProfitKrw > 0 ? 'txt-gain' : netProfitKrw < 0 ? 'txt-loss' : '', true]);

          el('taxNetLabel').textContent = '세후 순손익 (원화 추정)';
          el('taxNetProfit').textContent = fmtMoney(netProfitKrw, 'KRW', true);
          el('taxNetPct').textContent = fmtPct(netPct, true) + ' · USD ' + fmtMoney(preTaxProfit, 'USD', true);
          el('taxNetBox').className = 'kpi hero ' + (netProfitKrw > 0 ? 'is-gain' : netProfitKrw < 0 ? 'is-loss' : '');
          el('taxNetProfit').className = 'kpi-val ' + (netProfitKrw > 0 ? 'txt-gain' : netProfitKrw < 0 ? 'txt-loss' : '');
          const totalAllKrw = totalFees * fx + fxSpreadCostKrw + estCgtKrw;
          totalCostDisplay = fmtMoney(totalAllKrw, 'KRW');
          costPct = grossBuy > 0 ? (totalAllKrw / (grossBuy * fx)) * 100 : 0;
        } else {
          const netPct = grossBuy > 0 ? (netProfit / grossBuy) * 100 : 0;
          rows.push(['최종 세후 순손익', fmtMoney(netProfit, 'KRW', true), netProfit > 0 ? 'txt-gain' : netProfit < 0 ? 'txt-loss' : '', true]);
          el('taxNetLabel').textContent = '세후 순손익';
          el('taxNetProfit').textContent = fmtMoney(netProfit, 'KRW', true);
          el('taxNetPct').textContent = fmtPct(netPct, true);
          el('taxNetBox').className = 'kpi hero ' + (netProfit > 0 ? 'is-gain' : netProfit < 0 ? 'is-loss' : '');
          el('taxNetProfit').className = 'kpi-val ' + (netProfit > 0 ? 'txt-gain' : netProfit < 0 ? 'txt-loss' : '');
        }

        el('taxBreakevenSell').textContent = beSell > 0 ? fmtPrice(beSell, cur) : '-';
        el('taxBreakevenGain').textContent = beSell > 0 ? `매수가 대비 ${fmtPct(beGainPct, true)}` : '-';
        el('taxTotalCosts').textContent = totalCostDisplay;
        el('taxCostPct').textContent = grossBuy > 0 ? `매수금액 대비 ${costPct.toFixed(2)}%` : '-';

        el('taxBreakdown').innerHTML = rows.map(([k, v, cls, isTotal]) =>
          `<div class="br-row${isTotal ? ' total' : ''}"><span>${k}</span><span class="${cls || ''}">${v}</span></div>`
        ).join('');

        return { cur, buyPrice, sellPrice, qty };
      }

      // ============================================================
      // 3. 환율(USD/KRW) 손익 민감도 시뮬레이터
      // ============================================================
      function syncFxInputs() {
        el('fxPrincipal').value = state.fx.principal;
        el('fxBaseRate').value = state.fx.baseRate;
        el('fxStockCenter').value = state.fx.stockCenter;
        el('fxChangeCenter').value = state.fx.changeCenter;
        el('fxStockStep').value = String(state.fx.stockStep);
        el('fxRateStep').value = String(state.fx.rateStep);
        calcFx();
      }

      function heatColor(pct) {
        const isDark = state.theme === 'dark';
        const isKR = state.palette === 'kr';
        const intensity = Math.min(1, Math.abs(pct) / 30);
        if (pct === 0) return isDark ? 'rgba(148,163,184,0.1)' : 'rgba(148,163,184,0.12)';
        const isUp = pct > 0;
        let rgb;
        if (isKR) rgb = isUp ? '220,38,38' : '37,99,235';
        else rgb = isUp ? '22,163,74' : '220,38,38';
        const alpha = (isDark ? 0.14 : 0.08) + intensity * (isDark ? 0.42 : 0.34);
        return `rgba(${rgb},${alpha.toFixed(2)})`;
      }

      function calcFx() {
        const principal = Math.max(0, n(state.fx.principal, 10000));
        const baseRate = Math.max(1, n(state.fx.baseRate, 1400));
        const stockCenter = n(state.fx.stockCenter, 0);
        const changeCenter = n(state.fx.changeCenter, 0);
        const sStep = Math.max(1, n(state.fx.stockStep, 5));
        const rStep = Math.max(1, n(state.fx.rateStep, 2));

        const stockVals = [2, 1, 0, -1, -2].map(m => stockCenter + m * sStep);
        const fxVals = [-2, -1, 0, 1, 2].map(m => changeCenter + m * rStep);

        const table = el('fxHeatmap');
        let html = '<thead><tr><th class="heatmap-corner">주가 \\ 환율</th>';
        fxVals.forEach(fx => {
          html += `<th>${fmtPct(fx, true, 0)}<div style="font-weight:500;font-size:10px;opacity:0.8;">${Math.round(baseRate * (1 + fx / 100)).toLocaleString('ko-KR')}</div></th>`;
        });
        html += '</tr></thead><tbody>';

        stockVals.forEach((st, rIdx) => {
          html += `<tr><th>${fmtPct(st, true, 0)}</th>`;
          fxVals.forEach((fx, cIdx) => {
            const netPct = ((1 + st / 100) * (1 + fx / 100) - 1) * 100;
            const isSel = rIdx === state.fx.selectedRow && cIdx === state.fx.selectedCol;
            const isBase = rIdx === 2 && cIdx === 2;
            html += `<td data-r="${rIdx}" data-c="${cIdx}" class="${isSel ? 'is-base' : ''}" style="background:${heatColor(netPct)};font-weight:${isBase ? 800 : 700};">${fmtPct(netPct, true, 2)}</td>`;
          });
          html += '</tr>';
        });
        html += '</tbody>';
        table.innerHTML = html;

        table.querySelectorAll('td').forEach(td => {
          td.addEventListener('click', () => {
            state.fx.selectedRow = Number(td.dataset.r);
            state.fx.selectedCol = Number(td.dataset.c);
            saveState();
            calcFx();
          });
        });

        const st = stockVals[state.fx.selectedRow] ?? stockVals[2];
        const fx = fxVals[state.fx.selectedCol] ?? fxVals[2];
        const netPct = ((1 + st / 100) * (1 + fx / 100) - 1) * 100;
        const initKrw = principal * baseRate;
        const endRate = baseRate * (1 + fx / 100);
        const endKrw = principal * (1 + st / 100) * endRate;
        const profitKrw = endKrw - initKrw;
        const fxEffect = netPct - st;

        el('fxSelectedBadge').textContent = `주가 ${fmtPct(st, true, 0)} / 환율 ${fmtPct(fx, true, 0)}`;
        el('fxDetailScenario').textContent = `주가 ${fmtPct(st, true, 0)} · 환율 ${fmtPct(fx, true, 0)}`;
        el('fxDetailRate').textContent = `${Math.round(baseRate).toLocaleString('ko-KR')}원 → ${Math.round(endRate).toLocaleString('ko-KR')}원`;
        el('fxDetailPct').textContent = fmtPct(netPct, true, 2);
        el('fxDetailPct').className = 'kpi-val ' + (netPct > 0 ? 'txt-gain' : netPct < 0 ? 'txt-loss' : '');
        el('fxDetailDiff').textContent = `환차손익 효과 ${fmtPct(fxEffect, true, 2)}p`;
        el('fxDetailNetBox').className = 'kpi ' + (netPct > 0 ? 'is-gain' : netPct < 0 ? 'is-loss' : '');
        el('fxDetailKrw').textContent = fmtMoney(endKrw, 'KRW');
        el('fxDetailProfit').textContent = `손익 ${fmtMoney(profitKrw, 'KRW', true)}`;
        el('fxDetailProfit').className = 'kpi-sub ' + (profitKrw > 0 ? 'txt-gain' : profitKrw < 0 ? 'txt-loss' : '');
      }

      // ============================================================
      // 4. 손익비·포지션 사이징(리스크 룰) 계산기
      // ============================================================
      function syncRiskInputs() {
        const cur = state.risk.currency;
        const sym = cur === 'USD' ? '$' : '₩';
        document.querySelectorAll('[data-risk-cur]').forEach(b => b.classList.toggle('active', b.dataset.riskCur === cur));
        ['riskPrefix1', 'riskPrefix2', 'riskPrefix3', 'riskPrefix4'].forEach(id => el(id).textContent = sym);
        el('riskAccount').value = state.risk.account;
        el('riskMaxPct').value = state.risk.maxPct;
        el('riskEntry').value = state.risk.entry;
        el('riskStop').value = state.risk.stop;
        el('riskTarget').value = state.risk.target;
        calcRisk();
      }

      function calcRisk() {
        const cur = state.risk.currency;
        const account = Math.max(0, n(state.risk.account));
        const maxPct = Math.max(0, n(state.risk.maxPct));
        const entry = Math.max(0, n(state.risk.entry));
        const stop = Math.max(0, n(state.risk.stop));
        const target = Math.max(0, n(state.risk.target));

        const warn = el('riskWarning');
        if (entry <= 0 || stop <= 0 || stop >= entry) {
          warn.style.display = 'flex';
          warn.textContent = '매수(Long) 포지션 기준 손절가는 진입가보다 낮아야 합니다.';
          el('riskRecQty').textContent = '-';
          el('riskAllocPct').textContent = '-';
          el('riskRR').textContent = '-';
          el('riskBeWinrate').textContent = '-';
          el('riskRecovery').textContent = '-';
          el('riskStopPct').textContent = '-';
          return;
        }
        warn.style.display = 'none';

        const maxLossAmt = account * (maxPct / 100);
        const riskPerShare = entry - stop;
        const rewardPerShare = Math.max(0, target - entry);
        const recQty = Math.floor(maxLossAmt / riskPerShare);
        const allocAmt = recQty * entry;
        const allocPct = account > 0 ? (allocAmt / account) * 100 : 0;
        const actualLoss = recQty * riskPerShare;
        const targetProfit = recQty * rewardPerShare;
        const rr = riskPerShare > 0 ? rewardPerShare / riskPerShare : 0;
        const beWinrate = rr > 0 ? (1 / (1 + rr)) * 100 : 100;
        const stopPct = (riskPerShare / entry) * 100;
        const acctDdPct = account > 0 ? (actualLoss / account) * 100 : 0;
        const recoveryPct = acctDdPct < 100 ? (acctDdPct / (100 - acctDdPct)) * 100 : Infinity;

        el('riskRecQty').textContent = fmtQty(recQty) + '주';
        el('riskAllocPct').textContent = `계좌 대비 ${allocPct.toFixed(1)}%`;
        el('riskRR').textContent = `1 : ${rr.toFixed(2)}`;
        el('riskBeWinrate').textContent = `손익분기 승률 ${beWinrate.toFixed(1)}%`;
        el('riskRecovery').textContent = Number.isFinite(recoveryPct) ? fmtPct(recoveryPct, true, 2) : '-';
        el('riskStopPct').textContent = `종목 손절폭 -${stopPct.toFixed(2)}%`;

        el('riskMaxLossAmt').textContent = fmtMoney(maxLossAmt, cur);
        el('riskPerShare').textContent = fmtPrice(riskPerShare, cur);
        el('riskAllocAmt').textContent = fmtMoney(allocAmt, cur);
        el('riskActualLoss').textContent = fmtMoney(-actualLoss, cur, true);
        el('riskTargetProfit').textContent = fmtMoney(targetProfit, cur, true);

        const totalBar = riskPerShare + rewardPerShare || 1;
        el('rrBarRisk').style.width = `${(riskPerShare / totalBar) * 100}%`;
        el('rrBarReward').style.width = `${(rewardPerShare / totalBar) * 100}%`;
        el('rrLossLabel').textContent = `손실폭 -${stopPct.toFixed(2)}%`;
        el('rrGainLabel').textContent = `목표폭 +${((rewardPerShare / entry) * 100).toFixed(2)}%`;

        const dds = [5, 10, 20, 30, 50, 70];
        el('ddTable').innerHTML = dds.map(d => {
          const rec = (d / (100 - d)) * 100;
          return `<tr>
            <td class="txt-loss"><strong>-${d}%</strong></td>
            <td class="txt-gain"><strong>+${rec.toFixed(1)}%</strong></td>
            <td>${100 - d}%</td>
          </tr>`;
        }).join('');
      }

      // ============================================================
      // 5. 커뮤니티 인증 요약 카드 생성기
      // ============================================================
      function syncCardInputs() {
        el('cardTicker').value = state.card.ticker;
        el('cardMarket').value = state.card.market;
        el('cardAvg').value = state.card.avg;
        el('cardCurr').value = state.card.curr;
        el('cardQty').value = state.card.qty;
        el('cardType').value = state.card.type;
        el('cardMemo').value = state.card.memo;
        el('cardRatioOnly').checked = !!state.card.ratioOnly;
        el('cardMaskAmt').checked = !!state.card.maskAmt;
        document.querySelectorAll('[data-card-theme]').forEach(b => b.classList.toggle('active', b.dataset.cardTheme === state.card.cardTheme));
        renderCard();
      }

      function getCardData() {
        const c = state.card;
        const cur = c.market === 'US' ? 'USD' : 'KRW';
        const avg = Math.max(0, n(c.avg));
        const curr = Math.max(0, n(c.curr));
        const qty = Math.max(0, n(c.qty));
        const pct = avg > 0 ? ((curr - avg) / avg) * 100 : 0;
        const pnl = (curr - avg) * qty;
        const invested = avg * qty;
        const ticker = (c.ticker || '종목명').trim();
        const today = new Date();
        const dateStr = `${today.getFullYear()}.${String(today.getMonth() + 1).padStart(2, '0')}.${String(today.getDate()).padStart(2, '0')}`;
        return { ...c, cur, avg, curr, qty, pct, pnl, invested, ticker, dateStr };
      }

      function buildCardText(markdown = false) {
        const d = getCardData();
        const masked = d.maskAmt || d.ratioOnly;
        const lines = [];
        if (markdown) {
          lines.push(`### 📊 ${d.ticker} · ${d.type}`);
          lines.push(`- **수익률**: ${fmtPct(d.pct, true, 2)}`);
          if (!d.ratioOnly) {
            lines.push(`- **평단 → 현재**: ${d.maskAmt ? '***' : fmtPrice(d.avg, d.cur)} → ${d.maskAmt ? '***' : fmtPrice(d.curr, d.cur)}`);
            lines.push(`- **수량 / 손익**: ${masked ? '***주 / ***' : `${fmtQty(d.qty)}주 / ${fmtMoney(d.pnl, d.cur, true)}`}`);
          } else {
            lines.push(`- **모드**: 비율(%) 전용 인증`);
          }
          if (d.memo) lines.push(`- **메모**: ${d.memo}`);
          lines.push(`> ${d.dateStr} · 투자 권유 아님`);
        } else {
          lines.push(`[${d.type}] ${d.ticker} (${d.dateStr})`);
          lines.push(`수익률: ${fmtPct(d.pct, true, 2)}`);
          if (!d.ratioOnly) {
            lines.push(`평단/현재: ${d.maskAmt ? '***' : fmtPrice(d.avg, d.cur)} → ${d.maskAmt ? '***' : fmtPrice(d.curr, d.cur)}`);
            lines.push(`수량/손익: ${masked ? '***주 / ***' : `${fmtQty(d.qty)}주 / ${fmtMoney(d.pnl, d.cur, true)}`}`);
          } else {
            lines.push(`(비율 % 전용 모드)`);
          }
          if (d.memo) lines.push(`메모: ${d.memo}`);
          lines.push(`※ 투자 권유가 아닌 계산·기록용 요약입니다.`);
        }
        return lines.join('\n');
      }

      function roundRect(ctx, x, y, w, h, r) {
        ctx.beginPath();
        ctx.moveTo(x + r, y);
        ctx.lineTo(x + w - r, y);
        ctx.quadraticCurveTo(x + w, y, x + w, y + r);
        ctx.lineTo(x + w, y + h - r);
        ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
        ctx.lineTo(x + r, y + h);
        ctx.quadraticCurveTo(x, y + h, x, y + h - r);
        ctx.lineTo(x, y + r);
        ctx.quadraticCurveTo(x, y, x + r, y);
        ctx.closePath();
      }

      function renderCard() {
        const d = getCardData();
        const canvas = el('shareCanvas');
        const ctx = canvas.getContext('2d');
        const W = canvas.width;
        const H = canvas.height;
        const isDark = d.cardTheme === 'dark';
        const isKR = state.palette === 'kr';

        const bg = isDark ? '#0f172a' : '#f8fafc';
        const cardBg = isDark ? '#1e293b' : '#ffffff';
        const border = isDark ? '#334155' : '#e2e8f0';
        const text = isDark ? '#f8fafc' : '#0f172a';
        const muted = isDark ? '#94a3b8' : '#64748b';
        const isUp = d.pct > 0;
        const isDown = d.pct < 0;
        const accent = isUp ? (isKR ? '#ef4444' : '#22c55e') : (isDown ? (isKR ? '#3b82f6' : '#ef4444') : '#64748b');
        const accentSoft = isUp
          ? (isKR ? 'rgba(239,68,68,0.16)' : 'rgba(34,197,94,0.16)')
          : (isDown ? (isKR ? 'rgba(59,130,246,0.16)' : 'rgba(239,68,68,0.16)') : 'rgba(100,116,139,0.16)');

        ctx.fillStyle = bg;
        ctx.fillRect(0, 0, W, H);

        ctx.fillStyle = cardBg;
        roundRect(ctx, 36, 36, W - 72, H - 72, 28);
        ctx.fill();
        ctx.strokeStyle = border;
        ctx.lineWidth = 2;
        ctx.stroke();

        ctx.fillStyle = accent;
        roundRect(ctx, 36, 36, W - 72, 12, 6);
        ctx.fill();

        ctx.font = '700 22px -apple-system, BlinkMacSystemFont, "Noto Sans KR", sans-serif';
        const badgeText = d.ratioOnly ? `${d.type} · 비율(%) 전용` : (d.maskAmt ? `${d.type} · 금액 가림` : d.type);
        const bw = ctx.measureText(badgeText).width + 36;
        ctx.fillStyle = accentSoft;
        roundRect(ctx, 84, 86, bw, 44, 22);
        ctx.fill();
        ctx.fillStyle = accent;
        ctx.textBaseline = 'middle';
        ctx.fillText(badgeText, 102, 108);

        ctx.textAlign = 'right';
        ctx.fillStyle = muted;
        ctx.font = '600 22px -apple-system, BlinkMacSystemFont, "Noto Sans KR", sans-serif';
        ctx.fillText(d.dateStr, W - 84, 108);
        ctx.textAlign = 'left';

        ctx.fillStyle = text;
        ctx.font = '800 50px -apple-system, BlinkMacSystemFont, "Noto Sans KR", sans-serif';
        ctx.fillText(d.ticker.slice(0, 22), 84, 182);

        ctx.fillStyle = accent;
        ctx.font = '900 104px -apple-system, BlinkMacSystemFont, "Noto Sans KR", sans-serif';
        ctx.fillText(fmtPct(d.pct, true, 2), 84, 290);

        const boxY = 368;
        const boxH = 104;
        if (d.ratioOnly) {
          ctx.fillStyle = isDark ? 'rgba(15,23,42,0.55)' : '#f1f5f9';
          roundRect(ctx, 84, boxY, W - 168, boxH, 16);
          ctx.fill();
          ctx.fillStyle = muted;
          ctx.font = '600 23px -apple-system, BlinkMacSystemFont, "Noto Sans KR", sans-serif';
          ctx.fillText('프라이버시 보호: 비율(%) 전용 모드', 112, boxY + 38);
          ctx.fillStyle = text;
          ctx.font = '700 26px -apple-system, BlinkMacSystemFont, "Noto Sans KR", sans-serif';
          ctx.fillText(d.memo ? d.memo.slice(0, 38) : '단가·수량·금액 정보가 비공개 처리되었습니다.', 112, boxY + 72);
        } else {
          const cols = [
            { label: '평균 매수가', val: d.maskAmt ? '●●●●●●' : fmtPrice(d.avg, d.cur) },
            { label: '현재 / 매도가', val: d.maskAmt ? '●●●●●●' : fmtPrice(d.curr, d.cur) },
            { label: '손익 금액', val: d.maskAmt ? '●●●●●●' : fmtMoney(d.pnl, d.cur, true), color: accent }
          ];
          const gap = 18;
          const cw = (W - 168 - gap * 2) / 3;
          cols.forEach((col, i) => {
            const x = 84 + i * (cw + gap);
            ctx.fillStyle = isDark ? 'rgba(15,23,42,0.55)' : '#f1f5f9';
            roundRect(ctx, x, boxY, cw, boxH, 16);
            ctx.fill();
            ctx.fillStyle = muted;
            ctx.font = '600 19px -apple-system, BlinkMacSystemFont, "Noto Sans KR", sans-serif';
            ctx.fillText(col.label, x + 20, boxY + 34);
            ctx.fillStyle = col.color || text;
            ctx.font = '800 27px -apple-system, BlinkMacSystemFont, "Noto Sans KR", sans-serif';
            ctx.fillText(col.val, x + 20, boxY + 72);
          });
        }

        if (!d.ratioOnly && d.memo) {
          ctx.fillStyle = muted;
          ctx.font = '600 20px -apple-system, BlinkMacSystemFont, "Noto Sans KR", sans-serif';
          ctx.fillText(`“${d.memo.slice(0, 44)}”`, 84, 502);
        }

        ctx.fillStyle = muted;
        ctx.font = '500 16px -apple-system, BlinkMacSystemFont, "Noto Sans KR", sans-serif';
        ctx.fillText('투자 권유가 아닌 계산·기록용 카드입니다', 84, H - 58);

        el('cardTextPreview').textContent = buildCardText(false);
      }

      // ============================================================
      // Event Bindings
      // ============================================================
      document.querySelectorAll('.tab-btn').forEach(btn => {
        btn.addEventListener('click', () => switchTab(btn.dataset.tab));
      });

      el('themeToggle').addEventListener('click', () => {
        state.theme = state.theme === 'dark' ? 'light' : 'dark';
        applyTheme();
        calcFx();
        saveState();
      });

      el('paletteToggle').addEventListener('click', () => {
        state.palette = state.palette === 'kr' ? 'global' : 'kr';
        applyTheme();
        calcFx();
        renderCard();
        saveState();
      });

      el('resetBtn').addEventListener('click', () => el('resetModal').classList.add('open'));
      el('resetCancel').addEventListener('click', () => el('resetModal').classList.remove('open'));
      el('resetModal').addEventListener('click', e => {
        if (e.target === el('resetModal')) el('resetModal').classList.remove('open');
      });
      el('resetConfirm').addEventListener('click', () => {
        const keepTheme = state.theme;
        const keepPalette = state.palette;
        const keepTab = state.activeTab;
        state = clone(DEFAULT_STATE);
        state.theme = keepTheme;
        state.palette = keepPalette;
        state.activeTab = keepTab;
        try { localStorage.removeItem(STORAGE_KEY); } catch (e) {}
        syncAll();
        el('resetModal').classList.remove('open');
        showToast('모든 입력값을 기본값으로 초기화했습니다');
      });

      document.querySelectorAll('[data-avg-cur]').forEach(b => {
        b.addEventListener('click', () => {
          state.avg.currency = b.dataset.avgCur;
          if (state.avg.currency === 'USD' && state.avg.initPrice > 1000) {
            state.avg.initPrice = 120;
            state.avg.currentPrice = 95;
            state.avg.rows = [{ price: 100, qty: 10 }, { price: 90, qty: 15 }];
          } else if (state.avg.currency === 'KRW' && state.avg.initPrice < 500) {
            state.avg.initPrice = 72000;
            state.avg.currentPrice = 58000;
            state.avg.rows = [{ price: 60000, qty: 50 }, { price: 55000, qty: 50 }];
          }
          syncAvgInputs();
          saveState();
        });
      });
      el('avgInitPrice').addEventListener('input', e => { state.avg.initPrice = e.target.value; saveState(); calcAvg(); });
      el('avgInitQty').addEventListener('input', e => { state.avg.initQty = e.target.value; saveState(); calcAvg(); });
      el('avgCurrentPrice').addEventListener('input', e => { state.avg.currentPrice = e.target.value; saveState(); calcAvg(); });
      el('avgAddRow').addEventListener('click', () => {
        const lastP = state.avg.rows.length ? n(state.avg.rows[state.avg.rows.length - 1].price) : n(state.avg.initPrice);
        state.avg.rows.push({ price: lastP > 0 ? Math.round(lastP * 0.9 * 100) / 100 : 0, qty: 10 });
        renderAvgRows();
        calcAvg();
        saveState();
      });
      el('avgPresetSplit').addEventListener('click', () => {
        const base = Math.max(1, n(state.avg.initPrice, state.avg.currency === 'USD' ? 100 : 70000));
        const q = Math.max(1, Math.round(n(state.avg.initQty, 10) / 2));
        const dec = state.avg.currency === 'USD' ? 2 : 0;
        const round = v => Number(v.toFixed(dec));
        state.avg.rows = [
          { price: round(base * 0.90), qty: q },
          { price: round(base * 0.80), qty: q * 2 },
          { price: round(base * 0.70), qty: q * 3 }
        ];
        renderAvgRows();
        calcAvg();
        saveState();
        showToast('3단계 하락(-10%/-20%/-30%) 분할 프리셋 적용');
      });
      el('avgSendToCard').addEventListener('click', () => {
        const res = calcAvg();
        state.card.market = res.cur === 'USD' ? 'US' : 'KR';
        state.card.avg = Number(res.newAvg.toFixed(res.cur === 'USD' ? 4 : 0));
        state.card.curr = res.refPrice;
        state.card.qty = res.cumQty;
        state.card.type = '물타기계획';
        syncCardInputs();
        switchTab('card');
        showToast('평단가 계산 결과를 카드로 불러왔습니다');
      });

      document.querySelectorAll('[data-tax-market]').forEach(b => {
        b.addEventListener('click', () => {
          const m = b.dataset.taxMarket;
          if (state.tax.market === m) return;
          state.tax.market = m;
          if (m === 'US') {
            state.tax.buyPrice = 120;
            state.tax.sellPrice = 150;
            state.tax.qty = 50;
            state.tax.buyFee = 0.25;
            state.tax.sellFee = 0.25;
            state.tax.tradeTax = 0.00206;
          } else {
            state.tax.buyPrice = 70000;
            state.tax.sellPrice = 77000;
            state.tax.qty = 100;
            state.tax.buyFee = 0.015;
            state.tax.sellFee = 0.015;
            state.tax.tradeTax = 0.20;
          }
          syncTaxInputs();
          saveState();
        });
      });
      ['BuyPrice', 'SellPrice', 'Qty', 'BuyFee', 'SellFee', 'TradeTax', 'FxRate', 'FxSpread', 'PriorGain', 'CgtRate', 'Deduction'].forEach(k => {
        const key = k.charAt(0).toLowerCase() + k.slice(1);
        el('tax' + k).addEventListener('input', e => {
          state.tax[key] = e.target.value;
          saveState();
          calcTax();
        });
      });
      el('taxSendToCard').addEventListener('click', () => {
        const res = calcTax();
        state.card.market = state.tax.market;
        state.card.avg = res.buyPrice;
        state.card.curr = res.sellPrice;
        state.card.qty = res.qty;
        state.card.type = '실현손익';
        syncCardInputs();
        switchTab('card');
        showToast('실수익 계산 결과를 카드로 불러왔습니다');
      });

      ['Principal', 'BaseRate', 'StockCenter', 'ChangeCenter', 'StockStep', 'RateStep'].forEach(k => {
        const key = k.charAt(0).toLowerCase() + k.slice(1);
        const evt = (k === 'StockStep' || k === 'RateStep') ? 'change' : 'input';
        el('fx' + k).addEventListener(evt, e => {
          state.fx[key] = e.target.value;
          saveState();
          calcFx();
        });
      });

      document.querySelectorAll('[data-risk-cur]').forEach(b => {
        b.addEventListener('click', () => {
          state.risk.currency = b.dataset.riskCur;
          if (state.risk.currency === 'USD' && state.risk.account > 100000) {
            state.risk.account = 15000;
            state.risk.entry = 120;
            state.risk.stop = 114;
            state.risk.target = 138;
          } else if (state.risk.currency === 'KRW' && state.risk.account < 100000) {
            state.risk.account = 20000000;
            state.risk.entry = 70000;
            state.risk.stop = 66500;
            state.risk.target = 80500;
          }
          syncRiskInputs();
          saveState();
        });
      });
      document.querySelectorAll('[data-risk-preset]').forEach(b => {
        b.addEventListener('click', () => {
          state.risk.maxPct = n(b.dataset.riskPreset);
          el('riskMaxPct').value = state.risk.maxPct;
          saveState();
          calcRisk();
        });
      });
      ['Account', 'MaxPct', 'Entry', 'Stop', 'Target'].forEach(k => {
        const key = k.charAt(0).toLowerCase() + k.slice(1);
        el('risk' + k).addEventListener('input', e => {
          state.risk[key] = e.target.value;
          saveState();
          calcRisk();
        });
      });

      ['Ticker', 'Market', 'Avg', 'Curr', 'Qty', 'Type', 'Memo'].forEach(k => {
        const key = k.charAt(0).toLowerCase() + k.slice(1);
        const evt = (k === 'Market' || k === 'Type') ? 'change' : 'input';
        el('card' + k).addEventListener(evt, e => {
          state.card[key] = e.target.value;
          saveState();
          renderCard();
        });
      });
      el('cardRatioOnly').addEventListener('change', e => { state.card.ratioOnly = e.target.checked; saveState(); renderCard(); });
      el('cardMaskAmt').addEventListener('change', e => { state.card.maskAmt = e.target.checked; saveState(); renderCard(); });
      document.querySelectorAll('[data-card-theme]').forEach(b => {
        b.addEventListener('click', () => {
          state.card.cardTheme = b.dataset.cardTheme;
          document.querySelectorAll('[data-card-theme]').forEach(x => x.classList.toggle('active', x === b));
          saveState();
          renderCard();
        });
      });

      el('downloadPngBtn').addEventListener('click', () => {
        const canvas = el('shareCanvas');
        const link = document.createElement('a');
        const safeName = (state.card.ticker || 'stock-card').replace(/[^a-zA-Z0-9가-힣_-]/g, '_');
        link.download = `${safeName}_summary.png`;
        link.href = canvas.toDataURL('image/png');
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        showToast('PNG 카드를 다운로드했습니다');
      });
      el('copyTextBtn').addEventListener('click', () => copyToClipboard(buildCardText(false), '커뮤니티용 텍스트를 복사했습니다'));
      el('copyMdBtn').addEventListener('click', () => copyToClipboard(buildCardText(true), '마크다운 요약을 복사했습니다'));

      function syncAll() {
        applyTheme();
        syncAvgInputs();
        syncTaxInputs();
        syncFxInputs();
        syncRiskInputs();
        syncCardInputs();
        switchTab(state.activeTab || 'avg');
      }

      syncAll();
    })();
  