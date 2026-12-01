/**
 * ============================================================================
 * BHUMI-GO BATCH 5 — TOP-RIGHT '+' QUICK POST PROPERTY WIZARD (3-STEP FORM)
 * - Hooks directly into Top-Right '+' button & Home "Post a property" CTA
 * - Auto-redirects Guest users to Name + Mobile Login, then opens Wizard
 * - Step 1: Rent/Sale + 5 Categories + Smart Title & Locality Chips
 * - Step 2: Price Formatter (₹/mo & ₹ Lakh) + Indian Units (Kattha/Bigha/Gaj/Sq.Ft)
 * - Step 3: Strict File Validator + HTML5 Canvas Auto-Compressor + Amenities
 * - Publishes live to Home Feed, My Listings (Batch 2), and Detail Page (Batch 4)
 * ============================================================================
 */

(function (window) {
  'use strict';

  const STORAGE_KEY_LISTINGS = 'bhumigo_user_listings_v1';

  const CATEGORY_FALLBACK_IMAGES = {
    all: 'https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=900&q=80',
    apartment: 'https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?auto=format&fit=crop&w=900&q=80',
    room: 'https://images.unsplash.com/photo-1595526114035-0d45ed16cfbf?auto=format&fit=crop&w=900&q=80',
    plot: 'https://images.unsplash.com/photo-1500382017468-9049fed747ef?auto=format&fit=crop&w=900&q=80',
    commercial: 'https://images.unsplash.com/photo-1497366216548-37526070297c?auto=format&fit=crop&w=900&q=80'
  };

  const UNIT_TO_SQFT = {
    sqft: 1,
    kattha: 1361.25,
    dhur: 68.0625,
    bigha: 27225,
    gaj: 9
  };

  const AMENITIES_OPTIONS = [
    '24x7 Water Supply',
    'Separate Sub-Meter',
    'Bike / Car Parking',
    'High-Speed Wi-Fi',
    'Inverter Backup',
    'Vastu Compliant',
    'Main Road Frontage',
    '20ft Pitch Road'
  ];

  let currentStep = 1;
  let openAfterAuthPending = false;
  let draft = {};

  function getFreshDraft() {
    return {
      mode: 'rent',
      category: 'all',
      title: '',
      location: '',
      priceRaw: '',
      depositText: '1 Month Rent',
      areaVal: '',
      areaUnit: 'sqft',
      config: '2BHK',
      baths: '2 Baths',
      furnishing: 'Semi-Furnished',
      floorInfo: '1st Floor',
      preferredTenant: 'Family / Working',
      landmarkName: '',
      landmarkDist: '500 m',
      description: '',
      amenities: ['24x7 Water Supply', 'Separate Sub-Meter'],
      photos: []
    };
  }

  const BhumiPostWizard = {
    init() {
      draft = getFreshDraft();
      this.hookIntoBatch1And2();
      this.bindBrowserHistory();
    },

    getUserListings() {
      try {
        return JSON.parse(localStorage.getItem(STORAGE_KEY_LISTINGS) || '[]');
      } catch (e) {
        return [];
      }
    },

    saveUserListings(list) {
      try {
        localStorage.setItem(STORAGE_KEY_LISTINGS, JSON.stringify(list));
      } catch (e) {
        window.BhumiApp.showToast('Storage full! Purani listing delete karein.');
      }
    },

    /**
     * Connects Batch 5 Wizard & User-Posted Listings with Batches 1, 2 & 4
     */
    hookIntoBatch1And2() {
      // 1. Override Top-Right '+' & "Post a property" CTA
      if (window.BhumiApp) {
        window.BhumiApp.handlePlusClick = () => {
          this.launchWizard();
        };

        // Merge user-posted listings into Home Feed & Carousel
        const origGetFiltered = window.BhumiApp.getFilteredProperties.bind(window.BhumiApp);
        window.BhumiApp.getFilteredProperties = () => {
          const baseList = origGetFiltered();
          const activeModeBtn = document.querySelector('#actionPillsBefore .mode-pill.active, #actionPillsAfter .mode-pill.active');
          const currentMode = activeModeBtn ? activeModeBtn.dataset.mode : 'rent';
          const activeCatBtn = document.querySelector('#categoryRow .cat-item.active');
          const currentCat = activeCatBtn ? activeCatBtn.dataset.category : 'all';
          const searchVal = (document.getElementById('homeSearchInput')?.value || '').trim().toLowerCase();

          const customMatches = this.getUserListings().filter((item) => {
            const modeOk = item.mode === currentMode;
            const catOk = currentCat === 'all' || item.category === currentCat;
            const queryOk =
              !searchVal ||
              item.title.toLowerCase().includes(searchVal) ||
              item.location.toLowerCase().includes(searchVal) ||
              item.id.toLowerCase().includes(searchVal);
            return modeOk && catOk && queryOk;
          });

          return [...customMatches, ...baseList];
        };

        // Include saved user-posted listings in Saved view
        const origRenderSaved = window.BhumiApp.renderSavedView.bind(window.BhumiApp);
        window.BhumiApp.renderSavedView = () => {
          const savedIds = JSON.parse(localStorage.getItem('bhumigo_saved_ids') || '[]');
          const customSaved = this.getUserListings().filter((p) => savedIds.includes(p.id));
          if (customSaved.length === 0) {
            origRenderSaved();
            return;
          }
          origRenderSaved();
          const container = document.getElementById('savedListingsContainer');
          if (container) {
            const customHTML = customSaved
              .map((item) => window.BhumiApp.buildPropertyCardHTML(item, true))
              .join('');
            if (container.querySelector('.empty-state-card')) {
              container.innerHTML = customHTML;
            } else {
              container.insertAdjacentHTML('afterbegin', customHTML);
            }
          }
        };

        // Trigger initial re-render so previously posted listings appear immediately
        window.BhumiApp.renderListings();
      }

      // 2. Hook into Batch 2 Auth & My Listings Dashboard
      if (window.BhumiAuth) {
        const origSync = window.BhumiAuth.syncUIState.bind(window.BhumiAuth);
        window.BhumiAuth.syncUIState = () => {
          origSync();
          this.updateOwnerListingsCountUI();
          if (openAfterAuthPending && window.BhumiAuth.getCurrentUser()) {
            openAfterAuthPending = false;
            setTimeout(() => this.openStage(), 260);
          }
        };

        const origRenderOwner = window.BhumiAuth.renderAfterSavedOrListings.bind(window.BhumiAuth);
        window.BhumiAuth.renderAfterSavedOrListings = () => {
          const activeSub = document.querySelector('.segment-btn.active')?.dataset.sub || 'mylistings';
          if (activeSub === 'saved') {
            origRenderOwner();
            return;
          }
          this.renderMyListingsTab();
        };

        this.updateOwnerListingsCountUI();
      }
    },

    launchWizard() {
      const user = window.BhumiAuth ? window.BhumiAuth.getCurrentUser() : null;
      if (!user) {
        openAfterAuthPending = true;
        window.BhumiApp.showToast('Property post karne ke liye pehle Naam & Number daalein');
        if (window.BhumiAuth) window.BhumiAuth.openAuthModal();
        return;
      }
      this.openStage();
    },

    openStage(fromHistory = false) {
      currentStep = 1;
      draft = getFreshDraft();
      const stage = document.getElementById('postWizardStage');
      if (!stage) return;

      this.renderStep();
      stage.classList.add('open');
      stage.setAttribute('aria-hidden', 'false');

      if (!fromHistory) {
        try {
          window.history.pushState({ bhumiPostWizard: true }, 'Post Property Free', '?post=new');
        } catch (e) {}
      }
    },

    closeStage(fromPopState = false) {
      const stage = document.getElementById('postWizardStage');
      if (stage) {
        stage.classList.remove('open');
        stage.setAttribute('aria-hidden', 'true');
      }
      if (!fromPopState && window.location.search.includes('post=new')) {
        try {
          window.history.pushState({}, 'Bhumi-Go', window.location.pathname);
        } catch (e) {}
      }
    },

    handleHeaderBack() {
      if (currentStep > 1 && currentStep <= 3) {
        currentStep -= 1;
        this.renderStep();
      } else {
        this.closeStage();
      }
    },

    bindBrowserHistory() {
      window.addEventListener('popstate', (event) => {
        if (event.state && event.state.bhumiPostWizard) {
          this.openStage(true);
        } else {
          const stage = document.getElementById('postWizardStage');
          if (stage && stage.classList.contains('open')) {
            this.closeStage(true);
          }
        }
      });
    },

    /**
     * Renders Current Step (1, 2, 3, or 4 = Published Success Screen)
     */
    renderStep() {
      const body = document.getElementById('wizardBodyContainer');
      const footer = document.getElementById('wizardFooterBar');
      const sub = document.getElementById('wizardStepSubtitle');
      const badge = document.getElementById('wizardStepBadge');
      const fill = document.getElementById('wizardProgressFill');
      const backBtn = document.getElementById('wizardHeaderBackBtn');

      if (!body || !footer) return;
      body.scrollTop = 0;

      if (backBtn) {
        backBtn.innerHTML =
          currentStep > 1 && currentStep <= 3
            ? `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><line x1="19" y1="12" x2="5" y2="12"/><polyline points="12 19 5 12 12 5"/></svg>`
            : `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>`;
      }

      if (currentStep === 1) {
        if (sub) sub.textContent = 'Step 1 of 3 • Type, Category & Location';
        if (badge) badge.textContent = '1 / 3';
        if (fill) fill.style.width = '33.33%';
        body.innerHTML = this.buildStep1HTML();
        footer.innerHTML = `
          <button type="button" class="wiz-next-btn" onclick="BhumiPostWizard.nextFromStep1()">
            Next: Price &amp; Area Size →
          </button>
        `;
      } else if (currentStep === 2) {
        if (sub) sub.textContent = 'Step 2 of 3 • Price, Kattha/Sq.Ft & Rules';
        if (badge) badge.textContent = '2 / 3';
        if (fill) fill.style.width = '66.66%';
        body.innerHTML = this.buildStep2HTML();
        this.updateLivePriceBadge();
        this.updateLiveSqFtConversion();
        footer.innerHTML = `
          <button type="button" class="wiz-prev-btn" onclick="BhumiPostWizard.goToStep(1)">← Back</button>
          <button type="button" class="wiz-next-btn" onclick="BhumiPostWizard.nextFromStep2()">
            Next: Photos &amp; Publish →
          </button>
        `;
      } else if (currentStep === 3) {
        if (sub) sub.textContent = 'Step 3 of 3 • Photos & Direct Owner Publish';
        if (badge) badge.textContent = '3 / 3';
        if (fill) fill.style.width = '100%';
        body.innerHTML = this.buildStep3HTML();
        footer.innerHTML = `
          <button type="button" class="wiz-prev-btn" onclick="BhumiPostWizard.goToStep(2)">← Back</button>
          <button type="button" class="wiz-next-btn" onclick="BhumiPostWizard.publishProperty()">
            ✓ Publish Property Free
          </button>
        `;
      }
    },

    goToStep(step) {
      currentStep = step;
      this.renderStep();
    },

    /* ======================================================================
       STEP 1 HTML & LOGIC
       ====================================================================== */
    buildStep1HTML() {
      const categories = [
        { id: 'all', label: '🏠 House / Villa' },
        { id: 'apartment', label: '🏢 Flat / Apt' },
        { id: 'room', label: '🛏️ Room / PG' },
        { id: 'plot', label: '🗺️ Plot / Land' },
        { id: 'commercial', label: '🏪 Shop / Office' }
      ];

      const titleSuggestions =
        draft.category === 'plot'
          ? ['East-Facing Residential Plot', 'Corner Plot on 20ft Road', 'Commercial Main Road Land']
          : draft.category === 'room'
          ? ['Single Room PG with Wi-Fi', '2-Bed Student Room Near Coaching', 'Independent Room + Kitchen']
          : draft.category === 'commercial'
          ? ['Ground Floor Main Road Shop', 'Commercial Office Space', 'Showroom / Clinic Space']
          : ['2BHK Independent Floor', '3BHK Spacious Family Flat', '1BHK Newly Built House'];

      const areaSuggestions = ['Boring Road, Patna', 'Kankarbagh, Patna', 'Rajendra Nagar, Patna', 'Bailey Road, Danapur', 'Kumhrar, Patna'];

      return `
        <div class="wizard-step-card">
          <div class="wizard-sec-title">1. Aap Kya Karna Chahte Hain?</div>
          <div class="wizard-mode-grid">
            <button type="button" class="wiz-mode-card ${draft.mode === 'rent' ? 'active' : ''}" onclick="BhumiPostWizard.setDraftMode('rent')">
              <span class="wiz-mode-icon">🔑</span>
              <strong>Give on Rent</strong>
              <span>Kiraye par room/ghar</span>
            </button>
            <button type="button" class="wiz-mode-card ${draft.mode === 'buy' ? 'active' : ''}" onclick="BhumiPostWizard.setDraftMode('buy')">
              <span class="wiz-mode-icon">🏡</span>
              <strong>Sell Property</strong>
              <span>Plot, makan ya flat bechein</span>
            </button>
          </div>
        </div>

        <div class="wizard-step-card">
          <div class="wizard-sec-title">2. Property Category Chunein</div>
          <div class="wiz-cat-grid">
            ${categories
              .map(
                (c) => `
              <button type="button" class="wiz-cat-chip ${draft.category === c.id ? 'active' : ''}" onclick="BhumiPostWizard.setDraftCategory('${c.id}')">
                ${c.label}
              </button>
            `
              )
              .join('')}
          </div>
        </div>

        <div class="wizard-step-card">
          <div class="wizard-sec-title">3. Property Title &amp; Exact Area</div>
          <div class="auth-form-group">
            <label class="auth-field-label" for="wizTitleInput">Listing Headline (1-tap suggestion bhi chun sakte hain)</label>
            <div class="auth-input-box">
              <input
                type="text"
                id="wizTitleInput"
                class="auth-text-input"
                placeholder="e.g. 2BHK Independent Floor with Balcony"
                value="${window.BhumiSecurity.sanitize(draft.title)}"
                maxlength="75"
                oninput="BhumiPostWizard.updateDraftField('title', this.value)"
              />
            </div>
            <div class="quick-suggest-strip">
              ${titleSuggestions
                .map(
                  (t) => `<button type="button" class="suggest-pill-btn" onclick="BhumiPostWizard.applyTitleSuggestion('${t}')">+ ${t}</button>`
                )
                .join('')}
            </div>
          </div>

          <div class="auth-form-group" style="margin-bottom:0;">
            <label class="auth-field-label" for="wizLocationInput">Colony / Mohalla &amp; City</label>
            <div class="auth-input-box">
              <input
                type="text"
                id="wizLocationInput"
                class="auth-text-input"
                placeholder="e.g. Boring Road, Patna"
                value="${window.BhumiSecurity.sanitize(draft.location)}"
                maxlength="65"
                oninput="BhumiPostWizard.updateDraftField('location', this.value)"
              />
            </div>
            <div class="quick-suggest-strip">
              ${areaSuggestions
                .map(
                  (loc) => `<button type="button" class="suggest-pill-btn" onclick="BhumiPostWizard.applyLocationSuggestion('${loc}')">📍 ${loc}</button>`
                )
                .join('')}
            </div>
          </div>
        </div>
      `;
    },

    setDraftMode(mode) {
      draft.mode = mode;
      draft.depositText = mode === 'rent' ? '1 Month Rent' : 'Direct Registry';
      this.renderStep();
    },

    setDraftCategory(cat) {
      draft.category = cat;
      if (cat === 'plot') {
        draft.mode = 'buy';
        draft.areaUnit = 'kattha';
        draft.config = 'East Facing';
        draft.baths = '20ft Road';
        draft.furnishing = 'Boundary Done';
        draft.preferredTenant = 'Direct Buyer';
      } else if (cat === 'room') {
        draft.config = '1 Room';
        draft.preferredTenant = 'Students / Bachelors';
      } else if (cat === 'commercial') {
        draft.config = 'Main Road';
        draft.preferredTenant = 'Shop / Office';
      } else {
        draft.config = '2BHK';
        draft.preferredTenant = 'Family / Working';
      }
      this.renderStep();
    },

    updateDraftField(key, val) {
      draft[key] = val;
    },

    applyTitleSuggestion(text) {
      draft.title = text;
      const el = document.getElementById('wizTitleInput');
      if (el) el.value = text;
    },

    applyLocationSuggestion(loc) {
      draft.location = loc;
      const el = document.getElementById('wizLocationInput');
      if (el) el.value = loc;
    },

    nextFromStep1() {
      const cleanTitle = window.BhumiSecurity.sanitize(draft.title);
      const cleanLoc = window.BhumiSecurity.sanitize(draft.location);
      if (cleanTitle.length < 4) {
        window.BhumiApp.showToast('Kripya property ka title likhein (min 4 letters)');
        return;
      }
      if (cleanLoc.length < 3) {
        window.BhumiApp.showToast('Kripya mohalla aur city ka naam daalein');
        return;
      }
      draft.title = cleanTitle;
      draft.location = cleanLoc;
      this.goToStep(2);
    },

    /* ======================================================================
       STEP 2 HTML & LOGIC (PRICE & INDIAN UNITS: KATTHA, BIGHA, GAJ, SQ.FT)
       ====================================================================== */
    buildStep2HTML() {
      const isRent = draft.mode === 'rent';
      const isPlot = draft.category === 'plot';

      const configOptions = isPlot
        ? ['East Facing', 'North Facing', 'West Facing', 'Corner Plot']
        : draft.category === 'room'
        ? ['1 Room', '2-Bed Shared', '1RK Studio', '2 Rooms']
        : draft.category === 'commercial'
        ? ['Main Road', 'Corner Shop', '1st Floor Office', 'Godown']
        : ['1BHK', '2BHK', '3BHK', '4BHK+'];

      const tenantOptions = isPlot
        ? ['Direct Buyer', 'Bank Loan Ready', 'Immediate Registry']
        : ['Family / Working', 'Family Only', 'Students / Bachelors', 'Girls PG', 'Boys PG'];

      return `
        <div class="wizard-step-card">
          <div class="wizard-sec-title">
            <span>1. ${isRent ? 'Monthly Rent (₹)' : 'Total Sale Price (₹)'}</span>
            <span class="live-price-preview-tag" id="wizLivePriceTag">₹0</span>
          </div>

          <div class="auth-form-group">
            <div class="auth-input-box">
              <span class="country-prefix-tag">₹</span>
              <input
                type="number"
                id="wizPriceInput"
                class="auth-text-input"
                placeholder="${isRent ? 'e.g. 12000' : 'e.g. 3500000'}"
                value="${draft.priceRaw}"
                min="500"
                inputmode="numeric"
                oninput="BhumiPostWizard.handlePriceChange(this.value)"
              />
            </div>
          </div>

          <div class="auth-form-group" style="margin-bottom:0;">
            <label class="auth-field-label" for="wizDepositInput">${isRent ? 'Security Deposit / Advance' : 'Registry & Mutation Status'}</label>
            <div class="auth-input-box">
              <input
                type="text"
                id="wizDepositInput"
                class="auth-text-input"
                value="${window.BhumiSecurity.sanitize(draft.depositText)}"
                placeholder="${isRent ? 'e.g. 1 Month Rent' : 'e.g. Clear Dakhil-Kharij'}"
                oninput="BhumiPostWizard.updateDraftField('depositText', this.value)"
              />
            </div>
          </div>
        </div>

        <div class="wizard-step-card">
          <div class="wizard-sec-title">
            <span>2. Total Area (Indian Local Units)</span>
          </div>
          <div class="indian-unit-row">
            <input
              type="number"
              id="wizAreaValInput"
              class="tool-number-input"
              placeholder="${isPlot ? 'e.g. 2' : 'e.g. 1150'}"
              value="${draft.areaVal}"
              step="any"
              min="1"
              oninput="BhumiPostWizard.handleAreaChange()"
            />
            <select id="wizAreaUnitSelect" class="tool-select" onchange="BhumiPostWizard.handleAreaChange()">
              <option value="sqft" ${draft.areaUnit === 'sqft' ? 'selected' : ''}>Sq.Ft (Square Feet)</option>
              <option value="kattha" ${draft.areaUnit === 'kattha' ? 'selected' : ''}>Kattha (Bihar/UP)</option>
              <option value="dhur" ${draft.areaUnit === 'dhur' ? 'selected' : ''}>Dhur</option>
              <option value="bigha" ${draft.areaUnit === 'bigha' ? 'selected' : ''}>Bigha</option>
              <option value="gaj" ${draft.areaUnit === 'gaj' ? 'selected' : ''}>Gaj / Sq.Yard</option>
            </select>
          </div>
          <div class="sqft-live-conversion" id="wizSqftConversionBar">
            <span>Equivalent Area:</span>
            <strong id="wizSqftResultText">0 sq.ft</strong>
          </div>
        </div>

        <div class="wizard-step-card">
          <div class="wizard-sec-title">3. ${isPlot ? 'Plot Facing & Buyer Type' : 'Configuration & Tenant Preference'}</div>
          <div class="config-pill-grid" style="margin-bottom:12px;">
            ${configOptions
              .map(
                (opt) => `
              <button type="button" class="wiz-option-pill ${draft.config === opt ? 'active' : ''}" onclick="BhumiPostWizard.selectConfigOption('${opt}')">
                ${opt}
              </button>
            `
              )
              .join('')}
          </div>

          <label class="auth-field-label">${isPlot ? 'Registry / Payment' : 'Preferred Tenant'}</label>
          <div class="config-pill-grid">
            ${tenantOptions
              .map(
                (tOpt) => `
              <button type="button" class="wiz-option-pill ${draft.preferredTenant === tOpt ? 'active' : ''}" onclick="BhumiPostWizard.selectTenantOption('${tOpt}')">
                ${tOpt}
              </button>
            `
              )
              .join('')}
          </div>
        </div>
      `;
    },

    handlePriceChange(val) {
      draft.priceRaw = val;
      this.updateLivePriceBadge();
    },

    formatIndianPrice(num, mode) {
      const n = Number(num) || 0;
      if (n <= 0) return { text: '₹0', unit: mode === 'rent' ? '/month' : '' };
      if (n >= 10000000) {
        return { text: `₹${(n / 10000000).toFixed(2).replace(/\.?0+$/, '')} Cr`, unit: '' };
      }
      if (n >= 100000) {
        return { text: `₹${(n / 100000).toFixed(2).replace(/\.?0+$/, '')} Lakh`, unit: '' };
      }
      return {
        text: `₹${Math.round(n).toLocaleString('en-IN')}`,
        unit: mode === 'rent' ? '/month' : ''
      };
    },

    updateLivePriceBadge() {
      const badge = document.getElementById('wizLivePriceTag');
      if (!badge) return;
      const formatted = this.formatIndianPrice(draft.priceRaw, draft.mode);
      badge.textContent = `${formatted.text}${formatted.unit}`;
    },

    handleAreaChange() {
      const valEl = document.getElementById('wizAreaValInput');
      const unitEl = document.getElementById('wizAreaUnitSelect');
      draft.areaVal = valEl ? valEl.value : '';
      draft.areaUnit = unitEl ? unitEl.value : 'sqft';
      this.updateLiveSqFtConversion();
    },

    updateLiveSqFtConversion() {
      const out = document.getElementById('wizSqftResultText');
      if (!out) return;
      const v = parseFloat(draft.areaVal) || 0;
      const sqFt = Math.round(v * (UNIT_TO_SQFT[draft.areaUnit] || 1));
      out.textContent = `${sqFt.toLocaleString('en-IN')} sq.ft`;
    },

    selectConfigOption(opt) {
      draft.config = opt;
      this.renderStep();
    },

    selectTenantOption(opt) {
      draft.preferredTenant = opt;
      this.renderStep();
    },

    nextFromStep2() {
      const priceNum = parseFloat(draft.priceRaw) || 0;
      const areaNum = parseFloat(draft.areaVal) || 0;
      if (priceNum < 500) {
        window.BhumiApp.showToast('Kripya sahi kiraya ya price daalein');
        return;
      }
      if (areaNum <= 0) {
        window.BhumiApp.showToast('Kripya area size daalein (Sq.Ft ya Kattha)');
        return;
      }
      this.goToStep(3);
    },

    /* ======================================================================
       STEP 3 HTML & LOGIC (AUTO-COMPRESSED PHOTOS, AMENITIES & PUBLISH)
       ====================================================================== */
    buildStep3HTML() {
      const thumbsHTML = draft.photos
        .map(
          (src, idx) => `
          <div class="thumb-preview-box">
            <img src="${src}" alt="Upload ${idx + 1}" />
            <button type="button" class="thumb-remove-btn" onclick="BhumiPostWizard.removePhoto(${idx})">×</button>
            ${idx === 0 ? '<span class="thumb-cover-tag">COVER</span>' : ''}
          </div>
        `
        )
        .join('');

      return `
        <div class="wizard-step-card">
          <div class="wizard-sec-title">
            <span>1. Property Photos (Max 4)</span>
            <span class="subpage-badge">Auto 60fps Compress</span>
          </div>

          <label class="photo-upload-dropzone" for="wizPhotoFileInput">
            <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="#1B5E3A" stroke-width="2" stroke-linecap="round">
              <rect x="3" y="3" width="18" height="18" rx="2" ry="2"></rect>
              <circle cx="8.5" cy="8.5" r="1.5"></circle>
              <polyline points="21 15 16 10 5 21"></polyline>
            </svg>
            <strong>+ Tap to Add Photos from Camera / Gallery</strong>
            <span>JPG, PNG, WebP • Auto-compressed &amp; GPS privacy cleaned</span>
          </label>
          <input
            type="file"
            id="wizPhotoFileInput"
            accept="image/jpeg,image/png,image/webp"
            multiple
            class="hidden"
            onchange="BhumiPostWizard.handlePhotoFiles(this.files)"
          />

          ${draft.photos.length > 0 ? `<div class="uploaded-thumbs-grid">${thumbsHTML}</div>` : ''}
        </div>

        <div class="wizard-step-card">
          <div class="wizard-sec-title">2. Facilities &amp; Highlights</div>
          <div class="config-pill-grid">
            ${AMENITIES_OPTIONS.map((am) => {
              const active = draft.amenities.includes(am);
              return `
                <button type="button" class="wiz-option-pill ${active ? 'active' : ''}" onclick="BhumiPostWizard.toggleAmenity('${am}')">
                  ${active ? '✓ ' : '+ '}${am}
                </button>
              `;
            }).join('')}
          </div>
        </div>

        <div class="wizard-step-card">
          <div class="wizard-sec-title">3. Landmark &amp; Owner Note (Optional)</div>
          <div class="auth-form-group">
            <label class="auth-field-label" for="wizLandmarkInput">Nearest Station / Main Chowk / College</label>
            <div class="auth-input-box">
              <input
                type="text"
                id="wizLandmarkInput"
                class="auth-text-input"
                placeholder="e.g. Boring Road Chauraha (400m)"
                value="${window.BhumiSecurity.sanitize(draft.landmarkName)}"
                oninput="BhumiPostWizard.updateDraftField('landmarkName', this.value)"
              />
            </div>
          </div>

          <div class="auth-form-group" style="margin-bottom:0;">
            <label class="auth-field-label" for="wizDescInput">Extra Details (Rules, Timing, Facing)</label>
            <textarea
              id="wizDescInput"
              class="wiz-textarea"
              placeholder="Ghar ya plot ke baare mein zaroori jankari likhein..."
              maxlength="400"
              oninput="BhumiPostWizard.updateDraftField('description', this.value)"
            >${window.BhumiSecurity.sanitize(draft.description)}</textarea>
          </div>
        </div>

        <label class="dpdp-consent-row" for="ownerZeroBrokerCheck">
          <input type="checkbox" id="ownerZeroBrokerCheck" checked />
          <span class="dpdp-consent-text">
            <strong>Direct Owner Guarantee:</strong> Main is property ka malik hoon aur tenant/buyer se koi brokerage commission nahi lunga.
          </span>
        </label>
      `;
    },

    async handlePhotoFiles(fileList) {
      if (!fileList || fileList.length === 0) return;
      const remainingSlots = 4 - draft.photos.length;
      if (remainingSlots <= 0) {
        window.BhumiApp.showToast('Maximum 4 photos allowed');
        return;
      }

      const filesToProcess = Array.from(fileList).slice(0, remainingSlots);
      window.BhumiApp.showToast('Compressing photos for fast loading...');

      for (const file of filesToProcess) {
        // Video 2 Security Check: Strict MIME type validation
        if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
          window.BhumiApp.showToast('Sirf JPG, PNG ya WebP image allowed hai');
          continue;
        }
        try {
          const compressedDataUrl = await this.compressImageViaCanvas(file, 900, 0.76);
          draft.photos.push(compressedDataUrl);
        } catch (err) {
          window.BhumiApp.showToast('Photo process nahi ho payi, doosri try karein');
        }
      }

      this.renderStep();
    },

    /**
     * Compresses large camera photos via offscreen Canvas & strips EXIF/GPS metadata
     */
    compressImageViaCanvas(file, maxWidth = 900, quality = 0.76) {
      return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = (e) => {
          const img = new Image();
          img.onload = () => {
            let width = img.width;
            let height = img.height;
            if (width > maxWidth) {
              height = Math.round((height * maxWidth) / width);
              width = maxWidth;
            }
            const canvas = document.createElement('canvas');
            canvas.width = width;
            canvas.height = height;
            const ctx = canvas.getContext('2d');
            ctx.drawImage(img, 0, 0, width, height);
            resolve(canvas.toDataURL('image/jpeg', quality));
          };
          img.onerror = reject;
          img.src = e.target.result;
        };
        reader.onerror = reject;
        reader.readAsDataURL(file);
      });
    },

    removePhoto(index) {
      draft.photos.splice(index, 1);
      this.renderStep();
    },

    toggleAmenity(amenity) {
      const idx = draft.amenities.indexOf(amenity);
      if (idx === -1) {
        draft.amenities.push(amenity);
      } else {
        draft.amenities.splice(idx, 1);
      }
      this.renderStep();
    },

    /**
     * Publishes Property Live across Home Feed, My Listings & Detail View
     */
    publishProperty() {
      const user = window.BhumiAuth ? window.BhumiAuth.getCurrentUser() : null;
      if (!user) {
        window.BhumiAuth.openAuthModal();
        return;
      }

      const guaranteeChecked = document.getElementById('ownerZeroBrokerCheck')?.checked;
      if (!guaranteeChecked) {
        window.BhumiApp.showToast('Kripya Direct Owner Guarantee par tick karein');
        return;
      }

      // Rate limiter check (Video 2 security)
      if (!window.BhumiSecurity.checkRateLimit('publish_property', 4, 60000)) {
        window.BhumiApp.showToast('Thoda ruk kar nayi property post karein');
        return;
      }

      const priceNum = parseFloat(draft.priceRaw) || 0;
      const formattedPrice = this.formatIndianPrice(priceNum, draft.mode);
      const areaNum = parseFloat(draft.areaVal) || 0;
      const totalSqFt = Math.round(areaNum * (UNIT_TO_SQFT[draft.areaUnit] || 1));

      const unitLabelMap = {
        sqft: `${totalSqFt.toLocaleString('en-IN')} sq.ft`,
        kattha: `${areaNum} Kattha (${totalSqFt.toLocaleString('en-IN')} sq.ft)`,
        dhur: `${areaNum} Dhur (${totalSqFt.toLocaleString('en-IN')} sq.ft)`,
        bigha: `${areaNum} Bigha`,
        gaj: `${areaNum} Gaj (${totalSqFt.toLocaleString('en-IN')} sq.ft)`
      };

      const fallbackImg = CATEGORY_FALLBACK_IMAGES[draft.category] || CATEGORY_FALLBACK_IMAGES.all;
      const finalPhotos = draft.photos.length > 0 ? [...draft.photos] : [fallbackImg];

      const newId = `BG-${Math.floor(200 + Math.random() * 799)}`;
      const cleanDesc =
        window.BhumiSecurity.sanitize(draft.description) ||
        `Direct owner ${draft.mode === 'rent' ? 'rental' : 'sale'} listing at ${draft.location}. Verified 0% brokerage property on Bhumi-Go.`;

      const newProperty = {
        id: newId,
        ownerId: user.uid,
        ownerName: user.name,
        ownerMobile: user.mobile,
        title: window.BhumiSecurity.sanitize(draft.title),
        category: draft.category,
        mode: draft.mode,
        priceText: formattedPrice.text,
        priceUnit: formattedPrice.unit,
        priceValue: priceNum,
        depositText: window.BhumiSecurity.sanitize(draft.depositText) || 'Direct Term',
        maintenanceText: '0% Brokerage',
        availableFrom: 'Immediate',
        furnishing: draft.furnishing,
        floorInfo: draft.category === 'plot' ? 'Wide Road Access' : 'Ground / 1st Floor',
        preferredTenant: draft.preferredTenant,
        statusLabel: draft.mode === 'rent' ? 'For Rent' : 'For Sale',
        location: window.BhumiSecurity.sanitize(draft.location),
        beds: draft.config,
        area: unitLabelMap[draft.areaUnit] || `${totalSqFt} sq.ft`,
        baths: draft.category === 'plot' ? 'Registry Ready' : 'Attached Bath',
        isNew: true,
        featured: true,
        image: finalPhotos[0],
        photos: finalPhotos,
        amenities: draft.amenities.length ? draft.amenities : ['Direct Owner', '0% Brokerage'],
        landmarks: draft.landmarkName
          ? [{ name: window.BhumiSecurity.sanitize(draft.landmarkName), dist: 'Nearby' }]
          : [{ name: window.BhumiSecurity.sanitize(draft.location), dist: 'Prime Location' }],
        description: cleanDesc,
        createdAt: new Date().toISOString(),
        viewsCount: 1
      };

      const existing = this.getUserListings();
      existing.unshift(newProperty);
      this.saveUserListings(existing);

      // Refresh Home Feed, Saved/My Listings & Profile Stats
      if (window.BhumiApp) {
        window.BhumiApp.selectMode(newProperty.mode);
        window.BhumiApp.renderListings();
      }
      this.updateOwnerListingsCountUI();
      if (window.BhumiAuth) {
        window.BhumiAuth.renderProfileTab();
      }

      // Show Celebration Screen inside Wizard
      currentStep = 4;
      this.renderPublishSuccess(newProperty);
      window.BhumiApp.showToast('🎉 Property Live on Bhumi-Go!');
    },

    renderPublishSuccess(prop) {
      const body = document.getElementById('wizardBodyContainer');
      const footer = document.getElementById('wizardFooterBar');
      const sub = document.getElementById('wizardStepSubtitle');
      const badge = document.getElementById('wizardStepBadge');

      if (sub) sub.textContent = 'Published Live • 0% Brokerage';
      if (badge) badge.textContent = 'LIVE ✓';

      if (body) {
        body.innerHTML = `
          <div class="publish-success-card">
            <div class="success-check-ring">✓</div>
            <h3>Aapki Property Live Ho Gayi Hai!</h3>
            <p>
              <strong>${window.BhumiSecurity.sanitize(prop.title)}</strong> (${prop.id}) ab Bhumi-Go ke Home Feed aur Search mein sabhi tenants/buyers ko dikh rahi hai.
            </p>
            <div class="success-actions-stack">
              <button type="button" class="promo-cta-btn full-w" onclick="BhumiPostWizard.viewLiveListing('${prop.id}')">
                View Live Property Page →
              </button>
              <button type="button" class="wiz-prev-btn" style="width:100%;" onclick="BhumiPostWizard.openQrPosterForListing()">
                🖨️ Create Gate "TO-LET" QR Poster
              </button>
              <button type="button" class="see-all-green-link" style="margin-top:4px;" onclick="BhumiPostWizard.closeStage()">
                Back to Home Screen
              </button>
            </div>
          </div>
        `;
      }

      if (footer) {
        footer.innerHTML = `
          <button type="button" class="wiz-next-btn" onclick="BhumiPostWizard.closeStage()">
            Done • Go to Home
          </button>
        `;
      }
    },

    viewLiveListing(id) {
      this.closeStage();
      if (window.BhumiPropertyDetail) {
        window.BhumiPropertyDetail.open(id);
      }
    },

    openQrPosterForListing() {
      this.closeStage();
      if (window.BhumiFeaturesHub) {
        window.BhumiFeaturesHub.openTool('qr-tolet');
      }
    },

    /* ======================================================================
       MY LISTINGS TAB & PROFILE STATS UPDATER
       ====================================================================== */
    updateOwnerListingsCountUI() {
      const user = window.BhumiAuth ? window.BhumiAuth.getCurrentUser() : null;
      if (!user) return;

      const myProps = this.getUserListings().filter((p) => p.ownerId === user.uid);
      const segBtn = document.querySelector('.segment-btn[data-sub="mylistings"]');
      if (segBtn) {
        segBtn.textContent = `My Listings (${myProps.length})`;
      }

      const firstStatNum = document.querySelector('#profileViewContainer .p-stat-card .p-stat-num');
      if (firstStatNum) {
        firstStatNum.textContent = String(myProps.length);
      }
    },

    renderMyListingsTab() {
      const user = window.BhumiAuth ? window.BhumiAuth.getCurrentUser() : null;
      const container = document.getElementById('savedListingsContainer');
      const badge = document.getElementById('savedTotalBadge');
      if (!container) return;

      const myProps = user ? this.getUserListings().filter((p) => p.ownerId === user.uid) : [];
      if (badge) badge.textContent = `${myProps.length} Active`;

      if (myProps.length === 0) {
        container.innerHTML = `
          <div class="empty-state-card">
            <div class="empty-icon-circle">+</div>
            <h3>No Properties Listed Yet</h3>
            <p>Apna room, flat, makan, dukan ya plot free mein list karein aur seedha tenants/buyers se calls paayein.</p>
            <button type="button" class="promo-cta-btn" onclick="BhumiPostWizard.launchWizard()">+ Post Your First Property</button>
          </div>
        `;
        return;
      }

      container.innerHTML = myProps
        .map((item) => window.BhumiApp.buildPropertyCardHTML(item, true))
        .join('');
    }
  };

  window.BhumiPostWizard = BhumiPostWizard;
  document.addEventListener('DOMContentLoaded', () => BhumiPostWizard.init());
})(window);
