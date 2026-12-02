/**
 * ============================================================================
 * BHUMI-GO COMMUNITY GROWTH & LOCAL UTILITY TOOLS ENGINE (BATCH 11 v2.3 — UNCUT)
 * - Registers 4 High-Engagement Tools inside window.BhumiToolsRegistry immediately on load:
 *   1. 'post-requirement': Reverse-Search Demand Board (Firestore 'requirements' Sync)
 *      Tenants/Buyers post budget & locality; Landlords click "Offer My Property →"
 *   2. 'roommate-finder': Roommate & Flatmate Finder (Firestore 'roommates' Sync)
 *      Students & Bachelors post shared room openings with per-person rent split
 *   3. 'shifting-services': Mini-Truck Shifting Fare Estimator + Home Services Directory
 *      (Reads Admin-managed partners from Firestore platform_config/services if set)
 *   4. 'visit-checklist': Smart Visit Inspection Checklist (12 Room + 10 Plot Checks)
 *      & Digital Token Money (Bayana) Acknowledgement Slip Generator (A4 Print + PNG)
 * - Zero localStorage Client Data (100% Firestore Strict Rules Compliant)
 * ============================================================================
 */

(function (window) {
  'use strict';

  const SEED_REQUIREMENTS = [
    {
      id: 'REQ-501',
      userId: 'verified_seeker_501',
      seekerName: 'Saurabh Kumar',
      seekerMobile: '9835112233',
      mode: 'rent',
      categoryLabel: '2BHK Family Flat',
      locality: 'Boring Road / S.K. Puri',
      budgetText: 'Up to ₹13,000 / month',
      urgency: 'Shifting This Week',
      notes: 'Family (3 members) ke liye airy 2BHK chahiye with bike parking and 24x7 water. Direct owner only.',
      postedLabel: 'Verified Seeker'
    },
    {
      id: 'REQ-502',
      userId: 'verified_seeker_502',
      seekerName: 'Priya Kumari',
      seekerMobile: '9431099887',
      mode: 'rent',
      categoryLabel: 'Single Room / Girls PG',
      locality: 'Rajendra Nagar / Bazar Samiti',
      budgetText: '₹4,000 – ₹5,500 / month',
      urgency: 'Immediate',
      notes: 'BPSC preparation ke liye peaceful single room ya 2-bed girls PG chahiye walking distance se.',
      postedLabel: 'Verified Student'
    },
    {
      id: 'REQ-503',
      userId: 'verified_seeker_503',
      seekerName: 'Dr. Anand Prakash',
      seekerMobile: '9709876543',
      mode: 'buy',
      categoryLabel: 'Residential Plot (1.5 – 2 Kattha)',
      locality: 'Bailey Road / Danapur / Gola Road',
      budgetText: '₹40 Lakh – ₹65 Lakh',
      urgency: 'Ready Buyer',
      notes: '20ft road par east ya north facing clear-title plot chahiye turant registry ke liye.',
      postedLabel: 'Direct Buyer'
    },
    {
      id: 'REQ-504',
      userId: 'verified_seeker_504',
      seekerName: 'Rakesh Ranjan',
      seekerMobile: '9934567890',
      mode: 'rent',
      categoryLabel: 'Ground Floor Shop / Clinic',
      locality: 'Kankarbagh Main Road',
      budgetText: 'Up to ₹22,000 / month',
      urgency: 'Within 15 Days',
      notes: '400–600 sq.ft road-facing shop chahiye pharmacy aur clinic ke liye.',
      postedLabel: 'Verified Business'
    }
  ];

  const SEED_ROOMMATES = [
    {
      id: 'RM-301',
      userId: 'verified_rm_301',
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
      postedLabel: 'Verified Member'
    },
    {
      id: 'RM-302',
      userId: 'verified_rm_302',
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
      postedLabel: 'Verified Member'
    },
    {
      id: 'RM-303',
      userId: 'verified_rm_303',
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
      postedLabel: 'Verified Member'
    }
  ];

  const DEFAULT_SERVICE_VENDORS = [
    {
      id: 'SV-101',
      category: 'shifting',
      icon: '🚚',
      name: 'Patna Fast Mini-Truck & Tata Ace',
      tagline: 'Room & Flat Shifting • Helper Available',
      areas: 'Boring Road, Kankarbagh, Bailey Road, Danapur',
      rateText: 'Starts ₹699 / trip',
      rating: '4.9 ★ (140+)',
      mobile: '9835412090'
    },
    {
      id: 'SV-102',
      category: 'shifting',
      icon: '📦',
      name: 'SafeMove Packers & House Shifting',
      tagline: 'Packing, Loading & Furniture Assembly',
      areas: 'All Patna & Nearby Districts',
      rateText: 'Starts ₹1,499 (1BHK)',
      rating: '4.8 ★ (95+)',
      mobile: '9431278901'
    },
    {
      id: 'SV-103',
      category: 'electrician',
      icon: '⚡',
      name: 'QuickVolt Electrician & Sub-Meter Setup',
      tagline: 'Sub-Meter Fitting, Inverter, AC & Fan Repair',
      areas: 'Boring Road, Patliputra, Ashiana, Rajendra Nagar',
      rateText: 'Visit ₹149 • Sub-Meter ₹450',
      rating: '4.9 ★ (210+)',
      mobile: '9934588776'
    },
    {
      id: 'SV-104',
      category: 'plumber',
      icon: '🔧',
      name: 'JalSeva Plumber & Water Tank Cleaning',
      tagline: 'Motor Repair, Tap Leakage & Overhead Tank Wash',
      areas: 'Kankarbagh, Kumhrar, Rajendra Nagar, Bypass',
      rateText: 'Visit ₹149 • Tank Clean ₹399',
      rating: '4.7 ★ (115+)',
      mobile: '9709145678'
    },
    {
      id: 'SV-105',
      category: 'wifi',
      icon: '📶',
      name: 'Instant Fiber Broadband (2-Hour Install)',
      tagline: 'JioFiber / Airtel Xstream New Connection Desk',
      areas: 'All Patna Colonies & Student PG Hubs',
      rateText: 'Plans from ₹399/mo • Free Router',
      rating: '4.9 ★ (320+)',
      mobile: '9123450987'
    },
    {
      id: 'SV-106',
      category: 'cleaning',
      icon: '🖌️',
      name: 'FreshCoat Wall Painting & Deep Cleaning',
      tagline: 'Rental Room Whitewash & Move-In Deep Clean',
      areas: 'All Patna Areas',
      rateText: 'Room Paint from ₹1,999',
      rating: '4.8 ★ (80+)',
      mobile: '9835076543'
    }
  ];

  const ROOM_INSPECTION_CHECKS = [
    { id: 'r1', title: '24x7 Water Supply & Overhead Tank Pressure', hint: 'Bathroom aur kitchen tap khol kar water flow check karein' },
    { id: 'r2', title: 'Separate Electricity Sub-Meter & Per-Unit Rate', hint: 'Sub-meter reading note karein aur per-unit rate poochein' },
    { id: 'r3', title: 'Wall Dampness (Seelan) & Roof Leakage Check', hint: 'Deewaron ke konon aur washroom ke bahar seelan check karein' },
    { id: 'r4', title: 'Mobile 5G Signal & Fiber Broadband Point', hint: 'Room ke andar call signal aur Wi-Fi wire point check karein' },
    { id: 'r5', title: 'Natural Sunlight & Cross-Ventilation', hint: 'Khidkiyan khol kar hawa aur roshni ka bahav dekhein' },
    { id: 'r6', title: 'Washroom Drainage, Flush & Geyser Point', hint: 'Paani drainage slope aur geyser power plug check karein' },
    { id: 'r7', title: 'Main Door Lock, Window Grills & Gate Timing', hint: 'Rat mein gate locking timing aur security rules clear karein' },
    { id: 'r8', title: 'Bike / Car Covered Parking Space', hint: 'Gaadi khadi karne ki exact jagah owner se confirm karein' },
    { id: 'r9', title: 'Inverter / Power Backup Connection', hint: 'Bijli katne par kaun-kaun se fan/light inverter par hain' },
    { id: 'r10', title: 'Guest, Family & Bachelor Rules', hint: 'Parents ya friends ke aane-jaane par koi rok-tok toh nahi' },
    { id: 'r11', title: 'Deposit Refund & 30-Day Notice Period Terms', hint: '11-month rent agreement aur deposit refund rules confirm karein' },
    { id: 'r12', title: 'Direct Owner Confirmation (0% Brokerage)', hint: 'Confirm karein ki koi broker commission nahi maang raha' }
  ];

  const PLOT_INSPECTION_CHECKS = [
    { id: 'p1', title: 'Front Road Width Physical Measurement', hint: 'Tape se check karein ki road sach mein 16ft / 20ft chauri hai' },
    { id: 'p2', title: 'Dakhil-Kharij (Mutation) & Online Rasid Check', hint: 'State Bhumi portal par online jamabandi verify karein' },
    { id: 'p3', title: 'LPC (Land Possession Certificate) & Chain Deed', hint: 'Pichle 30 saal ke registry papers ki chain check karein' },
    { id: 'p4', title: 'Plot Boundary Pillars & Exact Measurement', hint: 'Kattha / Dhur ke hisab se charon konon par pillar check karein' },
    { id: 'p5', title: 'Rainwater Drainage & Flood Level Check', hint: 'Road level se plot kitna neeche hai, barsaat ka paani toh nahi bharta' },
    { id: 'p6', title: 'Electricity Pole & Transformer Distance', hint: 'Ghar banane par bijli connection kitni doori se milega' },
    { id: 'p7', title: 'Facing & Vastu Direction Check', hint: 'Bhumi-Go Vastu Compass se East / North / Corner facing verify karein' },
    { id: 'p8', title: 'No High-Tension Wire Above Plot', hint: 'Plot ke upar se 11,000V ya 33,000V taar toh nahi guzar rahi' },
    { id: 'p9', title: 'Neighborhood & Approach Road Connectivity', hint: 'Main highway, school aur market se seedha rasta check karein' },
    { id: 'p10', title: 'Direct Owner Registry & Zero Commission', hint: 'Asli registry owner se hi bayana aur registry karein' }
  ];

  let cloudRequirements = [];
  let cloudRoommates = [];
  let cloudVendors = [];
  let unsubReqs = null;
  let unsubRms = null;
  let moduleInitialized = false;

  let reqFilterState = { mode: 'all', query: '' };
  let rmFilterState = { gender: 'all', query: '' };
  let serviceState = {
    category: 'all',
    query: '',
    roomSize: '1bhk',
    distanceBand: 'within_city',
    includeHelper: true
  };

  let checklistToolState = {
    subTab: 'checklist',
    mode: 'room',
    checkedSet: new Set(),
    tokenDraft: {
      slipNo: `BG-TKN-${Math.floor(1000 + Math.random() * 8999)}`,
      dateISO: new Date().toISOString().split('T')[0],
      dealType: 'Rental Advance Token',
      ownerName: 'Rajesh Verma',
      payerName: 'Amit Kumar',
      propertyDesc: '3BHK Flat, Boring Road, Patna (BG-101)',
      tokenAmount: '2000',
      agreedTotal: '14500',
      paymentMode: 'UPI (GPay / PhonePe)',
      possessionDate: new Date(Date.now() + 3 * 86400000).toISOString().split('T')[0]
    }
  };

  const BhumiCommunityLocal = {
    init() {
      if (moduleInitialized) return;
      moduleInitialized = true;
      this.registerAllFourTools();
      this.bindCloudSync();
    },

    registerAllFourTools() {
      window.BhumiToolsRegistry = window.BhumiToolsRegistry || {};

      window.BhumiToolsRegistry['post-requirement'] = (workspaceEl) => {
        this.renderDemandBoardTool(workspaceEl);
      };

      window.BhumiToolsRegistry['roommate-finder'] = (workspaceEl) => {
        this.renderRoommateFinderTool(workspaceEl);
      };

      window.BhumiToolsRegistry['shifting-services'] = (workspaceEl) => {
        this.renderShiftingServicesTool(workspaceEl);
      };

      window.BhumiToolsRegistry['visit-checklist'] = (workspaceEl) => {
        this.prefillTokenSlipFromUser();
        this.renderVisitChecklistAndTokenTool(workspaceEl);
      };
    },

    bindCloudSync() {
      const attachStreams = () => {
        const db = window.BhumiCloud ? window.BhumiCloud.getDb() : null;
        if (!db) return;

        if (!unsubReqs) {
          unsubReqs = db
            .collection('requirements')
            .limit(60)
            .onSnapshot(
              (snap) => {
                const list = [];
                snap.forEach((doc) => list.push({ id: doc.id, ...doc.data() }));
                list.sort((a, b) => String(b.createdAt || '').localeCompare(String(a.createdAt || '')));
                cloudRequirements = list;
                if (document.getElementById('b11DemandGridMount')) {
                  this.renderDemandBoardCards();
                }
              },
              () => {}
            );
        }

        if (!unsubRms) {
          unsubRms = db
            .collection('roommates')
            .limit(60)
            .onSnapshot(
              (snap) => {
                const list = [];
                snap.forEach((doc) => list.push({ id: doc.id, ...doc.data() }));
                list.sort((a, b) => String(b.createdAt || '').localeCompare(String(a.createdAt || '')));
                cloudRoommates = list;
                if (document.getElementById('b11RoommateGridMount')) {
                  this.renderRoommateCards();
                }
              },
              () => {}
            );
        }

        db.collection('platform_config')
          .doc('services')
          .get()
          .then((doc) => {
            if (doc.exists && Array.isArray(doc.data()?.vendors)) {
              cloudVendors = doc.data().vendors;
            }
          })
          .catch(() => {});
      };

      if (window.BhumiCloud && typeof window.BhumiCloud.onAuthStateChange === 'function') {
        window.BhumiCloud.onAuthStateChange(() => {
          attachStreams();
          if (document.getElementById('b11DemandGridMount')) {
            this.renderDemandBoardCards();
          }
          if (document.getElementById('b11RoommateGridMount')) {
            this.renderRoommateCards();
          }
        });
      }
      setTimeout(attachStreams, 500);
    },

    getUnifiedRequirements() {
      const map = new Map();
      SEED_REQUIREMENTS.forEach((r) => map.set(r.id, r));
      cloudRequirements.forEach((cr) => map.set(cr.id, cr));
      return Array.from(map.values());
    },

    getUnifiedRoommates() {
      const map = new Map();
      SEED_ROOMMATES.forEach((rm) => map.set(rm.id, rm));
      cloudRoommates.forEach((crm) => map.set(crm.id, crm));
      return Array.from(map.values());
    },

    getUnifiedVendors() {
      return [...cloudVendors, ...DEFAULT_SERVICE_VENDORS];
    },

    /* ========================================================================
       TOOL 1: "POST YOUR REQUIREMENT" REVERSE-SEARCH DEMAND BOARD
       ======================================================================== */
    renderDemandBoardTool(workspaceEl) {
      if (!workspaceEl) return;
      const s = window.BhumiSecurity.sanitize;

      workspaceEl.innerHTML = `
        <div class="tool-hero-banner">
          <span class="tool-hero-badge">REVERSE SEARCH • DIRECT OWNERS CONTACT YOU</span>
          <h3>Post Your Room / Plot Requirement</h3>
          <p>Pasand ka ghar nahi mila? Apna budget aur area post karein—aas-paas ke Direct Owners khud aapko room ya plot offer karenge!</p>
        </div>

        <div class="comm-action-banner">
          <strong style="font-size: 13px; color: #13221B;">Apni zaroorat free mein post karein</strong>
          <button
            type="button"
            class="bg-cta-green"
            onclick="BhumiCommunityLocal.openPostRequirementSheet()"
          >
            + Post Requirement
          </button>
        </div>

        <div class="hub-search-pill">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#52665B" stroke-width="2.2" stroke-linecap="round">
            <circle cx="11" cy="11" r="8" />
            <line x1="21" y1="21" x2="16.65" y2="16.65" />
          </svg>
          <input
            type="text"
            placeholder="Filter by colony (Boring Road, Bailey Road, 2BHK...)"
            value="${s(reqFilterState.query)}"
            oninput="BhumiCommunityLocal.onReqSearch(this.value)"
          />
        </div>

        <div class="hub-cats-strip">
          <button
            type="button"
            class="hub-cat-chip ${reqFilterState.mode === 'all' ? 'active' : ''}"
            onclick="BhumiCommunityLocal.setReqMode('all', this)"
          >
            All Needs
          </button>
          <button
            type="button"
            class="hub-cat-chip ${reqFilterState.mode === 'rent' ? 'active' : ''}"
            onclick="BhumiCommunityLocal.setReqMode('rent', this)"
          >
            Rent Wanted
          </button>
          <button
            type="button"
            class="hub-cat-chip ${reqFilterState.mode === 'buy' ? 'active' : ''}"
            onclick="BhumiCommunityLocal.setReqMode('buy', this)"
          >
            Buy Plot / House
          </button>
        </div>

        <div id="b11DemandGridMount"></div>
      `;

      this.renderDemandBoardCards();
    },

    onReqSearch(val) {
      reqFilterState.query = window.BhumiSecurity.sanitizeQuery(val).toLowerCase();
      this.renderDemandBoardCards();
    },

    setReqMode(mode, btnEl) {
      reqFilterState.mode = mode;
      document.querySelectorAll('#activeToolWorkspaceMount .hub-cat-chip').forEach((c) => {
        c.classList.remove('active');
      });
      if (btnEl) btnEl.classList.add('active');
      this.renderDemandBoardCards();
    },

    renderDemandBoardCards() {
      const mount = document.getElementById('b11DemandGridMount');
      if (!mount) return;

      const user = window.BhumiCloud ? window.BhumiCloud.getUser() : null;
      const s = window.BhumiSecurity.sanitize;

      const filtered = this.getUnifiedRequirements().filter((item) => {
        const modeOk = reqFilterState.mode === 'all' || item.mode === reqFilterState.mode;
        const textOk =
          !reqFilterState.query ||
          item.locality.toLowerCase().includes(reqFilterState.query) ||
          item.categoryLabel.toLowerCase().includes(reqFilterState.query) ||
          item.notes.toLowerCase().includes(reqFilterState.query);
        return modeOk && textOk;
      });

      if (filtered.length === 0) {
        mount.innerHTML = `
          <div class="bg-empty-box">
            <h3 style="font-size: 16px; font-weight: 800; margin-bottom: 5px;">No Matching Requirements</h3>
            <p style="font-size: 12.5px; color: #52665B;">Doosra area search karein ya apni requirement post karein.</p>
          </div>
        `;
        return;
      }

      const cardsHTML = filtered
        .map((req) => {
          const isMine = user && req.userId === user.uid;
          const initials = s(req.seekerName)
            .split(/\s+/)
            .map((w) => w[0])
            .join('')
            .slice(0, 2)
            .toUpperCase();

          return `
            <article class="demand-board-card">
              <div>
                <div class="demand-top-strip" style="margin-bottom: 7px;">
                  <span class="demand-mode-tag ${req.mode === 'buy' ? 'buy' : ''}">
                    ${req.mode === 'buy' ? '🏡 BUYER LOOKING' : '🔑 TENANT LOOKING'}
                  </span>
                  <span style="font-size: 10.5px; font-weight: 700; color: #7F9287;">
                    ⏰ ${s(req.urgency)}
                  </span>
                </div>

                <h4 style="font-size: 15px; font-weight: 800; color: #13221B; margin-bottom: 5px;">
                  ${s(req.categoryLabel)}
                </h4>

                <div class="demand-budget-row" style="margin-bottom: 7px;">
                  <span>💰 ${s(req.budgetText)}</span>
                  <span>📍 ${s(req.locality)}</span>
                </div>

                <p style="font-size: 12px; color: #52665B; line-height: 1.45;">
                  ${s(req.notes)}
                </p>
              </div>

              <div class="demand-bottom-bar">
                <div class="seeker-chip-box">
                  <div class="seeker-circle-badge">${initials}</div>
                  <span style="font-size: 12px; font-weight: 700; color: #13221B;">
                    ${s(req.seekerName)}
                  </span>
                </div>

                ${
                  isMine
                    ? `<button
                        type="button"
                        class="ll-act-btn danger"
                        onclick="BhumiCommunityLocal.deleteRequirementFromCloud('${s(req.id)}')"
                      >
                        ✓ Fulfilled / Remove
                      </button>`
                    : `<button
                        type="button"
                        class="bg-cta-green"
                        style="height: 32px; padding: 0 13px; font-size: 11.5px;"
                        onclick="BhumiCommunityLocal.openOfferPropertyModal('${s(req.id)}')"
                      >
                        Offer My Property →
                      </button>`
                }
              </div>
            </article>
          `;
        })
        .join('');

      mount.innerHTML = `<div class="comm-cards-grid">${cardsHTML}</div>`;
    },

    openPostRequirementSheet() {
      const user = window.BhumiCloud ? window.BhumiCloud.getUser() : null;
      if (!user) {
        window.BhumiCloud.openGoogleLoginSheet(() => this.openPostRequirementSheet());
        return;
      }

      const s = window.BhumiSecurity.sanitize;
      window.BhumiRouter.openSheet(`
        <div style="margin-bottom: 12px;">
          <span class="bg-zero-pill" style="display: inline-block; margin-bottom: 5px;">📢 REVERSE SEARCH</span>
          <h3 style="font-size: 17.5px; font-weight: 800;">Post Your Requirement Free</h3>
          <p style="font-size: 12px; color: #52665B;">Direct owners aapki requirement dekh kar WhatsApp/Call par offer bhejenge.</p>
        </div>

        <form onsubmit="BhumiCommunityLocal.submitRequirementToCloud(event)">
          <div class="tool-grid-2">
            <div>
              <label class="wiz-label">Need Type</label>
              <select id="b11ReqMode" class="tool-select">
                <option value="rent">Rent (Room / Flat / Shop)</option>
                <option value="buy">Buy (Plot / House / Flat)</option>
              </select>
            </div>
            <div>
              <label class="wiz-label">Urgency</label>
              <select id="b11ReqUrgency" class="tool-select">
                <option value="Immediate">Immediate</option>
                <option value="This Week">This Week</option>
                <option value="Within 15 Days">Within 15 Days</option>
              </select>
            </div>
          </div>

          <div class="wiz-field-group">
            <label class="wiz-label">Kya Chahiye? (Category &amp; Size)</label>
            <div class="wiz-input-wrap">
              <input type="text" id="b11ReqCategory" placeholder="e.g. 2BHK Flat ya 2 Kattha Plot" maxlength="55" required />
            </div>
          </div>

          <div class="tool-grid-2">
            <div>
              <label class="wiz-label">Preferred Locality</label>
              <input type="text" id="b11ReqLocality" class="tool-number-input" placeholder="e.g. Boring Road" maxlength="45" required />
            </div>
            <div>
              <label class="wiz-label">Max Budget (₹)</label>
              <input type="text" id="b11ReqBudget" class="tool-number-input" placeholder="e.g. Up to ₹12,000/mo" maxlength="30" required />
            </div>
          </div>

          <div class="wiz-field-group">
            <label class="wiz-label">Your Mobile Number (For Owner Offers)</label>
            <div class="wiz-input-wrap">
              <input type="tel" id="b11ReqMobile" value="${s(user.mobile || '')}" placeholder="10-digit Mobile Number" maxlength="10" inputmode="numeric" required />
            </div>
          </div>

          <div class="wiz-field-group">
            <label class="wiz-label">Additional Details</label>
            <textarea id="b11ReqNotes" class="wiz-notes-textarea" placeholder="Family/Students, bike parking, road width..." maxlength="240"></textarea>
          </div>

          <button type="submit" class="bg-cta-green" style="width: 100%; height: 44px; font-size: 13.5px;">
            ✓ Publish Requirement Live
          </button>
        </form>
      `);
    },

    async submitRequirementToCloud(e) {
      e.preventDefault();
      const user = window.BhumiCloud ? window.BhumiCloud.getUser() : null;
      const db = window.BhumiCloud ? window.BhumiCloud.getDb() : null;
      if (!user || !db) return;

      if (!window.BhumiSecurity.checkRateLimit('post_requirement', 3, 30000)) {
        window.BhumiRouter.showToast('Thoda ruk kar post karein');
        return;
      }

      const mode = document.getElementById('b11ReqMode')?.value || 'rent';
      const urgency = window.BhumiSecurity.sanitize(document.getElementById('b11ReqUrgency')?.value || 'Immediate');
      const categoryLabel = window.BhumiSecurity.sanitize(document.getElementById('b11ReqCategory')?.value || '');
      const locality = window.BhumiSecurity.sanitize(document.getElementById('b11ReqLocality')?.value || '');
      const budgetText = window.BhumiSecurity.sanitize(document.getElementById('b11ReqBudget')?.value || '');
      const mobile = String(document.getElementById('b11ReqMobile')?.value || '').replace(/\D/g, '');
      const notes =
        window.BhumiSecurity.sanitize(document.getElementById('b11ReqNotes')?.value || '') ||
        'Direct owner only, zero brokerage.';

      if (categoryLabel.length < 3 || locality.length < 3) {
        window.BhumiRouter.showToast('Kripya category aur locality likhein');
        return;
      }
      if (!/^[6-9]\d{9}$/.test(mobile)) {
        window.BhumiRouter.showToast('Sahi 10-digit mobile number daalein');
        return;
      }

      const reqId = `REQ_${Date.now()}_${user.uid.slice(0, 5)}`;
      const reqDoc = {
        id: reqId,
        userId: user.uid,
        seekerName: user.name,
        seekerMobile: mobile,
        mode,
        categoryLabel,
        locality,
        budgetText,
        urgency,
        notes,
        createdAt: new Date().toISOString()
      };

      try {
        await db.collection('requirements').doc(reqId).set(reqDoc);
        window.BhumiRouter.closeSheet();
        window.BhumiRouter.showToast('🎉 Requirement Live! Direct owners can now contact you');
      } catch (err) {
        window.BhumiRouter.showToast('Publish failed — please retry');
      }
    },

    async deleteRequirementFromCloud(reqId) {
      const db = window.BhumiCloud ? window.BhumiCloud.getDb() : null;
      if (!db) return;
      try {
        await db.collection('requirements').doc(reqId).delete();
        window.BhumiRouter.showToast('Requirement Removed ✓');
      } catch (err) {
        window.BhumiRouter.showToast('Remove failed');
      }
    },

    openOfferPropertyModal(reqId) {
      const user = window.BhumiCloud ? window.BhumiCloud.getUser() : null;
      if (!user) {
        window.BhumiCloud.openGoogleLoginSheet(() => this.openOfferPropertyModal(reqId));
        return;
      }

      const req = this.getUnifiedRequirements().find((r) => r.id === reqId);
      if (!req) return;

      const myProps = window.BhumiHomeFeed
        ? window.BhumiHomeFeed.getAllProperties().filter((p) => p.ownerId === user.uid)
        : [];
      const s = window.BhumiSecurity.sanitize;

      const pickerMarkup =
        myProps.length > 0
          ? `
          <div class="wiz-field-group">
            <label class="wiz-label">Select Your Listed Bhumi-Go Property</label>
            <select id="b11OfferPropSelect" class="tool-select">
              ${myProps
                .map(
                  (p) =>
                    `<option value="${s(p.id)}">${s(p.id)} — ${s(p.title)} (${s(p.priceText)}${s(p.priceUnit || '')})</option>`
                )
                .join('')}
            </select>
          </div>
        `
          : `
          <div class="wiz-field-group">
            <label class="wiz-label">Apni Property Details Likhein</label>
            <div class="wiz-input-wrap">
              <input type="text" id="b11OfferManualInput" placeholder="e.g. 2BHK Flat in Boring Road @ ₹12,500/mo" maxlength="95" required />
            </div>
          </div>
        `;

      window.BhumiRouter.openSheet(`
        <h3 style="font-size: 16.5px; font-weight: 800; margin-bottom: 4px;">
          Offer Property to ${s(req.seekerName)}
        </h3>
        <p style="font-size: 12px; color: #52665B; margin-bottom: 12px;">
          Requirement: <strong>${s(req.categoryLabel)}</strong> in ${s(req.locality)} (${s(req.budgetText)})
        </p>
        ${pickerMarkup}
        <button
          type="button"
          class="btn-direct-whatsapp"
          style="width: 100%; height: 44px;"
          onclick="BhumiCommunityLocal.sendWhatsAppPropertyOffer('${s(req.id)}')"
        >
          💬 Send Direct Offer on WhatsApp →
        </button>
      `);
    },

    sendWhatsAppPropertyOffer(reqId) {
      const user = window.BhumiCloud ? window.BhumiCloud.getUser() : null;
      const req = this.getUnifiedRequirements().find((r) => r.id === reqId);
      if (!user || !req) return;

      const selectEl = document.getElementById('b11OfferPropSelect');
      const manualEl = document.getElementById('b11OfferManualInput');
      let offerSummary = '';

      if (selectEl && selectEl.value && window.BhumiHomeFeed) {
        const chosen = window.BhumiHomeFeed.getPropertyById(selectEl.value);
        if (chosen) {
          offerSummary = `${chosen.title} (${chosen.location}) — ${chosen.priceText}${chosen.priceUnit || ''} | Link: ${window.location.origin}${window.location.pathname}#home/detail/${chosen.id}`;
        }
      } else if (manualEl) {
        offerSummary = window.BhumiSecurity.sanitize(manualEl.value);
      }

      if (!offerSummary) {
        window.BhumiRouter.showToast('Kripya apni property details likhein');
        return;
      }

      const msg = encodeURIComponent(
        `Namaste ${req.seekerName} ji, maine Bhumi-Go Demand Board par aapki requirement (${req.categoryLabel}) dekhi.\n` +
        `Mere paas direct owner property available hai (0% brokerage):\n` +
        `🏡 ${offerSummary}\n` +
        `— ${user.name}`
      );

      window.BhumiRouter.closeSheet();
      window.open(`https://wa.me/91${req.seekerMobile}?text=${msg}`, '_blank', 'noopener');
    },

    /* ========================================================================
       TOOL 2: ROOMMATE & FLATMATE FINDER ('roommate-finder')
       ======================================================================== */
    renderRoommateFinderTool(workspaceEl) {
      if (!workspaceEl) return;
      const s = window.BhumiSecurity.sanitize;

      workspaceEl.innerHTML = `
        <div class="tool-hero-banner">
          <span class="tool-hero-badge">STUDENTS &amp; WORKING BACHELORS • SPLIT RENT</span>
          <h3>Roommate &amp; Flatmate Finder</h3>
          <p>Kiraya aur kharcha aadha karne ke liye verified roommate ya shared flat partner dhundhein—bina kisi dalal ke.</p>
        </div>

        <div class="comm-action-banner">
          <strong style="font-size: 13px; color: #13221B;">Roommate chahiye ya room share karna hai?</strong>
          <button
            type="button"
            class="bg-cta-green"
            onclick="BhumiCommunityLocal.openPostRoommateSheet()"
          >
            + Post Roommate Ad
          </button>
        </div>

        <div class="hub-search-pill">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#52665B" stroke-width="2.2" stroke-linecap="round">
            <circle cx="11" cy="11" r="8" />
            <line x1="21" y1="21" x2="16.65" y2="16.65" />
          </svg>
          <input
            type="text"
            placeholder="Search Boring Road, Kankarbagh, UPSC, IT..."
            value="${s(rmFilterState.query)}"
            oninput="BhumiCommunityLocal.onRmSearch(this.value)"
          />
        </div>

        <div class="hub-cats-strip">
          <button
            type="button"
            class="hub-cat-chip ${rmFilterState.gender === 'all' ? 'active' : ''}"
            onclick="BhumiCommunityLocal.setRmGender('all', this)"
          >
            All Members
          </button>
          <button
            type="button"
            class="hub-cat-chip ${rmFilterState.gender === 'Boys Only' ? 'active' : ''}"
            onclick="BhumiCommunityLocal.setRmGender('Boys Only', this)"
          >
            Boys Only
          </button>
          <button
            type="button"
            class="hub-cat-chip ${rmFilterState.gender === 'Girls Only' ? 'active' : ''}"
            onclick="BhumiCommunityLocal.setRmGender('Girls Only', this)"
          >
            Girls Only
          </button>
        </div>

        <div id="b11RoommateGridMount"></div>
      `;

      this.renderRoommateCards();
    },

    onRmSearch(val) {
      rmFilterState.query = window.BhumiSecurity.sanitizeQuery(val).toLowerCase();
      this.renderRoommateCards();
    },

    setRmGender(gender, btnEl) {
      rmFilterState.gender = gender;
      document.querySelectorAll('#activeToolWorkspaceMount .hub-cat-chip').forEach((c) => {
        c.classList.remove('active');
      });
      if (btnEl) btnEl.classList.add('active');
      this.renderRoommateCards();
    },

    renderRoommateCards() {
      const mount = document.getElementById('b11RoommateGridMount');
      if (!mount) return;

      const user = window.BhumiCloud ? window.BhumiCloud.getUser() : null;
      const s = window.BhumiSecurity.sanitize;

      const filtered = this.getUnifiedRoommates().filter((rm) => {
        const gOk = rmFilterState.gender === 'all' || rm.genderGroup === rmFilterState.gender;
        const textOk =
          !rmFilterState.query ||
          rm.locality.toLowerCase().includes(rmFilterState.query) ||
          rm.profileRole.toLowerCase().includes(rmFilterState.query) ||
          rm.notes.toLowerCase().includes(rmFilterState.query);
        return gOk && textOk;
      });

      if (filtered.length === 0) {
        mount.innerHTML = `
          <div class="bg-empty-box">
            <h3 style="font-size: 16px; font-weight: 800; margin-bottom: 5px;">No Roommate Posts Found</h3>
            <p style="font-size: 12.5px; color: #52665B;">Apna roommate ad post karein taaki students aur bachelors contact kar sakein.</p>
          </div>
        `;
        return;
      }

      const cardsHTML = filtered
        .map((rm) => {
          const isMine = user && rm.userId === user.uid;
          const initials = s(rm.posterName)
            .split(/\s+/)
            .map((w) => w[0])
            .join('')
            .slice(0, 2)
            .toUpperCase();
          const isGirls = rm.genderGroup === 'Girls Only';

          return `
            <article class="roommate-item-card">
              <div>
                <div class="rm-top-flex" style="margin-bottom: 10px;">
                  <div style="display: flex; align-items: center; gap: 10px; min-width: 0;">
                    <div class="rm-avatar-pill">${initials}</div>
                    <div style="min-width: 0;">
                      <h4 style="font-size: 14px; font-weight: 800; color: #13221B;">${s(rm.posterName)}</h4>
                      <span style="font-size: 11px; color: #52665B;">${s(rm.profileRole)} • 📍 ${s(rm.locality)}</span>
                    </div>
                  </div>
                  <span class="rm-group-badge ${isGirls ? 'girls' : ''}">${s(rm.genderGroup)}</span>
                </div>

                <div class="rm-rent-split-box" style="margin-bottom: 9px;">
                  <div>
                    <span style="display: block; font-size: 10px; font-weight: 700; color: #52665B; text-transform: uppercase;">${s(rm.postType)}</span>
                    <strong style="font-size: 14.5px; color: #1B5E3A;">${s(rm.rentPerPerson)}</strong>
                  </div>
                  <span style="font-size: 11px; font-weight: 700; color: #52665B;">${s(rm.roomSetup)}</span>
                </div>

                <div class="rm-tags-row" style="margin-bottom: 8px;">
                  ${(rm.lifestyle || [])
                    .map((tag) => `<span class="rm-lifestyle-pill">✓ ${s(tag)}</span>`)
                    .join('')}
                </div>

                <p style="font-size: 12px; color: #52665B; line-height: 1.45;">${s(rm.notes)}</p>
              </div>

              <div class="demand-bottom-bar">
                <span style="font-size: 11px; font-weight: 700; color: #52665B;">0% Brokerage • Direct</span>
                ${
                  isMine
                    ? `<button
                        type="button"
                        class="ll-act-btn danger"
                        onclick="BhumiCommunityLocal.deleteRoommateFromCloud('${s(rm.id)}')"
                      >
                        ✓ Found / Remove
                      </button>`
                    : `<button
                        type="button"
                        class="bg-cta-green"
                        style="height: 32px; padding: 0 13px; font-size: 11.5px;"
                        onclick="BhumiCommunityLocal.connectRoommateWhatsApp('${s(rm.id)}')"
                      >
                        Connect on WhatsApp →
                      </button>`
                }
              </div>
            </article>
          `;
        })
        .join('');

      mount.innerHTML = `<div class="comm-cards-grid">${cardsHTML}</div>`;
    },

    openPostRoommateSheet() {
      const user = window.BhumiCloud ? window.BhumiCloud.getUser() : null;
      if (!user) {
        window.BhumiCloud.openGoogleLoginSheet(() => this.openPostRoommateSheet());
        return;
      }

      const s = window.BhumiSecurity.sanitize;
      window.BhumiRouter.openSheet(`
        <div style="margin-bottom: 12px;">
          <span class="bg-zero-pill" style="display: inline-block; margin-bottom: 5px;">🤝 SPLIT RENT &amp; BILLS</span>
          <h3 style="font-size: 17.5px; font-weight: 800;">Post Roommate / Flatmate Ad</h3>
          <p style="font-size: 12px; color: #52665B;">Verified students &amp; working professionals se direct connect karein.</p>
        </div>

        <form onsubmit="BhumiCommunityLocal.submitRoommateToCloud(event)">
          <div class="tool-grid-2">
            <div>
              <label class="wiz-label">Post Type</label>
              <select id="b11RmType" class="tool-select">
                <option value="Have Room • Need Roommate">Have Room • Need Roommate</option>
                <option value="Looking for Shared Flat">Looking for Shared Flat</option>
              </select>
            </div>
            <div>
              <label class="wiz-label">Preference</label>
              <select id="b11RmGender" class="tool-select">
                <option value="Boys Only">Boys Only</option>
                <option value="Girls Only">Girls Only</option>
              </select>
            </div>
          </div>

          <div class="tool-grid-2">
            <div>
              <label class="wiz-label">Area / Colony</label>
              <input type="text" id="b11RmLocality" class="tool-number-input" placeholder="e.g. Rajendra Nagar" maxlength="45" required />
            </div>
            <div>
              <label class="wiz-label">Rent Share Per Person</label>
              <input type="text" id="b11RmRent" class="tool-number-input" placeholder="e.g. ₹4,000 / person" maxlength="28" required />
            </div>
          </div>

          <div class="tool-grid-2">
            <div>
              <label class="wiz-label">Your Role (Student / Job)</label>
              <input type="text" id="b11RmRole" class="tool-number-input" placeholder="e.g. UPSC / B.Tech / Bank" maxlength="35" required />
            </div>
            <div>
              <label class="wiz-label">Room Setup</label>
              <input type="text" id="b11RmSetup" class="tool-number-input" placeholder="e.g. 2BHK Separate Room" maxlength="35" required />
            </div>
          </div>

          <div class="wiz-field-group">
            <label class="wiz-label">Your Mobile Number (For WhatsApp Connect)</label>
            <div class="wiz-input-wrap">
              <input type="tel" id="b11RmMobile" value="${s(user.mobile || '')}" placeholder="10-digit Mobile Number" maxlength="10" inputmode="numeric" required />
            </div>
          </div>

          <div class="wiz-field-group">
            <label class="wiz-label">Lifestyle &amp; House Rules</label>
            <textarea id="b11RmNotes" class="wiz-notes-textarea" placeholder="Non-smoker, study environment, Wi-Fi, cook availability..." maxlength="220"></textarea>
          </div>

          <button type="submit" class="bg-cta-green" style="width: 100%; height: 44px; font-size: 13.5px;">
            ✓ Publish Roommate Ad Free
          </button>
        </form>
      `);
    },

    async submitRoommateToCloud(e) {
      e.preventDefault();
      const user = window.BhumiCloud ? window.BhumiCloud.getUser() : null;
      const db = window.BhumiCloud ? window.BhumiCloud.getDb() : null;
      if (!user || !db) return;

      const postType = window.BhumiSecurity.sanitize(document.getElementById('b11RmType')?.value || '');
      const genderGroup = window.BhumiSecurity.sanitize(document.getElementById('b11RmGender')?.value || 'Boys Only');
      const locality = window.BhumiSecurity.sanitize(document.getElementById('b11RmLocality')?.value || '');
      const rentPerPerson = window.BhumiSecurity.sanitize(document.getElementById('b11RmRent')?.value || '');
      const profileRole = window.BhumiSecurity.sanitize(document.getElementById('b11RmRole')?.value || '');
      const roomSetup = window.BhumiSecurity.sanitize(document.getElementById('b11RmSetup')?.value || '');
      const mobile = String(document.getElementById('b11RmMobile')?.value || '').replace(/\D/g, '');
      const notes =
        window.BhumiSecurity.sanitize(document.getElementById('b11RmNotes')?.value || '') ||
        'Looking for a clean, cooperative flatmate.';

      if (locality.length < 3 || rentPerPerson.length < 2 || !/^[6-9]\d{9}$/.test(mobile)) {
        window.BhumiRouter.showToast('Kripya area, rent share aur 10-digit mobile darj karein');
        return;
      }

      const rmId = `RM_${Date.now()}_${user.uid.slice(0, 5)}`;
      const rmDoc = {
        id: rmId,
        userId: user.uid,
        posterName: user.name,
        posterMobile: mobile,
        postType,
        genderGroup,
        profileRole,
        locality,
        rentPerPerson,
        roomSetup,
        lifestyle: ['Google Verified', 'Zero Brokerage', 'Cooperative'],
        notes,
        createdAt: new Date().toISOString()
      };

      try {
        await db.collection('roommates').doc(rmId).set(rmDoc);
        window.BhumiRouter.closeSheet();
        window.BhumiRouter.showToast('🎉 Roommate Ad Live!');
      } catch (err) {
        window.BhumiRouter.showToast('Publish failed — please retry');
      }
    },

    async deleteRoommateFromCloud(rmId) {
      const db = window.BhumiCloud ? window.BhumiCloud.getDb() : null;
      if (!db) return;
      try {
        await db.collection('roommates').doc(rmId).delete();
        window.BhumiRouter.showToast('Roommate Ad Removed ✓');
      } catch (err) {
        window.BhumiRouter.showToast('Remove failed');
      }
    },

    connectRoommateWhatsApp(rmId) {
      const user = window.BhumiCloud ? window.BhumiCloud.getUser() : null;
      if (!user) {
        window.BhumiCloud.openGoogleLoginSheet(() => this.connectRoommateWhatsApp(rmId));
        return;
      }

      const rm = this.getUnifiedRoommates().find((r) => r.id === rmId);
      if (!rm) return;

      const msg = encodeURIComponent(
        `Hi ${rm.posterName}, maine Bhumi-Go Roommate Finder par aapka post dekha:\n` +
        `• ${rm.postType} (${rm.locality})\n` +
        `• Rent Share: ${rm.rentPerPerson}\n` +
        `Main interested hoon, kya hum baat kar sakte hain? — ${user.name}`
      );
      window.open(`https://wa.me/91${rm.posterMobile}?text=${msg}`, '_blank', 'noopener');
    },

    /* ========================================================================
       TOOL 3: LOCAL SHIFTING & HOME SERVICES DIRECTORY ('shifting-services')
       ======================================================================== */
    renderShiftingServicesTool(workspaceEl) {
      if (!workspaceEl) return;
      const s = window.BhumiSecurity.sanitize;

      workspaceEl.innerHTML = `
        <div class="tool-hero-banner">
          <span class="tool-hero-badge">SHIFTING, ELECTRICIAN, PLUMBER &amp; WI-FI</span>
          <h3>Local Shifting &amp; Home Services</h3>
          <p>Naye room ya ghar mein shift hone ke baad sasta mini-truck, sub-meter electrician, plumber aur fiber Wi-Fi ek jagah book karein.</p>
        </div>

        <div class="tool-work-card">
          <div class="tool-card-heading">
            <span>1. Instant Shifting Tempo / Mini-Truck Fare Estimator</span>
            <span class="bg-zero-pill">Fair Rate Guide</span>
          </div>

          <div class="tool-grid-2">
            <div>
              <label class="wiz-label">Luggage / House Size</label>
              <select id="b11ShiftSize" class="tool-select" onchange="BhumiCommunityLocal.recomputeShiftingFare()">
                <option value="pg" ${serviceState.roomSize === 'pg' ? 'selected' : ''}>1 Room / Student PG</option>
                <option value="1bhk" ${serviceState.roomSize === '1bhk' ? 'selected' : ''}>1BHK Flat / Set</option>
                <option value="2bhk" ${serviceState.roomSize === '2bhk' ? 'selected' : ''}>2BHK Family House</option>
                <option value="3bhk" ${serviceState.roomSize === '3bhk' ? 'selected' : ''}>3BHK+ Full Household</option>
              </select>
            </div>
            <div>
              <label class="wiz-label">Shifting Distance</label>
              <select id="b11ShiftDist" class="tool-select" onchange="BhumiCommunityLocal.recomputeShiftingFare()">
                <option value="near" ${serviceState.distanceBand === 'near' ? 'selected' : ''}>Same Colony (&lt; 3 km)</option>
                <option value="within_city" ${serviceState.distanceBand === 'within_city' ? 'selected' : ''}>Within City (3–10 km)</option>
                <option value="far_city" ${serviceState.distanceBand === 'far_city' ? 'selected' : ''}>Cross City (10–25 km)</option>
              </select>
            </div>
          </div>

          <label class="qr-privacy-switch-row" for="b11ShiftHelperCheck" style="margin-top: 0;">
            <div>
              <strong style="display: block; font-size: 12.5px;">Include 2 Loading / Unloading Helpers</strong>
              <small style="font-size: 11px; color: #52665B;">Samaan utarne aur chadhane ke liye labour</small>
            </div>
            <input
              type="checkbox"
              id="b11ShiftHelperCheck"
              ${serviceState.includeHelper ? 'checked' : ''}
              onchange="BhumiCommunityLocal.recomputeShiftingFare()"
            />
          </label>

          <div class="shifting-estimate-hero" id="b11ShiftFareBanner"></div>
        </div>

        <div class="hub-search-pill">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#52665B" stroke-width="2.2" stroke-linecap="round">
            <circle cx="11" cy="11" r="8" />
            <line x1="21" y1="21" x2="16.65" y2="16.65" />
          </svg>
          <input
            type="text"
            placeholder="Search Tempo, Electrician, Plumber, Wi-Fi..."
            value="${s(serviceState.query)}"
            oninput="BhumiCommunityLocal.onServiceSearch(this.value)"
          />
        </div>

        <div class="hub-cats-strip">
          <button type="button" class="hub-cat-chip ${serviceState.category === 'all' ? 'active' : ''}" onclick="BhumiCommunityLocal.setServiceCat('all', this)">All Services</button>
          <button type="button" class="hub-cat-chip ${serviceState.category === 'shifting' ? 'active' : ''}" onclick="BhumiCommunityLocal.setServiceCat('shifting', this)">🚚 Shifting</button>
          <button type="button" class="hub-cat-chip ${serviceState.category === 'electrician' ? 'active' : ''}" onclick="BhumiCommunityLocal.setServiceCat('electrician', this)">⚡ Electrician</button>
          <button type="button" class="hub-cat-chip ${serviceState.category === 'plumber' ? 'active' : ''}" onclick="BhumiCommunityLocal.setServiceCat('plumber', this)">🔧 Plumber</button>
          <button type="button" class="hub-cat-chip ${serviceState.category === 'wifi' ? 'active' : ''}" onclick="BhumiCommunityLocal.setServiceCat('wifi', this)">📶 Wi-Fi</button>
        </div>

        <div id="b11VendorsGridMount"></div>
      `;

      this.recomputeShiftingFare();
      this.renderVendorDirectoryCards();
    },

    recomputeShiftingFare() {
      const sizeEl = document.getElementById('b11ShiftSize');
      const distEl = document.getElementById('b11ShiftDist');
      const helperEl = document.getElementById('b11ShiftHelperCheck');
      const banner = document.getElementById('b11ShiftFareBanner');

      if (sizeEl) serviceState.roomSize = sizeEl.value;
      if (distEl) serviceState.distanceBand = distEl.value;
      if (helperEl) serviceState.includeHelper = helperEl.checked;
      if (!banner) return;

      const baseMap = { pg: 650, '1bhk': 1100, '2bhk': 1850, '3bhk': 2800 };
      const distMult = { near: 1.0, within_city: 1.35, far_city: 1.8 };
      const helperCost = serviceState.includeHelper ? (serviceState.roomSize === 'pg' ? 350 : 700) : 0;

      const minFare = Math.round(
        (baseMap[serviceState.roomSize] || 1000) * (distMult[serviceState.distanceBand] || 1) + helperCost
      );
      const maxFare = Math.round(minFare * 1.22);

      const vehicleLabels = {
        pg: 'E-Rickshaw / Chhota Hathi',
        '1bhk': 'Tata Ace / Bolero Pickup',
        '2bhk': '14ft Pickup / Mini Truck',
        '3bhk': '17ft Closed Container Truck'
      };

      banner.innerHTML = `
        <div>
          <span style="display: block; font-size: 10.5px; opacity: 0.88;">Estimated Shifting Cost</span>
          <strong style="font-size: 19px; font-weight: 800;">₹${minFare.toLocaleString('en-IN')} – ₹${maxFare.toLocaleString('en-IN')}</strong>
        </div>
        <div style="text-align: right;">
          <span style="display: block; font-size: 10.5px; opacity: 0.88;">Recommended Vehicle</span>
          <strong style="font-size: 12px;">${vehicleLabels[serviceState.roomSize]}</strong>
        </div>
      `;
    },

    onServiceSearch(val) {
      serviceState.query = window.BhumiSecurity.sanitizeQuery(val).toLowerCase();
      this.renderVendorDirectoryCards();
    },

    setServiceCat(cat, btnEl) {
      serviceState.category = cat;
      document.querySelectorAll('#activeToolWorkspaceMount .hub-cat-chip').forEach((c) => {
        c.classList.remove('active');
      });
      if (btnEl) btnEl.classList.add('active');
      this.renderVendorDirectoryCards();
    },

    renderVendorDirectoryCards() {
      const mount = document.getElementById('b11VendorsGridMount');
      if (!mount) return;

      const s = window.BhumiSecurity.sanitize;
      const filtered = this.getUnifiedVendors().filter((v) => {
        const catOk = serviceState.category === 'all' || v.category === serviceState.category;
        const textOk =
          !serviceState.query ||
          v.name.toLowerCase().includes(serviceState.query) ||
          v.tagline.toLowerCase().includes(serviceState.query) ||
          v.areas.toLowerCase().includes(serviceState.query);
        return catOk && textOk;
      });

      if (filtered.length === 0) {
        mount.innerHTML = `
          <div class="bg-empty-box">
            <h3 style="font-size: 16px; font-weight: 800;">No Service Provider Found</h3>
          </div>
        `;
        return;
      }

      const cardsHTML = filtered
        .map(
          (v) => `
          <article class="vendor-service-card">
            <div class="vendor-top-row">
              <div style="display: flex; align-items: center; gap: 10px; min-width: 0;">
                <div class="vendor-icon-square">${v.icon || '🛠️'}</div>
                <div style="min-width: 0;">
                  <h4 style="font-size: 14px; font-weight: 800; color: #13221B;">${s(v.name)}</h4>
                  <p style="font-size: 11.5px; color: #52665B;">${s(v.tagline)}</p>
                </div>
              </div>
              <span style="font-size: 10.5px; font-weight: 800; background: #FEF3C7; color: #92400E; padding: 3px 8px; border-radius: 9999px; white-space: nowrap;">
                ${s(v.rating || '4.8 ★')}
              </span>
            </div>

            <div class="vendor-rate-strip">
              <span>📍 ${s(v.areas)}</span>
              <strong style="color: #1B5E3A; white-space: nowrap;">${s(v.rateText)}</strong>
            </div>

            <div style="display: grid; grid-template-columns: 1fr 1.15fr; gap: 8px;">
              <a
                href="tel:+91${s(v.mobile)}"
                class="btn-direct-call"
                style="height: 36px; font-size: 12px; text-decoration: none;"
              >
                📞 Call Direct
              </a>
              <button
                type="button"
                class="btn-direct-whatsapp"
                style="height: 36px; font-size: 12px;"
                onclick="BhumiCommunityLocal.bookServiceWhatsApp('${s(v.id)}')"
              >
                💬 WhatsApp Book
              </button>
            </div>
          </article>
        `
        )
        .join('');

      mount.innerHTML = `<div class="comm-cards-grid">${cardsHTML}</div>`;
    },

    bookServiceWhatsApp(vendorId) {
      const v = this.getUnifiedVendors().find((item) => item.id === vendorId);
      if (!v) return;
      const user = window.BhumiCloud ? window.BhumiCloud.getUser() : null;
      const sender = user ? user.name : 'Bhumi-Go User';

      const msg = encodeURIComponent(
        `Namaste ${v.name}, maine Bhumi-Go app par aapki service (${v.tagline}) dekhi.\n` +
        `Mujhe service booking / rate enquiry karni hai.\n` +
        `— ${sender}`
      );
      window.open(`https://wa.me/91${v.mobile}?text=${msg}`, '_blank', 'noopener');
    },

    /* ========================================================================
       TOOL 4: VISIT INSPECTION CHECKLIST & TOKEN MONEY (BAYANA) SLIP ('visit-checklist')
       ======================================================================== */
    prefillTokenSlipFromUser() {
      const user = window.BhumiCloud ? window.BhumiCloud.getUser() : null;
      if (user && user.name) {
        checklistToolState.tokenDraft.payerName = user.name;
      }
    },

    renderVisitChecklistAndTokenTool(workspaceEl) {
      if (!workspaceEl) return;

      workspaceEl.innerHTML = `
        <div class="tool-hero-banner">
          <span class="tool-hero-badge">VISIT INSPECTION + BAYANA TOKEN RECEIPT</span>
          <h3>Property Visit Checklist &amp; Token Slip</h3>
          <p>Ghar ya plot final karne se pehle har zaroori point check karein, aur token advance dene par turant Digital Token Slip banayein.</p>
        </div>

        <div class="hub-segment-bar" style="grid-template-columns: 1fr 1fr; margin-bottom: 0;">
          <button
            type="button"
            class="hub-seg-btn ${checklistToolState.subTab === 'checklist' ? 'active' : ''}"
            onclick="BhumiCommunityLocal.switchVisitToolTab('checklist')"
          >
            ✓ Visit Inspection List
          </button>
          <button
            type="button"
            class="hub-seg-btn ${checklistToolState.subTab === 'token' ? 'active' : ''}"
            onclick="BhumiCommunityLocal.switchVisitToolTab('token')"
          >
            🧾 Token Money (Bayana) Slip
          </button>
        </div>

        <div id="b11VisitSubMount"></div>
      `;

      if (checklistToolState.subTab === 'checklist') {
        this.renderChecklistSubView();
      } else {
        this.renderTokenSlipSubView();
      }
    },

    switchVisitToolTab(tab) {
      checklistToolState.subTab = tab;
      const ws = document.getElementById('activeToolWorkspaceMount');
      if (ws) this.renderVisitChecklistAndTokenTool(ws);
    },

    setChecklistCategory(mode) {
      checklistToolState.mode = mode;
      this.renderChecklistSubView();
    },

    renderChecklistSubView() {
      const mount = document.getElementById('b11VisitSubMount');
      if (!mount) return;

      const isRoom = checklistToolState.mode === 'room';
      const items = isRoom ? ROOM_INSPECTION_CHECKS : PLOT_INSPECTION_CHECKS;
      const checkedCount = items.filter((it) => checklistToolState.checkedSet.has(it.id)).length;
      const pct = Math.round((checkedCount / items.length) * 100);

      let verdict = 'Site visit ke dauran har point par tap karke check karein.';
      if (checkedCount === items.length) {
        verdict = '🎉 100% Verified! Yeh property final karne ke liye bilkul safe hai.';
      } else if (pct >= 70) {
        verdict = '👍 Great! Zyadatar checks pass hain, ab Token Slip bana sakte hain.';
      }

      mount.innerHTML = `
        <div class="hub-cats-strip" style="margin-bottom: 12px;">
          <button
            type="button"
            class="hub-cat-chip ${isRoom ? 'active' : ''}"
            onclick="BhumiCommunityLocal.setChecklistCategory('room')"
          >
            🏠 Room / Flat / House (12)
          </button>
          <button
            type="button"
            class="hub-cat-chip ${!isRoom ? 'active' : ''}"
            onclick="BhumiCommunityLocal.setChecklistCategory('plot')"
          >
            🗺️ Plot / Land Papers (10)
          </button>
        </div>

        <div class="checklist-score-banner">
          <div style="display: flex; justify-content: space-between; align-items: center;">
            <strong style="font-size: 14.5px; color: #13221B;">Inspection Score: ${checkedCount} / ${items.length}</strong>
            <span class="bg-zero-pill">${pct}% Verified</span>
          </div>
          <div class="checklist-bar-rail">
            <div class="checklist-bar-fill" style="width: ${pct}%;"></div>
          </div>
          <div style="font-size: 12px; font-weight: 700; color: #1B5E3A;">${verdict}</div>
        </div>

        ${items
          .map((it) => {
            const isChecked = checklistToolState.checkedSet.has(it.id);
            return `
              <label class="checklist-row-card ${isChecked ? 'is-checked' : ''}" for="b11_chk_${it.id}">
                <input
                  type="checkbox"
                  id="b11_chk_${it.id}"
                  ${isChecked ? 'checked' : ''}
                  onchange="BhumiCommunityLocal.toggleInspectionCheck('${it.id}')"
                />
                <div>
                  <strong style="display: block; font-size: 13px; color: #13221B;">${it.title}</strong>
                  <small style="font-size: 11.5px; color: #52665B;">${it.hint}</small>
                </div>
              </label>
            `;
          })
          .join('')}

        <div class="poster-export-actions" style="margin-top: 12px;">
          <button
            type="button"
            class="bg-cta-green"
            style="width: 100%; height: 44px;"
            onclick="BhumiCommunityLocal.switchVisitToolTab('token')"
          >
            Create Token Slip →
          </button>
          <button
            type="button"
            class="btn-direct-whatsapp"
            style="width: 100%; height: 44px;"
            onclick="BhumiCommunityLocal.shareInspectionReport()"
          >
            💬 Share Report
          </button>
        </div>
      `;
    },

    toggleInspectionCheck(id) {
      if (checklistToolState.checkedSet.has(id)) {
        checklistToolState.checkedSet.delete(id);
      } else {
        checklistToolState.checkedSet.add(id);
      }
      this.renderChecklistSubView();
    },

    shareInspectionReport() {
      const isRoom = checklistToolState.mode === 'room';
      const items = isRoom ? ROOM_INSPECTION_CHECKS : PLOT_INSPECTION_CHECKS;
      const checkedCount = items.filter((it) => checklistToolState.checkedSet.has(it.id)).length;
      const text =
        `✅ *Bhumi-Go Property Visit Inspection Report*\n` +
        `• Category: ${isRoom ? 'Room / Flat / House' : 'Plot / Land'}\n` +
        `• Score: ${checkedCount} / ${items.length} Points Verified\n` +
        `👉 Inspect & verify properties free on Bhumi-Go: ${window.location.origin}${window.location.pathname}#more/tool/visit-checklist`;

      if (navigator.share) {
        navigator.share({ title: 'Property Visit Report — Bhumi-Go', text }).catch(() => {});
      } else if (navigator.clipboard) {
        navigator.clipboard.writeText(text);
        window.BhumiRouter.showToast('Inspection report copied for WhatsApp! ✓');
      }
    },

    renderTokenSlipSubView() {
      const mount = document.getElementById('b11VisitSubMount');
      if (!mount) return;
      const d = checklistToolState.tokenDraft;
      const s = window.BhumiSecurity.sanitize;

      mount.innerHTML = `
        <div class="tool-work-card" style="margin-bottom: 14px;">
          <div class="tool-card-heading">
            <span>Token Money / Bayana Details</span>
            <span class="bg-zero-pill">${s(d.slipNo)}</span>
          </div>

          <div class="tool-grid-2">
            <div>
              <label class="wiz-label">Deal Type</label>
              <select class="tool-select" onchange="BhumiCommunityLocal.updateTokenField('dealType', this.value)">
                <option value="Rental Advance Token" ${d.dealType === 'Rental Advance Token' ? 'selected' : ''}>Rental Advance Token</option>
                <option value="Plot / House Sale Bayana" ${d.dealType === 'Plot / House Sale Bayana' ? 'selected' : ''}>Plot / House Sale Bayana</option>
              </select>
            </div>
            <div>
              <label class="wiz-label">Date</label>
              <input type="date" class="tool-number-input" value="${d.dateISO}" onchange="BhumiCommunityLocal.updateTokenField('dateISO', this.value)" />
            </div>
          </div>

          <div class="tool-grid-2">
            <div>
              <label class="wiz-label">Owner (Receiver) Name</label>
              <input type="text" class="tool-number-input" value="${s(d.ownerName)}" oninput="BhumiCommunityLocal.updateTokenField('ownerName', this.value)" />
            </div>
            <div>
              <label class="wiz-label">Tenant / Buyer Name</label>
              <input type="text" class="tool-number-input" value="${s(d.payerName)}" oninput="BhumiCommunityLocal.updateTokenField('payerName', this.value)" />
            </div>
          </div>

          <div class="wiz-field-group">
            <label class="wiz-label">Property Address / ID</label>
            <div class="wiz-input-wrap">
              <input type="text" value="${s(d.propertyDesc)}" oninput="BhumiCommunityLocal.updateTokenField('propertyDesc', this.value)" />
            </div>
          </div>

          <div class="tool-grid-2">
            <div>
              <label class="wiz-label">Token Amount Paid (₹)</label>
              <input type="number" class="tool-number-input" value="${d.tokenAmount}" oninput="BhumiCommunityLocal.updateTokenField('tokenAmount', this.value)" />
            </div>
            <div>
              <label class="wiz-label">Agreed Rent / Sale Price (₹)</label>
              <input type="number" class="tool-number-input" value="${d.agreedTotal}" oninput="BhumiCommunityLocal.updateTokenField('agreedTotal', this.value)" />
            </div>
          </div>

          <div class="tool-grid-2" style="margin-bottom: 0;">
            <div>
              <label class="wiz-label">Payment Mode &amp; Ref</label>
              <input type="text" class="tool-number-input" value="${s(d.paymentMode)}" oninput="BhumiCommunityLocal.updateTokenField('paymentMode', this.value)" />
            </div>
            <div>
              <label class="wiz-label">Possession / Agreement Date</label>
              <input type="date" class="tool-number-input" value="${d.possessionDate}" onchange="BhumiCommunityLocal.updateTokenField('possessionDate', this.value)" />
            </div>
          </div>
        </div>

        <div class="legal-a4-preview-stage" id="b11TokenSlipMount" style="margin-bottom: 14px;">
          ${this.buildTokenSlipSheetHTML()}
        </div>

        <div class="poster-export-actions">
          <button
            type="button"
            class="bg-cta-green"
            style="width: 100%; height: 44px;"
            onclick="BhumiCommunityLocal.printTokenSlip()"
          >
            🖨️ Print / Save Token PDF
          </button>
          <button
            type="button"
            class="btn-direct-whatsapp"
            style="width: 100%; height: 44px;"
            onclick="BhumiCommunityLocal.shareTokenSlipWhatsApp()"
          >
            💬 Share on WhatsApp
          </button>
        </div>
      `;
    },

    updateTokenField(key, val) {
      checklistToolState.tokenDraft[key] = val;
      const mount = document.getElementById('b11TokenSlipMount');
      if (mount) mount.innerHTML = this.buildTokenSlipSheetHTML();
    },

    buildTokenSlipSheetHTML() {
      const d = checklistToolState.tokenDraft;
      const s = window.BhumiSecurity.sanitize;
      const tok = Number(d.tokenAmount) || 0;
      const tot = Number(d.agreedTotal) || 0;
      const bal = Math.max(0, tot - tok);

      const fmtDate = (iso) => {
        if (!iso) return '';
        return new Date(`${iso}T00:00:00`).toLocaleDateString('en-IN', {
          day: '2-digit',
          month: 'short',
          year: 'numeric'
        });
      };

      return `
        <div class="legal-a4-sheet">
          <div class="token-slip-frame">
            <div class="token-slip-top">
              <div>
                <h4>Token Money Acknowledgement</h4>
                <span style="font-size: 10px; color: #4B5563;">${s(d.dealType)} • Zero Brokerage</span>
              </div>
              <span class="hra-serial-pill">${s(d.slipNo)}</span>
            </div>

            <div class="hra-amount-banner">Token Paid: ₹${tok.toLocaleString('en-IN')}/-</div>

            <p style="font-size: 12px; color: #111827; line-height: 1.6; margin: 7px 0 11px;">
              Received sum of <b>₹${tok.toLocaleString('en-IN')}/-</b> via <b>${s(d.paymentMode)}</b> on <b>${fmtDate(d.dateISO)}</b> from Mr./Ms. <b>${s(d.payerName)}</b> as token advance towards <b>${s(d.propertyDesc)}</b>.
            </p>

            <table class="legal-data-table">
              <tr><th>Agreed Monthly Rent / Price</th><td>₹${tot.toLocaleString('en-IN')}/-</td></tr>
              <tr><th>Token Advance Received</th><td><b>₹${tok.toLocaleString('en-IN')}/-</b></td></tr>
              <tr><th>Balance Payable at Possession</th><td>₹${bal.toLocaleString('en-IN')}/- (By ${fmtDate(d.possessionDate)})</td></tr>
            </table>

            <div class="legal-signatures-grid">
              <div class="legal-sign-col">
                <div class="legal-sign-blank"></div>
                <strong>${s(d.payerName)}</strong>
                <span>Tenant / Buyer Signature</span>
              </div>
              <div class="legal-sign-col">
                <div class="legal-sign-blank"></div>
                <strong>${s(d.ownerName)}</strong>
                <span>Owner Receiver Signature</span>
              </div>
            </div>
          </div>

          <div class="legal-doc-footnote">
            Generated Free via Bhumi-Go Token Confirmation Utility
          </div>
        </div>
      `;
    },

    printTokenSlip() {
      window.BhumiRouter.printDocumentHTML(this.buildTokenSlipSheetHTML());
    },

    shareTokenSlipWhatsApp() {
      const d = checklistToolState.tokenDraft;
      const tok = Number(d.tokenAmount) || 0;
      const tot = Number(d.agreedTotal) || 0;
      const text =
        `🧾 *Bhumi-Go Token Money Confirmation (${d.slipNo})*\n` +
        `• Property: ${d.propertyDesc}\n` +
        `• Owner: ${d.ownerName} | Payer: ${d.payerName}\n` +
        `• Token Paid: ₹${tok.toLocaleString('en-IN')}/- (${d.paymentMode})\n` +
        `• Agreed Rent/Price: ₹${tot.toLocaleString('en-IN')}/-\n` +
        `• Possession/Agreement By: ${d.possessionDate}`;

      if (navigator.share) {
        navigator.share({ title: 'Token Confirmation Slip — Bhumi-Go', text }).catch(() => {});
      } else if (navigator.clipboard) {
        navigator.clipboard.writeText(text);
        window.BhumiRouter.showToast('Token slip details copied for WhatsApp! ✓');
      }
    }
  };

  window.BhumiCommunityLocal = BhumiCommunityLocal;
  BhumiCommunityLocal.init();
})(window);
