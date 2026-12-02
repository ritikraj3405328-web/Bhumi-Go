/**
 * ============================================================================
 * BHUMI-GO LANDLORD COMMAND CENTER, 15-DAY EXPIRY & SAVED/COMPARE HUB (BATCH 6 — UNCUT)
 * - Renders inside #listingsViewMount (Tab 2: "My Listings & Saved")
 * - Fixes 0ms Session Hint & 5G DOMContentLoaded Race Condition (Never stalls at 0)
 * - Real-Time Firestore Cloud Streams:
 *   1. Owner's Properties (properties where ownerId == user.uid, including expired/rented)
 *   2. Owner's Incoming Tenant/Buyer Leads (leads where ownerId == user.uid)
 *   3. User's Saved Favorites (users/{uid}.savedIds)
 * - 15-Day Auto-Expiry & Freshness Engine (1-Tap Re-Verify for 15 Days)
 * - Mark Rented/Sold Toggle, Edit Wizard Launch, Gate QR Shortcut & Anti-IDOR Delete
 * - Full-Screen 60fps Side-by-Side Property Comparison Matrix (#stageCompareMount)
 *   with Automatic Best-Value Winner Highlights & WhatsApp Summary Share
 * ============================================================================
 */

(function (window) {
  'use strict';

  const EXPIRY_DAYS = 15;
  const MS_PER_DAY = 24 * 60 * 60 * 1000;

  let activeHubTab = 'mylistings'; // 'mylistings' | 'saved' | 'leads'
  let landlordStatusFilter = 'all'; // 'all' | 'active' | 'closed' | 'expired'
  let savedModeFilter = 'all'; // 'all' | 'rent' | 'buy'

  let ownerCloudProperties = [];
  let ownerCloudLeads = [];
  let unsubOwnerProps = null;
  let unsubOwnerLeads = null;
  let currentBoundUid = null;
  let retryStreamTimer = null;
  let hubInitialized = false;

  const BhumiLandlordHub = {
    init() {
      if (hubInitialized) return;
      hubInitialized = true;
      this.hookIntoHomeFeedCompare();
      this.bindRouterAndAuth();
      this.renderHub();
    },

    /* ========================================================================
       1. CONNECT COMPARE BAR & AUTH / TAB LIFECYCLE
       ======================================================================== */
    hookIntoHomeFeedCompare() {
      if (window.BhumiHomeFeed) {
        window.BhumiHomeFeed.launchComparePreview = () => {
          this.openCompareStage();
        };
      }
    },

    bindRouterAndAuth() {
      if (window.BhumiRouter) {
        window.BhumiRouter.onTabChange((tabName) => {
          if (tabName === 'listings') {
            const u = window.BhumiCloud ? window.BhumiCloud.getUser() : null;
            if (u) this.attachOwnerFirestoreStreams(u.uid);
            this.renderHub();
          }
        });

        window.BhumiRouter.onOverlayChange((action, overlayName, payload) => {
          if (overlayName === 'compare' && action === 'open') {
            this.renderCompareMatrix(payload && payload.ids ? payload.ids : null);
          }
        });
      }

      document.querySelectorAll('[data-nav="listings"]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const u = window.BhumiCloud ? window.BhumiCloud.getUser() : null;
          if (u) this.attachOwnerFirestoreStreams(u.uid);
          this.renderHub();
        });
      });

      if (window.BhumiCloud) {
        window.BhumiCloud.onAuthStateChange((user) => {
          if (!user) {
            this.detachFirestoreStreams();
            ownerCloudProperties = [];
            ownerCloudLeads = [];
            currentBoundUid = null;
            activeHubTab = 'saved';
            this.renderHub();
            return;
          }

          if (currentBoundUid !== user.uid) {
            currentBoundUid = user.uid;
            activeHubTab = 'mylistings';
          }
          this.attachOwnerFirestoreStreams(user.uid);
          this.renderHub();
        });

        const existingUser = window.BhumiCloud.getUser();
        if (existingUser) {
          currentBoundUid = existingUser.uid;
          this.attachOwnerFirestoreStreams(existingUser.uid);
        }
      }
    },

    detachFirestoreStreams() {
      clearTimeout(retryStreamTimer);
      if (typeof unsubOwnerProps === 'function') {
        unsubOwnerProps();
        unsubOwnerProps = null;
      }
      if (typeof unsubOwnerLeads === 'function') {
        unsubOwnerLeads();
        unsubOwnerLeads = null;
      }
    },

    attachOwnerFirestoreStreams(uid) {
      if (!uid) return;
      const db = window.BhumiCloud ? window.BhumiCloud.getDb() : null;

      // Wait until Firestore SDK is ready before attaching snapshot listeners
      if (!db) {
        clearTimeout(retryStreamTimer);
        retryStreamTimer = setTimeout(() => this.attachOwnerFirestoreStreams(uid), 350);
        return;
      }

      if (currentBoundUid === uid && unsubOwnerProps && unsubOwnerLeads) {
        return;
      }

      this.detachFirestoreStreams();
      currentBoundUid = uid;

      // 1. Real-time stream of ALL properties owned by this user
      unsubOwnerProps = db
        .collection('properties')
        .where('ownerId', '==', uid)
        .onSnapshot(
          (snapshot) => {
            const list = [];
            snapshot.forEach((doc) => {
              list.push({ id: doc.id, ...doc.data() });
            });
            list.sort((a, b) => String(b.createdAt || '').localeCompare(String(a.createdAt || '')));
            ownerCloudProperties = list;
            if (window.BhumiRouter && window.BhumiRouter.getActiveTab() === 'listings') {
              this.renderHub();
            }
          },
          (err) => {
            if (window.BhumiDiagnostics) {
              window.BhumiDiagnostics.record(
                'MY_LISTINGS_STREAM',
                err && err.message ? err.message : 'Owner listings fetch error',
                err && err.code ? `Code: ${err.code}` : '',
                'js/landlord-saved-batch6.js'
              );
            }
          }
        );

      // 2. Real-time stream of ALL incoming leads for this owner's properties
      unsubOwnerLeads = db
        .collection('leads')
        .where('ownerId', '==', uid)
        .onSnapshot(
          (snapshot) => {
            const list = [];
            snapshot.forEach((doc) => {
              list.push({ id: doc.id, ...doc.data() });
            });
            list.sort((a, b) => String(b.createdAt || '').localeCompare(String(a.createdAt || '')));
            ownerCloudLeads = list;
            if (window.BhumiRouter && window.BhumiRouter.getActiveTab() === 'listings') {
              this.renderHub();
            }
          },
          () => {}
        );
    },

    /* ========================================================================
       2. 15-DAY AUTO-EXPIRY & FRESHNESS CALCULATION ENGINE
       ======================================================================== */
    computeExpiryInfo(prop) {
      const refIso = prop.lastVerifiedAt || prop.updatedAt || prop.createdAt;
      if (!refIso) {
        return { isExpired: false, isExpiringSoon: false, daysLeft: EXPIRY_DAYS };
      }

      const refMs = Date.parse(refIso);
      if (!isFinite(refMs)) {
        return { isExpired: false, isExpiringSoon: false, daysLeft: EXPIRY_DAYS };
      }

      const elapsedDays = Math.floor((Date.now() - refMs) / MS_PER_DAY);
      const daysLeft = Math.max(0, EXPIRY_DAYS - elapsedDays);
      return {
        isExpired: elapsedDays >= EXPIRY_DAYS,
        isExpiringSoon: daysLeft > 0 && daysLeft <= 3,
        daysLeft
      };
    },

    /* ========================================================================
       3. MAIN HUB ROUTER (#listingsViewMount)
       ======================================================================== */
    setHubTab(tabName) {
      activeHubTab = tabName;
      this.renderHub();
    },

    setLandlordFilter(filterKey) {
      landlordStatusFilter = filterKey;
      this.renderHub();
    },

    setSavedModeFilter(modeKey) {
      savedModeFilter = modeKey;
      this.renderHub();
    },

    renderHub() {
      const mount = document.getElementById('listingsViewMount');
      if (!mount) return;

      const user = window.BhumiCloud ? window.BhumiCloud.getUser() : null;
      const savedIds = window.BhumiHomeFeed ? window.BhumiHomeFeed.getSavedIds() : [];

      if (!user) {
        mount.innerHTML = `
          <div class="bg-empty-box">
            <div class="bg-empty-icon">🏡</div>
            <h3 style="font-size: 17px; font-weight: 800; margin-bottom: 6px;">
              Landlord Command Center &amp; Saved Hub
            </h3>
            <p style="font-size: 12.5px; color: #52665B; line-height: 1.48; margin-bottom: 16px;">
              Google Direct Login karein aur apni posted properties manage karein, tenant/buyer leads dekhein, aur saved gharon ka side-by-side comparison karein.
            </p>
            <div style="display: flex; flex-direction: column; gap: 9px;">
              <button
                type="button"
                class="bg-cta-green"
                style="width: 100%; height: 44px; font-size: 13.5px;"
                onclick="BhumiCloud.openGoogleLoginSheet()"
              >
                Continue with Google →
              </button>
              <button
                type="button"
                class="wiz-btn-secondary"
                style="width: 100%;"
                onclick="BhumiPostWizard.launchNewProperty()"
              >
                + Post Property Free (0% Brokerage)
              </button>
            </div>
          </div>
        `;
        return;
      }

      const segmentBarHTML = `
        <div class="hub-segment-bar" role="tablist">
          <button
            type="button"
            class="hub-seg-btn ${activeHubTab === 'mylistings' ? 'active' : ''}"
            onclick="BhumiLandlordHub.setHubTab('mylistings')"
          >
            My Listings (${ownerCloudProperties.length})
          </button>
          <button
            type="button"
            class="hub-seg-btn ${activeHubTab === 'saved' ? 'active' : ''}"
            onclick="BhumiLandlordHub.setHubTab('saved')"
          >
            Saved ♥ (${savedIds.length})
          </button>
          <button
            type="button"
            class="hub-seg-btn ${activeHubTab === 'leads' ? 'active' : ''}"
            onclick="BhumiLandlordHub.setHubTab('leads')"
          >
            Leads (${ownerCloudLeads.length})
          </button>
        </div>
      `;

      if (activeHubTab === 'mylistings') {
        mount.innerHTML = `${segmentBarHTML}${this.buildMyListingsViewHTML()}`;
      } else if (activeHubTab === 'saved') {
        mount.innerHTML = `${segmentBarHTML}${this.buildSavedPropertiesViewHTML(savedIds)}`;
      } else {
        mount.innerHTML = `${segmentBarHTML}${this.buildIncomingLeadsViewHTML()}`;
      }
    },

    /* ========================================================================
       4. TAB A: LANDLORD "MY LISTINGS" COMMAND CENTER
       ======================================================================== */
    buildMyListingsViewHTML() {
      const s = window.BhumiSecurity.sanitize;

      const totalCount = ownerCloudProperties.length;
      const activeCount = ownerCloudProperties.filter(
        (p) => (p.availabilityStatus || 'active') === 'active' && !this.computeExpiryInfo(p).isExpired
      ).length;
      const totalViews = ownerCloudProperties.reduce((acc, p) => acc + (Number(p.viewsCount) || 1), 0);
      const totalLeads = ownerCloudLeads.length;

      const kpiHTML = `
        <div class="landlord-kpi-grid">
          <div class="ll-kpi-card primary-grad">
            <div class="ll-kpi-value">${totalCount}</div>
            <div class="ll-kpi-label">Total Posted</div>
          </div>
          <div class="ll-kpi-card">
            <div class="ll-kpi-value" style="color: #1B5E3A;">${activeCount}</div>
            <div class="ll-kpi-label">Active Live</div>
          </div>
          <div class="ll-kpi-card">
            <div class="ll-kpi-value">${totalViews}</div>
            <div class="ll-kpi-label">Property Views</div>
          </div>
          <div class="ll-kpi-card">
            <div class="ll-kpi-value" style="color: #1B5E3A;">${totalLeads}</div>
            <div class="ll-kpi-label">Direct Leads</div>
          </div>
        </div>
      `;

      if (totalCount === 0) {
        return `
          ${kpiHTML}
          <div class="bg-empty-box">
            <div class="bg-empty-icon">+</div>
            <h3 style="font-size: 16.5px; font-weight: 800; margin-bottom: 6px;">
              Aapne Abhi Koi Property Post Nahi Ki Hai
            </h3>
            <p style="font-size: 12.5px; color: #52665B; margin-bottom: 15px;">
              Apna room, flat, dukan ya plot free mein list karein aur seedha verified tenants &amp; buyers se calls paayein.
            </p>
            <button
              type="button"
              class="bg-cta-green"
              onclick="BhumiPostWizard.launchNewProperty()"
            >
              + Post Your First Property Free
            </button>
          </div>
        `;
      }

      const filterStripHTML = `
        <div style="display: flex; align-items: center; justify-content: space-between; gap: 8px; flex-wrap: wrap; margin-bottom: 10px;">
          <div class="ll-filter-strip" style="margin-bottom: 0;">
            <button type="button" class="ll-status-pill ${landlordStatusFilter === 'all' ? 'active' : ''}" onclick="BhumiLandlordHub.setLandlordFilter('all')">All (${totalCount})</button>
            <button type="button" class="ll-status-pill ${landlordStatusFilter === 'active' ? 'active' : ''}" onclick="BhumiLandlordHub.setLandlordFilter('active')">Active Live (${activeCount})</button>
            <button type="button" class="ll-status-pill ${landlordStatusFilter === 'closed' ? 'active' : ''}" onclick="BhumiLandlordHub.setLandlordFilter('closed')">Rented / Sold</button>
            <button type="button" class="ll-status-pill ${landlordStatusFilter === 'expired' ? 'active' : ''}" onclick="BhumiLandlordHub.setLandlordFilter('expired')">Expired (15-Day)</button>
          </div>
          <button type="button" class="bg-cta-green" style="height: 32px; font-size: 11.5px;" onclick="BhumiPostWizard.launchNewProperty()">
            + Add New
          </button>
        </div>
      `;

      const filtered = ownerCloudProperties.filter((p) => {
        const exp = this.computeExpiryInfo(p);
        const isClosed = (p.availabilityStatus || 'active') !== 'active';
        if (landlordStatusFilter === 'active') return !isClosed && !exp.isExpired;
        if (landlordStatusFilter === 'closed') return isClosed;
        if (landlordStatusFilter === 'expired') return exp.isExpired;
        return true;
      });

      const cardsHTML = filtered
        .map((prop) => {
          const exp = this.computeExpiryInfo(prop);
          const isClosed = (prop.availabilityStatus || 'active') !== 'active';
          const propLeadsCount = ownerCloudLeads.filter((ld) => ld.propertyId === prop.id).length;

          const firstPhoto = Array.isArray(prop.photos) && prop.photos.length > 0 ? prop.photos[0] : '';
          const thumbSrc = window.BhumiMedia.resolvePhoto(firstPhoto, prop.category, prop.location);
          const fallbackSrc = window.BhumiMedia.getArtworkDataUri(prop.category, prop.location);

          let statusBadge = `<span class="ll-badge-live">● Live • ${exp.daysLeft}d Left</span>`;
          if (isClosed) {
            statusBadge = `<span class="ll-badge-warn">${prop.mode === 'rent' ? '✓ Rented Out' : '✓ Sold Out'}</span>`;
          } else if (exp.isExpired) {
            statusBadge = `<span class="ll-badge-expired">🔴 Expired (15d Rule)</span>`;
          } else if (exp.isExpiringSoon) {
            statusBadge = `<span class="ll-badge-warn">⏳ Expiring in ${exp.daysLeft}d</span>`;
          }

          return `
            <article class="ll-manage-card ${exp.isExpired ? 'is-expired' : ''} ${isClosed ? 'is-closed' : ''}">
              <div class="ll-card-top-flex">
                <div class="ll-thumb-box" onclick="BhumiHomeFeed.openPropertyDetail('${s(prop.id)}')">
                  <img src="${thumbSrc}" alt="${s(prop.title)}" onerror="this.onerror=null;this.src='${fallbackSrc}';" />
                </div>

                <div class="ll-info-col">
                  <div class="ll-badges-row">
                    <span class="ll-badge-live">${s(prop.id)}</span>
                    ${statusBadge}
                  </div>
                  <div class="ll-prop-title" onclick="BhumiHomeFeed.openPropertyDetail('${s(prop.id)}')">
                    ${s(prop.title)}
                  </div>
                  <div class="ll-prop-sub">
                    ${s(prop.priceText)}${s(prop.priceUnit || '')} • 📍 ${s(prop.location)}
                  </div>
                </div>
              </div>

              <div class="ll-metrics-bar">
                <div class="ll-metric-cell">
                  <span>Total Views</span>
                  <strong>${Number(prop.viewsCount) || 1}</strong>
                </div>
                <div class="ll-metric-cell">
                  <span>Direct Leads</span>
                  <strong style="color: #1B5E3A;">${propLeadsCount}</strong>
                </div>
                <div class="ll-metric-cell">
                  <span>Freshness</span>
                  <strong>${isClosed ? 'Closed' : exp.isExpired ? 'Needs Renew' : `${exp.daysLeft} Days`}</strong>
                </div>
              </div>

              <div class="ll-actions-grid">
                ${
                  exp.isExpired || exp.isExpiringSoon
                    ? `<button type="button" class="ll-act-btn primary" onclick="BhumiLandlordHub.reVerifyFor15Days('${s(prop.id)}')">🔄 Re-Verify 15 Days</button>`
                    : ''
                }
                <button type="button" class="ll-act-btn" onclick="BhumiPostWizard.openForEdit('${s(prop.id)}')">
                  ✏️ Edit
                </button>
                <button type="button" class="ll-act-btn warn" onclick="BhumiLandlordHub.toggleAvailabilityStatus('${s(prop.id)}')">
                  ${isClosed ? '✓ Re-Activate Live' : prop.mode === 'rent' ? '🔑 Mark Rented' : '🤝 Mark Sold'}
                </button>
                <button type="button" class="ll-act-btn" onclick="BhumiRouter.openOverlay('tool', { toolId: 'qr-tolet', propertyId: '${s(prop.id)}' })">
                  🖨️ Gate QR
                </button>
                <button type="button" class="ll-act-btn danger" onclick="BhumiLandlordHub.confirmDeleteListing('${s(prop.id)}')">
                  🗑️ Delete
                </button>
              </div>
            </article>
          `;
        })
        .join('');

      return `
        ${kpiHTML}
        ${filterStripHTML}
        <div class="responsive-cards-grid">
          ${
            filtered.length === 0
              ? '<div class="bg-empty-box" style="grid-column:1 / -1;"><p>Is status filter mein abhi koi listing nahi hai.</p></div>'
              : cardsHTML
          }
        </div>
      `;
    },

    async reVerifyFor15Days(propId) {
      const user = window.BhumiCloud ? window.BhumiCloud.getUser() : null;
      const db = window.BhumiCloud ? window.BhumiCloud.getDb() : null;
      if (!user || !db) return;

      const prop = ownerCloudProperties.find((p) => p.id === propId);
      if (!prop || !window.BhumiSecurity.canModifyDoc(user, prop)) return;

      const nowISO = new Date().toISOString();
      try {
        await db.collection('properties').doc(propId).update({
          lastVerifiedAt: nowISO,
          updatedAt: nowISO,
          availabilityStatus: 'active'
        });
        window.BhumiRouter.showToast('🔄 Listing Re-Verified for Next 15 Days! ✓');
      } catch (err) {
        window.BhumiRouter.showToast('Re-verify failed — please retry');
      }
    },

    async toggleAvailabilityStatus(propId) {
      const user = window.BhumiCloud ? window.BhumiCloud.getUser() : null;
      const db = window.BhumiCloud ? window.BhumiCloud.getDb() : null;
      if (!user || !db) return;

      const prop = ownerCloudProperties.find((p) => p.id === propId);
      if (!prop || !window.BhumiSecurity.canModifyDoc(user, prop)) return;

      const wasActive = (prop.availabilityStatus || 'active') === 'active';
      const nextStatus = wasActive ? (prop.mode === 'rent' ? 'rented' : 'sold') : 'active';
      const nowISO = new Date().toISOString();

      try {
        await db.collection('properties').doc(propId).update({
          availabilityStatus: nextStatus,
          lastVerifiedAt: nowISO,
          updatedAt: nowISO
        });
        window.BhumiRouter.showToast(
          nextStatus === 'active'
            ? '✓ Property Re-Activated Live!'
            : `Marked as ${nextStatus.toUpperCase()} (Hidden from Public Feed)`
        );
      } catch (err) {
        window.BhumiRouter.showToast('Status update failed');
      }
    },

    confirmDeleteListing(propId) {
      const s = window.BhumiSecurity.sanitize;
      window.BhumiRouter.openSheet(`
        <div style="text-align: center; padding: 6px 4px 10px;">
          <div style="width: 52px; height: 52px; border-radius: 50%; background: #FEF2F2; color: #DC2626; font-size: 22px; font-weight: 800; display: flex; align-items: center; justify-content: center; margin: 0 auto 10px;">
            🗑️
          </div>
          <h3 style="font-size: 17px; font-weight: 800; margin-bottom: 5px;">
            Delete Property (${s(propId)})?
          </h3>
          <p style="font-size: 12.5px; color: #52665B; margin-bottom: 16px;">
            Yeh listing Firestore cloud se permanently delete ho jayegi. Agar ghar abhi ke liye book ho gaya hai toh "Mark Rented" bhi kar sakte hain.
          </p>
          <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 9px;">
            <button type="button" class="wiz-btn-secondary" style="width: 100%;" onclick="BhumiRouter.closeSheet()">
              Cancel
            </button>
            <button
              type="button"
              style="height: 44px; border-radius: 9999px; background: #DC2626; color: #FFFFFF; font-size: 13px; font-weight: 800;"
              onclick="BhumiLandlordHub.executeDeleteListing('${s(propId)}')"
            >
              Yes, Delete
            </button>
          </div>
        </div>
      `);
    },

    async executeDeleteListing(propId) {
      const user = window.BhumiCloud ? window.BhumiCloud.getUser() : null;
      const db = window.BhumiCloud ? window.BhumiCloud.getDb() : null;
      if (!user || !db) return;

      const prop = ownerCloudProperties.find((p) => p.id === propId);
      if (!prop || !window.BhumiSecurity.canModifyDoc(user, prop)) {
        window.BhumiRouter.showToast('Security Alert: Unauthorized delete blocked');
        return;
      }

      try {
        await db.collection('properties').doc(propId).delete();
        window.BhumiRouter.closeSheet();
        window.BhumiRouter.showToast(`🗑️ Property ${propId} Deleted from Cloud`);
      } catch (err) {
        window.BhumiRouter.showToast('Delete failed — please retry');
      }
    },

    /* ========================================================================
       5. TAB B: SAVED PROPERTIES & COMPARE LAUNCHER
       ======================================================================== */
    buildSavedPropertiesViewHTML(savedIds) {
      if (!window.BhumiHomeFeed || savedIds.length === 0) {
        return `
          <div class="bg-empty-box">
            <div class="bg-empty-icon">♥</div>
            <h3 style="font-size: 16.5px; font-weight: 800; margin-bottom: 6px;">
              No Saved Properties Yet
            </h3>
            <p style="font-size: 12.5px; color: #52665B; margin-bottom: 15px;">
              Home screen par kisi bhi ghar ya plot ke Dil (♥) icon par tap karke shortlist banayein aur side-by-side compare karein.
            </p>
            <button type="button" class="bg-cta-green" onclick="BhumiRouter.navigateTab('home')">
              Explore Direct Owner Properties →
            </button>
          </div>
        `;
      }

      const savedProps = savedIds
        .map((id) => window.BhumiHomeFeed.getPropertyById(id))
        .filter((p) => {
          if (!p) return false;
          if (savedModeFilter === 'rent') return p.mode === 'rent';
          if (savedModeFilter === 'buy') return p.mode === 'buy';
          return true;
        });

      const filterHTML = `
        <div style="display: flex; align-items: center; justify-content: space-between; gap: 8px; flex-wrap: wrap; margin-bottom: 12px;">
          <div class="ll-filter-strip" style="margin-bottom: 0;">
            <button type="button" class="ll-status-pill ${savedModeFilter === 'all' ? 'active' : ''}" onclick="BhumiLandlordHub.setSavedModeFilter('all')">All Saved (${savedIds.length})</button>
            <button type="button" class="ll-status-pill ${savedModeFilter === 'rent' ? 'active' : ''}" onclick="BhumiLandlordHub.setSavedModeFilter('rent')">For Rent</button>
            <button type="button" class="ll-status-pill ${savedModeFilter === 'buy' ? 'active' : ''}" onclick="BhumiLandlordHub.setSavedModeFilter('buy')">For Sale / Plots</button>
          </div>
          ${
            savedProps.length >= 2
              ? `<button type="button" class="bg-cta-green" style="height: 32px; font-size: 11.5px;" onclick="BhumiLandlordHub.compareTopTwoSaved()">⇄ Compare Top 2</button>`
              : ''
          }
        </div>
      `;

      const cardsHTML = savedProps
        .map((item) => window.BhumiHomeFeed.buildPropertyCardHTML(item, false))
        .join('');

      return `
        ${filterHTML}
        <div class="responsive-cards-grid">
          ${cardsHTML}
        </div>
      `;
    },

    compareTopTwoSaved() {
      const savedIds = window.BhumiHomeFeed ? window.BhumiHomeFeed.getSavedIds() : [];
      if (savedIds.length < 2) return;
      this.openCompareStage(savedIds.slice(0, 2));
    },

    /* ========================================================================
       6. TAB C: INCOMING TENANT & BUYER LEADS FEED
       ======================================================================== */
    buildIncomingLeadsViewHTML() {
      const s = window.BhumiSecurity.sanitize;

      if (ownerCloudLeads.length === 0) {
        return `
          <div class="bg-empty-box">
            <div class="bg-empty-icon">📞</div>
            <h3 style="font-size: 16.5px; font-weight: 800; margin-bottom: 6px;">
              No Tenant / Buyer Inquiries Yet
            </h3>
            <p style="font-size: 12.5px; color: #52665B;">
              Jab bhi koi verified tenant ya buyer aapki property par Call, WhatsApp ya Book Visit karega, uski lead yahan real-time dikhegi.
            </p>
          </div>
        `;
      }

      const cardsHTML = ownerCloudLeads
        .map((ld) => {
          const initials = s(ld.seekerName || 'U')
            .split(/\s+/)
            .map((w) => w[0])
            .join('')
            .slice(0, 2)
            .toUpperCase();

          const channelClass =
            ld.channel === 'whatsapp' ? 'whatsapp' : ld.channel === 'visit' ? 'visit' : '';
          const channelText =
            ld.channel === 'whatsapp'
              ? '💬 WhatsApp Inquiry'
              : ld.channel === 'visit'
              ? '📅 Site Visit Request'
              : ld.channel === 'qr_gate_scan'
              ? '📱 QR Gate Scan'
              : '📞 Direct Phone Call';

          const dateLabel = ld.createdAt
            ? new Date(ld.createdAt).toLocaleString('en-IN', {
                day: 'numeric',
                month: 'short',
                hour: '2-digit',
                minute: '2-digit'
              })
            : 'Recent';

          const hasPhone = /^[6-9]\d{9}$/.test(String(ld.seekerMobile || ''));

          return `
            <article class="lead-inquiry-card">
              <div class="lead-card-top">
                <span class="lead-channel-pill ${channelClass}">${channelText}</span>
                <span style="font-size: 10.5px; font-weight: 600; color: #7F9287;">${dateLabel}</span>
              </div>

              <div class="lead-seeker-row">
                <div class="lead-seeker-avatar">${initials}</div>
                <div style="min-width: 0; flex: 1;">
                  <strong style="display: block; font-size: 14px; color: #13221B;">
                    ${s(ld.seekerName || 'Verified Seeker')}
                  </strong>
                  <span style="font-size: 11.5px; color: #52665B;">
                    Interested in: <strong>${s(ld.propertyId)}</strong> — ${s(ld.propertyTitle)}
                  </span>
                </div>
              </div>

              <div style="display: flex; gap: 8px; padding-top: 8px; border-top: 1px solid var(--border-subtle);">
                ${
                  hasPhone
                    ? `
                    <a href="tel:+91${s(ld.seekerMobile)}" class="ll-act-btn primary" style="text-decoration: none;">
                      📞 Call +91 ${s(ld.seekerMobile)}
                    </a>
                    <a
                      href="https://wa.me/91${s(ld.seekerMobile)}?text=${encodeURIComponent(
                        `Namaste ${ld.seekerName} ji, Bhumi-Go par aapki inquiry (${ld.propertyId} - ${ld.propertyTitle}) mili. Bataiye aap kab visit karna chahenge?`
                      )}"
                      target="_blank"
                      rel="noopener"
                      class="ll-act-btn"
                      style="text-decoration: none;"
                    >
                      💬 WhatsApp Reply
                    </a>
                  `
                    : `<span style="font-size: 11px; font-weight: 700; color: #1B5E3A;">✓ Google Verified Seeker (${s(window.BhumiSecurity.maskEmail(ld.seekerEmail))})</span>`
                }
              </div>
            </article>
          `;
        })
        .join('');

      return `<div class="responsive-cards-grid">${cardsHTML}</div>`;
    },

    /* ========================================================================
       7. FULL-SCREEN 60FPS SIDE-BY-SIDE PROPERTY COMPARISON ENGINE
       ======================================================================== */
    openCompareStage(explicitIds = null) {
      window.BhumiRouter.openOverlay('compare', { ids: explicitIds });
      this.renderCompareMatrix(explicitIds);
    },

    renderCompareMatrix(explicitIds = null) {
      const mount = document.getElementById('stageCompareMount');
      if (!mount || !window.BhumiHomeFeed) return;

      const allProps = window.BhumiHomeFeed.getAllProperties();
      let ids = Array.isArray(explicitIds) && explicitIds.length > 0 ? explicitIds : [];

      if (ids.length === 0) {
        const saved = window.BhumiHomeFeed.getSavedIds();
        ids = saved.length >= 2 ? saved.slice(0, 2) : allProps.slice(0, 2).map((p) => p.id);
      }

      const p1 = window.BhumiHomeFeed.getPropertyById(ids[0]) || allProps[0];
      const p2 = window.BhumiHomeFeed.getPropertyById(ids[1]) || allProps[1] || allProps[0];
      if (!p1 || !p2) return;

      const s = window.BhumiSecurity.sanitize;
      const img1 = window.BhumiMedia.resolvePhoto(p1.photos?.[0], p1.category, p1.location);
      const img2 = window.BhumiMedia.resolvePhoto(p2.photos?.[0], p2.category, p2.location);

      const price1 = Number(p1.priceValue) || 0;
      const price2 = Number(p2.priceValue) || 0;
      const p1Cheaper = price1 > 0 && price1 < price2;
      const p2Cheaper = price2 > 0 && price2 < price1;

      const area1 = Number(p1.areaSqFt) || 0;
      const area2 = Number(p2.areaSqFt) || 0;
      const p1Bigger = area1 > area2;
      const p2Bigger = area2 > area1;

      const ppsf1 = area1 > 0 ? Math.round(price1 / area1) : 0;
      const ppsf2 = area2 > 0 ? Math.round(price2 / area2) : 0;

      const allAmenities = Array.from(
        new Set([...(p1.amenities || []), ...(p2.amenities || [])])
      );

      mount.scrollTop = 0;
      mount.innerHTML = `
        <div class="compare-matrix-shell">

          <div class="compare-hero-cards">
            <div class="cmp-prop-header-card">
              <img src="${img1}" alt="${s(p1.title)}" />
              <div class="cmp-prop-head-body">
                <div>
                  <span class="bg-zero-pill" style="display: inline-block; margin-bottom: 5px;">${s(p1.id)} • ${s(p1.statusLabel)}</span>
                  <h4 style="font-size: 13.5px; font-weight: 800; margin-bottom: 3px;">${s(p1.title)}</h4>
                  <p style="font-size: 11px; color: #52665B; margin-bottom: 8px;">📍 ${s(p1.location)}</p>
                </div>
                <button type="button" class="bg-cta-green" style="width: 100%; height: 34px; font-size: 11.5px;" onclick="BhumiHomeFeed.openPropertyDetail('${s(p1.id)}')">
                  View Property →
                </button>
              </div>
            </div>

            <div class="cmp-prop-header-card">
              <img src="${img2}" alt="${s(p2.title)}" />
              <div class="cmp-prop-head-body">
                <div>
                  <span class="bg-zero-pill" style="display: inline-block; margin-bottom: 5px;">${s(p2.id)} • ${s(p2.statusLabel)}</span>
                  <h4 style="font-size: 13.5px; font-weight: 800; margin-bottom: 3px;">${s(p2.title)}</h4>
                  <p style="font-size: 11px; color: #52665B; margin-bottom: 8px;">📍 ${s(p2.location)}</p>
                </div>
                <button type="button" class="bg-cta-green" style="width: 100%; height: 34px; font-size: 11.5px;" onclick="BhumiHomeFeed.openPropertyDetail('${s(p2.id)}')">
                  View Property →
                </button>
              </div>
            </div>
          </div>

          <div class="cmp-table-card">
            <div class="cmp-row">
              <div class="cmp-row-label">Monthly Rent / Total Price</div>
              <div class="cmp-cell ${p1Cheaper ? 'winner' : ''}">
                ${s(p1.priceText)}${s(p1.priceUnit || '')}
                ${p1Cheaper ? '<br/><span class="cmp-winner-tag">★ Lower Price</span>' : ''}
              </div>
              <div class="cmp-cell ${p2Cheaper ? 'winner' : ''}">
                ${s(p2.priceText)}${s(p2.priceUnit || '')}
                ${p2Cheaper ? '<br/><span class="cmp-winner-tag">★ Lower Price</span>' : ''}
              </div>
            </div>

            <div class="cmp-row">
              <div class="cmp-row-label">Total Carpet / Plot Area</div>
              <div class="cmp-cell ${p1Bigger ? 'winner' : ''}">
                ${s(p1.area)}
                ${p1Bigger ? '<br/><span class="cmp-winner-tag">★ Larger Area</span>' : ''}
              </div>
              <div class="cmp-cell ${p2Bigger ? 'winner' : ''}">
                ${s(p2.area)}
                ${p2Bigger ? '<br/><span class="cmp-winner-tag">★ Larger Area</span>' : ''}
              </div>
            </div>

            <div class="cmp-row">
              <div class="cmp-row-label">Effective Rate Per Sq.Ft</div>
              <div class="cmp-cell">₹${ppsf1.toLocaleString('en-IN')} / sq.ft</div>
              <div class="cmp-cell">₹${ppsf2.toLocaleString('en-IN')} / sq.ft</div>
            </div>

            <div class="cmp-row">
              <div class="cmp-row-label">Deposit / Registry Status</div>
              <div class="cmp-cell">${s(p1.depositText || 'Direct Term')}</div>
              <div class="cmp-cell">${s(p2.depositText || 'Direct Term')}</div>
            </div>

            <div class="cmp-row">
              <div class="cmp-row-label">Configuration &amp; Furnishing</div>
              <div class="cmp-cell">${s(p1.beds)} • ${s(p1.furnishing)}</div>
              <div class="cmp-cell">${s(p2.beds)} • ${s(p2.furnishing)}</div>
            </div>

            <div class="cmp-row">
              <div class="cmp-row-label">Preferred Tenant / Buyer</div>
              <div class="cmp-cell">${s(p1.preferredTenant || 'All')}</div>
              <div class="cmp-cell">${s(p2.preferredTenant || 'All')}</div>
            </div>

            ${allAmenities
              .map((am) => {
                const has1 = (p1.amenities || []).includes(am);
                const has2 = (p2.amenities || []).includes(am);
                return `
                  <div class="cmp-row">
                    <div class="cmp-row-label">${s(am)}</div>
                    <div class="cmp-cell" style="color: ${has1 ? '#1B5E3A' : '#7F9287'};">
                      ${has1 ? '✓ Available' : '— Not Listed'}
                    </div>
                    <div class="cmp-cell" style="color: ${has2 ? '#1B5E3A' : '#7F9287'};">
                      ${has2 ? '✓ Available' : '— Not Listed'}
                    </div>
                  </div>
                `;
              })
              .join('')}
          </div>

          <button
            type="button"
            class="bg-cta-green"
            style="width: 100%; height: 44px; font-size: 13.5px;"
            onclick="BhumiLandlordHub.shareComparisonWhatsApp('${s(p1.id)}', '${s(p2.id)}')"
          >
            Share Family Comparison Summary on WhatsApp →
          </button>
        </div>
      `;
    },

    shareComparisonWhatsApp(id1, id2) {
      const p1 = window.BhumiHomeFeed.getPropertyById(id1);
      const p2 = window.BhumiHomeFeed.getPropertyById(id2);
      if (!p1 || !p2) return;

      const text =
        `⚖️ *Bhumi-Go Property Comparison (0% Brokerage)*\n\n` +
        `1️⃣ *${p1.title}* (${p1.id})\n` +
        `   • Price: ${p1.priceText}${p1.priceUnit || ''} | Area: ${p1.area}\n` +
        `   • Location: ${p1.location}\n\n` +
        `2️⃣ *${p2.title}* (${p2.id})\n` +
        `   • Price: ${p2.priceText}${p2.priceUnit || ''} | Area: ${p2.area}\n` +
        `   • Location: ${p2.location}\n\n` +
        `👉 Dono properties dekhein Bhumi-Go par: ${window.location.origin}${window.location.pathname}`;

      if (navigator.share) {
        navigator.share({ title: 'Bhumi-Go Property Comparison', text }).catch(() => {});
      } else if (navigator.clipboard) {
        navigator.clipboard.writeText(text);
        window.BhumiRouter.showToast('Comparison summary copied for WhatsApp! ✓');
      }
    }
  };

  window.BhumiLandlordHub = BhumiLandlordHub;

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => BhumiLandlordHub.init());
  } else {
    BhumiLandlordHub.init();
  }
})(window);
