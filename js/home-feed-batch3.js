/**
 * ============================================================================
 * BHUMI-GO LIVE PROPERTY FEED, SMART SEARCH & VERIFIED 5-SHARE ENGINE (v3.4 — UNCUT)
 * - Real-Time Firebase Firestore Sync (properties + platform_config) with Zero localStorage
 * - Continuous 5G Retry for Public Firestore Stream (Works for Guest QR Scanners & Members)
 * - Exact Listing ID Search ('BG-365') Searches Across Both Rent & Sale Modes
 * - Verified Indian Inventory (10 Properties across Houses, Flats, Rooms/PG, Plots, Shops)
 *   with Real HD Property Photography + Automatic SVG Artwork Fallback
 * - Anti-Cheat WhatsApp Share Verification:
 *   Tracks real app-switch to WhatsApp + minimum 5-second send dwell time before
 *   crediting a share toward the 5-Share ★ Top Featured Reward
 * - Filters out 5-Report Auto-Suspended / Blocked Listings in Real-Time
 * - Smart Locality / Listing ID Autocomplete + Session Recent Searches
 * - 60fps Dual-Thumb Budget Range Slider + Multi-Criteria Filter Sheet with Live Count
 * - Cloud-Synced Heart Favorites (users/{uid}.savedIds) + 2-Slot Compare Bar Trigger
 * ============================================================================
 */

(function (window) {
  'use strict';

  /* ==========================================================================
     1. VERIFIED BASELINE INVENTORY WITH REAL HD PROPERTY PHOTOGRAPHY
     ========================================================================== */
  const VERIFIED_SEED_PROPERTIES = [
    {
      id: 'BG-101',
      ownerId: 'verified_owner_101',
      ownerName: 'Rajesh Verma',
      ownerMobile: '9835241890',
      title: 'Modern 3BHK Independent Floor with Wide Balcony',
      category: 'all',
      mode: 'rent',
      priceValue: 14500,
      priceText: '₹14,500',
      priceUnit: '/month',
      depositText: '₹14,500 (1 Month)',
      maintenanceText: 'Included',
      statusLabel: 'For Rent',
      location: 'Boring Road, Patna',
      beds: '3 Beds',
      configTag: '3BHK',
      area: '1,450 sq.ft',
      areaSqFt: 1450,
      baths: '2 Baths',
      furnishing: 'Semi-Furnished',
      floorInfo: '1st of 2 Floors',
      preferredTenant: 'Family / Working',
      availableFrom: 'Immediate',
      isNew: true,
      featuredPinned: true,
      moderationStatus: 'approved',
      availabilityStatus: 'active',
      amenities: [
        '24x7 Water Supply',
        'Separate Sub-Meter',
        'Bike / Car Parking',
        'Inverter Backup'
      ],
      landmarks: [
        { name: 'Boring Road Chauraha', dist: '450 m' },
        { name: 'Patna Junction Station', dist: '3.2 km' }
      ],
      description:
        'Spacious east-facing 3BHK independent floor near Boring Road Crossing with proper sunlight, modular kitchen fittings, and separate electricity sub-meter. 0% brokerage direct owner deal.',
      photos: [
        'https://images.unsplash.com/photo-1600596542815-ffad4c1539a9?auto=format&fit=crop&w=900&q=80',
        'https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?auto=format&fit=crop&w=900&q=80',
        'https://images.unsplash.com/photo-1595526114035-0d45ed16cfbf?auto=format&fit=crop&w=900&q=80'
      ]
    },
    {
      id: 'BG-102',
      ownerId: 'verified_owner_102',
      ownerName: 'Sunita Devi',
      ownerMobile: '9431087654',
      title: 'Premium 2BHK Semi-Furnished Family Apartment',
      category: 'apartment',
      mode: 'rent',
      priceValue: 11000,
      priceText: '₹11,000',
      priceUnit: '/month',
      depositText: '₹11,000 (1 Month)',
      maintenanceText: '₹500 / month',
      statusLabel: 'For Rent',
      location: 'Kankarbagh Main Road, Patna',
      beds: '2 Beds',
      configTag: '2BHK',
      area: '1,120 sq.ft',
      areaSqFt: 1120,
      baths: '2 Baths',
      furnishing: 'Semi-Furnished',
      floorInfo: '2nd of 4 Floors (Lift)',
      preferredTenant: 'Family Only',
      availableFrom: 'Immediate',
      isNew: true,
      featuredPinned: true,
      moderationStatus: 'approved',
      availabilityStatus: 'active',
      amenities: [
        '24x7 Water Supply',
        'Bike / Car Parking',
        'Inverter Backup'
      ],
      landmarks: [
        { name: 'Kankarbagh Tempo Stand', dist: '350 m' },
        { name: 'Mediversal Hospital', dist: '600 m' }
      ],
      description:
        'Peaceful 2BHK family flat in Kankarbagh colony with lift, CCTV gate security, and 24-hour boring water supply.',
      photos: [
        'https://images.unsplash.com/photo-1545324418-cc1a3fa10c00?auto=format&fit=crop&w=900&q=80',
        'https://images.unsplash.com/photo-1502672260266-1c1ef2d93688?auto=format&fit=crop&w=900&q=80',
        'https://images.unsplash.com/photo-1560448204-e02f11c3d0e2?auto=format&fit=crop&w=900&q=80'
      ]
    },
    {
      id: 'BG-103',
      ownerId: 'verified_owner_103',
      ownerName: 'Manoj Kumar',
      ownerMobile: '9934512098',
      title: 'Single & Double Room PG for Students (Fiber Wi-Fi)',
      category: 'room',
      mode: 'rent',
      priceValue: 4500,
      priceText: '₹4,500',
      priceUnit: '/month',
      depositText: '₹2,000 Refundable',
      maintenanceText: 'Wi-Fi + RO Included',
      statusLabel: 'For Rent',
      location: 'Rajendra Nagar, Patna',
      beds: '1 Room',
      configTag: '1 Room / 1RK',
      area: '240 sq.ft',
      areaSqFt: 240,
      baths: '1 Bath',
      furnishing: 'Fully Furnished',
      floorInfo: '1st Floor',
      preferredTenant: 'Students / Bachelors',
      availableFrom: 'Immediate',
      isNew: false,
      featuredPinned: true,
      moderationStatus: 'approved',
      availabilityStatus: 'active',
      amenities: [
        'High-Speed Wi-Fi',
        '24x7 Water Supply',
        'Inverter Backup',
        'Bike / Car Parking'
      ],
      landmarks: [
        { name: 'Bazar Samiti Coaching Hub', dist: '500 m' },
        { name: 'Rajendra Nagar Terminal', dist: '900 m' }
      ],
      description:
        'Study-friendly room for UPSC/BPSC/SSC students with bed, study table, chair, fiber Wi-Fi, and RO water included.',
      photos: [
        'https://images.unsplash.com/photo-1555854877-bab0e564b8d5?auto=format&fit=crop&w=900&q=80',
        'https://images.unsplash.com/photo-1505693416388-ac5ce068fe85?auto=format&fit=crop&w=900&q=80',
        'https://images.unsplash.com/photo-1540518614846-7eded433c457?auto=format&fit=crop&w=900&q=80'
      ]
    },
    {
      id: 'BG-104',
      ownerId: 'verified_owner_104',
      ownerName: 'Alok Singh',
      ownerMobile: '9835099112',
      title: 'East-Facing Residential Corner Plot (20ft Pitch Road)',
      category: 'plot',
      mode: 'buy',
      priceValue: 3850000,
      priceText: '₹38.5 Lakh',
      priceUnit: '',
      depositText: 'Direct Registry Ready',
      maintenanceText: 'Clear Dakhil-Kharij',
      statusLabel: 'For Sale',
      location: 'Bailey Road, Danapur',
      beds: '2 Kattha',
      configTag: 'Residential Plot',
      area: '2,722 sq.ft',
      areaSqFt: 2722,
      baths: 'Registry Ready',
      furnishing: 'Unfurnished / Bare',
      floorInfo: '20ft Wide Road',
      preferredTenant: 'Direct Buyer',
      availableFrom: 'Immediate Possession',
      isNew: true,
      featuredPinned: true,
      moderationStatus: 'approved',
      availabilityStatus: 'active',
      amenities: [
        '20ft Pitch Road',
        'Vastu Compliant'
      ],
      landmarks: [
        { name: 'Bailey Road Main Highway', dist: '1.1 km' },
        { name: 'Danapur Railway Station', dist: '2.5 km' }
      ],
      description:
        'Clear-title residential corner plot with 20ft front road, boundary wall done, and immediate Dakhil-Kharij mutation.',
      photos: [
        'https://images.unsplash.com/photo-1500382017468-9049fed747ef?auto=format&fit=crop&w=900&q=80',
        'https://images.unsplash.com/photo-1501854140801-50d01698950b?auto=format&fit=crop&w=900&q=80',
        'https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?auto=format&fit=crop&w=900&q=80'
      ]
    },
    {
      id: 'BG-105',
      ownerId: 'verified_owner_105',
      ownerName: 'Vikram Jha',
      ownerMobile: '9709123456',
      title: 'Ground Floor Main Road Commercial Shop / Clinic Space',
      category: 'commercial',
      mode: 'rent',
      priceValue: 18000,
      priceText: '₹18,000',
      priceUnit: '/month',
      depositText: '₹36,000 (2 Months)',
      maintenanceText: 'Zero Hidden Fee',
      statusLabel: 'For Rent',
      location: 'Ashiana Digha Road, Patna',
      beds: 'Main Road',
      configTag: 'Commercial Shop',
      area: '650 sq.ft',
      areaSqFt: 650,
      baths: '1 Washroom',
      furnishing: 'Unfurnished / Bare',
      floorInfo: 'Ground Floor Front',
      preferredTenant: 'Family / Working',
      availableFrom: 'Immediate',
      isNew: true,
      featuredPinned: false,
      moderationStatus: 'approved',
      availabilityStatus: 'active',
      amenities: [
        '24x7 Water Supply',
        'Bike / Car Parking',
        'Separate Sub-Meter'
      ],
      landmarks: [
        { name: 'Ashiana More', dist: '700 m' },
        { name: 'Passport Office', dist: '1.2 km' }
      ],
      description:
        'High-footfall main road ground floor shop with rolling shutter, front customer parking, and attached washroom.',
      photos: [
        'https://images.unsplash.com/photo-1497366216548-37526070297c?auto=format&fit=crop&w=900&q=80',
        'https://images.unsplash.com/photo-1497366811353-6870744d04b2?auto=format&fit=crop&w=900&q=80',
        'https://images.unsplash.com/photo-1524758631624-e2822e304c36?auto=format&fit=crop&w=900&q=80'
      ]
    },
    {
      id: 'BG-106',
      ownerId: 'verified_owner_106',
      ownerName: 'Dr. R. K. Sinha',
      ownerMobile: '9431209876',
      title: 'Newly Built 4BHK Duplex Villa with SUV Parking',
      category: 'all',
      mode: 'buy',
      priceValue: 8200000,
      priceText: '₹82 Lakh',
      priceUnit: '',
      depositText: 'Bank Loan Approved',
      maintenanceText: 'Freehold House',
      statusLabel: 'For Sale',
      location: 'Patliputra Colony, Patna',
      beds: '4 Beds',
      configTag: '4BHK+',
      area: '2,200 sq.ft',
      areaSqFt: 2200,
      baths: '3 Baths',
      furnishing: 'Fully Furnished',
      floorInfo: 'G + 1 Independent',
      preferredTenant: 'Bank Loan Ready',
      availableFrom: 'Immediate Possession',
      isNew: true,
      featuredPinned: true,
      moderationStatus: 'approved',
      availabilityStatus: 'active',
      amenities: [
        'Bike / Car Parking',
        '24x7 Water Supply',
        'Vastu Compliant',
        'Inverter Backup'
      ],
      landmarks: [
        { name: 'Patliputra Golambar', dist: '600 m' },
        { name: 'P&M Mall', dist: '1.4 km' }
      ],
      description:
        'Brand new Vastu-compliant 4BHK independent duplex house with covered SUV parking, private terrace, and modular kitchen.',
      photos: [
        'https://images.unsplash.com/photo-1564013799919-ab600027ffc6?auto=format&fit=crop&w=900&q=80',
        'https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=900&q=80',
        'https://images.unsplash.com/photo-1512917774080-9991f1c4c750?auto=format&fit=crop&w=900&q=80'
      ]
    },
    {
      id: 'BG-107',
      ownerId: 'verified_owner_107',
      ownerName: 'Priyanka Kumari',
      ownerMobile: '9123487650',
      title: 'Safe Girls PG & Single Rooms Near Coaching Hub',
      category: 'room',
      mode: 'rent',
      priceValue: 4000,
      priceText: '₹4,000',
      priceUnit: '/month',
      depositText: '₹2,000 Refundable',
      maintenanceText: 'Wi-Fi + CCTV Included',
      statusLabel: 'For Rent',
      location: 'Boring Canal Road, Patna',
      beds: '1 Room',
      configTag: '1 Room / 1RK',
      area: '210 sq.ft',
      areaSqFt: 210,
      baths: '1 Bath',
      furnishing: 'Fully Furnished',
      floorInfo: '2nd Floor (Family House)',
      preferredTenant: 'Girls PG',
      availableFrom: 'Immediate',
      isNew: true,
      featuredPinned: false,
      moderationStatus: 'approved',
      availabilityStatus: 'active',
      amenities: [
        'High-Speed Wi-Fi',
        '24x7 Water Supply',
        'Inverter Backup'
      ],
      landmarks: [
        { name: 'Boring Canal Road Coaching', dist: '250 m' },
        { name: 'Hartali More', dist: '750 m' }
      ],
      description:
        'Homely and secure girls PG in a family building with lady warden, 24x7 CCTV, RO drinking water, and high-speed fiber Wi-Fi.',
      photos: [
        'https://images.unsplash.com/photo-1540518614846-7eded433c457?auto=format&fit=crop&w=900&q=80',
        'https://images.unsplash.com/photo-1595526114035-0d45ed16cfbf?auto=format&fit=crop&w=900&q=80',
        'https://images.unsplash.com/photo-1505693416388-ac5ce068fe85?auto=format&fit=crop&w=900&q=80'
      ]
    },
    {
      id: 'BG-108',
      ownerId: 'verified_owner_108',
      ownerName: 'Santosh Prasad',
      ownerMobile: '9835678901',
      title: '1.5 Kattha Residential Plot Near Kumhrar Park',
      category: 'plot',
      mode: 'buy',
      priceValue: 2850000,
      priceText: '₹28.5 Lakh',
      priceUnit: '',
      depositText: 'Immediate Registry',
      maintenanceText: 'Mutation Ready',
      statusLabel: 'For Sale',
      location: 'Kumhrar, Patna City',
      beds: '1.5 Kattha',
      configTag: 'Residential Plot',
      area: '2,042 sq.ft',
      areaSqFt: 2042,
      baths: '16ft Road',
      furnishing: 'Unfurnished / Bare',
      floorInfo: '16ft Concrete Road',
      preferredTenant: 'Direct Buyer',
      availableFrom: 'Immediate Possession',
      isNew: false,
      featuredPinned: false,
      moderationStatus: 'approved',
      availabilityStatus: 'active',
      amenities: [
        'Vastu Compliant'
      ],
      landmarks: [
        { name: 'Kumhrar Archaeological Park', dist: '400 m' },
        { name: 'Agamkuan Flyover', dist: '1.3 km' }
      ],
      description:
        'Peaceful residential plot in developed colony near Kumhrar Park with 16ft road, drainage, and electricity pole right outside.',
      photos: [
        'https://images.unsplash.com/photo-1501854140801-50d01698950b?auto=format&fit=crop&w=900&q=80',
        'https://images.unsplash.com/photo-1500382017468-9049fed747ef?auto=format&fit=crop&w=900&q=80',
        'https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?auto=format&fit=crop&w=900&q=80'
      ]
    },
    {
      id: 'BG-109',
      ownerId: 'verified_owner_109',
      ownerName: 'Anil Kumar Sharma',
      ownerMobile: '9934011223',
      title: '1BHK Newly Painted Flat for Small Family / Working',
      category: 'apartment',
      mode: 'rent',
      priceValue: 7500,
      priceText: '₹7,500',
      priceUnit: '/month',
      depositText: '₹7,500 (1 Month)',
      maintenanceText: 'Included',
      statusLabel: 'For Rent',
      location: 'Saguna More, Danapur',
      beds: '1 Bed',
      configTag: '1BHK',
      area: '620 sq.ft',
      areaSqFt: 620,
      baths: '1 Bath',
      furnishing: 'Unfurnished / Bare',
      floorInfo: '1st Floor',
      preferredTenant: 'Family / Working',
      availableFrom: 'Immediate',
      isNew: true,
      featuredPinned: false,
      moderationStatus: 'approved',
      availabilityStatus: 'active',
      amenities: [
        '24x7 Water Supply',
        'Separate Sub-Meter',
        'Bike / Car Parking'
      ],
      landmarks: [
        { name: 'Saguna More Junction', dist: '500 m' },
        { name: 'Gola Road Turn', dist: '900 m' }
      ],
      description:
        'Freshly painted 1BHK set with spacious kitchen, balcony, separate sub-meter, and covered bike parking near Saguna More.',
      photos: [
        'https://images.unsplash.com/photo-1502672260266-1c1ef2d93688?auto=format&fit=crop&w=900&q=80',
        'https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?auto=format&fit=crop&w=900&q=80',
        'https://images.unsplash.com/photo-1560448204-e02f11c3d0e2?auto=format&fit=crop&w=900&q=80'
      ]
    },
    {
      id: 'BG-110',
      ownerId: 'verified_owner_110',
      ownerName: 'Maheshwari Devi',
      ownerMobile: '9431889900',
      title: '3BHK Ready-to-Move Builder Floor Apartment',
      category: 'apartment',
      mode: 'buy',
      priceValue: 5400000,
      priceText: '₹54 Lakh',
      priceUnit: '',
      depositText: 'Bank Loan Approved',
      maintenanceText: 'RERA Registered',
      statusLabel: 'For Sale',
      location: 'Gola Road, Bailey Road',
      beds: '3 Beds',
      configTag: '3BHK',
      area: '1,380 sq.ft',
      areaSqFt: 1380,
      baths: '2 Baths',
      furnishing: 'Semi-Furnished',
      floorInfo: '3rd of 5 Floors (Lift)',
      preferredTenant: 'Bank Loan Ready',
      availableFrom: 'Immediate Possession',
      isNew: true,
      featuredPinned: true,
      moderationStatus: 'approved',
      availabilityStatus: 'active',
      amenities: [
        'Bike / Car Parking',
        '24x7 Water Supply',
        'Inverter Backup',
        'Vastu Compliant'
      ],
      landmarks: [
        { name: 'Gola Road T-Point', dist: '650 m' },
        { name: 'St. Karen’s High School', dist: '1.1 km' }
      ],
      description:
        'Spacious 3BHK flat on Gola Road with reserved car parking, lift, power backup, and SBI/HDFC home loan approval.',
      photos: [
        'https://images.unsplash.com/photo-1512917774080-9991f1c4c750?auto=format&fit=crop&w=900&q=80',
        'https://images.unsplash.com/photo-1545324418-cc1a3fa10c00?auto=format&fit=crop&w=900&q=80',
        'https://images.unsplash.com/photo-1560448204-e02f11c3d0e2?auto=format&fit=crop&w=900&q=80'
      ]
    }
  ];

  const POPULAR_LOCALITIES = [
    'Boring Road',
    'Kankarbagh',
    'Rajendra Nagar',
    'Bailey Road',
    'Patliputra',
    'Ashiana Digha',
    'Danapur',
    'Kumhrar',
    'Gola Road',
    'Saguna More'
  ];

  const BUDGET_LIMITS = {
    rent: { min: 1000, max: 50000, step: 500 },
    buy: { min: 500000, max: 25000000, step: 100000 }
  };

  /* ==========================================================================
     2. IN-MEMORY STATE (ZERO LOCALSTORAGE CLIENT DATA)
     ========================================================================== */
  let cloudProperties = [];
  let adminModeration = {
    pinnedIds: ['BG-101', 'BG-104', 'BG-106'],
    suspendedIds: []
  };
  let adminMonetization = null;
  let userSavedIds = new Set();
  let compareSelectionIds = [];
  let sessionRecentSearches = [];

  // Anti-cheat WhatsApp share session tracker (requires real app switch + >= 5s send time)
  let pendingWhatsAppShare = null;
  let shareVisibilityListenerBound = false;

  let feedFilter = {
    mode: 'rent',
    category: 'all',
    searchQuery: '',
    minPrice: 1000,
    maxPrice: 50000,
    configs: [],
    tenants: [],
    furnishings: [],
    amenities: [],
    newOnly: false,
    sortBy: 'featured'
  };

  let sheetDraft = null;
  let firestoreUnsubProps = null;
  let firestoreUnsubConfig = null;
  let retryStreamBootTimer = null;
  let feedInitialized = false;

  const BhumiHomeFeed = {
    init() {
      if (feedInitialized) return;
      feedInitialized = true;
      this.upgradeHomeMarkup();
      this.bindSearchAndCategoryEvents();
      this.bindWhatsAppReturnVerifier();
      this.bindCloudListeners();
      this.renderAllHomeSections();
    },

    injectSingleProperty(propObj) {
      if (!propObj || !propObj.id) return;
      const idx = cloudProperties.findIndex((p) => p.id === propObj.id);
      if (idx !== -1) {
        cloudProperties[idx] = propObj;
      } else {
        cloudProperties.unshift(propObj);
      }
      this.renderAllHomeSections();
    },

    /* ========================================================================
       3. ANTI-CHEAT WHATSAPP SHARE VERIFICATION (APP SWITCH + >= 5 SEC DWELL)
       ======================================================================== */
    bindWhatsAppReturnVerifier() {
      if (shareVisibilityListenerBound) return;
      shareVisibilityListenerBound = true;

      document.addEventListener('visibilitychange', async () => {
        if (!pendingWhatsAppShare) return;

        if (document.hidden) {
          // User actually switched out of browser into WhatsApp
          pendingWhatsAppShare.leftAppAt = Date.now();
          return;
        }

        // User returned back to Bhumi-Go
        const attempt = pendingWhatsAppShare;
        pendingWhatsAppShare = null;

        const awayDurationMs = attempt.leftAppAt ? Date.now() - attempt.leftAppAt : 0;

        if (awayDurationMs < 5000) {
          window.BhumiRouter.showToast(
            '⚠️ Share cancel hua — WhatsApp par kisi ko send karke wapas aayein (min 5 sec)'
          );
          return;
        }

        if (window.BhumiCloud && typeof window.BhumiCloud.recordOtherListingShare === 'function') {
          await window.BhumiCloud.recordOtherListingShare(attempt.propId, attempt.ownerId);
        }
      });
    },

    /* ========================================================================
       4. UPGRADE HOME SCREEN CONTAINERS (VIRAL SHARE BAR + CAROUSEL + COMPARE)
       ======================================================================== */
    upgradeHomeMarkup() {
      const homeRoute = document.getElementById('route-home');
      const gridMount = document.getElementById('homeFeedGridMount');
      if (!homeRoute || !gridMount) return;

      const searchCluster = homeRoute.querySelector('.bg-search-cluster');
      if (searchCluster && !document.getElementById('homeSearchAutocompletePopover')) {
        const relWrap = document.createElement('div');
        relWrap.className = 'bg-search-wrapper-rel';
        searchCluster.parentNode.insertBefore(relWrap, searchCluster);
        relWrap.appendChild(searchCluster);

        const pop = document.createElement('div');
        pop.id = 'homeSearchAutocompletePopover';
        pop.className = 'bg-search-popover hidden';
        relWrap.appendChild(pop);
      }

      const firstSecHead = homeRoute.querySelector('.bg-sec-head');
      if (firstSecHead && !document.getElementById('homeActiveFiltersStrip')) {
        const chipsStrip = document.createElement('div');
        chipsStrip.id = 'homeActiveFiltersStrip';
        chipsStrip.className = 'active-filters-strip hidden';
        firstSecHead.parentNode.insertBefore(chipsStrip, firstSecHead);
      }

      if (firstSecHead && !document.getElementById('homeViralShareRewardBar')) {
        const shareRewardBar = document.createElement('div');
        shareRewardBar.id = 'homeViralShareRewardBar';
        firstSecHead.parentNode.insertBefore(shareRewardBar, firstSecHead);
      }

      if (firstSecHead && !document.getElementById('featuredCarouselMount')) {
        firstSecHead.innerHTML = `
          <div style="display:flex;align-items:center;gap:7px;">
            <h3 id="featuredSecTitle">★ Top Featured Listings</h3>
            <span class="bg-zero-pill" id="featuredLiveCount">0 Live</span>
          </div>
          <div class="featured-header-actions">
            <button type="button" class="carousel-nav-arrow" aria-label="Scroll Left" onclick="BhumiHomeFeed.scrollCarousel(-280)">←</button>
            <button type="button" class="carousel-nav-arrow" aria-label="Scroll Right" onclick="BhumiHomeFeed.scrollCarousel(280)">→</button>
          </div>
        `;

        const carouselWrap = document.createElement('div');
        carouselWrap.className = 'featured-section-wrapper';
        carouselWrap.innerHTML = `<div class="featured-horizontal-track" id="featuredCarouselMount"></div>`;
        gridMount.parentNode.insertBefore(carouselWrap, gridMount);

        const sponsorSlot = document.createElement('div');
        sponsorSlot.id = 'homeMiddleSponsorSlot';
        sponsorSlot.className = 'home-sponsor-slot';
        gridMount.parentNode.insertBefore(sponsorSlot, gridMount);

        const allHead = document.createElement('div');
        allHead.className = 'bg-sec-head';
        allHead.id = 'allDirectPropertiesAnchor';
        allHead.innerHTML = `
          <div style="display:flex;align-items:center;gap:7px;">
            <h3 id="directFeedHeading">Direct Owner Properties</h3>
            <span class="bg-zero-pill" id="directFeedCountPill">0 Found</span>
          </div>
          <span style="font-size:11px;font-weight:800;color:#1B5E3A;">0% Brokerage</span>
        `;
        gridMount.parentNode.insertBefore(allHead, gridMount);
      }

      const appRoot = document.getElementById('bhumigoAppRoot');
      if (appRoot && !document.getElementById('bgCompareFloatingDock')) {
        const dock = document.createElement('div');
        dock.id = 'bgCompareFloatingDock';
        dock.className = 'bg-compare-float-bar';
        appRoot.appendChild(dock);
      }
    },

    scrollCarousel(deltaX) {
      const track = document.getElementById('featuredCarouselMount');
      if (track) {
        track.scrollBy({ left: deltaX, behavior: 'smooth' });
      }
    },

    /* ========================================================================
       5. REAL-TIME FIRESTORE & AUTH SYNC (ZERO LOCALSTORAGE + 5G RETRY)
       ======================================================================== */
    bindCloudListeners() {
      if (window.BhumiCloud) {
        window.BhumiCloud.onAuthStateChange(async (user) => {
          this.attachFirestoreRealtimeStreams();
          if (!user) {
            userSavedIds.clear();
            this.renderAllHomeSections();
            return;
          }

          if (Array.isArray(user.savedIds)) {
            userSavedIds = new Set(user.savedIds);
          }
          this.renderAllHomeSections();
        });
      }

      // Continuous retry until Firestore SDK is ready so guest QR scanners also receive live properties
      this.attachFirestoreRealtimeStreams();
    },

    attachFirestoreRealtimeStreams() {
      const db = window.BhumiCloud ? window.BhumiCloud.getDb() : null;
      if (!db) {
        clearTimeout(retryStreamBootTimer);
        retryStreamBootTimer = setTimeout(() => this.attachFirestoreRealtimeStreams(), 350);
        return;
      }

      if (!firestoreUnsubProps) {
        firestoreUnsubProps = db
          .collection('properties')
          .limit(150)
          .onSnapshot(
            (snapshot) => {
              const liveList = [];
              snapshot.forEach((doc) => {
                liveList.push({ id: doc.id, ...doc.data() });
              });
              cloudProperties = liveList;
              this.renderAllHomeSections();

              if (window.BhumiDetailPage && window.BhumiRouter && window.BhumiRouter.isOverlayOpen('detail')) {
                const top = window.BhumiRouter.getTopOverlay();
                if (top && top.payload && top.payload.propertyId) {
                  window.BhumiDetailPage.renderDetailView(top.payload.propertyId);
                }
              }
            },
            () => {}
          );
      }

      if (!firestoreUnsubConfig) {
        firestoreUnsubConfig = db
          .collection('platform_config')
          .onSnapshot(
            (snapshot) => {
              snapshot.forEach((doc) => {
                if (doc.id === 'moderation') {
                  const d = doc.data() || {};
                  adminModeration.pinnedIds = Array.isArray(d.pinnedIds) ? d.pinnedIds : adminModeration.pinnedIds;
                  adminModeration.suspendedIds = Array.isArray(d.suspendedIds) ? d.suspendedIds : [];
                } else if (doc.id === 'monetization') {
                  adminMonetization = doc.data() || null;
                }
              });
              this.applyAdminPromoOverrides();
              this.renderHomeSponsorSlot();
              this.renderAllHomeSections();
            },
            () => {}
          );
      }
    },

    applyAdminPromoOverrides() {
      if (!adminMonetization || !adminMonetization.promoBanners) return;
      const pb = adminMonetization.promoBanners;
      const bCard = document.getElementById('homePromoBefore');
      const aCard = document.getElementById('homePromoAfter');
      if (bCard && pb.beforeTitle) {
        const h2 = bCard.querySelector('h1, h2');
        const p = bCard.querySelector('p');
        const btn = bCard.querySelector('button');
        if (h2) h2.textContent = pb.beforeTitle;
        if (p && pb.beforeSub) p.textContent = pb.beforeSub;
        if (btn && pb.beforeBtn) btn.textContent = pb.beforeBtn;
      }
      if (aCard && pb.afterTitle) {
        const h2 = aCard.querySelector('h2');
        const p = aCard.querySelector('p');
        const btn = aCard.querySelector('button');
        if (h2) h2.textContent = pb.afterTitle;
        if (p && pb.afterSub) p.textContent = pb.afterSub;
        if (btn && pb.afterBtn) btn.textContent = pb.afterBtn;
      }
    },

    renderHomeSponsorSlot() {
      const mount = document.getElementById('homeMiddleSponsorSlot');
      if (!mount) return;
      const slot = adminMonetization?.slots?.home_middle;
      if (!slot || slot.mode !== 'custom') {
        mount.innerHTML = '';
        return;
      }
      const s = BhumiSecurity.sanitize;
      const safeUrl = BhumiSecurity.sanitizeUrl(slot.bannerUrl) || '#home';
      mount.innerHTML = `
        <a href="${safeUrl}" target="_blank" rel="noopener noreferrer sponsored" class="home-sponsor-card">
          <div style="min-width:0;flex:1;">
            <span style="display:inline-block;font-size:9.5px;font-weight:800;background:#FEF3C7;color:#92400E;padding:2px 8px;border-radius:9999px;margin-bottom:4px;">SPONSORED PARTNER</span>
            <div style="font-size:14px;font-weight:800;color:#13221B;">${s(slot.bannerTitle)}</div>
            <div style="font-size:11.5px;color:#52665B;">${s(slot.bannerTagline)}</div>
          </div>
          <span class="bg-cta-green" style="flex-shrink:0;">${s(slot.bannerCta || 'Explore')}</span>
        </a>
      `;
    },

    renderViralShareRewardBar() {
      const mount = document.getElementById('homeViralShareRewardBar');
      if (!mount) return;

      const user = window.BhumiCloud ? window.BhumiCloud.getUser() : null;
      const prog = window.BhumiCloud ? window.BhumiCloud.getViralShareProgress() : { count: 0, target: 5, unlocked: false };

      if (user && prog.unlocked) {
        mount.innerHTML = `
          <div style="background:linear-gradient(135deg,#FEF3C7 0%,#FDE68A 100%);border:1.5px solid #F59E0B;border-radius:16px;padding:10px 14px;margin-bottom:12px;display:flex;align-items:center;justify-content:space-between;gap:10px;">
            <div style="min-width:0;">
              <strong style="display:block;font-size:12.5px;color:#78350F;">★ Top Featured Unlocked (5/5 Shared)</strong>
              <span style="font-size:11px;color:#92400E;">Aapki active listings app ke Top Featured mein dikh rahi hain!</span>
            </div>
            <button type="button" class="bg-cta-green" style="height:30px;padding:0 12px;font-size:11px;flex-shrink:0;" onclick="BhumiPostWizard.launchNewProperty()">
              + Post Listing
            </button>
          </div>
        `;
        return;
      }

      const countShown = Math.min(5, prog.count || 0);
      const nextStepNum = Math.min(5, countShown + 1);

      mount.innerHTML = `
        <div style="background:#FFFFFF;border:1.5px solid #CFE0D6;border-radius:16px;padding:10px 13px;margin-bottom:12px;display:flex;align-items:center;justify-content:space-between;gap:10px;box-shadow:var(--shadow-sm);">
          <div style="min-width:0;flex:1;">
            <div style="display:flex;align-items:center;gap:6px;margin-bottom:2px;">
              <strong style="font-size:12.5px;color:#13221B;">★ Free Top Featured Offer</strong>
              <span class="bg-zero-pill">${countShown}/5 Shared</span>
            </div>
            <span style="display:block;font-size:11px;color:#52665B;line-height:1.35;">
              Doosre owners ki 5 listings WhatsApp par send karein → Aapki listing Top Featured mein dikhegi!
            </span>
          </div>
          <button
            type="button"
            class="bg-cta-green"
            style="height:32px;padding:0 12px;font-size:11px;flex-shrink:0;"
            onclick="BhumiHomeFeed.quickShareNextUnshared()"
          >
            📤 Share (${nextStepNum}/5)
          </button>
        </div>
      `;
    },

    quickShareNextUnshared() {
      const user = window.BhumiCloud ? window.BhumiCloud.getUser() : null;
      const prog = window.BhumiCloud ? window.BhumiCloud.getViralShareProgress() : { sharedIds: [] };
      const all = this.getAllProperties();
      const candidate =
        all.find((p) => (!user || p.ownerId !== user.uid) && !prog.sharedIds.includes(p.id)) ||
        all.find((p) => !user || p.ownerId !== user.uid) ||
        all[0];

      if (candidate) {
        this.sharePropertyWhatsApp(candidate.id);
      }
    },

    async sharePropertyWhatsApp(propId) {
      const prop = this.getPropertyById(propId);
      if (!prop) return;

      const user = window.BhumiCloud ? window.BhumiCloud.getUser() : null;
      if (!user) {
        window.BhumiRouter.showToast('Share reward count karne ke liye Google se login karein');
        window.BhumiCloud.openGoogleLoginSheet(() => this.sharePropertyWhatsApp(propId));
        return;
      }

      if (prop.ownerId && prop.ownerId === user.uid) {
        window.BhumiRouter.showToast('Doosre owners ki 5 properties share karne par Top Featured unlock hota hai!');
        return;
      }

      const prog = window.BhumiCloud.getViralShareProgress();
      if (prog.sharedIds.includes(prop.id)) {
        window.BhumiRouter.showToast(
          prog.unlocked
            ? '★ Aapka Top Featured pehle se unlock hai!'
            : `Yeh property pehle hi share ho chuki hai (${prog.count}/5) — doosri property share karein`
        );
        return;
      }

      const origin =
        window.location.origin && window.location.origin.startsWith('http')
          ? `${window.location.origin}${window.location.pathname}`
          : 'https://bhumi-go.pages.dev/';
      const shareUrl = `${origin}#home/detail/${encodeURIComponent(prop.id)}?ref=${encodeURIComponent(user.uid)}`;
      const msg = encodeURIComponent(
        `🏡 *${prop.title}* (${prop.statusLabel})\n` +
        `💰 Price: ${prop.priceText}${prop.priceUnit || ''} (0% Brokerage)\n` +
        `📍 Location: ${prop.location}\n` +
        `👤 Direct Owner: ${prop.ownerName}\n` +
        `👉 Photos & Direct Contact: ${shareUrl}`
      );

      // Arm return-verification tracker; credit happens ONLY after real WhatsApp switch + >= 5s send time
      pendingWhatsAppShare = {
        propId: prop.id,
        ownerId: prop.ownerId,
        openedAt: Date.now(),
        leftAppAt: 0
      };

      window.BhumiRouter.showToast('WhatsApp khul raha hai — kisi contact/group ko send karke wapas aayein...');
      window.open(`https://wa.me/?text=${msg}`, '_blank', 'noopener');
    },

    /* ========================================================================
       6. UNIFIED PROPERTY INVENTORY & FILTERING ENGINE
       ======================================================================== */
    getAllProperties() {
      const map = new Map();
      VERIFIED_SEED_PROPERTIES.forEach((p) => map.set(p.id, p));
      cloudProperties.forEach((cp) => map.set(cp.id, cp));

      return Array.from(map.values()).filter((prop) => {
        if (adminModeration.suspendedIds.includes(prop.id)) return false;
        if (prop.moderationStatus === 'suspended') return false;
        if (Array.isArray(prop.reportedBy) && prop.reportedBy.length >= 5) return false;
        if (prop.availabilityStatus && prop.availabilityStatus !== 'active') return false;
        return true;
      });
    },

    getPropertyById(id) {
      const cleanId = decodeURIComponent(String(id || '')).split('?')[0].trim();
      if (!cleanId) return null;
      return this.getAllProperties().find((p) => p.id.toLowerCase() === cleanId.toLowerCase()) || null;
    },

    evaluateCriteria(criteria) {
      const all = this.getAllProperties();
      const bounds = BUDGET_LIMITS[criteria.mode] || BUDGET_LIMITS.rent;
      const rawQ = String(criteria.searchQuery || '').trim();
      const isExactIdLookup = /^bg-\d+/i.test(rawQ);

      let matches = all.filter((p) => {
        // When user types an exact Listing ID like "BG-365", search across BOTH Rent & Sale and ALL categories
        if (isExactIdLookup) {
          return p.id.toLowerCase().includes(rawQ.toLowerCase());
        }

        if (p.mode !== criteria.mode) return false;
        if (criteria.category !== 'all' && p.category !== criteria.category) return false;

        if (rawQ) {
          const q = rawQ.toLowerCase();
          const hay = `${p.id} ${p.title} ${p.location} ${p.ownerName} ${p.beds} ${p.area}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }

        const price = Number(p.priceValue) || 0;
        if (criteria.minPrice > bounds.min && price < criteria.minPrice) return false;
        if (criteria.maxPrice < bounds.max && price > criteria.maxPrice) return false;

        if (criteria.configs.length > 0) {
          const cfg = `${p.configTag || ''} ${p.beds || ''}`.toLowerCase();
          if (!criteria.configs.some((c) => cfg.includes(c.toLowerCase()))) return false;
        }

        if (criteria.tenants.length > 0) {
          const ten = (p.preferredTenant || '').toLowerCase();
          if (!criteria.tenants.some((t) => ten.includes(t.toLowerCase()))) return false;
        }

        if (criteria.furnishings.length > 0) {
          const furn = (p.furnishing || '').toLowerCase();
          if (!criteria.furnishings.some((f) => furn.includes(f.split(' ')[0].toLowerCase()))) return false;
        }

        if (criteria.amenities.length > 0) {
          const pAms = (p.amenities || []).map((a) => a.toLowerCase());
          const ok = criteria.amenities.every((reqAm) =>
            pAms.some((pa) => pa.includes(reqAm.toLowerCase().slice(0, 8)))
          );
          if (!ok) return false;
        }

        if (criteria.newOnly && !p.isNew) return false;

        return true;
      });

      if (criteria.sortBy === 'low') {
        matches = [...matches].sort((a, b) => (a.priceValue || 0) - (b.priceValue || 0));
      } else if (criteria.sortBy === 'high') {
        matches = [...matches].sort((a, b) => (b.priceValue || 0) - (a.priceValue || 0));
      } else if (criteria.sortBy === 'area') {
        matches = [...matches].sort((a, b) => (b.areaSqFt || 0) - (a.areaSqFt || 0));
      } else {
        matches = [...matches].sort((a, b) => {
          const aViral = a.viralFeatured ? 2 : 0;
          const bViral = b.viralFeatured ? 2 : 0;
          const aPin = adminModeration.pinnedIds.includes(a.id) || a.featuredPinned ? 1 : 0;
          const bPin = adminModeration.pinnedIds.includes(b.id) || b.featuredPinned ? 1 : 0;
          return bViral + bPin - (aViral + aPin);
        });
      }

      return matches;
    },

    /* ========================================================================
       7. BIND TOP BAR CONTROLS (SEARCH, CATEGORIES, MODE PILLS, SORT, FILTER)
       ======================================================================== */
    bindSearchAndCategoryEvents() {
      const searchInput = document.getElementById('globalSearchInput');
      const popover = document.getElementById('homeSearchAutocompletePopover');

      if (searchInput) {
        const pillBox = searchInput.closest('.pill-search-bar');
        if (pillBox && !document.getElementById('homeSearchClearBtn')) {
          const clearBtn = document.createElement('button');
          clearBtn.type = 'button';
          clearBtn.id = 'homeSearchClearBtn';
          clearBtn.className = 'search-clear-icon-btn hidden';
          clearBtn.setAttribute('aria-label', 'Clear search');
          clearBtn.textContent = '×';
          clearBtn.onclick = () => {
            searchInput.value = '';
            feedFilter.searchQuery = '';
            clearBtn.classList.add('hidden');
            this.renderAllHomeSections();
          };
          pillBox.appendChild(clearBtn);
        }

        searchInput.addEventListener('input', (e) => {
          const clean = BhumiSecurity.sanitizeQuery(e.target.value);
          feedFilter.searchQuery = clean;
          const cBtn = document.getElementById('homeSearchClearBtn');
          if (cBtn) cBtn.classList.toggle('hidden', clean.length === 0);
          this.renderAllHomeSections();
        });

        searchInput.addEventListener('focus', () => {
          if (popover) {
            this.renderSearchPopover();
            popover.classList.remove('hidden');
          }
        });

        searchInput.addEventListener('keydown', (e) => {
          if (e.key === 'Enter') {
            const clean = BhumiSecurity.sanitizeQuery(searchInput.value);
            if (clean.length >= 2 && !sessionRecentSearches.includes(clean)) {
              sessionRecentSearches.unshift(clean);
              sessionRecentSearches = sessionRecentSearches.slice(0, 5);
            }
            if (popover) popover.classList.add('hidden');
            searchInput.blur();
          }
        });
      }

      document.addEventListener('click', (e) => {
        const relWrap = document.querySelector('.bg-search-wrapper-rel');
        if (relWrap && popover && !relWrap.contains(e.target)) {
          popover.classList.add('hidden');
        }
      });

      document.querySelectorAll('.bg-cat-grid .cat-item-btn').forEach((btn) => {
        btn.onclick = () => {
          const cat = btn.dataset.cat || 'all';
          feedFilter.category = cat;
          document.querySelectorAll('.bg-cat-grid .cat-item-btn').forEach((b) => {
            b.classList.toggle('active', b === btn);
          });
          this.renderAllHomeSections();
        };
      });

      const rentPill = document.getElementById('modePillRent');
      const buyPill = document.getElementById('modePillBuy');
      if (rentPill) rentPill.onclick = () => this.switchMode('rent');
      if (buyPill) buyPill.onclick = () => this.switchMode('buy');

      const utilitySortBtn = document.querySelectorAll('.bg-pills-bar .bg-pill-chip')[2];
      if (utilitySortBtn) {
        utilitySortBtn.id = 'homeSortCycleBtn';
        utilitySortBtn.onclick = () => this.cycleSortOrder();
      }

      const beforeFilterBtn = document.getElementById('beforeFilterPill');
      const afterFilterSq = document.getElementById('homeAfterFilterSquare');
      if (beforeFilterBtn) {
        beforeFilterBtn.innerHTML = `
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><polygon points="22 3 2 3 10 12.46 10 19 14 21 14 12.46 22 3"/></svg>
          <span>Filter</span>
          <span class="filter-count-pill hidden" id="beforeFilterBadgeCount">0</span>
        `;
        beforeFilterBtn.onclick = () => this.openAdvanceFilterModal();
      }
      if (afterFilterSq) {
        afterFilterSq.innerHTML = `
          <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round">
            <line x1="4" y1="21" x2="4" y2="14"></line><line x1="4" y1="10" x2="4" y2="3"></line>
            <line x1="12" y1="21" x2="12" y2="12"></line><line x1="12" y1="8" x2="12" y2="3"></line>
            <line x1="20" y1="21" x2="20" y2="16"></line><line x1="20" y1="12" x2="20" y2="3"></line>
            <line x1="1" y1="14" x2="7" y2="14"></line><line x1="9" y1="8" x2="15" y2="8"></line>
            <line x1="17" y1="16" x2="23" y2="16"></line>
          </svg>
          <span class="filter-sq-counter hidden" id="afterFilterBadgeCount">0</span>
        `;
        afterFilterSq.onclick = () => this.openAdvanceFilterModal();
      }
    },

    switchMode(mode) {
      feedFilter.mode = mode === 'buy' ? 'buy' : 'rent';
      const bounds = BUDGET_LIMITS[feedFilter.mode];
      feedFilter.minPrice = bounds.min;
      feedFilter.maxPrice = bounds.max;

      const rentPill = document.getElementById('modePillRent');
      const buyPill = document.getElementById('modePillBuy');
      if (rentPill) rentPill.classList.toggle('active', feedFilter.mode === 'rent');
      if (buyPill) buyPill.classList.toggle('active', feedFilter.mode === 'buy');

      this.renderActiveFiltersStrip();
      this.renderAllHomeSections();
    },

    cycleSortOrder() {
      const btn = document.getElementById('homeSortCycleBtn');
      const span = btn ? btn.querySelector('span') : null;

      if (feedFilter.sortBy === 'featured') {
        feedFilter.sortBy = 'low';
        if (span) span.textContent = 'Price: Low';
        window.BhumiRouter.showToast('Sorted: Low to High ₹');
      } else if (feedFilter.sortBy === 'low') {
        feedFilter.sortBy = 'high';
        if (span) span.textContent = 'Price: High';
        window.BhumiRouter.showToast('Sorted: High to Low ₹');
      } else if (feedFilter.sortBy === 'high') {
        feedFilter.sortBy = 'area';
        if (span) span.textContent = 'Area: Big';
        window.BhumiRouter.showToast('Sorted: Largest Area First');
      } else {
        feedFilter.sortBy = 'featured';
        if (span) span.textContent = 'Sort';
        window.BhumiRouter.showToast('Sorted: Featured First');
      }
      this.renderAllHomeSections();
    },

    renderSearchPopover() {
      const pop = document.getElementById('homeSearchAutocompletePopover');
      if (!pop) return;

      const s = BhumiSecurity.sanitize;
      const recentBlock =
        sessionRecentSearches.length > 0
          ? `
          <div class="popover-sec-label"><span>Recent Session Searches</span></div>
          <div class="popover-chips-flex">
            ${sessionRecentSearches
              .map(
                (r) => `<button type="button" class="pop-loc-chip recent" onclick="BhumiHomeFeed.applySearchKeyword('${s(r)}')">🕒 ${s(r)}</button>`
              )
              .join('')}
          </div>
        `
          : '';

      pop.innerHTML = `
        ${recentBlock}
        <div class="popover-sec-label"><span>Popular Colonies &amp; Quick IDs</span></div>
        <div class="popover-chips-flex">
          ${POPULAR_LOCALITIES.map(
            (loc) => `<button type="button" class="pop-loc-chip" onclick="BhumiHomeFeed.applySearchKeyword('${loc}')">📍 ${loc}</button>`
          ).join('')}
          <button type="button" class="pop-loc-chip" onclick="BhumiHomeFeed.applySearchKeyword('Kattha')">📐 Kattha Plots</button>
          <button type="button" class="pop-loc-chip" onclick="BhumiHomeFeed.applySearchKeyword('BG-101')"># BG-101</button>
        </div>
      `;
    },

    applySearchKeyword(keyword) {
      const input = document.getElementById('globalSearchInput');
      const clearBtn = document.getElementById('homeSearchClearBtn');
      const pop = document.getElementById('homeSearchAutocompletePopover');

      feedFilter.searchQuery = BhumiSecurity.sanitizeQuery(keyword);
      if (input) input.value = feedFilter.searchQuery;
      if (clearBtn) clearBtn.classList.toggle('hidden', feedFilter.searchQuery.length === 0);
      if (pop) pop.classList.add('hidden');

      if (feedFilter.searchQuery && !sessionRecentSearches.includes(feedFilter.searchQuery)) {
        sessionRecentSearches.unshift(feedFilter.searchQuery);
        sessionRecentSearches = sessionRecentSearches.slice(0, 5);
      }

      this.renderAllHomeSections();
    },

    /* ========================================================================
       8. RENDER HOME SECTIONS (VIRAL REWARD + FEATURED CAROUSEL + FEED)
       ======================================================================== */
    renderAllHomeSections() {
      this.renderViralShareRewardBar();

      const results = this.evaluateCriteria(feedFilter);
      const carouselMount = document.getElementById('featuredCarouselMount');
      const gridMount = document.getElementById('homeFeedGridMount');
      const featCount = document.getElementById('featuredLiveCount');
      const feedCount = document.getElementById('directFeedCountPill');

      const allModeProps = this.getAllProperties().filter((p) => p.mode === feedFilter.mode);
      const featuredList = allModeProps
        .filter((p) => adminModeration.pinnedIds.includes(p.id) || p.featuredPinned || p.viralFeatured)
        .sort((a, b) => (b.viralFeatured ? 1 : 0) - (a.viralFeatured ? 1 : 0));
      const carouselSource = featuredList.length > 0 ? featuredList : allModeProps.slice(0, 4);

      if (featCount) featCount.textContent = `${carouselSource.length} Live`;
      if (feedCount) feedCount.textContent = `${results.length} Found`;

      if (carouselMount) {
        carouselMount.innerHTML = carouselSource
          .map((item) => this.buildPropertyCardHTML(item, true))
          .join('');
      }

      if (gridMount) {
        if (results.length === 0) {
          gridMount.innerHTML = `
            <div class="bg-empty-box" style="grid-column:1 / -1;">
              <div class="bg-empty-icon">🔍</div>
              <h3 style="font-size:16px;font-weight:800;margin-bottom:6px;">No Matching Properties Found</h3>
              <p style="font-size:12.5px;color:#52665B;margin-bottom:14px;">
                Is budget ya filter mein abhi koi ghar/plot nahi mila. Filters reset karke saari properties dekhein.
              </p>
              <button type="button" class="bg-cta-green" onclick="BhumiHomeFeed.resetAllFilters()">Reset All Filters</button>
            </div>
          `;
        } else {
          gridMount.innerHTML = results
            .map((item) => this.buildPropertyCardHTML(item, false))
            .join('');
        }
      }
    },

    buildPropertyCardHTML(item, isCarouselCard) {
      const s = BhumiSecurity.sanitize;
      const user = window.BhumiCloud ? window.BhumiCloud.getUser() : null;
      const isSaved = userSavedIds.has(item.id);
      const isCompared = compareSelectionIds.includes(item.id);
      const isPinned = adminModeration.pinnedIds.includes(item.id) || item.featuredPinned || item.viralFeatured;
      const isOwn = user && item.ownerId === user.uid;

      const firstPhoto = Array.isArray(item.photos) && item.photos.length > 0 ? item.photos[0] : '';
      const resolvedSrc = BhumiMedia.resolvePhoto(firstPhoto, item.category, item.location);
      const fallbackSrc = BhumiMedia.getArtworkDataUri(item.category, item.location);

      return `
        <article class="bg-prop-card" data-prop-id="${s(item.id)}" onclick="BhumiHomeFeed.openPropertyDetail('${s(item.id)}')">
          <div class="prop-card-media">
            <img src="${resolvedSrc}" alt="${s(item.title)}" loading="lazy" onerror="this.onerror=null;this.src='${fallbackSrc}';" />

            <div class="card-top-left-badges">
              ${item.isNew ? '<span class="badge-dark-glass">New</span>' : ''}
              ${isPinned && isCarouselCard ? '<span class="badge-featured-gold">★ Top Featured</span>' : ''}
              ${item.fieldVerified ? '<span class="badge-dark-glass" style="background:#1B5E3A;">✓ Verified</span>' : ''}
            </div>

            <button
              type="button"
              class="card-heart-circle ${isSaved ? 'is-saved' : ''}"
              aria-label="Save Property"
              onclick="event.stopPropagation(); BhumiHomeFeed.toggleCloudSave('${s(item.id)}')"
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="${isSaved ? 'currentColor' : 'none'}" stroke="currentColor" stroke-width="2.2">
                <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/>
              </svg>
            </button>

            <div class="card-bottom-media-bar">
              <span class="badge-direct-owner">Direct Owner</span>
              <div style="display:flex;align-items:center;gap:5px;">
                ${
                  !isOwn
                    ? `<button
                        type="button"
                        class="card-compare-mini-pill"
                        style="background:#1B5E3A;border-color:rgba(255,255,255,0.4);"
                        onclick="event.stopPropagation(); BhumiHomeFeed.sharePropertyWhatsApp('${s(item.id)}')"
                      >
                        📤 Share
                      </button>`
                    : ''
                }
                <button
                  type="button"
                  class="card-compare-mini-pill ${isCompared ? 'selected' : ''}"
                  onclick="event.stopPropagation(); BhumiHomeFeed.toggleCompareSlot('${s(item.id)}')"
                >
                  ${isCompared ? '✓ Added' : '⇄ Compare'}
                </button>
              </div>
            </div>
          </div>

          <div class="prop-card-content">
            <div class="prop-price-line">
              <div class="prop-price-val">${s(item.priceText)}<small>${s(item.priceUnit || '')}</small></div>
              <span class="bg-zero-pill">${s(item.statusLabel)}</span>
            </div>
            <div class="prop-title-text">${s(item.title)}</div>
            <div class="prop-loc-line">📍 ${s(item.location)}</div>
            <div class="prop-specs-footer">
              <span>${s(item.beds)}</span>
              <span>${s(item.area)}</span>
              <span>${s(item.baths)}</span>
            </div>
          </div>
        </article>
      `;
    },

    openPropertyDetail(propId) {
      if (typeof window.BhumiDetailPage === 'object' && typeof window.BhumiDetailPage.open === 'function') {
        window.BhumiDetailPage.open(propId);
        return;
      }

      const prop = this.getPropertyById(propId);
      if (!prop) return;
      const mount = document.getElementById('stageDetailMount');
      const s = BhumiSecurity.sanitize;
      const firstPhoto = Array.isArray(prop.photos) && prop.photos.length > 0 ? prop.photos[0] : '';
      const imgSrc = BhumiMedia.resolvePhoto(firstPhoto, prop.category, prop.location);

      if (mount) {
        mount.innerHTML = `
          <div style="max-width:680px;margin:0 auto;background:#FFFFFF;border-radius:20px;overflow:hidden;border:1px solid var(--border-subtle);box-shadow:var(--shadow-card);">
            <img src="${imgSrc}" alt="${s(prop.title)}" style="width:100%;height:240px;object-fit:cover;" />
            <div style="padding:18px;">
              <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;">
                <strong style="font-size:22px;font-weight:800;">${s(prop.priceText)}<small style="font-size:12px;color:#52665B;">${s(prop.priceUnit || '')}</small></strong>
                <span class="bg-zero-pill">ID: ${s(prop.id)} • 0% Brokerage</span>
              </div>
              <h2 style="font-size:17px;font-weight:800;margin-bottom:5px;">${s(prop.title)}</h2>
              <p style="font-size:13px;color:#52665B;margin-bottom:12px;">📍 ${s(prop.location)} • ${s(prop.beds)} • ${s(prop.area)}</p>
              <p style="font-size:13px;color:#13221B;line-height:1.5;margin-bottom:14px;">${s(prop.description)}</p>
              <div style="padding:12px;border-radius:14px;background:#EBF3EE;font-size:12.5px;font-weight:700;color:#1B5E3A;">
                Direct Owner: ${s(prop.ownerName)}
              </div>
            </div>
          </div>
        `;
      }
      window.BhumiRouter.openOverlay('detail', { propertyId: prop.id });
    },

    /* ========================================================================
       9. CLOUD-SYNCED HEART FAVORITES & COMPARE BAR
       ======================================================================== */
    async toggleCloudSave(propId) {
      const user = window.BhumiCloud ? window.BhumiCloud.getUser() : null;
      if (!user) {
        window.BhumiRouter.showToast('Property save karne ke liye Google se login karein');
        window.BhumiCloud.openGoogleLoginSheet(() => this.toggleCloudSave(propId));
        return;
      }

      if (!BhumiSecurity.checkRateLimit('cloud_save', 15, 10000)) {
        window.BhumiRouter.showToast('Thoda ruk kar try karein');
        return;
      }

      if (userSavedIds.has(propId)) {
        userSavedIds.delete(propId);
        window.BhumiRouter.showToast('Removed from Saved');
      } else {
        userSavedIds.add(propId);
        window.BhumiRouter.showToast('Saved to Your Cloud Account ♥');
      }

      this.renderAllHomeSections();

      const db = window.BhumiCloud.getDb();
      if (db && user.uid) {
        try {
          await db.collection('users').doc(user.uid).update({
            savedIds: Array.from(userSavedIds)
          });
        } catch (err) {}
      }
    },

    getSavedIds() {
      return Array.from(userSavedIds);
    },

    toggleCompareSlot(propId) {
      const idx = compareSelectionIds.indexOf(propId);
      if (idx !== -1) {
        compareSelectionIds.splice(idx, 1);
      } else {
        if (compareSelectionIds.length >= 2) {
          compareSelectionIds.shift();
        }
        compareSelectionIds.push(propId);
      }

      this.syncCompareFloatingDock();
      this.renderAllHomeSections();
    },

    clearCompareSlots() {
      compareSelectionIds = [];
      this.syncCompareFloatingDock();
      this.renderAllHomeSections();
    },

    syncCompareFloatingDock() {
      const dock = document.getElementById('bgCompareFloatingDock');
      if (!dock) return;

      compareSelectionIds = compareSelectionIds.filter((id) => Boolean(this.getPropertyById(id)));
      if (compareSelectionIds.length === 0) {
        dock.classList.remove('is-visible');
        return;
      }

      const p1 = this.getPropertyById(compareSelectionIds[0]);
      const p2 = compareSelectionIds[1] ? this.getPropertyById(compareSelectionIds[1]) : null;
      const s = BhumiSecurity.sanitize;

      dock.classList.add('is-visible');
      dock.innerHTML = `
        <div style="display:flex;align-items:center;gap:8px;min-width:0;flex:1;">
          <span style="font-size:11px;font-weight:700;background:rgba(255,255,255,0.14);padding:5px 9px;border-radius:10px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:120px;">
            1. ${s(p1.title)}
          </span>
          <span style="font-size:11px;font-weight:700;background:rgba(255,255,255,0.14);padding:5px 9px;border-radius:10px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:120px;">
            ${p2 ? `2. ${s(p2.title)}` : '+ Pick 2nd'}
          </span>
        </div>
        <div style="display:flex;align-items:center;gap:6px;flex-shrink:0;">
          <button type="button" onclick="BhumiHomeFeed.clearCompareSlots()" style="width:28px;height:28px;border-radius:50%;background:rgba(255,255,255,0.16);color:#FFFFFF;font-weight:800;">×</button>
          <button type="button" onclick="BhumiHomeFeed.launchComparePreview()" style="height:34px;padding:0 13px;border-radius:9999px;background:#4ADE80;color:#113A24;font-size:11.5px;font-weight:800;">
            Compare (${compareSelectionIds.length}/2)
          </button>
        </div>
      `;
    },

    launchComparePreview() {
      const mount = document.getElementById('stageCompareMount');
      const p1 = this.getPropertyById(compareSelectionIds[0]);
      const p2 = this.getPropertyById(compareSelectionIds[1] || compareSelectionIds[0]);
      if (mount && p1 && p2) {
        const s = BhumiSecurity.sanitize;
        mount.innerHTML = `
          <div style="max-width:720px;margin:0 auto;background:#FFFFFF;border-radius:18px;padding:16px;border:1px solid var(--border-subtle);">
            <h3 style="font-size:16px;font-weight:800;margin-bottom:12px;">Side-by-Side Quick Comparison</h3>
            <div style="display:grid;grid-template-columns:1fr 1fr;gap:12px;">
              <div style="background:#F4F7F5;padding:12px;border-radius:14px;">
                <strong style="color:#1B5E3A;font-size:15px;">${s(p1.priceText)}${s(p1.priceUnit || '')}</strong>
                <div style="font-weight:800;font-size:13px;margin:4px 0;">${s(p1.title)}</div>
                <div style="font-size:11.5px;color:#52665B;">📍 ${s(p1.location)}<br/>📐 ${s(p1.area)} • ${s(p1.beds)}<br/>🛋️ ${s(p1.furnishing)}</div>
              </div>
              <div style="background:#F4F7F5;padding:12px;border-radius:14px;">
                <strong style="color:#1B5E3A;font-size:15px;">${s(p2.priceText)}${s(p2.priceUnit || '')}</strong>
                <div style="font-weight:800;font-size:13px;margin:4px 0;">${s(p2.title)}</div>
                <div style="font-size:11.5px;color:#52665B;">📍 ${s(p2.location)}<br/>📐 ${s(p2.area)} • ${s(p2.beds)}<br/>🛋️ ${s(p2.furnishing)}</div>
              </div>
            </div>
          </div>
        `;
      }
      window.BhumiRouter.openOverlay('compare', { ids: [...compareSelectionIds] });
    },

    /* ========================================================================
       10. ADVANCE MULTI-CRITERIA FILTER MODAL (DUAL-THUMB BUDGET SLIDER)
       ======================================================================== */
    openAdvanceFilterModal() {
      sheetDraft = JSON.parse(JSON.stringify(feedFilter));
      const bounds = BUDGET_LIMITS[sheetDraft.mode] || BUDGET_LIMITS.rent;
      const isRent = sheetDraft.mode === 'rent';

      const configOpts = ['1 Room / 1RK', '1BHK', '2BHK', '3BHK', '4BHK+', 'Residential Plot', 'Commercial Shop'];
      const tenantOpts = isRent
        ? ['Family Only', 'Family / Working', 'Students / Bachelors', 'Girls PG', 'Boys PG']
        : ['Direct Buyer', 'Bank Loan Ready'];
      const furnishOpts = ['Fully Furnished', 'Semi-Furnished', 'Unfurnished / Bare'];
      const amenityOpts = ['24x7 Water Supply', 'Separate Sub-Meter', 'Bike / Car Parking', 'High-Speed Wi-Fi', 'Inverter Backup', 'Vastu Compliant'];

      window.BhumiRouter.openSheet(`
        <div class="filter-sheet-head">
          <h3>Advance Filters (${isRent ? 'Rent' : 'Buy'})</h3>
          <button type="button" onclick="BhumiHomeFeed.resetFilterSheetDraft()" style="font-size:12px;font-weight:800;color:#DC2626;">Reset All</button>
        </div>

        <div class="filter-block">
          <div class="filter-block-top">
            <span class="filter-block-title">${isRent ? 'Monthly Rent Budget' : 'Property Price Range'}</span>
            <span class="budget-live-pill" id="sheetBudgetReadout"></span>
          </div>

          <div class="dual-range-wrap">
            <div class="dual-range-rail"></div>
            <div class="dual-range-active-fill" id="sheetDualFill"></div>
            <input type="range" id="sheetMinRange" class="dual-thumb-input" min="${bounds.min}" max="${bounds.max}" step="${bounds.step}" value="${sheetDraft.minPrice}" oninput="BhumiHomeFeed.handleDualThumb('min')" />
            <input type="range" id="sheetMaxRange" class="dual-thumb-input" min="${bounds.min}" max="${bounds.max}" step="${bounds.step}" value="${sheetDraft.maxPrice}" oninput="BhumiHomeFeed.handleDualThumb('max')" />
          </div>
        </div>

        <div class="filter-block">
          <div class="filter-block-top"><span class="filter-block-title">Room / BHK / Property Type</span></div>
          <div class="filter-chips-collection">
            ${configOpts
              .map(
                (c) => `<button type="button" class="f-select-chip ${sheetDraft.configs.includes(c) ? 'active' : ''}" onclick="BhumiHomeFeed.toggleDraftChip('configs', '${c}', this)">${c}</button>`
              )
              .join('')}
          </div>
        </div>

        <div class="filter-block">
          <div class="filter-block-top"><span class="filter-block-title">${isRent ? 'Preferred Tenant / PG' : 'Buyer & Loan Options'}</span></div>
          <div class="filter-chips-collection">
            ${tenantOpts
              .map(
                (t) => `<button type="button" class="f-select-chip ${sheetDraft.tenants.includes(t) ? 'active' : ''}" onclick="BhumiHomeFeed.toggleDraftChip('tenants', '${t}', this)">${t}</button>`
              )
              .join('')}
          </div>
        </div>

        <div class="filter-block">
          <div class="filter-block-top"><span class="filter-block-title">Furnishing Status</span></div>
          <div class="filter-chips-collection">
            ${furnishOpts
              .map(
                (f) => `<button type="button" class="f-select-chip ${sheetDraft.furnishings.includes(f) ? 'active' : ''}" onclick="BhumiHomeFeed.toggleDraftChip('furnishings', '${f}', this)">${f}</button>`
              )
              .join('')}
          </div>
        </div>

        <div class="filter-block">
          <div class="filter-block-top"><span class="filter-block-title">Must-Have Facilities</span></div>
          <div class="filter-chips-collection">
            ${amenityOpts
              .map(
                (a) => `<button type="button" class="f-select-chip ${sheetDraft.amenities.includes(a) ? 'active' : ''}" onclick="BhumiHomeFeed.toggleDraftChip('amenities', '${a}', this)">${a}</button>`
              )
              .join('')}
          </div>
        </div>

        <div class="filter-block">
          <label class="f-switch-card" for="sheetNewOnlyCheck">
            <div>
              <strong style="display:block;font-size:12.5px;">Newly Listed Only</strong>
              <small style="font-size:11px;color:#52665B;">Show fresh direct owner properties</small>
            </div>
            <input type="checkbox" id="sheetNewOnlyCheck" ${sheetDraft.newOnly ? 'checked' : ''} onchange="BhumiHomeFeed.toggleDraftNewOnly(this.checked)" />
          </label>
        </div>

        <div class="filter-sticky-footer">
          <button type="button" id="sheetApplyMatchBtn" class="bg-cta-green" style="width:100%;height:44px;font-size:13.5px;" onclick="BhumiHomeFeed.applyDraftFilters()">
            Show Properties
          </button>
        </div>
      `);

      this.syncDualSliderUI();
      this.syncLiveMatchCountButton();
    },

    formatShortRupee(num, mode) {
      if (mode === 'rent') {
        return `₹${(num / 1000).toFixed(num % 1000 === 0 ? 0 : 1)}k`;
      }
      if (num >= 10000000) return `₹${(num / 10000000).toFixed(2).replace(/\.?0+$/, '')}Cr`;
      return `₹${Math.round(num / 100000)}L`;
    },

    handleDualThumb(which) {
      const minEl = document.getElementById('sheetMinRange');
      const maxEl = document.getElementById('sheetMaxRange');
      if (!minEl || !maxEl || !sheetDraft) return;

      const bounds = BUDGET_LIMITS[sheetDraft.mode];
      let minV = Number(minEl.value);
      let maxV = Number(maxEl.value);

      if (minV > maxV - bounds.step) {
        if (which === 'min') {
          minV = maxV - bounds.step;
          minEl.value = String(minV);
        } else {
          maxV = minV + bounds.step;
          maxEl.value = String(maxV);
        }
      }

      sheetDraft.minPrice = minV;
      sheetDraft.maxPrice = maxV;
      this.syncDualSliderUI();
      this.syncLiveMatchCountButton();
    },

    syncDualSliderUI() {
      if (!sheetDraft) return;
      const bounds = BUDGET_LIMITS[sheetDraft.mode];
      const fill = document.getElementById('sheetDualFill');
      const readout = document.getElementById('sheetBudgetReadout');

      const span = bounds.max - bounds.min || 1;
      const leftPct = ((sheetDraft.minPrice - bounds.min) / span) * 100;
      const rightPct = ((sheetDraft.maxPrice - bounds.min) / span) * 100;

      if (fill) {
        fill.style.left = `${leftPct}%`;
        fill.style.width = `${Math.max(0, rightPct - leftPct)}%`;
      }
      if (readout) {
        const a = this.formatShortRupee(sheetDraft.minPrice, sheetDraft.mode);
        const b = this.formatShortRupee(sheetDraft.maxPrice, sheetDraft.mode);
        readout.textContent = `${a} – ${b}${sheetDraft.mode === 'rent' ? '/mo' : ''}`;
      }
    },

    toggleDraftChip(key, val, btnEl) {
      if (!sheetDraft) return;
      const list = sheetDraft[key];
      const idx = list.indexOf(val);
      if (idx === -1) {
        list.push(val);
        if (btnEl) btnEl.classList.add('active');
      } else {
        list.splice(idx, 1);
        if (btnEl) btnEl.classList.remove('active');
      }
      this.syncLiveMatchCountButton();
    },

    toggleDraftNewOnly(checked) {
      if (!sheetDraft) return;
      sheetDraft.newOnly = checked;
      this.syncLiveMatchCountButton();
    },

    syncLiveMatchCountButton() {
      if (!sheetDraft) return;
      const count = this.evaluateCriteria(sheetDraft).length;
      const btn = document.getElementById('sheetApplyMatchBtn');
      if (btn) {
        btn.textContent =
          count === 0
            ? '0 Matches • Adjust Filters'
            : `Show ${count} ${count === 1 ? 'Property' : 'Properties'}`;
      }
    },

    resetFilterSheetDraft() {
      const mode = sheetDraft ? sheetDraft.mode : feedFilter.mode;
      const bounds = BUDGET_LIMITS[mode];
      sheetDraft = {
        ...feedFilter,
        minPrice: bounds.min,
        maxPrice: bounds.max,
        configs: [],
        tenants: [],
        furnishings: [],
        amenities: [],
        newOnly: false
      };
      this.openAdvanceFilterModal();
    },

    applyDraftFilters() {
      if (!sheetDraft) return;
      feedFilter = JSON.parse(JSON.stringify(sheetDraft));
      window.BhumiRouter.closeSheet();
      this.renderActiveFiltersStrip();
      this.renderAllHomeSections();
      window.BhumiRouter.showToast('Filters Applied ✓');
    },

    getActiveFilterChipList() {
      const bounds = BUDGET_LIMITS[feedFilter.mode];
      const tags = [];
      if (feedFilter.minPrice > bounds.min || feedFilter.maxPrice < bounds.max) {
        tags.push({
          key: 'budget',
          val: '',
          label: `${this.formatShortRupee(feedFilter.minPrice, feedFilter.mode)}–${this.formatShortRupee(feedFilter.maxPrice, feedFilter.mode)}`
        });
      }
      feedFilter.configs.forEach((v) => tags.push({ key: 'configs', val: v, label: v }));
      feedFilter.tenants.forEach((v) => tags.push({ key: 'tenants', val: v, label: v }));
      feedFilter.furnishings.forEach((v) => tags.push({ key: 'furnishings', val: v, label: v }));
      feedFilter.amenities.forEach((v) => tags.push({ key: 'amenities', val: v, label: v }));
      if (feedFilter.newOnly) tags.push({ key: 'newOnly', val: '', label: 'New Only' });
      return tags;
    },

    renderActiveFiltersStrip() {
      const strip = document.getElementById('homeActiveFiltersStrip');
      const bBadge = document.getElementById('beforeFilterBadgeCount');
      const aBadge = document.getElementById('afterFilterBadgeCount');

      const tags = this.getActiveFilterChipList();
      if (bBadge) {
        bBadge.textContent = String(tags.length);
        bBadge.classList.toggle('hidden', tags.length === 0);
      }
      if (aBadge) {
        aBadge.textContent = String(tags.length);
        aBadge.classList.toggle('hidden', tags.length === 0);
      }

      if (!strip) return;
      if (tags.length === 0) {
        strip.classList.add('hidden');
        strip.innerHTML = '';
        return;
      }

      const s = BhumiSecurity.sanitize;
      strip.classList.remove('hidden');
      strip.innerHTML = `
        ${tags
          .map(
            (t) => `<button type="button" class="applied-filter-tag" onclick="BhumiHomeFeed.removeSingleFilterTag('${t.key}', '${s(t.val)}')">${s(t.label)} ×</button>`
          )
          .join('')}
        <button type="button" class="clear-all-filters-tag" onclick="BhumiHomeFeed.resetAllFilters()">Clear All</button>
      `;
    },

    removeSingleFilterTag(key, val) {
      const bounds = BUDGET_LIMITS[feedFilter.mode];
      if (key === 'budget') {
        feedFilter.minPrice = bounds.min;
        feedFilter.maxPrice = bounds.max;
      } else if (key === 'newOnly') {
        feedFilter.newOnly = false;
      } else if (Array.isArray(feedFilter[key])) {
        feedFilter[key] = feedFilter[key].filter((item) => item !== val);
      }
      this.renderActiveFiltersStrip();
      this.renderAllHomeSections();
    },

    resetAllFilters() {
      const bounds = BUDGET_LIMITS[feedFilter.mode];
      feedFilter.category = 'all';
      feedFilter.searchQuery = '';
      feedFilter.minPrice = bounds.min;
      feedFilter.maxPrice = bounds.max;
      feedFilter.configs = [];
      feedFilter.tenants = [];
      feedFilter.furnishings = [];
      feedFilter.amenities = [];
      feedFilter.newOnly = false;

      const input = document.getElementById('globalSearchInput');
      const cBtn = document.getElementById('homeSearchClearBtn');
      if (input) input.value = '';
      if (cBtn) cBtn.classList.add('hidden');

      document.querySelectorAll('.bg-cat-grid .cat-item-btn').forEach((btn, idx) => {
        btn.classList.toggle('active', idx === 0);
      });

      this.renderActiveFiltersStrip();
      this.renderAllHomeSections();
    }
  };

  window.BhumiHomeFeed = BhumiHomeFeed;

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => BhumiHomeFeed.init());
  } else {
    BhumiHomeFeed.init();
  }
})(window);
