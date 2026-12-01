/**
 * ============================================================================
 * BHUMI-GO BATCH 17 — GOOGLE ADSENSE & CUSTOM LOCAL BANNER AD ENGINE
 * - Plugs into Master Admin Console ("Ads & Banners" Tab)
 * - 3 Monetization Slots: 'home_middle', 'more_hub', 'detail_bottom'
 * - Each slot supports: OFF | Google AdSense | Custom Local Business Banner
 * - Strict URL Protocol Sanitizer (Blocks javascript: XSS in custom ad links)
 * - Home Promo Banner Live Text & CTA Editor (Before & After Login Banners)
 * ============================================================================
 */

(function (window) {
  'use strict';

  const ADS_STORAGE_KEY = 'bhumigo_monetization_config_v1';

  const DEFAULT_ADS_CONFIG = {
    adsenseClientId: '', // e.g. ca-pub-1234567890123456
    slots: {
      home_middle: {
        id: 'home_middle',
        label: 'Home Screen (Below Featured Carousel)',
        mode: 'off', // 'off' | 'adsense' | 'custom'
        adsenseSlotId: '',
        bannerTitle: 'Shifting Home? Book Mini-Truck @ ₹699',
        bannerTagline: 'Verified Patna Packers & Movers • Fast Delivery',
        bannerImage: 'https://images.unsplash.com/photo-1600518464441-9154a4dea21b?auto=format&fit=crop&w=300&q=80',
        bannerCta: 'Book Now',
        bannerUrl: 'https://wa.me/919835412090?text=Hi%2C%20I%20saw%20your%20shifting%20ad%20on%20Bhumi-Go',
        clicksCount: 0
      },
      more_hub: {
        id: 'more_hub',
        label: 'More Features Hub (Bottom Banner)',
        mode: 'off',
        adsenseSlotId: '',
        bannerTitle: 'Home Loan @ 8.35% p.a. Instant Approval',
        bannerTagline: 'Zero processing fee for Bhumi-Go plot & flat buyers',
        bannerImage: 'https://images.unsplash.com/photo-1560518883-ce09059eeffa?auto=format&fit=crop&w=300&q=80',
        bannerCta: 'Check Eligibility',
        bannerUrl: 'https://bhumi-go.pages.dev/?tool=emi-calculator',
        clicksCount: 0
      },
      detail_bottom: {
        id: 'detail_bottom',
        label: 'Property Detail Page (Above Owner Report)',
        mode: 'off',
        adsenseSlotId: '',
        bannerTitle: 'Modular Kitchen & Interior Starting ₹49,999',
        bannerTagline: 'Free 3D home design visit in Patna & Danapur',
        bannerImage: 'https://images.unsplash.com/photo-1556911220-bff31c812dba?auto=format&fit=crop&w=300&q=80',
        bannerCta: 'Get Quote',
        bannerUrl: 'https://wa.me/919835076543?text=Hi%2C%20Need%20interior%20quote%20from%20Bhumi-Go',
        clicksCount: 0
      }
    },
    promoBanners: {
      beforeTitle: 'List Your Property for Free',
      beforeSub: 'Reach thousands of direct tenants & buyers',
      beforeBtn: 'Post a property',
      afterTitle: 'Find Your Next Home',
      afterSub: 'Explore a wider range of direct listings',
      afterBtn: 'Start your search'
    }
  };

  let adsState = JSON.parse(JSON.stringify(DEFAULT_ADS_CONFIG));
  let adsenseScriptInjected = false;

  const BhumiAdsEngine = {
    init() {
      this.loadConfig();
      this.registerInAdminPanel();
      this.hookIntoDetailRender();
      this.applyPromoBannerTexts();
      this.renderAllActiveAdSlots();
    },

    loadConfig() {
      try {
        const saved = JSON.parse(localStorage.getItem(ADS_STORAGE_KEY) || 'null');
        if (saved && saved.slots) {
          adsState = {
            adsenseClientId: saved.adsenseClientId || '',
            slots: {
              home_middle: { ...DEFAULT_ADS_CONFIG.slots.home_middle, ...(saved.slots.home_middle || {}) },
              more_hub: { ...DEFAULT_ADS_CONFIG.slots.more_hub, ...(saved.slots.more_hub || {}) },
              detail_bottom: { ...DEFAULT_ADS_CONFIG.slots.detail_bottom, ...(saved.slots.detail_bottom || {}) }
            },
            promoBanners: { ...DEFAULT_ADS_CONFIG.promoBanners, ...(saved.promoBanners || {}) }
          };
        }
      } catch (e) {}
    },

    saveConfig() {
      try {
        localStorage.setItem(ADS_STORAGE_KEY, JSON.stringify(adsState));
      } catch (e) {}
      this.applyPromoBannerTexts();
      this.renderAllActiveAdSlots();
    },

    getConfig() {
      return adsState;
    },

    /**
     * Strict URL sanitizer allowing only safe https:// or http:// links
     */
    sanitizeSafeHttpUrl(rawUrl) {
      const trimmed = (rawUrl || '').trim();
      if (/^https?:\/\//i.test(trimmed)) {
        return trimmed;
      }
      return 'https://bhumi-go.pages.dev/';
    },

    registerInAdminPanel() {
      window.BhumiAdminModules = window.BhumiAdminModules || {};
      window.BhumiAdminModules.ads = (mountEl) => {
        this.renderAdminAdsManager(mountEl);
      };
    },

    hookIntoDetailRender() {
      if (!window.BhumiPropertyDetail) return;
      const origOpen = window.BhumiPropertyDetail.open.bind(window.BhumiPropertyDetail);
      window.BhumiPropertyDetail.open = (id, fromHistory = false) => {
        origOpen(id, fromHistory);
        this.renderSingleSlot('detail_bottom', 'adSlotPropertyDetail');
      };
    },

    /* ======================================================================
       LIVE PROMO BANNER TEXT UPDATER
       ====================================================================== */
    applyPromoBannerTexts() {
      const pb = adsState.promoBanners;
      const s = window.BhumiSecurity.sanitize;

      const bTitle = document.getElementById('promoBeforeTitle');
      const bSub = document.getElementById('promoBeforeSub');
      const bBtn = document.getElementById('promoBeforeBtn');

      const aTitle = document.getElementById('promoAfterTitle');
      const aSub = document.getElementById('promoAfterSub');
      const aBtn = document.getElementById('promoAfterBtn');

      if (bTitle) bTitle.textContent = pb.beforeTitle;
      if (bSub) bSub.textContent = pb.beforeSub;
      if (bBtn) bBtn.textContent = pb.beforeBtn;

      if (aTitle) aTitle.textContent = pb.afterTitle;
      if (aSub) aSub.textContent = pb.afterSub;
      if (aBtn) aBtn.textContent = pb.afterBtn;
    },

    /* ======================================================================
       LIVE AD SLOT RENDERER (ADSENSE + CUSTOM NATIVE SPONSOR BANNER)
       ====================================================================== */
    renderAllActiveAdSlots() {
      this.renderSingleSlot('home_middle', 'adSlotHomeMiddle');
      this.renderSingleSlot('more_hub', 'adSlotMoreHub');
      this.renderSingleSlot('detail_bottom', 'adSlotPropertyDetail');
    },

    ensureAdSenseLibraryLoaded(clientId) {
      if (adsenseScriptInjected || !/^ca-pub-\d{10,20}$/.test(clientId)) return;
      adsenseScriptInjected = true;
      const script = document.createElement('script');
      script.async = true;
      script.crossOrigin = 'anonymous';
      script.src = `https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${encodeURIComponent(clientId)}`;
      document.head.appendChild(script);
    },

    renderSingleSlot(slotKey, domId) {
      const mount = document.getElementById(domId);
      const slot = adsState.slots[slotKey];
      if (!mount || !slot) return;

      if (slot.mode === 'off') {
        mount.innerHTML = '';
        return;
      }

      if (slot.mode === 'adsense') {
        const client = (adsState.adsenseClientId || '').trim();
        const adSlot = (slot.adsenseSlotId || '').trim();
        if (!/^ca-pub-\d{10,20}$/.test(client) || !/^\d{6,15}$/.test(adSlot)) {
          mount.innerHTML = '';
          return;
        }
        this.ensureAdSenseLibraryLoaded(client);
        mount.innerHTML = `
          <div class="adsense-slot-frame">
            <span class="adsense-micro-label">Advertisement</span>
            <ins class="adsbygoogle"
                 style="display:block"
                 data-ad-client="${client}"
                 data-ad-slot="${adSlot}"
                 data-ad-format="auto"
                 data-full-width-responsive="true"></ins>
          </div>
        `;
        try {
          (window.adsbygoogle = window.adsbygoogle || []).push({});
        } catch (e) {}
        return;
      }

      if (slot.mode === 'custom') {
        const s = window.BhumiSecurity.sanitize;
        const safeHref = this.sanitizeSafeHttpUrl(slot.bannerUrl);
        const safeImg = this.sanitizeSafeHttpUrl(slot.bannerImage);

        mount.innerHTML = `
          <a href="${safeHref}" target="_blank" rel="noopener noreferrer sponsored" class="native-sponsor-banner" onclick="BhumiAdsEngine.trackBannerClick('${slotKey}')">
            <div class="ns-media-thumb">
              <img src="${safeImg}" alt="${s(slot.bannerTitle)}" loading="lazy" />
            </div>
            <div class="ns-content-col">
              <span class="ns-sponsor-pill">Sponsored Partner</span>
              <div class="ns-title">${s(slot.bannerTitle)}</div>
              <div class="ns-tagline">${s(slot.bannerTagline)}</div>
            </div>
            <span class="ns-cta-chip">${s(slot.bannerCta || 'View')}</span>
          </a>
        `;
      }
    },

    trackBannerClick(slotKey) {
      if (!adsState.slots[slotKey]) return;
      adsState.slots[slotKey].clicksCount = (Number(adsState.slots[slotKey].clicksCount) || 0) + 1;
      try {
        localStorage.setItem(ADS_STORAGE_KEY, JSON.stringify(adsState));
      } catch (e) {}
    },

    /* ======================================================================
       MASTER ADMIN CONSOLE: ADS, BANNERS & PROMO EDITOR UI
       ====================================================================== */
    renderAdminAdsManager(mountEl) {
      if (!mountEl) return;
      const s = window.BhumiSecurity.sanitize;
      const pb = adsState.promoBanners;

      const slotsHTML = Object.values(adsState.slots)
        .map((slot) => {
          const isActive = slot.mode !== 'off';
          return `
            <div class="admin-slot-card ${isActive ? 'active-slot' : ''}">
              <div class="admin-card-head">
                <strong style="font-size:13px;color:#13221B;">${slot.label}</strong>
                <span class="admin-badge ${isActive ? '' : 'red'}">
                  ${slot.mode === 'off' ? 'OFF' : slot.mode === 'adsense' ? 'ADSENSE LIVE' : `BANNER (${slot.clicksCount || 0} Clicks)`}
                </span>
              </div>

              <div class="slot-mode-selector">
                <button type="button" class="slot-mode-btn ${slot.mode === 'off' ? 'active' : ''}" onclick="BhumiAdsEngine.setSlotMode('${slot.id}', 'off')">
                  Off (Hidden)
                </button>
                <button type="button" class="slot-mode-btn ${slot.mode === 'adsense' ? 'active' : ''}" onclick="BhumiAdsEngine.setSlotMode('${slot.id}', 'adsense')">
                  Google AdSense
                </button>
                <button type="button" class="slot-mode-btn ${slot.mode === 'custom' ? 'active' : ''}" onclick="BhumiAdsEngine.setSlotMode('${slot.id}', 'custom')">
                  Local Banner
                </button>
              </div>

              ${
                slot.mode === 'adsense'
                  ? `
                  <div class="auth-form-group" style="margin-bottom:0;">
                    <label class="auth-field-label">AdSense Ad Unit Slot ID (Digits Only)</label>
                    <div class="auth-input-box">
                      <input
                        type="text"
                        class="auth-text-input"
                        placeholder="e.g. 9876543210"
                        value="${s(slot.adsenseSlotId)}"
                        oninput="BhumiAdsEngine.updateSlotField('${slot.id}', 'adsenseSlotId', this.value)"
                      />
                    </div>
                  </div>
                `
                  : slot.mode === 'custom'
                  ? `
                  <div class="tool-grid-2">
                    <div>
                      <label class="auth-field-label">Banner Headline</label>
                      <input type="text" class="tool-number-input" value="${s(slot.bannerTitle)}" oninput="BhumiAdsEngine.updateSlotField('${slot.id}', 'bannerTitle', this.value)" />
                    </div>
                    <div>
                      <label class="auth-field-label">Button Text</label>
                      <input type="text" class="tool-number-input" value="${s(slot.bannerCta)}" oninput="BhumiAdsEngine.updateSlotField('${slot.id}', 'bannerCta', this.value)" />
                    </div>
                  </div>
                  <div class="auth-form-group">
                    <label class="auth-field-label">Subtitle / Offer Line</label>
                    <div class="auth-input-box">
                      <input type="text" class="auth-text-input" value="${s(slot.bannerTagline)}" oninput="BhumiAdsEngine.updateSlotField('${slot.id}', 'bannerTagline', this.value)" />
                    </div>
                  </div>
                  <div class="tool-grid-2" style="margin-bottom:0;">
                    <div>
                      <label class="auth-field-label">Image URL (HTTPS)</label>
                      <input type="url" class="tool-number-input" value="${s(slot.bannerImage)}" oninput="BhumiAdsEngine.updateSlotField('${slot.id}', 'bannerImage', this.value)" />
                    </div>
                    <div>
                      <label class="auth-field-label">WhatsApp / Site Link</label>
                      <input type="url" class="tool-number-input" value="${s(slot.bannerUrl)}" oninput="BhumiAdsEngine.updateSlotField('${slot.id}', 'bannerUrl', this.value)" />
                    </div>
                  </div>
                `
                  : ''
              }
            </div>
          `;
        })
        .join('');

      mountEl.innerHTML = `
        <!-- Global Google AdSense Publisher ID -->
        <div class="tool-work-card">
          <div class="tool-card-heading">
            <span>Google AdSense Publisher Setup</span>
            <span class="subpage-badge">Future Monetization</span>
          </div>
          <label class="auth-field-label">AdSense Publisher Client ID (ca-pub-...)</label>
          <div style="display:flex;gap:8px;">
            <input
              type="text"
              id="adminAdsensePubInput"
              class="tool-number-input"
              placeholder="ca-pub-XXXXXXXXXXXXXXXX"
              value="${s(adsState.adsenseClientId)}"
            />
            <button type="button" class="promo-cta-btn" style="height:42px;white-space:nowrap;" onclick="BhumiAdsEngine.saveAdSenseClient()">
              Save ID
            </button>
          </div>
        </div>

        <!-- 3 Ad Slots Control -->
        <div class="section-header-row">
          <h3 class="section-heading">App Ad Slots (ON / OFF)</h3>
          <button type="button" class="see-all-green-link" onclick="BhumiAdsEngine.saveAndNotify()">Apply All ✓</button>
        </div>
        ${slotsHTML}

        <!-- Home Promo Banner Live Text Editor -->
        <div class="tool-work-card">
          <div class="tool-card-heading">
            <span>Home Screen Promo Banner Editor</span>
            <span class="subpage-badge">No-Code Edit</span>
          </div>

          <div class="auth-form-group">
            <label class="auth-field-label">Guest Banner Headline (Before Login)</label>
            <div class="auth-input-box">
              <input type="text" class="auth-text-input" value="${s(pb.beforeTitle)}" oninput="BhumiAdsEngine.updatePromoField('beforeTitle', this.value)" />
            </div>
          </div>
          <div class="tool-grid-2">
            <div>
              <label class="auth-field-label">Guest Subtitle</label>
              <input type="text" class="tool-number-input" value="${s(pb.beforeSub)}" oninput="BhumiAdsEngine.updatePromoField('beforeSub', this.value)" />
            </div>
            <div>
              <label class="auth-field-label">Guest CTA Button</label>
              <input type="text" class="tool-number-input" value="${s(pb.beforeBtn)}" oninput="BhumiAdsEngine.updatePromoField('beforeBtn', this.value)" />
            </div>
          </div>

          <div class="auth-form-group">
            <label class="auth-field-label">Logged-In Banner Headline (After Login)</label>
            <div class="auth-input-box">
              <input type="text" class="auth-text-input" value="${s(pb.afterTitle)}" oninput="BhumiAdsEngine.updatePromoField('afterTitle', this.value)" />
            </div>
          </div>
          <div class="tool-grid-2">
            <div>
              <label class="auth-field-label">Logged-In Subtitle</label>
              <input type="text" class="tool-number-input" value="${s(pb.afterSub)}" oninput="BhumiAdsEngine.updatePromoField('afterSub', this.value)" />
            </div>
            <div>
              <label class="auth-field-label">Logged-In CTA</label>
              <input type="text" class="tool-number-input" value="${s(pb.afterBtn)}" oninput="BhumiAdsEngine.updatePromoField('afterBtn', this.value)" />
            </div>
          </div>

          <button type="button" class="promo-cta-btn full-w" onclick="BhumiAdsEngine.saveAndNotify()">
            ✓ Save &amp; Publish Banner Changes
          </button>
        </div>
      `;
    },

    setSlotMode(slotId, mode) {
      if (!adsState.slots[slotId]) return;
      adsState.slots[slotId].mode = mode;
      this.saveConfig();
      window.BhumiSecurity.logAdminAction('master_admin', 'SET_AD_SLOT_MODE', slotId, `Set mode to ${mode}`);
      const mount = document.getElementById('adminAdsEngineMount');
      if (mount) this.renderAdminAdsManager(mount);
      window.BhumiApp.showToast(`Ad Slot "${slotId}" set to ${mode.toUpperCase()}`);
    },

    updateSlotField(slotId, key, val) {
      if (!adsState.slots[slotId]) return;
      adsState.slots[slotId][key] = val;
      this.saveConfig();
    },

    updatePromoField(key, val) {
      adsState.promoBanners[key] = val;
      this.saveConfig();
    },

    saveAdSenseClient() {
      const val = (document.getElementById('adminAdsensePubInput')?.value || '').trim();
      adsState.adsenseClientId = val;
      this.saveConfig();
      window.BhumiSecurity.logAdminAction('master_admin', 'UPDATE_ADSENSE_ID', 'adsense', 'Updated AdSense Publisher ID');
      window.BhumiApp.showToast('AdSense Publisher ID Saved ✓');
    },

    saveAndNotify() {
      this.saveConfig();
      window.BhumiSecurity.logAdminAction('master_admin', 'SAVE_MONETIZATION', 'ads_banners', 'Saved ads & promo banner settings');
      window.BhumiApp.showToast('All Ads & Home Banners Published Live ✓');
    }
  };

  window.BhumiAdsEngine = BhumiAdsEngine;
  document.addEventListener('DOMContentLoaded', () => BhumiAdsEngine.init());
})(window);
