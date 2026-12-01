/**
 * ============================================================================
 * BHUMI-GO BATCH 14 — COMMUNITY GROWTH TOOLS:
 * 1. "Post Your Requirement" — Reverse-Search Demand Board ('post-requirement')
 *    - Tenants/Buyers post budget, locality & room/plot requirement
 *    - Landlords tap "Offer My Property" to pitch their Bhumi-Go listing via WhatsApp
 * 2. Roommate & Flatmate Finder ('roommate-finder')
 *    - Students & Working Bachelors post shared room / flatmate openings
 *    - Gender, Student/Working & Lifestyle preference filters + Per-Person Rent Split
 * - Strict XSS Sanitization, Rate Limiting & Anti-IDOR Ownership Delete
 * ============================================================================
 */

(function (window) {
  'use strict';

  const REQUIREMENTS_STORAGE_KEY = 'bhumigo_requirements_board_v1';
  const ROOMMATES_STORAGE_KEY = 'bhumigo_roommates_board_v1';

  const SEED_REQUIREMENTS = [
    {
      id: 'REQ-501',
      userId: 'seed_user_1',
      seekerName: 'Saurabh Kumar',
      seekerMobile: '9835112233',
      mode: 'rent',
      categoryLabel: '2BHK Family Flat',
      locality: 'Boring Road / S.K. Puri',
      budgetText: 'Up to ₹13,000 / month',
      urgency: 'Shifting This Week',
      notes: 'Family (3 members) ke liye airy 2BHK chahiye with bike parking and 24x7 water. Direct owner only.',
      postedTime: '2h ago'
    },
    {
      id: 'REQ-502',
      userId: 'seed_user_2',
      seekerName: 'Priya Kumari',
      seekerMobile: '9431099887',
      mode: 'rent',
      categoryLabel: 'Single Room / Girls PG',
      locality: 'Rajendra Nagar / Bazar Samiti',
      budgetText: '₹4,000 – ₹5,500 / month',
      urgency: 'Immediate',
      notes: 'BPSC preparation ke liye peaceful single room ya 2-bed girls PG chahiye walking distance se.',
      postedTime: '5h ago'
    },
    {
      id: 'REQ-503',
      userId: 'seed_user_3',
      seekerName: 'Dr. Anand Prakash',
      seekerMobile: '9709876543',
      mode: 'buy',
      categoryLabel: 'Residential Plot (1.5 – 2 Kattha)',
      locality: 'Bailey Road / Danapur / Gola Road',
      budgetText: '₹40 Lakh – ₹65 Lakh',
      urgency: 'Ready Buyer',
      notes: '20ft road par east ya north facing clear-title plot chahiye turant registry ke liye.',
      postedTime: '1d ago'
    },
    {
      id: 'REQ-504',
      userId: 'seed_user_4',
      seekerName: 'Rakesh Ranjan',
      seekerMobile: '9934567890',
      mode: 'rent',
      categoryLabel: 'Ground Floor Shop / Clinic',
      locality: 'Kankarbagh Main Road',
      budgetText: 'Up to ₹22,000 / month',
      urgency: 'Within 15 Days',
      notes: '400–600 sq.ft road-facing shop chahiye pharmacy aur clinic ke liye.',
      postedTime: '1d ago'
    }
  ];

  const SEED_ROOMMATES = [
    {
      id: 'RM-301',
      userId: 'seed_rm_1',
      posterName: 'Ankit Raj',
      posterMobile: '9835667788',
      postType: 'Have Room • Need 1 Roommate',
      genderGroup: 'Boys Only',
      profileRole: 'B.Tech / UPSC Student',
      locality: 'Boring Road Crossing, Patna',
      rentPerPerson: '₹4,250 / person',
      roomSetup: '2BHK Flat (Separate Bedroom)',
      lifestyle: ['Quiet Study', 'Non-Smoker', 'Fiber Wi-Fi', 'Cook Available'],
      notes: '2BHK flat already rented hai, 1 separate room khali hai. Direct owner flat, zero brokerage.',
      postedTime: '3h ago'
    },
    {
      id: 'RM-302',
      userId: 'seed_rm_2',
      posterName: 'Neha Singh',
      posterMobile: '9431223344',
      postType: 'Have Room • Need 1 Girl Flatmate',
      genderGroup: 'Girls Only',
      profileRole: 'Medical / SSC Aspirant',
      locality: 'Kankarbagh Colony, Patna',
      rentPerPerson: '₹3,800 / person',
      roomSetup: '2-Room Set + Kitchen',
      lifestyle: ['Safe Colony', '24x7 Water', 'Non-Smoker', 'Veg Preferred'],
      notes: 'Safe family building ke 1st floor par ek female roommate chahiye. RO water aur inverter laga hua hai.',
      postedTime: '6h ago'
    },
    {
      id: 'RM-303',
      userId: 'seed_rm_3',
      posterName: 'Vivek Verma',
      posterMobile: '9123498765',
      postType: 'Looking for Shared Flat / Partner',
      genderGroup: 'Boys Only',
      profileRole: 'Bank / IT Working',
      locality: 'Patliputra / Ashiana Digha',
      rentPerPerson: 'Budget ₹4,500 – ₹6,000',
      roomSetup: '2BHK / 3BHK Flat Share',
      lifestyle: ['Working Prof', 'Clean & Tidy', 'Bike Parking'],
      notes: 'Patliputra ya Ashiana area mein 2BHK flat share karne ke liye 1-2 working flatmates dhundh raha hoon.',
      postedTime: '1d ago'
    }
  ];

  let reqFilter = { mode: 'all', query: '' };
  let rmFilter = { gender: 'all', query: '' };

  const BhumiCommunityGrowth = {
    init() {
      this.registerModules();
    },

    getRequirementsList() {
      try {
        const custom = JSON.parse(localStorage.getItem(REQUIREMENTS_STORAGE_KEY) || '[]');
        return [...custom, ...SEED_REQUIREMENTS];
      } catch (e) {
        return [...SEED_REQUIREMENTS];
      }
    },

    saveCustomRequirements(customOnly) {
      try {
        localStorage.setItem(REQUIREMENTS_STORAGE_KEY, JSON.stringify(customOnly));
      } catch (e) {}
    },

    getRoommatesList() {
      try {
        const custom = JSON.parse(localStorage.getItem(ROOMMATES_STORAGE_KEY) || '[]');
        return [...custom, ...SEED_ROOMMATES];
      } catch (e) {
        return [...SEED_ROOMMATES];
      }
    },

    saveCustomRoommates(customOnly) {
      try {
        localStorage.setItem(ROOMMATES_STORAGE_KEY, JSON.stringify(customOnly));
      } catch (e) {}
    },

    registerModules() {
      window.BhumiFeatureModules = window.BhumiFeatureModules || {};

      window.BhumiFeatureModules['post-requirement'] = (containerEl) => {
        this.renderDemandBoardWorkspace(containerEl);
      };

      window.BhumiFeatureModules['roommate-finder'] = (containerEl) => {
        this.renderRoommateFinderWorkspace(containerEl);
      };
    },

    /* ======================================================================
       TOOL 1: "POST YOUR REQUIREMENT" (REVERSE-SEARCH DEMAND BOARD)
       ====================================================================== */
    renderDemandBoardWorkspace(containerEl) {
      if (!containerEl) return;

      containerEl.innerHTML = `
        <div class="tool-hero-banner">
          <span class="tool-hero-badge">REVERSE SEARCH • OWNERS CONTACT YOU</span>
          <h3>Post Your Room / Plot Requirement</h3>
          <p>Pasand ka ghar nahi mila? Apna budget aur area post karein—aas-paas ke Direct Owners khud aapko room ya plot offer karenge!</p>
        </div>

        <div class="community-top-cta-bar">
          <span>Apni zaroorat free mein post karein</span>
          <button type="button" class="promo-cta-btn" onclick="BhumiCommunityGrowth.openNewRequirementSheet()">
            + Post Requirement
          </button>
        </div>

        <div class="hub-search-box" style="margin-bottom:10px;">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round">
            <circle cx="11" cy="11" r="8"></circle>
            <line x1="21" y1="21" x2="16.65" y2="16.65"></line>
          </svg>
          <input
            type="text"
            placeholder="Filter by area (Boring Road, Bailey Road, 2BHK...)"
            value="${window.BhumiSecurity.sanitize(reqFilter.query)}"
            oninput="BhumiCommunityGrowth.handleReqSearch(this.value)"
          />
        </div>

        <div class="hub-filter-strip" style="margin-bottom:13px;">
          <button type="button" class="hub-cat-pill ${reqFilter.mode === 'all' ? 'active' : ''}" onclick="BhumiCommunityGrowth.setReqModeFilter('all', this)">All Needs</button>
          <button type="button" class="hub-cat-pill ${reqFilter.mode === 'rent' ? 'active' : ''}" onclick="BhumiCommunityGrowth.setReqModeFilter('rent', this)">Rent Wanted</button>
          <button type="button" class="hub-cat-pill ${reqFilter.mode === 'buy' ? 'active' : ''}" onclick="BhumiCommunityGrowth.setReqModeFilter('buy', this)">Buy Plot / House</button>
        </div>

        <div id="b14RequirementsListMount"></div>
      `;

      this.renderRequirementCards();
    },

    handleReqSearch(val) {
      reqFilter.query = window.BhumiSecurity.sanitizeQuery(val).toLowerCase();
      this.renderRequirementCards();
    },

    setReqModeFilter(mode, btnEl) {
      reqFilter.mode = mode;
      document.querySelectorAll('#featureStageBody .hub-cat-pill').forEach((p) => p.classList.remove('active'));
      if (btnEl) btnEl.classList.add('active');
      this.renderRequirementCards();
    },

    renderRequirementCards() {
      const mount = document.getElementById('b14RequirementsListMount');
      if (!mount) return;

      const user = window.BhumiAuth ? window.BhumiAuth.getCurrentUser() : null;
      const list = this.getRequirementsList().filter((item) => {
        const modeOk = reqFilter.mode === 'all' || item.mode === reqFilter.mode;
        const qOk =
          !reqFilter.query ||
          item.locality.toLowerCase().includes(reqFilter.query) ||
          item.categoryLabel.toLowerCase().includes(reqFilter.query) ||
          item.notes.toLowerCase().includes(reqFilter.query);
        return modeOk && qOk;
      });

      if (list.length === 0) {
        mount.innerHTML = `
          <div class="empty-state-card">
            <h3>No Matching Requirements</h3>
            <p>Doosra area search karein ya apni requirement post karein.</p>
          </div>
        `;
        return;
      }

      mount.innerHTML = list
        .map((req) => {
          const isMine = user && req.userId === user.uid;
          const s = window.BhumiSecurity.sanitize;
          const initials = s(req.seekerName).split(/\s+/).map((w) => w[0]).join('').slice(0, 2).toUpperCase();

          return `
            <article class="demand-req-card">
              <div class="demand-card-head">
                <span class="demand-type-pill ${req.mode === 'buy' ? 'buy' : ''}">
                  ${req.mode === 'buy' ? '🏡 BUYER LOOKING' : '🔑 TENANT LOOKING'}
                </span>
                <span class="demand-urgency-tag">⏰ ${s(req.urgency)} • ${s(req.postedTime)}</span>
              </div>

              <h4 class="demand-req-title">${s(req.categoryLabel)}</h4>

              <div class="demand-meta-strip">
                <span>💰 ${s(req.budgetText)}</span>
                <span>📍 ${s(req.locality)}</span>
              </div>

              <p class="demand-notes-text">${s(req.notes)}</p>

              <div class="demand-card-footer">
                <div class="seeker-mini-identity">
                  <div class="seeker-mini-avatar">${initials}</div>
                  <span>${s(req.seekerName)}</span>
                </div>
                ${
                  isMine
                    ? `<button type="button" class="remove-own-post-btn" onclick="BhumiCommunityGrowth.deleteRequirement('${req.id}')">✓ Fulfilled / Remove</button>`
                    : `<button type="button" class="offer-prop-action-btn" onclick="BhumiCommunityGrowth.openOfferPropertySheet('${req.id}')">Offer My Property →</button>`
                }
              </div>
            </article>
          `;
        })
        .join('');
    },

    openNewRequirementSheet() {
      const user = window.BhumiAuth ? window.BhumiAuth.getCurrentUser() : null;
      if (!user) {
        window.BhumiApp.showToast('Requirement post karne ke liye pehle login karein');
        if (window.BhumiAuth) window.BhumiAuth.openAuthModal();
        return;
      }

      window.BhumiApp.openBottomSheet(`
        <div class="auth-sheet-header">
          <div class="auth-shield-badge">📢</div>
          <div>
            <h3 class="auth-sheet-title">Post Your Requirement</h3>
            <p class="auth-sheet-sub">Direct owners aapki need dekh kar contact karenge</p>
          </div>
        </div>

        <form onsubmit="BhumiCommunityGrowth.submitNewRequirement(event)">
          <div class="tool-grid-2">
            <div>
              <label class="auth-field-label">Need Type</label>
              <select id="reqFormMode" class="tool-select">
                <option value="rent">Rent (Room / Flat / Shop)</option>
                <option value="buy">Buy (Plot / House / Flat)</option>
              </select>
            </div>
            <div>
              <label class="auth-field-label">Urgency</label>
              <select id="reqFormUrgency" class="tool-select">
                <option value="Immediate">Immediate</option>
                <option value="This Week">This Week</option>
                <option value="Within 15 Days">Within 15 Days</option>
              </select>
            </div>
          </div>

          <div class="auth-form-group">
            <label class="auth-field-label">Kya Chahiye? (Category &amp; Size)</label>
            <div class="auth-input-box">
              <input type="text" id="reqFormCat" class="auth-text-input" placeholder="e.g. 2BHK Flat ya 2 Kattha Plot" maxlength="55" required />
            </div>
          </div>

          <div class="tool-grid-2">
            <div>
              <label class="auth-field-label">Preferred Area / Colony</label>
              <input type="text" id="reqFormLoc" class="tool-number-input" placeholder="e.g. Boring Road" maxlength="45" required />
            </div>
            <div>
              <label class="auth-field-label">Max Budget (₹)</label>
              <input type="text" id="reqFormBudget" class="tool-number-input" placeholder="e.g. Up to ₹12,000/mo" maxlength="30" required />
            </div>
          </div>

          <div class="auth-form-group">
            <label class="auth-field-label">Extra Requirements</label>
            <textarea id="reqFormNotes" class="wiz-textarea" placeholder="Family/Students, parking, road width, etc..." maxlength="240"></textarea>
          </div>

          <button type="submit" class="promo-cta-btn full-w">✓ Publish Requirement Free</button>
        </form>
      `);
    },

    submitNewRequirement(e) {
      e.preventDefault();
      const user = window.BhumiAuth ? window.BhumiAuth.getCurrentUser() : null;
      if (!user) return;

      if (!window.BhumiSecurity.checkRateLimit('post_req', 4, 30000)) {
        window.BhumiApp.showToast('Thoda ruk kar post karein');
        return;
      }

      const mode = document.getElementById('reqFormMode')?.value || 'rent';
      const urgency = window.BhumiSecurity.sanitize(document.getElementById('reqFormUrgency')?.value || 'Immediate');
      const categoryLabel = window.BhumiSecurity.sanitize(document.getElementById('reqFormCat')?.value || '');
      const locality = window.BhumiSecurity.sanitize(document.getElementById('reqFormLoc')?.value || '');
      const budgetText = window.BhumiSecurity.sanitize(document.getElementById('reqFormBudget')?.value || '');
      const notes =
        window.BhumiSecurity.sanitize(document.getElementById('reqFormNotes')?.value || '') ||
        'Direct owner only, zero brokerage.';

      if (categoryLabel.length < 3 || locality.length < 3) {
        window.BhumiApp.showToast('Kripya category aur area likhein');
        return;
      }

      const newReq = {
        id: `REQ-${Math.floor(600 + Math.random() * 399)}`,
        userId: user.uid,
        seekerName: user.name,
        seekerMobile: user.mobile,
        mode,
        categoryLabel,
        locality,
        budgetText,
        urgency,
        notes,
        postedTime: 'Just now'
      };

      const existingCustom = JSON.parse(localStorage.getItem(REQUIREMENTS_STORAGE_KEY) || '[]');
      existingCustom.unshift(newReq);
      this.saveCustomRequirements(existingCustom);

      window.BhumiApp.closeBottomSheet();
      this.renderRequirementCards();
      window.BhumiApp.showToast('Requirement Live! Owners can now offer properties');
    },

    deleteRequirement(reqId) {
      const user = window.BhumiAuth ? window.BhumiAuth.getCurrentUser() : null;
      if (!user) return;
      const existingCustom = JSON.parse(localStorage.getItem(REQUIREMENTS_STORAGE_KEY) || '[]');
      const updated = existingCustom.filter((r) => !(r.id === reqId && r.userId === user.uid));
      this.saveCustomRequirements(updated);
      this.renderRequirementCards();
      window.BhumiApp.showToast('Requirement Removed');
    },

    openOfferPropertySheet(reqId) {
      const user = window.BhumiAuth ? window.BhumiAuth.getCurrentUser() : null;
      if (!user) {
        window.BhumiApp.showToast('Property offer bhejne ke liye pehle login karein');
        if (window.BhumiAuth) window.BhumiAuth.openAuthModal();
        return;
      }

      const req = this.getRequirementsList().find((r) => r.id === reqId);
      if (!req) return;

      const myProps = window.BhumiPostWizard
        ? window.BhumiPostWizard.getUserListings().filter((p) => p.ownerId === user.uid)
        : [];

      const pickerHTML =
        myProps.length > 0
          ? `
          <div class="auth-form-group">
            <label class="auth-field-label">Select Your Listed Bhumi-Go Property</label>
            <select id="offerSelectMyProp" class="tool-select">
              ${myProps
                .map(
                  (p) => `<option value="${p.id}">${p.id} — ${window.BhumiSecurity.sanitize(p.title)} (${p.priceText}${p.priceUnit})</option>`
                )
                .join('')}
            </select>
          </div>
        `
          : `
          <div class="auth-form-group">
            <label class="auth-field-label">Apni Property Details Likhein</label>
            <div class="auth-input-box">
              <input type="text" id="offerManualPropText" class="auth-text-input" placeholder="e.g. 2BHK Flat in Boring Road @ ₹12,500/mo" maxlength="90" required />
            </div>
          </div>
        `;

      window.BhumiApp.openBottomSheet(`
        <h3 style="font-size:16px;font-weight:800;margin-bottom:4px;">Offer Property to ${window.BhumiSecurity.sanitize(req.seekerName)}</h3>
        <p style="font-size:12px;color:#56685E;margin-bottom:12px;">
          Need: <strong>${window.BhumiSecurity.sanitize(req.categoryLabel)}</strong> in ${window.BhumiSecurity.sanitize(req.locality)} (${window.BhumiSecurity.sanitize(req.budgetText)})
        </p>
        ${pickerHTML}
        <button type="button" class="lead-btn-whatsapp" style="width:100%;" onclick="BhumiCommunityGrowth.sendWhatsAppOffer('${req.id}')">
          Send Direct Offer on WhatsApp →
        </button>
      `);
    },

    sendWhatsAppOffer(reqId) {
      const user = window.BhumiAuth ? window.BhumiAuth.getCurrentUser() : null;
      const req = this.getRequirementsList().find((r) => r.id === reqId);
      if (!user || !req) return;

      const selectEl = document.getElementById('offerSelectMyProp');
      const manualEl = document.getElementById('offerManualPropText');
      let offerSummary = '';

      if (selectEl && selectEl.value) {
        const myProps = window.BhumiPostWizard ? window.BhumiPostWizard.getUserListings() : [];
        const chosen = myProps.find((p) => p.id === selectEl.value);
        if (chosen) {
          offerSummary = `${chosen.title} (${chosen.location}) — ${chosen.priceText}${chosen.priceUnit} | Link: ${window.location.origin}${window.location.pathname}?property=${chosen.id}`;
        }
      } else if (manualEl) {
        offerSummary = window.BhumiSecurity.sanitize(manualEl.value);
      }

      if (!offerSummary) {
        window.BhumiApp.showToast('Kripya apni property details likhein');
        return;
      }

      const msg = encodeURIComponent(
        `Namaste ${req.seekerName} ji, maine Bhumi-Go Demand Board par aapki requirement (${req.categoryLabel}) dekhi.\n` +
        `Mere paas direct owner property available hai (0% brokerage):\n` +
        `🏡 ${offerSummary}\n` +
        `— ${user.name} (+91 ${user.mobile})`
      );

      window.BhumiApp.closeBottomSheet();
      window.open(`https://wa.me/91${req.seekerMobile}?text=${msg}`, '_blank', 'noopener');
    },

    /* ======================================================================
       TOOL 2: ROOMMATE & FLATMATE FINDER (STUDENTS & BACHELORS)
       ====================================================================== */
    renderRoommateFinderWorkspace(containerEl) {
      if (!containerEl) return;

      containerEl.innerHTML = `
        <div class="tool-hero-banner">
          <span class="tool-hero-badge">STUDENTS &amp; WORKING BACHELORS • SPLIT RENT</span>
          <h3>Roommate &amp; Flatmate Finder</h3>
          <p>Kiraya aur kharcha aadha karne ke liye verified roommate ya shared flat partner dhundhein—bina kisi dalal ke.</p>
        </div>

        <div class="community-top-cta-bar">
          <span>Roommate chahiye ya room share karna hai?</span>
          <button type="button" class="promo-cta-btn" onclick="BhumiCommunityGrowth.openNewRoommateSheet()">
            + Post Roommate Ad
          </button>
        </div>

        <div class="hub-search-box" style="margin-bottom:10px;">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round">
            <circle cx="11" cy="11" r="8"></circle>
            <line x1="21" y1="21" x2="16.65" y2="16.65"></line>
          </svg>
          <input
            type="text"
            placeholder="Search Boring Road, Kankarbagh, UPSC, IT..."
            value="${window.BhumiSecurity.sanitize(rmFilter.query)}"
            oninput="BhumiCommunityGrowth.handleRmSearch(this.value)"
          />
        </div>

        <div class="hub-filter-strip" style="margin-bottom:13px;">
          <button type="button" class="hub-cat-pill ${rmFilter.gender === 'all' ? 'active' : ''}" onclick="BhumiCommunityGrowth.setRmGenderFilter('all', this)">All</button>
          <button type="button" class="hub-cat-pill ${rmFilter.gender === 'Boys Only' ? 'active' : ''}" onclick="BhumiCommunityGrowth.setRmGenderFilter('Boys Only', this)">Boys Only</button>
          <button type="button" class="hub-cat-pill ${rmFilter.gender === 'Girls Only' ? 'active' : ''}" onclick="BhumiCommunityGrowth.setRmGenderFilter('Girls Only', this)">Girls Only</button>
        </div>

        <div id="b14RoommatesListMount"></div>
      `;

      this.renderRoommateCards();
    },

    handleRmSearch(val) {
      rmFilter.query = window.BhumiSecurity.sanitizeQuery(val).toLowerCase();
      this.renderRoommateCards();
    },

    setRmGenderFilter(gender, btnEl) {
      rmFilter.gender = gender;
      document.querySelectorAll('#featureStageBody .hub-cat-pill').forEach((p) => p.classList.remove('active'));
      if (btnEl) btnEl.classList.add('active');
      this.renderRoommateCards();
    },

    renderRoommateCards() {
      const mount = document.getElementById('b14RoommatesListMount');
      if (!mount) return;

      const user = window.BhumiAuth ? window.BhumiAuth.getCurrentUser() : null;
      const list = this.getRoommatesList().filter((rm) => {
        const gOk = rmFilter.gender === 'all' || rm.genderGroup === rmFilter.gender;
        const qOk =
          !rmFilter.query ||
          rm.locality.toLowerCase().includes(rmFilter.query) ||
          rm.profileRole.toLowerCase().includes(rmFilter.query) ||
          rm.notes.toLowerCase().includes(rmFilter.query);
        return gOk && qOk;
      });

      if (list.length === 0) {
        mount.innerHTML = `
          <div class="empty-state-card">
            <h3>No Roommate Posts Found</h3>
            <p>Apna roommate requirement post karein taaki students aur bachelors aapko contact kar sakein.</p>
          </div>
        `;
        return;
      }

      mount.innerHTML = list
        .map((rm) => {
          const isMine = user && rm.userId === user.uid;
          const s = window.BhumiSecurity.sanitize;
          const initials = s(rm.posterName).split(/\s+/).map((w) => w[0]).join('').slice(0, 2).toUpperCase();
          const isGirls = rm.genderGroup === 'Girls Only';

          return `
            <article class="roommate-card">
              <div class="rm-header-row">
                <div class="rm-person-left">
                  <div class="rm-avatar-ring">${initials}</div>
                  <div class="rm-person-info">
                    <h4>${s(rm.posterName)} • <small style="color:#1B5E3A;">${s(rm.postedTime)}</small></h4>
                    <span>${s(rm.profileRole)} • 📍 ${s(rm.locality)}</span>
                  </div>
                </div>
                <span class="rm-gender-badge ${isGirls ? 'girls' : ''}">${s(rm.genderGroup)}</span>
              </div>

              <div class="rm-split-banner">
                <div>
                  <span style="display:block;font-size:10px;text-transform:uppercase;">${s(rm.postType)}</span>
                  <strong>${s(rm.rentPerPerson)}</strong>
                </div>
                <span>${s(rm.roomSetup)}</span>
              </div>

              <div class="rm-lifestyle-tags">
                ${(rm.lifestyle || []).map((tag) => `<span class="rm-tag-chip">✓ ${s(tag)}</span>`).join('')}
              </div>

              <p class="demand-notes-text">${s(rm.notes)}</p>

              <div class="demand-card-footer">
                <span style="font-size:11px;font-weight:700;color:#56685E;">0% Brokerage • Direct</span>
                ${
                  isMine
                    ? `<button type="button" class="remove-own-post-btn" onclick="BhumiCommunityGrowth.deleteRoommatePost('${rm.id}')">✓ Found / Remove</button>`
                    : `<button type="button" class="offer-prop-action-btn" onclick="BhumiCommunityGrowth.connectRoommateWhatsApp('${rm.id}')">Connect on WhatsApp →</button>`
                }
              </div>
            </article>
          `;
        })
        .join('');
    },

    openNewRoommateSheet() {
      const user = window.BhumiAuth ? window.BhumiAuth.getCurrentUser() : null;
      if (!user) {
        window.BhumiApp.showToast('Roommate ad post karne ke liye pehle login karein');
        if (window.BhumiAuth) window.BhumiAuth.openAuthModal();
        return;
      }

      window.BhumiApp.openBottomSheet(`
        <div class="auth-sheet-header">
          <div class="auth-shield-badge">🤝</div>
          <div>
            <h3 class="auth-sheet-title">Post Roommate / Flatmate Ad</h3>
            <p class="auth-sheet-sub">Verified students &amp; working professionals se connect karein</p>
          </div>
        </div>

        <form onsubmit="BhumiCommunityGrowth.submitNewRoommate(event)">
          <div class="tool-grid-2">
            <div>
              <label class="auth-field-label">Post Type</label>
              <select id="rmFormType" class="tool-select">
                <option value="Have Room • Need Roommate">Have Room • Need Roommate</option>
                <option value="Looking for Shared Flat">Looking for Shared Flat</option>
              </select>
            </div>
            <div>
              <label class="auth-field-label">Preference</label>
              <select id="rmFormGender" class="tool-select">
                <option value="Boys Only">Boys Only</option>
                <option value="Girls Only">Girls Only</option>
              </select>
            </div>
          </div>

          <div class="tool-grid-2">
            <div>
              <label class="auth-field-label">Area / Colony</label>
              <input type="text" id="rmFormLoc" class="tool-number-input" placeholder="e.g. Rajendra Nagar" maxlength="45" required />
            </div>
            <div>
              <label class="auth-field-label">Rent Share Per Person</label>
              <input type="text" id="rmFormRent" class="tool-number-input" placeholder="e.g. ₹4,000 / person" maxlength="28" required />
            </div>
          </div>

          <div class="tool-grid-2">
            <div>
              <label class="auth-field-label">Your Role (Student/Job)</label>
              <input type="text" id="rmFormRole" class="tool-number-input" placeholder="e.g. UPSC / B.Tech / Bank" maxlength="35" required />
            </div>
            <div>
              <label class="auth-field-label">Room Setup</label>
              <input type="text" id="rmFormSetup" class="tool-number-input" placeholder="e.g. 2BHK Separate Room" maxlength="35" required />
            </div>
          </div>

          <div class="auth-form-group">
            <label class="auth-field-label">Lifestyle &amp; Rules</label>
            <textarea id="rmFormNotes" class="wiz-textarea" placeholder="Non-smoker, study environment, Wi-Fi, cook availability..." maxlength="220"></textarea>
          </div>

          <button type="submit" class="promo-cta-btn full-w">✓ Publish Roommate Ad Free</button>
        </form>
      `);
    },

    submitNewRoommate(e) {
      e.preventDefault();
      const user = window.BhumiAuth ? window.BhumiAuth.getCurrentUser() : null;
      if (!user) return;

      const postType = window.BhumiSecurity.sanitize(document.getElementById('rmFormType')?.value || '');
      const genderGroup = window.BhumiSecurity.sanitize(document.getElementById('rmFormGender')?.value || 'Boys Only');
      const locality = window.BhumiSecurity.sanitize(document.getElementById('rmFormLoc')?.value || '');
      const rentPerPerson = window.BhumiSecurity.sanitize(document.getElementById('rmFormRent')?.value || '');
      const profileRole = window.BhumiSecurity.sanitize(document.getElementById('rmFormRole')?.value || '');
      const roomSetup = window.BhumiSecurity.sanitize(document.getElementById('rmFormSetup')?.value || '');
      const notes =
        window.BhumiSecurity.sanitize(document.getElementById('rmFormNotes')?.value || '') ||
        'Looking for a clean, cooperative flatmate.';

      if (locality.length < 3 || rentPerPerson.length < 2) {
        window.BhumiApp.showToast('Kripya area aur rent share darj karein');
        return;
      }

      const newPost = {
        id: `RM-${Math.floor(400 + Math.random() * 599)}`,
        userId: user.uid,
        posterName: user.name,
        posterMobile: user.mobile,
        postType,
        genderGroup,
        profileRole,
        locality,
        rentPerPerson,
        roomSetup,
        lifestyle: ['Verified Member', 'Zero Brokerage', 'Non-Smoker'],
        notes,
        postedTime: 'Just now'
      };

      const existingCustom = JSON.parse(localStorage.getItem(ROOMMATES_STORAGE_KEY) || '[]');
      existingCustom.unshift(newPost);
      this.saveCustomRoommates(existingCustom);

      window.BhumiApp.closeBottomSheet();
      this.renderRoommateCards();
      window.BhumiApp.showToast('Roommate Ad Live! ✓');
    },

    deleteRoommatePost(rmId) {
      const user = window.BhumiAuth ? window.BhumiAuth.getCurrentUser() : null;
      if (!user) return;
      const existingCustom = JSON.parse(localStorage.getItem(ROOMMATES_STORAGE_KEY) || '[]');
      const updated = existingCustom.filter((r) => !(r.id === rmId && r.userId === user.uid));
      this.saveCustomRoommates(updated);
      this.renderRoommateCards();
      window.BhumiApp.showToast('Roommate Ad Removed');
    },

    connectRoommateWhatsApp(rmId) {
      const user = window.BhumiAuth ? window.BhumiAuth.getCurrentUser() : null;
      if (!user) {
        window.BhumiApp.showToast('Connect karne ke liye pehle login karein');
        if (window.BhumiAuth) window.BhumiAuth.openAuthModal();
        return;
      }

      const rm = this.getRoommatesList().find((r) => r.id === rmId);
      if (!rm) return;

      const msg = encodeURIComponent(
        `Hi ${rm.posterName}, maine Bhumi-Go Roommate Finder par aapka post dekha:\n` +
        `• ${rm.postType} (${rm.locality})\n` +
        `• Rent Share: ${rm.rentPerPerson}\n` +
        `Main interested hoon, kya hum baat kar sakte hain? — ${user.name}`
      );
      window.open(`https://wa.me/91${rm.posterMobile}?text=${msg}`, '_blank', 'noopener');
    }
  };

  window.BhumiCommunityGrowth = BhumiCommunityGrowth;
  document.addEventListener('DOMContentLoaded', () => BhumiCommunityGrowth.init());
})(window);
