/**
 * ============================================================================
 * BHUMI-GO BATCH 13 — SEO & UTILITY TOOLS #4:
 * 1. Home Loan EMI & State Stamp Duty / Registry Calculator ('emi-calculator')
 *    - State-specific Stamp Duty & Registration Fees (Bihar, UP, Jharkhand, Delhi, MH)
 *    - Female Buyer Stamp Duty Rebate Calculation + Upfront Cash Estimator
 * 2. Live 60fps Phone-Sensor Vastu & Sun-Direction Compass ('vastu-compass')
 *    - Hardware Gyroscope/Magnetometer Listener (with iOS 13+ Permission Request)
 *    - 360-Degree Manual Dial Slider + Quick Facing Presets for Any Plot/House
 *    - 8-Direction Vastu Verdict, Room Placement Matrix & Sun-Path Daylight Meter
 * ============================================================================
 */

(function (window) {
  'use strict';

  /* ==========================================================================
     STATE-WISE STAMP DUTY & REGISTRATION RATES (INDIA)
     ========================================================================== */
  const STATE_REGISTRY_RATES = {
    bihar: {
      id: 'bihar',
      label: 'Bihar (Patna)',
      female: { stamp: 5.7, reg: 1.9, note: 'Bihar Govt: Female-to-Female / Female buyer concession included' },
      male: { stamp: 6.3, reg: 2.1, note: 'Bihar Standard Male Buyer Stamp Duty (6.3%) + Registration (2.1%)' },
      joint: { stamp: 6.0, reg: 2.0, note: 'Bihar Joint (Male + Female) Average Registry Rate' }
    },
    up: {
      id: 'up',
      label: 'Uttar Pradesh',
      female: { stamp: 6.0, reg: 1.0, note: 'UP Govt: 1% Stamp Duty rebate for Women buyers (up to ₹10L cap)' },
      male: { stamp: 7.0, reg: 1.0, note: 'UP Standard Urban Stamp Duty (7%) + Registration (1%)' },
      joint: { stamp: 6.5, reg: 1.0, note: 'UP Joint Ownership Stamp Duty (6.5%) + Registration (1%)' }
    },
    jharkhand: {
      id: 'jharkhand',
      label: 'Jharkhand',
      female: { stamp: 4.0, reg: 3.0, note: 'Jharkhand Stamp Duty (4%) + Registration Fee (3%)' },
      male: { stamp: 4.0, reg: 3.0, note: 'Jharkhand Stamp Duty (4%) + Registration Fee (3%)' },
      joint: { stamp: 4.0, reg: 3.0, note: 'Jharkhand Stamp Duty (4%) + Registration Fee (3%)' }
    },
    delhi: {
      id: 'delhi',
      label: 'Delhi NCR',
      female: { stamp: 4.0, reg: 1.0, note: 'Delhi Women Buyer Concession: 4% Stamp Duty + 1% Reg' },
      male: { stamp: 6.0, reg: 1.0, note: 'Delhi Male Buyer: 6% Stamp Duty + 1% Registration' },
      joint: { stamp: 5.0, reg: 1.0, note: 'Delhi Joint Ownership: 5% Stamp Duty + 1% Registration' }
    },
    maharashtra: {
      id: 'maharashtra',
      label: 'Maharashtra',
      female: { stamp: 5.0, reg: 1.0, note: 'Maharashtra Women Homebuyer 1% Rebate: 5% Stamp + 1% Reg' },
      male: { stamp: 6.0, reg: 1.0, note: 'Maharashtra Standard Urban: 6% Stamp + 1% Registration' },
      joint: { stamp: 5.5, reg: 1.0, note: 'Maharashtra Joint Ownership: 5.5% Stamp + 1% Registration' }
    }
  };

  /* ==========================================================================
     8-DIRECTION VASTU & SUN-PATH KNOWLEDGE MATRIX
     ========================================================================== */
  const VASTU_ZONES = [
    {
      code: 'N',
      name: 'North (Uttar — Kuber Disha)',
      score: '95 / 100 • Highly Auspicious',
      verdict: 'North-facing plots aur houses wealth, career growth aur steady positive energy ke liye shreshtha maane jate hain.',
      entrance: 'North / North-East (N3–N4 Pada)',
      kitchen: 'South-East (Agneya) or North-West',
      masterBed: 'South-West (Nairutya Kon)',
      waterBore: 'North-East (Ishan Kon)',
      sunLight: 'Soft, glare-free natural daylight poore din milti hai; garmiyon mein ghar thanda rehta hai.'
    },
    {
      code: 'NE',
      name: 'North-East (Ishan Kon)',
      score: '98 / 100 • Best Vastu Zone',
      verdict: 'Ishan Kon sabse pavitra aur shubh disha hai. Yahan open space, main gate, balcony ya pooja room hona ghar mein sukh-shanti lata hai.',
      entrance: 'North-East Main Gate (Very Auspicious)',
      kitchen: 'South-East Corner',
      masterBed: 'South-West Corner',
      waterBore: 'North-East Underground Tank / Borewell',
      sunLight: 'Subah ki pehli pavitra surya kirnein (Morning Vitamin-D sunlight) seedha ghar mein aati hain.'
    },
    {
      code: 'E',
      name: 'East (Purva — Indra Disha)',
      score: '96 / 100 • Very Auspicious',
      verdict: 'East-facing ghar aur plots sabse zyada pasand kiye jate hain. Health, positivity aur family harmony ke liye uttam hai.',
      entrance: 'East Center to North-East',
      kitchen: 'South-East (Agneya Kon)',
      masterBed: 'South-West Corner',
      waterBore: 'North-East Corner',
      sunLight: 'Subah 6 AM se 11 AM tak भरपूर fresh dhoop milti hai aur shaam ko ghar thanda rehta hai.'
    },
    {
      code: 'SE',
      name: 'South-East (Agneya Kon)',
      score: '78 / 100 • Good with Remedies',
      verdict: 'Agni tatva ki disha hai. Agar kitchen South-East mein ho aur main gate sahi pada par ho toh yeh bahut accha result deta hai.',
      entrance: 'East-of-South-East (Avoid extreme SE corner)',
      kitchen: 'South-East (Ideal Agni Zone)',
      masterBed: 'South-West Corner',
      waterBore: 'Shift water tank to North-East',
      sunLight: 'Subah aur dopahar mein achi dhoop aati hai; ventilation ke liye East windows rakhein.'
    },
    {
      code: 'S',
      name: 'South (Dakshin — Yama Disha)',
      score: '74 / 100 • Good if Gate in S3/S4',
      verdict: 'South-facing ghar business aur stability ke liye accha ho sakta hai agar main gate South-East ke paas (S3/S4) ho aur South-West bhari ho.',
      entrance: 'South-East side of South wall (S3–S4)',
      kitchen: 'South-East or North-West',
      masterBed: 'South-West (Strong & Grounded)',
      waterBore: 'Strictly North-East (Avoid South)',
      sunLight: 'Dopahar mein tez dhoop padti hai; balcony chhajja ya thermal curtains lagana faydemand hai.'
    },
    {
      code: 'SW',
      name: 'South-West (Nairutya Kon)',
      score: '70 / 100 • Needs Vastu Balance',
      verdict: 'South-West disha ko bhari aur closed rakhna chahiye. Is kone mein Master Bedroom aur overhead water tank banana sabse shubh hota hai.',
      entrance: 'Avoid SW corner gate (Use West/South remedy)',
      kitchen: 'South-East Corner',
      masterBed: 'South-West (Best Zone for Head of Family)',
      waterBore: 'North-East (Overhead tank in SW)',
      sunLight: 'Dopahar aur shaam ki tez dhoop aati hai; thick walls aur cross-ventilation zaroori hai.'
    },
    {
      code: 'W',
      name: 'West (Paschim — Varun Disha)',
      score: '84 / 100 • Good for Stability',
      verdict: 'West-facing plots aur flats traders, professionals aur stability chahne walon ke liye labhdayak hote hain.',
      entrance: 'West-North-West (W3–W4)',
      kitchen: 'South-East or North-West',
      masterBed: 'South-West Corner',
      waterBore: 'North or North-East',
      sunLight: 'Dopahar 2 PM ke baad shaam tak warm sunlight milti hai; sardi ke mausam mein bahut aaramdayak.'
    },
    {
      code: 'NW',
      name: 'North-West (Vayavya Kon)',
      score: '86 / 100 • Auspicious for Rentals',
      verdict: 'Vayavya Kon movement aur social connections ki disha hai. Rental rooms, guest room aur parking ke liye yeh disha uttam hai.',
      entrance: 'North-West toward North',
      kitchen: 'South-East (or North-West)',
      masterBed: 'South-West Corner',
      waterBore: 'North-East Corner',
      sunLight: 'Shaam ke samay pleasant light aur accha cross-breeze (hawa ka bahav) rehta hai.'
    }
  ];

  let emiState = {
    propertyPrice: 4000000, // ₹40 Lakh
    downPaymentPct: 20, // 20%
    interestRate: 8.5,
    tenureYears: 20,
    stateId: 'bihar',
    buyerType: 'female' // 'female' | 'male' | 'joint'
  };

  let compassState = {
    headingDeg: 45, // Default North-East (Ishan Kon)
    sensorActive: false,
    orientationHandler: null
  };

  const BhumiEmiVastu = {
    init() {
      this.registerModules();
    },

    registerModules() {
      window.BhumiFeatureModules = window.BhumiFeatureModules || {};

      window.BhumiFeatureModules['emi-calculator'] = (containerEl) => {
        this.renderEmiAndRegistryWorkspace(containerEl);
      };

      window.BhumiFeatureModules['vastu-compass'] = (containerEl) => {
        this.renderVastuCompassWorkspace(containerEl);
      };
    },

    formatINRCompact(val) {
      const n = Number(val) || 0;
      if (n >= 10000000) return `₹${(n / 10000000).toFixed(2).replace(/\.?0+$/, '')} Cr`;
      if (n >= 100000) return `₹${(n / 100000).toFixed(2).replace(/\.?0+$/, '')} Lakh`;
      return `₹${Math.round(n).toLocaleString('en-IN')}`;
    },

    /* ======================================================================
       TOOL 1: HOME LOAN EMI & STATE STAMP DUTY / REGISTRY CALCULATOR
       ====================================================================== */
    renderEmiAndRegistryWorkspace(containerEl) {
      if (!containerEl) return;

      const statePillsHTML = Object.values(STATE_REGISTRY_RATES)
        .map(
          (st) => `
          <button type="button" class="region-pill-btn ${emiState.stateId === st.id ? 'active' : ''}" onclick="BhumiEmiVastu.setEmiState('${st.id}')">
            ${st.label}
          </button>
        `
        )
        .join('');

      containerEl.innerHTML = `
        <div class="tool-hero-banner">
          <span class="tool-hero-badge">BUYER FINANCE &amp; REGISTRY CALCULATOR</span>
          <h3>Home Loan EMI &amp; Stamp Duty Calc</h3>
          <p>Ghar ya plot kharidne se pehle monthly bank EMI aur state-wise Stamp Duty + Registry kharch (Mahila registry chhoot ke sath) check karein.</p>
        </div>

        <!-- Live EMI Hero Summary -->
        <div class="emi-hero-card" id="b13EmiHeroMount"></div>

        <!-- Loan Sliders Card -->
        <div class="tool-work-card">
          <div class="tool-card-heading"><span>1. Property Budget &amp; Loan Sliders</span></div>

          <div style="margin-bottom:11px;">
            <div class="slider-label-row">
              <span>Property / Plot Price</span>
              <span class="slider-val-chip" id="b13PriceChip">${this.formatINRCompact(emiState.propertyPrice)}</span>
            </div>
            <input
              type="range"
              class="tool-range-slider"
              min="500000"
              max="25000000"
              step="100000"
              value="${emiState.propertyPrice}"
              oninput="BhumiEmiVastu.updateEmiSlider('propertyPrice', this.value)"
            />
          </div>

          <div style="margin-bottom:11px;">
            <div class="slider-label-row">
              <span>Down Payment (${emiState.downPaymentPct}%)</span>
              <span class="slider-val-chip" id="b13DownChip">${this.formatINRCompact((emiState.propertyPrice * emiState.downPaymentPct) / 100)}</span>
            </div>
            <input
              type="range"
              class="tool-range-slider"
              min="10"
              max="80"
              step="5"
              value="${emiState.downPaymentPct}"
              oninput="BhumiEmiVastu.updateEmiSlider('downPaymentPct', this.value)"
            />
          </div>

          <div class="tool-grid-2" style="margin-bottom:0;">
            <div>
              <label class="auth-field-label">Bank Interest Rate (% p.a.)</label>
              <input
                type="number"
                class="tool-number-input"
                value="${emiState.interestRate}"
                step="0.1"
                min="5"
                max="18"
                oninput="BhumiEmiVastu.updateEmiSlider('interestRate', this.value)"
              />
            </div>
            <div>
              <label class="auth-field-label">Loan Tenure (Years)</label>
              <input
                type="number"
                class="tool-number-input"
                value="${emiState.tenureYears}"
                min="1"
                max="30"
                oninput="BhumiEmiVastu.updateEmiSlider('tenureYears', this.value)"
              />
            </div>
          </div>
        </div>

        <!-- State Stamp Duty & Registry Breakdown -->
        <div class="tool-work-card">
          <div class="tool-card-heading">
            <span>2. Stamp Duty &amp; Registry Kharch</span>
            <span class="subpage-badge">2026 Govt Rates</span>
          </div>

          <div class="region-standard-strip">${statePillsHTML}</div>

          <label class="auth-field-label">Registry Kis Ke Naam Par Hogi? (Buyer Category)</label>
          <div class="role-choice-row" style="margin-bottom:11px;">
            <button type="button" class="role-chip-btn ${emiState.buyerType === 'female' ? 'active' : ''}" onclick="BhumiEmiVastu.setBuyerType('female')">
              👩 Female (Rebate)
            </button>
            <button type="button" class="role-chip-btn ${emiState.buyerType === 'male' ? 'active' : ''}" onclick="BhumiEmiVastu.setBuyerType('male')">
              👨 Male Buyer
            </button>
            <button type="button" class="role-chip-btn ${emiState.buyerType === 'joint' ? 'active' : ''}" onclick="BhumiEmiVastu.setBuyerType('joint')">
              👫 Joint (M+F)
            </button>
          </div>

          <div id="b13RegistryBreakdownMount"></div>

          <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:12px;">
            <button type="button" class="promo-cta-btn full-w" onclick="BhumiEmiVastu.shareEmiWhatsApp()">
              Share Calculation
            </button>
            <button type="button" class="wiz-prev-btn" style="width:100%;height:42px;" onclick="BhumiEmiVastu.searchInThisBudget()">
              Browse in Budget →
            </button>
          </div>
        </div>
      `;

      this.recalculateEmiAndRegistry();
    },

    setEmiState(stId) {
      emiState.stateId = stId;
      const bodyEl = document.getElementById('featureStageBody');
      if (bodyEl) this.renderEmiAndRegistryWorkspace(bodyEl);
    },

    setBuyerType(type) {
      emiState.buyerType = type;
      const bodyEl = document.getElementById('featureStageBody');
      if (bodyEl) this.renderEmiAndRegistryWorkspace(bodyEl);
    },

    updateEmiSlider(key, rawVal) {
      const val = parseFloat(rawVal);
      if (!isFinite(val)) return;
      emiState[key] = val;

      const priceChip = document.getElementById('b13PriceChip');
      const downChip = document.getElementById('b13DownChip');
      if (priceChip) priceChip.textContent = this.formatINRCompact(emiState.propertyPrice);
      if (downChip) {
        downChip.textContent = this.formatINRCompact((emiState.propertyPrice * emiState.downPaymentPct) / 100);
      }

      this.recalculateEmiAndRegistry();
    },

    computeLoanAndRegistryMetrics() {
      const price = Number(emiState.propertyPrice) || 4000000;
      const downAmt = (price * (Number(emiState.downPaymentPct) || 20)) / 100;
      const principal = Math.max(0, price - downAmt);
      const rateAnnual = Number(emiState.interestRate) || 8.5;
      const years = Math.max(1, Number(emiState.tenureYears) || 20);

      const r = rateAnnual / 12 / 100;
      const n = years * 12;
      const emi = r > 0 ? (principal * r * Math.pow(1 + r, n)) / (Math.pow(1 + r, n) - 1) : principal / n;
      const totalPayable = emi * n;
      const totalInterest = Math.max(0, totalPayable - principal);

      const stateObj = STATE_REGISTRY_RATES[emiState.stateId] || STATE_REGISTRY_RATES.bihar;
      const rateSpec = stateObj[emiState.buyerType] || stateObj.female;
      const stampDutyAmt = (price * rateSpec.stamp) / 100;
      const regFeeAmt = (price * rateSpec.reg) / 100;
      const totalGovtCharges = stampDutyAmt + regFeeAmt;
      const totalUpfrontCash = downAmt + totalGovtCharges;

      return {
        price,
        downAmt,
        principal,
        emi,
        totalPayable,
        totalInterest,
        stateObj,
        rateSpec,
        stampDutyAmt,
        regFeeAmt,
        totalGovtCharges,
        totalUpfrontCash
      };
    },

    recalculateEmiAndRegistry() {
      const m = this.computeLoanAndRegistryMetrics();
      const heroMount = document.getElementById('b13EmiHeroMount');
      const regMount = document.getElementById('b13RegistryBreakdownMount');

      if (heroMount) {
        const principalPct = m.totalPayable > 0 ? Math.round((m.principal / m.totalPayable) * 100) : 100;
        const interestPct = Math.max(0, 100 - principalPct);

        heroMount.innerHTML = `
          <div class="emi-hero-top">
            <span>Estimated Monthly Bank EMI</span>
            <span>Loan: ${this.formatINRCompact(m.principal)}</span>
          </div>
          <div class="emi-big-number">
            ₹${Math.round(m.emi).toLocaleString('en-IN')} <small>/ month</small>
          </div>
          <div class="emi-stacked-bar">
            <div class="emi-bar-principal" style="width:${principalPct}%;"></div>
            <div class="emi-bar-interest" style="width:${interestPct}%;"></div>
          </div>
          <div class="emi-legend-row">
            <span><i class="legend-dot" style="background:#4ADE80;"></i>Principal: ${this.formatINRCompact(m.principal)}</span>
            <span><i class="legend-dot" style="background:#FBBF24;"></i>Interest: ${this.formatINRCompact(m.totalInterest)}</span>
          </div>
        `;
      }

      if (regMount) {
        regMount.innerHTML = `
          <div class="standard-note-bar">
            <span>ℹ️ ${m.rateSpec.note}</span>
          </div>
          <div class="tool-result-grid">
            <div class="tool-result-tile">
              <div class="tool-result-val">₹${Math.round(m.stampDutyAmt).toLocaleString('en-IN')}</div>
              <div class="tool-result-lbl">Stamp Duty (${m.rateSpec.stamp}%)</div>
            </div>
            <div class="tool-result-tile">
              <div class="tool-result-val">₹${Math.round(m.regFeeAmt).toLocaleString('en-IN')}</div>
              <div class="tool-result-lbl">Registration Fee (${m.rateSpec.reg}%)</div>
            </div>
            <div class="tool-result-tile">
              <div class="tool-result-val">${this.formatINRCompact(m.totalGovtCharges)}</div>
              <div class="tool-result-lbl">Total Govt Registry</div>
            </div>
            <div class="tool-result-tile">
              <div class="tool-result-val">${this.formatINRCompact(m.downAmt)}</div>
              <div class="tool-result-lbl">Down Payment (${emiState.downPaymentPct}%)</div>
            </div>
          </div>

          <div class="registry-total-callout">
            <span>Total Cash Needed in Hand<br/><small>(Down Payment + Stamp + Reg)</small></span>
            <strong>${this.formatINRCompact(m.totalUpfrontCash)}</strong>
          </div>
        `;
      }
    },

    shareEmiWhatsApp() {
      const m = this.computeLoanAndRegistryMetrics();
      const text =
        `🏦 *Bhumi-Go Home Loan & Registry Estimate*\n` +
        `• Property Budget: ${this.formatINRCompact(m.price)} (${m.stateObj.label})\n` +
        `• Bank Loan: ${this.formatINRCompact(m.principal)} @ ${emiState.interestRate}% for ${emiState.tenureYears} yrs\n` +
        `• Monthly EMI: ₹${Math.round(m.emi).toLocaleString('en-IN')}/month\n` +
        `• Stamp Duty + Registry (${emiState.buyerType.toUpperCase()}): ${this.formatINRCompact(m.totalGovtCharges)}\n` +
        `• Total Cash Needed in Hand: ${this.formatINRCompact(m.totalUpfrontCash)}\n` +
        `👉 Calculate free on Bhumi-Go: ${window.location.origin}${window.location.pathname}?tool=emi-calculator`;

      if (navigator.share) {
        navigator.share({ title: 'Home Loan EMI & Registry — Bhumi-Go', text }).catch(() => {});
      } else if (navigator.clipboard) {
        navigator.clipboard.writeText(text);
        window.BhumiApp.showToast('EMI & Registry summary copied for WhatsApp!');
      }
    },

    searchInThisBudget() {
      if (window.BhumiFeaturesHub) window.BhumiFeaturesHub.closeTool();
      if (window.BhumiApp) {
        window.BhumiApp.switchTab('home');
        window.BhumiApp.selectMode('buy');
        window.BhumiApp.showToast(`Showing Buy listings around ${this.formatINRCompact(emiState.propertyPrice)}`);
      }
    },

    /* ======================================================================
       TOOL 2: LIVE 60FPS PHONE-SENSOR VASTU & SUN-DIRECTION COMPASS
       ====================================================================== */
    getVastuZoneForDegree(deg) {
      const norm = ((Math.round(deg) % 360) + 360) % 360;
      if (norm >= 338 || norm < 23) return VASTU_ZONES[0]; // N
      if (norm >= 23 && norm < 68) return VASTU_ZONES[1]; // NE
      if (norm >= 68 && norm < 113) return VASTU_ZONES[2]; // E
      if (norm >= 113 && norm < 158) return VASTU_ZONES[3]; // SE
      if (norm >= 158 && norm < 203) return VASTU_ZONES[4]; // S
      if (norm >= 203 && norm < 248) return VASTU_ZONES[5]; // SW
      if (norm >= 248 && norm < 293) return VASTU_ZONES[6]; // W
      return VASTU_ZONES[7]; // NW
    },

    renderVastuCompassWorkspace(containerEl) {
      if (!containerEl) return;

      const presets = [
        { label: 'North (0°)', deg: 0 },
        { label: 'North-East (45°)', deg: 45 },
        { label: 'East (90°)', deg: 90 },
        { label: 'South-East (135°)', deg: 135 },
        { label: 'South (180°)', deg: 180 },
        { label: 'West (270°)', deg: 270 }
      ];

      containerEl.innerHTML = `
        <div class="tool-hero-banner">
          <span class="tool-hero-badge">60FPS GYRO SENSOR + MANUAL CHECKER</span>
          <h3>Live Vastu &amp; Sun-Direction Compass</h3>
          <p>Ghar ya plot ke main gate par khade hokar phone ko samne rakhein, ya neeche slider se kisi bhi plot facing ka Vastu aur sunlight check karein.</p>
        </div>

        <div class="compass-stage-card">
          <div class="compass-top-status">
            <span class="sensor-live-pill ${compassState.sensorActive ? 'active' : ''}" id="b13SensorStatusPill">
              ${compassState.sensorActive ? '● Live Phone Sensor ON' : 'Manual / Gyro Mode'}
            </span>
            <button type="button" class="suggest-pill-btn" onclick="BhumiEmiVastu.toggleHardwareSensor()">
              ${compassState.sensorActive ? 'Pause Sensor' : '📡 Use Live Sensor'}
            </button>
          </div>

          <div class="compass-dial-container">
            <div class="compass-top-pointer"></div>
            <div class="compass-rotating-wheel" id="b13CompassWheel" style="transform: rotate3d(0, 0, 1, -${compassState.headingDeg}deg);">
              ${this.buildCompassDialSVG()}
            </div>
            <div class="compass-center-readout">
              <span class="compass-deg-num" id="b13CompassDegNum">${Math.round(compassState.headingDeg)}°</span>
              <span class="compass-dir-code" id="b13CompassDirCode">NE</span>
            </div>
          </div>

          <!-- Smooth Manual 360° Slider (Works on All Devices) -->
          <div style="width:100%;margin-bottom:8px;">
            <div class="slider-label-row">
              <span style="font-size:11px;">Rotate Dial Manually (0° – 359°)</span>
              <span style="font-size:11px;color:#1B5E3A;font-weight:800;">Main Gate Facing</span>
            </div>
            <input
              type="range"
              id="b13CompassSlider"
              class="tool-range-slider"
              min="0"
              max="359"
              value="${Math.round(compassState.headingDeg)}"
              oninput="BhumiEmiVastu.setManualHeading(this.value)"
            />
          </div>

          <div class="quick-suggest-strip" style="margin-top:0;margin-bottom:12px;justify-content:center;">
            ${presets
              .map(
                (p) => `<button type="button" class="suggest-pill-btn" onclick="BhumiEmiVastu.setManualHeading(${p.deg})">${p.label}</button>`
              )
              .join('')}
          </div>

          <!-- Dynamic Vastu Verdict Box -->
          <div class="vastu-verdict-banner" id="b13VastuVerdictMount"></div>
        </div>

        <!-- Ideal Room Placement Matrix for Selected Facing -->
        <div class="tool-work-card">
          <div class="tool-card-heading">
            <span>Ideal Vastu Room &amp; Water Placement</span>
            <span class="subpage-badge">Plot &amp; Flat Guide</span>
          </div>
          <div class="vastu-rooms-grid" id="b13VastuRoomsMount"></div>
          <div class="sun-meter-box" id="b13SunMeterMount"></div>
        </div>
      `;

      this.syncCompassVisuals(compassState.headingDeg);
    },

    buildCompassDialSVG() {
      return `
        <svg viewBox="0 0 220 220" width="214" height="214">
          <circle cx="110" cy="110" r="104" fill="#FFFFFF" stroke="#1B5E3A" stroke-width="4"/>
          <circle cx="110" cy="110" r="88" fill="none" stroke="#CFE3D7" stroke-width="1.5" stroke-dasharray="4 4"/>
          <!-- Cardinal Crosshairs -->
          <line x1="110" y1="16" x2="110" y2="204" stroke="#E2EBE5" stroke-width="1.5"/>
          <line x1="16" y1="110" x2="204" y2="110" stroke="#E2EBE5" stroke-width="1.5"/>
          <line x1="44" y1="44" x2="176" y2="176" stroke="#E2EBE5" stroke-width="1"/>
          <line x1="176" y1="44" x2="44" y2="176" stroke="#E2EBE5" stroke-width="1"/>

          <!-- North Needle Accent -->
          <polygon points="110,20 103,52 117,52" fill="#DC2626"/>

          <!-- Cardinal Labels -->
          <text x="110" y="34" text-anchor="middle" font-size="14" font-weight="800" fill="#DC2626">N</text>
          <text x="110" y="196" text-anchor="middle" font-size="13" font-weight="800" fill="#13221B">S</text>
          <text x="192" y="115" text-anchor="middle" font-size="13" font-weight="800" fill="#1B5E3A">E</text>
          <text x="28" y="115" text-anchor="middle" font-size="13" font-weight="800" fill="#13221B">W</text>

          <!-- Ordinal Labels -->
          <text x="164" y="56" text-anchor="middle" font-size="10" font-weight="800" fill="#1B5E3A">NE</text>
          <text x="164" y="172" text-anchor="middle" font-size="10" font-weight="700" fill="#56685E">SE</text>
          <text x="56" y="172" text-anchor="middle" font-size="10" font-weight="700" fill="#56685E">SW</text>
          <text x="56" y="56" text-anchor="middle" font-size="10" font-weight="700" fill="#56685E">NW</text>
        </svg>
      `;
    },

    setManualHeading(degVal) {
      const deg = ((Number(degVal) % 360) + 360) % 360;
      compassState.headingDeg = deg;
      const slider = document.getElementById('b13CompassSlider');
      if (slider) slider.value = String(Math.round(deg));
      this.syncCompassVisuals(deg);
    },

    syncCompassVisuals(deg) {
      const wheel = document.getElementById('b13CompassWheel');
      const degNum = document.getElementById('b13CompassDegNum');
      const dirCode = document.getElementById('b13CompassDirCode');
      const verdictMount = document.getElementById('b13VastuVerdictMount');
      const roomsMount = document.getElementById('b13VastuRoomsMount');
      const sunMount = document.getElementById('b13SunMeterMount');

      const zone = this.getVastuZoneForDegree(deg);

      if (wheel) {
        wheel.style.transform = `rotate3d(0, 0, 1, -${deg.toFixed(1)}deg)`;
      }
      if (degNum) degNum.textContent = `${Math.round(deg)}°`;
      if (dirCode) dirCode.textContent = zone.code;

      if (verdictMount) {
        verdictMount.innerHTML = `
          <div class="vastu-verdict-head">
            <strong>${zone.name}</strong>
            <span class="vastu-score-chip">${zone.score}</span>
          </div>
          <p>${zone.verdict}</p>
        `;
      }

      if (roomsMount) {
        roomsMount.innerHTML = `
          <div class="vastu-room-tile"><span>🚪 Main Gate / Entrance</span><strong>${zone.entrance}</strong></div>
          <div class="vastu-room-tile"><span>🔥 Kitchen (Agni Zone)</span><strong>${zone.kitchen}</strong></div>
          <div class="vastu-room-tile"><span>🛏️ Master Bedroom</span><strong>${zone.masterBed}</strong></div>
          <div class="vastu-room-tile"><span>💧 Borewell / Water Tank</span><strong>${zone.waterBore}</strong></div>
        `;
      }

      if (sunMount) {
        sunMount.innerHTML = `
          <div class="sun-meter-icon">☀️</div>
          <div>
            <strong>Natural Sunlight &amp; Thermal Comfort</strong>
            <p>${zone.sunLight}</p>
          </div>
        `;
      }
    },

    async toggleHardwareSensor() {
      if (compassState.sensorActive) {
        this.stopHardwareSensor();
        const bodyEl = document.getElementById('featureStageBody');
        if (bodyEl) this.renderVastuCompassWorkspace(bodyEl);
        return;
      }

      if (typeof window.DeviceOrientationEvent === 'undefined') {
        window.BhumiApp.showToast('Is device par compass sensor nahi hai — manual slider use karein');
        return;
      }

      // iOS 13+ requires explicit user-gesture permission
      if (typeof window.DeviceOrientationEvent.requestPermission === 'function') {
        try {
          const perm = await window.DeviceOrientationEvent.requestPermission();
          if (perm !== 'granted') {
            window.BhumiApp.showToast('Compass sensor permission denied');
            return;
          }
        } catch (e) {
          window.BhumiApp.showToast('Sensor permission error — manual slider use karein');
          return;
        }
      }

      compassState.sensorActive = true;
      compassState.orientationHandler = (event) => {
        let heading = null;
        if (typeof event.webkitCompassHeading === 'number') {
          heading = event.webkitCompassHeading;
        } else if (typeof event.alpha === 'number') {
          heading = (360 - event.alpha) % 360;
        }
        if (heading !== null && isFinite(heading)) {
          // Smooth low-pass interpolation at 60fps
          compassState.headingDeg = compassState.headingDeg * 0.75 + heading * 0.25;
          this.syncCompassVisuals(compassState.headingDeg);
        }
      };

      window.addEventListener('deviceorientationabsolute', compassState.orientationHandler, true);
      window.addEventListener('deviceorientation', compassState.orientationHandler, true);

      const bodyEl = document.getElementById('featureStageBody');
      if (bodyEl) this.renderVastuCompassWorkspace(bodyEl);
      window.BhumiApp.showToast('Live Compass Sensor Active! Phone ko ghumayein');
    },

    stopHardwareSensor() {
      compassState.sensorActive = false;
      if (compassState.orientationHandler) {
        window.removeEventListener('deviceorientationabsolute', compassState.orientationHandler, true);
        window.removeEventListener('deviceorientation', compassState.orientationHandler, true);
        compassState.orientationHandler = null;
      }
    }
  };

  window.BhumiEmiVastu = BhumiEmiVastu;
  document.addEventListener('DOMContentLoaded', () => BhumiEmiVastu.init());
})(window);
