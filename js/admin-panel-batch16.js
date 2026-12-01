/**
 * ============================================================================
 * BHUMI-GO BATCH 16 — MASTER ADMIN PANEL (PART 1)
 * - Secure PIN + Math CAPTCHA Gate (Default PIN: 2026, Customizable)
 * - Executive KPI Dashboard (Users, Landlords, Rent, Buy, Leads, Broker Reports)
 * - Listing Moderation: ★ Featured Pin Control, Suspend/Approve & Delete
 * - User & Landlord Directory: 1-Tap Ban / Unban Mobile Numbers
 * - Broker & Spam Report Queue + Timestamped Admin Audit Logs
 * - Mount Point (window.BhumiAdminModules.ads) ready for Batch 17 AdSense/Banners
 * ============================================================================
 */

(function (window) {
  'use strict';

  const ADMIN_STATE_KEY = 'bhumigo_master_admin_state_v1';
  const ADMIN_SESSION_KEY = 'bhumigo_admin_unlocked_session';

  window.BhumiAdminModules = window.BhumiAdminModules || {};

  let adminConfig = {
    pin: '2026',
    pinnedIds: ['BG-101', 'BG-104'], // Admin-pinned Featured properties
    hiddenIds: [], // Admin-suspended properties
    bannedMobiles: [], // Banned broker/spammer phone numbers
    dismissedReports: []
  };

  let isAdminStageOpen = false;
  let activeAdminTab = 'overview'; // 'overview' | 'listings' | 'users' | 'ads' | 'logs'
  let listingModFilter = 'all';
  let listingModSearch = '';
  let userSearchQuery = '';
  let adminCaptcha = null;

  const BhumiMasterAdmin = {
    init() {
      this.loadAdminConfig();
      this.hookIntoAppAndSecurity();
      this.bindBrowserHistory();
      this.checkInitialAdminURL();
    },

    loadAdminConfig() {
      try {
        const raw = JSON.parse(localStorage.getItem(ADMIN_STATE_KEY) || 'null');
        if (raw && typeof raw === 'object') {
          adminConfig = {
            pin: raw.pin || '2026',
            pinnedIds: Array.isArray(raw.pinnedIds) ? raw.pinnedIds : ['BG-101', 'BG-104'],
            hiddenIds: Array.isArray(raw.hiddenIds) ? raw.hiddenIds : [],
            bannedMobiles: Array.isArray(raw.bannedMobiles) ? raw.bannedMobiles : [],
            dismissedReports: Array.isArray(raw.dismissedReports) ? raw.dismissedReports : []
          };
        }
      } catch (e) {}
    },

    saveAdminConfig() {
      try {
        localStorage.setItem(ADMIN_STATE_KEY, JSON.stringify(adminConfig));
      } catch (e) {}
    },

    isUnlocked() {
      return sessionStorage.getItem(ADMIN_SESSION_KEY) === 'true';
    },

    getAdminConfig() {
      return adminConfig;
    },

    /**
     * Connects Admin Moderation, Featured Pins & User Bans across the Entire App
     */
    hookIntoAppAndSecurity() {
      // 1. Filter out admin-hidden listings & banned-owner listings from public search + sort Featured Pins first
      if (window.BhumiFilterEngine) {
        const origEval = window.BhumiFilterEngine.evaluateProperties.bind(window.BhumiFilterEngine);
        window.BhumiFilterEngine.evaluateProperties = (criteria) => {
          const results = origEval(criteria);
          const visible = results.filter((prop) => {
            if (adminConfig.hiddenIds.includes(prop.id)) return false;
            if (prop.ownerMobile && adminConfig.bannedMobiles.includes(prop.ownerMobile)) return false;
            return true;
          });

          // Prioritize Admin Featured Pinned listings at the top when using default sort
          if (!criteria.sortBy || criteria.sortBy === 'featured') {
            return [...visible].sort((a, b) => {
              const aPin = adminConfig.pinnedIds.includes(a.id) ? 1 : 0;
              const bPin = adminConfig.pinnedIds.includes(b.id) ? 1 : 0;
              return bPin - aPin;
            });
          }
          return visible;
        };
      }

      // 2. Block Banned Mobile Numbers during Login / Signup (Batch 2)
      if (window.BhumiAuth) {
        const origAuthSubmit = window.BhumiAuth.handleAuthSubmit.bind(window.BhumiAuth);
        window.BhumiAuth.handleAuthSubmit = (e) => {
          const rawMobile = (document.getElementById('authMobileNumber')?.value || '').replace(/\D/g, '');
          if (rawMobile && adminConfig.bannedMobiles.includes(rawMobile)) {
            e.preventDefault();
            window.BhumiAuth.showAuthError('Yeh mobile number policy violation / broker activity ke karan Admin dwara block kiya gaya hai.');
            return;
          }
          origAuthSubmit(e);
        };

        // 3. Inject "Master Admin Console" entry button into Profile Tab
        const origRenderProfile = window.BhumiAuth.renderProfileTab.bind(window.BhumiAuth);
        window.BhumiAuth.renderProfileTab = () => {
          origRenderProfile();
          const container = document.getElementById('profileViewContainer');
          if (container && !document.getElementById('openMasterAdminProfileBtn')) {
            const btn = document.createElement('button');
            btn.type = 'button';
            btn.id = 'openMasterAdminProfileBtn';
            btn.className = 'admin-profile-entry-btn';
            btn.innerHTML = '🛡️ Master Admin Console (Owner Control)';
            btn.onclick = () => this.openAdmin();
            container.appendChild(btn);
          }
        };

        window.BhumiAuth.renderProfileTab();
      }

      if (window.BhumiApp) {
        window.BhumiApp.renderListings();
      }
    },

    /* ======================================================================
       OPEN / CLOSE / PIN AUTHENTICATION
       ====================================================================== */
    openAdmin(fromHistory = false) {
      const stage = document.getElementById('masterAdminStage');
      if (!stage) return;

      isAdminStageOpen = true;
      stage.classList.add('open');
      stage.setAttribute('aria-hidden', 'false');

      if (this.isUnlocked()) {
        this.renderUnlockedConsole();
      } else {
        this.renderPinLockScreen();
      }

      if (!fromHistory) {
        try {
          window.history.pushState({ bhumiMasterAdmin: true }, 'Master Admin — Bhumi-Go', '?admin=1');
        } catch (e) {}
      }
    },

    closeAdmin(fromPopState = false) {
      const stage = document.getElementById('masterAdminStage');
      if (stage) {
        stage.classList.remove('open');
        stage.setAttribute('aria-hidden', 'true');
      }
      isAdminStageOpen = false;

      if (!fromPopState && window.location.search.includes('admin=')) {
        try {
          window.history.pushState({}, 'Bhumi-Go', window.location.pathname);
        } catch (e) {}
      }
    },

    lockAdminSession() {
      sessionStorage.removeItem(ADMIN_SESSION_KEY);
      window.BhumiSecurity.logAdminAction('master_admin', 'LOCK_CONSOLE', 'session', 'Admin locked console');
      this.renderPinLockScreen();
      window.BhumiApp.showToast('Admin Console Locked 🔒');
    },

    renderPinLockScreen() {
      const navStrip = document.getElementById('adminNavStrip');
      const lockBtn = document.getElementById('adminLockBtn');
      const body = document.getElementById('masterAdminBody');
      if (navStrip) navStrip.classList.add('hidden');
      if (lockBtn) lockBtn.classList.add('hidden');
      if (!body) return;

      adminCaptcha = window.BhumiSecurity.generateMathCaptcha();

      body.innerHTML = `
        <div class="admin-pin-lock-card">
          <div class="admin-crown-circle">🛡️</div>
          <h3>Master Admin Authentication</h3>
          <p>Sirf Bhumi-Go Administrator ke liye. PIN aur Security Check darj karein (Default PIN: <strong>2026</strong>).</p>

          <div id="adminPinError" class="auth-error-banner hidden"></div>

          <form onsubmit="BhumiMasterAdmin.verifyAdminPin(event)">
            <div class="auth-form-group" style="text-align:left;">
              <label class="auth-field-label" for="adminPinInput">Master Admin PIN</label>
              <div class="auth-input-box">
                <input
                  type="password"
                  id="adminPinInput"
                  class="auth-text-input"
                  placeholder="Enter 4-6 digit PIN"
                  inputmode="numeric"
                  maxlength="8"
                  required
                />
              </div>
            </div>

            <div class="auth-form-group" style="text-align:left;">
              <label class="auth-field-label" for="adminCaptchaInput">Security Captcha</label>
              <div class="captcha-security-row">
                <div class="captcha-question-pill">${adminCaptcha.question}</div>
                <div class="auth-input-box" style="flex:1;">
                  <input type="number" id="adminCaptchaInput" class="auth-text-input" placeholder="Answer" required />
                </div>
              </div>
            </div>

            <button type="submit" class="promo-cta-btn full-w">
              Unlock Master Admin Panel →
            </button>
          </form>
        </div>
      `;
    },

    verifyAdminPin(e) {
      e.preventDefault();
      if (!window.BhumiSecurity.checkRateLimit('admin_pin_try', 5, 30000)) {
        this.showPinError('Bahut zyada galat PIN attempts. 30 second baad try karein.');
        return;
      }

      const enteredPin = (document.getElementById('adminPinInput')?.value || '').trim();
      const capAns = (document.getElementById('adminCaptchaInput')?.value || '').trim();

      if (!adminCaptcha || capAns !== adminCaptcha.answer) {
        this.showPinError('Security math answer galat hai.');
        return;
      }

      if (enteredPin !== adminConfig.pin) {
        window.BhumiSecurity.logAdminAction('unknown', 'FAILED_PIN_ATTEMPT', 'auth', 'Invalid admin PIN entered');
        this.showPinError('Galat Master Admin PIN! Dobara check karein.');
        return;
      }

      sessionStorage.setItem(ADMIN_SESSION_KEY, 'true');
      window.BhumiSecurity.logAdminAction('master_admin', 'UNLOCK_CONSOLE', 'auth', 'Master Admin authenticated');
      this.renderUnlockedConsole();
      window.BhumiApp.showToast('Master Admin Unlocked ✓');
    },

    showPinError(msg) {
      const box = document.getElementById('adminPinError');
      if (!box) return;
      box.textContent = msg;
      box.classList.remove('hidden');
    },

    /* ======================================================================
       UNLOCKED ADMIN CONSOLE ROUTER
       ====================================================================== */
    renderUnlockedConsole() {
      const navStrip = document.getElementById('adminNavStrip');
      const lockBtn = document.getElementById('adminLockBtn');
      if (navStrip) navStrip.classList.remove('hidden');
      if (lockBtn) lockBtn.classList.remove('hidden');

      document.querySelectorAll('.admin-tab-pill').forEach((pill) => {
        pill.classList.toggle('active', pill.dataset.admintab === activeAdminTab);
      });

      const body = document.getElementById('masterAdminBody');
      if (!body) return;
      body.scrollTop = 0;

      if (activeAdminTab === 'overview') this.renderOverviewTab(body);
      else if (activeAdminTab === 'listings') this.renderListingsTab(body);
      else if (activeAdminTab === 'users') this.renderUsersTab(body);
      else if (activeAdminTab === 'ads') this.renderAdsTab(body);
      else if (activeAdminTab === 'logs') this.renderAuditLogsTab(body);
    },

    switchAdminTab(tabName, btnEl) {
      activeAdminTab = tabName;
      document.querySelectorAll('.admin-tab-pill').forEach((p) => p.classList.remove('active'));
      if (btnEl) btnEl.classList.add('active');
      this.renderUnlockedConsole();
    },

    /* ======================================================================
       DATA AGGREGATORS (ALL LISTINGS, USERS, LEADS & REPORTS)
       ====================================================================== */
    getAllSystemProperties() {
      if (window.BhumiFilterEngine && typeof window.BhumiFilterEngine.getAllUnifiedProperties === 'function') {
        return window.BhumiFilterEngine.getAllUnifiedProperties();
      }
      return [];
    },

    getAllSystemUsers() {
      const userMap = new Map();

      // 1. Current logged-in user
      const curUser = window.BhumiAuth ? window.BhumiAuth.getCurrentUser() : null;
      if (curUser && curUser.mobile) {
        userMap.set(curUser.mobile, {
          name: curUser.name,
          mobile: curUser.mobile,
          role: curUser.role === 'owner' ? 'Landlord' : 'Member (Seeker + Owner)',
          listingsCount: 0
        });
      }

      // 2. All Property Owners
      this.getAllSystemProperties().forEach((p) => {
        if (!p.ownerMobile) return;
        const existing = userMap.get(p.ownerMobile) || {
          name: p.ownerName || 'Property Owner',
          mobile: p.ownerMobile,
          role: 'Landlord / Owner',
          listingsCount: 0
        };
        existing.listingsCount += 1;
        userMap.set(p.ownerMobile, existing);
      });

      // 3. Lead Seekers
      try {
        const leads = JSON.parse(localStorage.getItem('bhumigo_leads_v1') || '[]');
        leads.forEach((ld) => {
          if (ld.seekerMobile && !userMap.has(ld.seekerMobile)) {
            userMap.set(ld.seekerMobile, {
              name: ld.seekerName || 'Tenant / Buyer',
              mobile: ld.seekerMobile,
              role: 'Seeker (Rent / Buy)',
              listingsCount: 0
            });
          }
        });
      } catch (e) {}

      return Array.from(userMap.values());
    },

    getPendingBrokerReports() {
      try {
        const raw = JSON.parse(localStorage.getItem('bhumigo_broker_reports_v1') || '[]');
        return raw.filter((r) => !adminConfig.dismissedReports.includes(`${r.propertyId}_${r.reportedAt}`));
      } catch (e) {
        return [];
      }
    },

    /* ======================================================================
       TAB 1: EXECUTIVE OVERVIEW ANALYTICS & BROKER REPORT QUEUE
       ====================================================================== */
    renderOverviewTab(body) {
      const allProps = this.getAllSystemProperties();
      const allUsers = this.getAllSystemUsers();
      const landlordsCount = allUsers.filter((u) => u.listingsCount > 0).length;
      const rentLive = allProps.filter((p) => p.mode === 'rent' && !adminConfig.hiddenIds.includes(p.id)).length;
      const buyLive = allProps.filter((p) => p.mode === 'buy' && !adminConfig.hiddenIds.includes(p.id)).length;
      const leads = JSON.parse(localStorage.getItem('bhumigo_leads_v1') || '[]');
      const reports = this.getPendingBrokerReports();

      const catCounts = {
        Houses: allProps.filter((p) => p.category === 'all').length,
        Apartments: allProps.filter((p) => p.category === 'apartment').length,
        'Rooms / PG': allProps.filter((p) => p.category === 'room').length,
        'Plots / Land': allProps.filter((p) => p.category === 'plot').length,
        Commercial: allProps.filter((p) => p.category === 'commercial').length
      };
      const totalP = Math.max(1, allProps.length);

      const reportsHTML =
        reports.length === 0
          ? `<div class="empty-state-card" style="padding:18px;">
              <p style="margin:0;">✓ Zero Pending Broker Reports — Platform Clean</p>
            </div>`
          : reports
              .map((rep) => {
                const prop = allProps.find((p) => p.id === rep.propertyId);
                const key = `${rep.propertyId}_${rep.reportedAt}`;
                return `
                  <div class="admin-item-card suspended">
                    <div class="admin-card-head">
                      <span class="admin-badge red">⚠️ BROKER REPORT</span>
                      <span style="font-size:10.5px;color:#6B7280;">ID: ${rep.propertyId}</span>
                    </div>
                    <div class="admin-card-title">${prop ? window.BhumiSecurity.sanitize(prop.title) : `Property ${rep.propertyId}`}</div>
                    <div class="admin-card-meta">
                      Owner: ${prop ? window.BhumiSecurity.sanitize(prop.ownerName) : 'Unknown'} (${prop?.ownerMobile || 'N/A'})
                    </div>
                    <div class="admin-btn-row">
                      <button type="button" class="adm-btn danger" onclick="BhumiMasterAdmin.banFromReport('${rep.propertyId}', '${prop?.ownerMobile || ''}', '${key}')">
                        Ban &amp; Hide Listing
                      </button>
                      <button type="button" class="adm-btn" onclick="BhumiMasterAdmin.dismissReport('${key}')">
                        Dismiss Report
                      </button>
                    </div>
                  </div>
                `;
              })
              .join('');

      body.innerHTML = `
        <div class="admin-kpi-grid-6">
          <div class="admin-kpi-box accent">
            <div class="ak-num">${allUsers.length}</div>
            <div class="ak-lbl">Registered Users</div>
          </div>
          <div class="admin-kpi-box">
            <div class="ak-num" style="color:#1B5E3A;">${landlordsCount}</div>
            <div class="ak-lbl">Active Landlords</div>
          </div>
          <div class="admin-kpi-box">
            <div class="ak-num">${rentLive}</div>
            <div class="ak-lbl">Live Rent Listings</div>
          </div>
          <div class="admin-kpi-box">
            <div class="ak-num">${buyLive}</div>
            <div class="ak-lbl">Live Buy / Plots</div>
          </div>
          <div class="admin-kpi-box">
            <div class="ak-num" style="color:#1B5E3A;">${leads.length}</div>
            <div class="ak-lbl">Calls &amp; Leads</div>
          </div>
          <div class="admin-kpi-box ${reports.length > 0 ? 'warn' : ''}">
            <div class="ak-num">${reports.length}</div>
            <div class="ak-lbl">Broker Reports</div>
          </div>
        </div>

        <!-- Category Distribution -->
        <div class="tool-work-card">
          <div class="tool-card-heading">
            <span>Inventory Breakdown by Category</span>
            <span class="subpage-badge">${allProps.length} Total</span>
          </div>
          ${Object.entries(catCounts)
            .map(([label, cnt]) => {
              const pct = Math.round((cnt / totalP) * 100);
              return `
                <div class="cat-dist-row">
                  <div class="cat-dist-head"><span>${label}</span><span>${cnt} (${pct}%)</span></div>
                  <div class="cat-dist-track"><div class="cat-dist-fill" style="width:${pct}%;"></div></div>
                </div>
              `;
            })
            .join('')}
        </div>

        <!-- Anti-Broker Moderation Queue -->
        <div class="section-header-row" style="margin-top:6px;">
          <h3 class="section-heading">Anti-Broker Moderation Queue</h3>
        </div>
        ${reportsHTML}

        <!-- Change Admin PIN Box -->
        <div class="tool-work-card" style="margin-top:12px;">
          <div class="tool-card-heading"><span>Security: Update Master Admin PIN</span></div>
          <form style="display:flex;gap:8px;" onsubmit="BhumiMasterAdmin.updateAdminPin(event)">
            <input type="password" id="newAdminPinField" class="tool-number-input" placeholder="New 4-6 digit PIN" inputmode="numeric" maxlength="8" required />
            <button type="submit" class="promo-cta-btn" style="height:42px;white-space:nowrap;">Save PIN</button>
          </form>
        </div>
      `;
    },

    banFromReport(propId, mobile, reportKey) {
      if (propId && !adminConfig.hiddenIds.includes(propId)) {
        adminConfig.hiddenIds.push(propId);
      }
      if (mobile && !adminConfig.bannedMobiles.includes(mobile)) {
        adminConfig.bannedMobiles.push(mobile);
      }
      if (!adminConfig.dismissedReports.includes(reportKey)) {
        adminConfig.dismissedReports.push(reportKey);
      }
      this.saveAdminConfig();
      window.BhumiSecurity.logAdminAction('master_admin', 'BAN_BROKER_REPORT', propId, `Banned mobile ${mobile}`);
      if (window.BhumiApp) window.BhumiApp.renderListings();
      this.renderUnlockedConsole();
      window.BhumiApp.showToast('Broker Banned & Listing Hidden ✓');
    },

    dismissReport(reportKey) {
      if (!adminConfig.dismissedReports.includes(reportKey)) {
        adminConfig.dismissedReports.push(reportKey);
      }
      this.saveAdminConfig();
      window.BhumiSecurity.logAdminAction('master_admin', 'DISMISS_REPORT', reportKey, 'Dismissed broker flag');
      this.renderUnlockedConsole();
      window.BhumiApp.showToast('Report Dismissed');
    },

    updateAdminPin(e) {
      e.preventDefault();
      const val = (document.getElementById('newAdminPinField')?.value || '').trim();
      if (!/^\d{4,8}$/.test(val)) {
        window.BhumiApp.showToast('PIN 4 se 8 ankon ka hona chahiye');
        return;
      }
      adminConfig.pin = val;
      this.saveAdminConfig();
      window.BhumiSecurity.logAdminAction('master_admin', 'UPDATE_PIN', 'security', 'Admin PIN updated');
      window.BhumiApp.showToast('Master Admin PIN Updated ✓');
    },

    /* ======================================================================
       TAB 2: LISTING MODERATION & ★ FEATURED PIN CONTROL
       ====================================================================== */
    renderListingsTab(body) {
      const allProps = this.getAllSystemProperties();
      const s = window.BhumiSecurity.sanitize;

      const filtered = allProps.filter((p) => {
        const isPinned = adminConfig.pinnedIds.includes(p.id);
        const isHidden = adminConfig.hiddenIds.includes(p.id);

        if (listingModFilter === 'pinned' && !isPinned) return false;
        if (listingModFilter === 'hidden' && !isHidden) return false;
        if (listingModFilter === 'rent' && p.mode !== 'rent') return false;
        if (listingModFilter === 'buy' && p.mode !== 'buy') return false;

        if (listingModSearch) {
          const hay = `${p.id} ${p.title} ${p.location} ${p.ownerName}`.toLowerCase();
          if (!hay.includes(listingModSearch)) return false;
        }
        return true;
      });

      body.innerHTML = `
        <div class="hub-search-box" style="margin-bottom:10px;">
          <input
            type="text"
            placeholder="Search ID (BG-101), owner name, colony..."
            value="${s(listingModSearch)}"
            oninput="BhumiMasterAdmin.setListingSearch(this.value)"
          />
        </div>

        <div class="hub-filter-strip" style="margin-bottom:12px;">
          <button type="button" class="hub-cat-pill ${listingModFilter === 'all' ? 'active' : ''}" onclick="BhumiMasterAdmin.setListingFilter('all')">All (${allProps.length})</button>
          <button type="button" class="hub-cat-pill ${listingModFilter === 'pinned' ? 'active' : ''}" onclick="BhumiMasterAdmin.setListingFilter('pinned')">★ Pinned (${adminConfig.pinnedIds.length})</button>
          <button type="button" class="hub-cat-pill ${listingModFilter === 'hidden' ? 'active' : ''}" onclick="BhumiMasterAdmin.setListingFilter('hidden')">Suspended (${adminConfig.hiddenIds.length})</button>
          <button type="button" class="hub-cat-pill ${listingModFilter === 'rent' ? 'active' : ''}" onclick="BhumiMasterAdmin.setListingFilter('rent')">Rent</button>
          <button type="button" class="hub-cat-pill ${listingModFilter === 'buy' ? 'active' : ''}" onclick="BhumiMasterAdmin.setListingFilter('buy')">Buy</button>
        </div>

        ${filtered
          .map((p) => {
            const isPinned = adminConfig.pinnedIds.includes(p.id);
            const isHidden = adminConfig.hiddenIds.includes(p.id);
            const isCustom = p.id.startsWith('BG-2') || p.id.startsWith('BG-3') || p.id.startsWith('BG-4') || p.id.startsWith('BG-5') || p.id.startsWith('BG-6') || p.id.startsWith('BG-7') || p.id.startsWith('BG-8') || p.id.startsWith('BG-9');

            return `
              <div class="admin-item-card ${isHidden ? 'suspended' : ''}">
                <div class="admin-card-head">
                  <div style="display:flex;gap:5px;flex-wrap:wrap;">
                    <span class="admin-badge">${p.id} • ${p.statusLabel}</span>
                    ${isPinned ? '<span class="admin-badge gold">★ FEATURED PINNED</span>' : ''}
                    ${isHidden ? '<span class="admin-badge red">● SUSPENDED</span>' : ''}
                  </div>
                  <strong style="font-size:12.5px;color:#1B5E3A;">${p.priceText}${p.priceUnit}</strong>
                </div>

                <div class="admin-card-title">${s(p.title)}</div>
                <div class="admin-card-meta">
                  📍 ${s(p.location)} • Owner: <strong>${s(p.ownerName)}</strong> (${p.ownerMobile || 'Verified'})
                </div>

                <div class="admin-btn-row">
                  <button type="button" class="adm-btn gold" onclick="BhumiMasterAdmin.toggleFeaturedPin('${p.id}')">
                    ${isPinned ? '★ Unpin Featured' : '☆ Pin Featured Top'}
                  </button>
                  <button type="button" class="adm-btn ${isHidden ? 'dark' : 'danger'}" onclick="BhumiMasterAdmin.toggleHideListing('${p.id}')">
                    ${isHidden ? '✓ Approve / Restore' : '🚫 Hide / Suspend'}
                  </button>
                  ${
                    isCustom
                      ? `<button type="button" class="adm-btn danger" onclick="BhumiMasterAdmin.deleteCustomListing('${p.id}')">🗑️ Delete</button>`
                      : ''
                  }
                </div>
              </div>
            `;
          })
          .join('')}
      `;
    },

    setListingSearch(val) {
      listingModSearch = window.BhumiSecurity.sanitizeQuery(val).toLowerCase();
      const body = document.getElementById('masterAdminBody');
      if (body) this.renderListingsTab(body);
    },

    setListingFilter(f) {
      listingModFilter = f;
      const body = document.getElementById('masterAdminBody');
      if (body) this.renderListingsTab(body);
    },

    toggleFeaturedPin(id) {
      const idx = adminConfig.pinnedIds.indexOf(id);
      if (idx === -1) {
        adminConfig.pinnedIds.unshift(id);
        window.BhumiSecurity.logAdminAction('master_admin', 'PIN_FEATURED', id, 'Pinned to Featured Top');
        window.BhumiApp.showToast(`★ ${id} Pinned to Featured Top`);
      } else {
        adminConfig.pinnedIds.splice(idx, 1);
        window.BhumiSecurity.logAdminAction('master_admin', 'UNPIN_FEATURED', id, 'Removed from Featured Top');
        window.BhumiApp.showToast(`${id} Unpinned`);
      }
      this.saveAdminConfig();
      if (window.BhumiApp) window.BhumiApp.renderListings();
      const body = document.getElementById('masterAdminBody');
      if (body) this.renderListingsTab(body);
    },

    toggleHideListing(id) {
      const idx = adminConfig.hiddenIds.indexOf(id);
      if (idx === -1) {
        adminConfig.hiddenIds.push(id);
        window.BhumiSecurity.logAdminAction('master_admin', 'SUSPEND_LISTING', id, 'Hidden from public feed');
        window.BhumiApp.showToast(`🚫 ${id} Hidden from Public App`);
      } else {
        adminConfig.hiddenIds.splice(idx, 1);
        window.BhumiSecurity.logAdminAction('master_admin', 'RESTORE_LISTING', id, 'Restored to public feed');
        window.BhumiApp.showToast(`✓ ${id} Restored Live`);
      }
      this.saveAdminConfig();
      if (window.BhumiApp) window.BhumiApp.renderListings();
      const body = document.getElementById('masterAdminBody');
      if (body) this.renderListingsTab(body);
    },

    deleteCustomListing(id) {
      if (!window.BhumiPostWizard) return;
      const updated = window.BhumiPostWizard.getUserListings().filter((p) => p.id !== id);
      window.BhumiPostWizard.saveUserListings(updated);
      window.BhumiSecurity.logAdminAction('master_admin', 'DELETE_LISTING', id, 'Permanently deleted listing');
      if (window.BhumiApp) window.BhumiApp.renderListings();
      const body = document.getElementById('masterAdminBody');
      if (body) this.renderListingsTab(body);
      window.BhumiApp.showToast(`🗑️ ${id} Deleted`);
    },

    /* ======================================================================
       TAB 3: USER & LANDLORD DIRECTORY + BAN / UNBAN ENGINE
       ====================================================================== */
    renderUsersTab(body) {
      const users = this.getAllSystemUsers();
      const s = window.BhumiSecurity.sanitize;

      const filtered = users.filter((u) => {
        if (!userSearchQuery) return true;
        return u.name.toLowerCase().includes(userSearchQuery) || u.mobile.includes(userSearchQuery);
      });

      body.innerHTML = `
        <div class="hub-search-box" style="margin-bottom:12px;">
          <input
            type="text"
            placeholder="Search user name or 10-digit mobile..."
            value="${s(userSearchQuery)}"
            oninput="BhumiMasterAdmin.setUserSearch(this.value)"
          />
        </div>

        ${filtered
          .map((u) => {
            const isBanned = adminConfig.bannedMobiles.includes(u.mobile);
            return `
              <div class="admin-item-card ${isBanned ? 'suspended' : ''}">
                <div class="admin-card-head">
                  <span class="admin-badge ${isBanned ? 'red' : ''}">
                    ${isBanned ? '🚫 BANNED' : `✓ ${s(u.role)}`}
                  </span>
                  <span style="font-size:11px;font-weight:700;color:#56685E;">${u.listingsCount} Listings</span>
                </div>
                <div class="admin-card-title">${s(u.name)}</div>
                <div class="admin-card-meta">📞 +91 ${s(u.mobile)}</div>
                <div class="admin-btn-row">
                  <button type="button" class="adm-btn ${isBanned ? 'dark' : 'danger'}" onclick="BhumiMasterAdmin.toggleBanMobile('${u.mobile}', '${s(u.name)}')">
                    ${isBanned ? '✓ Unban Number' : '🚫 Ban Number'}
                  </button>
                  <a href="tel:+91${u.mobile}" class="adm-btn" style="display:inline-flex;align-items:center;text-decoration:none;">
                    📞 Call User
                  </a>
                </div>
              </div>
            `;
          })
          .join('')}
      `;
    },

    setUserSearch(val) {
      userSearchQuery = window.BhumiSecurity.sanitizeQuery(val).toLowerCase();
      const body = document.getElementById('masterAdminBody');
      if (body) this.renderUsersTab(body);
    },

    toggleBanMobile(mobile, name) {
      const idx = adminConfig.bannedMobiles.indexOf(mobile);
      if (idx === -1) {
        adminConfig.bannedMobiles.push(mobile);
        window.BhumiSecurity.logAdminAction('master_admin', 'BAN_USER', mobile, `Banned ${name}`);
        window.BhumiApp.showToast(`🚫 +91 ${mobile} Banned`);
      } else {
        adminConfig.bannedMobiles.splice(idx, 1);
        window.BhumiSecurity.logAdminAction('master_admin', 'UNBAN_USER', mobile, `Unbanned ${name}`);
        window.BhumiApp.showToast(`✓ +91 ${mobile} Unbanned`);
      }
      this.saveAdminConfig();
      if (window.BhumiApp) window.BhumiApp.renderListings();
      const body = document.getElementById('masterAdminBody');
      if (body) this.renderUsersTab(body);
    },

    /* ======================================================================
       TAB 4: ADS & BANNERS ENGINE MOUNT POINT (POPULATED IN BATCH 17)
       ====================================================================== */
    renderAdsTab(body) {
      body.innerHTML = `<div id="adminAdsEngineMount"></div>`;
      const mount = document.getElementById('adminAdsEngineMount');
      if (typeof window.BhumiAdminModules.ads === 'function') {
        window.BhumiAdminModules.ads(mount);
      } else {
        mount.innerHTML = `
          <div class="tool-work-card">
            <div class="tool-card-heading">
              <span>Google AdSense &amp; Local Banner Engine</span>
              <span class="subpage-badge">Next: Batch 17</span>
            </div>
            <p style="font-size:12.5px;color:#56685E;line-height:1.45;">
              Batch 17 mein yahan se aap Home Screen, Search Feed, More Features Hub aur Property Detail pages par Google AdSense scripts aur Local Business Banner Ads ko 1-click ON/OFF kar payenge.
            </p>
          </div>
        `;
      }
    },

    /* ======================================================================
       TAB 5: ADMIN SECURITY AUDIT LOGS
       ====================================================================== */
    renderAuditLogsTab(body) {
      const logs = JSON.parse(localStorage.getItem('bhumigo_admin_logs') || '[]');
      const s = window.BhumiSecurity.sanitize;

      body.innerHTML = `
        <div class="section-header-row">
          <h3 class="section-heading">Security Audit Trail (${logs.length})</h3>
          <button type="button" class="adv-reset-link" onclick="BhumiMasterAdmin.clearAuditLogs()">Clear Logs</button>
        </div>

        ${
          logs.length === 0
            ? '<div class="empty-state-card"><p>No admin actions recorded yet.</p></div>'
            : logs
                .map(
                  (lg) => `
                <div class="admin-item-card" style="padding:10px 12px;">
                  <div class="admin-card-head" style="margin-bottom:3px;">
                    <span class="admin-badge">${s(lg.actionType)}</span>
                    <span style="font-size:10px;color:#6B7280;">${new Date(lg.timestamp).toLocaleString('en-IN')}</span>
                  </div>
                  <div style="font-size:12px;font-weight:700;color:#13221B;">Target: ${s(lg.targetId)}</div>
                  <div style="font-size:11px;color:#56685E;">${s(lg.details)}</div>
                </div>
              `
                )
                .join('')
        }
      `;
    },

    clearAuditLogs() {
      localStorage.removeItem('bhumigo_admin_logs');
      const body = document.getElementById('masterAdminBody');
      if (body) this.renderAuditLogsTab(body);
      window.BhumiApp.showToast('Audit Logs Cleared');
    },

    bindBrowserHistory() {
      window.addEventListener('popstate', (event) => {
        if (event.state && event.state.bhumiMasterAdmin) {
          this.openAdmin(true);
        } else if (isAdminStageOpen) {
          this.closeAdmin(true);
        }
      });
    },

    checkInitialAdminURL() {
      const params = new URLSearchParams(window.location.search);
      if (params.get('admin') === '1' || params.get('admin') === 'true') {
        setTimeout(() => this.openAdmin(true), 100);
      }
    }
  };

  window.BhumiMasterAdmin = BhumiMasterAdmin;
  document.addEventListener('DOMContentLoaded', () => BhumiMasterAdmin.init());
})(window);
