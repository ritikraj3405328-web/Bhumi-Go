/**
 * ============================================================================
 * BHUMI-GO BATCH 1 CORE ENGINE
 * - Exact Before-Login Home Screen (Rent/Buy Combined + 5 Categories)
 * - 60fps Tab Transitions + Saved Favorites Persistence
 * - 5th Bottom Tab "More Features" Hub (SEO & Growth Tools Preview)
 * ============================================================================
 */

(function (window) {
  'use strict';

  const SAMPLE_PROPERTIES = [
    {
      id: 'BG-101',
      title: 'Modern 3BHK Independent Floor with Balcony',
      category: 'all',
      mode: 'rent',
      priceText: '₹14,500',
      priceUnit: '/month',
      priceValue: 14500,
      statusLabel: 'For Rent',
      location: 'Boring Road, Patna',
      beds: '3 Beds',
      area: '1,450 sq.ft',
      baths: '2 Baths',
      isNew: true,
      featured: true,
      ownerName: 'Rajesh Verma',
      image: 'https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=800&q=80'
    },
    {
      id: 'BG-102',
      title: 'Premium 2BHK Semi-Furnished Apartment',
      category: 'apartment',
      mode: 'rent',
      priceText: '₹11,000',
      priceUnit: '/month',
      priceValue: 11000,
      statusLabel: 'For Rent',
      location: 'Kankarbagh Main Road, Patna',
      beds: '2 Beds',
      area: '1,120 sq.ft',
      baths: '2 Baths',
      isNew: true,
      featured: true,
      ownerName: 'Sunita Devi',
      image: 'https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?auto=format&fit=crop&w=800&q=80'
    },
    {
      id: 'BG-103',
      title: 'Single & Double Room PG for Students (Wi-Fi)',
      category: 'room',
      mode: 'rent',
      priceText: '₹4,500',
      priceUnit: '/month',
      priceValue: 4500,
      statusLabel: 'For Rent',
      location: 'Rajendra Nagar, Patna',
      beds: '1 Room',
      area: '240 sq.ft',
      baths: '1 Bath',
      isNew: false,
      featured: true,
      ownerName: 'Manoj Kumar',
      image: 'https://images.unsplash.com/photo-1595526114035-0d45ed16cfbf?auto=format&fit=crop&w=800&q=80'
    },
    {
      id: 'BG-104',
      title: 'East-Facing Residential Corner Plot (20ft Road)',
      category: 'plot',
      mode: 'buy',
      priceText: '₹38.5 Lakh',
      priceUnit: '',
      priceValue: 3850000,
      statusLabel: 'For Sale',
      location: 'Bailey Road, Danapur',
      beds: '2 Kattha',
      area: '2,722 sq.ft',
      baths: 'Registry Ready',
      isNew: true,
      featured: true,
      ownerName: 'Alok Singh',
      image: 'https://images.unsplash.com/photo-1500382017468-9049fed747ef?auto=format&fit=crop&w=800&q=80'
    },
    {
      id: 'BG-105',
      title: 'Ground Floor Commercial Shop / Office Space',
      category: 'commercial',
      mode: 'rent',
      priceText: '₹18,000',
      priceUnit: '/month',
      priceValue: 18000,
      statusLabel: 'For Rent',
      location: 'Ashiana Digha Road, Patna',
      beds: 'Main Road',
      area: '650 sq.ft',
      baths: '1 Washroom',
      isNew: true,
      featured: true,
      ownerName: 'Vikram Jha',
      image: 'https://images.unsplash.com/photo-1497366216548-37526070297c?auto=format&fit=crop&w=800&q=80'
    },
    {
      id: 'BG-106',
      title: 'Newly Built 4BHK Duplex Villa with Car Parking',
      category: 'all',
      mode: 'buy',
      priceText: '₹82 Lakh',
      priceUnit: '',
      priceValue: 8200000,
      statusLabel: 'For Sale',
      location: 'Patliputra Colony, Patna',
      beds: '4 Beds',
      area: '2,200 sq.ft',
      baths: '3 Baths',
      isNew: true,
      featured: true,
      ownerName: 'Dr. R. K. Sinha',
      image: 'https://images.unsplash.com/photo-1613490493576-7fde63acd811?auto=format&fit=crop&w=800&q=80'
    }
  ];

  const MORE_FEATURES_HUB = [
    {
      id: 'unit-converter',
      title: 'Land Unit Converter',
      desc: 'Kattha, Dhur, Bigha, Gaj & Sq.Ft instant calculator',
      tag: 'Google SEO #1',
      batch: 11
    },
    {
      id: 'qr-tolet',
      title: 'QR TO-LET Gate Poster',
      desc: '1-Click printable A4 gate poster with live QR code',
      tag: 'Viral Tool',
      batch: 10
    },
    {
      id: 'rent-agreement',
      title: 'Rent Agreement PDF',
      desc: 'Free ready-to-print Rent Agreement & Police Form',
      tag: 'Free Legal',
      batch: 12
    },
    {
      id: 'emi-calculator',
      title: 'EMI & Stamp Duty Calc',
      desc: 'Home loan monthly EMI & registry kharch check',
      tag: 'Buyer Tool',
      batch: 13
    },
    {
      id: 'vastu-compass',
      title: 'Live Vastu Compass',
      desc: 'Ghar aur plot ki North-East disha check karein',
      tag: '60fps Sensor',
      batch: 13
    },
    {
      id: 'post-requirement',
      title: 'Post Your Requirement',
      desc: 'Apna budget daalein, owners khud room offer karenge',
      tag: 'Reverse Search',
      batch: 14
    },
    {
      id: 'roommate-finder',
      title: 'Roommate / Flatmate',
      desc: 'Students & bachelors ke liye verified room sharing',
      tag: 'Youth Hub',
      batch: 14
    },
    {
      id: 'shifting-services',
      title: 'Shifting & Local Help',
      desc: 'Tempo, Electrician, Plumber & Wi-Fi directory',
      tag: 'Local Utility',
      batch: 15
    }
  ];

  const state = {
    activeTab: 'home',
    selectedCategory: 'all',
    selectedMode: 'rent',
    searchQuery: '',
    sortOrder: 'default', // 'default' | 'low' | 'high'
    savedIds: JSON.parse(localStorage.getItem('bhumigo_saved_ids') || '[]')
  };

  let toastTimer = null;

  const BhumiApp = {
    init() {
      this.bindSearchEvents();
      this.renderAll();
      this.renderMoreFeaturesHub();
      this.updateSavedBadges();
    },

    bindSearchEvents() {
      const input = document.getElementById('homeSearchInput');
      const clearBtn = document.getElementById('searchClearBtn');

      if (!input) return;

      input.addEventListener('input', (e) => {
        const clean = window.BhumiSecurity.sanitizeQuery(e.target.value);
        state.searchQuery = clean.toLowerCase();
        if (clearBtn) {
          clearBtn.classList.toggle('hidden', state.searchQuery.length === 0);
        }
        this.renderListings();
      });

      if (clearBtn) {
        clearBtn.addEventListener('click', () => {
          input.value = '';
          state.searchQuery = '';
          clearBtn.classList.add('hidden');
          this.renderListings();
        });
      }
    },

    switchTab(tabName) {
      if (state.activeTab === tabName) return;
      state.activeTab = tabName;

      document.querySelectorAll('.page-view').forEach((view) => {
        view.classList.toggle('active', view.id === `view-${tabName}`);
      });

      document.querySelectorAll('.nav-tab').forEach((btn) => {
        btn.classList.toggle('active', btn.dataset.target === tabName);
      });

      const scrollBox = document.getElementById('appMainScroll');
      if (scrollBox) scrollBox.scrollTo({ top: 0, behavior: 'smooth' });

      if (tabName === 'saved') {
        this.renderSavedView();
      }
    },

    selectCategory(category, btnEl) {
      state.selectedCategory = category;
      document.querySelectorAll('.cat-item').forEach((item) => item.classList.remove('active'));
      if (btnEl) btnEl.classList.add('active');
      this.renderListings();
    },

    selectMode(mode, btnEl) {
      state.selectedMode = mode;
      document.querySelectorAll('.mode-pill').forEach((pill) => pill.classList.remove('active'));
      if (btnEl) btnEl.classList.add('active');
      this.renderListings();
    },

    cycleSort() {
      const label = document.getElementById('sortBtnLabel');
      if (state.sortOrder === 'default') {
        state.sortOrder = 'low';
        if (label) label.textContent = 'Low ₹';
        this.showToast('Sorted: Low to High Price');
      } else if (state.sortOrder === 'low') {
        state.sortOrder = 'high';
        if (label) label.textContent = 'High ₹';
        this.showToast('Sorted: High to Low Price');
      } else {
        state.sortOrder = 'default';
        if (label) label.textContent = 'Sort';
        this.showToast('Sorted: Featured First');
      }
      this.renderListings();
    },

    getFilteredProperties() {
      let list = SAMPLE_PROPERTIES.filter((item) => {
        const modeMatch = item.mode === state.selectedMode;
        const catMatch = state.selectedCategory === 'all' || item.category === state.selectedCategory;
        const queryMatch =
          !state.searchQuery ||
          item.title.toLowerCase().includes(state.searchQuery) ||
          item.location.toLowerCase().includes(state.searchQuery) ||
          item.id.toLowerCase().includes(state.searchQuery);
        return modeMatch && catMatch && queryMatch;
      });

      if (state.sortOrder === 'low') {
        list = [...list].sort((a, b) => a.priceValue - b.priceValue);
      } else if (state.sortOrder === 'high') {
        list = [...list].sort((a, b) => b.priceValue - a.priceValue);
      }
      return list;
    },

    renderAll() {
      this.renderListings();
      this.renderSavedView();
    },

    renderListings() {
      const filtered = this.getFilteredProperties();
      const featuredTrack = document.getElementById('featuredCarouselTrack');
      const verticalFeed = document.getElementById('verticalListingsFeed');
      const countChip = document.getElementById('featuredCountChip');

      // Show matching items in Featured Carousel (fallback to all in current mode if strict filter empty)
      const carouselItems = filtered.length > 0
        ? filtered
        : SAMPLE_PROPERTIES.filter((p) => p.mode === state.selectedMode);

      if (countChip) {
        countChip.textContent = `${carouselItems.length} Live`;
      }

      if (featuredTrack) {
        featuredTrack.innerHTML = carouselItems
          .map((item) => this.buildPropertyCardHTML(item, false))
          .join('');
      }

      if (verticalFeed) {
        if (filtered.length === 0) {
          verticalFeed.innerHTML = `
            <div class="empty-state-card">
              <h3>No Exact Match Found</h3>
              <p>Is category ya search mein abhi koi listing nahi mili. Filter reset karke dekhein.</p>
              <button type="button" class="promo-cta-btn" onclick="BhumiApp.resetFilters()">Reset Filters</button>
            </div>
          `;
        } else {
          verticalFeed.innerHTML = filtered
            .map((item) => this.buildPropertyCardHTML(item, true))
            .join('');
        }
      }
    },

    buildPropertyCardHTML(item, isVertical) {
      const isSaved = state.savedIds.includes(item.id);
      const safeTitle = window.BhumiSecurity.sanitize(item.title);
      const safeLoc = window.BhumiSecurity.sanitize(item.location);

      return `
        <article class="property-card ${isVertical ? 'vertical-card' : ''}" data-id="${item.id}" onclick="BhumiApp.openPropertyPreview('${item.id}')">
          <div class="card-media-box">
            <img class="card-media-img" src="${item.image}" alt="${safeTitle}" loading="lazy" />
            ${item.isNew ? '<span class="badge-new-pill">New</span>' : ''}
            <span class="badge-owner-pill">Direct Owner</span>
            <button
              type="button"
              class="card-heart-btn ${isSaved ? 'saved' : ''}"
              aria-label="Save property"
              onclick="event.stopPropagation(); BhumiApp.toggleSave('${item.id}')"
            >
              <svg width="15" height="15" viewBox="0 0 24 24" fill="${isSaved ? 'currentColor' : 'none'}" stroke="currentColor" stroke-width="2.2">
                <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"></path>
              </svg>
            </button>
          </div>
          <div class="card-body">
            <div class="card-price-row">
              <div class="card-price">${item.priceText}<span>${item.priceUnit}</span></div>
              <span class="card-status-tag">${item.statusLabel}</span>
            </div>
            <div class="card-title-line">${safeTitle}</div>
            <div class="card-location-row">
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2">
                <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"></path>
                <circle cx="12" cy="10" r="3"></circle>
              </svg>
              <span>${safeLoc}</span>
            </div>
            <div class="card-specs-row">
              <span class="spec-chip">${item.beds}</span>
              <span class="spec-chip">${item.area}</span>
              <span class="spec-chip">${item.baths}</span>
            </div>
          </div>
        </article>
      `;
    },

    toggleSave(id) {
      if (!window.BhumiSecurity.checkRateLimit('save_toggle', 15, 10000)) {
        this.showToast('Thoda ruk kar try karein');
        return;
      }

      const idx = state.savedIds.indexOf(id);
      if (idx === -1) {
        state.savedIds.push(id);
        this.showToast('Saved to Favorites ♥');
      } else {
        state.savedIds.splice(idx, 1);
        this.showToast('Removed from Saved');
      }

      localStorage.setItem('bhumigo_saved_ids', JSON.stringify(state.savedIds));
      this.updateSavedBadges();
      this.renderListings();
      if (state.activeTab === 'saved') {
        this.renderSavedView();
      }
    },

    updateSavedBadges() {
      const count = state.savedIds.length;
      const navBadge = document.getElementById('savedNavBadge');
      const pageBadge = document.getElementById('savedTotalBadge');

      if (navBadge) {
        navBadge.textContent = String(count);
        navBadge.classList.toggle('hidden', count === 0);
      }
      if (pageBadge) {
        pageBadge.textContent = `${count} Saved`;
      }
    },

    renderSavedView() {
      const container = document.getElementById('savedListingsContainer');
      if (!container) return;

      const savedList = SAMPLE_PROPERTIES.filter((p) => state.savedIds.includes(p.id));
      if (savedList.length === 0) {
        container.innerHTML = `
          <div class="empty-state-card">
            <div class="empty-icon-circle">♥</div>
            <h3>No Saved Properties Yet</h3>
            <p>Kisi bhi ghar ya plot ke heart icon par tap karke yahan save karein.</p>
            <button type="button" class="promo-cta-btn" onclick="BhumiApp.switchTab('home')">Explore Properties</button>
          </div>
        `;
        return;
      }

      container.innerHTML = savedList
        .map((item) => this.buildPropertyCardHTML(item, true))
        .join('');
    },

    renderMoreFeaturesHub() {
      const grid = document.getElementById('moreFeaturesGrid');
      if (!grid) return;

      grid.innerHTML = MORE_FEATURES_HUB.map((feat) => `
        <button type="button" class="feature-hub-card" onclick="BhumiApp.openFeaturePreview('${feat.id}', '${feat.title}', ${feat.batch})">
          <div class="hub-icon-box">
            <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round">
              <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"></polygon>
            </svg>
          </div>
          <span class="hub-seo-pill">${feat.tag}</span>
          <div class="hub-card-title">${feat.title}</div>
          <div class="hub-card-desc">${feat.desc}</div>
        </button>
      `).join('');
    },

    resetFilters() {
      state.selectedCategory = 'all';
      state.searchQuery = '';
      const input = document.getElementById('homeSearchInput');
      const clearBtn = document.getElementById('searchClearBtn');
      if (input) input.value = '';
      if (clearBtn) clearBtn.classList.add('hidden');
      document.querySelectorAll('.cat-item').forEach((el, i) => el.classList.toggle('active', i === 0));
      this.renderListings();
    },

    scrollToAllListings() {
      const target = document.getElementById('allListingsAnchor');
      if (target) target.scrollIntoView({ behavior: 'smooth' });
    },

    triggerNearMe() {
      this.showToast('Showing Direct Owner Listings Near You');
    },

    openQuickFilterSheet() {
      this.openBottomSheet(`
        <h3 style="font-size:16px;font-weight:800;margin-bottom:6px;">Quick Filter (Batch 6 Full Slider)</h3>
        <p style="font-size:12px;color:#56685E;margin-bottom:14px;">Abhi Rent / Buy aur Category top bar se instantly filter ho raha hai. Batch 6 mein Budget Slider, Family/Bachelor aur Furnished filters add honge.</p>
        <div style="display:flex;gap:8px;">
          <button type="button" class="promo-cta-btn full-w" onclick="BhumiApp.closeBottomSheet()">Done</button>
        </div>
      `);
    },

    openAuthPrompt() {
      this.openBottomSheet(`
        <h3 style="font-size:16.5px;font-weight:800;margin-bottom:4px;">Login / Register on Bhumi-Go</h3>
        <p style="font-size:12px;color:#56685E;margin-bottom:14px;">Batch 2 mein sirf Naam + 10-digit Mobile Number + Math CAPTCHA se instant login aur After-Login dashboard active hoga.</p>
        <button type="button" class="promo-cta-btn full-w" onclick="BhumiApp.closeBottomSheet()">Got It</button>
      `);
    },

    handlePlusClick() {
      this.openBottomSheet(`
        <h3 style="font-size:16.5px;font-weight:800;margin-bottom:4px;">Post Property Free (+ Quick Wizard)</h3>
        <p style="font-size:12px;color:#56685E;margin-bottom:14px;">Top-right '+' button ready hai! Batch 5 mein 3-Step Easy Property Posting Form (Kattha/Sq.ft + Photo Validator) yahan khulega.</p>
        <button type="button" class="promo-cta-btn full-w" onclick="BhumiApp.closeBottomSheet()">Close</button>
      `);
    },

    openPropertyPreview(id) {
      const item = SAMPLE_PROPERTIES.find((p) => p.id === id);
      if (!item) return;
      this.openBottomSheet(`
        <img src="${item.image}" alt="${item.title}" style="width:100%;height:160px;object-fit:cover;border-radius:14px;margin-bottom:12px;" />
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:4px;">
          <strong style="font-size:17px;color:#13221B;">${item.priceText}${item.priceUnit}</strong>
          <span class="subpage-badge">Direct Owner: ${item.ownerName}</span>
        </div>
        <h3 style="font-size:14.5px;font-weight:700;margin-bottom:4px;">${item.title}</h3>
        <p style="font-size:12px;color:#56685E;margin-bottom:14px;">${item.location} • ${item.beds} • ${item.area}</p>
        <button type="button" class="promo-cta-btn full-w" onclick="BhumiApp.closeBottomSheet()">Full Detail Screen in Batch 4</button>
      `);
    },

    openFeaturePreview(id, title, batchNum) {
      this.openBottomSheet(`
        <span class="subpage-badge" style="display:inline-block;margin-bottom:8px;">Scheduled in Batch ${batchNum}</span>
        <h3 style="font-size:16.5px;font-weight:800;margin-bottom:6px;">${title}</h3>
        <p style="font-size:12.5px;color:#56685E;margin-bottom:16px;">Is tool ka dedicated full-screen 60fps page aur SEO landing route Batch ${batchNum} mein build hoga.</p>
        <button type="button" class="promo-cta-btn full-w" onclick="BhumiApp.closeBottomSheet()">Back to Hub</button>
      `);
    },

    openBottomSheet(html) {
      const backdrop = document.getElementById('sheetBackdrop');
      const panel = document.getElementById('bottomSheetPanel');
      const content = document.getElementById('bottomSheetContent');
      if (!backdrop || !panel || !content) return;

      content.innerHTML = html;
      backdrop.classList.add('open');
      panel.classList.add('open');
    },

    closeBottomSheet() {
      const backdrop = document.getElementById('sheetBackdrop');
      const panel = document.getElementById('bottomSheetPanel');
      if (backdrop) backdrop.classList.remove('open');
      if (panel) panel.classList.remove('open');
    },

    showToast(msg) {
      const toast = document.getElementById('appToast');
      if (!toast) return;
      toast.textContent = msg;
      toast.classList.add('show');
      clearTimeout(toastTimer);
      toastTimer = setTimeout(() => {
        toast.classList.remove('show');
      }, 2200);
    }
  };

  window.BhumiApp = BhumiApp;
  document.addEventListener('DOMContentLoaded', () => BhumiApp.init());
})(window);
