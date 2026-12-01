/**
 * ============================================================================
 * BHUMI-GO BATCH 15 — LOCAL UTILITY, SHIFTING SERVICES, VISIT CHECKLIST & TOKEN SLIP
 * 1. Local Shifting & Home Services Directory ('shifting-services')
 *    - Instant Mini-Truck / Tempo Shifting Fare Estimator
 *    - Verified Electricians, Plumbers, Packers & Movers, Broadband Wi-Fi
 *    - Reads Admin-added local business partners (Batch 17 sync ready)
 * 2. Smart Property Visit Inspection Checklist + Token Money Slip ('visit-checklist')
 *    - Room/Flat 12-Point Checklist & Plot/Land 10-Point Checklist
 *    - Digital Token Money (Bayana) Receipt Generator (HD PNG + A4 Print)
 * 3. 1-Click Visual Property Share Card (PNG) on Property Detail Page
 * ============================================================================
 */

(function (window) {
  'use strict';

  const DEFAULT_LOCAL_VENDORS = [
    {
      id: 'SV-101',
      category: 'shifting',
      icon: '🚚',
      name: 'Patna Fast Mini-Truck & Tata Ace',
      tagline: 'Room & Flat Shifting • Helper Available',
      areas: 'Boring Road, Kankarbagh, Bailey Road, Danapur',
      rateText: 'Starts ₹699 / trip',
      rating: '4.9 ★ (140+)',
      mobile: '9835412090',
      featured: true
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
      mobile: '9431278901',
      featured: true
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
      mobile: '9934588776',
      featured: false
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
      mobile: '9709145678',
      featured: false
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
      mobile: '9123450987',
      featured: true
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
      mobile: '9835076543',
      featured: false
    }
  ];

  const ROOM_INSPECTION_ITEMS = [
    { id: 'r1', title: '24x7 Water Supply & Overhead Tank Pressure', hint: 'Bathroom aur kitchen tap khol kar water flow check karein' },
    { id: 'r2', title: 'Separate Electricity Sub-Meter & Per-Unit Rate', hint: 'Sub-meter reading 0 ya current note karein aur per unit rate poochein' },
    { id: 'r3', title: 'Wall Dampness (Seelan) & Roof Leakage Check', hint: 'Deewaron ke konon aur washroom ke bahar seelan check karein' },
    { id: 'r4', title: 'Mobile 5G Network & Fiber Broadband Availability', hint: 'Room ke andar call signal aur Wi-Fi wire point check karein' },
    { id: 'r5', title: 'Natural Sunlight & Cross-Ventilation', hint: 'Khidkiyan khol kar hawa aur roshni ka bahav dekhein' },
    { id: 'r6', title: 'Washroom Drainage, Flush & Geyser Point', hint: 'Paani drainage slope aur geyser power plug check karein' },
    { id: 'r7', title: 'Main Door Lock, Window Grills & Gate Safety', hint: 'Rat mein gate locking timing aur security rules clear karein' },
    { id: 'r8', title: 'Bike / Car Covered Parking Space', hint: 'Gaadi khadi karne ki exact jagah owner se confirm karein' },
    { id: 'r9', title: 'Inverter / Power Backup Connection', hint: 'Bijli katne par kaun-kaun se fan/light inverter par hain' },
    { id: 'r10', title: 'Guest, Family & Bachelor Rules', hint: 'Parents ya friends ke aane-jaane par koi rok-tok toh nahi' },
    { id: 'r11', title: 'Deposit Refund & Notice Period Terms', hint: '11-month rent agreement aur 30-day notice period confirm karein' },
    { id: 'r12', title: 'Direct Owner Confirmation (0% Brokerage)', hint: 'Confirm karein ki koi middleman/broker commission nahi maang raha' }
  ];

  const PLOT_INSPECTION_ITEMS = [
    { id: 'p1', title: 'Front Road Width Physical Measurement', hint: 'Tape se check karein ki road sach mein 16ft / 20ft chauri hai' },
    { id: 'p2', title: 'Dakhil-Kharij (Mutation) & Online Rasid Check', hint: 'Bihar Bhumi / State portal par online jamabandi verify karein' },
    { id: 'p3', title: 'LPC (Land Possession Certificate) & Chain Deed', hint: 'Pichle 30 saal ke registry papers ki chain check karein' },
    { id: 'p4', title: 'Plot Boundary Pillars & Exact Measurement', hint: 'Kattha / Dhur ke hisab se charon konon par pillar check karein' },
    { id: 'p5', title: 'Rainwater Drainage & Flood Level Check', hint: 'Road level se plot kitna neeche hai, barsaat ka paani toh nahi bharta' },
    { id: 'p6', title: 'Electricity Pole & Transformer Distance', hint: 'Ghar banane par bijli connection kitni doori se milega' },
    { id: 'p7', title: 'Facing & Vastu Direction Check', hint: 'Bhumi-Go Vastu Compass se East / North / Corner facing verify karein' },
    { id: 'p8', title: 'No High-Tension Wire Above Plot', hint: 'Plot ke upar se 11,000V ya 33,000V taar toh nahi guzar rahi' },
    { id: 'p9', title: 'Neighborhood & Approach Road Connectivity', hint: 'Main highway, school aur market se seedha rasta check karein' },
    { id: 'p10', title: 'Direct Owner Registry & Zero Commission', hint: 'Asli khatiyani/registry owner se hi bayana aur registry karein' }
  ];

  let serviceFilter = {
    category: 'all',
    query: '',
    roomSize: '1bhk',
    distanceBand: 'within_city',
    includeHelper: true
  };

  let visitToolState = {
    activeSubTab: 'checklist', // 'checklist' | 'token'
    checklistMode: 'room', // 'room' | 'plot'
    checkedIds: new Set(),
    tokenDraft: {
      slipNo: `BG-TKN-${Math.floor(1000 + Math.random() * 8999)}`,
      dateISO: new Date().toISOString().split('T')[0],
      dealType: 'Rental Advance Token',
      ownerName: 'Rajesh Verma',
      ownerMobile: '9835241890',
      payerName: 'Amit Kumar',
      payerMobile: '9123456780',
      propertyDesc: '3BHK Flat, Boring Road, Patna (BG-101)',
      tokenAmount: '2000',
      agreedTotal: '14500',
      paymentMode: 'UPI (GPay / PhonePe)',
      txnId: 'UPI893412098',
      possessionDate: new Date(Date.now() + 3 * 86400000).toISOString().split('T')[0]
    }
  };

  const BhumiLocalUtility = {
    init() {
      this.registerModules();
      this.hookShareCardIntoDetail();
    },

    registerModules() {
      window.BhumiFeatureModules = window.BhumiFeatureModules || {};

      window.BhumiFeatureModules['shifting-services'] = (containerEl) => {
        this.renderShiftingServicesWorkspace(containerEl);
      };

      window.BhumiFeatureModules['visit-checklist'] = (containerEl) => {
        this.prefillTokenFromUser();
        this.renderVisitAndTokenWorkspace(containerEl);
      };
    },

    prefillTokenFromUser() {
      const user = window.BhumiAuth ? window.BhumiAuth.getCurrentUser() : null;
      if (!user) return;
      if (user.role === 'owner') {
        visitToolState.tokenDraft.ownerName = user.name;
        visitToolState.tokenDraft.ownerMobile = user.mobile;
      } else {
        visitToolState.tokenDraft.payerName = user.name;
        visitToolState.tokenDraft.payerMobile = user.mobile;
      }
    },

    getAllLocalVendors() {
      // Merges Admin-added local vendors from Batch 17 if present
      let adminVendors = [];
      try {
        adminVendors = JSON.parse(localStorage.getItem('bhumigo_admin_services_v1') || '[]');
      } catch (e) {}
      return [...adminVendors, ...DEFAULT_LOCAL_VENDORS];
    },

    /* ======================================================================
       TOOL 1: LOCAL SHIFTING & HOME SERVICES DIRECTORY + FARE ESTIMATOR
       ====================================================================== */
    renderShiftingServicesWorkspace(containerEl) {
      if (!containerEl) return;

      containerEl.innerHTML = `
        <div class="tool-hero-banner">
          <span class="tool-hero-badge">SHIFTING, ELECTRICIAN, PLUMBER &amp; WI-FI</span>
          <h3>Local Shifting &amp; Home Services</h3>
          <p>Naye room ya ghar mein shift hone ke baad sasta mini-truck, sub-meter electrician, plumber aur fiber Wi-Fi ek jagah book karein.</p>
        </div>

        <!-- 1. Instant Mini-Truck / Shifting Fare Estimator -->
        <div class="tool-work-card">
          <div class="tool-card-heading">
            <span>1. Instant Shifting Fare Estimator</span>
            <span class="subpage-badge">Fair Rate Guide</span>
          </div>

          <div class="tool-grid-2">
            <div>
              <label class="auth-field-label">Luggage / House Size</label>
              <select id="b15RoomSize" class="tool-select" onchange="BhumiLocalUtility.updateShiftingEstimate()">
                <option value="pg" ${serviceFilter.roomSize === 'pg' ? 'selected' : ''}>1 Room / Student PG</option>
                <option value="1bhk" ${serviceFilter.roomSize === '1bhk' ? 'selected' : ''}>1BHK Flat / Set</option>
                <option value="2bhk" ${serviceFilter.roomSize === '2bhk' ? 'selected' : ''}>2BHK Family House</option>
                <option value="3bhk" ${serviceFilter.roomSize === '3bhk' ? 'selected' : ''}>3BHK+ Full Household</option>
              </select>
            </div>
            <div>
              <label class="auth-field-label">Shifting Distance</label>
              <select id="b15Distance" class="tool-select" onchange="BhumiLocalUtility.updateShiftingEstimate()">
                <option value="near" ${serviceFilter.distanceBand === 'near' ? 'selected' : ''}>Same Colony (&lt; 3 km)</option>
                <option value="within_city" ${serviceFilter.distanceBand === 'within_city' ? 'selected' : ''}>Within City (3–10 km)</option>
                <option value="far_city" ${serviceFilter.distanceBand === 'far_city' ? 'selected' : ''}>Cross City (10–25 km)</option>
              </select>
            </div>
          </div>

          <label class="adv-toggle-row" for="b15HelperCheck" style="margin-bottom:0;">
            <span>
              <strong>Include 2 Loading / Unloading Helpers</strong>
              <small>Samaan utarne aur chadhane ke liye labour</small>
            </span>
            <input
              type="checkbox"
              id="b15HelperCheck"
              class="adv-switch-input"
              ${serviceFilter.includeHelper ? 'checked' : ''}
              onchange="BhumiLocalUtility.updateShiftingEstimate()"
            />
          </label>

          <div class="shifting-fare-banner" id="b15FareResultBanner"></div>
        </div>

        <!-- 2. Service Category Filter & Search -->
        <div class="hub-search-box" style="margin-bottom:10px;">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round">
            <circle cx="11" cy="11" r="8"></circle>
            <line x1="21" y1="21" x2="16.65" y2="16.65"></line>
          </svg>
          <input
            type="text"
            placeholder="Search Tempo, Electrician, Plumber, Wi-Fi..."
            value="${window.BhumiSecurity.sanitize(serviceFilter.query)}"
            oninput="BhumiLocalUtility.handleServiceSearch(this.value)"
          />
        </div>

        <div class="hub-filter-strip" style="margin-bottom:13px;">
          <button type="button" class="hub-cat-pill ${serviceFilter.category === 'all' ? 'active' : ''}" onclick="BhumiLocalUtility.setServiceCat('all', this)">All Services</button>
          <button type="button" class="hub-cat-pill ${serviceFilter.category === 'shifting' ? 'active' : ''}" onclick="BhumiLocalUtility.setServiceCat('shifting', this)">🚚 Shifting</button>
          <button type="button" class="hub-cat-pill ${serviceFilter.category === 'electrician' ? 'active' : ''}" onclick="BhumiLocalUtility.setServiceCat('electrician', this)">⚡ Electrician</button>
          <button type="button" class="hub-cat-pill ${serviceFilter.category === 'plumber' ? 'active' : ''}" onclick="BhumiLocalUtility.setServiceCat('plumber', this)">🔧 Plumber</button>
          <button type="button" class="hub-cat-pill ${serviceFilter.category === 'wifi' ? 'active' : ''}" onclick="BhumiLocalUtility.setServiceCat('wifi', this)">📶 Wi-Fi</button>
        </div>

        <div id="b15VendorsListMount"></div>
      `;

      this.updateShiftingEstimate();
      this.renderVendorCards();
    },

    updateShiftingEstimate() {
      const sizeEl = document.getElementById('b15RoomSize');
      const distEl = document.getElementById('b15Distance');
      const helperEl = document.getElementById('b15HelperCheck');
      const banner = document.getElementById('b15FareResultBanner');

      if (sizeEl) serviceFilter.roomSize = sizeEl.value;
      if (distEl) serviceFilter.distanceBand = distEl.value;
      if (helperEl) serviceFilter.includeHelper = helperEl.checked;
      if (!banner) return;

      const baseMap = { pg: 650, '1bhk': 1100, '2bhk': 1850, '3bhk': 2800 };
      const distMult = { near: 1.0, within_city: 1.35, far_city: 1.8 };
      const helperCost = serviceFilter.includeHelper ? (serviceFilter.roomSize === 'pg' ? 350 : 700) : 0;

      const minEst = Math.round((baseMap[serviceFilter.roomSize] || 1000) * (distMult[serviceFilter.distanceBand] || 1) + helperCost);
      const maxEst = Math.round(minEst * 1.22);

      const vehicleMap = {
        pg: 'E-Rickshaw / Chhota Hathi',
        '1bhk': 'Tata Ace / Bolero Pickup',
        '2bhk': '14ft Pickup / Mini Truck',
        '3bhk': '17ft Closed Container Truck'
      };

      banner.innerHTML = `
        <div>
          <span>Estimated Shifting Cost</span>
          <strong>₹${minEst.toLocaleString('en-IN')} – ₹${maxEst.toLocaleString('en-IN')}</strong>
        </div>
        <div style="text-align:right;">
          <span>Recommended Vehicle</span>
          <strong style="font-size:12px;">${vehicleMap[serviceFilter.roomSize]}</strong>
        </div>
      `;
    },

    handleServiceSearch(val) {
      serviceFilter.query = window.BhumiSecurity.sanitizeQuery(val).toLowerCase();
      this.renderVendorCards();
    },

    setServiceCat(cat, btnEl) {
      serviceFilter.category = cat;
      document.querySelectorAll('#featureStageBody .hub-cat-pill').forEach((p) => p.classList.remove('active'));
      if (btnEl) btnEl.classList.add('active');
      this.renderVendorCards();
    },

    renderVendorCards() {
      const mount = document.getElementById('b15VendorsListMount');
      if (!mount) return;

      const s = window.BhumiSecurity.sanitize;
      const list = this.getAllLocalVendors().filter((v) => {
        const catOk = serviceFilter.category === 'all' || v.category === serviceFilter.category;
        const qOk =
          !serviceFilter.query ||
          v.name.toLowerCase().includes(serviceFilter.query) ||
          v.tagline.toLowerCase().includes(serviceFilter.query) ||
          v.areas.toLowerCase().includes(serviceFilter.query);
        return catOk && qOk;
      });

      if (list.length === 0) {
        mount.innerHTML = `
          <div class="empty-state-card">
            <h3>No Service Provider Found</h3>
            <p>Doosri category ya keyword search karein.</p>
          </div>
        `;
        return;
      }

      mount.innerHTML = list
        .map(
          (v) => `
          <article class="service-vendor-card">
            <div class="sv-top-row">
              <div class="sv-left-group">
                <div class="sv-icon-badge">${v.icon || '🛠️'}</div>
                <div class="sv-title-col">
                  <h4>${s(v.name)}</h4>
                  <p>${s(v.tagline)}</p>
                </div>
              </div>
              <span class="sv-rating-pill">${s(v.rating || '4.8 ★')}</span>
            </div>

            <div class="sv-meta-strip">
              <div>📍 ${s(v.areas)}</div>
              <span>${s(v.rateText)}</span>
            </div>

            <div class="sv-actions-row">
              <a href="tel:+91${v.mobile}" class="lead-btn-call" style="height:36px;font-size:12px;text-decoration:none;">
                📞 Call Direct
              </a>
              <button type="button" class="lead-btn-whatsapp" style="height:36px;font-size:12px;" onclick="BhumiLocalUtility.bookVendorWhatsApp('${v.id}')">
                WhatsApp Book
              </button>
            </div>
          </article>
        `
        )
        .join('');
    },

    bookVendorWhatsApp(vendorId) {
      const v = this.getAllLocalVendors().find((item) => item.id === vendorId);
      if (!v) return;
      const user = window.BhumiAuth ? window.BhumiAuth.getCurrentUser() : null;
      const sender = user ? `${user.name} (+91 ${user.mobile})` : 'Bhumi-Go User';

      const msg = encodeURIComponent(
        `Namaste ${v.name}, maine Bhumi-Go app par aapki service (${v.tagline}) dekhi.\n` +
        `Mujhe service booking / rate enquiry karni hai.\n` +
        `— ${sender}`
      );
      window.open(`https://wa.me/91${v.mobile}?text=${msg}`, '_blank', 'noopener');
    },

    /* ======================================================================
       TOOL 2: SMART VISIT INSPECTION CHECKLIST + DIGITAL TOKEN MONEY SLIP
       ====================================================================== */
    renderVisitAndTokenWorkspace(containerEl) {
      if (!containerEl) return;

      containerEl.innerHTML = `
        <div class="tool-hero-banner">
          <span class="tool-hero-badge">VISIT INSPECTION + BAYANA TOKEN RECEIPT</span>
          <h3>Property Visit Checklist &amp; Token Slip</h3>
          <p>Ghar ya plot final karne se pehle har zaroori point check karein, aur token advance dene par turant Digital Token Slip banayein.</p>
        </div>

        <!-- Dual Sub-Tab Switcher -->
        <div class="dual-segment-bar" style="margin-bottom:13px;">
          <button type="button" class="segment-btn ${visitToolState.activeSubTab === 'checklist' ? 'active' : ''}" onclick="BhumiLocalUtility.switchVisitSubTab('checklist')">
            ✓ Visit Checklist
          </button>
          <button type="button" class="segment-btn ${visitToolState.activeSubTab === 'token' ? 'active' : ''}" onclick="BhumiLocalUtility.switchVisitSubTab('token')">
            🧾 Token Money Slip
          </button>
        </div>

        <div id="b15VisitSubViewMount"></div>
      `;

      if (visitToolState.activeSubTab === 'checklist') {
        this.renderChecklistSubView();
      } else {
        this.renderTokenSlipSubView();
      }
    },

    switchVisitSubTab(sub) {
      visitToolState.activeSubTab = sub;
      const bodyEl = document.getElementById('featureStageBody');
      if (bodyEl) this.renderVisitAndTokenWorkspace(bodyEl);
    },

    setChecklistMode(mode) {
      visitToolState.checklistMode = mode;
      this.renderChecklistSubView();
    },

    renderChecklistSubView() {
      const mount = document.getElementById('b15VisitSubViewMount');
      if (!mount) return;

      const isRoom = visitToolState.checklistMode === 'room';
      const items = isRoom ? ROOM_INSPECTION_ITEMS : PLOT_INSPECTION_ITEMS;
      const checkedCount = items.filter((it) => visitToolState.checkedIds.has(it.id)).length;
      const pct = Math.round((checkedCount / items.length) * 100);

      let verdict = 'Site visit ke dauran points par tap karke check karein.';
      if (checkedCount === items.length) verdict = '🎉 100% Verified! Yeh property final karne ke liye bilkul safe hai.';
      else if (pct >= 70) verdict = '👍 Great! Zyadatar checks pass hain, ab Token Slip bana sakte hain.';

      mount.innerHTML = `
        <div class="hub-filter-strip" style="margin-bottom:12px;">
          <button type="button" class="hub-cat-pill ${isRoom ? 'active' : ''}" onclick="BhumiLocalUtility.setChecklistMode('room')">🏠 Room / Flat / House (12)</button>
          <button type="button" class="hub-cat-pill ${!isRoom ? 'active' : ''}" onclick="BhumiLocalUtility.setChecklistMode('plot')">🗺️ Plot / Land Papers (10)</button>
        </div>

        <div class="inspection-score-card">
          <div class="ins-score-head">
            <strong>Inspection Score: ${checkedCount} / ${items.length}</strong>
            <span class="subpage-badge">${pct}% Ready</span>
          </div>
          <div class="ins-progress-track">
            <div class="ins-progress-fill" style="width:${pct}%;"></div>
          </div>
          <div class="ins-verdict-caption">${verdict}</div>
        </div>

        ${items
          .map((it) => {
            const isChecked = visitToolState.checkedIds.has(it.id);
            return `
              <label class="check-item-card ${isChecked ? 'checked' : ''}" for="chk_${it.id}">
                <input
                  type="checkbox"
                  id="chk_${it.id}"
                  ${isChecked ? 'checked' : ''}
                  onchange="BhumiLocalUtility.toggleCheckItem('${it.id}')"
                />
                <div class="check-item-texts">
                  <strong>${it.title}</strong>
                  <small>${it.hint}</small>
                </div>
              </label>
            `;
          })
          .join('')}

        <div class="poster-export-grid" style="margin-top:12px;">
          <button type="button" class="promo-cta-btn full-w" onclick="BhumiLocalUtility.switchVisitSubTab('token')">
            Create Token Slip →
          </button>
          <button type="button" class="lead-btn-whatsapp" style="height:42px;" onclick="BhumiLocalUtility.shareChecklistReport()">
            Share Report
          </button>
        </div>
      `;
    },

    toggleCheckItem(id) {
      if (visitToolState.checkedIds.has(id)) {
        visitToolState.checkedIds.delete(id);
      } else {
        visitToolState.checkedIds.add(id);
      }
      this.renderChecklistSubView();
    },

    shareChecklistReport() {
      const isRoom = visitToolState.checklistMode === 'room';
      const items = isRoom ? ROOM_INSPECTION_ITEMS : PLOT_INSPECTION_ITEMS;
      const checkedCount = items.filter((it) => visitToolState.checkedIds.has(it.id)).length;
      const text =
        `✅ *Bhumi-Go Property Visit Inspection Report*\n` +
        `• Type: ${isRoom ? 'Room / Flat / House' : 'Plot / Land'}\n` +
        `• Score: ${checkedCount} / ${items.length} Points Verified\n` +
        `👉 Inspect & verify properties free on Bhumi-Go: ${window.location.origin}${window.location.pathname}?tool=visit-checklist`;

      if (navigator.share) {
        navigator.share({ title: 'Property Visit Report — Bhumi-Go', text }).catch(() => {});
      } else if (navigator.clipboard) {
        navigator.clipboard.writeText(text);
        window.BhumiApp.showToast('Inspection report copied for WhatsApp!');
      }
    },

    /* ======================================================================
       DIGITAL TOKEN MONEY (BAYANA) ACKNOWLEDGEMENT RECEIPT
       ====================================================================== */
    renderTokenSlipSubView() {
      const mount = document.getElementById('b15VisitSubViewMount');
      if (!mount) return;
      const d = visitToolState.tokenDraft;
      const s = window.BhumiSecurity.sanitize;

      mount.innerHTML = `
        <div class="tool-work-card">
          <div class="tool-card-heading">
            <span>Token Money / Bayana Details</span>
            <span class="subpage-badge">${d.slipNo}</span>
          </div>

          <div class="tool-grid-2">
            <div>
              <label class="auth-field-label">Deal Type</label>
              <select class="tool-select" onchange="BhumiLocalUtility.updateTokenField('dealType', this.value)">
                <option value="Rental Advance Token" ${d.dealType === 'Rental Advance Token' ? 'selected' : ''}>Rental Advance Token</option>
                <option value="Plot / House Sale Bayana" ${d.dealType === 'Plot / House Sale Bayana' ? 'selected' : ''}>Plot / House Sale Bayana</option>
              </select>
            </div>
            <div>
              <label class="auth-field-label">Date</label>
              <input type="date" class="tool-number-input" value="${d.dateISO}" onchange="BhumiLocalUtility.updateTokenField('dateISO', this.value)" />
            </div>
          </div>

          <div class="tool-grid-2">
            <div>
              <label class="auth-field-label">Owner (Receiver) Name</label>
              <input type="text" class="tool-number-input" value="${s(d.ownerName)}" oninput="BhumiLocalUtility.updateTokenField('ownerName', this.value)" />
            </div>
            <div>
              <label class="auth-field-label">Tenant / Buyer Name</label>
              <input type="text" class="tool-number-input" value="${s(d.payerName)}" oninput="BhumiLocalUtility.updateTokenField('payerName', this.value)" />
            </div>
          </div>

          <div class="auth-form-group">
            <label class="auth-field-label">Property Address / ID</label>
            <div class="auth-input-box">
              <input type="text" class="auth-text-input" value="${s(d.propertyDesc)}" oninput="BhumiLocalUtility.updateTokenField('propertyDesc', this.value)" />
            </div>
          </div>

          <div class="tool-grid-2">
            <div>
              <label class="auth-field-label">Token Amount Paid (₹)</label>
              <input type="number" class="tool-number-input" value="${d.tokenAmount}" oninput="BhumiLocalUtility.updateTokenField('tokenAmount', this.value)" />
            </div>
            <div>
              <label class="auth-field-label">Agreed Rent / Price (₹)</label>
              <input type="number" class="tool-number-input" value="${d.agreedTotal}" oninput="BhumiLocalUtility.updateTokenField('agreedTotal', this.value)" />
            </div>
          </div>

          <div class="tool-grid-2" style="margin-bottom:0;">
            <div>
              <label class="auth-field-label">Payment Mode &amp; Ref</label>
              <input type="text" class="tool-number-input" value="${s(d.paymentMode)}" oninput="BhumiLocalUtility.updateTokenField('paymentMode', this.value)" />
            </div>
            <div>
              <label class="auth-field-label">Possession / Agreement Date</label>
              <input type="date" class="tool-number-input" value="${d.possessionDate}" onchange="BhumiLocalUtility.updateTokenField('possessionDate', this.value)" />
            </div>
          </div>
        </div>

        <div class="legal-doc-preview-frame" id="b15TokenSlipLiveMount">
          ${this.buildTokenSlipDocHTML()}
        </div>

        <div class="poster-export-grid">
          <button type="button" class="promo-cta-btn full-w" onclick="BhumiLocalUtility.printTokenSlip()">
            🖨️ Print / Save Token PDF
          </button>
          <button type="button" class="lead-btn-whatsapp" style="height:42px;" onclick="BhumiLocalUtility.shareTokenWhatsApp()">
            Share on WhatsApp
          </button>
        </div>
      `;
    },

    updateTokenField(key, val) {
      visitToolState.tokenDraft[key] = val;
      const mount = document.getElementById('b15TokenSlipLiveMount');
      if (mount) mount.innerHTML = this.buildTokenSlipDocHTML();
    },

    buildTokenSlipDocHTML() {
      const d = visitToolState.tokenDraft;
      const s = window.BhumiSecurity.sanitize;
      const tok = Number(d.tokenAmount) || 0;
      const tot = Number(d.agreedTotal) || 0;
      const bal = Math.max(0, tot - tok);

      return `
        <div class="legal-a4-doc">
          <div class="token-slip-box">
            <div class="token-slip-header">
              <div>
                <h4>Token Money Acknowledgement</h4>
                <span style="font-size:10px;color:#4B5563;">${s(d.dealType)} • Zero Brokerage</span>
              </div>
              <span class="hra-receipt-no">${s(d.slipNo)}</span>
            </div>

            <div class="hra-amount-pill">Token Paid: ₹${tok.toLocaleString('en-IN')}/-</div>

            <p style="font-size:12px;color:#111827;line-height:1.58;margin:7px 0 10px;">
              Received sum of <b>₹${tok.toLocaleString('en-IN')}/-</b> via <b>${s(d.paymentMode)}</b> on <b>${s(d.dateISO)}</b> from Mr./Ms. <b>${s(d.payerName)}</b> as token advance towards <b>${s(d.propertyDesc)}</b>.
            </p>

            <table class="legal-table">
              <tr><th>Agreed Monthly Rent / Price</th><td>₹${tot.toLocaleString('en-IN')}/-</td></tr>
              <tr><th>Token Advance Received</th><td><b>₹${tok.toLocaleString('en-IN')}/-</b></td></tr>
              <tr><th>Balance Payable at Possession</th><td>₹${bal.toLocaleString('en-IN')}/- (By ${s(d.possessionDate)})</td></tr>
            </table>

            <div class="legal-sign-grid">
              <div class="legal-sign-box">
                <div class="sign-line-space"></div>
                <strong>${s(d.payerName)}</strong>
                <span>Tenant / Buyer Signature</span>
              </div>
              <div class="legal-sign-box">
                <div class="sign-line-space"></div>
                <strong>${s(d.ownerName)}</strong>
                <span>Owner Receiver Signature</span>
              </div>
            </div>
          </div>
          <div class="legal-footer-note">Generated via Bhumi-Go Token Confirmation Utility</div>
        </div>
      `;
    },

    printTokenSlip() {
      if (window.BhumiLegalDocs && typeof window.BhumiLegalDocs.printA4Document === 'function') {
        window.BhumiLegalDocs.printA4Document(this.buildTokenSlipDocHTML());
      } else {
        window.print();
      }
    },

    shareTokenWhatsApp() {
      const d = visitToolState.tokenDraft;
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
        window.BhumiApp.showToast('Token slip details copied for WhatsApp!');
      }
    },

    /* ======================================================================
       1-CLICK VISUAL PROPERTY SHARE CARD (PNG) ON DETAIL SCREEN
       ====================================================================== */
    hookShareCardIntoDetail() {
      if (!window.BhumiPropertyDetail) return;
      const origOpen = window.BhumiPropertyDetail.open.bind(window.BhumiPropertyDetail);
      window.BhumiPropertyDetail.open = (id, fromHistory = false) => {
        origOpen(id, fromHistory);
        const statusPills = document.querySelector('#propertyDetailBody .detail-status-pills');
        if (statusPills && !document.getElementById('detailVisualCardBtn')) {
          const btn = document.createElement('button');
          btn.type = 'button';
          btn.id = 'detailVisualCardBtn';
          btn.className = 'detail-badge-green';
          btn.style.cursor = 'pointer';
          btn.textContent = '🖼️ Status Card';
          btn.onclick = (e) => {
            e.stopPropagation();
            this.generateVisualPropertyCard(id);
          };
          statusPills.appendChild(btn);
        }
      };
    },

    generateVisualPropertyCard(propId) {
      const prop = window.BhumiPropertyDetail ? window.BhumiPropertyDetail.getPropertyById(propId) : null;
      if (!prop) return;

      window.BhumiApp.showToast('Creating WhatsApp Status Card...');
      const W = 1080;
      const H = 1080;
      const canvas = document.createElement('canvas');
      canvas.width = W;
      canvas.height = H;
      const ctx = canvas.getContext('2d');

      // Forest Green Background Frame
      ctx.fillStyle = '#1B5E3A';
      ctx.fillRect(0, 0, W, H);

      // White Inner Card
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.roundRect(44, 44, W - 88, H - 88, 36);
      ctx.fill();

      // Top Brand Header
      ctx.fillStyle = '#1B5E3A';
      ctx.font = '900 36px sans-serif';
      ctx.fillText('BHUMI-GO • 0% BROKERAGE', 88, 122);

      ctx.fillStyle = '#EBF3EE';
      ctx.beginPath();
      ctx.roundRect(740, 82, 250, 56, 28);
      ctx.fill();
      ctx.fillStyle = '#1B5E3A';
      ctx.font = '800 26px sans-serif';
      ctx.fillText(`ID: ${prop.id}`, 785, 118);

      // Price & Status
      ctx.fillStyle = '#13221B';
      ctx.font = '900 68px sans-serif';
      ctx.fillText(`${prop.priceText}${prop.priceUnit}`, 88, 240);

      ctx.fillStyle = '#1B5E3A';
      ctx.font = 'bold 34px sans-serif';
      ctx.fillText(`${prop.statusLabel.toUpperCase()} • ${prop.beds} • ${prop.area}`, 88, 305);

      // Property Title & Location
      ctx.fillStyle = '#1F2937';
      ctx.font = 'bold 38px sans-serif';
      ctx.fillText((prop.title || '').slice(0, 40), 88, 400);

      ctx.fillStyle = '#4B5563';
      ctx.font = 'bold 32px sans-serif';
      ctx.fillText(`Location: ${prop.location}`, 88, 462);

      // Amenities Box
      ctx.fillStyle = '#F3F9F5';
      ctx.beginPath();
      ctx.roundRect(88, 520, W - 176, 220, 24);
      ctx.fill();
      ctx.fillStyle = '#1B5E3A';
      ctx.font = 'bold 28px sans-serif';
      ctx.fillText('Highlights & Facilities:', 120, 578);
      ctx.fillStyle = '#13221B';
      ctx.font = '28px sans-serif';
      const amLine1 = (prop.amenities || []).slice(0, 3).join('  •  ');
      const amLine2 = (prop.amenities || []).slice(3, 6).join('  •  ');
      ctx.fillText(amLine1 || 'Verified Direct Owner Property', 120, 635);
      if (amLine2) ctx.fillText(amLine2, 120, 685);

      // Direct Owner Footer
      ctx.fillStyle = '#13221B';
      ctx.font = 'bold 34px sans-serif';
      ctx.fillText(`Direct Owner: ${prop.ownerName}`, 88, 835);

      ctx.fillStyle = '#1B5E3A';
      ctx.font = 'bold 28px sans-serif';
      ctx.fillText('Search this ID on Bhumi-Go for Direct Call & WhatsApp', 88, 900);

      const link = document.createElement('a');
      link.download = `BhumiGo-Card-${prop.id}.png`;
      link.href = canvas.toDataURL('image/png');
      link.click();
      window.BhumiApp.showToast('WhatsApp Property Card Saved! ✓');
    }
  };

  window.BhumiLocalUtility = BhumiLocalUtility;
  document.addEventListener('DOMContentLoaded', () => BhumiLocalUtility.init());
})(window);
