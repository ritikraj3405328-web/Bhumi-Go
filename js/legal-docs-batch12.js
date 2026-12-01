/**
 * ============================================================================
 * BHUMI-GO BATCH 12 — SEO & DAILY UTILITY LEGAL DOCUMENT GENERATORS:
 * 1. Free 11-Month Rent Agreement PDF Maker ('rent-agreement')
 * 2. Tenant Police Verification Form Generator ('police-verification')
 * 3. Digital HRA Tax-Saving Rent Receipt Generator ('hra-receipt')
 * - Auto-fills from Logged-In Profile & Bhumi-Go Properties
 * - DPDP Privacy Safe (Last-4 ID digits only, zero server storage)
 * - 1-Click A4 Save-as-PDF / Print + HD PNG Receipt Image Export
 * ============================================================================
 */

(function (window) {
  'use strict';

  function getTodayISO() {
    return new Date().toISOString().split('T')[0];
  }

  function formatDisplayDate(iso) {
    if (!iso) return new Date().toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
    const d = new Date(`${iso}T00:00:00`);
    return d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
  }

  /* ==========================================================================
     STATE STORES FOR ALL 3 LEGAL & UTILITY DOCUMENTS
     ========================================================================== */
  let agreementDraft = {
    city: 'Patna, Bihar',
    startDate: getTodayISO(),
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
    noticeDays: '30',
    electricityClause: 'Payable separately as per sub-meter reading',
    maintenanceClause: 'Included in monthly rent'
  };

  let policeDraft = {
    policeStation: 'S.K. Puri Police Station',
    districtCity: 'Patna, Bihar',
    moveInDate: getTodayISO(),
    landlordName: 'Rajesh Verma',
    landlordMobile: '9835241890',
    landlordAddress: 'House No. 42, Boring Road, Patna',
    tenantName: 'Amit Kumar',
    tenantParent: 'Ramesh Prasad',
    tenantMobile: '9123456780',
    tenantPermanentAddress: 'Village/Mohalla Rampur, Dist. Gaya, Bihar - 823001',
    idProofType: 'Aadhaar Card',
    idLastFour: '4829',
    occupation: 'Software Engineer / Private Job',
    workplaceOrCollege: 'Boring Road IT Park, Patna',
    familyMembersCount: '2 (Self + Spouse)',
    emergencyContact: 'Ramesh Prasad (+91 94310XXXXX)'
  };

  let hraDraft = {
    receiptNo: `BG-HRA-${Math.floor(1000 + Math.random() * 8999)}`,
    receiptDate: getTodayISO(),
    tenantName: 'Amit Kumar',
    landlordName: 'Rajesh Verma',
    landlordPan: '',
    rentedAddress: 'Flat 101, Boring Road, Patna, Bihar',
    monthlyRent: '14500',
    periodType: 'Single Month',
    periodLabel: 'December 2026',
    monthsCount: '1',
    paymentMode: 'UPI / Bank Transfer',
    txnRef: 'UPI4928173645'
  };

  const BhumiLegalDocs = {
    init() {
      this.registerModules();
    },

    getAllProperties() {
      if (window.BhumiFilterEngine && typeof window.BhumiFilterEngine.getAllUnifiedProperties === 'function') {
        return window.BhumiFilterEngine.getAllUnifiedProperties().filter((p) => p.mode === 'rent');
      }
      return [];
    },

    prefillFromLoggedInUser() {
      const user = window.BhumiAuth ? window.BhumiAuth.getCurrentUser() : null;
      if (!user) return;
      if (user.role === 'owner') {
        agreementDraft.landlordName = user.name;
        policeDraft.landlordName = user.name;
        policeDraft.landlordMobile = user.mobile;
      } else {
        agreementDraft.tenantName = user.name;
        policeDraft.tenantName = user.name;
        policeDraft.tenantMobile = user.mobile;
        hraDraft.tenantName = user.name;
      }
    },

    registerModules() {
      window.BhumiFeatureModules = window.BhumiFeatureModules || {};

      window.BhumiFeatureModules['rent-agreement'] = (containerEl) => {
        this.prefillFromLoggedInUser();
        this.renderRentAgreementTool(containerEl);
      };

      window.BhumiFeatureModules['police-verification'] = (containerEl) => {
        this.prefillFromLoggedInUser();
        this.renderPoliceVerificationTool(containerEl);
      };

      window.BhumiFeatureModules['hra-receipt'] = (containerEl) => {
        this.prefillFromLoggedInUser();
        this.renderHRAReceiptTool(containerEl);
      };
    },

    printA4Document(innerHTML) {
      const host = document.getElementById('bhumigoPrintPosterHost');
      if (!host) return;
      host.innerHTML = innerHTML;
      window.print();
    },

    /* ======================================================================
       TOOL 1: FREE 11-MONTH RENT AGREEMENT PDF GENERATOR
       ====================================================================== */
    applyPropertyToAgreement(propId) {
      const prop = this.getAllProperties().find((p) => p.id === propId);
      if (!prop) return;
      agreementDraft.landlordName = prop.ownerName || agreementDraft.landlordName;
      agreementDraft.rentedAddress = `${prop.title}, ${prop.location}`;
      agreementDraft.monthlyRent = String(prop.priceValue || 10000);
      agreementDraft.securityDeposit = String(prop.priceValue || 10000);
      const bodyEl = document.getElementById('featureStageBody');
      if (bodyEl) this.renderRentAgreementTool(bodyEl);
    },

    renderRentAgreementTool(containerEl) {
      if (!containerEl) return;
      const rentProps = this.getAllProperties();

      const propSelectHTML =
        rentProps.length > 0
          ? `
          <div class="auth-form-group">
            <label class="auth-field-label">Quick Auto-Fill From Bhumi-Go Property (Optional)</label>
            <select class="tool-select" onchange="BhumiLegalDocs.applyPropertyToAgreement(this.value)">
              <option value="">-- Select a Rental Property --</option>
              ${rentProps
                .map(
                  (p) => `<option value="${p.id}">${p.id} — ${window.BhumiSecurity.sanitize(p.title)} (${p.priceText})</option>`
                )
                .join('')}
            </select>
          </div>
        `
          : '';

      containerEl.innerHTML = `
        <div class="tool-hero-banner">
          <span class="tool-hero-badge">FREE LEGAL PDF • 11-MONTH STANDARD</span>
          <h3>Free Rent Agreement PDF Maker</h3>
          <p>Landlord aur Tenant ki details bharein aur turant ready-to-print A4 Rent Agreement PDF download karein. ₹100/₹500 e-Stamp par print ke liye upyukt.</p>
        </div>

        <div class="tool-work-card">
          <div class="tool-card-heading"><span>1. Agreement &amp; Party Details</span></div>
          ${propSelectHTML}

          <div class="tool-grid-2">
            <div>
              <label class="auth-field-label">City &amp; State</label>
              <input type="text" class="tool-number-input" value="${window.BhumiSecurity.sanitize(agreementDraft.city)}" oninput="BhumiLegalDocs.updateAgreement('city', this.value)" />
            </div>
            <div>
              <label class="auth-field-label">Agreement Start Date</label>
              <input type="date" class="tool-number-input" value="${agreementDraft.startDate}" onchange="BhumiLegalDocs.updateAgreement('startDate', this.value)" />
            </div>
          </div>

          <div class="tool-grid-2">
            <div>
              <label class="auth-field-label">Landlord (Owner) Name</label>
              <input type="text" class="tool-number-input" value="${window.BhumiSecurity.sanitize(agreementDraft.landlordName)}" oninput="BhumiLegalDocs.updateAgreement('landlordName', this.value)" />
            </div>
            <div>
              <label class="auth-field-label">Owner Father / Spouse</label>
              <input type="text" class="tool-number-input" value="${window.BhumiSecurity.sanitize(agreementDraft.landlordParent)}" oninput="BhumiLegalDocs.updateAgreement('landlordParent', this.value)" />
            </div>
          </div>

          <div class="tool-grid-2">
            <div>
              <label class="auth-field-label">Tenant (Kirayedar) Name</label>
              <input type="text" class="tool-number-input" value="${window.BhumiSecurity.sanitize(agreementDraft.tenantName)}" oninput="BhumiLegalDocs.updateAgreement('tenantName', this.value)" />
            </div>
            <div>
              <label class="auth-field-label">Tenant Father / Spouse</label>
              <input type="text" class="tool-number-input" value="${window.BhumiSecurity.sanitize(agreementDraft.tenantParent)}" oninput="BhumiLegalDocs.updateAgreement('tenantParent', this.value)" />
            </div>
          </div>

          <div class="auth-form-group">
            <label class="auth-field-label">Tenant Permanent Home Address</label>
            <div class="auth-input-box">
              <input type="text" class="auth-text-input" value="${window.BhumiSecurity.sanitize(agreementDraft.tenantPermanentAddress)}" oninput="BhumiLegalDocs.updateAgreement('tenantPermanentAddress', this.value)" />
            </div>
          </div>

          <div class="auth-form-group">
            <label class="auth-field-label">Rented Property Full Address</label>
            <div class="auth-input-box">
              <input type="text" class="auth-text-input" value="${window.BhumiSecurity.sanitize(agreementDraft.rentedAddress)}" oninput="BhumiLegalDocs.updateAgreement('rentedAddress', this.value)" />
            </div>
          </div>

          <div class="tool-grid-2">
            <div>
              <label class="auth-field-label">Monthly Rent (₹)</label>
              <input type="number" class="tool-number-input" value="${agreementDraft.monthlyRent}" oninput="BhumiLegalDocs.updateAgreement('monthlyRent', this.value)" />
            </div>
            <div>
              <label class="auth-field-label">Security Deposit (₹)</label>
              <input type="number" class="tool-number-input" value="${agreementDraft.securityDeposit}" oninput="BhumiLegalDocs.updateAgreement('securityDeposit', this.value)" />
            </div>
          </div>

          <div class="tool-grid-2" style="margin-bottom:0;">
            <div>
              <label class="auth-field-label">Duration (Months)</label>
              <select class="tool-select" onchange="BhumiLegalDocs.updateAgreement('durationMonths', this.value)">
                <option value="11" ${agreementDraft.durationMonths === '11' ? 'selected' : ''}>11 Months (Standard)</option>
                <option value="12" ${agreementDraft.durationMonths === '12' ? 'selected' : ''}>12 Months (1 Year)</option>
                <option value="6" ${agreementDraft.durationMonths === '6' ? 'selected' : ''}>6 Months</option>
              </select>
            </div>
            <div>
              <label class="auth-field-label">Notice Period (Days)</label>
              <select class="tool-select" onchange="BhumiLegalDocs.updateAgreement('noticeDays', this.value)">
                <option value="30" ${agreementDraft.noticeDays === '30' ? 'selected' : ''}>30 Days (1 Month)</option>
                <option value="15" ${agreementDraft.noticeDays === '15' ? 'selected' : ''}>15 Days</option>
                <option value="60" ${agreementDraft.noticeDays === '60' ? 'selected' : ''}>60 Days</option>
              </select>
            </div>
          </div>
        </div>

        <!-- Live A4 Document Preview -->
        <div class="legal-doc-preview-frame" id="rentAgreementLiveMount">
          ${this.buildRentAgreementDocHTML()}
        </div>

        <div class="poster-export-grid">
          <button type="button" class="promo-cta-btn full-w" onclick="BhumiLegalDocs.printRentAgreement()">
            🖨️ Save PDF / Print A4
          </button>
          <button type="button" class="lead-btn-whatsapp" style="height:42px;" onclick="BhumiLegalDocs.shareAgreementWhatsApp()">
            Share on WhatsApp
          </button>
        </div>
      `;

      if (window.BhumiLandRates && typeof window.BhumiLandRates.injectFAQSchema === 'function') {
        window.BhumiLandRates.injectFAQSchema([
          {
            q: '11 mahine ka Rent Agreement kyun banaya jata hai?',
            a: 'Registration Act ke tahat 11 mahine ke residential rent agreement par compulsory sub-registrar registration ki zaroorat nahi hoti aur ise ₹100 ya ₹500 ke non-judicial stamp paper par notary karaya ja sakta hai.'
          }
        ]);
      }
    },

    updateAgreement(key, val) {
      agreementDraft[key] = val;
      const mount = document.getElementById('rentAgreementLiveMount');
      if (mount) mount.innerHTML = this.buildRentAgreementDocHTML();
    },

    buildRentAgreementDocHTML() {
      const s = window.BhumiSecurity.sanitize;
      const rentNum = Number(agreementDraft.monthlyRent) || 0;
      const depNum = Number(agreementDraft.securityDeposit) || 0;

      return `
        <div class="legal-a4-doc">
          <div class="legal-stamp-header">
            <span>Space for Non-Judicial e-Stamp Paper (₹100 / ₹500)</span>
          </div>

          <div class="legal-doc-main-title">Residential Rent Agreement</div>
          <div class="legal-doc-sub-date">
            Executed at ${s(agreementDraft.city)} on ${formatDisplayDate(agreementDraft.startDate)}
          </div>

          <div class="legal-party-box">
            <strong>First Party (Landlord / Owner)</strong>
            Mr./Ms. <b>${s(agreementDraft.landlordName)}</b>, S/o, D/o, W/o ${s(agreementDraft.landlordParent)}, residing at ${s(agreementDraft.landlordAddress)} (hereinafter referred to as the "OWNER").
          </div>

          <div class="legal-party-box">
            <strong>Second Party (Tenant / Lessee)</strong>
            Mr./Ms. <b>${s(agreementDraft.tenantName)}</b>, S/o, D/o, W/o ${s(agreementDraft.tenantParent)}, permanent resident of ${s(agreementDraft.tenantPermanentAddress)} (hereinafter referred to as the "TENANT").
          </div>

          <p>
            Whereas the Owner is the lawful owner of the residential premises situated at <b>${s(agreementDraft.rentedAddress)}</b> and has agreed to let out the said premises to the Tenant on the following mutually agreed terms:
          </p>

          <ol class="legal-clauses-list">
            <li><b>Tenancy Period:</b> This tenancy shall remain valid for <b>${s(agreementDraft.durationMonths)} months</b> commencing from <b>${formatDisplayDate(agreementDraft.startDate)}</b>.</li>
            <li><b>Monthly Rent:</b> The Tenant shall pay a monthly rent of <b>₹${rentNum.toLocaleString('en-IN')}/-</b> on or before the 7th day of every English calendar month via UPI, Bank Transfer, or Cash against receipt.</li>
            <li><b>Refundable Security Deposit:</b> The Tenant has paid an interest-free refundable security deposit of <b>₹${depNum.toLocaleString('en-IN')}/-</b>, refundable at the time of handing over vacant peaceful possession after adjusting unpaid electricity/damage dues, if any.</li>
            <li><b>Electricity &amp; Water:</b> Electricity charges shall be paid by the Tenant as per actual sub-meter reading.</li>
            <li><b>Residential Purpose &amp; Sub-letting:</b> The premises shall be used strictly for residential living and shall not be sub-let to any third party without written consent of the Owner.</li>
            <li><b>Termination Notice:</b> Either party may terminate this agreement by giving <b>${s(agreementDraft.noticeDays)} days</b> prior written notice.</li>
          </ol>

          <div class="legal-sign-grid">
            <div class="legal-sign-box">
              <div class="sign-line-space"></div>
              <strong>${s(agreementDraft.landlordName)}</strong>
              <span>Signature of Landlord (Owner)</span>
            </div>
            <div class="legal-sign-box">
              <div class="sign-line-space"></div>
              <strong>${s(agreementDraft.tenantName)}</strong>
              <span>Signature of Tenant</span>
            </div>
          </div>

          <div class="legal-sign-grid" style="margin-top:10px;border-top:none;">
            <div class="legal-sign-box">
              <div class="sign-line-space" style="height:24px;"></div>
              <span>Witness 1 (Name &amp; Sign)</span>
            </div>
            <div class="legal-sign-box">
              <div class="sign-line-space" style="height:24px;"></div>
              <span>Witness 2 (Name &amp; Sign)</span>
            </div>
          </div>

          <div class="legal-footer-note">
            Generated via Bhumi-Go Free Legal Document Utility • Direct Owner Rental Platform
          </div>
        </div>
      `;
    },

    printRentAgreement() {
      this.printA4Document(this.buildRentAgreementDocHTML());
    },

    shareAgreementWhatsApp() {
      const text =
        `📄 *Rent Agreement Draft (Bhumi-Go)*\n` +
        `• Owner: ${agreementDraft.landlordName}\n` +
        `• Tenant: ${agreementDraft.tenantName}\n` +
        `• Property: ${agreementDraft.rentedAddress}\n` +
        `• Monthly Rent: ₹${Number(agreementDraft.monthlyRent || 0).toLocaleString('en-IN')} | Deposit: ₹${Number(agreementDraft.securityDeposit || 0).toLocaleString('en-IN')}\n` +
        `• Duration: ${agreementDraft.durationMonths} Months (Start: ${formatDisplayDate(agreementDraft.startDate)})\n` +
        `👉 Apna free Rent Agreement PDF banayein Bhumi-Go par: ${window.location.origin}${window.location.pathname}?tool=rent-agreement`;

      if (navigator.share) {
        navigator.share({ title: 'Rent Agreement Draft — Bhumi-Go', text }).catch(() => {});
      } else if (navigator.clipboard) {
        navigator.clipboard.writeText(text);
        window.BhumiApp.showToast('Rent Agreement summary copied for WhatsApp!');
      }
    },

    /* ======================================================================
       TOOL 2: TENANT POLICE VERIFICATION FORM GENERATOR
       ====================================================================== */
    renderPoliceVerificationTool(containerEl) {
      if (!containerEl) return;

      containerEl.innerHTML = `
        <div class="tool-hero-banner">
          <span class="tool-hero-badge">LANDLORD SAFETY &amp; COMPLIANCE • DPDP SAFE</span>
          <h3>Tenant Police Verification Form</h3>
          <p>Naye kirayedar ko room dene se pehle local Thana / Police Station mein jama karne ke liye Kirayedar Satyapan Form taiyar karein.</p>
        </div>

        <div class="tool-work-card">
          <div class="tool-card-heading"><span>1. Police Station &amp; Landlord Info</span></div>

          <div class="tool-grid-2">
            <div>
              <label class="auth-field-label">Local Police Station (Thana)</label>
              <input type="text" class="tool-number-input" value="${window.BhumiSecurity.sanitize(policeDraft.policeStation)}" oninput="BhumiLegalDocs.updatePolice('policeStation', this.value)" />
            </div>
            <div>
              <label class="auth-field-label">District &amp; State</label>
              <input type="text" class="tool-number-input" value="${window.BhumiSecurity.sanitize(policeDraft.districtCity)}" oninput="BhumiLegalDocs.updatePolice('districtCity', this.value)" />
            </div>
          </div>

          <div class="tool-grid-2">
            <div>
              <label class="auth-field-label">Owner / Landlord Name</label>
              <input type="text" class="tool-number-input" value="${window.BhumiSecurity.sanitize(policeDraft.landlordName)}" oninput="BhumiLegalDocs.updatePolice('landlordName', this.value)" />
            </div>
            <div>
              <label class="auth-field-label">Owner Mobile</label>
              <input type="tel" class="tool-number-input" value="${window.BhumiSecurity.sanitize(policeDraft.landlordMobile)}" oninput="BhumiLegalDocs.updatePolice('landlordMobile', this.value)" />
            </div>
          </div>

          <div class="auth-form-group" style="margin-bottom:0;">
            <label class="auth-field-label">Rented House / Flat Address</label>
            <div class="auth-input-box">
              <input type="text" class="auth-text-input" value="${window.BhumiSecurity.sanitize(policeDraft.landlordAddress)}" oninput="BhumiLegalDocs.updatePolice('landlordAddress', this.value)" />
            </div>
          </div>
        </div>

        <div class="tool-work-card">
          <div class="tool-card-heading"><span>2. Tenant (Kirayedar) Details</span></div>

          <div class="tool-grid-2">
            <div>
              <label class="auth-field-label">Tenant Full Name</label>
              <input type="text" class="tool-number-input" value="${window.BhumiSecurity.sanitize(policeDraft.tenantName)}" oninput="BhumiLegalDocs.updatePolice('tenantName', this.value)" />
            </div>
            <div>
              <label class="auth-field-label">Father / Spouse Name</label>
              <input type="text" class="tool-number-input" value="${window.BhumiSecurity.sanitize(policeDraft.tenantParent)}" oninput="BhumiLegalDocs.updatePolice('tenantParent', this.value)" />
            </div>
          </div>

          <div class="tool-grid-2">
            <div>
              <label class="auth-field-label">Tenant Mobile</label>
              <input type="tel" class="tool-number-input" value="${window.BhumiSecurity.sanitize(policeDraft.tenantMobile)}" oninput="BhumiLegalDocs.updatePolice('tenantMobile', this.value)" />
            </div>
            <div>
              <label class="auth-field-label">Shifting / Move-In Date</label>
              <input type="date" class="tool-number-input" value="${policeDraft.moveInDate}" onchange="BhumiLegalDocs.updatePolice('moveInDate', this.value)" />
            </div>
          </div>

          <div class="auth-form-group">
            <label class="auth-field-label">Permanent Home Village / City Address</label>
            <div class="auth-input-box">
              <input type="text" class="auth-text-input" value="${window.BhumiSecurity.sanitize(policeDraft.tenantPermanentAddress)}" oninput="BhumiLegalDocs.updatePolice('tenantPermanentAddress', this.value)" />
            </div>
          </div>

          <div class="tool-grid-2">
            <div>
              <label class="auth-field-label">Photo ID Proof Type</label>
              <select class="tool-select" onchange="BhumiLegalDocs.updatePolice('idProofType', this.value)">
                <option value="Aadhaar Card" ${policeDraft.idProofType === 'Aadhaar Card' ? 'selected' : ''}>Aadhaar Card</option>
                <option value="Voter ID (EPIC)" ${policeDraft.idProofType === 'Voter ID (EPIC)' ? 'selected' : ''}>Voter ID (EPIC)</option>
                <option value="Driving License" ${policeDraft.idProofType === 'Driving License' ? 'selected' : ''}>Driving License</option>
                <option value="Passport" ${policeDraft.idProofType === 'Passport' ? 'selected' : ''}>Passport</option>
              </select>
            </div>
            <div>
              <label class="auth-field-label">Last 4 Digits of ID (Privacy Safe)</label>
              <input type="text" maxlength="4" class="tool-number-input" value="${window.BhumiSecurity.sanitize(policeDraft.idLastFour)}" oninput="BhumiLegalDocs.updatePolice('idLastFour', this.value)" />
            </div>
          </div>

          <div class="tool-grid-2" style="margin-bottom:0;">
            <div>
              <label class="auth-field-label">Occupation / Student</label>
              <input type="text" class="tool-number-input" value="${window.BhumiSecurity.sanitize(policeDraft.occupation)}" oninput="BhumiLegalDocs.updatePolice('occupation', this.value)" />
            </div>
            <div>
              <label class="auth-field-label">Office / College Name</label>
              <input type="text" class="tool-number-input" value="${window.BhumiSecurity.sanitize(policeDraft.workplaceOrCollege)}" oninput="BhumiLegalDocs.updatePolice('workplaceOrCollege', this.value)" />
            </div>
          </div>
        </div>

        <!-- Live Police Verification Form Preview -->
        <div class="legal-doc-preview-frame" id="policeFormLiveMount">
          ${this.buildPoliceVerificationDocHTML()}
        </div>

        <button type="button" class="promo-cta-btn full-w" style="margin-bottom:14px;" onclick="BhumiLegalDocs.printPoliceForm()">
          🖨️ Print / Save Tenant Verification PDF
        </button>
      `;
    },

    updatePolice(key, val) {
      policeDraft[key] = val;
      const mount = document.getElementById('policeFormLiveMount');
      if (mount) mount.innerHTML = this.buildPoliceVerificationDocHTML();
    },

    buildPoliceVerificationDocHTML() {
      const s = window.BhumiSecurity.sanitize;
      return `
        <div class="legal-a4-doc">
          <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:10px;margin-bottom:10px;">
            <div>
              <strong>To,</strong><br/>
              The Station House Officer (SHO),<br/>
              <b>${s(policeDraft.policeStation)}</b>, ${s(policeDraft.districtCity)}
            </div>
            <div style="width:68px;height:80px;border:1.5px dashed #6B7280;border-radius:6px;display:flex;align-items:center;justify-content:center;text-align:center;font-size:9px;color:#6B7280;padding:4px;flex-shrink:0;">
              Affix Tenant Passport Photo
            </div>
          </div>

          <div class="legal-doc-main-title">Tenant Information &amp; Verification Form</div>
          <div class="legal-doc-sub-date">Date of Submission: ${formatDisplayDate(getTodayISO())}</div>

          <table class="legal-table">
            <tr><th>Landlord / Owner Name</th><td>${s(policeDraft.landlordName)} (Mob: +91 ${s(policeDraft.landlordMobile)})</td></tr>
            <tr><th>Rented Premises Address</th><td>${s(policeDraft.landlordAddress)}</td></tr>
            <tr><th>Tenant Full Name</th><td><b>${s(policeDraft.tenantName)}</b></td></tr>
            <tr><th>Father / Spouse Name</th><td>${s(policeDraft.tenantParent)}</td></tr>
            <tr><th>Tenant Mobile Number</th><td>+91 ${s(policeDraft.tenantMobile)}</td></tr>
            <tr><th>Tenancy Start Date</th><td>${formatDisplayDate(policeDraft.moveInDate)}</td></tr>
            <tr><th>Permanent Home Address</th><td>${s(policeDraft.tenantPermanentAddress)}</td></tr>
            <tr><th>ID Proof Attached</th><td>${s(policeDraft.idProofType)} (Ending with XXXX-${s(policeDraft.idLastFour)})</td></tr>
            <tr><th>Occupation &amp; Office/College</th><td>${s(policeDraft.occupation)} — ${s(policeDraft.workplaceOrCollege)}</td></tr>
            <tr><th>Family / Co-Occupants</th><td>${s(policeDraft.familyMembersCount)}</td></tr>
          </table>

          <p style="font-size:10.5px;color:#374151;">
            <b>Declaration:</b> We hereby declare that the particulars stated above are true and self-attested copies of photo identity proof are enclosed herewith for official police record verification.
          </p>

          <div class="legal-sign-grid">
            <div class="legal-sign-box">
              <div class="sign-line-space"></div>
              <strong>${s(policeDraft.tenantName)}</strong>
              <span>Signature of Tenant</span>
            </div>
            <div class="legal-sign-box">
              <div class="sign-line-space"></div>
              <strong>${s(policeDraft.landlordName)}</strong>
              <span>Signature of Landlord</span>
            </div>
          </div>

          <div class="legal-footer-note">
            Prepared via Bhumi-Go Tenant Safety Utility • Attach Self-Attested ID Copy
          </div>
        </div>
      `;
    },

    printPoliceForm() {
      this.printA4Document(this.buildPoliceVerificationDocHTML());
    },

    /* ======================================================================
       TOOL 3: DIGITAL HRA RENT RECEIPT GENERATOR (TAX EXEMPTION SLIP)
       ====================================================================== */
    renderHRAReceiptTool(containerEl) {
      if (!containerEl) return;

      containerEl.innerHTML = `
        <div class="tool-hero-banner">
          <span class="tool-hero-badge">INCOME TAX HRA SLIP • REVENUE STAMP READY</span>
          <h3>Digital HRA Rent Receipt Generator</h3>
          <p>Employer ko HRA tax exemption proof dene ke liye official monthly ya quarterly Rent Receipt Slip turant banayein.</p>
        </div>

        <div class="tool-work-card">
          <div class="tool-card-heading">
            <span>1. Rent Receipt Details</span>
            <span class="subpage-badge">${hraDraft.receiptNo}</span>
          </div>

          <div class="tool-grid-2">
            <div>
              <label class="auth-field-label">Tenant (Employee) Name</label>
              <input type="text" class="tool-number-input" value="${window.BhumiSecurity.sanitize(hraDraft.tenantName)}" oninput="BhumiLegalDocs.updateHRA('tenantName', this.value)" />
            </div>
            <div>
              <label class="auth-field-label">Landlord (Owner) Name</label>
              <input type="text" class="tool-number-input" value="${window.BhumiSecurity.sanitize(hraDraft.landlordName)}" oninput="BhumiLegalDocs.updateHRA('landlordName', this.value)" />
            </div>
          </div>

          <div class="tool-grid-2">
            <div>
              <label class="auth-field-label">Monthly Rent (₹)</label>
              <input type="number" class="tool-number-input" value="${hraDraft.monthlyRent}" oninput="BhumiLegalDocs.updateHRA('monthlyRent', this.value)" />
            </div>
            <div>
              <label class="auth-field-label">No. of Months Paid</label>
              <select class="tool-select" onchange="BhumiLegalDocs.updateHRA('monthsCount', this.value)">
                <option value="1" ${hraDraft.monthsCount === '1' ? 'selected' : ''}>1 Month</option>
                <option value="3" ${hraDraft.monthsCount === '3' ? 'selected' : ''}>3 Months (Quarterly)</option>
                <option value="6" ${hraDraft.monthsCount === '6' ? 'selected' : ''}>6 Months (Half-Yearly)</option>
                <option value="12" ${hraDraft.monthsCount === '12' ? 'selected' : ''}>12 Months (Annual)</option>
              </select>
            </div>
          </div>

          <div class="tool-grid-2">
            <div>
              <label class="auth-field-label">Rent Period Label</label>
              <input type="text" class="tool-number-input" placeholder="e.g. Dec 2026 or Oct–Dec 2026" value="${window.BhumiSecurity.sanitize(hraDraft.periodLabel)}" oninput="BhumiLegalDocs.updateHRA('periodLabel', this.value)" />
            </div>
            <div>
              <label class="auth-field-label">Receipt Date</label>
              <input type="date" class="tool-number-input" value="${hraDraft.receiptDate}" onchange="BhumiLegalDocs.updateHRA('receiptDate', this.value)" />
            </div>
          </div>

          <div class="auth-form-group">
            <label class="auth-field-label">Rented House Address</label>
            <div class="auth-input-box">
              <input type="text" class="auth-text-input" value="${window.BhumiSecurity.sanitize(hraDraft.rentedAddress)}" oninput="BhumiLegalDocs.updateHRA('rentedAddress', this.value)" />
            </div>
          </div>

          <div class="tool-grid-2" style="margin-bottom:0;">
            <div>
              <label class="auth-field-label">Payment Mode &amp; Ref</label>
              <input type="text" class="tool-number-input" value="${window.BhumiSecurity.sanitize(hraDraft.paymentMode)}" oninput="BhumiLegalDocs.updateHRA('paymentMode', this.value)" />
            </div>
            <div>
              <label class="auth-field-label">Owner PAN (If Annual &gt; ₹1L)</label>
              <input type="text" maxlength="10" placeholder="Optional (e.g. ABCDE1234F)" class="tool-number-input" style="text-transform:uppercase;" value="${window.BhumiSecurity.sanitize(hraDraft.landlordPan)}" oninput="BhumiLegalDocs.updateHRA('landlordPan', this.value.toUpperCase())" />
            </div>
          </div>
        </div>

        <!-- Live HRA Rent Receipt Preview -->
        <div class="legal-doc-preview-frame" id="hraReceiptLiveMount">
          ${this.buildHRAReceiptDocHTML()}
        </div>

        <div class="poster-export-grid">
          <button type="button" class="promo-cta-btn full-w" onclick="BhumiLegalDocs.downloadHRAReceiptPNG()">
            ⬇️ Save Receipt Image
          </button>
          <button type="button" class="wiz-prev-btn" style="width:100%;height:42px;" onclick="BhumiLegalDocs.printHRAReceipt()">
            🖨️ Print / Save PDF
          </button>
        </div>
      `;
    },

    updateHRA(key, val) {
      hraDraft[key] = val;
      const mount = document.getElementById('hraReceiptLiveMount');
      if (mount) mount.innerHTML = this.buildHRAReceiptDocHTML();
    },

    buildHRAReceiptDocHTML() {
      const s = window.BhumiSecurity.sanitize;
      const monthly = Number(hraDraft.monthlyRent) || 0;
      const months = Number(hraDraft.monthsCount) || 1;
      const totalPaid = monthly * months;

      return `
        <div class="legal-a4-doc">
          <div class="hra-receipt-border">
            <div class="hra-top-banner">
              <div>
                <h4>House Rent Receipt</h4>
                <span style="font-size:10px;color:#4B5563;">Under Section 10(13A) of Income Tax Act</span>
              </div>
              <span class="hra-receipt-no">${s(hraDraft.receiptNo)}</span>
            </div>

            <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">
              <div class="hra-amount-pill">Received: ₹${totalPaid.toLocaleString('en-IN')}/-</div>
              <span style="font-size:11px;font-weight:700;color:#374151;">Date: ${formatDisplayDate(hraDraft.receiptDate)}</span>
            </div>

            <p style="font-size:12px;color:#111827;line-height:1.6;margin:8px 0 12px;">
              Received with thanks from Mr./Ms. <b>${s(hraDraft.tenantName)}</b> a sum of <b>₹${totalPaid.toLocaleString('en-IN')}/-</b> (@ ₹${monthly.toLocaleString('en-IN')}/month × ${months} ${months > 1 ? 'months' : 'month'}) via <b>${s(hraDraft.paymentMode)}</b> towards residential house rent for the period <b>${s(hraDraft.periodLabel)}</b> in respect of premises situated at:
            </p>

            <div class="legal-party-box">
              <strong>Rented Residential Address</strong>
              ${s(hraDraft.rentedAddress)}
            </div>

            <div style="display:flex;align-items:flex-end;justify-content:space-between;gap:12px;margin-top:16px;">
              <div style="font-size:11px;color:#374151;">
                <div><b>Landlord Name:</b> ${s(hraDraft.landlordName)}</div>
                ${hraDraft.landlordPan ? `<div><b>Landlord PAN:</b> ${s(hraDraft.landlordPan)}</div>` : ''}
              </div>

              <div style="text-align:center;">
                <div class="revenue-stamp-box">Affix ₹1 Revenue Stamp (If Cash &gt; ₹5,000)</div>
                <strong style="font-size:11px;">${s(hraDraft.landlordName)}</strong><br/>
                <span style="font-size:9.5px;color:#6B7280;">Landlord Signature</span>
              </div>
            </div>
          </div>

          <div class="legal-footer-note">
            Generated Free via Bhumi-Go HRA Rent Receipt Tool
          </div>
        </div>
      `;
    },

    printHRAReceipt() {
      this.printA4Document(this.buildHRAReceiptDocHTML());
    },

    downloadHRAReceiptPNG() {
      const monthly = Number(hraDraft.monthlyRent) || 0;
      const months = Number(hraDraft.monthsCount) || 1;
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
      ctx.fillText(`Receipt No: ${hraDraft.receiptNo}   |   Date: ${formatDisplayDate(hraDraft.receiptDate)}`, 64, 138);

      ctx.fillStyle = '#EBF3EE';
      ctx.fillRect(64, 168, 460, 64);
      ctx.fillStyle = '#1B5E3A';
      ctx.font = '900 32px sans-serif';
      ctx.fillText(`Amount Paid: ₹${totalPaid.toLocaleString('en-IN')}/-`, 84, 210);

      ctx.fillStyle = '#111827';
      ctx.font = '25px sans-serif';
      ctx.fillText(`Received from: ${hraDraft.tenantName}`, 64, 290);
      ctx.fillText(`For Period: ${hraDraft.periodLabel} (${months} Mo @ ₹${monthly.toLocaleString('en-IN')}/mo)`, 64, 340);
      ctx.fillText(`Payment Mode: ${hraDraft.paymentMode}`, 64, 390);
      ctx.fillText(`Address: ${(hraDraft.rentedAddress || '').slice(0, 58)}`, 64, 440);

      ctx.font = 'bold 25px sans-serif';
      ctx.fillText(`Landlord: ${hraDraft.landlordName}${hraDraft.landlordPan ? `  |  PAN: ${hraDraft.landlordPan}` : ''}`, 64, 520);

      // Revenue Stamp & Signature Box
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
      link.download = `${hraDraft.receiptNo}.png`;
      link.href = canvas.toDataURL('image/png');
      link.click();
      window.BhumiApp.showToast('HRA Rent Receipt Saved! ✓');
    }
  };

  window.BhumiLegalDocs = BhumiLegalDocs;
  document.addEventListener('DOMContentLoaded', () => BhumiLegalDocs.init());
})(window);
