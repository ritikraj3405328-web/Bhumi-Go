/**
 * ============================================================================
 * BHUMI-GO 3-STEP QUICK POST PROPERTY WIZARD (BATCH 5 — UNCUT)
 * - Hooks into Top-Right '+' Button, Desktop Sidebar CTA & Home Promo Banner
 * - Enforces Google Direct Login via BhumiCloud.requireAuthThen()
 * - Step 1: Rent vs Sale, 5 Categories, Smart Title/Locality Suggestions & Owner Mobile
 * - Step 2: Indian Price Formatter (₹/mo & ₹ Lakh/Cr) + Local Area Units (Kattha/Dhur/Bigha/Gaj/Sq.Ft)
 * - Step 3: Multi-Photo WebP Auto-Compressor (<= 85KB/photo to keep Firestore doc < 450KB),
 *   Amenities, Landmark, Description & Direct Firestore Cloud Write (Zero localStorage)
 * - Supports Editing Existing Owner Listings via BhumiPostWizard.openForEdit(propId)
 * ============================================================================
 */

(function (window) {
  'use strict';

  const UNIT_TO_SQFT = {
    sqft: 1,
    kattha: 1361.25,
    dhur: 68.0625,
    bigha: 27225,
    gaj: 9
  };

  const AMENITY_CHOICES = [
    '24x7 Water Supply',
    'Separate Sub-Meter',
    'Bike / Car Parking',
    'High-Speed Wi-Fi',
    'Inverter Backup',
    'Vastu Compliant',
    '20ft Pitch Road',
    'Main Road Frontage'
  ];

  let currentStep = 1; // 1 | 2 | 3 | 4 (4 = Published Success Screen)
  let editingPropertyId = null;
  let isPublishing = false;
  let draft = null;

  function createEmptyDraft(user) {
    return {
      mode: 'rent',
      category: 'all',
      title: '',
      location: '',
      ownerMobile: user && user.mobile ? user.mobile : '',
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
      photos: [] // Array of lightweight WebP data URIs (<= 85KB each)
    };
  }

  const BhumiPostWizard = {
    init() {
      this.bindRouterEvents();
    },

    bindRouterEvents() {
      if (!window.BhumiRouter) return;
      window.BhumiRouter.onOverlayChange((action, overlayName, payload) => {
        if (overlayName !== 'wizard') return;
        if (action === 'open') {
          if (payload && payload.editId) {
            this.prepareEditDraft(payload.editId);
          } else if (!draft) {
            const user = window.BhumiCloud ? window.BhumiCloud.getUser() : null;
            draft = createEmptyDraft(user);
            editingPropertyId = null;
            currentStep = 1;
          }
          this.renderCurrentStep();
        }
      });
    },

    /**
     * Launch New Property Wizard (Enforces Google Direct Login First)
     */
    launchNewProperty() {
      if (!window.BhumiCloud) return;
      window.BhumiCloud.requireAuthThen((user) => {
        editingPropertyId = null;
        currentStep = 1;
        draft = createEmptyDraft(user);
        this.renderCurrentStep();
        window.BhumiRouter.openOverlay('wizard', { mode: 'create' });
      });
    },

    /**
     * Launch Wizard in Edit Mode for an Existing Owner Property (Used by Batch 6 Dashboard)
     */
    openForEdit(propId) {
      if (!window.BhumiCloud) return;
      window.BhumiCloud.requireAuthThen((user) => {
        const prop = window.BhumiHomeFeed ? window.BhumiHomeFeed.getPropertyById(propId) : null;
        if (!prop) {
          window.BhumiRouter.showToast('Property nahi mili');
          return;
        }
        if (!BhumiSecurity.canModifyDoc(user, prop)) {
          window.BhumiRouter.showToast('Security Alert: Unauthorized edit blocked');
          return;
        }
        this.prepareEditDraft(propId);
        this.renderCurrentStep();
        window.BhumiRouter.openOverlay('wizard', { editId: propId });
      });
    },

    prepareEditDraft(propId) {
      const user = window.BhumiCloud ? window.BhumiCloud.getUser() : null;
      const prop = window.BhumiHomeFeed ? window.BhumiHomeFeed.getPropertyById(propId) : null;
      if (!prop) return;

      editingPropertyId = prop.id;
      currentStep = 1;
      draft = {
        mode: prop.mode || 'rent',
        category: prop.category || 'all',
        title: prop.title || '',
        location: prop.location || '',
        ownerMobile: prop.ownerMobile || (user ? user.mobile : ''),
        priceRaw: String(prop.priceValue || ''),
        depositText: prop.depositText || '1 Month Rent',
        areaVal: String(prop.areaSqFt || 1000),
        areaUnit: 'sqft',
        config: prop.beds || '2BHK',
        baths: prop.baths || '2 Baths',
        furnishing: prop.furnishing || 'Semi-Furnished',
        floorInfo: prop.floorInfo || '1st Floor',
        preferredTenant: prop.preferredTenant || 'Family / Working',
        landmarkName:
          Array.isArray(prop.landmarks) && prop.landmarks[0] ? prop.landmarks[0].name : '',
        landmarkDist:
          Array.isArray(prop.landmarks) && prop.landmarks[0] ? prop.landmarks[0].dist : '500 m',
        description: prop.description || '',
        amenities: Array.isArray(prop.amenities) ? [...prop.amenities] : ['24x7 Water Supply'],
        photos: Array.isArray(prop.photos) ? [...prop.photos] : []
      };
    },

    handleBackPress() {
      if (currentStep > 1 && currentStep <= 3) {
        currentStep -= 1;
        this.renderCurrentStep();
      } else {
        window.BhumiRouter.closeTopOverlay();
      }
    },

    goToStep(stepNum) {
      currentStep = stepNum;
      this.renderCurrentStep();
    },

    /* ========================================================================
       MAIN STEP RENDERER (STEPS 1, 2, 3 & 4 CELEBRATION)
       ======================================================================== */
    renderCurrentStep() {
      const user = window.BhumiCloud ? window.BhumiCloud.getUser() : null;
      if (!draft) draft = createEmptyDraft(user);

      const headerTitle = document.getElementById('stageWizardHeaderTitle');
      const subtitleEl = document.getElementById('stageWizardStepSubtitle');
      const pillEl = document.getElementById('stageWizardStepPill');
      const progressFill = document.getElementById('stageWizardProgressFill');
      const mount = document.getElementById('stageWizardMount');
      const footerMount = document.getElementById('stageWizardFooterBar');

      if (!mount || !footerMount) return;
      mount.scrollTop = 0;

      if (headerTitle) {
        headerTitle.textContent = editingPropertyId
          ? `Edit Property (${editingPropertyId})`
          : 'Post Property Free (0% Brokerage)';
      }

      if (currentStep === 1) {
        if (subtitleEl) subtitleEl.textContent = 'Step 1 of 3 • Type, Category & Location';
        if (pillEl) pillEl.textContent = '1 / 3';
        if (progressFill) progressFill.style.width = '33.33%';

        mount.innerHTML = this.buildStep1Markup();
        footerMount.className = 'wiz-sticky-footer';
        footerMount.innerHTML = `
          <div class="wiz-footer-inner">
            <button type="button" class="wiz-btn-primary" onclick="BhumiPostWizard.validateAndNextStep1()">
              Next: Price &amp; Area Size →
            </button>
          </div>
        `;
      } else if (currentStep === 2) {
        if (subtitleEl) subtitleEl.textContent = 'Step 2 of 3 • Price, Kattha/Sq.Ft & Rules';
        if (pillEl) pillEl.textContent = '2 / 3';
        if (progressFill) progressFill.style.width = '66.66%';

        mount.innerHTML = this.buildStep2Markup();
        this.syncLivePriceBadge();
        this.syncLiveAreaConversion();

        footerMount.className = 'wiz-sticky-footer';
        footerMount.innerHTML = `
          <div class="wiz-footer-inner">
            <button type="button" class="wiz-btn-secondary" onclick="BhumiPostWizard.goToStep(1)">← Back</button>
            <button type="button" class="wiz-btn-primary" onclick="BhumiPostWizard.validateAndNextStep2()">
              Next: Photos &amp; Publish →
            </button>
          </div>
        `;
      } else if (currentStep === 3) {
        if (subtitleEl) subtitleEl.textContent = 'Step 3 of 3 • Photos & Direct Cloud Publish';
        if (pillEl) pillEl.textContent = '3 / 3';
        if (progressFill) progressFill.style.width = '100%';

        mount.innerHTML = this.buildStep3Markup();

        footerMount.className = 'wiz-sticky-footer';
        footerMount.innerHTML = `
          <div class="wiz-footer-inner">
            <button type="button" class="wiz-btn-secondary" onclick="BhumiPostWizard.goToStep(2)">← Back</button>
            <button type="button" class="wiz-btn-primary" id="wizPublishSubmitBtn" onclick="BhumiPostWizard.publishToFirestore()">
              ${editingPropertyId ? '✓ Save Updated Property' : '✓ Publish Property Free'}
            </button>
          </div>
        `;
      }
    },

    /* ========================================================================
       STEP 1: RENT VS SALE + 5 CATEGORIES + TITLE + LOCATION + OWNER MOBILE
       ======================================================================== */
    buildStep1Markup() {
      const s = BhumiSecurity.sanitize;

      const categories = [
        { id: 'all', label: '🏠 House / Villa' },
        { id: 'apartment', label: '🏢 Flat / Apt' },
        { id: 'room', label: '🛏️ Room / PG' },
        { id: 'plot', label: '🗺️ Plot / Land' },
        { id: 'commercial', label: '🏪 Shop / Office' }
      ];

      const titlePresets =
        draft.category === 'plot'
          ? ['East-Facing Residential Plot', 'Corner Plot on 20ft Road', 'Commercial Main Road Land']
          : draft.category === 'room'
          ? ['Single Room PG with Wi-Fi', '2-Bed Student Room Near Coaching', 'Independent Room + Kitchen']
          : draft.category === 'commercial'
          ? ['Ground Floor Main Road Shop', 'Commercial Office Space', 'Clinic / Showroom Space']
          : ['2BHK Independent Floor', '3BHK Spacious Family Flat', '1BHK Newly Built House'];

      const localityPresets = [
        'Boring Road, Patna',
        'Kankarbagh, Patna',
        'Rajendra Nagar, Patna',
        'Bailey Road, Danapur',
        'Kumhrar, Patna',
        'Patliputra Colony, Patna'
      ];

      return `
        <div class="wizard-container-shell">
          <div class="wizard-card-panel">
            <div class="wizard-block-header">
              <h3>1. Property Listing Type</h3>
            </div>
            <div class="wizard-deal-grid">
              <button
                type="button"
                class="wiz-deal-card ${draft.mode === 'rent' ? 'active' : ''}"
                onclick="BhumiPostWizard.setDealMode('rent')"
              >
                <span class="wiz-deal-emoji">🔑</span>
                <strong>Give on Rent</strong>
                <span>Kiraye par room, flat ya dukan</span>
              </button>

              <button
                type="button"
                class="wiz-deal-card ${draft.mode === 'buy' ? 'active' : ''}"
                onclick="BhumiPostWizard.setDealMode('buy')"
              >
                <span class="wiz-deal-emoji">🏡</span>
                <strong>Sell Property</strong>
                <span>Plot, makan ya flat bechein</span>
              </button>
            </div>
          </div>

          <div class="wizard-card-panel">
            <div class="wizard-block-header">
              <h3>2. Property Category</h3>
            </div>
            <div class="wiz-category-grid">
              ${categories
                .map(
                  (c) => `
                  <button
                    type="button"
                    class="wiz-cat-btn ${draft.category === c.id ? 'active' : ''}"
                    onclick="BhumiPostWizard.setCategory('${c.id}')"
                  >
                    ${c.label}
                  </button>
                `
                )
                .join('')}
            </div>
          </div>

          <div class="wizard-card-panel">
            <div class="wizard-block-header">
              <h3>3. Headline, Location &amp; Contact Number</h3>
            </div>

            <div class="wiz-field-group">
              <label class="wiz-label" for="wizStep1Title">Property Headline</label>
              <div class="wiz-input-wrap">
                <input
                  type="text"
                  id="wizStep1Title"
                  placeholder="e.g. 2BHK Independent Floor with Balcony"
                  value="${s(draft.title)}"
                  maxlength="75"
                  oninput="BhumiPostWizard.setField('title', this.value)"
                />
              </div>
              <div class="wiz-suggest-row">
                ${titlePresets
                  .map(
                    (preset) =>
                      `<button type="button" class="wiz-suggest-chip" onclick="BhumiPostWizard.fillInput('wizStep1Title', 'title', '${preset}')">+ ${preset}</button>`
                  )
                  .join('')}
              </div>
            </div>

            <div class="wiz-field-group">
              <label class="wiz-label" for="wizStep1Location">Colony / Mohalla &amp; City</label>
              <div class="wiz-input-wrap">
                <input
                  type="text"
                  id="wizStep1Location"
                  placeholder="e.g. Boring Road, Patna"
                  value="${s(draft.location)}"
                  maxlength="65"
                  oninput="BhumiPostWizard.setField('location', this.value)"
                />
              </div>
              <div class="wiz-suggest-row">
                ${localityPresets
                  .map(
                    (loc) =>
                      `<button type="button" class="wiz-suggest-chip" onclick="BhumiPostWizard.fillInput('wizStep1Location', 'location', '${loc}')">📍 ${loc}</button>`
                  )
                  .join('')}
              </div>
            </div>

            <div class="wiz-field-group">
              <label class="wiz-label" for="wizStep1Mobile">
                Direct Owner Mobile Number (Calls &amp; WhatsApp ke liye)
              </label>
              <div class="wiz-input-wrap">
                <span class="wiz-prefix">+91</span>
                <input
                  type="tel"
                  id="wizStep1Mobile"
                  placeholder="10-digit Mobile Number"
                  value="${s(draft.ownerMobile)}"
                  maxlength="10"
                  inputmode="numeric"
                  oninput="BhumiPostWizard.setField('ownerMobile', this.value)"
                />
              </div>
            </div>
          </div>
        </div>
      `;
    },

    setDealMode(mode) {
      draft.mode = mode;
      draft.depositText = mode === 'rent' ? '1 Month Rent' : 'Direct Registry Ready';
      this.renderCurrentStep();
    },

    setCategory(cat) {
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
        draft.preferredTenant = 'Family / Working';
      } else {
        draft.config = '2BHK';
        draft.preferredTenant = 'Family / Working';
      }
      this.renderCurrentStep();
    },

    setField(key, val) {
      draft[key] = val;
    },

    fillInput(inputId, fieldKey, value) {
      draft[fieldKey] = value;
      const el = document.getElementById(inputId);
      if (el) el.value = value;
    },

    validateAndNextStep1() {
      const cleanTitle = BhumiSecurity.sanitize(draft.title);
      const cleanLoc = BhumiSecurity.sanitize(draft.location);
      const cleanMob = String(draft.ownerMobile || '').replace(/\D/g, '');

      if (cleanTitle.length < 4) {
        window.BhumiRouter.showToast('Kripya property ka headline likhein (min 4 letters)');
        return;
      }
      if (cleanLoc.length < 3) {
        window.BhumiRouter.showToast('Kripya colony aur city ka naam daalein');
        return;
      }
      if (!/^[6-9]\d{9}$/.test(cleanMob)) {
        window.BhumiRouter.showToast('Kripya sahi 10-digit Indian mobile number daalein');
        return;
      }

      draft.title = cleanTitle;
      draft.location = cleanLoc;
      draft.ownerMobile = cleanMob;
      this.goToStep(2);
    },

    /* ========================================================================
       STEP 2: PRICE FORMATTER + INDIAN LOCAL UNITS (KATTHA/BIGHA/GAJ/SQ.FT)
       ======================================================================== */
    buildStep2Markup() {
      const s = BhumiSecurity.sanitize;
      const isRent = draft.mode === 'rent';
      const isPlot = draft.category === 'plot';

      const configChoices = isPlot
        ? ['East Facing', 'North Facing', 'West Facing', 'Corner Plot']
        : draft.category === 'room'
        ? ['1 Room', '2-Bed Shared', '1RK Studio', '2 Rooms']
        : draft.category === 'commercial'
        ? ['Main Road', 'Corner Shop', '1st Floor Office', 'Godown']
        : ['1BHK', '2BHK', '3BHK', '4BHK+'];

      const tenantChoices = isPlot
        ? ['Direct Buyer', 'Bank Loan Ready', 'Immediate Registry']
        : ['Family / Working', 'Family Only', 'Students / Bachelors', 'Girls PG', 'Boys PG'];

      const furnishChoices = isPlot
        ? ['Boundary Done', 'Open Plot', 'Corner Plot']
        : ['Semi-Furnished', 'Fully Furnished', 'Unfurnished / Bare'];

      return `
        <div class="wizard-container-shell">
          <div class="wizard-card-panel">
            <div class="wizard-block-header">
              <h3>1. ${isRent ? 'Monthly Rent (₹)' : 'Total Sale Price (₹)'}</h3>
              <span class="bg-zero-pill" id="wizStep2PriceBadge">₹0</span>
            </div>

            <div class="wiz-2col-grid">
              <div class="wiz-field-group" style="margin-bottom: 0;">
                <label class="wiz-label" for="wizStep2Price">
                  ${isRent ? 'Monthly Rent Amount' : 'Total Price in Rupees'}
                </label>
                <div class="wiz-input-wrap">
                  <span class="wiz-prefix">₹</span>
                  <input
                    type="number"
                    id="wizStep2Price"
                    placeholder="${isRent ? 'e.g. 12000' : 'e.g. 3850000'}"
                    value="${s(draft.priceRaw)}"
                    min="500"
                    inputmode="numeric"
                    oninput="BhumiPostWizard.onPriceInput(this.value)"
                  />
                </div>
              </div>

              <div class="wiz-field-group" style="margin-bottom: 0;">
                <label class="wiz-label" for="wizStep2Deposit">
                  ${isRent ? 'Security Deposit' : 'Registry / Mutation'}
                </label>
                <div class="wiz-input-wrap">
                  <input
                    type="text"
                    id="wizStep2Deposit"
                    value="${s(draft.depositText)}"
                    placeholder="${isRent ? 'e.g. 1 Month Rent' : 'e.g. Clear Dakhil-Kharij'}"
                    maxlength="35"
                    oninput="BhumiPostWizard.setField('depositText', this.value)"
                  />
                </div>
              </div>
            </div>
          </div>

          <div class="wizard-card-panel">
            <div class="wizard-block-header">
              <h3>2. Area Size (Indian Local Land &amp; Flat Units)</h3>
            </div>

            <div class="wiz-2col-grid">
              <div class="wiz-field-group" style="margin-bottom: 0;">
                <label class="wiz-label" for="wizStep2AreaVal">Enter Area Value</label>
                <div class="wiz-input-wrap">
                  <input
                    type="number"
                    id="wizStep2AreaVal"
                    placeholder="${isPlot ? 'e.g. 2' : 'e.g. 1200'}"
                    value="${s(draft.areaVal)}"
                    step="any"
                    min="0.1"
                    oninput="BhumiPostWizard.onAreaInput()"
                  />
                </div>
              </div>

              <div class="wiz-field-group" style="margin-bottom: 0;">
                <label class="wiz-label" for="wizStep2AreaUnit">Measurement Unit</label>
                <div class="wiz-input-wrap">
                  <select id="wizStep2AreaUnit" onchange="BhumiPostWizard.onAreaInput()">
                    <option value="sqft" ${draft.areaUnit === 'sqft' ? 'selected' : ''}>Sq.Ft (Square Feet)</option>
                    <option value="kattha" ${draft.areaUnit === 'kattha' ? 'selected' : ''}>Kattha (1,361.25 Sq.Ft)</option>
                    <option value="dhur" ${draft.areaUnit === 'dhur' ? 'selected' : ''}>Dhur (68.06 Sq.Ft)</option>
                    <option value="bigha" ${draft.areaUnit === 'bigha' ? 'selected' : ''}>Bigha (20 Kattha)</option>
                    <option value="gaj" ${draft.areaUnit === 'gaj' ? 'selected' : ''}>Square Gaj / Yard</option>
                  </select>
                </div>
              </div>
            </div>

            <div class="wiz-sqft-live-strip">
              <span>Equivalent Total Area:</span>
              <strong id="wizStep2SqFtOut">0 sq.ft</strong>
            </div>
          </div>

          <div class="wizard-card-panel">
            <div class="wizard-block-header">
              <h3>3. Configuration, Furnishing &amp; Rules</h3>
            </div>

            <div class="wiz-field-group">
              <label class="wiz-label">${isPlot ? 'Plot Facing' : 'BHK / Room Type'}</label>
              <div class="wiz-option-chips-flex">
                ${configChoices
                  .map(
                    (cfg) => `
                    <button
                      type="button"
                      class="wiz-choice-pill ${draft.config === cfg ? 'active' : ''}"
                      onclick="BhumiPostWizard.selectPillOption('config', '${cfg}')"
                    >
                      ${cfg}
                    </button>
                  `
                  )
                  .join('')}
              </div>
            </div>

            <div class="wiz-field-group">
              <label class="wiz-label">${isPlot ? 'Plot Status' : 'Furnishing Condition'}</label>
              <div class="wiz-option-chips-flex">
                ${furnishChoices
                  .map(
                    (f) => `
                    <button
                      type="button"
                      class="wiz-choice-pill ${draft.furnishing === f ? 'active' : ''}"
                      onclick="BhumiPostWizard.selectPillOption('furnishing', '${f}')"
                    >
                      ${f}
                    </button>
                  `
                  )
                  .join('')}
              </div>
            </div>

            <div class="wiz-field-group">
              <label class="wiz-label">${isPlot ? 'Buyer Preference' : 'Preferred Tenant'}</label>
              <div class="wiz-option-chips-flex">
                ${tenantChoices
                  .map(
                    (t) => `
                    <button
                      type="button"
                      class="wiz-choice-pill ${draft.preferredTenant === t ? 'active' : ''}"
                      onclick="BhumiPostWizard.selectPillOption('preferredTenant', '${t}')"
                    >
                      ${t}
                    </button>
                  `
                  )
                  .join('')}
              </div>
            </div>
          </div>
        </div>
      `;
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

    onPriceInput(val) {
      draft.priceRaw = val;
      this.syncLivePriceBadge();
    },

    syncLivePriceBadge() {
      const badge = document.getElementById('wizStep2PriceBadge');
      if (!badge) return;
      const fmt = this.formatIndianPrice(draft.priceRaw, draft.mode);
      badge.textContent = `${fmt.text}${fmt.unit}`;
    },

    onAreaInput() {
      const vEl = document.getElementById('wizStep2AreaVal');
      const uEl = document.getElementById('wizStep2AreaUnit');
      draft.areaVal = vEl ? vEl.value : '';
      draft.areaUnit = uEl ? uEl.value : 'sqft';
      this.syncLiveAreaConversion();
    },

    syncLiveAreaConversion() {
      const out = document.getElementById('wizStep2SqFtOut');
      if (!out) return;
      const val = parseFloat(draft.areaVal) || 0;
      const sqFt = Math.round(val * (UNIT_TO_SQFT[draft.areaUnit] || 1));
      out.textContent = `${sqFt.toLocaleString('en-IN')} sq.ft`;
    },

    selectPillOption(key, val) {
      draft[key] = val;
      this.renderCurrentStep();
    },

    validateAndNextStep2() {
      const pNum = parseFloat(draft.priceRaw) || 0;
      const aNum = parseFloat(draft.areaVal) || 0;
      if (pNum < 500) {
        window.BhumiRouter.showToast('Kripya sahi kiraya ya sale price daalein (min ₹500)');
        return;
      }
      if (aNum <= 0) {
        window.BhumiRouter.showToast('Kripya area size daalein (Sq.Ft ya Kattha)');
        return;
      }
      this.goToStep(3);
    },

    /* ========================================================================
       STEP 3: MULTI-PHOTO WEBP COMPRESSOR + AMENITIES + DIRECT FIRESTORE PUBLISH
       ======================================================================== */
    buildStep3Markup() {
      const s = BhumiSecurity.sanitize;
      const thumbsHTML = draft.photos
        .map(
          (src, idx) => `
          <div class="wiz-thumb-tile">
            <img src="${src}" alt="Property Photo ${idx + 1}" />
            <button type="button" class="wiz-thumb-del-btn" aria-label="Remove Photo" onclick="BhumiPostWizard.removeDraftPhoto(${idx})">×</button>
            ${idx === 0 ? '<span class="wiz-thumb-cover-pill">COVER PHOTO</span>' : ''}
          </div>
        `
        )
        .join('');

      return `
        <div class="wizard-container-shell">
          <div class="wizard-card-panel">
            <div class="wizard-block-header">
              <h3>1. Property Photos (Up to 4 Photos)</h3>
              <span class="bg-zero-pill">WebP Auto-Compress</span>
            </div>

            <label class="wiz-photo-dropzone" for="wizStep3PhotoInput">
              <strong style="display: block; font-size: 13.5px; color: #1B5E3A; margin-bottom: 3px;">
                📸 + Tap to Add Photos from Camera or Gallery
              </strong>
              <span style="font-size: 11px; color: #52665B;">
                JPG, PNG, WebP • Auto-optimized (&lt;85KB) &amp; GPS metadata cleaned
              </span>
            </label>
            <input
              type="file"
              id="wizStep3PhotoInput"
              accept="image/jpeg,image/png,image/webp"
              multiple
              class="hidden"
              onchange="BhumiPostWizard.handlePhotoSelection(this.files)"
            />

            ${
              draft.photos.length > 0
                ? `<div class="wiz-photo-thumbs-grid">${thumbsHTML}</div>`
                : `<p style="font-size: 11px; color: #7F9287; margin-top: 8px; text-align: center;">
                    Agar aap abhi photo upload nahi karenge, toh Bhumi-Go ka crisp architectural illustration dikhega.
                  </p>`
            }
          </div>

          <div class="wizard-card-panel">
            <div class="wizard-block-header">
              <h3>2. Facilities &amp; Highlights</h3>
            </div>
            <div class="wiz-option-chips-flex">
              ${AMENITY_CHOICES.map((am) => {
                const active = draft.amenities.includes(am);
                return `
                  <button
                    type="button"
                    class="wiz-choice-pill ${active ? 'active' : ''}"
                    onclick="BhumiPostWizard.toggleAmenityChoice('${am}')"
                  >
                    ${active ? '✓ ' : '+ '}${am}
                  </button>
                `;
              }).join('')}
            </div>
          </div>

          <div class="wizard-card-panel">
            <div class="wizard-block-header">
              <h3>3. Landmark &amp; Owner Description</h3>
            </div>

            <div class="wiz-field-group">
              <label class="wiz-label" for="wizStep3Landmark">Nearest Chowk / Station / College</label>
              <div class="wiz-input-wrap">
                <input
                  type="text"
                  id="wizStep3Landmark"
                  placeholder="e.g. Boring Road Chauraha (450m)"
                  value="${s(draft.landmarkName)}"
                  maxlength="60"
                  oninput="BhumiPostWizard.setField('landmarkName', this.value)"
                />
              </div>
            </div>

            <div class="wiz-field-group">
              <label class="wiz-label" for="wizStep3Desc">Additional Details (Rules, Timing, Facing)</label>
              <textarea
                id="wizStep3Desc"
                class="wiz-notes-textarea"
                placeholder="Ghar ya plot ke baare mein zaroori jankari likhein..."
                maxlength="420"
                oninput="BhumiPostWizard.setField('description', this.value)"
              >${s(draft.description)}</textarea>
            </div>
          </div>

          <label for="wizZeroBrokerGuarantee" style="display: flex; align-items: flex-start; gap: 9px; background: #FFFFFF; border: 1px solid var(--border-subtle); border-radius: 14px; padding: 12px 14px; cursor: pointer;">
            <input type="checkbox" id="wizZeroBrokerGuarantee" checked style="width: 17px; height: 17px; margin-top: 2px; accent-color: #1B5E3A;" />
            <span style="font-size: 11.5px; color: #52665B; line-height: 1.4;">
              <strong style="color: #13221B;">Direct Owner Guarantee:</strong> Main is property ka verified owner hoon aur tenant/buyer se koi brokerage commission nahi lunga.
            </span>
          </label>
        </div>
      `;
    },

    async handlePhotoSelection(fileList) {
      if (!fileList || fileList.length === 0) return;
      const slotsLeft = 4 - draft.photos.length;
      if (slotsLeft <= 0) {
        window.BhumiRouter.showToast('Maximum 4 photos allowed');
        return;
      }

      const files = Array.from(fileList).slice(0, slotsLeft);
      window.BhumiRouter.showToast('Optimizing photos for fast cloud sync...');

      for (const file of files) {
        try {
          const compressedWebP = await BhumiMedia.compressPhotoForSparkFreePlan(file, 820, 0.7);
          draft.photos.push(compressedWebP);
        } catch (err) {
          window.BhumiRouter.showToast(err.message || 'Invalid image file');
        }
      }

      this.renderCurrentStep();
    },

    removeDraftPhoto(index) {
      draft.photos.splice(index, 1);
      this.renderCurrentStep();
    },

    toggleAmenityChoice(amenity) {
      const idx = draft.amenities.indexOf(amenity);
      if (idx === -1) {
        draft.amenities.push(amenity);
      } else {
        draft.amenities.splice(idx, 1);
      }
      this.renderCurrentStep();
    },

    /* ========================================================================
       PUBLISH DIRECTLY TO FIREBASE FIRESTORE (SPARK FREE-TIER SAFE < 450KB)
       ======================================================================== */
    async publishToFirestore() {
      if (isPublishing) return;

      const user = window.BhumiCloud ? window.BhumiCloud.getUser() : null;
      const db = window.BhumiCloud ? window.BhumiCloud.getDb() : null;

      if (!user) {
        window.BhumiCloud.openGoogleLoginSheet(() => this.publishToFirestore());
        return;
      }

      if (!db) {
        window.BhumiRouter.showToast('Cloudflare Secrets mein FIREBASE_WEB_CONFIG connect karein');
        return;
      }

      const guaranteeEl = document.getElementById('wizZeroBrokerGuarantee');
      if (guaranteeEl && !guaranteeEl.checked) {
        window.BhumiRouter.showToast('Kripya Direct Owner Guarantee checkbox par tick karein');
        return;
      }

      if (!BhumiSecurity.checkRateLimit('firestore_post_prop', 4, 30000)) {
        window.BhumiRouter.showToast('Thoda ruk kar nayi property publish karein');
        return;
      }

      const priceNum = parseFloat(draft.priceRaw) || 0;
      const fmtPrice = this.formatIndianPrice(priceNum, draft.mode);
      const areaNum = parseFloat(draft.areaVal) || 0;
      const totalSqFt = Math.round(areaNum * (UNIT_TO_SQFT[draft.areaUnit] || 1));

      const areaDisplayMap = {
        sqft: `${totalSqFt.toLocaleString('en-IN')} sq.ft`,
        kattha: `${areaNum} Kattha (${totalSqFt.toLocaleString('en-IN')} sq.ft)`,
        dhur: `${areaNum} Dhur (${totalSqFt.toLocaleString('en-IN')} sq.ft)`,
        bigha: `${areaNum} Bigha`,
        gaj: `${areaNum} Gaj (${totalSqFt.toLocaleString('en-IN')} sq.ft)`
      };

      const propId = editingPropertyId || `BG-${Math.floor(200 + Math.random() * 799)}`;
      const nowISO = new Date().toISOString();

      const propertyDoc = {
        id: propId,
        ownerId: user.uid,
        ownerName: BhumiSecurity.sanitize(user.name),
        ownerEmail: BhumiSecurity.sanitize(user.email || ''),
        ownerMobile: draft.ownerMobile,
        title: BhumiSecurity.sanitize(draft.title),
        category: draft.category,
        mode: draft.mode,
        priceValue: priceNum,
        priceText: fmtPrice.text,
        priceUnit: fmtPrice.unit,
        depositText: BhumiSecurity.sanitize(draft.depositText) || 'Direct Term',
        maintenanceText: '0% Brokerage',
        statusLabel: draft.mode === 'rent' ? 'For Rent' : 'For Sale',
        location: BhumiSecurity.sanitize(draft.location),
        beds: BhumiSecurity.sanitize(draft.config),
        configTag: BhumiSecurity.sanitize(draft.config),
        area: areaDisplayMap[draft.areaUnit] || `${totalSqFt} sq.ft`,
        areaSqFt: totalSqFt,
        baths: draft.category === 'plot' ? 'Registry Ready' : 'Attached Bath',
        furnishing: BhumiSecurity.sanitize(draft.furnishing),
        floorInfo: draft.category === 'plot' ? 'Wide Road Access' : 'Ground / 1st Floor',
        preferredTenant: BhumiSecurity.sanitize(draft.preferredTenant),
        availableFrom: 'Immediate',
        isNew: true,
        featuredPinned: false,
        moderationStatus: 'approved',
        availabilityStatus: 'active',
        amenities: draft.amenities.length > 0 ? draft.amenities : ['Direct Owner', '0% Brokerage'],
        landmarks: draft.landmarkName
          ? [{ name: BhumiSecurity.sanitize(draft.landmarkName), dist: 'Nearby' }]
          : [{ name: BhumiSecurity.sanitize(draft.location), dist: 'Prime Area' }],
        description:
          BhumiSecurity.sanitize(draft.description) ||
          `Direct owner ${draft.mode === 'rent' ? 'rental' : 'sale'} listing at ${draft.location}. Verified 0% brokerage property on Bhumi-Go.`,
        photos: draft.photos.slice(0, 4),
        viewsCount: 1,
        lastVerifiedAt: nowISO,
        updatedAt: nowISO
      };

      if (!editingPropertyId) {
        propertyDoc.createdAt = nowISO;
      }

      // Guard Firestore Spark 1MB doc limit (keep safely < 440KB per firestore.rules)
      const approxBytes = new TextEncoder().encode(JSON.stringify(propertyDoc)).length;
      if (approxBytes > 430000) {
        window.BhumiRouter.showToast('Photos size zyada hai — 1 photo kam karke try karein');
        return;
      }

      isPublishing = true;
      const btn = document.getElementById('wizPublishSubmitBtn');
      if (btn) btn.textContent = 'Publishing to Cloud...';

      try {
        await db.collection('properties').doc(propId).set(propertyDoc, { merge: true });

        // Also sync owner's verified mobile number to their user profile if empty
        if (!user.mobile && draft.ownerMobile) {
          await window.BhumiCloud.updateMyMobileNumber(draft.ownerMobile);
        }

        isPublishing = false;
        currentStep = 4;
        this.renderPublishedSuccess(propertyDoc);
        window.BhumiRouter.showToast('🎉 Property Live on Bhumi-Go Cloud!');
      } catch (err) {
        isPublishing = false;
        if (btn) btn.textContent = '✓ Publish Property Free';
        window.BhumiRouter.showToast('Publish failed — Firestore rules ya network check karein');
      }
    },

    renderPublishedSuccess(prop) {
      const subtitleEl = document.getElementById('stageWizardStepSubtitle');
      const pillEl = document.getElementById('stageWizardStepPill');
      const mount = document.getElementById('stageWizardMount');
      const footerMount = document.getElementById('stageWizardFooterBar');

      if (subtitleEl) subtitleEl.textContent = 'Published Live • Synced with Firestore';
      if (pillEl) pillEl.textContent = 'LIVE ✓';

      if (mount) {
        mount.innerHTML = `
          <div class="wiz-publish-celebration">
            <div class="bg-empty-icon" style="border: 2px solid #1B5E3A; font-size: 28px;">✓</div>
            <h3 style="font-size: 18.5px; font-weight: 800; margin-bottom: 6px;">
              Aapki Property Live Ho Gayi Hai!
            </h3>
            <p style="font-size: 12.5px; color: #52665B; line-height: 1.5; margin-bottom: 16px;">
              <strong>${BhumiSecurity.sanitize(prop.title)}</strong> (${prop.id}) ab Bhumi-Go ke Home Feed aur Search mein sabhi tenants aur buyers ko dikh rahi hai.
            </p>

            <div style="display: flex; flex-direction: column; gap: 9px;">
              <button
                type="button"
                class="bg-cta-green"
                style="width: 100%; height: 44px; font-size: 13.5px;"
                onclick="BhumiPostWizard.openCreatedPropertyDetail('${prop.id}')"
              >
                View Live Property Page →
              </button>

              <button
                type="button"
                class="wiz-btn-secondary"
                style="width: 100%;"
                onclick="BhumiPostWizard.openCreatedPropertyQrPoster()"
              >
                🖨️ Create Gate "TO-LET" QR Poster
              </button>
            </div>
          </div>
        `;
      }

      if (footerMount) {
        footerMount.innerHTML = `
          <div class="wiz-footer-inner">
            <button type="button" class="wiz-btn-primary" onclick="BhumiRouter.closeTopOverlay()">
              Done • Back to Home
            </button>
          </div>
        `;
      }
    },

    openCreatedPropertyDetail(propId) {
      window.BhumiRouter.closeTopOverlay();
      setTimeout(() => {
        if (window.BhumiDetailPage) {
          window.BhumiDetailPage.open(propId);
        }
      }, 80);
    },

    openCreatedPropertyQrPoster() {
      window.BhumiRouter.closeTopOverlay();
      setTimeout(() => {
        window.BhumiRouter.openOverlay('tool', { toolId: 'qr-tolet' });
      }, 80);
    }
  };

  window.BhumiPostWizard = BhumiPostWizard;
  document.addEventListener('DOMContentLoaded', () => BhumiPostWizard.init());
})(window);
