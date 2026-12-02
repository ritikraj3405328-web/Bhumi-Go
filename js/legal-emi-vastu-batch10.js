/**
 * ============================================================================
 * BHUMI-GO LEGAL PDF, FINANCE & 60FPS SENSOR TOOLS ENGINE (BATCH 10 — UNCUT)
 * - Registers 5 High-Utility Tools inside window.BhumiToolsRegistry:
 *   1. 'rent-agreement': Free 11-Month Residential Rent Agreement PDF Maker
 *   2. 'police-verification': Tenant Police Verification Form (DPDP Privacy Safe)
 *   3. 'hra-receipt': Digital HRA Tax-Saving Rent Receipt Generator (PNG + A4 PDF)
 *   4. 'emi-calculator': Home Loan EMI & State Stamp Duty / Registry Calculator
 *   5. 'vastu-compass': True 60fps requestAnimationFrame Vastu & Sun Compass
 * - Uses BhumiRouter.printDocumentHTML() for clean Android & Desktop A4 PDF export
 * ============================================================================
 */

(function (window) {
  'use strict';

  function getTodayISOString() {
    return new Date().toISOString().split('T')[0];
  }

  function formatIndianDate(iso) {
    if (!iso) {
      return new Date().toLocaleDateString('en-IN', {
        day: '2-digit',
        month: 'short',
        year: 'numeric'
      });
    }
    const d = new Date(`${iso}T00:00:00`);
    return d.toLocaleDateString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric'
    });
  }

  /* ==========================================================================
     STATE STORES FOR ALL 5 TOOLS
     ========================================================================== */
  let agreementState = {
    city: 'Patna, Bihar',
    startDate: getTodayISOString(),
    durationMonths: '11',
    landlordName: 'Rajesh Verma',
    landlordParent: 'Late S. P. Verma',
    landlordAddress: 'House No. 42, Boring Road, Patna',
    tenantName: 'Amit Kumar',
    tenantParent: 'Ramesh Prasad',
    tenantPermanentAddress: 'Station Road, Gaya, Bihar',
    rentedAddress: '1st Floor, 3BHK Flat, Boring Road, Patna',
    monthlyRent: '14500',
    securityDeposit: '14500',
    noticeDays: '30'
  };

  let policeState = {
    policeStation: 'S.K. Puri Police Station',
    districtCity: 'Patna, Bihar',
    moveInDate: getTodayISOString(),
    landlordName: 'Rajesh Verma',
    landlordMobile: '9835241890',
    landlordAddress: 'House No. 42, Boring Road, Patna',
    tenantName: 'Amit Kumar',
    tenantParent: 'Ramesh Prasad',
    tenantMobile: '9123456780',
    tenantPermanentAddress: 'Village/Mohalla Rampur, Dist. Gaya, Bihar - 823001',
    idProofType: 'Aadhaar Card',
    idLastFour: '4829',
    occupation: 'Private Job / Software Engineer',
    workplaceOrCollege: 'Boring Road IT Park, Patna',
    familyCount: '2 (Self + Spouse)'
  };

  let hraState = {
    receiptNo: `BG-HRA-${Math.floor(1000 + Math.random() * 8999)}`,
    receiptDate: getTodayISOString(),
    tenantName: 'Amit Kumar',
    landlordName: 'Rajesh Verma',
    landlordPan: '',
    rentedAddress: 'Flat 101, Boring Road, Patna, Bihar',
    monthlyRent: '14500',
    monthsCount: '1',
    periodLabel: 'December 2026',
    paymentMode: 'UPI / Bank Transfer'
  };

  const STATE_STAMP_RATES = {
    bihar: {
      id: 'bihar',
      label: 'Bihar (Patna)',
      female: { stamp: 5.7, reg: 1.9, note: 'Bihar Govt: Female buyer / Female-to-Female registry concession included' },
      male: { stamp: 6.3, reg: 2.1, note: 'Bihar Standard Male Buyer Stamp Duty (6.3%) + Registration Fee (2.1%)' },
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

  let emiCalcState = {
    propertyPrice: 4000000,
    downPaymentPct: 20,
    interestRate: 8.5,
    tenureYears: 20,
    stateId: 'bihar',
    buyerType: 'female'
  };

  const VASTU_DIRECTIONS = [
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

  let compassRuntime = {
    targetDeg: 45,
    renderedDeg: 45,
    sensorLive: false,
    listenerFn: null,
    rafId: null,
    lastZoneCode: ''
  };

  const BhumiLegalEmiVastu = {
    init() {
      this.registerAllFiveTools();
      this.bindRouterCleanup();
    },

    bindRouterCleanup() {
      if (!window.BhumiRouter) return;
      window.BhumiRouter.onOverlayChange((action, overlayName) => {
        if (overlayName === 'tool' && action === 'close') {
          this.stopCompassEngine();
        }
      });
    },

    prefillFromGoogleUser() {
      const user = window.BhumiCloud ? window.BhumiCloud.getUser() : null;
      if (!user) return;
      if (user.name) {
        agreementState.tenantName = user.name;
        policeState.tenantName = user.name;
        hraState.tenantName = user.name;
      }
      if (user.mobile) {
        policeState.tenantMobile = user.mobile;
      }
    },

    registerAllFiveTools() {
      window.BhumiToolsRegistry = window.BhumiToolsRegistry || {};

      window.BhumiToolsRegistry['rent-agreement'] = (workspaceEl) => {
        this.stopCompassEngine();
        this.prefillFromGoogleUser();
        this.renderRentAgreementTool(workspaceEl);
      };

      window.BhumiToolsRegistry['police-verification'] = (workspaceEl) => {
        this.stopCompassEngine();
        this.prefillFromGoogleUser();
        this.renderPoliceVerificationTool(workspaceEl);
      };

      window.BhumiToolsRegistry['hra-receipt'] = (workspaceEl) => {
        this.stopCompassEngine();
        this.prefillFromGoogleUser();
        this.renderHraReceiptTool(workspaceEl);
      };

      window.BhumiToolsRegistry['emi-calculator'] = (workspaceEl) => {
        this.stopCompassEngine();
        this.renderEmiCalculatorTool(workspaceEl);
      };

      window.BhumiToolsRegistry['vastu-compass'] = (workspaceEl) => {
        this.renderVastuCompassTool(workspaceEl);
      };
    },

    /* ========================================================================
       TOOL 1: FREE 11-MONTH RENT AGREEMENT PDF MAKER ('rent-agreement')
       ======================================================================== */
    autoFillAgreementFromProp(propId) {
      if (!window.BhumiHomeFeed) return;
      const prop = window.BhumiHomeFeed.getPropertyById(propId);
      if (!prop) return;

      agreementState.landlordName = prop.ownerName || agreementState.landlordName;
      agreementState.rentedAddress = `${prop.title}, ${prop.location}`;
      agreementState.monthlyRent = String(prop.priceValue || 10000);
      agreementState.securityDeposit = String(prop.priceValue || 10000);

      const ws = document.getElementById('activeToolWorkspaceMount');
      if (ws) this.renderRentAgreementTool(ws);
    },

    renderRentAgreementTool(workspaceEl) {
      if (!workspaceEl) return;
      const s = window.BhumiSecurity.sanitize;
      const rentProps = window.BhumiHomeFeed
        ? window.BhumiHomeFeed.getAllProperties().filter((p) => p.mode === 'rent')
        : [];

      const autoSelectHTML =
        rentProps.length > 0
          ? `
          <div class="wiz-field-group">
            <label class="wiz-label">Quick Auto-Fill From Bhumi-Go Rental Property</label>
            <select class="tool-select" onchange="BhumiLegalEmiVastu.autoFillAgreementFromProp(this.value)">
              <option value="">-- Choose a Property (Optional) --</option>
              ${rentProps
                .map(
                  (p) =>
                    `<option value="${s(p.id)}">${s(p.id)} — ${s(p.title)} (${s(p.priceText)})</option>`
                )
                .join('')}
            </select>
          </div>
        `
          : '';

      workspaceEl.innerHTML = `
        <div class="tool-hero-banner">
          <span class="tool-hero-badge">FREE LEGAL PDF • 11-MONTH STANDARD</span>
          <h3>Free Rent Agreement PDF Maker</h3>
          <p>Landlord aur Tenant ki details bharein aur turant ready-to-print A4 Rent Agreement PDF download karein. ₹100 / ₹500 e-Stamp par print ke liye upyukt.</p>
        </div>

        <div class="tool-work-card">
          <div class="tool-card-heading"><span>1. Agreement &amp; Party Details</span></div>
          ${autoSelectHTML}

          <div class="tool-grid-2">
            <div>
              <label class="wiz-label">City &amp; State</label>
              <input type="text" class="tool-number-input" value="${s(agreementState.city)}" oninput="BhumiLegalEmiVastu.updateAgreement('city', this.value)" />
            </div>
            <div>
              <label class="wiz-label">Agreement Start Date</label>
              <input type="date" class="tool-number-input" value="${agreementState.startDate}" onchange="BhumiLegalEmiVastu.updateAgreement('startDate', this.value)" />
            </div>
          </div>

          <div class="tool-grid-2">
            <div>
              <label class="wiz-label">Landlord (Owner) Name</label>
              <input type="text" class="tool-number-input" value="${s(agreementState.landlordName)}" oninput="BhumiLegalEmiVastu.updateAgreement('landlordName', this.value)" />
            </div>
            <div>
              <label class="wiz-label">Owner Father / Spouse</label>
              <input type="text" class="tool-number-input" value="${s(agreementState.landlordParent)}" oninput="BhumiLegalEmiVastu.updateAgreement('landlordParent', this.value)" />
            </div>
          </div>

          <div class="tool-grid-2">
            <div>
              <label class="wiz-label">Tenant (Kirayedar) Name</label>
              <input type="text" class="tool-number-input" value="${s(agreementState.tenantName)}" oninput="BhumiLegalEmiVastu.updateAgreement('tenantName', this.value)" />
            </div>
            <div>
              <label class="wiz-label">Tenant Father / Spouse</label>
              <input type="text" class="tool-number-input" value="${s(agreementState.tenantParent)}" oninput="BhumiLegalEmiVastu.updateAgreement('tenantParent', this.value)" />
            </div>
          </div>

          <div class="wiz-field-group">
            <label class="wiz-label">Tenant Permanent Home Address</label>
            <div class="wiz-input-wrap">
              <input type="text" value="${s(agreementState.tenantPermanentAddress)}" oninput="BhumiLegalEmiVastu.updateAgreement('tenantPermanentAddress', this.value)" />
            </div>
          </div>

          <div class="wiz-field-group">
            <label class="wiz-label">Rented Property Full Address</label>
            <div class="wiz-input-wrap">
              <input type="text" value="${s(agreementState.rentedAddress)}" oninput="BhumiLegalEmiVastu.updateAgreement('rentedAddress', this.value)" />
            </div>
          </div>

          <div class="tool-grid-2">
            <div>
              <label class="wiz-label">Monthly Rent (₹)</label>
              <input type="number" class="tool-number-input" value="${agreementState.monthlyRent}" oninput="BhumiLegalEmiVastu.updateAgreement('monthlyRent', this.value)" />
            </div>
            <div>
              <label class="wiz-label">Security Deposit (₹)</label>
              <input type="number" class="tool-number-input" value="${agreementState.securityDeposit}" oninput="BhumiLegalEmiVastu.updateAgreement('securityDeposit', this.value)" />
            </div>
          </div>

          <div class="tool-grid-2" style="margin-bottom: 0;">
            <div>
              <label class="wiz-label">Duration (Months)</label>
              <select class="tool-select" onchange="BhumiLegalEmiVastu.updateAgreement('durationMonths', this.value)">
                <option value="11" ${agreementState.durationMonths === '11' ? 'selected' : ''}>11 Months (Standard)</option>
                <option value="12" ${agreementState.durationMonths === '12' ? 'selected' : ''}>12 Months (1 Year)</option>
                <option value="6" ${agreementState.durationMonths === '6' ? 'selected' : ''}>6 Months</option>
              </select>
            </div>
            <div>
              <label class="wiz-label">Notice Period (Days)</label>
              <select class="tool-select" onchange="BhumiLegalEmiVastu.updateAgreement('noticeDays', this.value)">
                <option value="30" ${agreementState.noticeDays === '30' ? 'selected' : ''}>30 Days (1 Month)</option>
                <option value="15" ${agreementState.noticeDays === '15' ? 'selected' : ''}>15 Days</option>
                <option value="60" ${agreementState.noticeDays === '60' ? 'selected' : ''}>60 Days</option>
              </select>
            </div>
          </div>
        </div>

        <div class="legal-a4-preview-stage" id="b10AgreementLiveMount">
          ${this.buildRentAgreementSheetHTML()}
        </div>

        <div class="poster-export-actions">
          <button
            type="button"
            class="bg-cta-green"
            style="width: 100%; height: 44px; font-size: 13px;"
            onclick="BhumiLegalEmiVastu.printRentAgreement()"
          >
            🖨️ Print / Save A4 PDF
          </button>
          <button
            type="button"
            class="btn-direct-whatsapp"
            style="width: 100%; height: 44px;"
            onclick="BhumiLegalEmiVastu.shareAgreementWhatsApp()"
          >
            💬 Share on WhatsApp
          </button>
        </div>
      `;
    },

    updateAgreement(key, val) {
      agreementState[key] = val;
      const mount = document.getElementById('b10AgreementLiveMount');
      if (mount) mount.innerHTML = this.buildRentAgreementSheetHTML();
    },

    buildRentAgreementSheetHTML() {
      const s = window.BhumiSecurity.sanitize;
      const rentVal = Number(agreementState.monthlyRent) || 0;
      const depVal = Number(agreementState.securityDeposit) || 0;

      return `
        <div class="legal-a4-sheet">
          <div class="legal-estamp-box">
            <span>Space for Non-Judicial e-Stamp Paper (₹100 / ₹500)</span>
          </div>

          <div class="legal-doc-heading">Residential Rent Agreement</div>
          <div class="legal-doc-dateline">
            Executed at ${s(agreementState.city)} on ${formatIndianDate(agreementState.startDate)}
          </div>

          <div class="legal-party-card">
            <strong>First Party (Landlord / Owner)</strong>
            Mr./Ms. <b>${s(agreementState.landlordName)}</b>, S/o, D/o, W/o ${s(agreementState.landlordParent)}, residing at ${s(agreementState.landlordAddress)} (hereinafter referred to as the "OWNER").
          </div>

          <div class="legal-party-card">
            <strong>Second Party (Tenant / Lessee)</strong>
            Mr./Ms. <b>${s(agreementState.tenantName)}</b>, S/o, D/o, W/o ${s(agreementState.tenantParent)}, permanent resident of ${s(agreementState.tenantPermanentAddress)} (hereinafter referred to as the "TENANT").
          </div>

          <p>
            Whereas the Owner is the lawful owner of the residential premises situated at <b>${s(agreementState.rentedAddress)}</b> and has agreed to let out the said premises to the Tenant on the following mutually agreed terms:
          </p>

          <ol class="legal-clause-ol">
            <li><b>Tenancy Duration:</b> This tenancy shall remain valid for <b>${s(agreementState.durationMonths)} months</b> commencing from <b>${formatIndianDate(agreementState.startDate)}</b>.</li>
            <li><b>Monthly Rent:</b> The Tenant shall pay a monthly rent of <b>₹${rentVal.toLocaleString('en-IN')}/-</b> on or before the 7th day of every English calendar month via UPI, Bank Transfer, or Cash against receipt.</li>
            <li><b>Refundable Security Deposit:</b> The Tenant has paid an interest-free refundable security deposit of <b>₹${depVal.toLocaleString('en-IN')}/-</b>, refundable at the time of handing over vacant peaceful possession after adjusting unpaid electricity/damage dues, if any.</li>
            <li><b>Electricity &amp; Water:</b> Electricity charges shall be paid by the Tenant as per actual sub-meter reading.</li>
            <li><b>Residential Use Only:</b> The premises shall be used strictly for residential living and shall not be sub-let to any third party without written consent of the Owner.</li>
            <li><b>Notice Period:</b> Either party may terminate this agreement by giving <b>${s(agreementState.noticeDays)} days</b> prior written notice.</li>
          </ol>

          <div class="legal-signatures-grid">
            <div class="legal-sign-col">
              <div class="legal-sign-blank"></div>
              <strong>${s(agreementState.landlordName)}</strong>
              <span>Signature of Landlord (Owner)</span>
            </div>
            <div class="legal-sign-col">
              <div class="legal-sign-blank"></div>
              <strong>${s(agreementState.tenantName)}</strong>
              <span>Signature of Tenant</span>
            </div>
          </div>

          <div class="legal-signatures-grid" style="margin-top: 12px; border-top: none;">
            <div class="legal-sign-col">
              <div class="legal-sign-blank" style="height: 24px;"></div>
              <span>Witness 1 (Name &amp; Sign)</span>
            </div>
            <div class="legal-sign-col">
              <div class="legal-sign-blank" style="height: 24px;"></div>
              <span>Witness 2 (Name &amp; Sign)</span>
            </div>
          </div>

          <div class="legal-doc-footnote">
            Generated via Bhumi-Go Free Legal PDF Utility • Direct Owner Rental Platform
          </div>
        </div>
      `;
    },

    printRentAgreement() {
      window.BhumiRouter.printDocumentHTML(this.buildRentAgreementSheetHTML());
    },

    shareAgreementWhatsApp() {
      const text =
        `📄 *Rent Agreement Draft (Bhumi-Go)*\n` +
        `• Owner: ${agreementState.landlordName}\n` +
        `• Tenant: ${agreementState.tenantName}\n` +
        `• Property: ${agreementState.rentedAddress}\n` +
        `• Monthly Rent: ₹${Number(agreementState.monthlyRent || 0).toLocaleString('en-IN')} | Deposit: ₹${Number(agreementState.securityDeposit || 0).toLocaleString('en-IN')}\n` +
        `• Duration: ${agreementState.durationMonths} Months (Start: ${formatIndianDate(agreementState.startDate)})\n` +
        `👉 Apna free Rent Agreement PDF banayein Bhumi-Go par: ${window.location.origin}${window.location.pathname}#more/tool/rent-agreement`;

      if (navigator.share) {
        navigator.share({ title: 'Rent Agreement Draft — Bhumi-Go', text }).catch(() => {});
      } else if (navigator.clipboard) {
        navigator.clipboard.writeText(text);
        window.BhumiRouter.showToast('Rent Agreement summary copied for WhatsApp! ✓');
      }
    },

    /* ========================================================================
       TOOL 2: TENANT POLICE VERIFICATION FORM GENERATOR ('police-verification')
       ======================================================================== */
    renderPoliceVerificationTool(workspaceEl) {
      if (!workspaceEl) return;
      const s = window.BhumiSecurity.sanitize;

      workspaceEl.innerHTML = `
        <div class="tool-hero-banner">
          <span class="tool-hero-badge">LANDLORD SAFETY &amp; COMPLIANCE • DPDP SAFE</span>
          <h3>Tenant Police Verification Form</h3>
          <p>Naye kirayedar ko room dene se pehle local Thana / Police Station mein jama karne wala Kirayedar Satyapan Form taiyar karein.</p>
        </div>

        <div class="tool-work-card">
          <div class="tool-card-heading"><span>1. Police Station &amp; Landlord Info</span></div>

          <div class="tool-grid-2">
            <div>
              <label class="wiz-label">Local Police Station (Thana)</label>
              <input type="text" class="tool-number-input" value="${s(policeState.policeStation)}" oninput="BhumiLegalEmiVastu.updatePolice('policeStation', this.value)" />
            </div>
            <div>
              <label class="wiz-label">District &amp; State</label>
              <input type="text" class="tool-number-input" value="${s(policeState.districtCity)}" oninput="BhumiLegalEmiVastu.updatePolice('districtCity', this.value)" />
            </div>
          </div>

          <div class="tool-grid-2">
            <div>
              <label class="wiz-label">Owner / Landlord Name</label>
              <input type="text" class="tool-number-input" value="${s(policeState.landlordName)}" oninput="BhumiLegalEmiVastu.updatePolice('landlordName', this.value)" />
            </div>
            <div>
              <label class="wiz-label">Owner Mobile</label>
              <input type="tel" class="tool-number-input" value="${s(policeState.landlordMobile)}" oninput="BhumiLegalEmiVastu.updatePolice('landlordMobile', this.value)" />
            </div>
          </div>

          <div class="wiz-field-group" style="margin-bottom: 0;">
            <label class="wiz-label">Rented House / Flat Address</label>
            <div class="wiz-input-wrap">
              <input type="text" value="${s(policeState.landlordAddress)}" oninput="BhumiLegalEmiVastu.updatePolice('landlordAddress', this.value)" />
            </div>
          </div>
        </div>

        <div class="tool-work-card">
          <div class="tool-card-heading"><span>2. Tenant (Kirayedar) Details</span></div>

          <div class="tool-grid-2">
            <div>
              <label class="wiz-label">Tenant Full Name</label>
              <input type="text" class="tool-number-input" value="${s(policeState.tenantName)}" oninput="BhumiLegalEmiVastu.updatePolice('tenantName', this.value)" />
            </div>
            <div>
              <label class="wiz-label">Father / Spouse Name</label>
              <input type="text" class="tool-number-input" value="${s(policeState.tenantParent)}" oninput="BhumiLegalEmiVastu.updatePolice('tenantParent', this.value)" />
            </div>
          </div>

          <div class="tool-grid-2">
            <div>
              <label class="wiz-label">Tenant Mobile</label>
              <input type="tel" class="tool-number-input" value="${s(policeState.tenantMobile)}" oninput="BhumiLegalEmiVastu.updatePolice('tenantMobile', this.value)" />
            </div>
            <div>
              <label class="wiz-label">Shifting / Move-In Date</label>
              <input type="date" class="tool-number-input" value="${policeState.moveInDate}" onchange="BhumiLegalEmiVastu.updatePolice('moveInDate', this.value)" />
            </div>
          </div>

          <div class="wiz-field-group">
            <label class="wiz-label">Permanent Home Village / City Address</label>
            <div class="wiz-input-wrap">
              <input type="text" value="${s(policeState.tenantPermanentAddress)}" oninput="BhumiLegalEmiVastu.updatePolice('tenantPermanentAddress', this.value)" />
            </div>
          </div>

          <div class="tool-grid-2">
            <div>
              <label class="wiz-label">Photo ID Proof Type</label>
              <select class="tool-select" onchange="BhumiLegalEmiVastu.updatePolice('idProofType', this.value)">
                <option value="Aadhaar Card" ${policeState.idProofType === 'Aadhaar Card' ? 'selected' : ''}>Aadhaar Card</option>
                <option value="Voter ID (EPIC)" ${policeState.idProofType === 'Voter ID (EPIC)' ? 'selected' : ''}>Voter ID (EPIC)</option>
                <option value="Driving License" ${policeState.idProofType === 'Driving License' ? 'selected' : ''}>Driving License</option>
                <option value="Passport" ${policeState.idProofType === 'Passport' ? 'selected' : ''}>Passport</option>
              </select>
            </div>
            <div>
              <label class="wiz-label">Last 4 Digits of ID (DPDP Safe)</label>
              <input type="text" maxlength="4" class="tool-number-input" value="${s(policeState.idLastFour)}" oninput="BhumiLegalEmiVastu.updatePolice('idLastFour', this.value)" />
            </div>
          </div>

          <div class="tool-grid-2" style="margin-bottom: 0;">
            <div>
              <label class="wiz-label">Occupation / Student</label>
              <input type="text" class="tool-number-input" value="${s(policeState.occupation)}" oninput="BhumiLegalEmiVastu.updatePolice('occupation', this.value)" />
            </div>
            <div>
              <label class="wiz-label">Office / College Name</label>
              <input type="text" class="tool-number-input" value="${s(policeState.workplaceOrCollege)}" oninput="BhumiLegalEmiVastu.updatePolice('workplaceOrCollege', this.value)" />
            </div>
          </div>
        </div>

        <div class="legal-a4-preview-stage" id="b10PoliceLiveMount">
          ${this.buildPoliceVerificationSheetHTML()}
        </div>

        <button
          type="button"
          class="bg-cta-green"
          style="width: 100%; height: 44px; font-size: 13.5px;"
          onclick="BhumiLegalEmiVastu.printPoliceForm()"
        >
          🖨️ Print / Save Tenant Verification A4 PDF
        </button>
      `;
    },

    updatePolice(key, val) {
      policeState[key] = val;
      const mount = document.getElementById('b10PoliceLiveMount');
      if (mount) mount.innerHTML = this.buildPoliceVerificationSheetHTML();
    },

    buildPoliceVerificationSheetHTML() {
      const s = window.BhumiSecurity.sanitize;
      return `
        <div class="legal-a4-sheet">
          <div style="display: flex; justify-content: space-between; align-items: flex-start; gap: 10px; margin-bottom: 10px;">
            <div>
              <strong>To,</strong><br />
              The Station House Officer (SHO),<br />
              <b>${s(policeState.policeStation)}</b>, ${s(policeState.districtCity)}
            </div>
            <div style="width: 72px; height: 86px; border: 1.5px dashed #6B7280; border-radius: 6px; display: flex; align-items: center; justify-content: center; text-align: center; font-size: 9.5px; color: #6B7280; padding: 4px; flex-shrink: 0;">
              Affix Tenant Passport Photo
            </div>
          </div>

          <div class="legal-doc-heading">Tenant Information &amp; Verification Form</div>
          <div class="legal-doc-dateline">Date of Submission: ${formatIndianDate(getTodayISOString())}</div>

          <table class="legal-data-table">
            <tr><th>Landlord / Owner Name</th><td>${s(policeState.landlordName)} (Mob: +91 ${s(policeState.landlordMobile)})</td></tr>
            <tr><th>Rented Premises Address</th><td>${s(policeState.landlordAddress)}</td></tr>
            <tr><th>Tenant Full Name</th><td><b>${s(policeState.tenantName)}</b></td></tr>
            <tr><th>Father / Spouse Name</th><td>${s(policeState.tenantParent)}</td></tr>
            <tr><th>Tenant Mobile Number</th><td>+91 ${s(policeState.tenantMobile)}</td></tr>
            <tr><th>Tenancy Start Date</th><td>${formatIndianDate(policeState.moveInDate)}</td></tr>
            <tr><th>Permanent Home Address</th><td>${s(policeState.tenantPermanentAddress)}</td></tr>
            <tr><th>ID Proof Attached</th><td>${s(policeState.idProofType)} (Ending with XXXX-${s(policeState.idLastFour)})</td></tr>
            <tr><th>Occupation &amp; Office/College</th><td>${s(policeState.occupation)} — ${s(policeState.workplaceOrCollege)}</td></tr>
            <tr><th>Family / Co-Occupants</th><td>${s(policeState.familyCount)}</td></tr>
          </table>

          <p style="font-size: 11px; color: #374151;">
            <b>Declaration:</b> We hereby declare that the particulars stated above are true and self-attested copies of photo identity proof are enclosed herewith for official police record verification.
          </p>

          <div class="legal-signatures-grid">
            <div class="legal-sign-col">
              <div class="legal-sign-blank"></div>
              <strong>${s(policeState.tenantName)}</strong>
              <span>Signature of Tenant</span>
            </div>
            <div class="legal-sign-col">
              <div class="legal-sign-blank"></div>
              <strong>${s(policeState.landlordName)}</strong>
              <span>Signature of Landlord</span>
            </div>
          </div>

          <div class="legal-doc-footnote">
            Prepared via Bhumi-Go Tenant Safety Utility • Attach Self-Attested ID Copy
          </div>
        </div>
      `;
    },

    printPoliceForm() {
      window.BhumiRouter.printDocumentHTML(this.buildPoliceVerificationSheetHTML());
    },

    /* ========================================================================
       TOOL 3: DIGITAL HRA RENT RECEIPT GENERATOR ('hra-receipt')
       ======================================================================== */
    renderHraReceiptTool(workspaceEl) {
      if (!workspaceEl) return;
      const s = window.BhumiSecurity.sanitize;

      workspaceEl.innerHTML = `
        <div class="tool-hero-banner">
          <span class="tool-hero-badge">INCOME TAX HRA SLIP • REVENUE STAMP READY</span>
          <h3>Digital HRA Rent Receipt Generator</h3>
          <p>Employer ko HRA tax exemption proof dene ke liye official monthly ya quarterly Rent Receipt Slip turant banayein.</p>
        </div>

        <div class="tool-work-card">
          <div class="tool-card-heading">
            <span>1. Rent Receipt Details</span>
            <span class="bg-zero-pill">${s(hraState.receiptNo)}</span>
          </div>

          <div class="tool-grid-2">
            <div>
              <label class="wiz-label">Tenant (Employee) Name</label>
              <input type="text" class="tool-number-input" value="${s(hraState.tenantName)}" oninput="BhumiLegalEmiVastu.updateHra('tenantName', this.value)" />
            </div>
            <div>
              <label class="wiz-label">Landlord (Owner) Name</label>
              <input type="text" class="tool-number-input" value="${s(hraState.landlordName)}" oninput="BhumiLegalEmiVastu.updateHra('landlordName', this.value)" />
            </div>
          </div>

          <div class="tool-grid-2">
            <div>
              <label class="wiz-label">Monthly Rent (₹)</label>
              <input type="number" class="tool-number-input" value="${hraState.monthlyRent}" oninput="BhumiLegalEmiVastu.updateHra('monthlyRent', this.value)" />
            </div>
            <div>
              <label class="wiz-label">No. of Months Paid</label>
              <select class="tool-select" onchange="BhumiLegalEmiVastu.updateHra('monthsCount', this.value)">
                <option value="1" ${hraState.monthsCount === '1' ? 'selected' : ''}>1 Month</option>
                <option value="3" ${hraState.monthsCount === '3' ? 'selected' : ''}>3 Months (Quarterly)</option>
                <option value="6" ${hraState.monthsCount === '6' ? 'selected' : ''}>6 Months (Half-Yearly)</option>
                <option value="12" ${hraState.monthsCount === '12' ? 'selected' : ''}>12 Months (Annual)</option>
              </select>
            </div>
          </div>

          <div class="tool-grid-2">
            <div>
              <label class="wiz-label">Rent Period Label</label>
              <input type="text" class="tool-number-input" placeholder="e.g. Dec 2026 or Oct–Dec 2026" value="${s(hraState.periodLabel)}" oninput="BhumiLegalEmiVastu.updateHra('periodLabel', this.value)" />
            </div>
            <div>
              <label class="wiz-label">Receipt Date</label>
              <input type="date" class="tool-number-input" value="${hraState.receiptDate}" onchange="BhumiLegalEmiVastu.updateHra('receiptDate', this.value)" />
            </div>
          </div>

          <div class="wiz-field-group">
            <label class="wiz-label">Rented House Address</label>
            <div class="wiz-input-wrap">
              <input type="text" value="${s(hraState.rentedAddress)}" oninput="BhumiLegalEmiVastu.updateHra('rentedAddress', this.value)" />
            </div>
          </div>

          <div class="tool-grid-2" style="margin-bottom: 0;">
            <div>
              <label class="wiz-label">Payment Mode &amp; Ref</label>
              <input type="text" class="tool-number-input" value="${s(hraState.paymentMode)}" oninput="BhumiLegalEmiVastu.updateHra('paymentMode', this.value)" />
            </div>
            <div>
              <label class="wiz-label">Owner PAN (If Annual &gt; ₹1L)</label>
              <input type="text" maxlength="10" placeholder="Optional (e.g. ABCDE1234F)" class="tool-number-input" style="text-transform: uppercase;" value="${s(hraState.landlordPan)}" oninput="BhumiLegalEmiVastu.updateHra('landlordPan', this.value.toUpperCase())" />
            </div>
          </div>
        </div>

        <div class="legal-a4-preview-stage" id="b10HraLiveMount">
          ${this.buildHraReceiptSheetHTML()}
        </div>

        <div class="poster-export-actions">
          <button
            type="button"
            class="bg-cta-green"
            style="width: 100%; height: 44px; font-size: 13px;"
            onclick="BhumiLegalEmiVastu.downloadHraReceiptPNG()"
          >
            ⬇️ Save Receipt Image
          </button>
          <button
            type="button"
            class="wiz-btn-secondary"
            style="width: 100%; height: 44px;"
            onclick="BhumiLegalEmiVastu.printHraReceipt()"
          >
            🖨️ Print / Save PDF
          </button>
        </div>
      `;
    },

    updateHra(key, val) {
      hraState[key] = val;
      const mount = document.getElementById('b10HraLiveMount');
      if (mount) mount.innerHTML = this.buildHraReceiptSheetHTML();
    },

    buildHraReceiptSheetHTML() {
      const s = window.BhumiSecurity.sanitize;
      const monthly = Number(hraState.monthlyRent) || 0;
      const months = Number(hraState.monthsCount) || 1;
      const totalPaid = monthly * months;

      return `
        <div class="legal-a4-sheet">
          <div class="hra-slip-frame">
            <div class="hra-slip-header">
              <div>
                <h4>House Rent Receipt</h4>
                <span style="font-size: 10px; color: #4B5563;">Under Section 10(13A) of Income Tax Act</span>
              </div>
              <span class="hra-serial-pill">${s(hraState.receiptNo)}</span>
            </div>

            <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 8px; flex-wrap: wrap; gap: 6px;">
              <div class="hra-amount-banner">Received: ₹${totalPaid.toLocaleString('en-IN')}/-</div>
              <span style="font-size: 11.5px; font-weight: 700; color: #374151;">Date: ${formatIndianDate(hraState.receiptDate)}</span>
            </div>

            <p style="font-size: 12px; color: #111827; line-height: 1.62; margin: 8px 0 12px;">
              Received with thanks from Mr./Ms. <b>${s(hraState.tenantName)}</b> a sum of <b>₹${totalPaid.toLocaleString('en-IN')}/-</b> (@ ₹${monthly.toLocaleString('en-IN')}/month × ${months} ${months > 1 ? 'months' : 'month'}) via <b>${s(hraState.paymentMode)}</b> towards residential house rent for the period <b>${s(hraState.periodLabel)}</b> in respect of premises situated at:
            </p>

            <div class="legal-party-card">
              <strong>Rented Residential Address</strong>
              ${s(hraState.rentedAddress)}
            </div>

            <div style="display: flex; align-items: flex-end; justify-content: space-between; gap: 12px; margin-top: 16px;">
              <div style="font-size: 11.5px; color: #374151;">
                <div><b>Landlord Name:</b> ${s(hraState.landlordName)}</div>
                ${hraState.landlordPan ? `<div><b>Landlord PAN:</b> ${s(hraState.landlordPan)}</div>` : ''}
              </div>

              <div style="text-align: center;">
                <div class="revenue-stamp-placeholder">Affix ₹1 Revenue Stamp (If Cash &gt; ₹5,000)</div>
                <strong style="font-size: 11.5px;">${s(hraState.landlordName)}</strong><br />
                <span style="font-size: 9.5px; color: #6B7280;">Landlord Signature</span>
              </div>
            </div>
          </div>

          <div class="legal-doc-footnote">
            Generated Free via Bhumi-Go HRA Rent Receipt Utility
          </div>
        </div>
      `;
    },

    printHraReceipt() {
      window.BhumiRouter.printDocumentHTML(this.buildHraReceiptSheetHTML());
    },

    downloadHraReceiptPNG() {
      const monthly = Number(hraState.monthlyRent) || 0;
      const months = Number(hraState.monthsCount) || 1;
      const totalPaid = monthly * months;

      const W = 1200;
      const H = 760;
      const canvas = document.createElement('canvas');
      canvas.width = W;
      canvas.height = H;
      const ctx = canvas.getContext('2d');

      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, W, H);
      ctx.strokeStyle = '#1B5E3A';
      ctx.lineWidth = 10;
      ctx.strokeRect(24, 24, W - 48, H - 48);

      ctx.fillStyle = '#1B5E3A';
      ctx.font = '900 38px sans-serif';
      ctx.fillText('HOUSE RENT RECEIPT (HRA)', 64, 95);

      ctx.fillStyle = '#4B5563';
      ctx.font = 'bold 22px sans-serif';
      ctx.fillText(`Receipt No: ${hraState.receiptNo}   |   Date: ${formatIndianDate(hraState.receiptDate)}`, 64, 138);

      ctx.fillStyle = '#EBF3EE';
      ctx.fillRect(64, 168, 480, 64);
      ctx.fillStyle = '#1B5E3A';
      ctx.font = '900 32px sans-serif';
      ctx.fillText(`Amount Paid: ₹${totalPaid.toLocaleString('en-IN')}/-`, 84, 210);

      ctx.fillStyle = '#111827';
      ctx.font = '25px sans-serif';
      ctx.fillText(`Received from: ${hraState.tenantName}`, 64, 290);
      ctx.fillText(`For Period: ${hraState.periodLabel} (${months} Mo @ ₹${monthly.toLocaleString('en-IN')}/mo)`, 64, 340);
      ctx.fillText(`Payment Mode: ${hraState.paymentMode}`, 64, 390);
      ctx.fillText(`Address: ${(hraState.rentedAddress || '').slice(0, 58)}`, 64, 440);

      ctx.font = 'bold 25px sans-serif';
      ctx.fillText(`Landlord: ${hraState.landlordName}${hraState.landlordPan ? `  |  PAN: ${hraState.landlordPan}` : ''}`, 64, 520);

      ctx.strokeStyle = '#6B7280';
      ctx.lineWidth = 3;
      ctx.strokeRect(860, 500, 250, 130);
      ctx.fillStyle = '#6B7280';
      ctx.font = '18px sans-serif';
      ctx.fillText('Revenue Stamp &', 905, 555);
      ctx.fillText('Landlord Signature', 900, 585);

      ctx.fillStyle = '#6B7280';
      ctx.font = 'bold 20px sans-serif';
      ctx.fillText('Generated Free via Bhumi-Go App', 64, 690);

      const link = document.createElement('a');
      link.download = `${hraState.receiptNo}.png`;
      link.href = canvas.toDataURL('image/png');
      link.click();
      window.BhumiRouter.showToast('HRA Rent Receipt Saved to Gallery! ✓');
    },

    /* ========================================================================
       TOOL 4: HOME LOAN EMI & STATE STAMP DUTY / REGISTRY CALCULATOR ('emi-calculator')
       ======================================================================== */
    formatRupeeCompact(val) {
      const n = Number(val) || 0;
      if (n >= 10000000) return `₹${(n / 10000000).toFixed(2).replace(/\.?0+$/, '')} Cr`;
      if (n >= 100000) return `₹${(n / 100000).toFixed(2).replace(/\.?0+$/, '')} Lakh`;
      return `₹${Math.round(n).toLocaleString('en-IN')}`;
    },

    renderEmiCalculatorTool(workspaceEl) {
      if (!workspaceEl) return;

      const statePillsHTML = Object.values(STATE_STAMP_RATES)
        .map(
          (st) => `
          <button
            type="button"
            class="region-std-pill ${emiCalcState.stateId === st.id ? 'active' : ''}"
            onclick="BhumiLegalEmiVastu.setEmiState('${st.id}')"
          >
            ${st.label}
          </button>
        `
        )
        .join('');

      workspaceEl.innerHTML = `
        <div class="tool-hero-banner">
          <span class="tool-hero-badge">BUYER FINANCE &amp; REGISTRY CALCULATOR</span>
          <h3>Home Loan EMI &amp; Stamp Duty Calc</h3>
          <p>Ghar ya plot kharidne se pehle monthly bank EMI aur state-wise Stamp Duty + Registry kharch (Mahila registry chhoot ke sath) check karein.</p>
        </div>

        <div class="emi-summary-hero" id="b10EmiHeroMount"></div>

        <div class="tool-work-card">
          <div class="tool-card-heading"><span>1. Property Budget &amp; Loan Sliders</span></div>

          <div style="margin-bottom: 12px;">
            <div class="emi-slider-head">
              <span>Property / Plot Price</span>
              <span class="bg-zero-pill" id="b10PricePill">${this.formatRupeeCompact(emiCalcState.propertyPrice)}</span>
            </div>
            <input
              type="range"
              class="tool-range-slider"
              min="500000"
              max="25000000"
              step="100000"
              value="${emiCalcState.propertyPrice}"
              oninput="BhumiLegalEmiVastu.onEmiInput('propertyPrice', this.value)"
            />
          </div>

          <div style="margin-bottom: 12px;">
            <div class="emi-slider-head">
              <span>Down Payment (${emiCalcState.downPaymentPct}%)</span>
              <span class="bg-zero-pill" id="b10DownPill">${this.formatRupeeCompact((emiCalcState.propertyPrice * emiCalcState.downPaymentPct) / 100)}</span>
            </div>
            <input
              type="range"
              class="tool-range-slider"
              min="10"
              max="80"
              step="5"
              value="${emiCalcState.downPaymentPct}"
              oninput="BhumiLegalEmiVastu.onEmiInput('downPaymentPct', this.value)"
            />
          </div>

          <div class="tool-grid-2" style="margin-bottom: 0;">
            <div>
              <label class="wiz-label">Bank Interest Rate (% p.a.)</label>
              <input
                type="number"
                class="tool-number-input"
                value="${emiCalcState.interestRate}"
                step="0.1"
                min="5"
                max="18"
                oninput="BhumiLegalEmiVastu.onEmiInput('interestRate', this.value)"
              />
            </div>
            <div>
              <label class="wiz-label">Loan Tenure (Years)</label>
              <input
                type="number"
                class="tool-number-input"
                value="${emiCalcState.tenureYears}"
                min="1"
                max="30"
                oninput="BhumiLegalEmiVastu.onEmiInput('tenureYears', this.value)"
              />
            </div>
          </div>
        </div>

        <div class="tool-work-card">
          <div class="tool-card-heading">
            <span>2. Stamp Duty &amp; Registry Kharch</span>
            <span class="bg-zero-pill">2026 Govt Rates</span>
          </div>

          <div class="region-standards-strip">${statePillsHTML}</div>

          <label class="wiz-label">Registry Kis Ke Naam Par Hogi? (Buyer Category)</label>
          <div class="buyer-category-grid">
            <button
              type="button"
              class="buyer-cat-btn ${emiCalcState.buyerType === 'female' ? 'active' : ''}"
              onclick="BhumiLegalEmiVastu.setEmiBuyerType('female')"
            >
              👩 Female (Rebate)
            </button>
            <button
              type="button"
              class="buyer-cat-btn ${emiCalcState.buyerType === 'male' ? 'active' : ''}"
              onclick="BhumiLegalEmiVastu.setEmiBuyerType('male')"
            >
              👨 Male Buyer
            </button>
            <button
              type="button"
              class="buyer-cat-btn ${emiCalcState.buyerType === 'joint' ? 'active' : ''}"
              onclick="BhumiLegalEmiVastu.setEmiBuyerType('joint')"
            >
              👫 Joint (M+F)
            </button>
          </div>

          <div id="b10RegistryMount"></div>

          <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 9px; margin-top: 12px;">
            <button
              type="button"
              class="bg-cta-green"
              style="width: 100%; height: 42px;"
              onclick="BhumiLegalEmiVastu.shareEmiWhatsApp()"
            >
              💬 Share Calculation
            </button>
            <button
              type="button"
              class="wiz-btn-secondary"
              style="width: 100%; height: 42px;"
              onclick="BhumiLegalEmiVastu.browseInBudget()"
            >
              Browse in Budget →
            </button>
          </div>
        </div>
      `;

      this.recomputeEmiAndRegistry();
    },

    setEmiState(stId) {
      emiCalcState.stateId = stId;
      const ws = document.getElementById('activeToolWorkspaceMount');
      if (ws) this.renderEmiCalculatorTool(ws);
    },

    setEmiBuyerType(type) {
      emiCalcState.buyerType = type;
      const ws = document.getElementById('activeToolWorkspaceMount');
      if (ws) this.renderEmiCalculatorTool(ws);
    },

    onEmiInput(key, rawVal) {
      const val = parseFloat(rawVal);
      if (!isFinite(val)) return;
      emiCalcState[key] = val;

      const pPill = document.getElementById('b10PricePill');
      const dPill = document.getElementById('b10DownPill');
      if (pPill) pPill.textContent = this.formatRupeeCompact(emiCalcState.propertyPrice);
      if (dPill) {
        dPill.textContent = this.formatRupeeCompact(
          (emiCalcState.propertyPrice * emiCalcState.downPaymentPct) / 100
        );
      }
      this.recomputeEmiAndRegistry();
    },

    computeEmiBreakdown() {
      const price = Number(emiCalcState.propertyPrice) || 4000000;
      const downAmt = (price * (Number(emiCalcState.downPaymentPct) || 20)) / 100;
      const principal = Math.max(0, price - downAmt);
      const rateAnnual = Number(emiCalcState.interestRate) || 8.5;
      const years = Math.max(1, Number(emiCalcState.tenureYears) || 20);

      const r = rateAnnual / 12 / 100;
      const n = years * 12;
      const emi = r > 0 ? (principal * r * Math.pow(1 + r, n)) / (Math.pow(1 + r, n) - 1) : principal / n;
      const totalPayable = emi * n;
      const totalInterest = Math.max(0, totalPayable - principal);

      const stObj = STATE_STAMP_RATES[emiCalcState.stateId] || STATE_STAMP_RATES.bihar;
      const spec = stObj[emiCalcState.buyerType] || stObj.female;
      const stampDutyAmt = (price * spec.stamp) / 100;
      const regFeeAmt = (price * spec.reg) / 100;
      const totalGovtCharges = stampDutyAmt + regFeeAmt;
      const totalUpfrontCash = downAmt + totalGovtCharges;

      return {
        price,
        downAmt,
        principal,
        emi,
        totalPayable,
        totalInterest,
        stObj,
        spec,
        stampDutyAmt,
        regFeeAmt,
        totalGovtCharges,
        totalUpfrontCash
      };
    },

    recomputeEmiAndRegistry() {
      const m = this.computeEmiBreakdown();
      const heroMount = document.getElementById('b10EmiHeroMount');
      const regMount = document.getElementById('b10RegistryMount');

      if (heroMount) {
        const pPct = m.totalPayable > 0 ? Math.round((m.principal / m.totalPayable) * 100) : 100;
        const iPct = Math.max(0, 100 - pPct);

        heroMount.innerHTML = `
          <div class="emi-hero-topline">
            <span>Estimated Monthly Bank EMI</span>
            <span>Loan: ${this.formatRupeeCompact(m.principal)}</span>
          </div>
          <div class="emi-monthly-figure">
            ₹${Math.round(m.emi).toLocaleString('en-IN')} <small>/ month</small>
          </div>
          <div class="emi-ratio-bar">
            <div class="emi-principal-seg" style="width: ${pPct}%;"></div>
            <div class="emi-interest-seg" style="width: ${iPct}%;"></div>
          </div>
          <div class="emi-legends-flex">
            <span><i class="emi-dot-mark" style="background: #4ADE80;"></i>Principal: ${this.formatRupeeCompact(m.principal)}</span>
            <span><i class="emi-dot-mark" style="background: #FBBF24;"></i>Interest: ${this.formatRupeeCompact(m.totalInterest)}</span>
          </div>
        `;
      }

      if (regMount) {
        regMount.innerHTML = `
          <div class="region-formula-callout">
            ℹ️ ${m.spec.note}
          </div>
          <div class="tool-result-grid">
            <div class="tool-result-tile">
              <div class="tool-result-val">₹${Math.round(m.stampDutyAmt).toLocaleString('en-IN')}</div>
              <div class="tool-result-lbl">Stamp Duty (${m.spec.stamp}%)</div>
            </div>
            <div class="tool-result-tile">
              <div class="tool-result-val">₹${Math.round(m.regFeeAmt).toLocaleString('en-IN')}</div>
              <div class="tool-result-lbl">Registration Fee (${m.spec.reg}%)</div>
            </div>
            <div class="tool-result-tile">
              <div class="tool-result-val">${this.formatRupeeCompact(m.totalGovtCharges)}</div>
              <div class="tool-result-lbl">Total Govt Registry</div>
            </div>
            <div class="tool-result-tile">
              <div class="tool-result-val">${this.formatRupeeCompact(m.downAmt)}</div>
              <div class="tool-result-lbl">Down Payment (${emiCalcState.downPaymentPct}%)</div>
            </div>
          </div>

          <div class="upfront-cash-banner">
            <span>Total Cash Needed in Hand<br /><small>(Down Payment + Stamp + Reg)</small></span>
            <strong>${this.formatRupeeCompact(m.totalUpfrontCash)}</strong>
          </div>
        `;
      }
    },

    shareEmiWhatsApp() {
      const m = this.computeEmiBreakdown();
      const text =
        `🏦 *Bhumi-Go Home Loan & Registry Estimate*\n` +
        `• Property Budget: ${this.formatRupeeCompact(m.price)} (${m.stObj.label})\n` +
        `• Bank Loan: ${this.formatRupeeCompact(m.principal)} @ ${emiCalcState.interestRate}% for ${emiCalcState.tenureYears} yrs\n` +
        `• Monthly EMI: ₹${Math.round(m.emi).toLocaleString('en-IN')}/month\n` +
        `• Stamp Duty + Registry (${emiCalcState.buyerType.toUpperCase()}): ${this.formatRupeeCompact(m.totalGovtCharges)}\n` +
        `• Total Cash Needed in Hand: ${this.formatRupeeCompact(m.totalUpfrontCash)}\n` +
        `👉 Calculate free on Bhumi-Go: ${window.location.origin}${window.location.pathname}#more/tool/emi-calculator`;

      if (navigator.share) {
        navigator.share({ title: 'Home Loan EMI & Registry — Bhumi-Go', text }).catch(() => {});
      } else if (navigator.clipboard) {
        navigator.clipboard.writeText(text);
        window.BhumiRouter.showToast('EMI & Registry summary copied for WhatsApp! ✓');
      }
    },

    browseInBudget() {
      window.BhumiRouter.navigateTab('home');
      if (window.BhumiHomeFeed) {
        window.BhumiHomeFeed.switchMode('buy');
        window.BhumiRouter.showToast(`Showing Buy listings around ${this.formatRupeeCompact(emiCalcState.propertyPrice)}`);
      }
    },

    /* ========================================================================
       TOOL 5: TRUE 60FPS GPU VASTU & SUN-DIRECTION COMPASS ('vastu-compass')
       ======================================================================== */
    getVastuZoneForHeading(deg) {
      const norm = ((Math.round(deg) % 360) + 360) % 360;
      if (norm >= 338 || norm < 23) return VASTU_DIRECTIONS[0]; // N
      if (norm >= 23 && norm < 68) return VASTU_DIRECTIONS[1]; // NE
      if (norm >= 68 && norm < 113) return VASTU_DIRECTIONS[2]; // E
      if (norm >= 113 && norm < 158) return VASTU_DIRECTIONS[3]; // SE
      if (norm >= 158 && norm < 203) return VASTU_DIRECTIONS[4]; // S
      if (norm >= 203 && norm < 248) return VASTU_DIRECTIONS[5]; // SW
      if (norm >= 248 && norm < 293) return VASTU_DIRECTIONS[6]; // W
      return VASTU_DIRECTIONS[7]; // NW
    },

    renderVastuCompassTool(workspaceEl) {
      if (!workspaceEl) return;

      const quickPresets = [
        { label: 'North (0°)', deg: 0 },
        { label: 'North-East (45°)', deg: 45 },
        { label: 'East (90°)', deg: 90 },
        { label: 'South-East (135°)', deg: 135 },
        { label: 'South (180°)', deg: 180 },
        { label: 'West (270°)', deg: 270 }
      ];

      workspaceEl.innerHTML = `
        <div class="tool-hero-banner">
          <span class="tool-hero-badge">60FPS GPU GYRO SENSOR + MANUAL DIAL</span>
          <h3>Live Vastu &amp; Sun-Direction Compass</h3>
          <p>Ghar ya plot ke main gate par khade hokar phone ko samne rakhein, ya neeche slider se kisi bhi plot facing ka Vastu aur sunlight check karein.</p>
        </div>

        <div class="vastu-compass-stage">
          <div class="compass-status-bar">
            <span class="compass-mode-badge ${compassRuntime.sensorLive ? 'live' : ''}" id="b10CompassBadge">
              ${compassRuntime.sensorLive ? '● Live 60fps Phone Sensor ON' : 'Manual / Gyro Mode'}
            </span>
            <button type="button" class="wiz-suggest-chip" onclick="BhumiLegalEmiVastu.toggleLiveGyroSensor()">
              ${compassRuntime.sensorLive ? 'Pause Sensor' : '📡 Use Live Sensor'}
            </button>
          </div>

          <div class="compass-dial-ring">
            <div class="compass-fixed-needle"></div>
            <div
              class="compass-gpu-rotor"
              id="b10CompassRotor"
              style="transform: rotate3d(0, 0, 1, -${compassRuntime.renderedDeg}deg);"
            >
              ${this.buildCompassDialSvg()}
            </div>
            <div class="compass-hub-readout">
              <span class="compass-hub-deg" id="b10CompassDegText">${Math.round(compassRuntime.renderedDeg)}°</span>
              <span class="compass-hub-dir" id="b10CompassCodeText">NE</span>
            </div>
          </div>

          <div style="width: 100%; margin-bottom: 10px;">
            <div class="emi-slider-head">
              <span style="font-size: 11px;">Rotate Dial Manually (0° – 359°)</span>
              <span style="font-size: 11px; color: #1B5E3A; font-weight: 800;">Main Gate Facing</span>
            </div>
            <input
              type="range"
              id="b10CompassRangeInput"
              class="tool-range-slider"
              min="0"
              max="359"
              value="${Math.round(compassRuntime.renderedDeg)}"
              oninput="BhumiLegalEmiVastu.setCompassTargetDeg(this.value)"
            />
          </div>

          <div style="display: flex; flex-wrap: wrap; gap: 6px; justify-content: center; margin-bottom: 13px;">
            ${quickPresets
              .map(
                (p) =>
                  `<button type="button" class="wiz-suggest-chip" onclick="BhumiLegalEmiVastu.setCompassTargetDeg(${p.deg})">${p.label}</button>`
              )
              .join('')}
          </div>

          <div class="vastu-analysis-card" id="b10VastuVerdictBox"></div>
        </div>

        <div class="tool-work-card">
          <div class="tool-card-heading">
            <span>Ideal Vastu Room &amp; Water Placement</span>
            <span class="bg-zero-pill">Plot &amp; Flat Guide</span>
          </div>
          <div class="vastu-placement-grid" id="b10VastuRoomsGrid"></div>
          <div class="sunlight-thermal-banner" id="b10SunlightBox"></div>
        </div>
      `;

      compassRuntime.lastZoneCode = '';
      this.syncVastuDetailsForHeading(compassRuntime.renderedDeg);
      this.startCompass60fpsLoop();
    },

    buildCompassDialSvg() {
      return `
        <svg viewBox="0 0 220 220" width="220" height="220">
          <circle cx="110" cy="110" r="105" fill="#FFFFFF" stroke="#1B5E3A" stroke-width="4" />
          <circle cx="110" cy="110" r="88" fill="none" stroke="#CFE3D7" stroke-width="1.5" stroke-dasharray="4 4" />
          <line x1="110" y1="16" x2="110" y2="204" stroke="#E2EBE5" stroke-width="1.5" />
          <line x1="16" y1="110" x2="204" y2="110" stroke="#E2EBE5" stroke-width="1.5" />
          <line x1="44" y1="44" x2="176" y2="176" stroke="#E2EBE5" stroke-width="1" />
          <line x1="176" y1="44" x2="44" y2="176" stroke="#E2EBE5" stroke-width="1" />
          <polygon points="110,20 103,52 117,52" fill="#DC2626" />
          <text x="110" y="34" text-anchor="middle" font-size="14" font-weight="800" fill="#DC2626">N</text>
          <text x="110" y="196" text-anchor="middle" font-size="13" font-weight="800" fill="#13221B">S</text>
          <text x="192" y="115" text-anchor="middle" font-size="13" font-weight="800" fill="#1B5E3A">E</text>
          <text x="28" y="115" text-anchor="middle" font-size="13" font-weight="800" fill="#13221B">W</text>
          <text x="164" y="56" text-anchor="middle" font-size="10" font-weight="800" fill="#1B5E3A">NE</text>
          <text x="164" y="172" text-anchor="middle" font-size="10" font-weight="700" fill="#52665B">SE</text>
          <text x="56" y="172" text-anchor="middle" font-size="10" font-weight="700" fill="#52665B">SW</text>
          <text x="56" y="56" text-anchor="middle" font-size="10" font-weight="700" fill="#52665B">NW</text>
        </svg>
      `;
    },

    setCompassTargetDeg(rawDeg) {
      const deg = ((Number(rawDeg) % 360) + 360) % 360;
      compassRuntime.targetDeg = deg;
      const slider = document.getElementById('b10CompassRangeInput');
      if (slider) slider.value = String(Math.round(deg));
    },

    /**
     * Dedicated 60fps requestAnimationFrame Loop for Buttery Compass Needle Physics
     */
    startCompass60fpsLoop() {
      if (compassRuntime.rafId) return;

      const tick = () => {
        const rotor = document.getElementById('b10CompassRotor');
        if (!rotor) {
          compassRuntime.rafId = null;
          return;
        }

        // Shortest-path angular interpolation on 360-degree circle
        const diff = ((compassRuntime.targetDeg - compassRuntime.renderedDeg + 540) % 360) - 180;
        if (Math.abs(diff) > 0.05) {
          compassRuntime.renderedDeg = (compassRuntime.renderedDeg + diff * 0.18 + 360) % 360;
          rotor.style.transform = `rotate3d(0, 0, 1, -${compassRuntime.renderedDeg.toFixed(2)}deg)`;

          const degText = document.getElementById('b10CompassDegText');
          if (degText) degText.textContent = `${Math.round(compassRuntime.renderedDeg)}°`;
          this.syncVastuDetailsForHeading(compassRuntime.renderedDeg);
        }

        compassRuntime.rafId = window.requestAnimationFrame(tick);
      };

      compassRuntime.rafId = window.requestAnimationFrame(tick);
    },

    stopCompassEngine() {
      compassRuntime.sensorLive = false;
      if (compassRuntime.rafId) {
        window.cancelAnimationFrame(compassRuntime.rafId);
        compassRuntime.rafId = null;
      }
      if (compassRuntime.listenerFn) {
        window.removeEventListener('deviceorientationabsolute', compassRuntime.listenerFn, true);
        window.removeEventListener('deviceorientation', compassRuntime.listenerFn, true);
        compassRuntime.listenerFn = null;
      }
    },

    syncVastuDetailsForHeading(deg) {
      const zone = this.getVastuZoneForHeading(deg);
      const codeEl = document.getElementById('b10CompassCodeText');
      if (codeEl) codeEl.textContent = zone.code;

      if (compassRuntime.lastZoneCode === zone.code) return;
      compassRuntime.lastZoneCode = zone.code;

      const verdictBox = document.getElementById('b10VastuVerdictBox');
      const roomsGrid = document.getElementById('b10VastuRoomsGrid');
      const sunBox = document.getElementById('b10SunlightBox');

      if (verdictBox) {
        verdictBox.innerHTML = `
          <div class="vastu-analysis-top">
            <strong style="font-size: 14px; color: #13221B;">${zone.name}</strong>
            <span class="vastu-score-badge">${zone.score}</span>
          </div>
          <p style="font-size: 12px; color: #52665B; line-height: 1.45;">${zone.verdict}</p>
        `;
      }

      if (roomsGrid) {
        roomsGrid.innerHTML = `
          <div class="vastu-place-box"><span>🚪 Main Gate / Entrance</span><strong>${zone.entrance}</strong></div>
          <div class="vastu-place-box"><span>🔥 Kitchen (Agni Zone)</span><strong>${zone.kitchen}</strong></div>
          <div class="vastu-place-box"><span>🛏️ Master Bedroom</span><strong>${zone.masterBed}</strong></div>
          <div class="vastu-place-box"><span>💧 Borewell / Water Tank</span><strong>${zone.waterBore}</strong></div>
        `;
      }

      if (sunBox) {
        sunBox.innerHTML = `
          <span style="font-size: 24px; flex-shrink: 0;">☀️</span>
          <div>
            <strong style="display: block; font-size: 12.5px; color: #92400E;">Natural Sunlight &amp; Thermal Comfort</strong>
            <p style="font-size: 11.5px; color: #78350F; line-height: 1.38;">${zone.sunLight}</p>
          </div>
        `;
      }
    },

    async toggleLiveGyroSensor() {
      if (compassRuntime.sensorLive) {
        this.stopCompassEngine();
        const ws = document.getElementById('activeToolWorkspaceMount');
        if (ws) this.renderVastuCompassTool(ws);
        return;
      }

      if (typeof window.DeviceOrientationEvent === 'undefined') {
        window.BhumiRouter.showToast('Is device par compass sensor nahi hai — manual slider use karein');
        return;
      }

      if (typeof window.DeviceOrientationEvent.requestPermission === 'function') {
        try {
          const perm = await window.DeviceOrientationEvent.requestPermission();
          if (perm !== 'granted') {
            window.BhumiRouter.showToast('Compass sensor permission denied');
            return;
          }
        } catch (e) {
          window.BhumiRouter.showToast('Sensor permission error — manual slider use karein');
          return;
        }
      }

      compassRuntime.sensorLive = true;
      compassRuntime.listenerFn = (event) => {
        let heading = null;
        if (typeof event.webkitCompassHeading === 'number') {
          heading = event.webkitCompassHeading;
        } else if (typeof event.alpha === 'number') {
          heading = (360 - event.alpha) % 360;
        }
        if (heading !== null && isFinite(heading)) {
          compassRuntime.targetDeg = ((heading % 360) + 360) % 360;
        }
      };

      window.addEventListener('deviceorientationabsolute', compassRuntime.listenerFn, true);
      window.addEventListener('deviceorientation', compassRuntime.listenerFn, true);

      const ws = document.getElementById('activeToolWorkspaceMount');
      if (ws) this.renderVastuCompassTool(ws);
      window.BhumiRouter.showToast('Live 60fps Compass Active! Phone ko ghumayein');
    }
  };

  window.BhumiLegalEmiVastu = BhumiLegalEmiVastu;
  document.addEventListener('DOMContentLoaded', () => BhumiLegalEmiVastu.init());
})(window);
