/**
 * ============================================================================
 * BHUMI-GO BATCH 7 — LANDLORD DASHBOARD ("MY LISTINGS") & 15-DAY AUTO-EXPIRY
 * - Live Views & Call/WhatsApp Leads Counter per Property
 * - 15-Day "Still Available?" Auto-Expiry Check (1-Tap Renew or Mark Rented/Sold)
 * - Public Feed Auto-Filter (Hides Rented/Sold listings from Tenant Search)
 * - Quick Edit Sheet (Update Price, Deposit, Title & Description in 10s)
 * - Strict Anti-IDOR Ownership Check via BhumiSecurity.canModifyListing()
 * ============================================================================
 */

(function (window) {
  'use strict';

  const FIFTEEN_DAYS_MS = 15 * 24 * 60 * 60 * 1000;

  const BhumiLandlordHub = {
    init() {
      this.hookIntoBatch4And5And6();
    },

    hookIntoBatch4And5And6() {
      // 1. Replace Batch 5 basic My Listings view with Batch 7 Full Landlord Dashboard
      if (window.BhumiPostWizard) {
        window.BhumiPostWizard.renderMyListingsTab = () => {
          this.renderDashboard();
        };
      }

      // 2. Increment real Views Counter whenever a user opens Property Detail (Batch 4)
      if (window.BhumiPropertyDetail) {
        const origOpenDetail = window.BhumiPropertyDetail.open.bind(window.BhumiPropertyDetail);
        window.BhumiPropertyDetail.open = (id, fromHistory = false) => {
          this.incrementPropertyView(id);
          origOpenDetail(id, fromHistory);
        };
      }

      // 3. Automatically exclude "rented" or "sold" properties from public tenant search (Batch 6)
      if (window.BhumiFilterEngine) {
        const origEvaluate = window.BhumiFilterEngine.evaluateProperties.bind(window.BhumiFilterEngine);
        window.BhumiFilterEngine.evaluateProperties = (criteria) => {
          const results = origEvaluate(criteria);
          return results.filter((prop) => !prop.availabilityStatus || prop.availabilityStatus === 'active');
        };
      }

      // Re-render home listings so any marked rented/sold listing is hidden immediately
      if (window.BhumiApp) {
        window.BhumiApp.renderListings();
      }
    },

    getAllOwnerListings() {
      const user = window.BhumiAuth ? window.BhumiAuth.getCurrentUser() : null;
      if (!user || !window.BhumiPostWizard) return [];
      return window.BhumiPostWizard.getUserListings().filter((p) => p.ownerId === user.uid);
    },

    getAllLeadsForOwner(user) {
      if (!user) return [];
      try {
        const allLeads = JSON.parse(localStorage.getItem('bhumigo_leads_v1') || '[]');
        const myPropIds = new Set(this.getAllOwnerListings().map((p) => p.id));
        return allLeads.filter((ld) => myPropIds.has(ld.propertyId));
      } catch (e) {
        return [];
      }
    },

    incrementPropertyView(id) {
      if (!window.BhumiPostWizard) return;
      const list = window.BhumiPostWizard.getUserListings();
      const idx = list.findIndex((p) => p.id === id);
      if (idx !== -1) {
        list[idx].viewsCount = (Number(list[idx].viewsCount) || 1) + 1;
        window.BhumiPostWizard.saveUserListings(list);
      }
    },

    /**
     * Calculates 15-Day Freshness & Expiry Status
     */
    getFreshnessInfo(prop) {
      if (prop.availabilityStatus && prop.availabilityStatus !== 'active') {
        return { isExpired: false, daysLeft: 0, label: prop.availabilityStatus === 'rented' ? 'Rented Out' : 'Sold Out' };
      }
      const refTime = new Date(prop.lastVerifiedAt || prop.createdAt || Date.now()).getTime();
      const elapsed = Math.max(0, Date.now() - refTime);
      const remainingMs = FIFTEEN_DAYS_MS - elapsed;
      const daysLeft = Math.ceil(remainingMs / (24 * 60 * 60 * 1000));

      if (remainingMs <= 0) {
        return { isExpired: true, daysLeft: 0, label: '15-Day Check Due' };
      }
      return {
        isExpired: false,
        daysLeft,
        label: `${daysLeft}d freshness left`
      };
    },

    /**
     * Renders Complete Landlord Dashboard inside "My Listings" Tab
     */
    renderDashboard() {
      const user = window.BhumiAuth ? window.BhumiAuth.getCurrentUser() : null;
      const container = document.getElementById('savedListingsContainer');
      const badge = document.getElementById('savedTotalBadge');
      if (!container) return;

      if (!user) {
        container.innerHTML = `
          <div class="empty-state-card">
            <h3>Login to Manage Your Properties</h3>
            <p>Apni listings ke views, calls aur availability manage karne ke liye login karein.</p>
            <button type="button" class="promo-cta-btn" onclick="BhumiAuth.openAuthModal()">Login Now</button>
          </div>
        `;
        return;
      }

      const myProps = this.getAllOwnerListings();
      const allLeads = this.getAllLeadsForOwner(user);
      const savedIds = JSON.parse(localStorage.getItem('bhumigo_saved_ids') || '[]');

      const activeCount = myProps.filter((p) => !p.availabilityStatus || p.availabilityStatus === 'active').length;
      const totalViews = myProps.reduce((sum, p) => sum + (Number(p.viewsCount) || 1), 0);

      if (badge) badge.textContent = `${activeCount} Active`;
      if (window.BhumiPostWizard) window.BhumiPostWizard.updateOwnerListingsCountUI();

      // Check if any active listing crossed 15 days
      const dueListing = myProps.find((p) => this.getFreshnessInfo(p).isExpired);

      const expiryBannerHTML = dueListing
        ? `
          <div class="expiry-check-alert-card">
            <div class="expiry-alert-head">
              <span class="expiry-alert-badge">⏰ 15-DAY AUTO CHECK</span>
              <span style="font-size:10.5px;font-weight:700;color:#92400E;">ID: ${dueListing.id}</span>
            </div>
            <h4>Kya "${window.BhumiSecurity.sanitize(dueListing.title)}" abhi khali hai?</h4>
            <p>15 din poore ho gaye hain. Confirm karein taaki tenants ko sirf fresh aur available properties dikhein.</p>
            <div class="expiry-actions-row">
              <button type="button" class="expiry-btn-renew" onclick="BhumiLandlordHub.renewListing15Days('${dueListing.id}')">
                ✓ Yes, Still Available
              </button>
              <button type="button" class="expiry-btn-rented" onclick="BhumiLandlordHub.toggleAvailabilityStatus('${dueListing.id}')">
                Mark ${dueListing.mode === 'rent' ? 'Rented' : 'Sold'}
              </button>
            </div>
          </div>
        `
        : '';

      const kpiBannerHTML = `
        <div class="landlord-kpi-banner">
          <div class="landlord-kpi-top">
            <h3>Landlord Analytics</h3>
            <button type="button" class="landlord-add-mini-btn" onclick="BhumiPostWizard.launchWizard()">
              + Post New
            </button>
          </div>
          <div class="landlord-kpi-grid">
            <div class="l-kpi-cell">
              <div class="l-kpi-val">${activeCount} / ${myProps.length}</div>
              <div class="l-kpi-lbl">Active Live</div>
            </div>
            <div class="l-kpi-cell">
              <div class="l-kpi-val">${totalViews}</div>
              <div class="l-kpi-lbl">Total Views</div>
            </div>
            <div class="l-kpi-cell" onclick="BhumiLandlordHub.openLeadsDrawer()">
              <div class="l-kpi-val">${allLeads.length}</div>
              <div class="l-kpi-lbl">Calls / Leads</div>
            </div>
          </div>
        </div>
      `;

      if (myProps.length === 0) {
        container.innerHTML = `
          ${kpiBannerHTML}
          <div class="empty-state-card">
            <div class="empty-icon-circle">+</div>
            <h3>No Properties Listed Yet</h3>
            <p>Apna room, flat, makan, dukan ya plot free mein list karein aur seedha tenants/buyers se calls paayein.</p>
            <button type="button" class="promo-cta-btn" onclick="BhumiPostWizard.launchWizard()">+ Post Your First Property</button>
          </div>
        `;
        return;
      }

      const cardsHTML = myProps
        .map((prop) => {
          const isClosed = prop.availabilityStatus && prop.availabilityStatus !== 'active';
          const fresh = this.getFreshnessInfo(prop);
          const propLeads = allLeads.filter((l) => l.propertyId === prop.id).length;
          const isSaved = savedIds.includes(prop.id) ? 1 : 0;
          const closedWord = prop.mode === 'rent' ? 'Rented' : 'Sold';

          return `
            <article class="owner-manage-card ${isClosed ? 'is-closed' : ''}" data-id="${prop.id}">
              <div class="om-top-flex" onclick="BhumiPropertyDetail.open('${prop.id}')">
                <div class="om-thumb-box">
                  <img src="${prop.image}" alt="${window.BhumiSecurity.sanitize(prop.title)}" loading="lazy" />
                </div>
                <div class="om-info-col">
                  <div class="om-status-row">
                    <span class="om-status-pill ${isClosed ? 'closed' : 'live'}">
                      ${isClosed ? `● ${closedWord.toUpperCase()}` : '● LIVE'}
                    </span>
                    <span class="om-freshness-tag">${fresh.label}</span>
                  </div>
                  <div class="om-title">${window.BhumiSecurity.sanitize(prop.title)}</div>
                  <div class="om-price-loc">${prop.priceText}${prop.priceUnit} • ${prop.id}</div>
                  <div class="om-loc-sub">📍 ${window.BhumiSecurity.sanitize(prop.location)}</div>
                </div>
              </div>

              <div class="om-metrics-strip">
                <div>👁️ <strong>${prop.viewsCount || 1}</strong> Views</div>
                <div onclick="BhumiLandlordHub.openLeadsDrawer('${prop.id}')" style="cursor:pointer;">
                  📞 <strong>${propLeads}</strong> Leads
                </div>
                <div>♥ <strong>${isSaved}</strong> Saves</div>
              </div>

              <div class="om-actions-grid">
                <button type="button" class="om-action-btn" onclick="BhumiLandlordHub.openQuickEditSheet('${prop.id}')">
                  ✏️ Edit Price / Info
                </button>
                <button type="button" class="om-action-btn secondary" onclick="BhumiLandlordHub.toggleAvailabilityStatus('${prop.id}')">
                  ${isClosed ? '↺ Relist Active' : `✓ Mark ${closedWord}`}
                </button>
                <button type="button" class="om-action-btn secondary" onclick="BhumiLandlordHub.renewListing15Days('${prop.id}')">
                  🔄 Refresh 15d
                </button>
                <button type="button" class="om-action-btn danger" onclick="BhumiLandlordHub.confirmDeleteListing('${prop.id}')">
                  🗑️ Delete
                </button>
              </div>
            </article>
          `;
        })
        .join('');

      container.innerHTML = `
        ${kpiBannerHTML}
        ${expiryBannerHTML}
        ${cardsHTML}
      `;
    },

    /* ======================================================================
       OWNER ACTIONS (WITH ANTI-IDOR SECURITY GUARD)
       ====================================================================== */
    verifyOwnership(id) {
      const user = window.BhumiAuth ? window.BhumiAuth.getCurrentUser() : null;
      const list = window.BhumiPostWizard ? window.BhumiPostWizard.getUserListings() : [];
      const target = list.find((p) => p.id === id);

      if (!window.BhumiSecurity.canModifyListing(user, target)) {
        window.BhumiApp.showToast('Security Alert: Unauthorized action blocked');
        return null;
      }
      return { list, target, index: list.indexOf(target) };
    },

    renewListing15Days(id) {
      const check = this.verifyOwnership(id);
      if (!check) return;

      check.list[check.index].lastVerifiedAt = new Date().toISOString();
      check.list[check.index].availabilityStatus = 'active';
      check.list[check.index].isNew = true;

      window.BhumiPostWizard.saveUserListings(check.list);
      this.renderDashboard();
      if (window.BhumiApp) window.BhumiApp.renderListings();
      window.BhumiApp.showToast('✓ Renewed for 15 Days & Boosted!');
    },

    toggleAvailabilityStatus(id) {
      const check = this.verifyOwnership(id);
      if (!check) return;

      const currentStatus = check.target.availabilityStatus || 'active';
      const closedState = check.target.mode === 'rent' ? 'rented' : 'sold';
      const nextStatus = currentStatus === 'active' ? closedState : 'active';

      check.list[check.index].availabilityStatus = nextStatus;
      if (nextStatus === 'active') {
        check.list[check.index].lastVerifiedAt = new Date().toISOString();
      }

      window.BhumiPostWizard.saveUserListings(check.list);
      this.renderDashboard();
      if (window.BhumiApp) window.BhumiApp.renderListings();

      window.BhumiApp.showToast(
        nextStatus === 'active'
          ? 'Property Relisted Live ✓'
          : `Marked as ${closedState.toUpperCase()} (Hidden from Search)`
      );
    },

    /* ======================================================================
       QUICK EDIT SHEET (UPDATE PRICE, DEPOSIT, TITLE & DESCRIPTION)
       ====================================================================== */
    openQuickEditSheet(id) {
      const check = this.verifyOwnership(id);
      if (!check) return;
      const prop = check.target;

      const html = `
        <div class="auth-sheet-header">
          <div class="auth-shield-badge">✏️</div>
          <div>
            <h3 class="auth-sheet-title">Edit Listing (${prop.id})</h3>
            <p class="auth-sheet-sub">Kiraya, deposit ya details turant update karein</p>
          </div>
        </div>

        <form onsubmit="BhumiLandlordHub.saveQuickEdit(event, '${prop.id}')">
          <div class="auth-form-group">
            <label class="auth-field-label" for="editPropTitle">Property Headline</label>
            <div class="auth-input-box">
              <input type="text" id="editPropTitle" class="auth-text-input" value="${window.BhumiSecurity.sanitize(prop.title)}" maxlength="75" required />
            </div>
          </div>

          <div class="tool-grid-2">
            <div class="auth-form-group" style="margin-bottom:0;">
              <label class="auth-field-label" for="editPropPrice">${prop.mode === 'rent' ? 'Monthly Rent (₹)' : 'Sale Price (₹)'}</label>
              <div class="auth-input-box">
                <input type="number" id="editPropPrice" class="auth-text-input" value="${prop.priceValue}" min="500" required />
              </div>
            </div>

            <div class="auth-form-group" style="margin-bottom:0;">
              <label class="auth-field-label" for="editPropDeposit">${prop.mode === 'rent' ? 'Deposit' : 'Registry Info'}</label>
              <div class="auth-input-box">
                <input type="text" id="editPropDeposit" class="auth-text-input" value="${window.BhumiSecurity.sanitize(prop.depositText || '')}" maxlength="35" />
              </div>
            </div>
          </div>

          <div class="auth-form-group" style="margin-top:11px;">
            <label class="auth-field-label" for="editPropDesc">About Property</label>
            <textarea id="editPropDesc" class="wiz-textarea" maxlength="400">${window.BhumiSecurity.sanitize(prop.description || '')}</textarea>
          </div>

          <button type="submit" class="promo-cta-btn full-w">Save Changes ✓</button>
        </form>
      `;

      window.BhumiApp.openBottomSheet(html);
    },

    saveQuickEdit(e, id) {
      e.preventDefault();
      const check = this.verifyOwnership(id);
      if (!check) return;

      const newTitle = window.BhumiSecurity.sanitize(document.getElementById('editPropTitle')?.value || '');
      const newPrice = parseFloat(document.getElementById('editPropPrice')?.value) || 0;
      const newDeposit = window.BhumiSecurity.sanitize(document.getElementById('editPropDeposit')?.value || '');
      const newDesc = window.BhumiSecurity.sanitize(document.getElementById('editPropDesc')?.value || '');

      if (newTitle.length < 4 || newPrice < 500) {
        window.BhumiApp.showToast('Kripya sahi title aur price daalein');
        return;
      }

      const formatted = window.BhumiPostWizard.formatIndianPrice(newPrice, check.target.mode);
      check.list[check.index] = {
        ...check.target,
        title: newTitle,
        priceValue: newPrice,
        priceText: formatted.text,
        priceUnit: formatted.unit,
        depositText: newDeposit || check.target.depositText,
        description: newDesc || check.target.description,
        lastVerifiedAt: new Date().toISOString()
      };

      window.BhumiPostWizard.saveUserListings(check.list);
      window.BhumiApp.closeBottomSheet();
      this.renderDashboard();
      if (window.BhumiApp) window.BhumiApp.renderListings();
      window.BhumiApp.showToast('Listing Updated Live ✓');
    },

    /* ======================================================================
       SAFE 2-STEP DELETE & LEADS VIEWER
       ====================================================================== */
    confirmDeleteListing(id) {
      const check = this.verifyOwnership(id);
      if (!check) return;

      window.BhumiApp.openBottomSheet(`
        <h3 style="font-size:16.5px;font-weight:800;margin-bottom:6px;color:#DC2626;">Delete Property Permanently?</h3>
        <p style="font-size:12.5px;color:#56685E;margin-bottom:16px;">
          Kya aap sach mein <strong>"${window.BhumiSecurity.sanitize(check.target.title)}"</strong> (${id}) ko delete karna chahte hain?
        </p>
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:9px;">
          <button type="button" class="wiz-prev-btn" onclick="BhumiApp.closeBottomSheet()">Cancel</button>
          <button type="button" class="logout-danger-btn" onclick="BhumiLandlordHub.executeDeleteListing('${id}')">Yes, Delete</button>
        </div>
      `);
    },

    executeDeleteListing(id) {
      const check = this.verifyOwnership(id);
      if (!check) return;

      const updated = check.list.filter((p) => p.id !== id);
      window.BhumiPostWizard.saveUserListings(updated);
      window.BhumiApp.closeBottomSheet();
      this.renderDashboard();
      if (window.BhumiApp) window.BhumiApp.renderListings();
      if (window.BhumiAuth) window.BhumiAuth.renderProfileTab();
      window.BhumiApp.showToast('Property Deleted');
    },

    openLeadsDrawer(filterPropId = null) {
      const user = window.BhumiAuth ? window.BhumiAuth.getCurrentUser() : null;
      if (!user) return;

      let leads = this.getAllLeadsForOwner(user);
      if (filterPropId) {
        leads = leads.filter((l) => l.propertyId === filterPropId);
      }

      if (leads.length === 0) {
        window.BhumiApp.openBottomSheet(`
          <h3 style="font-size:16px;font-weight:800;margin-bottom:6px;">Direct Call &amp; WhatsApp Leads</h3>
          <p style="font-size:12.5px;color:#56685E;margin-bottom:14px;">
            Abhi tak is property par koi call/WhatsApp lead record nahi hui hai. Gate par QR TO-LET poster lagane se leads 3x badhti hain!
          </p>
          <button type="button" class="promo-cta-btn full-w" onclick="BhumiApp.closeBottomSheet(); BhumiFeaturesHub.openTool('qr-tolet');">
            Create QR Gate Poster →
          </button>
        `);
        return;
      }

      const rowsHTML = leads
        .map(
          (ld) => `
          <div class="owner-lead-row-card">
            <div class="lead-seeker-meta">
              <h4>${window.BhumiSecurity.sanitize(ld.seekerName)} (${ld.type.toUpperCase()})</h4>
              <p>For: ${window.BhumiSecurity.sanitize(ld.propertyTitle)} • +91 ${ld.seekerMobile}</p>
            </div>
            <a href="tel:+91${ld.seekerMobile}" class="lead-callback-pill" style="display:inline-flex;align-items:center;text-decoration:none;">
              Call Back
            </a>
          </div>
        `
        )
        .join('');

      window.BhumiApp.openBottomSheet(`
        <h3 style="font-size:16.5px;font-weight:800;margin-bottom:12px;">Interested Tenants &amp; Buyers (${leads.length})</h3>
        ${rowsHTML}
      `);
    }
  };

  window.BhumiLandlordHub = BhumiLandlordHub;
  document.addEventListener('DOMContentLoaded', () => BhumiLandlordHub.init());
})(window);
