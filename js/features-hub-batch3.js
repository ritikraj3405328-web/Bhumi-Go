/**
 * ============================================================================
 * BHUMI-GO BATCH 3 — "MORE FEATURES" HUB & 60FPS DEDICATED PAGES ENGINE
 * - 12 SEO & Viral Growth Tools with Dedicated Full-Screen Pages
 * - 60fps GPU Slide-In / Slide-Out Transitions + Quick-Jump Bar
 * - Browser History API (pushState / popstate) for Native Back-Button Navigation
 * - Dynamic SEO Meta & Canonical Updater per Tool URL (?tool=...)
 * - Extensible Mount Registry (window.BhumiFeatureModules) for Batches 10–15
 * ============================================================================
 */

(function (window) {
  'use strict';

  // Registry where Batches 10–15 will plug in full multi-step PDF/QR/Sensor engines
  window.BhumiFeatureModules = window.BhumiFeatureModules || {};

  const FEATURE_CATALOG = [
    {
      id: 'unit-converter',
      shortName: 'Unit Converter',
      title: 'Land & Area Unit Converter',
      subtitle: 'Kattha, Dhur, Bigha, Gaj & Sq.Ft Instant Calculator',
      desc: 'Plot kharidne-bechne ke liye Bihar/UP aur All-India Kattha, Dhur, Bigha, Gaj aur Sq.Ft turant convert karein.',
      category: 'calculators',
      badge: 'Google SEO #1',
      targetBatch: 11,
      iconSVG: '<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round"><rect x="4" y="2" width="16" height="20" rx="2"/><line x1="8" y1="6" x2="16" y2="6"/><line x1="8" y1="10" x2="10" y2="10"/><line x1="14" y1="10" x2="16" y2="10"/><line x1="8" y1="14" x2="10" y2="14"/><line x1="14" y1="14" x2="16" y2="14"/></svg>'
    },
    {
      id: 'qr-tolet',
      shortName: 'QR TO-LET Poster',
      title: 'Printable QR "TO-LET" Gate Poster',
      subtitle: 'Offline-to-Online Viral Owner Poster Maker',
      desc: 'Apne makan ya room ke gate par chipkane ke liye 1-click A4 printable TO-LET poster QR code ke sath banayein.',
      category: 'growth',
      badge: 'Viral Owner Tool',
      targetBatch: 10,
      iconSVG: '<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round"><rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/><path d="M14 14h3v3h-3zM18 18h3v3h-3zM14 19h2"/></svg>'
    },
    {
      id: 'area-rates',
      shortName: 'Area Rent & Rates',
      title: 'Area-Wise Live Rent & Plot Rates',
      subtitle: 'Colony & Mohalla Average Market Rate Checker',
      desc: 'Boring Road, Kankarbagh, Bailey Road aur har area ka average 1BHK/2BHK kiraya aur plot rate check karein.',
      category: 'calculators',
      badge: 'High SEO Traffic',
      targetBatch: 11,
      iconSVG: '<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round"><polyline points="22 7 13.5 15.5 8.5 10.5 2 17"/><polyline points="16 7 22 7 22 13"/></svg>'
    },
    {
      id: 'rent-agreement',
      shortName: 'Rent Agreement',
      title: 'Free Rent Agreement PDF Maker',
      subtitle: 'Ready-to-Print 11-Month Rental Contract',
      desc: 'Landlord aur Tenant ka naam, kiraya, aur deposit daal kar 1 minute mein clean Rent Agreement PDF download karein.',
      category: 'legal',
      badge: 'Free Legal Doc',
      targetBatch: 12,
      iconSVG: '<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/></svg>'
    },
    {
      id: 'police-verification',
      shortName: 'Police Verification',
      title: 'Tenant Police Verification Form',
      subtitle: 'Instant Kirayedar Verification PDF Generator',
      desc: 'Naye kirayedar rakhne se pehle thane mein jama karne wala Tenant Verification Form 1-click mein taiyar karein.',
      category: 'legal',
      badge: 'Safety First',
      targetBatch: 12,
      iconSVG: '<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><polyline points="9 12 11 14 15 10"/></svg>'
    },
    {
      id: 'hra-receipt',
      shortName: 'HRA Rent Slip',
      title: 'Digital HRA Rent Receipt Generator',
      subtitle: 'Monthly & Yearly Tax-Saving Rent Slips',
      desc: 'Job karne wale tenants ke liye Income Tax HRA exemption claim karne ki official rent receipt slip.',
      category: 'legal',
      badge: 'Daily Utility',
      targetBatch: 12,
      iconSVG: '<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round"><rect x="2" y="5" width="20" height="14" rx="2"/><line x1="2" y1="10" x2="22" y2="10"/></svg>'
    },
    {
      id: 'emi-calculator',
      shortName: 'EMI & Registry Calc',
      title: 'Home Loan EMI & Stamp Duty Calc',
      subtitle: 'Monthly Bank EMI & Plot Registry Kharch',
      desc: 'Ghar ya plot kharidne par bank ki monthly EMI aur state stamp duty / registry kharch turant calculate karein.',
      category: 'calculators',
      badge: 'Buyer Tool',
      targetBatch: 13,
      iconSVG: '<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round"><line x1="12" y1="1" x2="12" y2="23"/><path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/></svg>'
    },
    {
      id: 'vastu-compass',
      shortName: 'Vastu Compass',
      title: 'Live Vastu & Sun-Direction Compass',
      subtitle: '60fps Sensor Compass for Home & Plot Facing',
      desc: 'Ghar ya plot ke andar khade hokar North-East (Ishan Kon), main gate aur dhoop ki sahi disha check karein.',
      category: 'local',
      badge: '60fps Sensor',
      targetBatch: 13,
      iconSVG: '<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round"><circle cx="12" cy="12" r="10"/><polygon points="16.24 7.76 14.12 14.12 7.76 16.24 9.88 9.88 16.24 7.76"/></svg>'
    },
    {
      id: 'post-requirement',
      shortName: 'Post Requirement',
      title: 'Post Your Room / Plot Requirement',
      subtitle: 'Reverse Search — Owners Khud Call Karenge',
      desc: 'Pasand ka room nahi mila? Apna budget aur area post karein, aas-paas ke verified owners khud offer bhejenge.',
      category: 'growth',
      badge: 'Reverse Search',
      targetBatch: 14,
      iconSVG: '<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round"><path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z"/></svg>'
    },
    {
      id: 'roommate-finder',
      shortName: 'Roommate Finder',
      title: 'Roommate & Flatmate Finder',
      subtitle: 'Students & Working Bachelors Room Sharing',
      desc: 'Coaching students aur job karne walon ke liye verified flatmate aur shared room partner dhundhne ka hub.',
      category: 'growth',
      badge: 'Youth Viral',
      targetBatch: 14,
      iconSVG: '<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>'
    },
    {
      id: 'shifting-services',
      shortName: 'Shifting & Help',
      title: 'Local Shifting & Home Services',
      subtitle: 'Mini-Truck, Electrician, Plumber & Wi-Fi',
      desc: 'Naye room mein shift hone ke baad sasta mini-truck, electrician, plumber aur broadband connection ek jagah.',
      category: 'local',
      badge: 'Local Directory',
      targetBatch: 15,
      iconSVG: '<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round"><rect x="1" y="3" width="15" height="13"/><polygon points="16 8 20 8 23 11 23 16 16 16 16 8"/><circle cx="5.5" cy="18.5" r="2.5"/><circle cx="18.5" cy="18.5" r="2.5"/></svg>'
    },
    {
      id: 'visit-checklist',
      shortName: 'Visit Checklist',
      title: 'Property Visit Inspection Checklist',
      subtitle: 'Ghar Final Karne Se Pehle 10 Zaroori Checks',
      desc: 'Paani ka pressure, bijli sub-meter, mobile network, dampness aur token slip check karne ki smart list.',
      category: 'local',
      badge: 'Smart Guide',
      targetBatch: 15,
      iconSVG: '<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round"><polyline points="9 11 12 14 22 4"/><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"/></svg>'
    }
  ];

  let hubCategory = 'all';
  let hubSearchQuery = '';
  let activeToolId = null;

  const BhumiFeaturesHub = {
    init() {
      this.hookIntoBatch1();
      this.bindHubControls();
      this.renderHubCards();
      this.renderQuickJumpBar();
      this.bindBrowserHistory();
      this.handleInitialURLParams();
    },

    hookIntoBatch1() {
      if (!window.BhumiApp) return;

      // Upgrade Batch 1 hub renderer & preview opener to full Batch 3 60fps pages
      window.BhumiApp.renderMoreFeaturesHub = () => this.renderHubCards();
      window.BhumiApp.openFeaturePreview = (id) => this.openTool(id);
    },

    bindHubControls() {
      const searchInput = document.getElementById('hubToolSearchInput');
      if (!searchInput) return;

      searchInput.addEventListener('input', (e) => {
        hubSearchQuery = window.BhumiSecurity.sanitizeQuery(e.target.value).toLowerCase();
        this.renderHubCards();
      });
    },

    filterHubCategory(cat, btnEl) {
      hubCategory = cat;
      document.querySelectorAll('.hub-cat-pill').forEach((p) => p.classList.remove('active'));
      if (btnEl) btnEl.classList.add('active');
      this.renderHubCards();
    },

    renderHubCards() {
      const grid = document.getElementById('moreFeaturesGrid');
      if (!grid) return;

      const filtered = FEATURE_CATALOG.filter((tool) => {
        const catOk = hubCategory === 'all' || tool.category === hubCategory;
        const queryOk =
          !hubSearchQuery ||
          tool.title.toLowerCase().includes(hubSearchQuery) ||
          tool.desc.toLowerCase().includes(hubSearchQuery) ||
          tool.badge.toLowerCase().includes(hubSearchQuery);
        return catOk && queryOk;
      });

      if (filtered.length === 0) {
        grid.innerHTML = `
          <div class="empty-state-card" style="grid-column:1 / -1;">
            <h3>No Tool Matched</h3>
            <p>Doosra keyword search karein ya "All (12)" category par tap karein.</p>
          </div>
        `;
        return;
      }

      grid.innerHTML = filtered
        .map(
          (tool) => `
          <button type="button" class="feature-hub-card" onclick="BhumiFeaturesHub.openTool('${tool.id}')">
            <div class="hub-card-top-row">
              <div class="hub-icon-box">${tool.iconSVG}</div>
              <span class="hub-seo-pill">${tool.badge}</span>
            </div>
            <div class="hub-card-title">${tool.title}</div>
            <div class="hub-card-desc">${tool.desc}</div>
            <div class="hub-card-footer-link">Open Tool Page →</div>
          </button>
        `
        )
        .join('');
    },

    renderQuickJumpBar() {
      const bar = document.getElementById('stageQuickJumpBar');
      if (!bar) return;

      bar.innerHTML = FEATURE_CATALOG.map(
        (t) => `
        <button type="button" class="quick-jump-chip" data-jump="${t.id}" onclick="BhumiFeaturesHub.openTool('${t.id}', true)">
          ${t.shortName}
        </button>
      `
      ).join('');
    },

    /**
     * Opens any dedicated feature page with 60fps slide-in transition
     */
    openTool(toolId, isQuickJump = false) {
      const tool = FEATURE_CATALOG.find((t) => t.id === toolId) || FEATURE_CATALOG[0];
      activeToolId = tool.id;

      // Ensure More tab is active underneath for clean back navigation
      if (window.BhumiApp && window.BhumiApp.switchTab) {
        window.BhumiApp.switchTab('more');
      }

      const titleEl = document.getElementById('stageToolTitle');
      const subEl = document.getElementById('stageToolSubtitle');
      const bodyEl = document.getElementById('featureStageBody');
      const stageEl = document.getElementById('featurePageStage');

      if (titleEl) titleEl.textContent = tool.title;
      if (subEl) subEl.textContent = tool.subtitle;

      // Highlight active chip in quick-jump strip
      document.querySelectorAll('.quick-jump-chip').forEach((chip) => {
        const isActive = chip.dataset.jump === tool.id;
        chip.classList.toggle('active', isActive);
        if (isActive) {
          chip.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
        }
      });

      // Render tool page content (checks if Batch 10-15 deep module is loaded, else renders Batch 3 interactive workspace)
      if (bodyEl) {
        bodyEl.scrollTop = 0;
        if (typeof window.BhumiFeatureModules[tool.id] === 'function') {
          window.BhumiFeatureModules[tool.id](bodyEl, tool);
        } else {
          bodyEl.innerHTML = this.buildDedicatedToolPageHTML(tool);
          this.initInteractiveToolWidget(tool.id);
        }
      }

      if (stageEl) {
        stageEl.classList.add('open');
        stageEl.setAttribute('aria-hidden', 'false');
      }

      // Dynamic SEO Title, Open Graph & Canonical URL Update
      const toolURL = `${window.BhumiConfig.DOMAIN}/?tool=${tool.id}`;
      window.BhumiSEO.updatePageMeta({
        title: `${tool.title} — Bhumi-Go Free Property Tool`,
        description: tool.desc,
        url: toolURL
      });

      // Push clean browser history state for Android/iOS Back Button
      if (!isQuickJump) {
        try {
          window.history.pushState({ bhumiTool: tool.id }, tool.title, `?tool=${tool.id}`);
        } catch (e) {}
      } else {
        try {
          window.history.replaceState({ bhumiTool: tool.id }, tool.title, `?tool=${tool.id}`);
        } catch (e) {}
      }
    },

    closeTool(fromPopState = false) {
      const stageEl = document.getElementById('featurePageStage');
      if (stageEl) {
        stageEl.classList.remove('open');
        stageEl.setAttribute('aria-hidden', 'true');
      }
      activeToolId = null;

      window.BhumiSEO.updatePageMeta({
        title: 'Bhumi-Go — Direct Owner Rent Rooms, Flats, Houses & Plots | Zero Brokerage',
        description: 'Find verified rooms, PG, flats, houses, commercial shops, and plots directly from owners on Bhumi-Go.',
        url: `${window.BhumiConfig.DOMAIN}/`
      });

      if (!fromPopState && window.location.search.includes('tool=')) {
        try {
          window.history.pushState({}, 'Bhumi-Go', window.location.pathname);
        } catch (e) {}
      }
    },

    bindBrowserHistory() {
      window.addEventListener('popstate', (event) => {
        if (event.state && event.state.bhumiTool) {
          this.openTool(event.state.bhumiTool, true);
        } else if (activeToolId) {
          this.closeTool(true);
        }
      });
    },

    handleInitialURLParams() {
      const params = new URLSearchParams(window.location.search);
      const toolParam = params.get('tool');
      const tabParam = params.get('tab');

      if (toolParam && FEATURE_CATALOG.some((t) => t.id === toolParam)) {
        setTimeout(() => this.openTool(toolParam, true), 60);
      } else if (tabParam && window.BhumiApp) {
        window.BhumiApp.switchTab(tabParam);
      }
    },

    shareActiveTool() {
      const tool = FEATURE_CATALOG.find((t) => t.id === activeToolId);
      if (!tool) return;
      const shareUrl = `${window.location.origin}${window.location.pathname}?tool=${tool.id}`;
      const shareText = `${tool.title} — Free tool on Bhumi-Go: ${shareUrl}`;

      if (navigator.share) {
        navigator.share({ title: tool.title, text: tool.desc, url: shareUrl }).catch(() => {});
      } else if (navigator.clipboard) {
        navigator.clipboard.writeText(shareText);
        window.BhumiApp.showToast('Tool link copied! Share on WhatsApp');
      }
    },

    /**
     * Builds Full-Screen Dedicated Page HTML for each of the 12 Tools
     */
    buildDedicatedToolPageHTML(tool) {
      let interactiveBody = '';

      if (tool.id === 'unit-converter') {
        interactiveBody = `
          <div class="tool-work-card">
            <div class="tool-card-heading">
              <span>Live Land Area Calculator</span>
              <span class="subpage-badge">Bihar / UP Standard</span>
            </div>
            <div class="tool-grid-2">
              <input type="number" id="ucValueInput" class="tool-number-input" value="1" min="0" step="any" oninput="BhumiFeaturesHub.recalcLandUnits()" />
              <select id="ucUnitSelect" class="tool-select" onchange="BhumiFeaturesHub.recalcLandUnits()">
                <option value="kattha" selected>Kattha (1361.25 Sq.Ft)</option>
                <option value="sqft">Square Feet (Sq.Ft)</option>
                <option value="dhur">Dhur (68.06 Sq.Ft)</option>
                <option value="bigha">Bigha (20 Kattha)</option>
                <option value="gaj">Square Gaj / Yard</option>
                <option value="decimal">Decimal / Dismil</option>
              </select>
            </div>
            <div class="tool-result-grid" id="ucResultsGrid"></div>
          </div>
        `;
      } else if (tool.id === 'emi-calculator') {
        interactiveBody = `
          <div class="tool-work-card">
            <div class="tool-card-heading">
              <span>Instant Home Loan EMI</span>
              <span class="subpage-badge" id="emiLoanDisplay">₹25,00,000</span>
            </div>
            <input type="range" id="emiLoanRange" class="tool-range-slider" min="500000" max="15000000" step="100000" value="2500000" oninput="BhumiFeaturesHub.recalcEMI()" />
            <div class="tool-grid-2">
              <div>
                <label class="auth-field-label">Interest Rate (%)</label>
                <input type="number" id="emiRateInput" class="tool-number-input" value="8.5" step="0.1" oninput="BhumiFeaturesHub.recalcEMI()" />
              </div>
              <div>
                <label class="auth-field-label">Tenure (Years)</label>
                <input type="number" id="emiYearsInput" class="tool-number-input" value="20" min="1" max="30" oninput="BhumiFeaturesHub.recalcEMI()" />
              </div>
            </div>
            <div class="tool-result-grid" id="emiResultsGrid"></div>
          </div>
        `;
      } else if (tool.id === 'area-rates') {
        interactiveBody = `
          <div class="tool-work-card">
            <div class="tool-card-heading">
              <span>Live Colony Average Rates</span>
              <span class="subpage-badge">Updated 2026</span>
            </div>
            <div class="rate-table-row"><strong>Boring Road</strong><span>2BHK: ₹12k–18k/mo</span></div>
            <div class="rate-table-row"><strong>Kankarbagh</strong><span>2BHK: ₹9k–15k/mo</span></div>
            <div class="rate-table-row"><strong>Bailey Road / Danapur</strong><span>Plot: ₹42L–75L/Kattha</span></div>
            <div class="rate-table-row"><strong>Rajendra Nagar</strong><span>PG/Room: ₹3.5k–6k/mo</span></div>
            <div class="rate-table-row"><strong>Ashiana Digha Road</strong><span>2BHK: ₹8.5k–13k/mo</span></div>
          </div>
        `;
      } else if (tool.id === 'visit-checklist') {
        interactiveBody = `
          <div class="tool-work-card">
            <div class="tool-card-heading">
              <span>Tap to Tick During House Visit</span>
              <span class="subpage-badge" id="checklistScoreBadge">0 / 6 Checked</span>
            </div>
            <label class="checklist-toggle-item"><input type="checkbox" onchange="BhumiFeaturesHub.updateChecklistScore()"> 24x7 Water Supply &amp; Tank Pressure Check</label>
            <label class="checklist-toggle-item"><input type="checkbox" onchange="BhumiFeaturesHub.updateChecklistScore()"> Separate Electricity Sub-Meter &amp; Per Unit Rate</label>
            <label class="checklist-toggle-item"><input type="checkbox" onchange="BhumiFeaturesHub.updateChecklistScore()"> Wall Dampness (Seelan) &amp; Roof Leakage Check</label>
            <label class="checklist-toggle-item"><input type="checkbox" onchange="BhumiFeaturesHub.updateChecklistScore()"> Mobile 5G Network &amp; Broadband Fiber Availability</label>
            <label class="checklist-toggle-item"><input type="checkbox" onchange="BhumiFeaturesHub.updateChecklistScore()"> Bike / Car Parking &amp; Gate Timing Rules</label>
            <label class="checklist-toggle-item"><input type="checkbox" onchange="BhumiFeaturesHub.updateChecklistScore()"> Direct Owner ID &amp; Zero Brokerage Confirmation</label>
          </div>
        `;
      } else {
        interactiveBody = `
          <div class="tool-work-card">
            <div class="tool-card-heading">
              <span>Dedicated Tool Workspace Ready</span>
              <span class="subpage-badge">Batch ${tool.targetBatch} Engine</span>
            </div>
            <p style="font-size:12.5px;color:#56685E;line-height:1.45;margin-bottom:13px;">
              Is tool ka dedicated full-screen page aur SEO route active ho gaya hai. Batch ${tool.targetBatch} mein iske andar complete printable PDF / QR / Live Sensor generator module connect ho jayega.
            </p>
            <button type="button" class="promo-cta-btn full-w" onclick="BhumiFeaturesHub.shareActiveTool()">
              Share Tool Link on WhatsApp
            </button>
          </div>
        `;
      }

      return `
        <div class="tool-hero-banner">
          <span class="tool-hero-badge">${tool.badge} • 100% Free</span>
          <h3>${tool.title}</h3>
          <p>${tool.desc}</p>
        </div>

        ${interactiveBody}

        <div class="tool-seo-guide-box">
          <h4>Why Use Bhumi-Go ${tool.shortName}?</h4>
          <p>
            Bhumi-Go par sabhi property tools bina kisi charge ya registration rukawat ke free mein upalabdh hain. Direct owner listings dekhne ke liye Home tab par jayein ya apni property free mein post karein.
          </p>
        </div>
      `;
    },

    initInteractiveToolWidget(toolId) {
      if (toolId === 'unit-converter') this.recalcLandUnits();
      if (toolId === 'emi-calculator') this.recalcEMI();
    },

    recalcLandUnits() {
      const val = parseFloat(document.getElementById('ucValueInput')?.value) || 0;
      const unit = document.getElementById('ucUnitSelect')?.value || 'kattha';
      const grid = document.getElementById('ucResultsGrid');
      if (!grid) return;

      const toSqFtMap = {
        sqft: 1,
        kattha: 1361.25,
        dhur: 68.0625,
        bigha: 27225,
        gaj: 9,
        decimal: 435.6
      };

      const totalSqFt = val * (toSqFtMap[unit] || 1);
      const fmt = (n) => (n >= 100 ? n.toFixed(1) : n.toFixed(3)).replace(/\.?0+$/, '');

      grid.innerHTML = `
        <div class="tool-result-tile"><div class="tool-result-val">${fmt(totalSqFt)}</div><div class="tool-result-lbl">Square Feet (Sq.Ft)</div></div>
        <div class="tool-result-tile"><div class="tool-result-val">${fmt(totalSqFt / 1361.25)}</div><div class="tool-result-lbl">Kattha (Standard)</div></div>
        <div class="tool-result-tile"><div class="tool-result-val">${fmt(totalSqFt / 68.0625)}</div><div class="tool-result-lbl">Dhur</div></div>
        <div class="tool-result-tile"><div class="tool-result-val">${fmt(totalSqFt / 9)}</div><div class="tool-result-lbl">Square Gaj / Yard</div></div>
        <div class="tool-result-tile"><div class="tool-result-val">${fmt(totalSqFt / 435.6)}</div><div class="tool-result-lbl">Decimal / Dismil</div></div>
        <div class="tool-result-tile"><div class="tool-result-val">${fmt(totalSqFt / 27225)}</div><div class="tool-result-lbl">Bigha</div></div>
      `;
    },

    recalcEMI() {
      const P = parseFloat(document.getElementById('emiLoanRange')?.value) || 2500000;
      const annualRate = parseFloat(document.getElementById('emiRateInput')?.value) || 8.5;
      const years = parseFloat(document.getElementById('emiYearsInput')?.value) || 20;

      const disp = document.getElementById('emiLoanDisplay');
      if (disp) disp.textContent = `₹${(P / 100000).toFixed(1)} Lakh`;

      const r = annualRate / 12 / 100;
      const n = years * 12;
      const emi = r > 0 ? (P * r * Math.pow(1 + r, n)) / (Math.pow(1 + r, n) - 1) : P / n;
      const totalPay = emi * n;
      const stampDutyEst = P * 0.06;

      const grid = document.getElementById('emiResultsGrid');
      if (!grid) return;

      grid.innerHTML = `
        <div class="tool-result-tile"><div class="tool-result-val">₹${Math.round(emi).toLocaleString('en-IN')}</div><div class="tool-result-lbl">Monthly EMI</div></div>
        <div class="tool-result-tile"><div class="tool-result-val">₹${(stampDutyEst / 100000).toFixed(2)} L</div><div class="tool-result-lbl">Est. Registry (~6%)</div></div>
        <div class="tool-result-tile"><div class="tool-result-val">₹${((totalPay - P) / 100000).toFixed(2)} L</div><div class="tool-result-lbl">Total Interest</div></div>
        <div class="tool-result-tile"><div class="tool-result-val">₹${(totalPay / 100000).toFixed(2)} L</div><div class="tool-result-lbl">Total Payable</div></div>
      `;
    },

    updateChecklistScore() {
      const all = document.querySelectorAll('#featureStageBody input[type="checkbox"]');
      const checked = Array.from(all).filter((c) => c.checked).length;
      const badge = document.getElementById('checklistScoreBadge');
      if (badge) badge.textContent = `${checked} / ${all.length} Checked`;
    },

    getCatalog() {
      return FEATURE_CATALOG;
    }
  };

  window.BhumiFeaturesHub = BhumiFeaturesHub;
  document.addEventListener('DOMContentLoaded', () => BhumiFeaturesHub.init());
})(window);
