/**
 * ============================================================================
 * BHUMI-GO SEO TRAFFIC TOOLS: LAND UNIT CONVERTER & COLONY RATES (BATCH 9 — UNCUT)
 * - Registers inside window.BhumiToolsRegistry:
 *   1. 'unit-converter': State-Wise Land & Area Unit Converter + Plot Price Estimator
 *      (Bihar Patna/Central, North Bihar/Mithila, UP/Jharkhand, West Bengal, Delhi NCR)
 *      Calculates 8 units simultaneously: Sq.Ft, Kattha, Dhur, Dhurki, Bigha, Gaj, Decimal, Acre
 *   2. 'area-rates': Colony-Wise Live Rent & Plot Rate Directory
 *      (Boring Road, Kankarbagh, Bailey Road, Rajendra Nagar, Patliputra, Ashiana, Kumhrar, Saguna)
 *      Includes 1-tap "View Direct Owner Properties in [Colony] →" lead conversion
 * - Injects Google FAQPage Rich Snippet Schema dynamically for top organic search ranking
 * ============================================================================
 */

(function (window) {
  'use strict';

  const REGIONAL_STANDARDS = {
    bihar_central: {
      id: 'bihar_central',
      label: 'Bihar (Patna / Central)',
      katthaSqFt: 1361.25,
      formulaNote: '5.5 Hath Lagga • 1 Bigha = 20 Kattha • 1 Kattha = 20 Dhur = 1,361.25 Sq.Ft'
    },
    mithila_north: {
      id: 'mithila_north',
      label: 'North Bihar (Mithila)',
      katthaSqFt: 1742.4,
      formulaNote: '6.5 Hath Lagga • 1 Kattha = 1,742.4 Sq.Ft (4 Decimal / Dismil)'
    },
    up_jharkhand: {
      id: 'up_jharkhand',
      label: 'UP / Jharkhand',
      katthaSqFt: 1361.25,
      formulaNote: 'Pakka Bigha = 27,225 Sq.Ft • 1 Biswa / Kattha = 1,361.25 Sq.Ft'
    },
    west_bengal: {
      id: 'west_bengal',
      label: 'West Bengal / Assam',
      katthaSqFt: 720,
      formulaNote: '1 Bigha = 20 Kattha • 1 Kattha = 720 Sq.Ft (16 Chittak)'
    },
    delhi_ncr: {
      id: 'delhi_ncr',
      label: 'Delhi / Haryana / Punjab',
      katthaSqFt: 900,
      formulaNote: '1 Sq. Gaj = 9 Sq.Ft • 100 Gaj = 900 Sq.Ft • 1 Acre = 4,840 Gaj'
    }
  };

  const COLONY_MARKET_INDEX = [
    {
      colony: 'Boring Road & S.K. Puri',
      zone: 'Central Patna • Prime Residential & Coaching Hub',
      growth: '+8.4% YoY',
      roomPgRent: '₹4,500 – ₹7,500/mo',
      rent2Bhk: '₹12,000 – ₹18,500/mo',
      rent3Bhk: '₹18,000 – ₹28,000/mo',
      plotRateKattha: '₹1.45 Cr – ₹2.30 Cr / Kattha',
      searchKeyword: 'Boring Road'
    },
    {
      colony: 'Kankarbagh Main & Colony',
      zone: 'South-Central Patna • Hospital & Market Belt',
      growth: '+7.2% YoY',
      roomPgRent: '₹3,500 – ₹6,000/mo',
      rent2Bhk: '₹9,500 – ₹15,000/mo',
      rent3Bhk: '₹14,500 – ₹22,000/mo',
      plotRateKattha: '₹95 Lakh – ₹1.60 Cr / Kattha',
      searchKeyword: 'Kankarbagh'
    },
    {
      colony: 'Bailey Road & Danapur',
      zone: 'West Patna • Highway & New Apartment Corridor',
      growth: '+11.5% YoY',
      roomPgRent: '₹3,500 – ₹5,500/mo',
      rent2Bhk: '₹9,000 – ₹14,500/mo',
      rent3Bhk: '₹13,500 – ₹21,000/mo',
      plotRateKattha: '₹42 Lakh – ₹85 Lakh / Kattha',
      searchKeyword: 'Bailey Road'
    },
    {
      colony: 'Rajendra Nagar & Bazar Samiti',
      zone: 'East-Central Patna • Student & UPSC/BPSC Hub',
      growth: '+6.8% YoY',
      roomPgRent: '₹3,000 – ₹5,500/mo',
      rent2Bhk: '₹8,500 – ₹13,500/mo',
      rent3Bhk: '₹13,000 – ₹19,000/mo',
      plotRateKattha: '₹80 Lakh – ₹1.35 Cr / Kattha',
      searchKeyword: 'Rajendra Nagar'
    },
    {
      colony: 'Patliputra Colony & Kurji',
      zone: 'North-West Patna • Posh Independent Houses',
      growth: '+7.9% YoY',
      roomPgRent: '₹4,000 – ₹6,500/mo',
      rent2Bhk: '₹11,000 – ₹16,500/mo',
      rent3Bhk: '₹16,500 – ₹26,000/mo',
      plotRateKattha: '₹1.10 Cr – ₹1.85 Cr / Kattha',
      searchKeyword: 'Patliputra'
    },
    {
      colony: 'Ashiana Digha Road & Rajeev Nagar',
      zone: 'North Patna • Atal Path Connected Zone',
      growth: '+9.6% YoY',
      roomPgRent: '₹3,200 – ₹5,200/mo',
      rent2Bhk: '₹8,500 – ₹13,000/mo',
      rent3Bhk: '₹12,500 – ₹18,500/mo',
      plotRateKattha: '₹55 Lakh – ₹95 Lakh / Kattha',
      searchKeyword: 'Ashiana'
    },
    {
      colony: 'Kumhrar & Agamkuan',
      zone: 'Patna City / Bypass • Peaceful Residential',
      growth: '+8.9% YoY',
      roomPgRent: '₹2,800 – ₹4,800/mo',
      rent2Bhk: '₹7,000 – ₹11,500/mo',
      rent3Bhk: '₹10,500 – ₹16,000/mo',
      plotRateKattha: '₹45 Lakh – ₹78 Lakh / Kattha',
      searchKeyword: 'Kumhrar'
    },
    {
      colony: 'Saguna More & Gola Road',
      zone: 'West Patna • Modern Gated Societies & Plots',
      growth: '+10.8% YoY',
      roomPgRent: '₹3,500 – ₹5,800/mo',
      rent2Bhk: '₹9,500 – ₹15,500/mo',
      rent3Bhk: '₹14,000 – ₹22,500/mo',
      plotRateKattha: '₹50 Lakh – ₹92 Lakh / Kattha',
      searchKeyword: 'Gola Road'
    }
  ];

  let converterState = {
    regionId: 'bihar_central',
    areaVal: 1,
    areaUnit: 'kattha',
    marketRate: 4500000,
    rateBasis: 'kattha' // 'kattha' | 'sqft' | 'gaj'
  };

  let colonyFilterState = {
    searchText: '',
    tabMode: 'all' // 'all' | 'rental' | 'plots'
  };

  const BhumiLandRates = {
    init() {
      this.registerTools();
    },

    registerTools() {
      window.BhumiToolsRegistry = window.BhumiToolsRegistry || {};

      window.BhumiToolsRegistry['unit-converter'] = (workspaceEl) => {
        this.renderUnitConverterTool(workspaceEl);
      };

      window.BhumiToolsRegistry['area-rates'] = (workspaceEl) => {
        this.renderColonyRatesTool(workspaceEl);
      };
    },

    /* ========================================================================
       TOOL 1: REGIONAL LAND UNIT CONVERTER + PLOT VALUATION ESTIMATOR
       ======================================================================== */
    renderUnitConverterTool(workspaceEl) {
      if (!workspaceEl) return;
      const std = REGIONAL_STANDARDS[converterState.regionId] || REGIONAL_STANDARDS.bihar_central;

      const regionButtonsHTML = Object.values(REGIONAL_STANDARDS)
        .map(
          (r) => `
          <button
            type="button"
            class="region-std-pill ${converterState.regionId === r.id ? 'active' : ''}"
            onclick="BhumiLandRates.selectRegionStandard('${r.id}')"
          >
            ${r.label}
          </button>
        `
        )
        .join('');

      workspaceEl.innerHTML = `
        <div class="tool-hero-banner">
          <span class="tool-hero-badge">GOOGLE SEO #1 UTILITY • ALL-INDIA STANDARDS</span>
          <h3>Land &amp; Area Unit Converter</h3>
          <p>Apna state ya regional measurement standard chunein aur Kattha, Dhur, Bigha, Gaj, Decimal aur Sq.Ft ke beech live conversion aur plot price dekhein.</p>
        </div>

        <!-- 1. State Standard & 8-Unit Live Matrix -->
        <div class="tool-work-card">
          <div class="tool-card-heading">
            <span>1. Select State / Local Lagga Standard</span>
          </div>

          <div class="region-standards-strip">${regionButtonsHTML}</div>

          <div class="region-formula-callout">
            📏 ${std.formulaNote}
          </div>

          <div class="tool-grid-2">
            <div>
              <label class="wiz-label" for="b9AreaInput">Enter Land / Plot Area</label>
              <input
                type="number"
                id="b9AreaInput"
                class="tool-number-input"
                value="${converterState.areaVal}"
                min="0"
                step="any"
                oninput="BhumiLandRates.onAreaInputChange()"
              />
            </div>

            <div>
              <label class="wiz-label" for="b9UnitSelect">Select Input Unit</label>
              <select
                id="b9UnitSelect"
                class="tool-select"
                onchange="BhumiLandRates.onAreaInputChange()"
              >
                <option value="kattha" ${converterState.areaUnit === 'kattha' ? 'selected' : ''}>Kattha</option>
                <option value="sqft" ${converterState.areaUnit === 'sqft' ? 'selected' : ''}>Square Feet (Sq.Ft)</option>
                <option value="dhur" ${converterState.areaUnit === 'dhur' ? 'selected' : ''}>Dhur</option>
                <option value="bigha" ${converterState.areaUnit === 'bigha' ? 'selected' : ''}>Bigha (20 Kattha)</option>
                <option value="gaj" ${converterState.areaUnit === 'gaj' ? 'selected' : ''}>Square Gaj / Yard</option>
                <option value="decimal" ${converterState.areaUnit === 'decimal' ? 'selected' : ''}>Decimal / Dismil</option>
                <option value="acre" ${converterState.areaUnit === 'acre' ? 'selected' : ''}>Acre (43,560 Sq.Ft)</option>
              </select>
            </div>
          </div>

          <div class="unit-matrix-grid-8" id="b9EightUnitsGrid"></div>
        </div>

        <!-- 2. Plot Price & Valuation Estimator -->
        <div class="tool-work-card">
          <div class="tool-card-heading">
            <span>2. Plot Total Valuation Estimator</span>
            <span class="bg-zero-pill">Instant Price</span>
          </div>

          <div class="tool-grid-2">
            <div>
              <label class="wiz-label" for="b9RateValue">Land Market Rate (₹)</label>
              <input
                type="number"
                id="b9RateValue"
                class="tool-number-input"
                value="${converterState.marketRate}"
                min="0"
                step="1000"
                oninput="BhumiLandRates.onRateInputChange()"
              />
            </div>

            <div>
              <label class="wiz-label" for="b9RateBasis">Rate Basis</label>
              <select
                id="b9RateBasis"
                class="tool-select"
                onchange="BhumiLandRates.onRateInputChange()"
              >
                <option value="kattha" ${converterState.rateBasis === 'kattha' ? 'selected' : ''}>Per Kattha</option>
                <option value="sqft" ${converterState.rateBasis === 'sqft' ? 'selected' : ''}>Per Sq.Ft</option>
                <option value="gaj" ${converterState.rateBasis === 'gaj' ? 'selected' : ''}>Per Square Gaj</option>
              </select>
            </div>
          </div>

          <div class="plot-valuation-hero" id="b9ValuationHeroBox"></div>

          <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 9px; margin-top: 12px;">
            <button
              type="button"
              class="bg-cta-green"
              style="width: 100%; height: 42px;"
              onclick="BhumiLandRates.shareLandCalculationWhatsApp()"
            >
              💬 Share on WhatsApp
            </button>
            <button
              type="button"
              class="wiz-btn-secondary"
              style="width: 100%; height: 42px;"
              onclick="BhumiLandRates.jumpToDirectPlotsFeed()"
            >
              Browse Plots →
            </button>
          </div>
        </div>

        <!-- SEO Rich FAQ Guide -->
        <div class="tool-seo-guide-box">
          <h4>Land Measurement FAQ (Patna, Bihar, UP &amp; India)</h4>
          <p>
            <strong>1 Kattha mein kitna Square Feet hota hai?</strong><br />
            Patna aur Central Bihar ke standard (5.5 Hath Lagga) ke hisab se <strong>1 Kattha = 1,361.25 Sq.Ft</strong> (20 Dhur) hota hai. North Bihar / Mithila mein 1 Kattha = 1,742.4 Sq.Ft aur West Bengal mein 1 Kattha = 720 Sq.Ft hota hai.
          </p>
        </div>
      `;

      this.recomputeUnitAndPriceOutputs();
      this.injectFAQSchema([
        {
          q: '1 Kattha mein kitna Square Feet hota hai?',
          a: 'Central Bihar (Patna) aur UP standard ke hisab se 1 Kattha mein 1,361.25 Square Feet (20 Dhur) hota hai.'
        },
        {
          q: '1 Bigha mein kitna Kattha hota hai?',
          a: '1 Pakka Bigha mein 20 Kattha yani 27,225 Square Feet hota hai.'
        }
      ]);
    },

    selectRegionStandard(regionId) {
      converterState.regionId = regionId;
      const ws = document.getElementById('activeToolWorkspaceMount');
      if (ws) this.renderUnitConverterTool(ws);
    },

    onAreaInputChange() {
      const valEl = document.getElementById('b9AreaInput');
      const unitEl = document.getElementById('b9UnitSelect');
      converterState.areaVal = parseFloat(valEl?.value) || 0;
      converterState.areaUnit = unitEl?.value || 'kattha';
      this.recomputeUnitAndPriceOutputs();
    },

    onRateInputChange() {
      const rateEl = document.getElementById('b9RateValue');
      const basisEl = document.getElementById('b9RateBasis');
      converterState.marketRate = parseFloat(rateEl?.value) || 0;
      converterState.rateBasis = basisEl?.value || 'kattha';
      this.recomputeUnitAndPriceOutputs();
    },

    getSqFtFactors() {
      const std = REGIONAL_STANDARDS[converterState.regionId] || REGIONAL_STANDARDS.bihar_central;
      const kattha = std.katthaSqFt;
      return {
        sqft: 1,
        kattha,
        dhur: kattha / 20,
        dhurki: kattha / 400,
        bigha: kattha * 20,
        gaj: 9,
        decimal: 435.6,
        acre: 43560
      };
    },

    formatNumberClean(n) {
      if (!isFinite(n) || n <= 0) return '0';
      if (n >= 1000) return n.toLocaleString('en-IN', { maximumFractionDigits: 1 });
      if (n >= 10) return n.toFixed(2).replace(/\.?0+$/, '');
      return n.toFixed(4).replace(/\.?0+$/, '');
    },

    recomputeUnitAndPriceOutputs() {
      const factors = this.getSqFtFactors();
      const totalSqFt = converterState.areaVal * (factors[converterState.areaUnit] || 1);

      const gridEl = document.getElementById('b9EightUnitsGrid');
      if (gridEl) {
        const tiles = [
          { key: 'sqft', name: 'Square Feet (Sq.Ft)', val: totalSqFt / factors.sqft },
          { key: 'kattha', name: 'Kattha', val: totalSqFt / factors.kattha },
          { key: 'dhur', name: 'Dhur', val: totalSqFt / factors.dhur },
          { key: 'gaj', name: 'Square Gaj / Yard', val: totalSqFt / factors.gaj },
          { key: 'decimal', name: 'Decimal / Dismil', val: totalSqFt / factors.decimal },
          { key: 'bigha', name: 'Bigha', val: totalSqFt / factors.bigha },
          { key: 'dhurki', name: 'Dhurki', val: totalSqFt / factors.dhurki },
          { key: 'acre', name: 'Acre', val: totalSqFt / factors.acre }
        ];

        gridEl.innerHTML = tiles
          .map(
            (t) => `
            <div class="unit-metric-tile ${t.key === converterState.areaUnit ? 'is-source' : ''}">
              <div class="unit-metric-num">${this.formatNumberClean(t.val)}</div>
              <div class="unit-metric-lbl">${t.name}</div>
            </div>
          `
          )
          .join('');
      }

      const heroBox = document.getElementById('b9ValuationHeroBox');
      if (heroBox) {
        const basisSqFt = factors[converterState.rateBasis] || factors.kattha;
        const perSqFtRate = basisSqFt > 0 ? converterState.marketRate / basisSqFt : 0;
        const totalCost = totalSqFt * perSqFtRate;

        let formattedPrice = `₹${Math.round(totalCost).toLocaleString('en-IN')}`;
        if (totalCost >= 10000000) {
          formattedPrice = `₹${(totalCost / 10000000).toFixed(2).replace(/\.?0+$/, '')} Cr`;
        } else if (totalCost >= 100000) {
          formattedPrice = `₹${(totalCost / 100000).toFixed(2).replace(/\.?0+$/, '')} Lakh`;
        }

        heroBox.innerHTML = `
          <div class="plot-val-left">
            <span>Estimated Total Plot / Land Value</span>
            <strong>${formattedPrice}</strong>
          </div>
          <div class="plot-val-right">
            <div>Effective Rate</div>
            <div>₹${Math.round(perSqFtRate).toLocaleString('en-IN')} / sq.ft</div>
          </div>
        `;
      }
    },

    shareLandCalculationWhatsApp() {
      const factors = this.getSqFtFactors();
      const totalSqFt = converterState.areaVal * (factors[converterState.areaUnit] || 1);
      const std = REGIONAL_STANDARDS[converterState.regionId];
      const text =
        `📐 *Bhumi-Go Land Area Calculation*\n` +
        `• Standard: ${std.label}\n` +
        `• Input Area: ${converterState.areaVal} ${converterState.areaUnit.toUpperCase()}\n` +
        `• Total Sq.Ft: ${this.formatNumberClean(totalSqFt)} sq.ft\n` +
        `• Kattha: ${this.formatNumberClean(totalSqFt / factors.kattha)} | Dhur: ${this.formatNumberClean(totalSqFt / factors.dhur)} | Gaj: ${this.formatNumberClean(totalSqFt / factors.gaj)}\n` +
        `👉 Calculate free on Bhumi-Go: ${window.location.origin}${window.location.pathname}#more/tool/unit-converter`;

      if (navigator.share) {
        navigator.share({ title: 'Bhumi-Go Land Area Calculation', text }).catch(() => {});
      } else if (navigator.clipboard) {
        navigator.clipboard.writeText(text);
        window.BhumiRouter.showToast('Land calculation copied for WhatsApp! ✓');
      }
    },

    jumpToDirectPlotsFeed() {
      window.BhumiRouter.navigateTab('home');
      if (window.BhumiHomeFeed) {
        window.BhumiHomeFeed.switchMode('buy');
        const plotCatBtn = document.querySelector('.bg-cat-grid .cat-item-btn[data-cat="plot"]');
        if (plotCatBtn) plotCatBtn.click();
      }
    },

    /* ========================================================================
       TOOL 2: COLONY-WISE LIVE RENT & PLOT RATE CHECKER
       ======================================================================== */
    renderColonyRatesTool(workspaceEl) {
      if (!workspaceEl) return;
      const s = window.BhumiSecurity.sanitize;

      workspaceEl.innerHTML = `
        <div class="tool-hero-banner">
          <span class="tool-hero-badge">2026 LOCAL MARKET BENCHMARK • ZERO BROKERAGE</span>
          <h3>Colony-Wise Live Rent &amp; Plot Rates</h3>
          <p>Ghar kiraye par lene ya plot kharidne se pehle apne mohalle ka average market rent, plot rate aur yearly growth check karein.</p>
        </div>

        <div class="hub-search-pill">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#52665B" stroke-width="2.2" stroke-linecap="round">
            <circle cx="11" cy="11" r="8" />
            <line x1="21" y1="21" x2="16.65" y2="16.65" />
          </svg>
          <input
            type="text"
            placeholder="Search Boring Road, Kankarbagh, Bailey Road, Kumhrar..."
            value="${s(colonyFilterState.searchText)}"
            oninput="BhumiLandRates.onColonySearch(this.value)"
          />
        </div>

        <div class="hub-cats-strip">
          <button
            type="button"
            class="hub-cat-chip ${colonyFilterState.tabMode === 'all' ? 'active' : ''}"
            onclick="BhumiLandRates.setColonyTabMode('all', this)"
          >
            All Colonies (${COLONY_MARKET_INDEX.length})
          </button>
          <button
            type="button"
            class="hub-cat-chip ${colonyFilterState.tabMode === 'rental' ? 'active' : ''}"
            onclick="BhumiLandRates.setColonyTabMode('rental', this)"
          >
            Room &amp; Flat Rent
          </button>
          <button
            type="button"
            class="hub-cat-chip ${colonyFilterState.tabMode === 'plots' ? 'active' : ''}"
            onclick="BhumiLandRates.setColonyTabMode('plots', this)"
          >
            Plot / Land Rates
          </button>
        </div>

        <div id="b9ColonyCardsGrid"></div>
      `;

      this.renderColonyDirectoryCards();
    },

    onColonySearch(rawVal) {
      colonyFilterState.searchText = window.BhumiSecurity.sanitizeQuery(rawVal).toLowerCase();
      this.renderColonyDirectoryCards();
    },

    setColonyTabMode(modeKey, btnEl) {
      colonyFilterState.tabMode = modeKey;
      document.querySelectorAll('#activeToolWorkspaceMount .hub-cat-chip').forEach((c) => {
        c.classList.remove('active');
      });
      if (btnEl) btnEl.classList.add('active');
      this.renderColonyDirectoryCards();
    },

    renderColonyDirectoryCards() {
      const mount = document.getElementById('b9ColonyCardsGrid');
      if (!mount) return;

      const filtered = COLONY_MARKET_INDEX.filter((c) => {
        if (!colonyFilterState.searchText) return true;
        return (
          c.colony.toLowerCase().includes(colonyFilterState.searchText) ||
          c.zone.toLowerCase().includes(colonyFilterState.searchText)
        );
      });

      if (filtered.length === 0) {
        mount.innerHTML = `
          <div class="bg-empty-box">
            <h3 style="font-size: 16px; font-weight: 800; margin-bottom: 5px;">Colony Not Found</h3>
            <p style="font-size: 12.5px; color: #52665B;">Doosra mohalla ya area name search karein.</p>
          </div>
        `;
        return;
      }

      const showRent = colonyFilterState.tabMode === 'all' || colonyFilterState.tabMode === 'rental';
      const showPlot = colonyFilterState.tabMode === 'all' || colonyFilterState.tabMode === 'plots';

      const cardsHTML = filtered
        .map(
          (c) => `
          <article class="colony-market-card">
            <div class="colony-head-flex">
              <div>
                <h4>${c.colony}</h4>
                <span>${c.zone}</span>
              </div>
              <span class="colony-yoy-pill">📈 ${c.growth}</span>
            </div>

            <div class="colony-benchmarks-grid">
              ${
                showRent
                  ? `
                  <div class="colony-bench-tile">
                    <span>Room / Student PG</span>
                    <strong>${c.roomPgRent}</strong>
                  </div>
                  <div class="colony-bench-tile">
                    <span>2BHK Family Flat</span>
                    <strong>${c.rent2Bhk}</strong>
                  </div>
                  <div class="colony-bench-tile">
                    <span>3BHK Independent</span>
                    <strong>${c.rent3Bhk}</strong>
                  </div>
                `
                  : ''
              }
              ${
                showPlot
                  ? `
                  <div class="colony-bench-tile" style="${!showRent ? 'grid-column: 1 / -1;' : ''}">
                    <span>Residential Plot Rate</span>
                    <strong style="color: #1B5E3A;">${c.plotRateKattha}</strong>
                  </div>
                `
                  : ''
              }
            </div>

            <button
              type="button"
              class="colony-jump-cta"
              onclick="BhumiLandRates.exploreDirectOwnerColony('${c.searchKeyword}')"
            >
              View Direct Owner Properties in ${c.searchKeyword} →
            </button>
          </article>
        `
        )
        .join('');

      mount.innerHTML = `<div class="colony-rates-grid-wrap">${cardsHTML}</div>`;
    },

    exploreDirectOwnerColony(keyword) {
      window.BhumiRouter.navigateTab('home');
      if (window.BhumiHomeFeed && typeof window.BhumiHomeFeed.applySearchKeyword === 'function') {
        window.BhumiHomeFeed.applySearchKeyword(keyword);
      }
    },

    injectFAQSchema(faqItems) {
      const schemaEl = document.getElementById('bhumigo-schema');
      if (!schemaEl) return;
      schemaEl.textContent = JSON.stringify({
        '@context': 'https://schema.org',
        '@type': 'FAQPage',
        mainEntity: faqItems.map((item) => ({
          '@type': 'Question',
          name: item.q,
          acceptedAnswer: {
            '@type': 'Answer',
            text: item.a
          }
        }))
      });
    }
  };

  window.BhumiLandRates = BhumiLandRates;
  document.addEventListener('DOMContentLoaded', () => BhumiLandRates.init());
})(window);
