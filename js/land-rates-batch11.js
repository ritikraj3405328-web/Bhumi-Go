/**
 * ============================================================================
 * BHUMI-GO BATCH 11 — SEO TRAFFIC TOOLS #2:
 * 1. Regional Land & Area Unit Converter (Kattha, Dhur, Bigha, Gaj, Sq.Ft + Valuation)
 * 2. Colony-Wise Live Rent & Plot Rate Checker + Direct Listing Jump
 * - Injects Google FAQPage Rich Snippet Schema for High Organic SEO Ranking
 * - Plugs directly into Batch 3's window.BhumiFeatureModules registry
 * ============================================================================
 */

(function (window) {
  'use strict';

  /* ==========================================================================
     REGIONAL INDIAN LAND MEASUREMENT STANDARDS (1 KATTHA IN SQ.FT)
     ========================================================================== */
  const REGIONAL_STANDARDS = {
    bihar_central: {
      id: 'bihar_central',
      label: 'Bihar (Patna / Central)',
      katthaSqFt: 1361.25,
      note: '1 Bigha = 20 Kattha • 1 Kattha = 20 Dhur = 1,361.25 Sq.Ft'
    },
    mithila_north: {
      id: 'mithila_north',
      label: 'North Bihar (Mithila)',
      katthaSqFt: 1742.4,
      note: '6.5 Hath Lagga • 1 Kattha = 1,742.4 Sq.Ft (4 Decimal)'
    },
    up_jharkhand: {
      id: 'up_jharkhand',
      label: 'UP / Jharkhand',
      katthaSqFt: 1361.25,
      note: 'Standard Pakka Bigha = 27,225 Sq.Ft • 1 Kattha = 1,361.25 Sq.Ft'
    },
    west_bengal: {
      id: 'west_bengal',
      label: 'West Bengal / Assam',
      katthaSqFt: 720,
      note: '1 Bigha = 20 Kattha • 1 Kattha = 720 Sq.Ft (16 Chittak)'
    },
    delhi_ncr: {
      id: 'delhi_ncr',
      label: 'Delhi / Haryana / Punjab',
      katthaSqFt: 900,
      note: '1 Gaj = 9 Sq.Ft • 100 Gaj = 900 Sq.Ft • 1 Acre = 4,840 Gaj'
    }
  };

  /* ==========================================================================
     COLONY-WISE LIVE RENT & PLOT RATE DIRECTORY (HIGH-INTENT LOCAL SEO)
     ========================================================================== */
  const COLONY_RATES_DATA = [
    {
      colony: 'Boring Road & S.K. Puri',
      zone: 'Central Patna • Prime Residential & Coaching Hub',
      growth: '+8.4% YoY',
      roomPgRent: '₹4,500 – ₹7,500/mo',
      rent2Bhk: '₹12,000 – ₹18,500/mo',
      rent3Bhk: '₹18,000 – ₹28,000/mo',
      plotRateKattha: '₹1.45 Cr – ₹2.30 Cr / Kattha',
      searchKeyword: 'Boring Road',
      demandTag: 'High Student & Family Demand'
    },
    {
      colony: 'Kankarbagh Main & Colony',
      zone: 'South-Central Patna • Hospital & Market Belt',
      growth: '+7.2% YoY',
      roomPgRent: '₹3,500 – ₹6,000/mo',
      rent2Bhk: '₹9,500 – ₹15,000/mo',
      rent3Bhk: '₹14,500 – ₹22,000/mo',
      plotRateKattha: '₹95 Lakh – ₹1.60 Cr / Kattha',
      searchKeyword: 'Kankarbagh',
      demandTag: 'Top Family Rental Hub'
    },
    {
      colony: 'Bailey Road & Danapur',
      zone: 'West Patna • Highway & New Apartment Corridor',
      growth: '+11.5% YoY',
      roomPgRent: '₹3,500 – ₹5,500/mo',
      rent2Bhk: '₹9,000 – ₹14,500/mo',
      rent3Bhk: '₹13,500 – ₹21,000/mo',
      plotRateKattha: '₹42 Lakh – ₹85 Lakh / Kattha',
      searchKeyword: 'Bailey Road',
      demandTag: 'Fastest Growing Plot Zone'
    },
    {
      colony: 'Rajendra Nagar & Bazar Samiti',
      zone: 'East-Central Patna • Coaching & Hostel Hub',
      growth: '+6.8% YoY',
      roomPgRent: '₹3,000 – ₹5,500/mo',
      rent2Bhk: '₹8,500 – ₹13,500/mo',
      rent3Bhk: '₹13,000 – ₹19,000/mo',
      plotRateKattha: '₹80 Lakh – ₹1.35 Cr / Kattha',
      searchKeyword: 'Rajendra Nagar',
      demandTag: '#1 Student PG & Room Zone'
    },
    {
      colony: 'Patliputra Colony & Kurji',
      zone: 'North-West Patna • Posh Independent Houses',
      growth: '+7.9% YoY',
      roomPgRent: '₹4,000 – ₹6,500/mo',
      rent2Bhk: '₹11,000 – ₹16,500/mo',
      rent3Bhk: '₹16,500 – ₹26,000/mo',
      plotRateKattha: '₹1.10 Cr – ₹1.85 Cr / Kattha',
      searchKeyword: 'Patliputra',
      demandTag: 'Premium Villas & Flats'
    },
    {
      colony: 'Ashiana Digha Road & Rajeev Nagar',
      zone: 'North Patna • Atal Path Connected Zone',
      growth: '+9.6% YoY',
      roomPgRent: '₹3,200 – ₹5,200/mo',
      rent2Bhk: '₹8,500 – ₹13,000/mo',
      rent3Bhk: '₹12,500 – ₹18,500/mo',
      plotRateKattha: '₹55 Lakh – ₹95 Lakh / Kattha',
      searchKeyword: 'Ashiana',
      demandTag: 'Commercial + Family Mix'
    },
    {
      colony: 'Kumhrar & Agamkuan',
      zone: 'Patna City / Bypass • Peaceful Residential',
      growth: '+8.9% YoY',
      roomPgRent: '₹2,800 – ₹4,800/mo',
      rent2Bhk: '₹7,000 – ₹11,500/mo',
      rent3Bhk: '₹10,500 – ₹16,000/mo',
      plotRateKattha: '₹45 Lakh – ₹78 Lakh / Kattha',
      searchKeyword: 'Kumhrar',
      demandTag: 'Budget Family & Plot Zone'
    }
  ];

  let ucState = {
    region: 'bihar_central',
    inputVal: 1,
    inputUnit: 'kattha',
    ratePerUnit: 4500000,
    rateBasis: 'kattha' // 'kattha' | 'sqft' | 'gaj'
  };

  let rateFilter = {
    query: '',
    category: 'all' // 'all' | 'rental' | 'plots'
  };

  const BhumiLandRates = {
    init() {
      this.registerModules();
    },

    registerModules() {
      window.BhumiFeatureModules = window.BhumiFeatureModules || {};

      // 1. Register Full Regional Land Unit Converter + Valuation Tool
      window.BhumiFeatureModules['unit-converter'] = (containerEl) => {
        this.renderUnitConverterWorkspace(containerEl);
      };

      // 2. Register Colony-Wise Live Rent & Plot Rate Checker
      window.BhumiFeatureModules['area-rates'] = (containerEl) => {
        this.renderAreaRatesWorkspace(containerEl);
      };
    },

    /* ======================================================================
       TOOL 1: REGIONAL LAND UNIT CONVERTER + PLOT VALUATION ESTIMATOR
       ====================================================================== */
    renderUnitConverterWorkspace(containerEl) {
      if (!containerEl) return;
      const std = REGIONAL_STANDARDS[ucState.region] || REGIONAL_STANDARDS.bihar_central;

      const regionPillsHTML = Object.values(REGIONAL_STANDARDS)
        .map(
          (r) => `
          <button type="button" class="region-pill-btn ${ucState.region === r.id ? 'active' : ''}" onclick="BhumiLandRates.setRegion('${r.id}')">
            ${r.label}
          </button>
        `
        )
        .join('');

      containerEl.innerHTML = `
        <div class="tool-hero-banner">
          <span class="tool-hero-badge">GOOGLE SEO #1 TOOL • ALL-INDIA STANDARDS</span>
          <h3>Land &amp; Area Unit Converter</h3>
          <p>Apna state/region chunein aur Kattha, Dhur, Bigha, Gaj, Decimal aur Sq.Ft ke beech turant calculation aur plot valuation dekhein.</p>
        </div>

        <!-- 1. Regional Standard & Input Converter -->
        <div class="tool-work-card">
          <div class="tool-card-heading">
            <span>1. Select State / Local Standard</span>
          </div>

          <div class="region-standard-strip">${regionPillsHTML}</div>

          <div class="standard-note-bar">
            <span>📏 ${std.note}</span>
          </div>

          <div class="tool-grid-2">
            <div>
              <label class="auth-field-label" for="b11AreaVal">Enter Land Area</label>
              <input
                type="number"
                id="b11AreaVal"
                class="tool-number-input"
                value="${ucState.inputVal}"
                min="0"
                step="any"
                oninput="BhumiLandRates.handleConverterInput()"
              />
            </div>
            <div>
              <label class="auth-field-label" for="b11AreaUnit">Select Unit</label>
              <select id="b11AreaUnit" class="tool-select" onchange="BhumiLandRates.handleConverterInput()">
                <option value="kattha" ${ucState.inputUnit === 'kattha' ? 'selected' : ''}>Kattha</option>
                <option value="sqft" ${ucState.inputUnit === 'sqft' ? 'selected' : ''}>Square Feet (Sq.Ft)</option>
                <option value="dhur" ${ucState.inputUnit === 'dhur' ? 'selected' : ''}>Dhur</option>
                <option value="bigha" ${ucState.inputUnit === 'bigha' ? 'selected' : ''}>Bigha (20 Kattha)</option>
                <option value="gaj" ${ucState.inputUnit === 'gaj' ? 'selected' : ''}>Square Gaj / Yard</option>
                <option value="decimal" ${ucState.inputUnit === 'decimal' ? 'selected' : ''}>Decimal / Dismil</option>
                <option value="acre" ${ucState.inputUnit === 'acre' ? 'selected' : ''}>Acre (43,560 Sq.Ft)</option>
              </select>
            </div>
          </div>

          <!-- 8-Unit Live Output Grid -->
          <div class="unit-matrix-8" id="b11UnitMatrixGrid"></div>
        </div>

        <!-- 2. Plot Valuation & Rate Calculator -->
        <div class="tool-work-card">
          <div class="tool-card-heading">
            <span>2. Plot Total Price Estimator</span>
            <span class="subpage-badge">Instant Value</span>
          </div>

          <div class="tool-grid-2">
            <div>
              <label class="auth-field-label" for="b11RateInput">Market Rate (₹)</label>
              <input
                type="number"
                id="b11RateInput"
                class="tool-number-input"
                value="${ucState.ratePerUnit}"
                min="0"
                step="1000"
                oninput="BhumiLandRates.handleValuationInput()"
              />
            </div>
            <div>
              <label class="auth-field-label" for="b11RateBasis">Rate Per Unit</label>
              <select id="b11RateBasis" class="tool-select" onchange="BhumiLandRates.handleValuationInput()">
                <option value="kattha" ${ucState.rateBasis === 'kattha' ? 'selected' : ''}>Per Kattha</option>
                <option value="sqft" ${ucState.rateBasis === 'sqft' ? 'selected' : ''}>Per Sq.Ft</option>
                <option value="gaj" ${ucState.rateBasis === 'gaj' ? 'selected' : ''}>Per Gaj / Yard</option>
              </select>
            </div>
          </div>

          <div class="valuation-summary-banner" id="b11ValuationBanner"></div>

          <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:11px;">
            <button type="button" class="promo-cta-btn full-w" onclick="BhumiLandRates.shareCalculationWhatsApp()">
              Share on WhatsApp
            </button>
            <button type="button" class="wiz-prev-btn" style="width:100%;height:42px;" onclick="BhumiLandRates.jumpToPlotsFeed()">
              Browse Plots →
            </button>
          </div>
        </div>

        <!-- SEO FAQ Guide -->
        <div class="tool-seo-guide-box">
          <h4>Land Measurement FAQ (Patna, Bihar, UP &amp; India)</h4>
          <p>
            <strong>1 Kattha mein kitna Square Feet hota hai?</strong><br/>
            Patna aur Central Bihar ke standard (5.5 Hath Lagga) ke hisab se <strong>1 Kattha = 1,361.25 Sq.Ft</strong> (20 Dhur) hota hai. North Bihar/Mithila mein 1 Kattha = 1,742.4 Sq.Ft aur West Bengal mein 720 Sq.Ft hota hai.
          </p>
        </div>
      `;

      this.recalculateAllLandMetrics();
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

    setRegion(regionKey) {
      ucState.region = regionKey;
      const bodyEl = document.getElementById('featureStageBody');
      if (bodyEl) this.renderUnitConverterWorkspace(bodyEl);
    },

    handleConverterInput() {
      const valEl = document.getElementById('b11AreaVal');
      const unitEl = document.getElementById('b11AreaUnit');
      ucState.inputVal = parseFloat(valEl?.value) || 0;
      ucState.inputUnit = unitEl?.value || 'kattha';
      this.recalculateAllLandMetrics();
    },

    handleValuationInput() {
      const rateEl = document.getElementById('b11RateInput');
      const basisEl = document.getElementById('b11RateBasis');
      ucState.ratePerUnit = parseFloat(rateEl?.value) || 0;
      ucState.rateBasis = basisEl?.value || 'kattha';
      this.recalculateAllLandMetrics();
    },

    getSqFtPerUnitMap() {
      const std = REGIONAL_STANDARDS[ucState.region] || REGIONAL_STANDARDS.bihar_central;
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

    formatCleanNumber(n) {
      if (!isFinite(n) || n <= 0) return '0';
      if (n >= 1000) return n.toLocaleString('en-IN', { maximumFractionDigits: 1 });
      if (n >= 10) return n.toFixed(2).replace(/\.?0+$/, '');
      return n.toFixed(4).replace(/\.?0+$/, '');
    },

    recalculateAllLandMetrics() {
      const factors = this.getSqFtPerUnitMap();
      const totalSqFt = ucState.inputVal * (factors[ucState.inputUnit] || 1);

      const matrixGrid = document.getElementById('b11UnitMatrixGrid');
      if (matrixGrid) {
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

        matrixGrid.innerHTML = tiles
          .map(
            (t) => `
            <div class="unit-tile-card ${t.key === ucState.inputUnit ? 'highlight' : ''}">
              <div class="unit-tile-val">${this.formatCleanNumber(t.val)}</div>
              <div class="unit-tile-name">${t.name}</div>
            </div>
          `
          )
          .join('');
      }

      // Compute Valuation
      const valBanner = document.getElementById('b11ValuationBanner');
      if (valBanner) {
        const basisSqFt = factors[ucState.rateBasis] || factors.kattha;
        const perSqFtPrice = basisSqFt > 0 ? ucState.ratePerUnit / basisSqFt : 0;
        const totalValue = totalSqFt * perSqFtPrice;

        let formattedTotal = `₹${Math.round(totalValue).toLocaleString('en-IN')}`;
        if (totalValue >= 10000000) {
          formattedTotal = `₹${(totalValue / 10000000).toFixed(2).replace(/\.?0+$/, '')} Cr`;
        } else if (totalValue >= 100000) {
          formattedTotal = `₹${(totalValue / 100000).toFixed(2).replace(/\.?0+$/, '')} Lakh`;
        }

        valBanner.innerHTML = `
          <div class="val-sum-left">
            <span>Estimated Total Land Value</span>
            <strong>${formattedTotal}</strong>
          </div>
          <div class="val-sum-right">
            <div>Effective Rate</div>
            <div>₹${Math.round(perSqFtPrice).toLocaleString('en-IN')} / sq.ft</div>
          </div>
        `;
      }
    },

    shareCalculationWhatsApp() {
      const factors = this.getSqFtPerUnitMap();
      const totalSqFt = ucState.inputVal * (factors[ucState.inputUnit] || 1);
      const std = REGIONAL_STANDARDS[ucState.region];
      const text =
        `📐 *Bhumi-Go Land Area Calculation*\n` +
        `• Standard: ${std.label}\n` +
        `• Input: ${ucState.inputVal} ${ucState.inputUnit.toUpperCase()}\n` +
        `• Total Sq.Ft: ${this.formatCleanNumber(totalSqFt)} sq.ft\n` +
        `• Kattha: ${this.formatCleanNumber(totalSqFt / factors.kattha)} | Dhur: ${this.formatCleanNumber(totalSqFt / factors.dhur)} | Gaj: ${this.formatCleanNumber(totalSqFt / factors.gaj)}\n` +
        `👉 Calculate free on Bhumi-Go: ${window.location.origin}${window.location.pathname}?tool=unit-converter`;

      if (navigator.share) {
        navigator.share({ title: 'Bhumi-Go Land Area Calculation', text }).catch(() => {});
      } else if (navigator.clipboard) {
        navigator.clipboard.writeText(text);
        window.BhumiApp.showToast('Land calculation copied for WhatsApp!');
      }
    },

    jumpToPlotsFeed() {
      if (window.BhumiFeaturesHub) window.BhumiFeaturesHub.closeTool();
      if (window.BhumiApp) {
        window.BhumiApp.switchTab('home');
        window.BhumiApp.selectMode('buy');
        const plotTab = document.querySelector('#categoryRow .cat-item[data-category="plot"]');
        window.BhumiApp.selectCategory('plot', plotTab);
      }
    },

    /* ======================================================================
       TOOL 2: COLONY-WISE LIVE RENT & PLOT RATE CHECKER
       ====================================================================== */
    renderAreaRatesWorkspace(containerEl) {
      if (!containerEl) return;

      containerEl.innerHTML = `
        <div class="tool-hero-banner">
          <span class="tool-hero-badge">2026 LOCAL MARKET INDEX • ZERO BROKERAGE</span>
          <h3>Colony-Wise Live Rent &amp; Plot Rates</h3>
          <p>Ghar kiraye par lene ya plot kharidne se pehle apne mohalle ka sahi average market rate aur yearly growth check karein.</p>
        </div>

        <div class="hub-search-box" style="margin-bottom:10px;">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round">
            <circle cx="11" cy="11" r="8"></circle>
            <line x1="21" y1="21" x2="16.65" y2="16.65"></line>
          </svg>
          <input
            type="text"
            id="b11ColonySearchInput"
            placeholder="Search Boring Road, Kankarbagh, Bailey Road..."
            value="${window.BhumiSecurity.sanitize(rateFilter.query)}"
            oninput="BhumiLandRates.handleColonySearch(this.value)"
          />
        </div>

        <div class="hub-filter-strip" style="margin-bottom:13px;">
          <button type="button" class="hub-cat-pill ${rateFilter.category === 'all' ? 'active' : ''}" onclick="BhumiLandRates.setRateFilterCat('all', this)">All Colonies</button>
          <button type="button" class="hub-cat-pill ${rateFilter.category === 'rental' ? 'active' : ''}" onclick="BhumiLandRates.setRateFilterCat('rental', this)">Room &amp; Flat Rent</button>
          <button type="button" class="hub-cat-pill ${rateFilter.category === 'plots' ? 'active' : ''}" onclick="BhumiLandRates.setRateFilterCat('plots', this)">Plot / Land Rates</button>
        </div>

        <div id="b11ColonyCardsContainer"></div>
      `;

      this.renderFilteredColonyCards();
    },

    handleColonySearch(val) {
      rateFilter.query = window.BhumiSecurity.sanitizeQuery(val).toLowerCase();
      this.renderFilteredColonyCards();
    },

    setRateFilterCat(cat, btnEl) {
      rateFilter.category = cat;
      document.querySelectorAll('#featureStageBody .hub-cat-pill').forEach((p) => p.classList.remove('active'));
      if (btnEl) btnEl.classList.add('active');
      this.renderFilteredColonyCards();
    },

    renderFilteredColonyCards() {
      const mount = document.getElementById('b11ColonyCardsContainer');
      if (!mount) return;

      const list = COLONY_RATES_DATA.filter((item) => {
        if (!rateFilter.query) return true;
        return (
          item.colony.toLowerCase().includes(rateFilter.query) ||
          item.zone.toLowerCase().includes(rateFilter.query)
        );
      });

      if (list.length === 0) {
        mount.innerHTML = `
          <div class="empty-state-card">
            <h3>Colony Not Found</h3>
            <p>Doosra mohalla ya area name search karein.</p>
          </div>
        `;
        return;
      }

      mount.innerHTML = list
        .map((c) => {
          const showRent = rateFilter.category === 'all' || rateFilter.category === 'rental';
          const showPlot = rateFilter.category === 'all' || rateFilter.category === 'plots';

          return `
            <article class="colony-rate-card">
              <div class="colony-card-top">
                <div class="colony-name-block">
                  <h4>${c.colony}</h4>
                  <span>${c.zone}</span>
                </div>
                <span class="colony-trend-badge">📈 ${c.growth}</span>
              </div>

              <div class="colony-rates-grid">
                ${
                  showRent
                    ? `
                  <div class="c-rate-cell"><span>Room / Student PG</span><strong>${c.roomPgRent}</strong></div>
                  <div class="c-rate-cell"><span>2BHK Family Flat</span><strong>${c.rent2Bhk}</strong></div>
                  <div class="c-rate-cell"><span>3BHK Independent</span><strong>${c.rent3Bhk}</strong></div>
                `
                    : ''
                }
                ${
                  showPlot
                    ? `
                  <div class="c-rate-cell" style="${!showRent ? 'grid-column:1 / -1;' : ''}">
                    <span>Residential Plot Rate</span>
                    <strong style="color:#1B5E3A;">${c.plotRateKattha}</strong>
                  </div>
                `
                    : ''
                }
              </div>

              <button type="button" class="colony-explore-btn" onclick="BhumiLandRates.exploreColonyListings('${c.searchKeyword}')">
                View Direct Owner Properties in ${c.searchKeyword} →
              </button>
            </article>
          `;
        })
        .join('');
    },

    exploreColonyListings(keyword) {
      if (window.BhumiFeaturesHub) window.BhumiFeaturesHub.closeTool();
      if (window.BhumiApp) {
        window.BhumiApp.switchTab('home');
        if (window.BhumiFilterEngine) {
          window.BhumiFilterEngine.applySearchSuggestion(keyword);
        }
      }
    },

    injectFAQSchema(faqList) {
      const schemaEl = document.getElementById('bhumigo-schema');
      if (!schemaEl) return;
      schemaEl.textContent = JSON.stringify({
        '@context': 'https://schema.org',
        '@type': 'FAQPage',
        mainEntity: faqList.map((item) => ({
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
