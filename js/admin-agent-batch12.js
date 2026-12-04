/**
 * ============================================================================
 * BHUMI-GO SEPARATE MASTER ADMIN & FIELD AGENT CONSOLES (BATCH 12 v2.3 — UNCUT)
 * 1. Master Admin Security Gate & Full Platform Console (#stageAdminMount):
 *    - Initializes immediately on load (fixes 5G DOMContentLoaded race condition)
 *    - Requires Google Direct Login + Cloudflare Edge Function (/api/admin-gate)
 *      Passcode Verification with Hard 5-Attempt Lockout
 *    - Zero hardcoded admin email, UID, or passcode in frontend code
 *    - 6 Executive Control Tabs:
 *      (a) Overview: Live KPIs, Category Breakdown, Broker Report Queue & Sitemap Exporter
 *      (b) Listings & Pins: Search, ★ Pin Featured Top, Approve/Suspend & Delete
 *      (c) Users & Bans: Search Google Users & 1-Tap Ban / Unban (Firestore Enforced)
 *      (d) Agents Control: Create, Zone-Assign & Deactivate Separate Field Agents
 *      (e) Ads & Banners: Google AdSense + Custom Local Banners + Home Promo Text Editor
 *      (f) Audit Logs: Immutable Firestore Security Audit Trail
 * 2. Separate Field Agent / Moderator Panel (#stageAgentMount):
 *    - Dedicated UI for Verified Field Agents (agents/{uid}.active == true)
 *    - Scoped Strictly to Field Property Verification, Broker Reports & Site Visit Logs
 *    - Cannot access Master Admin settings, AdSense, User Bans, or Agent Creation
 * ============================================================================
 */

(function (window) {
  'use strict';

  let masterAdminUnlocked = false;
  let adminSessionToken = '';
  let adminSessionProof = '';
  let adminUsernameSignedIn = '';
  let adminGateErrorMsg = '';
  let adminGateLocked = false;
  let adminSetupRequired = false;
  let adminAttemptsLeft = 5;
  let isVerifyingGate = false;

  let activeMasterTab = 'overview';
  let activeAgentTab = 'verify';

  let cloudUsersList = [];
  let cloudAgentsList = [];
  let cloudBrokerReports = [];
  let cloudAuditLogs = [];
  let cloudAllProps = [];
  let cloudAllLeads = [];

  let moderationDoc = {
    pinnedIds: ['BG-101', 'BG-104', 'BG-106'],
    suspendedIds: []
  };

  let monetizationDoc = {
    adsenseClientId: '',
    slots: {
      home_middle: {
        id: 'home_middle',
        label: 'Home Screen (Below Featured Carousel)',
        mode: 'off',
        adsenseSlotId: '',
        bannerTitle: 'Shifting Home? Book Mini-Truck @ ₹699',
        bannerTagline: 'Verified Local Packers & Movers • Fast Delivery',
        bannerCta: 'Book Now',
        bannerUrl: 'https://wa.me/919835412090?text=Hi%2C%20I%20saw%20your%20shifting%20ad%20on%20Bhumi-Go'
      },
      more_hub: {
        id: 'more_hub',
        label: 'More Features Hub (Bottom Slot)',
        mode: 'off',
        adsenseSlotId: '',
        bannerTitle: 'Home Loan @ 8.35% p.a. Instant Approval',
        bannerTagline: 'Zero processing fee for Bhumi-Go plot & flat buyers',
        bannerCta: 'Check EMI',
        bannerUrl: 'https://bhumi-go.pages.dev/#more/tool/emi-calculator'
      },
      detail_bottom: {
        id: 'detail_bottom',
        label: 'Property Detail Page (Bottom Slot)',
        mode: 'off',
        adsenseSlotId: '',
        bannerTitle: 'Modular Kitchen & Interior Starting ₹49,999',
        bannerTagline: 'Free 3D home design visit • Direct Factory Price',
        bannerCta: 'Get Quote',
        bannerUrl: 'https://wa.me/919835076543?text=Hi%2C%20Need%20interior%20quote%20from%20Bhumi-Go'
      }
    },
    promoBanners: {
      beforeTitle: 'List Your Property for Free',
      beforeSub: 'Reach thousands of direct tenants & buyers with 0% brokerage',
      beforeBtn: 'Post a property',
      afterTitle: 'Find Your Next Home',
      afterSub: 'Explore verified direct owner rooms, apartments & plots',
      afterBtn: 'Start your search'
    }
  };

  let listingSearchText = '';
  let listingFilterMode = 'all';
  let userSearchText = '';
  let streamsAttached = false;
  let consoleInitialized = false;

  const BhumiAdminAndAgent = {
    init() {
      if (consoleInitialized) return;
      consoleInitialized = true;
      this.bindRouterStages();
      this.bindAuthEvents();
    },

    bindRouterStages() {
      if (!window.BhumiRouter) return;

      window.BhumiRouter.onOverlayChange((action, overlayName) => {
        if (action !== 'open') return;
        if (overlayName === 'admin') {
          this.renderMasterAdminStage();
        } else if (overlayName === 'agent') {
          this.renderFieldAgentStage();
        }
      });
    },

    bindAuthEvents() {
      if (!window.BhumiCloud) return;

      window.BhumiCloud.onAuthStateChange((user) => {
        if (!user) {
          masterAdminUnlocked = false;
          adminSessionProof = '';
          streamsAttached = false;
          return;
        }

        if (user.isAgent || user.isMasterAdmin) {
          this.attachConsoleFirestoreStreams(user);
        }

        if (window.BhumiRouter && window.BhumiRouter.isOverlayOpen('admin')) {
          this.renderMasterAdminStage();
        }
        if (window.BhumiRouter && window.BhumiRouter.isOverlayOpen('agent')) {
          this.renderFieldAgentStage();
        }
      });
    },

    attachConsoleFirestoreStreams(user) {
      if (streamsAttached) return;
      const db = window.BhumiCloud ? window.BhumiCloud.getDb() : null;
      if (!db || !user) return;
      streamsAttached = true;

      db.collection('properties')
        .limit(150)
        .onSnapshot(
          (snap) => {
            const list = [];
            snap.forEach((doc) => list.push({ id: doc.id, ...doc.data() }));
            cloudAllProps = list;
            this.refreshOpenConsoleUI();
          },
          () => {}
        );

      db.collection('broker_reports')
        .limit(80)
        .onSnapshot(
          (snap) => {
            const list = [];
            snap.forEach((doc) => list.push({ id: doc.id, ...doc.data() }));
            list.sort((a, b) => String(b.createdAt || '').localeCompare(String(a.createdAt || '')));
            cloudBrokerReports = list;
            this.refreshOpenConsoleUI();
          },
          () => {}
        );

      db.collection('users')
        .limit(150)
        .onSnapshot(
          (snap) => {
            const list = [];
            snap.forEach((doc) => list.push({ id: doc.id, ...doc.data() }));
            cloudUsersList = list;
            this.refreshOpenConsoleUI();
          },
          () => {}
        );

      db.collection('platform_config').onSnapshot(
        (snap) => {
          snap.forEach((doc) => {
            if (doc.id === 'moderation') {
              const d = doc.data() || {};
              moderationDoc = {
                pinnedIds: Array.isArray(d.pinnedIds) ? d.pinnedIds : [],
                suspendedIds: Array.isArray(d.suspendedIds) ? d.suspendedIds : []
              };
            } else if (doc.id === 'monetization') {
              const d = doc.data() || {};
              monetizationDoc = {
                adsenseClientId: d.adsenseClientId || '',
                slots: {
                  home_middle: { ...monetizationDoc.slots.home_middle, ...(d.slots?.home_middle || {}) },
                  more_hub: { ...monetizationDoc.slots.more_hub, ...(d.slots?.more_hub || {}) },
                  detail_bottom: { ...monetizationDoc.slots.detail_bottom, ...(d.slots?.detail_bottom || {}) }
                },
                promoBanners: { ...monetizationDoc.promoBanners, ...(d.promoBanners || {}) }
              };
            }
          });
          this.refreshOpenConsoleUI();
        },
        () => {}
      );

      if (user.isMasterAdmin || masterAdminUnlocked) {
        db.collection('agents')
          .limit(50)
          .onSnapshot(
            (snap) => {
              const list = [];
              snap.forEach((doc) => list.push({ id: doc.id, ...doc.data() }));
              cloudAgentsList = list;
              this.refreshOpenConsoleUI();
            },
            () => {}
          );

        db.collection('leads')
          .limit(150)
          .onSnapshot(
            (snap) => {
              const list = [];
              snap.forEach((doc) => list.push({ id: doc.id, ...doc.data() }));
              cloudAllLeads = list;
              this.refreshOpenConsoleUI();
            },
            () => {}
          );

        db.collection('audit_logs')
          .limit(80)
          .onSnapshot(
            (snap) => {
              const list = [];
              snap.forEach((doc) => list.push({ id: doc.id, ...doc.data() }));
              list.sort((a, b) => String(b.timestamp || '').localeCompare(String(a.timestamp || '')));
              cloudAuditLogs = list;
              this.refreshOpenConsoleUI();
            },
            () => {}
          );
      }
    },

    refreshOpenConsoleUI() {
      if (!window.BhumiRouter) return;
      if (window.BhumiRouter.isOverlayOpen('admin') && masterAdminUnlocked) {
        this.renderMasterAdminDashboard();
      }
      if (window.BhumiRouter.isOverlayOpen('agent')) {
        this.renderFieldAgentStage();
      }
    },

    async writeAuditLog(actionType, targetId, details) {
      const user = window.BhumiCloud ? window.BhumiCloud.getUser() : null;
      const db = window.BhumiCloud ? window.BhumiCloud.getDb() : null;
      if (!user || !db) return;

      const logId = `LOG_${Date.now()}_${user.uid.slice(0, 5)}`;
      try {
        await db.collection('audit_logs').doc(logId).set({
          logId,
          actorUid: user.uid,
          actorName: user.name,
          actorRole: masterAdminUnlocked || user.isMasterAdmin ? 'master_admin' : 'agent',
          actionType,
          targetId,
          details,
          timestamp: new Date().toISOString()
        });
      } catch (e) {}
    },

    getCombinedProperties() {
      const map = new Map();
      if (window.BhumiHomeFeed) {
        window.BhumiHomeFeed.getAllProperties().forEach((p) => map.set(p.id, p));
      }
      cloudAllProps.forEach((cp) => map.set(cp.id, cp));
      return Array.from(map.values());
    },

    /* ========================================================================
       PART 1: SEPARATE MASTER ADMIN SECURITY GATE & CONSOLE (#stageAdminMount)
       ======================================================================== */
    renderMasterAdminStage() {
      const mount = document.getElementById('stageAdminMount');
      if (!mount) return;

      const user = window.BhumiCloud ? window.BhumiCloud.getUser() : null;

      if (masterAdminUnlocked) {
        this.renderMasterAdminDashboard();
        return;
      }

      const needsClaim =
        adminSetupRequired ||
        (window.BhumiCloud && typeof window.BhumiCloud.isAdminSetupRequired === 'function' && window.BhumiCloud.isAdminSetupRequired());

      const s = window.BhumiSecurity.sanitize;

      if (needsClaim) {
        mount.innerHTML = `
          <div class="admin-gate-wrapper">
            <div class="admin-gate-shield">🔐</div>
            <h3>First-Run Master Admin Setup</h3>
            <p>
              Server env mein <code>ADMIN_PASSWORD_HASH</code> abhi set nahi hai. Preview ke liye apna password claim karein (server par bcrypt hash me store hoga) ya Settings &rarr; Secrets mein hash add karein.
            </p>

            ${
              adminGateErrorMsg
                ? `<div class="admin-error-alert">${s(adminGateErrorMsg)}</div>`
                : ''
            }

            <form onsubmit="BhumiAdminAndAgent.claimFirstRunAdmin(event)">
              <div class="wiz-field-group" style="text-align: left;">
                <label class="wiz-label" for="claimAdminUsername">Admin Username</label>
                <div class="wiz-input-wrap">
                  <input
                    type="text"
                    id="claimAdminUsername"
                    placeholder="Enter Admin Username"
                    maxlength="40"
                    autocomplete="username"
                    required
                  />
                </div>
              </div>

              <div class="wiz-field-group" style="text-align: left;">
                <label class="wiz-label" for="claimAdminPassword">Set Security Password (min 8 chars)</label>
                <div class="wiz-input-wrap">
                  <input
                    type="password"
                    id="claimAdminPassword"
                    placeholder="Enter your admin password"
                    minlength="8"
                    maxlength="72"
                    autocomplete="new-password"
                    required
                  />
                </div>
              </div>

              <button
                type="submit"
                class="bg-cta-green"
                style="width: 100%; height: 46px; font-size: 13.5px; background: #13221B;"
                ${isVerifyingGate ? 'disabled' : ''}
              >
                ${isVerifyingGate ? 'Hashing Password...' : 'Hash & Claim Admin Access →'}
              </button>
            </form>
          </div>
        `;
        return;
      }

      mount.innerHTML = `
        <div class="admin-gate-wrapper">
          <div class="admin-gate-shield">🛡️</div>
          <h3>Master Admin Security Gate</h3>
          <p>
            Server-side bcrypt hash verification + <strong>5-attempt lockout</strong>. Apna Master Admin Username aur Password darj karein${user ? ' (Google identity verified)' : ''}.
          </p>

          <div class="admin-verified-email-box" style="flex-wrap: wrap; gap: 8px;">
            <div style="min-width: 0; flex: 1 1 180px;">
              <span style="display: block; font-size: 10px; font-weight: 700; color: #52665B;">
                ${user ? 'Google Identity Linked' : 'Server Hash Auth'}
              </span>
              <strong style="font-size: 12.5px; color: #13221B; overflow-wrap: anywhere; word-break: break-word;">
                ${user ? s(user.email) : 'Master Admin Security Gate'}
              </strong>
            </div>
            <span class="bg-zero-pill" style="flex-shrink: 0;">Attempts Left: ${adminAttemptsLeft}/5</span>
          </div>

          ${
            adminGateLocked
              ? `<div class="admin-lockout-banner">
                  🚫 SECURITY LOCKOUT ACTIVE: 5/5 galat attempts ke karan Master Admin Gate 30 minute ke liye lock kar diya gaya hai.
                </div>`
              : ''
          }

          ${
            adminGateErrorMsg && !adminGateLocked
              ? `<div class="admin-error-alert">${s(adminGateErrorMsg)}</div>`
              : ''
          }

          <form onsubmit="BhumiAdminAndAgent.verifyMasterAdminAtEdge(event)">
            <div class="wiz-field-group" style="text-align: left;">
              <label class="wiz-label" for="masterAdminUsernameInput">Master Admin Username</label>
              <div class="wiz-input-wrap">
                <input
                  type="text"
                  id="masterAdminUsernameInput"
                  placeholder="Enter Admin Username"
                  maxlength="64"
                  autocomplete="username"
                  required
                  ${adminGateLocked ? 'disabled' : ''}
                />
              </div>
            </div>

            <div class="wiz-field-group" style="text-align: left;">
              <label class="wiz-label" for="masterAdminEdgePasscode">Master Admin Password</label>
              <div class="wiz-input-wrap">
                <input
                  type="password"
                  id="masterAdminEdgePasscode"
                  placeholder="Enter Security Password"
                  maxlength="72"
                  autocomplete="current-password"
                  required
                  ${adminGateLocked ? 'disabled' : ''}
                />
              </div>
            </div>

            <button
              type="submit"
              id="masterAdminUnlockBtn"
              class="bg-cta-green"
              style="width: 100%; height: 46px; font-size: 13.5px; background: #13221B;"
              ${adminGateLocked || isVerifyingGate ? 'disabled' : ''}
            >
              ${isVerifyingGate ? 'Verifying Credentials...' : 'Verify & Unlock Master Admin →'}
            </button>
          </form>

          ${
            !user && window.BhumiCloud && window.BhumiCloud.isCloudConnected()
              ? `<button
                  type="button"
                  style="margin-top: 10px; width: 100%; height: 40px; border-radius: 9999px; background: #EBF3EE; color: #1B5E3A; font-size: 12.5px; font-weight: 800;"
                  onclick="BhumiCloud.signInWithGoogle(() => BhumiAdminAndAgent.renderMasterAdminStage())"
                >
                  Optional: Link Google Account
                </button>`
              : ''
          }
        </div>
      `;
    },

    async claimFirstRunAdmin(e) {
      e.preventDefault();
      if (isVerifyingGate) return;

      const username = String(document.getElementById('claimAdminUsername')?.value || '').trim();
      const password = String(document.getElementById('claimAdminPassword')?.value || '');
      if (!username || password.length < 8) return;

      isVerifyingGate = true;
      adminGateErrorMsg = '';
      this.renderMasterAdminStage();

      try {
        const res = await fetch('/api/admin-claim', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ username, password })
        });
        const data = await res.json().catch(() => ({}));
        isVerifyingGate = false;

        if (!res.ok || !data.ok) {
          adminGateErrorMsg = data.message || 'Admin setup claim failed.';
          this.renderMasterAdminStage();
          return;
        }

        adminSetupRequired = false;
        adminGateErrorMsg = '';
        window.BhumiRouter.showToast('Password hashed & claimed ✓ Now sign in');
        this.renderMasterAdminStage();
      } catch (err) {
        isVerifyingGate = false;
        adminGateErrorMsg = 'Could not reach server for admin setup.';
        this.renderMasterAdminStage();
      }
    },

    async verifyMasterAdminAtEdge(e) {
      e.preventDefault();
      if (isVerifyingGate || adminGateLocked) return;

      const user = window.BhumiCloud ? window.BhumiCloud.getUser() : null;
      const auth = window.BhumiCloud ? window.BhumiCloud.getAuth() : null;
      const db = window.BhumiCloud ? window.BhumiCloud.getDb() : null;

      const username = String(document.getElementById('masterAdminUsernameInput')?.value || '').trim();
      const passcode = String(document.getElementById('masterAdminEdgePasscode')?.value || '').trim();
      if (!passcode || (!username && !user)) return;

      isVerifyingGate = true;
      this.renderMasterAdminStage();

      try {
        let idToken = '';
        if (auth && auth.currentUser) {
          idToken = await auth.currentUser.getIdToken(true).catch(() => '');
        }

        const res = await fetch('/api/admin-gate', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ username, idToken, passcode })
        });

        const data = await res.json().catch(() => ({}));
        isVerifyingGate = false;

        if (data.setupRequired) {
          adminSetupRequired = true;
          adminGateErrorMsg = data.message || '';
          this.renderMasterAdminStage();
          return;
        }

        if (!res.ok || !data.ok) {
          adminGateLocked = Boolean(data.locked);
          if (typeof data.attemptsLeft === 'number') {
            adminAttemptsLeft = data.attemptsLeft;
          }
          adminGateErrorMsg = data.message || 'Verification failed.';
          this.renderMasterAdminStage();
          return;
        }

        masterAdminUnlocked = true;
        adminSessionToken = data.sessionToken || '';
        adminSessionProof = data.sessionProof || '';
        adminUsernameSignedIn = data.username || username || 'Master Admin';
        adminGateErrorMsg = '';
        adminAttemptsLeft = 5;

        if (db && user) {
          try {
            await db.collection('master_admins').doc(user.uid).set(
              {
                uid: user.uid,
                email: user.email,
                role: 'master_admin',
                lastVerifiedAt: new Date().toISOString()
              },
              { merge: true }
            );
          } catch (err) {}
        }

        if (user) {
          streamsAttached = false;
          this.attachConsoleFirestoreStreams({ ...user, isMasterAdmin: true });
        }
        await this.writeAuditLog('MASTER_ADMIN_UNLOCK', data.uid || adminUsernameSignedIn, 'Verified via Bcrypt Security Gate');

        if (window.BhumiCloud && window.BhumiCloud.isEmailServiceReady() && data.email) {
          window.BhumiCloud.sendTransactionalEmail({
            type: 'admin_alert',
            to: data.email,
            name: adminUsernameSignedIn,
            message: `Master Admin console unlocked at ${new Date().toLocaleString('en-IN')}.`
          }).catch(() => {});
        }

        this.renderMasterAdminDashboard();
        window.BhumiRouter.showToast('🛡️ Master Admin Console Unlocked ✓');
      } catch (err) {
        isVerifyingGate = false;
        adminGateErrorMsg = 'Security gate reachable nahi hai. Server status check karein.';
        this.renderMasterAdminStage();
      }
    },

    async lockMasterAdmin() {
      const token = adminSessionToken;
      masterAdminUnlocked = false;
      adminSessionToken = '';
      adminSessionProof = '';
      adminUsernameSignedIn = '';

      fetch('/api/admin-logout', {
        method: 'POST',
        headers: token ? { Authorization: `Bearer ${token}` } : {}
      }).catch(() => {});

      this.renderMasterAdminStage();
      window.BhumiRouter.showToast('Master Admin Locked 🔒');
    },

    setMasterTab(tabName) {
      activeMasterTab = tabName;
      this.renderMasterAdminDashboard();
    },

    renderMasterAdminDashboard() {
      const mount = document.getElementById('stageAdminMount');
      if (!mount) return;

      const tabs = [
        { id: 'overview', label: 'Overview & SEO' },
        { id: 'listings', label: 'Listings & Pins' },
        { id: 'users', label: 'Users & Bans' },
        { id: 'agents', label: 'Field Agents' },
        { id: 'ads', label: 'Ads & Banners' },
        { id: 'logs', label: 'Audit Logs' }
      ];

      const tabsHTML = `
        <div style="display: flex; align-items: center; justify-content: space-between; gap: 8px; flex-wrap: wrap;">
          <div class="console-tabs-strip" style="flex: 1;">
            ${tabs
              .map(
                (t) => `
                <button
                  type="button"
                  class="console-tab-btn ${activeMasterTab === t.id ? 'active' : ''}"
                  onclick="BhumiAdminAndAgent.setMasterTab('${t.id}')"
                >
                  ${t.label}
                </button>
              `
              )
              .join('')}
          </div>
          <button
            type="button"
            class="console-act-btn danger"
            onclick="BhumiAdminAndAgent.lockMasterAdmin()"
          >
            🔒 Lock Console
          </button>
        </div>
      `;

      let bodyHTML = '';
      if (activeMasterTab === 'overview') bodyHTML = this.buildMasterOverviewHTML();
      else if (activeMasterTab === 'listings') bodyHTML = this.buildMasterListingsHTML();
      else if (activeMasterTab === 'users') bodyHTML = this.buildMasterUsersHTML();
      else if (activeMasterTab === 'agents') bodyHTML = this.buildMasterAgentsHTML();
      else if (activeMasterTab === 'ads') bodyHTML = this.buildMasterAdsHTML();
      else if (activeMasterTab === 'logs') bodyHTML = this.buildMasterAuditLogsHTML();

      mount.innerHTML = `
        <div class="admin-console-shell">
          ${tabsHTML}
          ${bodyHTML}
        </div>
      `;
    },

    /* ------------------------------------------------------------------------
       MASTER TAB 1: EXECUTIVE OVERVIEW, BROKER REPORTS & SITEMAP EXPORTER
       ------------------------------------------------------------------------ */
    buildMasterOverviewHTML() {
      const allProps = this.getCombinedProperties();
      const rentCount = allProps.filter((p) => p.mode === 'rent').length;
      const buyCount = allProps.filter((p) => p.mode === 'buy').length;
      const openReports = cloudBrokerReports.filter((r) => (r.status || 'open') === 'open');
      const activeAgentsCount = cloudAgentsList.filter((a) => a.active === true).length;

      const catSummary = [
        { label: 'Independent Houses / Villas', count: allProps.filter((p) => p.category === 'all').length },
        { label: 'Apartments / Flats', count: allProps.filter((p) => p.category === 'apartment').length },
        { label: 'Rooms / Student PG', count: allProps.filter((p) => p.category === 'room').length },
        { label: 'Residential & Commercial Plots', count: allProps.filter((p) => p.category === 'plot').length },
        { label: 'Commercial Shops & Offices', count: allProps.filter((p) => p.category === 'commercial').length }
      ];
      const totalDenom = Math.max(1, allProps.length);
      const s = window.BhumiSecurity.sanitize;

      const reportsQueueHTML =
        openReports.length === 0
          ? `<div class="bg-empty-box" style="margin: 0; max-width: 100%; padding: 20px;">
              <p style="margin: 0; font-weight: 700; color: #1B5E3A;">✓ Zero Pending Broker / Spam Reports — Platform Clean</p>
            </div>`
          : `<div class="admin-cards-grid">
              ${openReports
                .map(
                  (rep) => `
                  <div class="admin-entity-card is-flagged">
                    <div>
                      <div class="entity-head-line" style="margin-bottom: 6px;">
                        <span class="entity-tag red">⚠️ BROKER / SPAM REPORT</span>
                        <span style="font-size: 10.5px; color: #52665B;">ID: ${s(rep.propertyId)}</span>
                      </div>
                      <h4 style="font-size: 14px; font-weight: 800; margin-bottom: 3px;">${s(rep.propertyTitle || rep.propertyId)}</h4>
                      <p style="font-size: 12px; color: #B91C1C; font-weight: 700; margin-bottom: 3px;">Reason: ${s(rep.reason)}</p>
                      <p style="font-size: 11px; color: #52665B;">Reported by: ${s(rep.reporterName || 'User')}</p>
                    </div>
                    <div class="entity-actions-row">
                      <button
                        type="button"
                        class="console-act-btn danger"
                        onclick="BhumiAdminAndAgent.banOwnerAndSuspendFromReport('${s(rep.id)}', '${s(rep.propertyId)}', '${s(rep.ownerId || '')}')"
                      >
                        🚫 Ban User &amp; Suspend Listing
                      </button>
                      <button
                        type="button"
                        class="console-act-btn"
                        onclick="BhumiAdminAndAgent.resolveReportStatus('${s(rep.id)}', 'dismissed')"
                      >
                        ✓ Dismiss Report
                      </button>
                    </div>
                  </div>
                `
                )
                .join('')}
            </div>`;

      return `
        <div class="admin-kpi-matrix">
          <div class="admin-stat-tile dark-hero">
            <div class="admin-stat-num">${cloudUsersList.length}</div>
            <div class="admin-stat-lbl">Google Verified Users</div>
          </div>
          <div class="admin-stat-tile">
            <div class="admin-stat-num" style="color: #1B5E3A;">${rentCount + buyCount}</div>
            <div class="admin-stat-lbl">Total Properties (${rentCount} Rent / ${buyCount} Sale)</div>
          </div>
          <div class="admin-stat-tile">
            <div class="admin-stat-num" style="color: #1B5E3A;">${cloudAllLeads.length}</div>
            <div class="admin-stat-lbl">Direct Owner Leads</div>
          </div>
          <div class="admin-stat-tile ${openReports.length > 0 ? 'alert-tile' : ''}">
            <div class="admin-stat-num">${openReports.length} / ${activeAgentsCount}</div>
            <div class="admin-stat-lbl">Open Reports / Active Agents</div>
          </div>
        </div>

        <div class="tool-work-card">
          <div class="tool-card-heading">
            <span>Inventory Breakdown by Category</span>
            <span class="bg-zero-pill">${allProps.length} Total</span>
          </div>
          ${catSummary
            .map((c) => {
              const pct = Math.round((c.count / totalDenom) * 100);
              return `
                <div class="cat-bar-item">
                  <div class="cat-bar-top">
                    <span>${c.label}</span>
                    <span>${c.count} (${pct}%)</span>
                  </div>
                  <div class="cat-bar-track">
                    <div class="cat-bar-fill" style="width: ${pct}%;"></div>
                  </div>
                </div>
              `;
            })
            .join('')}
        </div>

        <div class="bg-sec-head" style="margin-bottom: 4px;">
          <h3>Anti-Broker Moderation Queue</h3>
        </div>
        ${reportsQueueHTML}

        <div class="tool-work-card">
          <div class="tool-card-heading">
            <span>Colorful Email Notification Service (Anti-Spam)</span>
            <span class="bg-zero-pill">${window.BhumiCloud && window.BhumiCloud.isEmailServiceReady() ? 'Relay Connected ✓' : 'Configure Webhook'}</span>
          </div>
          <p style="font-size: 12px; color: #52665B; margin-bottom: 11px;">
            Users ko colorful HTML + plain-text welcome, visit pass, aur security alerts bhejne ke liye test email bhejein (Google Apps Script <code>Code.gs</code> se direct Gmail inbox delivery):
          </p>
          <form onsubmit="BhumiAdminAndAgent.sendAdminTestEmail(event)" style="display:flex;flex-wrap:wrap;gap:8px;align-items:center;">
            <input
              type="email"
              id="adminEmailTestRecipient"
              class="tool-number-input"
              style="flex:1;min-width:210px;margin-bottom:0;"
              placeholder="Recipient email (e.g. ritikraj3405328@gmail.com)"
              required
            />
            <select id="adminEmailTestType" class="tool-select" style="width:165px;margin-bottom:0;">
              <option value="welcome">Welcome Card</option>
              <option value="visit_pass">Visit Pass Card</option>
              <option value="owner_lead">Owner Lead Card</option>
              <option value="admin_alert">Security Alert</option>
            </select>
            <button type="submit" class="bg-cta-green" style="height:40px;">
              ✉️ Send Colorful Email
            </button>
          </form>
        </div>

        <div class="tool-work-card">
          <div class="tool-card-heading">
            <span>Google &amp; Bing SEO Sitemap Generator</span>
            <span class="bg-zero-pill">Search Console Ready</span>
          </div>
          <p style="font-size: 12px; color: #52665B; margin-bottom: 11px;">
            Sabhi live property URLs aur 12 free SEO tools ke sath updated <strong>sitemap.xml</strong> export karke Google Search Console aur Bing Webmaster Tools mein submit karein.
          </p>
          <button
            type="button"
            class="bg-cta-green"
            onclick="BhumiAdminAndAgent.exportDynamicSitemapXml()"
          >
            ⬇️ Download Updated sitemap.xml
          </button>
        </div>
      `;
    },

    async sendAdminTestEmail(e) {
      e.preventDefault();
      const to = String(document.getElementById('adminEmailTestRecipient')?.value || '').trim();
      const type = String(document.getElementById('adminEmailTestType')?.value || 'welcome');
      if (!to || !window.BhumiCloud) return;

      window.BhumiRouter.showToast('Sending colorful email...');
      const res = await window.BhumiCloud.sendTransactionalEmail({
        type,
        to,
        name: adminUsernameSignedIn || 'Bhumi-Go Member',
        propertyTitle: 'Modern 3BHK Independent Floor',
        location: 'Boring Road, Patna',
        code: 'BG-PASS-2026'
      });

      if (res && res.ok) {
        window.BhumiRouter.showToast(`✓ Colorful email sent to ${to}!`);
      } else {
        window.BhumiRouter.showToast(res?.error || 'Configure EMAIL_WEBHOOK_URL & EMAIL_WEBHOOK_SECRET in env');
      }
    },

    async banOwnerAndSuspendFromReport(reportId, propId, ownerUid) {
      const db = window.BhumiCloud ? window.BhumiCloud.getDb() : null;
      if (!db) return;

      try {
        if (propId) {
          await db.collection('properties').doc(propId).set({ moderationStatus: 'suspended' }, { merge: true });
          const nextSuspended = Array.from(new Set([...moderationDoc.suspendedIds, propId]));
          await db.collection('platform_config').doc('moderation').set(
            { ...moderationDoc, suspendedIds: nextSuspended },
            { merge: true }
          );
        }
        if (ownerUid && !ownerUid.startsWith('verified_owner_')) {
          await db.collection('users').doc(ownerUid).set({ banned: true }, { merge: true });
        }
        await db.collection('broker_reports').doc(reportId).update({ status: 'banned_and_resolved' });
        await this.writeAuditLog('BAN_FROM_REPORT', propId, `Suspended listing ${propId} & banned owner ${ownerUid}`);
        window.BhumiRouter.showToast('🚫 Broker Banned & Listing Suspended ✓');
      } catch (err) {
        window.BhumiRouter.showToast('Action failed — check Firestore rules');
      }
    },

    async resolveReportStatus(reportId, statusVal) {
      const db = window.BhumiCloud ? window.BhumiCloud.getDb() : null;
      if (!db) return;
      try {
        await db.collection('broker_reports').doc(reportId).update({ status: statusVal });
        await this.writeAuditLog('RESOLVE_REPORT', reportId, `Marked report as ${statusVal}`);
        window.BhumiRouter.showToast('Report Updated ✓');
      } catch (err) {
        window.BhumiRouter.showToast('Update failed');
      }
    },

    exportDynamicSitemapXml() {
      const origin =
        window.location.origin && window.location.origin.startsWith('http')
          ? window.location.origin
          : 'https://bhumi-go.pages.dev';
      const today = new Date().toISOString().split('T')[0];
      const allProps = this.getCombinedProperties();
      const tools = window.BhumiToolsHub ? window.BhumiToolsHub.getCatalog() : [];

      const urls = [
        { loc: `${origin}/`, priority: '1.0', freq: 'daily' },
        { loc: `${origin}/#home`, priority: '0.95', freq: 'daily' },
        { loc: `${origin}/#more`, priority: '0.9', freq: 'weekly' },
        ...tools.map((t) => ({ loc: `${origin}/#more/tool/${t.id}`, priority: '0.85', freq: 'weekly' })),
        ...allProps.map((p) => ({ loc: `${origin}/#home/detail/${p.id}`, priority: '0.85', freq: 'daily' }))
      ];

      const xmlContent =
        `<?xml version="1.0" encoding="UTF-8"?>\n` +
        `<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n` +
        urls
          .map(
            (u) =>
              `  <url>\n    <loc>${u.loc}</loc>\n    <lastmod>${today}</lastmod>\n    <changefreq>${u.freq}</changefreq>\n    <priority>${u.priority}</priority>\n  </url>`
          )
          .join('\n') +
        `\n</urlset>`;

      const blob = new Blob([xmlContent], { type: 'application/xml' });
      const link = document.createElement('a');
      link.href = URL.createObjectURL(blob);
      link.download = 'sitemap.xml';
      link.click();
      window.BhumiRouter.showToast(`sitemap.xml Downloaded (${urls.length} URLs) ✓`);
    },

    /* ------------------------------------------------------------------------
       MASTER TAB 2: LISTING MODERATION & ★ FEATURED PIN CONTROL
       ------------------------------------------------------------------------ */
    buildMasterListingsCardsMarkup() {
      const allProps = this.getCombinedProperties();
      const s = window.BhumiSecurity.sanitize;

      const filtered = allProps.filter((p) => {
        const isPinned = moderationDoc.pinnedIds.includes(p.id) || p.featuredPinned;
        const isSuspended = moderationDoc.suspendedIds.includes(p.id) || p.moderationStatus === 'suspended';

        if (listingFilterMode === 'pinned' && !isPinned) return false;
        if (listingFilterMode === 'suspended' && !isSuspended) return false;
        if (listingFilterMode === 'verified' && !p.fieldVerified) return false;

        if (listingSearchText) {
          const hay = `${p.id} ${p.title} ${p.location} ${p.ownerName}`.toLowerCase();
          if (!hay.includes(listingSearchText)) return false;
        }
        return true;
      });

      if (filtered.length === 0) {
        return '<div class="bg-empty-box" style="grid-column: 1 / -1;"><p>Koi matching listing nahi mili.</p></div>';
      }

      return filtered
        .map((p) => {
          const isPinned = moderationDoc.pinnedIds.includes(p.id) || p.featuredPinned;
          const isSuspended = moderationDoc.suspendedIds.includes(p.id) || p.moderationStatus === 'suspended';

          return `
            <article class="admin-entity-card ${isSuspended ? 'is-flagged' : ''}">
              <div>
                <div class="entity-head-line" style="margin-bottom: 6px;">
                  <div style="display: flex; gap: 5px; flex-wrap: wrap;">
                    <span class="entity-tag">${s(p.id)} • ${s(p.statusLabel)}</span>
                    ${isPinned ? '<span class="entity-tag gold">★ PINNED TOP</span>' : ''}
                    ${p.fieldVerified ? '<span class="entity-tag dark">✓ FIELD VERIFIED</span>' : ''}
                    ${isSuspended ? '<span class="entity-tag red">🚫 SUSPENDED</span>' : ''}
                  </div>
                  <strong style="font-size: 13px; color: #1B5E3A;">${s(p.priceText)}${s(p.priceUnit || '')}</strong>
                </div>

                <h4 style="font-size: 14px; font-weight: 800; margin-bottom: 3px;">${s(p.title)}</h4>
                <p style="font-size: 11.5px; color: #52665B;">
                  📍 ${s(p.location)} • Owner: <strong>${s(p.ownerName)}</strong>
                </p>
              </div>

              <div class="entity-actions-row">
                <button
                  type="button"
                  class="console-act-btn gold"
                  onclick="BhumiAdminAndAgent.toggleFeaturedPinCloud('${s(p.id)}', ${isPinned})"
                >
                  ${isPinned ? '★ Unpin Featured' : '☆ Pin Featured Top'}
                </button>

                <button
                  type="button"
                  class="console-act-btn ${isSuspended ? 'dark' : 'danger'}"
                  onclick="BhumiAdminAndAgent.toggleSuspendListingCloud('${s(p.id)}', ${isSuspended})"
                >
                  ${isSuspended ? '✓ Restore Live' : '🚫 Suspend'}
                </button>

                <button
                  type="button"
                  class="console-act-btn danger"
                  onclick="BhumiAdminAndAgent.deleteListingAsAdmin('${s(p.id)}')"
                >
                  🗑️ Delete
                </button>
              </div>
            </article>
          `;
        })
        .join('');
    },

    buildMasterListingsHTML() {
      const allProps = this.getCombinedProperties();
      const s = window.BhumiSecurity.sanitize;

      return `
        <div class="hub-search-pill">
          <input
            type="text"
            placeholder="Search ID (BG-101), owner name, colony..."
            value="${s(listingSearchText)}"
            oninput="BhumiAdminAndAgent.onMasterListingSearch(this.value)"
          />
        </div>

        <div class="console-tabs-strip">
          <button type="button" class="console-tab-btn ${listingFilterMode === 'all' ? 'active' : ''}" onclick="BhumiAdminAndAgent.setMasterListingFilter('all')">All (${allProps.length})</button>
          <button type="button" class="console-tab-btn ${listingFilterMode === 'pinned' ? 'active' : ''}" onclick="BhumiAdminAndAgent.setMasterListingFilter('pinned')">★ Pinned (${moderationDoc.pinnedIds.length})</button>
          <button type="button" class="console-tab-btn ${listingFilterMode === 'verified' ? 'active' : ''}" onclick="BhumiAdminAndAgent.setMasterListingFilter('verified')">✓ Agent Verified</button>
          <button type="button" class="console-tab-btn ${listingFilterMode === 'suspended' ? 'active' : ''}" onclick="BhumiAdminAndAgent.setMasterListingFilter('suspended')">Suspended</button>
        </div>

        <div id="masterListingsGridMount" class="admin-cards-grid">
          ${this.buildMasterListingsCardsMarkup()}
        </div>
      `;
    },

    onMasterListingSearch(val) {
      listingSearchText = window.BhumiSecurity.sanitizeQuery(val).toLowerCase();
      const grid = document.getElementById('masterListingsGridMount');
      if (grid) {
        grid.innerHTML = this.buildMasterListingsCardsMarkup();
      } else {
        this.renderMasterAdminDashboard();
      }
    },

    setMasterListingFilter(mode) {
      listingFilterMode = mode;
      this.renderMasterAdminDashboard();
    },

    async toggleFeaturedPinCloud(propId, currentlyPinned) {
      const db = window.BhumiCloud ? window.BhumiCloud.getDb() : null;
      if (!db) return;

      const nextPins = currentlyPinned
        ? moderationDoc.pinnedIds.filter((id) => id !== propId)
        : Array.from(new Set([propId, ...moderationDoc.pinnedIds]));

      try {
        await db.collection('platform_config').doc('moderation').set(
          { ...moderationDoc, pinnedIds: nextPins },
          { merge: true }
        );
        await db.collection('properties').doc(propId).set({ featuredPinned: !currentlyPinned }, { merge: true });
        await this.writeAuditLog(
          currentlyPinned ? 'UNPIN_FEATURED' : 'PIN_FEATURED',
          propId,
          `Updated featured pin status for ${propId}`
        );
        window.BhumiRouter.showToast(currentlyPinned ? `${propId} Unpinned` : `★ ${propId} Pinned Top`);
      } catch (err) {
        window.BhumiRouter.showToast('Pin update failed');
      }
    },

    async toggleSuspendListingCloud(propId, currentlySuspended) {
      const db = window.BhumiCloud ? window.BhumiCloud.getDb() : null;
      if (!db) return;

      const nextSuspended = currentlySuspended
        ? moderationDoc.suspendedIds.filter((id) => id !== propId)
        : Array.from(new Set([...moderationDoc.suspendedIds, propId]));

      try {
        await db.collection('platform_config').doc('moderation').set(
          { ...moderationDoc, suspendedIds: nextSuspended },
          { merge: true }
        );
        await db.collection('properties').doc(propId).set(
          { moderationStatus: currentlySuspended ? 'approved' : 'suspended' },
          { merge: true }
        );
        await this.writeAuditLog(
          currentlySuspended ? 'RESTORE_LISTING' : 'SUSPEND_LISTING',
          propId,
          `Changed moderation status for ${propId}`
        );
        window.BhumiRouter.showToast(currentlySuspended ? `✓ ${propId} Restored` : `🚫 ${propId} Suspended`);
      } catch (err) {
        window.BhumiRouter.showToast('Moderation update failed');
      }
    },

    async deleteListingAsAdmin(propId) {
      const db = window.BhumiCloud ? window.BhumiCloud.getDb() : null;
      if (!db) return;
      try {
        await db.collection('properties').doc(propId).delete();
        await this.writeAuditLog('DELETE_LISTING', propId, `Permanently deleted listing ${propId}`);
        window.BhumiRouter.showToast(`🗑️ ${propId} Deleted`);
      } catch (err) {
        window.BhumiRouter.showToast('Delete failed');
      }
    },

    /* ------------------------------------------------------------------------
       MASTER TAB 3: GOOGLE USERS DIRECTORY & 1-TAP BAN / UNBAN ENGINE
       ------------------------------------------------------------------------ */
    buildMasterUsersCardsMarkup() {
      const s = window.BhumiSecurity.sanitize;
      const filtered = cloudUsersList.filter((u) => {
        if (!userSearchText) return true;
        return (
          String(u.name || '').toLowerCase().includes(userSearchText) ||
          String(u.email || '').toLowerCase().includes(userSearchText) ||
          String(u.mobile || '').includes(userSearchText)
        );
      });

      if (filtered.length === 0) {
        return '<div class="bg-empty-box" style="grid-column: 1 / -1;"><p>No registered Google users found yet.</p></div>';
      }

      return filtered
        .map((u) => {
          const isBanned = u.banned === true;
          const isAgent = cloudAgentsList.some((a) => a.uid === u.uid && a.active === true);
          return `
            <article class="admin-entity-card ${isBanned ? 'is-flagged' : ''}">
              <div>
                <div class="entity-head-line" style="margin-bottom: 6px;">
                  <span class="entity-tag ${isBanned ? 'red' : isAgent ? 'dark' : ''}">
                    ${isBanned ? '🚫 BANNED' : isAgent ? '🛡️ FIELD AGENT' : '✓ GOOGLE MEMBER'}
                  </span>
                  <span style="font-size: 10px; color: #7F9287;">UID: ${s(String(u.uid || '').slice(0, 10))}...</span>
                </div>
                <h4 style="font-size: 14.5px; font-weight: 800; margin-bottom: 2px;">${s(u.name)}</h4>
                <p style="font-size: 12px; color: #52665B;">
                  ✉️ ${s(u.email)} ${u.mobile ? `• 📞 +91 ${s(u.mobile)}` : ''}
                </p>
              </div>

              <div class="entity-actions-row">
                <button
                  type="button"
                  class="console-act-btn ${isBanned ? 'dark' : 'danger'}"
                  onclick="BhumiAdminAndAgent.toggleUserBanCloud('${s(u.uid)}', ${isBanned}, '${s(u.name)}')"
                >
                  ${isBanned ? '✓ Unban User' : '🚫 Ban User'}
                </button>
                ${
                  !isAgent && !isBanned
                    ? `<button
                        type="button"
                        class="console-act-btn"
                        onclick="BhumiAdminAndAgent.promoteUserToAgent('${s(u.uid)}', '${s(u.name)}', '${s(u.email)}')"
                      >
                        🛡️ Make Field Agent
                      </button>`
                    : ''
                }
              </div>
            </article>
          `;
        })
        .join('');
    },

    buildMasterUsersHTML() {
      const s = window.BhumiSecurity.sanitize;

      return `
        <div class="hub-search-pill">
          <input
            type="text"
            placeholder="Search Google user name, email or mobile..."
            value="${s(userSearchText)}"
            oninput="BhumiAdminAndAgent.onMasterUserSearch(this.value)"
          />
        </div>

        <div id="masterUsersGridMount" class="admin-cards-grid">
          ${this.buildMasterUsersCardsMarkup()}
        </div>
      `;
    },

    onMasterUserSearch(val) {
      userSearchText = window.BhumiSecurity.sanitizeQuery(val).toLowerCase();
      const grid = document.getElementById('masterUsersGridMount');
      if (grid) {
        grid.innerHTML = this.buildMasterUsersCardsMarkup();
      } else {
        this.renderMasterAdminDashboard();
      }
    },

    async toggleUserBanCloud(targetUid, currentlyBanned, userName) {
      const db = window.BhumiCloud ? window.BhumiCloud.getDb() : null;
      if (!db || !targetUid) return;

      try {
        await db.collection('users').doc(targetUid).update({ banned: !currentlyBanned });
        await this.writeAuditLog(
          currentlyBanned ? 'UNBAN_USER' : 'BAN_USER',
          targetUid,
          `${currentlyBanned ? 'Unbanned' : 'Banned'} user ${userName}`
        );
        window.BhumiRouter.showToast(currentlyBanned ? `✓ ${userName} Unbanned` : `🚫 ${userName} Banned`);
      } catch (err) {
        window.BhumiRouter.showToast('User ban update failed');
      }
    },

    /* ------------------------------------------------------------------------
       MASTER TAB 4: SEPARATE FIELD AGENT / MODERATOR ROLE MANAGER
       ------------------------------------------------------------------------ */
    buildMasterAgentsHTML() {
      const s = window.BhumiSecurity.sanitize;

      return `
        <div class="tool-work-card">
          <div class="tool-card-heading">
            <span>Assign New Field Agent / Moderator</span>
            <span class="bg-zero-pill">Separate Agent Panel</span>
          </div>
          <p style="font-size: 12px; color: #52665B; margin-bottom: 12px;">
            Kisi bhi Google-registered member ko <strong>Field Agent</strong> banayein. Agent ko apna alag <strong>Agent Panel</strong> milega jahan wo ground par properties verify aur broker reports resolve kar sakega (lekin Master Admin settings nahi chhoo payega).
          </p>

          <form onsubmit="BhumiAdminAndAgent.createAgentFromForm(event)">
            <div class="tool-grid-2">
              <div>
                <label class="wiz-label">Select Registered User</label>
                <select id="b12AgentUserPicker" class="tool-select" required>
                  <option value="">-- Choose Google User --</option>
                  ${cloudUsersList
                    .filter((u) => !u.banned)
                    .map(
                      (u) =>
                        `<option value="${s(u.uid)}|${s(u.name)}|${s(u.email)}">${s(u.name)} (${s(u.email)})</option>`
                    )
                    .join('')}
                </select>
              </div>
              <div>
                <label class="wiz-label">Assigned Field Zone / Area</label>
                <input
                  type="text"
                  id="b12AgentZoneInput"
                  class="tool-number-input"
                  placeholder="e.g. Boring Road & Patliputra Zone"
                  maxlength="50"
                  required
                />
              </div>
            </div>

            <button type="submit" class="bg-cta-green" style="height: 42px;">
              🛡️ Activate Field Agent Access →
            </button>
          </form>
        </div>

        <div class="bg-sec-head" style="margin-bottom: 4px;">
          <h3>Active &amp; Deactivated Field Agents (${cloudAgentsList.length})</h3>
        </div>

        <div class="admin-cards-grid">
          ${
            cloudAgentsList.length === 0
              ? '<div class="bg-empty-box" style="grid-column: 1 / -1;"><p>Abhi koi Field Agent assign nahi kiya gaya hai.</p></div>'
              : cloudAgentsList
                  .map((ag) => {
                    const isActive = ag.active === true;
                    return `
                      <article class="admin-entity-card ${isActive ? 'is-verified-agent' : 'is-flagged'}">
                        <div>
                          <div class="entity-head-line" style="margin-bottom: 6px;">
                            <span class="entity-tag ${isActive ? 'dark' : 'red'}">
                              ${isActive ? '🛡️ ACTIVE AGENT' : '⏸️ PAUSED AGENT'}
                            </span>
                            <span style="font-size: 11px; font-weight: 700; color: #1B5E3A;">📍 ${s(ag.zone || 'All Zones')}</span>
                          </div>
                          <h4 style="font-size: 14.5px; font-weight: 800; margin-bottom: 2px;">${s(ag.name)}</h4>
                          <p style="font-size: 12px; color: #52665B;">✉️ ${s(ag.email)}</p>
                        </div>

                        <div class="entity-actions-row">
                          <button
                            type="button"
                            class="console-act-btn ${isActive ? 'gold' : 'dark'}"
                            onclick="BhumiAdminAndAgent.toggleAgentActiveState('${s(ag.uid)}', ${isActive})"
                          >
                            ${isActive ? '⏸️ Pause Agent' : '✓ Re-Activate Agent'}
                          </button>
                          <button
                            type="button"
                            class="console-act-btn danger"
                            onclick="BhumiAdminAndAgent.removeAgentRole('${s(ag.uid)}')"
                          >
                            🗑️ Remove Agent
                          </button>
                        </div>
                      </article>
                    `;
                  })
                  .join('')
          }
        </div>
      `;
    },

    async createAgentFromForm(e) {
      e.preventDefault();
      const rawPick = document.getElementById('b12AgentUserPicker')?.value || '';
      const zone = window.BhumiSecurity.sanitize(
        document.getElementById('b12AgentZoneInput')?.value || 'General Patna Zone'
      );
      const [uid, name, email] = rawPick.split('|');
      if (!uid) {
        window.BhumiRouter.showToast('Kripya pehle user chunein');
        return;
      }
      await this.promoteUserToAgent(uid, name, email, zone);
    },

    async promoteUserToAgent(uid, name, email, zone = 'Central Zone') {
      const db = window.BhumiCloud ? window.BhumiCloud.getDb() : null;
      if (!db || !uid) return;

      try {
        await db.collection('agents').doc(uid).set({
          uid,
          name: window.BhumiSecurity.sanitize(name || 'Field Agent'),
          email: window.BhumiSecurity.sanitize(email || ''),
          zone,
          active: true,
          assignedAt: new Date().toISOString()
        });
        await this.writeAuditLog('ASSIGN_AGENT', uid, `Assigned Field Agent role to ${name} (${zone})`);
        activeMasterTab = 'agents';
        this.renderMasterAdminDashboard();
        window.BhumiRouter.showToast(`🛡️ ${name} is now a Field Agent!`);
      } catch (err) {
        window.BhumiRouter.showToast('Agent assignment failed');
      }
    },

    async toggleAgentActiveState(uid, currentlyActive) {
      const db = window.BhumiCloud ? window.BhumiCloud.getDb() : null;
      if (!db || !uid) return;
      try {
        await db.collection('agents').doc(uid).update({ active: !currentlyActive });
        await this.writeAuditLog(
          currentlyActive ? 'PAUSE_AGENT' : 'ACTIVATE_AGENT',
          uid,
          'Toggled agent active status'
        );
        window.BhumiRouter.showToast('Agent Status Updated ✓');
      } catch (err) {
        window.BhumiRouter.showToast('Update failed');
      }
    },

    async removeAgentRole(uid) {
      const db = window.BhumiCloud ? window.BhumiCloud.getDb() : null;
      if (!db || !uid) return;
      try {
        await db.collection('agents').doc(uid).delete();
        await this.writeAuditLog('REMOVE_AGENT', uid, 'Removed Field Agent role');
        window.BhumiRouter.showToast('Agent Role Removed');
      } catch (err) {
        window.BhumiRouter.showToast('Remove failed');
      }
    },

    /* ------------------------------------------------------------------------
       MASTER TAB 5: GOOGLE ADSENSE, CUSTOM BANNERS & HOME PROMO EDITOR
       ------------------------------------------------------------------------ */
    buildMasterAdsHTML() {
      const s = window.BhumiSecurity.sanitize;
      const pb = monetizationDoc.promoBanners;

      const slotsMarkup = Object.values(monetizationDoc.slots)
        .map((slot) => {
          const isLive = slot.mode !== 'off';
          return `
            <div class="ad-slot-editor-box ${isLive ? 'slot-live' : ''}">
              <div class="entity-head-line">
                <strong style="font-size: 13.5px; color: #13221B;">${slot.label}</strong>
                <span class="entity-tag ${isLive ? '' : 'red'}">
                  ${slot.mode === 'off' ? 'OFF' : slot.mode === 'adsense' ? 'GOOGLE ADSENSE' : 'LOCAL BANNER'}
                </span>
              </div>

              <div class="ad-mode-triad">
                <button type="button" class="ad-mode-opt ${slot.mode === 'off' ? 'active' : ''}" onclick="BhumiAdminAndAgent.setAdSlotMode('${slot.id}', 'off')">
                  Off (Hidden)
                </button>
                <button type="button" class="ad-mode-opt ${slot.mode === 'adsense' ? 'active' : ''}" onclick="BhumiAdminAndAgent.setAdSlotMode('${slot.id}', 'adsense')">
                  Google AdSense
                </button>
                <button type="button" class="ad-mode-opt ${slot.mode === 'custom' ? 'active' : ''}" onclick="BhumiAdminAndAgent.setAdSlotMode('${slot.id}', 'custom')">
                  Custom Banner
                </button>
              </div>

              ${
                slot.mode === 'adsense'
                  ? `
                  <div class="wiz-field-group" style="margin-bottom: 0;">
                    <label class="wiz-label">AdSense Ad Unit Slot ID (Digits Only)</label>
                    <input
                      type="text"
                      class="tool-number-input"
                      placeholder="e.g. 9876543210"
                      value="${s(slot.adsenseSlotId)}"
                      oninput="BhumiAdminAndAgent.updateAdSlotField('${slot.id}', 'adsenseSlotId', this.value)"
                    />
                  </div>
                `
                  : slot.mode === 'custom'
                  ? `
                  <div class="tool-grid-2">
                    <div>
                      <label class="wiz-label">Banner Headline</label>
                      <input type="text" class="tool-number-input" value="${s(slot.bannerTitle)}" oninput="BhumiAdminAndAgent.updateAdSlotField('${slot.id}', 'bannerTitle', this.value)" />
                    </div>
                    <div>
                      <label class="wiz-label">CTA Button Label</label>
                      <input type="text" class="tool-number-input" value="${s(slot.bannerCta)}" oninput="BhumiAdminAndAgent.updateAdSlotField('${slot.id}', 'bannerCta', this.value)" />
                    </div>
                  </div>
                  <div class="tool-grid-2" style="margin-bottom: 0;">
                    <div>
                      <label class="wiz-label">Offer Subtitle</label>
                      <input type="text" class="tool-number-input" value="${s(slot.bannerTagline)}" oninput="BhumiAdminAndAgent.updateAdSlotField('${slot.id}', 'bannerTagline', this.value)" />
                    </div>
                    <div>
                      <label class="wiz-label">Target HTTPS / WhatsApp Link</label>
                      <input type="url" class="tool-number-input" value="${s(slot.bannerUrl)}" oninput="BhumiAdminAndAgent.updateAdSlotField('${slot.id}', 'bannerUrl', this.value)" />
                    </div>
                  </div>
                `
                  : ''
              }
            </div>
          `;
        })
        .join('');

      return `
        <div class="tool-work-card">
          <div class="tool-card-heading">
            <span>Google AdSense Publisher ID</span>
            <span class="bg-zero-pill">Cloud Synced</span>
          </div>
          <div class="wiz-field-group" style="margin-bottom: 0;">
            <label class="wiz-label">AdSense Client ID (ca-pub-...)</label>
            <input
              type="text"
              class="tool-number-input"
              placeholder="ca-pub-XXXXXXXXXXXXXXXX"
              value="${s(monetizationDoc.adsenseClientId)}"
              oninput="BhumiAdminAndAgent.updateAdsensePublisher(this.value)"
            />
          </div>
        </div>

        ${slotsMarkup}

        <div class="tool-work-card">
          <div class="tool-card-heading">
            <span>Home Screen Promo Banner Editor</span>
            <span class="bg-zero-pill">No-Code Live Edit</span>
          </div>

          <div class="tool-grid-2">
            <div>
              <label class="wiz-label">Before Login Headline</label>
              <input type="text" class="tool-number-input" value="${s(pb.beforeTitle)}" oninput="BhumiAdminAndAgent.updatePromoText('beforeTitle', this.value)" />
            </div>
            <div>
              <label class="wiz-label">Before Login CTA</label>
              <input type="text" class="tool-number-input" value="${s(pb.beforeBtn)}" oninput="BhumiAdminAndAgent.updatePromoText('beforeBtn', this.value)" />
            </div>
          </div>

          <div class="tool-grid-2">
            <div>
              <label class="wiz-label">After Login Headline</label>
              <input type="text" class="tool-number-input" value="${s(pb.afterTitle)}" oninput="BhumiAdminAndAgent.updatePromoText('afterTitle', this.value)" />
            </div>
            <div>
              <label class="wiz-label">After Login CTA</label>
              <input type="text" class="tool-number-input" value="${s(pb.afterBtn)}" oninput="BhumiAdminAndAgent.updatePromoText('afterBtn', this.value)" />
            </div>
          </div>

          <button
            type="button"
            class="bg-cta-green"
            style="width: 100%; height: 44px; font-size: 13.5px;"
            onclick="BhumiAdminAndAgent.publishMonetizationToFirestore()"
          >
            ✓ Publish All Ads &amp; Home Banners to Cloud
          </button>
        </div>
      `;
    },

    setAdSlotMode(slotId, mode) {
      if (!monetizationDoc.slots[slotId]) return;
      monetizationDoc.slots[slotId].mode = mode;
      this.renderMasterAdminDashboard();
    },

    updateAdSlotField(slotId, key, val) {
      if (!monetizationDoc.slots[slotId]) return;
      monetizationDoc.slots[slotId][key] = val;
    },

    updateAdsensePublisher(val) {
      monetizationDoc.adsenseClientId = val.trim();
    },

    updatePromoText(key, val) {
      monetizationDoc.promoBanners[key] = val;
    },

    async publishMonetizationToFirestore() {
      const db = window.BhumiCloud ? window.BhumiCloud.getDb() : null;
      if (!db) return;

      try {
        await db.collection('platform_config').doc('monetization').set(
          {
            ...monetizationDoc,
            updatedAt: new Date().toISOString()
          },
          { merge: true }
        );
        await this.writeAuditLog('UPDATE_MONETIZATION', 'platform_config', 'Published AdSense, Banners & Home Promo');
        window.BhumiRouter.showToast('All Ads & Home Banners Published Live ✓');
      } catch (err) {
        window.BhumiRouter.showToast('Publish failed — check Master Admin permissions');
      }
    },

    /* ------------------------------------------------------------------------
       MASTER TAB 6: IMMUTABLE SECURITY AUDIT LOGS
       ------------------------------------------------------------------------ */
    buildMasterAuditLogsHTML() {
      const s = window.BhumiSecurity.sanitize;
      if (cloudAuditLogs.length === 0) {
        return `
          <div class="bg-empty-box">
            <p>Abhi tak koi admin ya agent action record nahi hua hai.</p>
          </div>
        `;
      }

      return `
        <div class="admin-cards-grid">
          ${cloudAuditLogs
            .map(
              (lg) => `
              <div class="admin-entity-card" style="padding: 12px 14px;">
                <div>
                  <div class="entity-head-line" style="margin-bottom: 4px;">
                    <span class="entity-tag ${lg.actorRole === 'master_admin' ? 'dark' : ''}">
                      ${s(lg.actionType)}
                    </span>
                    <span style="font-size: 10px; color: #7F9287;">
                      ${lg.timestamp ? new Date(lg.timestamp).toLocaleString('en-IN') : ''}
                    </span>
                  </div>
                  <div style="font-size: 12.5px; font-weight: 800; color: #13221B;">
                    Actor: ${s(lg.actorName)} (${s(lg.actorRole)}) • Target: ${s(lg.targetId)}
                  </div>
                  <div style="font-size: 11.5px; color: #52665B; margin-top: 2px;">
                    ${s(lg.details)}
                  </div>
                </div>
              </div>
            `
            )
            .join('')}
        </div>
      `;
    },

    /* ========================================================================
       PART 2: SEPARATE FIELD AGENT / MODERATOR PANEL (#stageAgentMount)
       Scoped strictly to Field Property Verification, Broker Reports & Visits
       ======================================================================== */
    setAgentTab(tabName) {
      activeAgentTab = tabName;
      this.renderFieldAgentStage();
    },

    renderFieldAgentStage() {
      const mount = document.getElementById('stageAgentMount');
      if (!mount) return;

      const user = window.BhumiCloud ? window.BhumiCloud.getUser() : null;
      if (!user || (!user.isAgent && !user.isMasterAdmin)) {
        mount.innerHTML = `
          <div class="admin-gate-wrapper">
            <div class="admin-gate-shield">🛡️</div>
            <h3>Field Agent Access Required</h3>
            <p>
              Yeh panel sirf Master Admin dwara assign kiye gaye verified <strong>Field Agents</strong> ke liye hai. Apne Google account se login karein.
            </p>
            <button
              type="button"
              class="bg-cta-green"
              style="width: 100%; height: 44px;"
              onclick="BhumiCloud.openGoogleLoginSheet(() => BhumiAdminAndAgent.renderFieldAgentStage())"
            >
              Verify Agent Google Account →
            </button>
          </div>
        `;
        return;
      }

      const agentRecord = cloudAgentsList.find((a) => a.uid === user.uid);
      const assignedZone = agentRecord?.zone || 'Assigned Field Zone';
      const s = window.BhumiSecurity.sanitize;

      const allProps = this.getCombinedProperties();
      const unverifiedCount = allProps.filter((p) => !p.fieldVerified).length;
      const openReports = cloudBrokerReports.filter((r) => (r.status || 'open') === 'open');

      mount.innerHTML = `
        <div class="agent-console-shell">
          <div class="tool-hero-banner" style="display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 10px;">
            <div>
              <span class="tool-hero-badge">FIELD AGENT CONSOLE • ${s(assignedZone)}</span>
              <h3>Welcome, ${s(user.name)}</h3>
              <p>Aapke paas ground property verification aur broker report moderation ka adhikaar hai.</p>
            </div>
            <div style="display: flex; gap: 8px;">
              <span class="bg-zero-pill">${unverifiedCount} Pending Verify</span>
              <span class="bg-zero-pill">${openReports.length} Open Reports</span>
            </div>
          </div>

          <div class="console-tabs-strip">
            <button
              type="button"
              class="console-tab-btn ${activeAgentTab === 'verify' ? 'active' : ''}"
              onclick="BhumiAdminAndAgent.setAgentTab('verify')"
            >
              ✓ Property Verification (${allProps.length})
            </button>
            <button
              type="button"
              class="console-tab-btn ${activeAgentTab === 'reports' ? 'active' : ''}"
              onclick="BhumiAdminAndAgent.setAgentTab('reports')"
            >
              ⚠️ Broker Reports (${openReports.length})
            </button>
            <button
              type="button"
              class="console-tab-btn ${activeAgentTab === 'visits' ? 'active' : ''}"
              onclick="BhumiAdminAndAgent.setAgentTab('visits')"
            >
              📋 Field Inspection Guide
            </button>
          </div>

          ${
            activeAgentTab === 'verify'
              ? this.buildAgentVerificationTabHTML(allProps)
              : activeAgentTab === 'reports'
              ? this.buildAgentReportsTabHTML(openReports)
              : this.buildAgentFieldGuideHTML()
          }
        </div>
      `;
    },

    buildAgentVerificationTabHTML(allProps) {
      const s = window.BhumiSecurity.sanitize;
      return `
        <div class="admin-cards-grid">
          ${allProps
            .map((p) => {
              const isVerified = Boolean(p.fieldVerified);
              return `
                <article class="admin-entity-card ${isVerified ? 'is-verified-agent' : ''}">
                  <div>
                    <div class="entity-head-line" style="margin-bottom: 6px;">
                      <span class="entity-tag ${isVerified ? 'dark' : 'gold'}">
                        ${isVerified ? `✓ VERIFIED BY ${s(p.verifiedByAgent || 'AGENT')}` : '⏳ PENDING FIELD CHECK'}
                      </span>
                      <strong style="font-size: 13px; color: #1B5E3A;">${s(p.priceText)}${s(p.priceUnit || '')}</strong>
                    </div>

                    <h4 style="font-size: 14px; font-weight: 800; margin-bottom: 3px;">
                      ${s(p.id)} — ${s(p.title)}
                    </h4>
                    <p style="font-size: 11.5px; color: #52665B;">
                      📍 ${s(p.location)} • Owner: <strong>${s(p.ownerName)}</strong>
                    </p>
                  </div>

                  <div class="entity-actions-row">
                    <button
                      type="button"
                      class="console-act-btn dark"
                      onclick="BhumiAdminAndAgent.markPropertyFieldVerified('${s(p.id)}')"
                    >
                      ${isVerified ? '✓ Re-Confirm Verified' : '✓ Mark Field Verified'}
                    </button>

                    <button
                      type="button"
                      class="console-act-btn"
                      onclick="BhumiHomeFeed.openPropertyDetail('${s(p.id)}')"
                    >
                      View Listing →
                    </button>

                    <button
                      type="button"
                      class="console-act-btn danger"
                      onclick="BhumiAdminAndAgent.agentFlagFakeListing('${s(p.id)}')"
                    >
                      🚫 Flag / Suspend Fake
                    </button>
                  </div>
                </article>
              `;
            })
            .join('')}
        </div>
      `;
    },

    async markPropertyFieldVerified(propId) {
      const user = window.BhumiCloud ? window.BhumiCloud.getUser() : null;
      const db = window.BhumiCloud ? window.BhumiCloud.getDb() : null;
      if (!user || !db) return;

      try {
        await db.collection('properties').doc(propId).set(
          {
            fieldVerified: true,
            verifiedByAgent: user.name,
            verifiedAt: new Date().toISOString(),
            moderationStatus: 'approved'
          },
          { merge: true }
        );
        await this.writeAuditLog('AGENT_VERIFY_PROPERTY', propId, `Field Agent ${user.name} verified ${propId}`);
        window.BhumiRouter.showToast(`✓ ${propId} Marked Field Verified!`);
      } catch (err) {
        window.BhumiRouter.showToast('Verification update failed');
      }
    },

    async agentFlagFakeListing(propId) {
      const user = window.BhumiCloud ? window.BhumiCloud.getUser() : null;
      const db = window.BhumiCloud ? window.BhumiCloud.getDb() : null;
      if (!user || !db) return;

      try {
        await db.collection('properties').doc(propId).set(
          {
            moderationStatus: 'suspended',
            suspendedByAgent: user.name
          },
          { merge: true }
        );
        await this.writeAuditLog('AGENT_SUSPEND_FAKE', propId, `Agent ${user.name} suspended suspicious listing`);
        window.BhumiRouter.showToast(`🚫 ${propId} Suspended for Review`);
      } catch (err) {
        window.BhumiRouter.showToast('Action failed');
      }
    },

    buildAgentReportsTabHTML(openReports) {
      const s = window.BhumiSecurity.sanitize;
      if (openReports.length === 0) {
        return `
          <div class="bg-empty-box">
            <h3 style="font-size: 16px; font-weight: 800; margin-bottom: 5px;">Zero Open Broker Reports</h3>
            <p style="font-size: 12.5px; color: #52665B;">Aapke zone mein koi pending spam ya broker complaint nahi hai.</p>
          </div>
        `;
      }

      return `
        <div class="admin-cards-grid">
          ${openReports
            .map(
              (rep) => `
              <div class="admin-entity-card is-flagged">
                <div>
                  <div class="entity-head-line" style="margin-bottom: 6px;">
                    <span class="entity-tag red">⚠️ BROKER REPORT</span>
                    <span style="font-size: 11px; color: #52665B;">Property: ${s(rep.propertyId)}</span>
                  </div>
                  <h4 style="font-size: 14px; font-weight: 800; margin-bottom: 3px;">${s(rep.propertyTitle || rep.propertyId)}</h4>
                  <p style="font-size: 12px; color: #B91C1C; font-weight: 700;">Reason: ${s(rep.reason)}</p>
                </div>
                <div class="entity-actions-row">
                  <button
                    type="button"
                    class="console-act-btn danger"
                    onclick="BhumiAdminAndAgent.agentFlagFakeListing('${s(rep.propertyId)}'); BhumiAdminAndAgent.resolveReportStatus('${s(rep.id)}', 'suspended_by_agent');"
                  >
                    🚫 Suspend Listing
                  </button>
                  <button
                    type="button"
                    class="console-act-btn"
                    onclick="BhumiAdminAndAgent.resolveReportStatus('${s(rep.id)}', 'verified_genuine')"
                  >
                    ✓ Mark Genuine Owner
                  </button>
                </div>
              </div>
            `
            )
            .join('')}
        </div>
      `;
    },

    buildAgentFieldGuideHTML() {
      return `
        <div class="tool-work-card">
          <div class="tool-card-heading">
            <span>Field Agent Standard Operating Protocol (SOP)</span>
            <span class="bg-zero-pill">Zero-Brokerage Policy</span>
          </div>
          <ol class="legal-clause-ol" style="margin-bottom: 0;">
            <li><strong>Direct Owner Check:</strong> Call karke confirm karein ki listing dalne wala vyakti khud makan/plot malik hai ya unka parivar sadasya, koi commission agent nahi.</li>
            <li><strong>Rent &amp; Deposit Match:</strong> App par likha gaya kiraya, security deposit aur sub-meter rate ground reality se match hona chahiye.</li>
            <li><strong>Location &amp; Road Width:</strong> Plots ke case mein front road width aur colony landmark verify karne ke baad hi <em>Mark Field Verified</em> dabayein.</li>
          </ol>
        </div>
      `;
    }
  };

  window.BhumiAdminAndAgent = BhumiAdminAndAgent;
  BhumiAdminAndAgent.init();
})(window);
