/**
 * ============================================================================
 * BHUMI-GO BATCH 6 — ADVANCE FILTER BOTTOM-SHEET & LIVE SEARCH ENGINE
 * - Unified Multi-Criteria Search & Filter across Sample + Owner Listings
 * - Mode-Aware Dual-Thumb Budget Range Slider (Rent ₹1k–₹50k | Buy ₹5L–₹2Cr)
 * - Indian Rental & Plot Filters (BHK, Family/Bachelors/PG, Furnishing, Amenities)
 * - Live Matching Counter on "Show X Properties" Button
 * - Smart Locality Autocomplete & Recent Searches + Removable Filter Chips
 * ============================================================================
 */

(function (window) {
  'use strict';

  const RECENT_SEARCH_KEY = 'bhumigo_recent_searches_v1';

  const POPULAR_LOCALITIES = [
    'Boring Road',
    'Kankarbagh',
    'Rajendra Nagar',
    'Bailey Road',
    'Patliputra Colony',
    'Ashiana Digha',
    'Danapur',
    'Kumhrar'
  ];

  // Metadata map so Batch 1's 6 core properties support all Batch 6 deep filters
  const SAMPLE_METADATA_MAP = {
    'BG-101': {
      configTag: '3BHK',
      furnishing: 'Semi-Furnished',
      preferredTenant: 'Family / Working',
      amenities: ['24x7 Water Supply', 'Separate Sub-Meter', 'Bike / Car Parking', 'Inverter Backup'],
      isDirectOwner: true,
      isNew: true
    },
    'BG-102': {
      configTag: '2BHK',
      furnishing: 'Semi-Furnished',
      preferredTenant: 'Family Only',
      amenities: ['24x7 Water Supply', 'Bike / Car Parking'],
      isDirectOwner: true,
      isNew: true
    },
    'BG-103': {
      configTag: '1 Room / 1RK',
      furnishing: 'Fully Furnished',
      preferredTenant: 'Students / Bachelors',
      amenities: ['High-Speed Wi-Fi', '24x7 Water Supply', 'Bike / Car Parking'],
      isDirectOwner: true,
      isNew: false
    },
    'BG-104': {
      configTag: 'Plot / Commercial',
      furnishing: 'Unfurnished / Bare',
      preferredTenant: 'Direct Buyer',
      amenities: ['Vastu Compliant'],
      isDirectOwner: true,
      isNew: true
    },
    'BG-105': {
      configTag: 'Plot / Commercial',
      furnishing: 'Unfurnished / Bare',
      preferredTenant: 'Shop / Office',
      amenities: ['24x7 Water Supply', 'Bike / Car Parking'],
      isDirectOwner: true,
      isNew: true
    },
    'BG-106': {
      configTag: '4BHK+',
      furnishing: 'Fully Furnished',
      preferredTenant: 'Direct Buyer',
      amenities: ['24x7 Water Supply', 'Bike / Car Parking', 'Vastu Compliant'],
      isDirectOwner: true,
      isNew: true
    }
  };

  const BUDGET_BOUNDS = {
    rent: { min: 1000, max: 50000, step: 500 },
    buy: { min: 500000, max: 20000000, step: 100000 }
  };

  let filterState = {
    mode: 'rent',
    category: 'all',
    searchQuery: '',
    minPrice: 1000,
    maxPrice: 50000,
    configs: [],
    tenants: [],
    furnishings: [],
    amenities: [],
    directOwnerOnly: true,
    newListingsOnly: false,
    sortBy: 'featured' // 'featured' | 'low' | 'high'
  };

  // Temporary draft inside bottom sheet so user sees live counts before applying
  let sheetDraft = null;

  const BhumiFilterEngine = {
    init() {
      this.hookIntoApp();
      this.bindSmartSearchDropdown();
      this.syncAllFilterBadges();
    },

    hookIntoApp() {
      if (!window.BhumiApp) return;

      // 1. Override Quick Filter Sheet trigger with Batch 6 Advance Filter Sheet
      window.BhumiApp.openQuickFilterSheet = () => {
        this.openAdvanceFilterSheet();
      };

      // 2. Keep mode synced across Before & After action bars
      const origSelectMode = window.BhumiApp.selectMode.bind(window.BhumiApp);
      window.BhumiApp.selectMode = (mode, btnEl) => {
        filterState.mode = mode;
        const bounds = BUDGET_BOUNDS[mode] || BUDGET_BOUNDS.rent;
        filterState.minPrice = bounds.min;
        filterState.maxPrice = bounds.max;

        document.querySelectorAll('.mode-pill').forEach((pill) => {
          pill.classList.toggle('active', pill.dataset.mode === mode);
        });
        origSelectMode(mode, btnEl);
        this.renderActiveChipsBar();
        this.syncAllFilterBadges();
      };

      // 3. Keep category synced
      const origSelectCat = window.BhumiApp.selectCategory.bind(window.BhumiApp);
      window.BhumiApp.selectCategory = (cat, btnEl) => {
        filterState.category = cat;
        origSelectCat(cat, btnEl);
        this.renderActiveChipsBar();
        this.syncAllFilterBadges();
      };

      // 4. Keep sort synced
      const origCycleSort = window.BhumiApp.cycleSort.bind(window.BhumiApp);
      window.BhumiApp.cycleSort = () => {
        origCycleSort();
        const labelText = document.getElementById('sortBtnLabel')?.textContent || 'Sort';
        if (labelText.includes('Low')) filterState.sortBy = 'low';
        else if (labelText.includes('High')) filterState.sortBy = 'high';
        else filterState.sortBy = 'featured';
        window.BhumiApp.renderListings();
      };

      // 5. Reset Filters hook
      window.BhumiApp.resetFilters = () => {
        this.resetAllFilters(true);
      };

      // 6. Unified Multi-Criteria Filtering Engine
      window.BhumiApp.getFilteredProperties = () => {
        const searchEl = document.getElementById('homeSearchInput');
        filterState.searchQuery = window.BhumiSecurity
          .sanitizeQuery(searchEl ? searchEl.value : '')
          .toLowerCase();
        return this.evaluateProperties(filterState);
      };

      // Initial render with unified engine
      window.BhumiApp.renderListings();
    },

    /**
     * Combines Batch 5 Owner Listings + Enriched Batch 1 Sample Listings
     */
    getAllUnifiedProperties() {
      const userListings = window.BhumiPostWizard
        ? window.BhumiPostWizard.getUserListings()
        : JSON.parse(localStorage.getItem('bhumigo_user_listings_v1') || '[]');

      // Extract sample items safely from Batch 1 DOM/cards or enriched store
      const sampleIds = ['BG-101', 'BG-102', 'BG-103', 'BG-104', 'BG-105', 'BG-106'];
      const sampleItems = sampleIds
        .map((id) => {
          const base = window.BhumiPropertyDetail ? window.BhumiPropertyDetail.getPropertyById(id) : null;
          if (!base) return null;
          const meta = SAMPLE_METADATA_MAP[id] || {};
          return {
            ...base,
            configTag: meta.configTag || base.beds,
            furnishing: meta.furnishing || base.furnishing || 'Semi-Furnished',
            preferredTenant: meta.preferredTenant || base.preferredTenant || 'Family / Working',
            amenities: meta.amenities || base.amenities || [],
            isDirectOwner: true,
            isNew: Boolean(meta.isNew)
          };
        })
        .filter(Boolean);

      const normalizedCustom = userListings.map((item) => {
        let configTag = item.beds || '2BHK';
        if (item.category === 'plot' || item.category === 'commercial') configTag = 'Plot / Commercial';
        else if (item.category === 'room') configTag = '1 Room / 1RK';
        return {
          ...item,
          configTag,
          isDirectOwner: true,
          isNew: true
        };
      });

      return [...normalizedCustom, ...sampleItems];
    },

    /**
     * Evaluates any filter criteria object against all properties
     */
    evaluateProperties(criteria) {
      const all = this.getAllUnifiedProperties();
      const bounds = BUDGET_BOUNDS[criteria.mode] || BUDGET_BOUNDS.rent;

      let filtered = all.filter((prop) => {
        if (prop.mode !== criteria.mode) return false;
        if (criteria.category !== 'all' && prop.category !== criteria.category) return false;

        // Search query match (Title, Location, ID, Owner)
        if (criteria.searchQuery) {
          const q = criteria.searchQuery;
          const hay = `${prop.title} ${prop.location} ${prop.id} ${prop.ownerName || ''}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }

        // Budget range check (only constrain if user moved slider away from extreme bounds)
        const val = Number(prop.priceValue) || 0;
        if (criteria.minPrice > bounds.min && val < criteria.minPrice) return false;
        if (criteria.maxPrice < bounds.max && val > criteria.maxPrice) return false;

        // Configuration / BHK match
        if (criteria.configs.length > 0) {
          const propCfg = (prop.configTag || prop.beds || '').toLowerCase();
          const matchedCfg = criteria.configs.some((c) => propCfg.includes(c.toLowerCase()));
          if (!matchedCfg) return false;
        }

        // Tenant / Buyer preference match
        if (criteria.tenants.length > 0) {
          const propTen = (prop.preferredTenant || '').toLowerCase();
          const matchedTen = criteria.tenants.some((t) => propTen.includes(t.toLowerCase()));
          if (!matchedTen) return false;
        }

        // Furnishing match
        if (criteria.furnishings.length > 0) {
          const propFurn = (prop.furnishing || '').toLowerCase();
          const matchedFurn = criteria.furnishings.some((f) =>
            propFurn.includes(f.split(' ')[0].toLowerCase())
          );
          if (!matchedFurn) return false;
        }

        // Amenities match (must include all selected amenities)
        if (criteria.amenities.length > 0) {
          const propAms = (prop.amenities || []).map((a) => a.toLowerCase());
          const hasAll = criteria.amenities.every((reqAm) =>
            propAms.some((pa) => pa.includes(reqAm.toLowerCase().slice(0, 8)))
          );
          if (!hasAll) return false;
        }

        // Direct owner & New toggles
        if (criteria.directOwnerOnly && prop.isDirectOwner === false) return false;
        if (criteria.newListingsOnly && !prop.isNew) return false;

        return true;
      });

      if (criteria.sortBy === 'low') {
        filtered = [...filtered].sort((a, b) => a.priceValue - b.priceValue);
      } else if (criteria.sortBy === 'high') {
        filtered = [...filtered].sort((a, b) => b.priceValue - a.priceValue);
      }

      return filtered;
    },

    /* ======================================================================
       SMART SEARCH AUTOCOMPLETE & RECENT SEARCHES
       ====================================================================== */
    bindSmartSearchDropdown() {
      const input = document.getElementById('homeSearchInput');
      const dropdown = document.getElementById('searchSuggestDropdown');
      if (!input || !dropdown) return;

      input.addEventListener('focus', () => {
        this.renderSearchDropdown();
        dropdown.classList.remove('hidden');
      });

      input.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') {
          const clean = window.BhumiSecurity.sanitizeQuery(input.value);
          if (clean.length >= 2) this.saveRecentSearch(clean);
          dropdown.classList.add('hidden');
          input.blur();
        }
      });

      document.addEventListener('click', (e) => {
        const wrapper = document.getElementById('homeSearchWrapper');
        if (wrapper && !wrapper.contains(e.target)) {
          dropdown.classList.add('hidden');
        }
      });
    },

    getRecentSearches() {
      try {
        return JSON.parse(localStorage.getItem(RECENT_SEARCH_KEY) || '[]');
      } catch (e) {
        return [];
      }
    },

    saveRecentSearch(term) {
      const clean = window.BhumiSecurity.sanitizeQuery(term);
      if (!clean) return;
      let list = this.getRecentSearches().filter((item) => item.toLowerCase() !== clean.toLowerCase());
      list.unshift(clean);
      try {
        localStorage.setItem(RECENT_SEARCH_KEY, JSON.stringify(list.slice(0, 5)));
      } catch (e) {}
    },

    clearRecentSearches() {
      try {
        localStorage.removeItem(RECENT_SEARCH_KEY);
      } catch (e) {}
      this.renderSearchDropdown();
    },

    applySearchSuggestion(term) {
      const input = document.getElementById('homeSearchInput');
      const clearBtn = document.getElementById('searchClearBtn');
      const dropdown = document.getElementById('searchSuggestDropdown');

      if (input) {
        input.value = term;
        input.dispatchEvent(new Event('input', { bubbles: true }));
      }
      if (clearBtn) clearBtn.classList.remove('hidden');
      if (dropdown) dropdown.classList.add('hidden');
      this.saveRecentSearch(term);
    },

    renderSearchDropdown() {
      const dropdown = document.getElementById('searchSuggestDropdown');
      if (!dropdown) return;

      const recents = this.getRecentSearches();
      const recentHTML =
        recents.length > 0
          ? `
          <div class="suggest-group-title">
            <span>Recent Searches</span>
            <button type="button" style="font-size:10px;color:#DC2626;font-weight:700;" onclick="BhumiFilterEngine.clearRecentSearches()">Clear</button>
          </div>
          <div class="suggest-chips-wrap">
            ${recents
              .map(
                (r) => `<button type="button" class="search-loc-chip recent-chip" onclick="BhumiFilterEngine.applySearchSuggestion('${window.BhumiSecurity.sanitize(r)}')">🕒 ${window.BhumiSecurity.sanitize(r)}</button>`
              )
              .join('')}
          </div>
        `
          : '';

      dropdown.innerHTML = `
        ${recentHTML}
        <div class="suggest-group-title"><span>Popular Areas &amp; Quick IDs</span></div>
        <div class="suggest-chips-wrap">
          ${POPULAR_LOCALITIES.map(
            (loc) => `<button type="button" class="search-loc-chip" onclick="BhumiFilterEngine.applySearchSuggestion('${loc}')">📍 ${loc}</button>`
          ).join('')}
          <button type="button" class="search-loc-chip" onclick="BhumiFilterEngine.applySearchSuggestion('BG-101')"># BG-101</button>
          <button type="button" class="search-loc-chip" onclick="BhumiFilterEngine.applySearchSuggestion('Kattha')">📐 Kattha Plots</button>
        </div>
      `;
    },

    /* ======================================================================
       ADVANCE FILTER BOTTOM-SHEET & DUAL-THUMB BUDGET SLIDER
       ====================================================================== */
    openAdvanceFilterSheet() {
      sheetDraft = JSON.parse(JSON.stringify(filterState));
      const bounds = BUDGET_BOUNDS[sheetDraft.mode] || BUDGET_BOUNDS.rent;
      const isRent = sheetDraft.mode === 'rent';

      const configChoices = ['1 Room / 1RK', '1BHK', '2BHK', '3BHK', '4BHK+', 'Plot / Commercial'];
      const tenantChoices = isRent
        ? ['Family Only', 'Family / Working', 'Students / Bachelors', 'Girls PG', 'Boys PG', 'Shop / Office']
        : ['Direct Buyer', 'Bank Loan Ready'];
      const furnishChoices = ['Fully Furnished', 'Semi-Furnished', 'Unfurnished / Bare'];
      const amenityChoices = [
        '24x7 Water Supply',
        'Separate Sub-Meter',
        'Bike / Car Parking',
        'High-Speed Wi-Fi',
        'Inverter Backup',
        'Vastu Compliant'
      ];

      const presetsHTML = isRent
        ? `
          <button type="button" class="budget-preset-chip" onclick="BhumiFilterEngine.setBudgetPreset(1000, 6000)">Under ₹6k</button>
          <button type="button" class="budget-preset-chip" onclick="BhumiFilterEngine.setBudgetPreset(6000, 12000)">₹6k – ₹12k</button>
          <button type="button" class="budget-preset-chip" onclick="BhumiFilterEngine.setBudgetPreset(12000, 20000)">₹12k – ₹20k</button>
          <button type="button" class="budget-preset-chip" onclick="BhumiFilterEngine.setBudgetPreset(1000, 50000)">Any Budget</button>
        `
        : `
          <button type="button" class="budget-preset-chip" onclick="BhumiFilterEngine.setBudgetPreset(500000, 2500000)">Under ₹25L</button>
          <button type="button" class="budget-preset-chip" onclick="BhumiFilterEngine.setBudgetPreset(2500000, 5000000)">₹25L – ₹50L</button>
          <button type="button" class="budget-preset-chip" onclick="BhumiFilterEngine.setBudgetPreset(5000000, 10000000)">₹50L – ₹1Cr</button>
          <button type="button" class="budget-preset-chip" onclick="BhumiFilterEngine.setBudgetPreset(500000, 20000000)">Any Price</button>
        `;

      const html = `
        <div class="adv-filter-header">
          <h3>Advance Filters (${isRent ? 'Rent' : 'Buy'})</h3>
          <button type="button" class="adv-reset-link" onclick="BhumiFilterEngine.resetSheetDraft()">Reset All</button>
        </div>

        <!-- 1. Dual-Thumb Budget Range Slider -->
        <div class="adv-filter-section">
          <div class="adv-sec-head">
            <span class="adv-sec-title">${isRent ? 'Monthly Rent Budget' : 'Property Price Range'}</span>
            <span class="adv-budget-readout" id="advBudgetReadout"></span>
          </div>

          <div class="dual-slider-box">
            <div class="dual-slider-track-bg"></div>
            <div class="dual-slider-track-fill" id="dualSliderFill"></div>
            <input
              type="range"
              id="advMinSlider"
              class="dual-range-input"
              min="${bounds.min}"
              max="${bounds.max}"
              step="${bounds.step}"
              value="${sheetDraft.minPrice}"
              oninput="BhumiFilterEngine.handleDualSlider('min')"
            />
            <input
              type="range"
              id="advMaxSlider"
              class="dual-range-input"
              min="${bounds.min}"
              max="${bounds.max}"
              step="${bounds.step}"
              value="${sheetDraft.maxPrice}"
              oninput="BhumiFilterEngine.handleDualSlider('max')"
            />
          </div>

          <div class="budget-presets-row">${presetsHTML}</div>
        </div>

        <!-- 2. BHK / Configuration -->
        <div class="adv-filter-section">
          <div class="adv-sec-head"><span class="adv-sec-title">Room / BHK / Property Type</span></div>
          <div class="filter-chips-grid">
            ${configChoices
              .map(
                (cfg) => `
              <button type="button" class="adv-chip-btn ${sheetDraft.configs.includes(cfg) ? 'active' : ''}" onclick="BhumiFilterEngine.toggleSheetArray('configs', '${cfg}', this)">
                ${cfg}
              </button>
            `
              )
              .join('')}
          </div>
        </div>

        <!-- 3. Preferred Tenant / Buyer -->
        <div class="adv-filter-section">
          <div class="adv-sec-head"><span class="adv-sec-title">${isRent ? 'Preferred Tenants' : 'Buyer & Loan Options'}</span></div>
          <div class="filter-chips-grid">
            ${tenantChoices
              .map(
                (ten) => `
              <button type="button" class="adv-chip-btn ${sheetDraft.tenants.includes(ten) ? 'active' : ''}" onclick="BhumiFilterEngine.toggleSheetArray('tenants', '${ten}', this)">
                ${ten}
              </button>
            `
              )
              .join('')}
          </div>
        </div>

        <!-- 4. Furnishing Status -->
        <div class="adv-filter-section">
          <div class="adv-sec-head"><span class="adv-sec-title">Furnishing &amp; Condition</span></div>
          <div class="filter-chips-grid">
            ${furnishChoices
              .map(
                (f) => `
              <button type="button" class="adv-chip-btn ${sheetDraft.furnishings.includes(f) ? 'active' : ''}" onclick="BhumiFilterEngine.toggleSheetArray('furnishings', '${f}', this)">
                ${f}
              </button>
            `
              )
              .join('')}
          </div>
        </div>

        <!-- 5. Must-Have Facilities -->
        <div class="adv-filter-section">
          <div class="adv-sec-head"><span class="adv-sec-title">Must-Have Facilities</span></div>
          <div class="filter-chips-grid">
            ${amenityChoices
              .map(
                (am) => `
              <button type="button" class="adv-chip-btn ${sheetDraft.amenities.includes(am) ? 'active' : ''}" onclick="BhumiFilterEngine.toggleSheetArray('amenities', '${am}', this)">
                ${am}
              </button>
            `
              )
              .join('')}
          </div>
        </div>

        <!-- 6. Direct Owner & New Verified Toggles -->
        <div class="adv-filter-section">
          <label class="adv-toggle-row" for="chkDirectOwnerOnly">
            <span>
              <strong>Direct Owner Properties Only</strong>
              <small>0% Brokerage • Hide all middlemen</small>
            </span>
            <input type="checkbox" id="chkDirectOwnerOnly" class="adv-switch-input" ${sheetDraft.directOwnerOnly ? 'checked' : ''} onchange="BhumiFilterEngine.toggleSheetBool('directOwnerOnly', this.checked)" />
          </label>

          <label class="adv-toggle-row" for="chkNewListingsOnly">
            <span>
              <strong>Newly Posted Listings Only</strong>
              <small>Show fresh rooms &amp; plots added recently</small>
            </span>
            <input type="checkbox" id="chkNewListingsOnly" class="adv-switch-input" ${sheetDraft.newListingsOnly ? 'checked' : ''} onchange="BhumiFilterEngine.toggleSheetBool('newListingsOnly', this.checked)" />
          </label>
        </div>

        <!-- Sticky Apply CTA with Live Matching Count -->
        <div class="adv-apply-sticky-bar">
          <button type="button" class="promo-cta-btn full-w" id="advApplyResultBtn" onclick="BhumiFilterEngine.applySheetFilters()">
            Show Properties
          </button>
        </div>
      `;

      window.BhumiApp.openBottomSheet(html);
      this.updateDualSliderVisuals();
      this.updateLiveApplyCount();
    },

    formatCompactBudget(val, mode) {
      if (mode === 'rent') {
        return val >= 1000 ? `₹${(val / 1000).toFixed(val % 1000 === 0 ? 0 : 1)}k` : `₹${val}`;
      }
      if (val >= 10000000) return `₹${(val / 10000000).toFixed(2).replace(/\.?0+$/, '')}Cr`;
      return `₹${Math.round(val / 100000)}L`;
    },

    handleDualSlider(changedThumb) {
      const minEl = document.getElementById('advMinSlider');
      const maxEl = document.getElementById('advMaxSlider');
      if (!minEl || !maxEl || !sheetDraft) return;

      const bounds = BUDGET_BOUNDS[sheetDraft.mode] || BUDGET_BOUNDS.rent;
      let minVal = Number(minEl.value);
      let maxVal = Number(maxEl.value);

      if (minVal > maxVal - bounds.step) {
        if (changedThumb === 'min') {
          minVal = maxVal - bounds.step;
          minEl.value = String(minVal);
        } else {
          maxVal = minVal + bounds.step;
          maxEl.value = String(maxVal);
        }
      }

      sheetDraft.minPrice = minVal;
      sheetDraft.maxPrice = maxVal;
      this.updateDualSliderVisuals();
      this.updateLiveApplyCount();
    },

    setBudgetPreset(minVal, maxVal) {
      if (!sheetDraft) return;
      sheetDraft.minPrice = minVal;
      sheetDraft.maxPrice = maxVal;
      const minEl = document.getElementById('advMinSlider');
      const maxEl = document.getElementById('advMaxSlider');
      if (minEl) minEl.value = String(minVal);
      if (maxEl) maxEl.value = String(maxVal);
      this.updateDualSliderVisuals();
      this.updateLiveApplyCount();
    },

    updateDualSliderVisuals() {
      if (!sheetDraft) return;
      const bounds = BUDGET_BOUNDS[sheetDraft.mode] || BUDGET_BOUNDS.rent;
      const fill = document.getElementById('dualSliderFill');
      const readout = document.getElementById('advBudgetReadout');

      const span = bounds.max - bounds.min || 1;
      const leftPct = ((sheetDraft.minPrice - bounds.min) / span) * 100;
      const rightPct = ((sheetDraft.maxPrice - bounds.min) / span) * 100;

      if (fill) {
        fill.style.left = `${leftPct}%`;
        fill.style.width = `${Math.max(0, rightPct - leftPct)}%`;
      }
      if (readout) {
        const minStr = this.formatCompactBudget(sheetDraft.minPrice, sheetDraft.mode);
        const maxStr = this.formatCompactBudget(sheetDraft.maxPrice, sheetDraft.mode);
        readout.textContent = `${minStr} – ${maxStr}${sheetDraft.mode === 'rent' ? '/mo' : ''}`;
      }
    },

    toggleSheetArray(key, val, btnEl) {
      if (!sheetDraft) return;
      const arr = sheetDraft[key];
      const idx = arr.indexOf(val);
      if (idx === -1) {
        arr.push(val);
        if (btnEl) btnEl.classList.add('active');
      } else {
        arr.splice(idx, 1);
        if (btnEl) btnEl.classList.remove('active');
      }
      this.updateLiveApplyCount();
    },

    toggleSheetBool(key, checked) {
      if (!sheetDraft) return;
      sheetDraft[key] = checked;
      this.updateLiveApplyCount();
    },

    updateLiveApplyCount() {
      if (!sheetDraft) return;
      const matches = this.evaluateProperties(sheetDraft);
      const btn = document.getElementById('advApplyResultBtn');
      if (btn) {
        btn.textContent =
          matches.length === 0
            ? '0 Matches • Adjust Filters'
            : `Show ${matches.length} ${matches.length === 1 ? 'Property' : 'Properties'}`;
      }
    },

    resetSheetDraft() {
      const mode = sheetDraft ? sheetDraft.mode : filterState.mode;
      const bounds = BUDGET_BOUNDS[mode] || BUDGET_BOUNDS.rent;
      sheetDraft = {
        ...filterState,
        minPrice: bounds.min,
        maxPrice: bounds.max,
        configs: [],
        tenants: [],
        furnishings: [],
        amenities: [],
        directOwnerOnly: true,
        newListingsOnly: false
      };
      this.openAdvanceFilterSheet();
    },

    applySheetFilters() {
      if (!sheetDraft) return;
      filterState = JSON.parse(JSON.stringify(sheetDraft));
      window.BhumiApp.closeBottomSheet();
      window.BhumiApp.renderListings();
      this.renderActiveChipsBar();
      this.syncAllFilterBadges();
      window.BhumiApp.showToast('Filters Applied ✓');
    },

    resetAllFilters(rerender = true) {
      const bounds = BUDGET_BOUNDS[filterState.mode] || BUDGET_BOUNDS.rent;
      filterState.category = 'all';
      filterState.searchQuery = '';
      filterState.minPrice = bounds.min;
      filterState.maxPrice = bounds.max;
      filterState.configs = [];
      filterState.tenants = [];
      filterState.furnishings = [];
      filterState.amenities = [];
      filterState.directOwnerOnly = true;
      filterState.newListingsOnly = false;

      const input = document.getElementById('homeSearchInput');
      const clearBtn = document.getElementById('searchClearBtn');
      if (input) input.value = '';
      if (clearBtn) clearBtn.classList.add('hidden');
      document.querySelectorAll('.cat-item').forEach((el, i) => el.classList.toggle('active', i === 0));

      this.renderActiveChipsBar();
      this.syncAllFilterBadges();
      if (rerender && window.BhumiApp) {
        window.BhumiApp.renderListings();
      }
    },

    /* ======================================================================
       ACTIVE FILTER CHIPS STRIP & FILTER COUNT BADGES
       ====================================================================== */
    getActiveFilterItems() {
      const bounds = BUDGET_BOUNDS[filterState.mode] || BUDGET_BOUNDS.rent;
      const chips = [];

      if (filterState.minPrice > bounds.min || filterState.maxPrice < bounds.max) {
        const minS = this.formatCompactBudget(filterState.minPrice, filterState.mode);
        const maxS = this.formatCompactBudget(filterState.maxPrice, filterState.mode);
        chips.push({ key: 'budget', val: '', label: `${minS}–${maxS}` });
      }

      filterState.configs.forEach((c) => chips.push({ key: 'configs', val: c, label: c }));
      filterState.tenants.forEach((t) => chips.push({ key: 'tenants', val: t, label: t }));
      filterState.furnishings.forEach((f) => chips.push({ key: 'furnishings', val: f, label: f }));
      filterState.amenities.forEach((a) => chips.push({ key: 'amenities', val: a, label: a }));
      if (filterState.newListingsOnly) {
        chips.push({ key: 'newListingsOnly', val: '', label: 'New Only' });
      }

      return chips;
    },

    syncAllFilterBadges() {
      const count = this.getActiveFilterItems().length;
      const beforeBadge = document.getElementById('beforeFilterCountBadge');
      const afterBadge = document.getElementById('afterFilterCountBadge');

      if (beforeBadge) {
        beforeBadge.textContent = String(count);
        beforeBadge.classList.toggle('hidden', count === 0);
      }
      if (afterBadge) {
        afterBadge.textContent = String(count);
        afterBadge.classList.toggle('hidden', count === 0);
      }
    },

    renderActiveChipsBar() {
      const bar = document.getElementById('activeFilterChipsBar');
      if (!bar) return;

      const chips = this.getActiveFilterItems();
      if (chips.length === 0) {
        bar.classList.add('hidden');
        bar.innerHTML = '';
        return;
      }

      bar.classList.remove('hidden');
      bar.innerHTML = `
        ${chips
          .map(
            (ch) => `
          <button type="button" class="applied-chip-pill" onclick="BhumiFilterEngine.removeSingleFilter('${ch.key}', '${ch.val}')">
            <span>${window.BhumiSecurity.sanitize(ch.label)}</span>
            <span>×</span>
          </button>
        `
          )
          .join('')}
        <button type="button" class="applied-chip-clear-all" onclick="BhumiFilterEngine.resetAllFilters(true)">
          Clear All
        </button>
      `;
    },

    removeSingleFilter(key, val) {
      const bounds = BUDGET_BOUNDS[filterState.mode] || BUDGET_BOUNDS.rent;
      if (key === 'budget') {
        filterState.minPrice = bounds.min;
        filterState.maxPrice = bounds.max;
      } else if (key === 'newListingsOnly') {
        filterState.newListingsOnly = false;
      } else if (Array.isArray(filterState[key])) {
        filterState[key] = filterState[key].filter((item) => item !== val);
      }
      this.renderActiveChipsBar();
      this.syncAllFilterBadges();
      if (window.BhumiApp) window.BhumiApp.renderListings();
    }
  };

  window.BhumiFilterEngine = BhumiFilterEngine;
  document.addEventListener('DOMContentLoaded', () => BhumiFilterEngine.init());
})(window);
