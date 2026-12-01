/**
 * ============================================================================
 * BHUMI-GO BATCH 8 — SAVED PROPERTIES HUB & SIDE-BY-SIDE COMPARE ENGINE
 * - Upgrades Saved View (Guest & Logged-In) with Rent/Sale Filter & Compare Pills
 * - 60fps Floating Compare Dock Bar (Select up to 2 Properties)
 * - Full-Screen Side-by-Side Comparison Matrix with Auto Best-Value Highlights
 * - Property Swap Drawer (Switch either compared property in 1-tap)
 * - 1-Click WhatsApp Comparison Summary Share + Browser Back-Button Support
 * ============================================================================
 */

(function (window) {
  'use strict';

  const COMPARE_STORAGE_KEY = 'bhumigo_compare_ids_v1';

  let savedModeFilter = 'all'; // 'all' | 'rent' | 'buy'
  let compareIds = [];
  let isCompareStageOpen = false;

  const BhumiCompare = {
    init() {
      this.loadCompareSelection();
      this.hookIntoApp();
      this.bindBrowserHistory();
      this.syncFloatingDock();
    },

    loadCompareSelection() {
      try {
        const raw = JSON.parse(localStorage.getItem(COMPARE_STORAGE_KEY) || '[]');
        compareIds = Array.isArray(raw) ? raw.slice(0, 2) : [];
      } catch (e) {
        compareIds = [];
      }
    },

    saveCompareSelection() {
      try {
        localStorage.setItem(COMPARE_STORAGE_KEY, JSON.stringify(compareIds));
      } catch (e) {}
      this.syncFloatingDock();
    },

    getAllAvailableProperties() {
      if (window.BhumiFilterEngine && typeof window.BhumiFilterEngine.getAllUnifiedProperties === 'function') {
        return window.BhumiFilterEngine.getAllUnifiedProperties();
      }
      const ids = ['BG-101', 'BG-102', 'BG-103', 'BG-104', 'BG-105', 'BG-106'];
      return ids
        .map((id) => (window.BhumiPropertyDetail ? window.BhumiPropertyDetail.getPropertyById(id) : null))
        .filter(Boolean);
    },

    getPropById(id) {
      if (window.BhumiPropertyDetail && typeof window.BhumiPropertyDetail.getPropertyById === 'function') {
        const found = window.BhumiPropertyDetail.getPropertyById(id);
        if (found) return found;
      }
      return this.getAllAvailableProperties().find((p) => p.id === id) || null;
    },

    hookIntoApp() {
      if (!window.BhumiApp) return;

      // Upgrade Batch 1/5 renderSavedView with Filter Pills + "+ Compare" Selection Buttons
      window.BhumiApp.renderSavedView = () => {
        this.renderEnhancedSavedHub();
      };

      // Also inject a "+ Compare" action trigger inside Batch 4 Property Detail screen
      if (window.BhumiPropertyDetail) {
        const origOpenDetail = window.BhumiPropertyDetail.open.bind(window.BhumiPropertyDetail);
        window.BhumiPropertyDetail.open = (id, fromHistory = false) => {
          origOpenDetail(id, fromHistory);
          this.injectCompareButtonInDetail(id);
        };
      }

      // Render immediately if Saved tab is active
      this.renderEnhancedSavedHub();
    },

    injectCompareButtonInDetail(propId) {
      const statusPills = document.querySelector('#propertyDetailBody .detail-status-pills');
      if (!statusPills || document.getElementById('detailCompareToggleBtn')) return;

      const isSelected = compareIds.includes(propId);
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.id = 'detailCompareToggleBtn';
      btn.className = 'detail-badge-green';
      btn.style.cursor = 'pointer';
      btn.style.border = '1px solid #1B5E3A';
      btn.textContent = isSelected ? '✓ In Compare' : '+ Compare';
      btn.onclick = (e) => {
        e.stopPropagation();
        this.toggleCompare(propId);
        const nowSel = compareIds.includes(propId);
        btn.textContent = nowSel ? '✓ In Compare' : '+ Compare';
      };
      statusPills.appendChild(btn);
    },

    /* ======================================================================
       ENHANCED SAVED PROPERTIES HUB (WITH FILTER PILLS & COMPARE BUTTONS)
       ====================================================================== */
    setSavedModeFilter(mode) {
      savedModeFilter = mode;
      this.renderEnhancedSavedHub();
    },

    renderEnhancedSavedHub() {
      const container = document.getElementById('savedListingsContainer');
      if (!container) return;

      const savedIds = JSON.parse(localStorage.getItem('bhumigo_saved_ids') || '[]');
      const allProps = this.getAllAvailableProperties();
      const savedProps = allProps.filter((p) => savedIds.includes(p.id));

      if (savedProps.length === 0) {
        container.innerHTML = `
          <div class="empty-state-card">
            <div class="empty-icon-circle">♥</div>
            <h3>No Saved Properties Yet</h3>
            <p>Kisi bhi room, flat ya plot ke heart icon par tap karke save karein, phir 2 properties ko side-by-side compare karein.</p>
            <button type="button" class="promo-cta-btn" onclick="BhumiApp.switchTab('home')">Explore Properties</button>
          </div>
        `;
        return;
      }

      const filteredSaved = savedProps.filter((p) => savedModeFilter === 'all' || p.mode === savedModeFilter);

      const toolbarHTML = `
        <div class="saved-hub-toolbar">
          <div class="saved-filter-pills">
            <button type="button" class="saved-mini-pill ${savedModeFilter === 'all' ? 'active' : ''}" onclick="BhumiCompare.setSavedModeFilter('all')">All (${savedProps.length})</button>
            <button type="button" class="saved-mini-pill ${savedModeFilter === 'rent' ? 'active' : ''}" onclick="BhumiCompare.setSavedModeFilter('rent')">Rent</button>
            <button type="button" class="saved-mini-pill ${savedModeFilter === 'buy' ? 'active' : ''}" onclick="BhumiCompare.setSavedModeFilter('buy')">Buy</button>
          </div>
          <span class="saved-compare-hint">Select 2 to Compare</span>
        </div>
      `;

      const cardsHTML = filteredSaved
        .map((item) => {
          const isSelected = compareIds.includes(item.id);
          const baseCard = window.BhumiApp.buildPropertyCardHTML(item, true);
          return `
            <div class="saved-card-shell">
              ${baseCard}
              <button
                type="button"
                class="card-compare-toggle-btn ${isSelected ? 'selected' : ''}"
                onclick="event.stopPropagation(); BhumiCompare.toggleCompare('${item.id}')"
              >
                ${isSelected ? '✓ Selected' : '⇄ Compare'}
              </button>
            </div>
          `;
        })
        .join('');

      container.innerHTML = `
        ${toolbarHTML}
        ${
          filteredSaved.length === 0
            ? '<div class="empty-state-card"><p>Is category mein koi saved property nahi hai.</p></div>'
            : cardsHTML
        }
      `;
    },

    /* ======================================================================
       COMPARE SELECTION & 60FPS FLOATING DOCK
       ====================================================================== */
    toggleCompare(id) {
      const idx = compareIds.indexOf(id);
      if (idx !== -1) {
        compareIds.splice(idx, 1);
        window.BhumiApp.showToast('Removed from Compare');
      } else {
        if (compareIds.length >= 2) {
          // Replace oldest selection smoothly so user is never stuck
          compareIds.shift();
        }
        compareIds.push(id);
        window.BhumiApp.showToast(
          compareIds.length === 2
            ? '2 Properties Ready! Tap Compare Now'
            : 'Added! Select 1 more property to compare'
        );
      }

      this.saveCompareSelection();
      if (window.BhumiApp) {
        const savedTabActive = document.getElementById('view-saved')?.classList.contains('active');
        if (savedTabActive) this.renderEnhancedSavedHub();
      }
    },

    clearSelection() {
      compareIds = [];
      this.saveCompareSelection();
      const savedTabActive = document.getElementById('view-saved')?.classList.contains('active');
      if (savedTabActive) this.renderEnhancedSavedHub();
      window.BhumiApp.showToast('Compare list cleared');
    },

    syncFloatingDock() {
      const dock = document.getElementById('compareFloatingDock');
      const slotsEl = document.getElementById('compareDockSlots');
      const launchBtn = document.getElementById('compareLaunchBtn');
      if (!dock || !slotsEl || !launchBtn) return;

      // Clean out any deleted property IDs
      compareIds = compareIds.filter((id) => Boolean(this.getPropById(id)));

      if (compareIds.length === 0) {
        dock.classList.remove('visible');
        return;
      }

      dock.classList.add('visible');
      const p1 = this.getPropById(compareIds[0]);
      const p2 = compareIds[1] ? this.getPropById(compareIds[1]) : null;

      const slot1HTML = p1
        ? `<div class="dock-slot-pill"><img src="${p1.image}" alt="" /><span>${window.BhumiSecurity.sanitize(p1.title)}</span></div>`
        : '';

      const slot2HTML = p2
        ? `<div class="dock-slot-pill"><img src="${p2.image}" alt="" /><span>${window.BhumiSecurity.sanitize(p2.title)}</span></div>`
        : `<div class="dock-slot-empty">+ Pick 2nd</div>`;

      slotsEl.innerHTML = `${slot1HTML}${slot2HTML}`;
      launchBtn.textContent = p2 ? 'Compare Now (2/2)' : 'Compare (1/2)';
    },

    /* ======================================================================
       FULL-SCREEN 60FPS SIDE-BY-SIDE COMPARE STAGE
       ====================================================================== */
    openCompareStage(fromHistory = false) {
      const allProps = this.getAllAvailableProperties();
      if (allProps.length < 2) {
        window.BhumiApp.showToast('Compare karne ke liye kam se kam 2 properties chahiye');
        return;
      }

      // Auto-fill 2nd slot if user tapped Compare with only 1 selected
      if (compareIds.length === 0) {
        compareIds = [allProps[0].id, allProps[1].id];
        this.saveCompareSelection();
      } else if (compareIds.length === 1) {
        const firstProp = this.getPropById(compareIds[0]);
        const companion =
          allProps.find((p) => p.id !== compareIds[0] && firstProp && p.mode === firstProp.mode) ||
          allProps.find((p) => p.id !== compareIds[0]);
        if (companion) {
          compareIds.push(companion.id);
          this.saveCompareSelection();
        }
      }

      const propA = this.getPropById(compareIds[0]);
      const propB = this.getPropById(compareIds[1]);
      if (!propA || !propB) return;

      this.renderComparisonMatrix(propA, propB);

      const stage = document.getElementById('comparePropertiesStage');
      if (stage) {
        stage.classList.add('open');
        stage.setAttribute('aria-hidden', 'false');
      }
      isCompareStageOpen = true;

      if (!fromHistory) {
        try {
          window.history.pushState(
            { bhumiCompare: [...compareIds] },
            'Compare Properties — Bhumi-Go',
            `?compare=${propA.id},${propB.id}`
          );
        } catch (e) {}
      }
    },

    closeCompareStage(fromPopState = false) {
      const stage = document.getElementById('comparePropertiesStage');
      if (stage) {
        stage.classList.remove('open');
        stage.setAttribute('aria-hidden', 'true');
      }
      isCompareStageOpen = false;

      if (!fromPopState && window.location.search.includes('compare=')) {
        try {
          window.history.pushState({}, 'Bhumi-Go', window.location.pathname);
        } catch (e) {}
      }
    },

    parseSqFtNumber(areaStr) {
      if (!areaStr) return 0;
      const numMatch = String(areaStr).replace(/,/g, '').match(/(\d+(\.\d+)?)/);
      return numMatch ? parseFloat(numMatch[1]) : 0;
    },

    renderComparisonMatrix(p1, p2) {
      const body = document.getElementById('compareStageBody');
      const footer = document.getElementById('compareStageFooter');
      if (!body || !footer) return;

      // Determine smart best-value winners
      const v1 = Number(p1.priceValue) || 0;
      const v2 = Number(p2.priceValue) || 0;
      const cheaperA = v1 > 0 && v2 > 0 && v1 < v2;
      const cheaperB = v1 > 0 && v2 > 0 && v2 < v1;

      const area1 = this.parseSqFtNumber(p1.area);
      const area2 = this.parseSqFtNumber(p2.area);
      const largerA = area1 > 0 && area2 > 0 && area1 > area2;
      const largerB = area1 > 0 && area2 > 0 && area2 > area1;

      const am1 = p1.amenities || [];
      const am2 = p2.amenities || [];
      const moreAmA = am1.length > am2.length;
      const moreAmB = am2.length > am1.length;

      // Collect unique amenities across both properties for side-by-side matrix
      const combinedAmenities = Array.from(new Set([...am1, ...am2]));

      body.scrollTop = 0;
      body.innerHTML = `
        <!-- Dual Sticky Header Cards with 1-Tap Property Swap -->
        <div class="compare-dual-cards-grid">
          <div class="compare-col-card">
            <div class="compare-col-img-box">
              <img src="${p1.image}" alt="${window.BhumiSecurity.sanitize(p1.title)}" />
              <button type="button" class="compare-swap-btn" onclick="BhumiCompare.openSwapPicker(0)">⇄ Change</button>
            </div>
            <div class="compare-col-body">
              <div class="compare-col-price">${p1.priceText}${p1.priceUnit}</div>
              <div class="compare-col-title">${window.BhumiSecurity.sanitize(p1.title)}</div>
              <div class="compare-col-loc">📍 ${window.BhumiSecurity.sanitize(p1.location)}</div>
            </div>
          </div>

          <div class="compare-col-card">
            <div class="compare-col-img-box">
              <img src="${p2.image}" alt="${window.BhumiSecurity.sanitize(p2.title)}" />
              <button type="button" class="compare-swap-btn" onclick="BhumiCompare.openSwapPicker(1)">⇄ Change</button>
            </div>
            <div class="compare-col-body">
              <div class="compare-col-price">${p2.priceText}${p2.priceUnit}</div>
              <div class="compare-col-title">${window.BhumiSecurity.sanitize(p2.title)}</div>
              <div class="compare-col-loc">📍 ${window.BhumiSecurity.sanitize(p2.location)}</div>
            </div>
          </div>
        </div>

        <!-- Core Specs & Financial Matrix -->
        <div class="compare-matrix-card">
          <div class="compare-row-block">
            <div class="compare-row-label">${p1.mode === 'rent' ? 'Monthly Rent' : 'Total Price'}</div>
            <div class="compare-row-values">
              <div class="compare-val-cell ${cheaperA ? 'winner' : ''}">
                ${p1.priceText}${p1.priceUnit}
                ${cheaperA ? '<span class="winner-mini-tag">✓ Better Budget</span>' : ''}
              </div>
              <div class="compare-val-cell ${cheaperB ? 'winner' : ''}">
                ${p2.priceText}${p2.priceUnit}
                ${cheaperB ? '<span class="winner-mini-tag">✓ Better Budget</span>' : ''}
              </div>
            </div>
          </div>

          <div class="compare-row-block">
            <div class="compare-row-label">Total Area &amp; Size</div>
            <div class="compare-row-values">
              <div class="compare-val-cell ${largerA ? 'winner' : ''}">
                ${window.BhumiSecurity.sanitize(p1.area)}
                ${largerA ? '<span class="winner-mini-tag">✓ More Space</span>' : ''}
              </div>
              <div class="compare-val-cell ${largerB ? 'winner' : ''}">
                ${window.BhumiSecurity.sanitize(p2.area)}
                ${largerB ? '<span class="winner-mini-tag">✓ More Space</span>' : ''}
              </div>
            </div>
          </div>

          <div class="compare-row-block">
            <div class="compare-row-label">Deposit / Registry Term</div>
            <div class="compare-row-values">
              <div class="compare-val-cell">${window.BhumiSecurity.sanitize(p1.depositText || 'Direct Term')}</div>
              <div class="compare-val-cell">${window.BhumiSecurity.sanitize(p2.depositText || 'Direct Term')}</div>
            </div>
          </div>

          <div class="compare-row-block">
            <div class="compare-row-label">Configuration &amp; Baths</div>
            <div class="compare-row-values">
              <div class="compare-val-cell">${p1.beds} • ${p1.baths}</div>
              <div class="compare-val-cell">${p2.beds} • ${p2.baths}</div>
            </div>
          </div>

          <div class="compare-row-block">
            <div class="compare-row-label">Furnishing &amp; Floor</div>
            <div class="compare-row-values">
              <div class="compare-val-cell">${window.BhumiSecurity.sanitize(p1.furnishing || 'Semi-Furnished')}<br><small style="color:#56685E;">${window.BhumiSecurity.sanitize(p1.floorInfo || '')}</small></div>
              <div class="compare-val-cell">${window.BhumiSecurity.sanitize(p2.furnishing || 'Semi-Furnished')}<br><small style="color:#56685E;">${window.BhumiSecurity.sanitize(p2.floorInfo || '')}</small></div>
            </div>
          </div>

          <div class="compare-row-block">
            <div class="compare-row-label">Preferred Tenant / Buyer</div>
            <div class="compare-row-values">
              <div class="compare-val-cell">${window.BhumiSecurity.sanitize(p1.preferredTenant || 'All Welcome')}</div>
              <div class="compare-val-cell">${window.BhumiSecurity.sanitize(p2.preferredTenant || 'All Welcome')}</div>
            </div>
          </div>

          <div class="compare-row-block">
            <div class="compare-row-label">Direct Owner &amp; Brokerage</div>
            <div class="compare-row-values">
              <div class="compare-val-cell winner">${window.BhumiSecurity.sanitize(p1.ownerName)}<span class="winner-mini-tag">0% Brokerage</span></div>
              <div class="compare-val-cell winner">${window.BhumiSecurity.sanitize(p2.ownerName)}<span class="winner-mini-tag">0% Brokerage</span></div>
            </div>
          </div>
        </div>

        <!-- Facilities & Amenities Side-by-Side Matrix -->
        <div class="compare-matrix-card">
          <div style="padding:11px 12px;border-bottom:1px solid var(--border-subtle);display:flex;justify-content:space-between;align-items:center;">
            <strong style="font-size:13px;">Facilities Comparison</strong>
            <span class="subpage-badge">${moreAmA ? '#1 Has More' : moreAmB ? '#2 Has More' : 'Equal Features'}</span>
          </div>
          ${combinedAmenities
            .map((am) => {
              const has1 = am1.some((a) => a.toLowerCase().includes(am.toLowerCase().slice(0, 7)));
              const has2 = am2.some((a) => a.toLowerCase().includes(am.toLowerCase().slice(0, 7)));
              return `
                <div class="amenity-compare-row">
                  <div class="${has1 ? 'am-check-yes' : 'am-check-no'}">${has1 ? '✓ Yes' : '—'}</div>
                  <div class="am-center-name">${window.BhumiSecurity.sanitize(am)}</div>
                  <div class="${has2 ? 'am-check-yes' : 'am-check-no'}">${has2 ? '✓ Yes' : '—'}</div>
                </div>
              `;
            })
            .join('')}
        </div>
      `;

      footer.innerHTML = `
        <button type="button" class="compare-cta-col" onclick="BhumiCompare.openSelectedDetail('${p1.id}')">
          Contact #1 (${p1.id}) →
        </button>
        <button type="button" class="compare-cta-col alt" onclick="BhumiCompare.openSelectedDetail('${p2.id}')">
          Contact #2 (${p2.id}) →
        </button>
      `;
    },

    openSelectedDetail(id) {
      this.closeCompareStage();
      if (window.BhumiPropertyDetail) {
        window.BhumiPropertyDetail.open(id);
      }
    },

    /**
     * Allows user to swap Slot 0 or Slot 1 property right inside the Compare Screen
     */
    openSwapPicker(slotIndex) {
      const allProps = this.getAllAvailableProperties();
      const otherId = compareIds[slotIndex === 0 ? 1 : 0];
      const candidates = allProps.filter((p) => p.id !== otherId);

      const listHTML = candidates
        .map(
          (p) => `
          <div class="owner-lead-row-card" style="cursor:pointer;" onclick="BhumiCompare.applySwap(${slotIndex}, '${p.id}')">
            <div style="display:flex;align-items:center;gap:10px;min-width:0;">
              <img src="${p.image}" alt="" style="width:46px;height:46px;border-radius:10px;object-fit:cover;flex-shrink:0;" />
              <div class="lead-seeker-meta" style="min-width:0;">
                <h4 style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${window.BhumiSecurity.sanitize(p.title)}</h4>
                <p>${p.priceText}${p.priceUnit} • ${window.BhumiSecurity.sanitize(p.location)}</p>
              </div>
            </div>
            <span class="subpage-badge">Select</span>
          </div>
        `
        )
        .join('');

      window.BhumiApp.openBottomSheet(`
        <h3 style="font-size:16px;font-weight:800;margin-bottom:4px;">Select Property #${slotIndex + 1}</h3>
        <p style="font-size:12px;color:#56685E;margin-bottom:12px;">Side-by-side compare karne ke liye property chunein</p>
        ${listHTML}
      `);
    },

    applySwap(slotIndex, newPropId) {
      compareIds[slotIndex] = newPropId;
      this.saveCompareSelection();
      window.BhumiApp.closeBottomSheet();
      const p1 = this.getPropById(compareIds[0]);
      const p2 = this.getPropById(compareIds[1]);
      if (p1 && p2) {
        this.renderComparisonMatrix(p1, p2);
      }
    },

    shareComparisonWhatsApp() {
      const p1 = this.getPropById(compareIds[0]);
      const p2 = this.getPropById(compareIds[1]);
      if (!p1 || !p2) return;

      const text =
        `🏡 *Bhumi-Go Property Comparison (0% Brokerage)*\n\n` +
        `1️⃣ *${p1.title}*\n` +
        `💰 ${p1.priceText}${p1.priceUnit} | 📐 ${p1.area} | 📍 ${p1.location}\n\n` +
        `2️⃣ *${p2.title}*\n` +
        `💰 ${p2.priceText}${p2.priceUnit} | 📐 ${p2.area} | 📍 ${p2.location}\n\n` +
        `👉 Compare & Contact Direct Owners on Bhumi-Go: ${window.location.origin}${window.location.pathname}`;

      if (navigator.share) {
        navigator.share({ title: 'Bhumi-Go Property Comparison', text }).catch(() => {});
      } else if (navigator.clipboard) {
        navigator.clipboard.writeText(text);
        window.BhumiApp.showToast('Comparison summary copied for WhatsApp!');
      }
    },

    bindBrowserHistory() {
      window.addEventListener('popstate', (event) => {
        if (event.state && Array.isArray(event.state.bhumiCompare)) {
          compareIds = event.state.bhumiCompare.slice(0, 2);
          this.openCompareStage(true);
        } else if (isCompareStageOpen) {
          this.closeCompareStage(true);
        }
      });
    }
  };

  window.BhumiCompare = BhumiCompare;
  document.addEventListener('DOMContentLoaded', () => BhumiCompare.init());
})(window);
