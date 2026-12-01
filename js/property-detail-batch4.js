/**
 * ============================================================================
 * BHUMI-GO BATCH 4 — PROPERTY FULL DETAIL SCREEN & DIRECT OWNER LEAD ENGINE
 * - Enriched Property Store (Multi-Photo Gallery, Deposit, Amenities, Landmarks)
 * - 60fps Full-Screen Slide-In Detail Page with Browser Back-Button Support
 * - Owner Phone Privacy Shield (Masked before Login -> Unlocked after Login)
 * - Direct Call, Pre-Filled WhatsApp Inquiry & 1-Click "Report Broker" Guard
 * - Dynamic JSON-LD RealEstateListing Schema & Open Graph Tags per Property
 * ============================================================================
 */

(function (window) {
  'use strict';

  const ENRICHED_PROPERTIES = {
    'BG-101': {
      id: 'BG-101',
      title: 'Modern 3BHK Independent Floor with Balcony',
      category: 'all',
      mode: 'rent',
      priceText: '₹14,500',
      priceUnit: '/month',
      priceValue: 14500,
      depositText: '₹14,500 (1 Mo)',
      maintenanceText: 'Included',
      availableFrom: 'Immediate',
      furnishing: 'Semi-Furnished',
      floorInfo: '1st of 2 Floors',
      preferredTenant: 'Family / Working',
      statusLabel: 'For Rent',
      location: 'Boring Road, Patna',
      beds: '3 Beds',
      area: '1,450 sq.ft',
      baths: '2 Baths',
      ownerName: 'Rajesh Verma',
      ownerMobile: '9835241890',
      ownerSince: 'Verified Direct Owner',
      description: 'Spacious east-facing 3BHK independent floor near Boring Road Crossing. Proper sunlight, airy balcony, modular kitchen fittings, and separate electricity sub-meter. Zero brokerage direct owner deal.',
      amenities: ['24x7 Water Supply', 'Separate Sub-Meter', 'Covered Bike Parking', 'Wide Balcony', 'Inverter Backup', 'Broadband Ready'],
      landmarks: [
        { name: 'Boring Road Chauraha', dist: '450 m' },
        { name: 'Patna Junction Railway Station', dist: '3.2 km' },
        { name: 'Coaching & Market Complex', dist: '200 m' }
      ],
      photos: [
        'https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=900&q=80',
        'https://images.unsplash.com/photo-1600566753190-17f0baa2a6c3?auto=format&fit=crop&w=900&q=80',
        'https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?auto=format&fit=crop&w=900&q=80'
      ]
    },
    'BG-102': {
      id: 'BG-102',
      title: 'Premium 2BHK Semi-Furnished Apartment',
      category: 'apartment',
      mode: 'rent',
      priceText: '₹11,000',
      priceUnit: '/month',
      priceValue: 11000,
      depositText: '₹11,000 (1 Mo)',
      maintenanceText: '₹500 / mo',
      availableFrom: 'Immediate',
      furnishing: 'Semi-Furnished',
      floorInfo: '2nd of 4 Floors (Lift)',
      preferredTenant: 'Family Only',
      statusLabel: 'For Rent',
      location: 'Kankarbagh Main Road, Patna',
      beds: '2 Beds',
      area: '1,120 sq.ft',
      baths: '2 Baths',
      ownerName: 'Sunita Devi',
      ownerMobile: '9431087654',
      ownerSince: 'Verified Direct Owner',
      description: 'Clean and peaceful 2BHK flat in Kankarbagh colony with lift, CCTV gate security, and 24-hour boring water supply. Walking distance to hospital and daily vegetable market.',
      amenities: ['Lift Available', '24x7 Water Supply', 'CCTV Security', '2-Wheeler Parking', 'Wardrobes Fitted'],
      landmarks: [
        { name: 'Kankarbagh Tempo Stand', dist: '350 m' },
        { name: 'Rajendra Nagar Terminal', dist: '1.8 km' },
        { name: 'Mediversal Hospital', dist: '600 m' }
      ],
      photos: [
        'https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?auto=format&fit=crop&w=900&q=80',
        'https://images.unsplash.com/photo-1502672260266-1c1ef2d93688?auto=format&fit=crop&w=900&q=80',
        'https://images.unsplash.com/photo-1560448204-e02f11c3d0e2?auto=format&fit=crop&w=900&q=80'
      ]
    },
    'BG-103': {
      id: 'BG-103',
      title: 'Single & Double Room PG for Students (Wi-Fi)',
      category: 'room',
      mode: 'rent',
      priceText: '₹4,500',
      priceUnit: '/month',
      priceValue: 4500,
      depositText: '₹2,000 Refundable',
      maintenanceText: 'Free Wi-Fi + RO',
      availableFrom: 'Immediate',
      furnishing: 'Fully Furnished',
      floorInfo: '1st Floor',
      preferredTenant: 'Students / Boys',
      statusLabel: 'For Rent',
      location: 'Rajendra Nagar, Patna',
      beds: '1 Room',
      area: '240 sq.ft',
      baths: '1 Bath',
      ownerName: 'Manoj Kumar',
      ownerMobile: '9934512098',
      ownerSince: 'Verified Direct Owner',
      description: 'Best study-friendly room for competitive exam students. Bed, study table, chair, high-speed fiber Wi-Fi, and RO drinking water included in rent. No broker commission.',
      amenities: ['High-Speed Wi-Fi', 'RO Drinking Water', 'Study Table & Bed', '24x7 Power Backup', 'Cycle/Bike Parking'],
      landmarks: [
        { name: 'Bazar Samiti Coaching Hub', dist: '500 m' },
        { name: 'Rajendra Nagar Station', dist: '900 m' },
        { name: 'Main Tiffin & Library Lane', dist: '100 m' }
      ],
      photos: [
        'https://images.unsplash.com/photo-1595526114035-0d45ed16cfbf?auto=format&fit=crop&w=900&q=80',
        'https://images.unsplash.com/photo-1555854877-bab0e564b8d5?auto=format&fit=crop&w=900&q=80'
      ]
    },
    'BG-104': {
      id: 'BG-104',
      title: 'East-Facing Residential Corner Plot (20ft Road)',
      category: 'plot',
      mode: 'buy',
      priceText: '₹38.5 Lakh',
      priceUnit: '',
      priceValue: 3850000,
      depositText: 'Direct Registry',
      maintenanceText: 'Freehold Mutation',
      availableFrom: 'Ready Possession',
      furnishing: 'Boundary Done',
      floorInfo: '20ft Wide Road',
      preferredTenant: 'Direct Buyer',
      statusLabel: 'For Sale',
      location: 'Bailey Road, Danapur',
      beds: '2 Kattha',
      area: '2,722 sq.ft',
      baths: 'Registry Ready',
      ownerName: 'Alok Singh',
      ownerMobile: '9835099112',
      ownerSince: 'Verified Plot Owner',
      description: 'Clear-title residential corner plot with 20ft front pitch road and electricity pole right outside. Immediate registry and Dakhil-Kharij ready. Ideal for immediate house construction.',
      amenities: ['20ft Pitch Road', 'Corner Plot', 'Clear Dakhil-Kharij', 'Electricity Pole Nearby', 'Boundary Wall Built'],
      landmarks: [
        { name: 'Bailey Road Main Highway', dist: '1.1 km' },
        { name: 'Danapur Railway Station', dist: '2.5 km' },
        { name: 'RPS More Junction', dist: '1.9 km' }
      ],
      photos: [
        'https://images.unsplash.com/photo-1500382017468-9049fed747ef?auto=format&fit=crop&w=900&q=80',
        'https://images.unsplash.com/photo-1513584684374-8bab748fbf90?auto=format&fit=crop&w=900&q=80'
      ]
    },
    'BG-105': {
      id: 'BG-105',
      title: 'Ground Floor Commercial Shop / Office Space',
      category: 'commercial',
      mode: 'rent',
      priceText: '₹18,000',
      priceUnit: '/month',
      priceValue: 18000,
      depositText: '₹36,000 (2 Mo)',
      maintenanceText: 'No Hidden Fee',
      availableFrom: 'Immediate',
      furnishing: 'Bare Shell + Shutter',
      floorInfo: 'Ground Floor Front',
      preferredTenant: 'Shop / Clinic / Office',
      statusLabel: 'For Rent',
      location: 'Ashiana Digha Road, Patna',
      beds: 'Main Road',
      area: '650 sq.ft',
      baths: '1 Washroom',
      ownerName: 'Vikram Jha',
      ownerMobile: '9709123456',
      ownerSince: 'Verified Direct Owner',
      description: 'High-footfall main road ground floor commercial space with heavy rolling shutter, front customer parking space, and attached washroom. Suitable for medical store, salon, bank office, or retail showroom.',
      amenities: ['Main Road Frontage', 'Customer Parking', 'Commercial Meter', 'Attached Washroom', '24x7 Water'],
      landmarks: [
        { name: 'Ashiana More', dist: '700 m' },
        { name: 'Passport Office', dist: '1.2 km' },
        { name: 'Main Bus & Auto Stand', dist: '150 m' }
      ],
      photos: [
        'https://images.unsplash.com/photo-1497366216548-37526070297c?auto=format&fit=crop&w=900&q=80',
        'https://images.unsplash.com/photo-1497366811353-6870744d04b2?auto=format&fit=crop&w=900&q=80'
      ]
    },
    'BG-106': {
      id: 'BG-106',
      title: 'Newly Built 4BHK Duplex Villa with Car Parking',
      category: 'all',
      mode: 'buy',
      priceText: '₹82 Lakh',
      priceUnit: '',
      priceValue: 8200000,
      depositText: 'Bank Loan Approved',
      maintenanceText: 'Zero Society Fee',
      availableFrom: 'Ready to Move',
      furnishing: 'Modular Kitchen',
      floorInfo: 'G + 1 Independent',
      preferredTenant: 'Family Buyer',
      statusLabel: 'For Sale',
      location: 'Patliputra Colony, Patna',
      beds: '4 Beds',
      area: '2,200 sq.ft',
      baths: '3 Baths',
      ownerName: 'Dr. R. K. Sinha',
      ownerMobile: '9431209876',
      ownerSince: 'Verified Direct Owner',
      description: 'Brand new Vastu-compliant 4BHK independent duplex house with covered SUV car parking, private terrace garden, modular kitchen, and branded bathroom fittings. Direct owner sale.',
      amenities: ['SUV Car Parking', 'Private Terrace', 'Vastu Compliant', 'Modular Kitchen', '24x7 Boring Water', 'Bank Loan Ready'],
      landmarks: [
        { name: 'Patliputra Golambar', dist: '600 m' },
        { name: 'P&M Mall', dist: '1.4 km' },
        { name: 'Atal Path Express Access', dist: '800 m' }
      ],
      photos: [
        'https://images.unsplash.com/photo-1613490493576-7fde63acd811?auto=format&fit=crop&w=900&q=80',
        'https://images.unsplash.com/photo-1600596542815-ffad4c1539a9?auto=format&fit=crop&w=900&q=80',
        'https://images.unsplash.com/photo-1600585154526-990dced4db0d?auto=format&fit=crop&w=900&q=80'
      ]
    }
  };

  let activePropertyId = null;
  let phoneUnlockedForSession = new Set();

  const BhumiPropertyDetail = {
    init() {
      this.hookIntoBatch1();
      this.bindBrowserHistory();
      this.checkInitialPropertyURL();
    },

    hookIntoBatch1() {
      if (!window.BhumiApp) return;

      // Upgrade Batch 1 bottom-sheet preview into Full-Screen 60fps Property Detail Screen
      window.BhumiApp.openPropertyPreview = (id) => {
        this.open(id);
      };
    },

    getPropertyById(id) {
      // Also checks user-created properties added in Batch 5
      const userListings = JSON.parse(localStorage.getItem('bhumigo_user_listings_v1') || '[]');
      const customMatch = userListings.find((item) => item.id === id);
      if (customMatch) {
        return {
          depositText: customMatch.depositText || '1 Month Rent',
          maintenanceText: 'Direct Owner',
          availableFrom: 'Immediate',
          furnishing: customMatch.furnishing || 'Semi-Furnished',
          floorInfo: customMatch.floorInfo || 'Ground / 1st Floor',
          preferredTenant: customMatch.preferredTenant || 'All Welcome',
          ownerSince: 'Verified Direct Owner',
          amenities: customMatch.amenities || ['24x7 Water Supply', 'Direct Owner', '0% Brokerage'],
          landmarks: customMatch.landmarks || [{ name: customMatch.location, dist: 'Prime Area' }],
          photos: customMatch.photos && customMatch.photos.length ? customMatch.photos : [customMatch.image],
          ...customMatch
        };
      }
      return ENRICHED_PROPERTIES[id] || null;
    },

    maskPhone(mobile) {
      if (!mobile || mobile.length < 10) return '9835XXXX12';
      return `${mobile.slice(0, 4)}XXXX${mobile.slice(8)}`;
    },

    open(id, fromHistory = false) {
      const prop = this.getPropertyById(id);
      if (!prop) return;

      activePropertyId = prop.id;
      const stage = document.getElementById('propertyDetailStage');
      const body = document.getElementById('propertyDetailBody');
      const footer = document.getElementById('propertyDetailFooter');

      if (!stage || !body || !footer) return;

      const user = window.BhumiAuth ? window.BhumiAuth.getCurrentUser() : null;
      const isLoggedIn = Boolean(user);
      const isPhoneRevealed = isLoggedIn && phoneUnlockedForSession.has(prop.id);
      const savedIds = JSON.parse(localStorage.getItem('bhumigo_saved_ids') || '[]');
      const isSaved = savedIds.includes(prop.id);

      const safeTitle = window.BhumiSecurity.sanitize(prop.title);
      const safeLoc = window.BhumiSecurity.sanitize(prop.location);
      const safeOwner = window.BhumiSecurity.sanitize(prop.ownerName);
      const safeDesc = window.BhumiSecurity.sanitize(prop.description);
      const ownerInitials = safeOwner.split(/\s+/).map((w) => w[0]).join('').slice(0, 2).toUpperCase();

      const photos = prop.photos || [prop.image];
      const slidesHTML = photos
        .map(
          (src, idx) => `
          <div class="detail-gallery-slide" data-slide-index="${idx}">
            <img src="${src}" alt="${safeTitle} - Photo ${idx + 1}" />
            <div class="detail-gallery-gradient"></div>
          </div>
        `
        )
        .join('');

      const amenitiesHTML = (prop.amenities || [])
        .map((a) => `<span class="amenity-pill-chip">✓ ${window.BhumiSecurity.sanitize(a)}</span>`)
        .join('');

      const landmarksHTML = (prop.landmarks || [])
        .map(
          (lm) => `
          <div class="landmark-list-row">
            <span>📍 ${window.BhumiSecurity.sanitize(lm.name)}</span>
            <span class="landmark-dist-tag">${window.BhumiSecurity.sanitize(lm.dist)}</span>
          </div>
        `
        )
        .join('');

      body.scrollTop = 0;
      body.innerHTML = `
        <!-- 1. Swipeable Multi-Photo HD Gallery -->
        <div class="detail-gallery-wrapper">
          <div class="detail-gallery-track" id="detailGalleryTrack" onscroll="BhumiPropertyDetail.handleGalleryScroll(${photos.length})">
            ${slidesHTML}
          </div>

          <div class="detail-floating-topbar">
            <button type="button" class="detail-glass-circle-btn" aria-label="Back" onclick="BhumiPropertyDetail.close()">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">
                <line x1="19" y1="12" x2="5" y2="12"></line>
                <polyline points="12 19 5 12 12 5"></polyline>
              </svg>
            </button>

            <div class="detail-topbar-right">
              <button type="button" class="detail-glass-circle-btn" aria-label="Share on WhatsApp" onclick="BhumiPropertyDetail.shareProperty('${prop.id}')">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
                  <circle cx="18" cy="5" r="3"></circle>
                  <circle cx="6" cy="12" r="3"></circle>
                  <circle cx="18" cy="19" r="3"></circle>
                  <line x1="8.59" y1="13.51" x2="15.42" y2="17.49"></line>
                  <line x1="15.41" y1="6.51" x2="8.59" y2="10.49"></line>
                </svg>
              </button>
              <button type="button" id="detailHeartBtn" class="detail-glass-circle-btn ${isSaved ? 'saved' : ''}" aria-label="Save Property" onclick="BhumiPropertyDetail.toggleDetailSave('${prop.id}')">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="${isSaved ? 'currentColor' : 'none'}" stroke="currentColor" stroke-width="2.2">
                  <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"></path>
                </svg>
              </button>
            </div>
          </div>

          <div class="detail-gallery-bottom-bar">
            <span class="detail-id-chip">ID: ${prop.id} • 0% Brokerage</span>
            <span class="detail-photo-counter" id="detailPhotoCounter">1 / ${photos.length}</span>
          </div>
        </div>

        <!-- 2. Main Details Stack -->
        <div class="detail-content-stack">

          <!-- Price, Title & Deposit Card -->
          <div class="detail-card-box">
            <div class="detail-price-header">
              <div class="detail-main-price">${prop.priceText}<span>${prop.priceUnit}</span></div>
              <div class="detail-status-pills">
                <span class="detail-badge-green">${prop.statusLabel}</span>
                <span class="detail-badge-green">Direct Owner</span>
              </div>
            </div>
            <h1 class="detail-prop-title">${safeTitle}</h1>
            <div class="detail-prop-location">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2">
                <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"></path>
                <circle cx="12" cy="10" r="3"></circle>
              </svg>
              <span>${safeLoc}</span>
            </div>

            <div class="detail-financial-strip">
              <div class="fin-mini-box">
                <span class="fin-mini-lbl">Deposit / Term</span>
                <span class="fin-mini-val">${window.BhumiSecurity.sanitize(prop.depositText)}</span>
              </div>
              <div class="fin-mini-box">
                <span class="fin-mini-lbl">Maintenance</span>
                <span class="fin-mini-val">${window.BhumiSecurity.sanitize(prop.maintenanceText)}</span>
              </div>
              <div class="fin-mini-box">
                <span class="fin-mini-lbl">Possession</span>
                <span class="fin-mini-val">${window.BhumiSecurity.sanitize(prop.availableFrom)}</span>
              </div>
            </div>
          </div>

          <!-- 3. Direct Owner Card & Masked Phone Number Shield -->
          <div class="owner-verified-card">
            <div class="owner-top-row">
              <div class="owner-identity-left">
                <div class="owner-avatar-badge">${ownerInitials}</div>
                <div class="owner-name-block">
                  <h4>${safeOwner}</h4>
                  <p>✓ ${prop.ownerSince} • No Commission</p>
                </div>
              </div>
            </div>

            <div class="owner-phone-shield-bar">
              <div>
                <span style="display:block;font-size:10px;color:#56685E;font-weight:600;">Owner Mobile Number</span>
                <span class="masked-phone-display" id="ownerPhoneNumberText">
                  +91 ${isPhoneRevealed ? prop.ownerMobile : this.maskPhone(prop.ownerMobile)}
                </span>
              </div>
              ${
                !isLoggedIn
                  ? `<button type="button" class="unlock-phone-btn" onclick="BhumiAuth.openAuthModal()">Login to Unlock</button>`
                  : !isPhoneRevealed
                  ? `<button type="button" class="unlock-phone-btn" onclick="BhumiPropertyDetail.revealOwnerNumber('${prop.id}')">Show Number</button>`
                  : `<span class="detail-badge-green">Unlocked ✓</span>`
              }
            </div>
          </div>

          <!-- 4. Property Specifications Grid -->
          <div class="detail-card-box">
            <div class="detail-section-label">
              <span>Property Overview &amp; Specs</span>
            </div>
            <div class="detail-specs-grid">
              <div class="spec-detail-cell">
                <div class="spec-cell-icon">⌂</div>
                <div class="spec-cell-texts"><span>Configuration</span><strong>${prop.beds}</strong></div>
              </div>
              <div class="spec-detail-cell">
                <div class="spec-cell-icon">⊞</div>
                <div class="spec-cell-texts"><span>Total Area</span><strong>${prop.area}</strong></div>
              </div>
              <div class="spec-detail-cell">
                <div class="spec-cell-icon">◈</div>
                <div class="spec-cell-texts"><span>Bath / Status</span><strong>${prop.baths}</strong></div>
              </div>
              <div class="spec-detail-cell">
                <div class="spec-cell-icon">✦</div>
                <div class="spec-cell-texts"><span>Furnishing</span><strong>${window.BhumiSecurity.sanitize(prop.furnishing)}</strong></div>
              </div>
              <div class="spec-detail-cell">
                <div class="spec-cell-icon">⇅</div>
                <div class="spec-cell-texts"><span>Floor / Road</span><strong>${window.BhumiSecurity.sanitize(prop.floorInfo)}</strong></div>
              </div>
              <div class="spec-detail-cell">
                <div class="spec-cell-icon">☺</div>
                <div class="spec-cell-texts"><span>Preferred</span><strong>${window.BhumiSecurity.sanitize(prop.preferredTenant)}</strong></div>
              </div>
            </div>
          </div>

          <!-- 5. Amenities & Facilities -->
          <div class="detail-card-box">
            <div class="detail-section-label"><span>Facilities &amp; Amenities</span></div>
            <div class="amenities-chip-wrap">${amenitiesHTML}</div>
          </div>

          <!-- 6. Nearby Landmarks -->
          <div class="detail-card-box">
            <div class="detail-section-label"><span>Nearby Landmarks &amp; Connectivity</span></div>
            ${landmarksHTML}
          </div>

          <!-- 7. Owner Description -->
          <div class="detail-card-box">
            <div class="detail-section-label"><span>About This Property</span></div>
            <p class="detail-desc-text">${safeDesc}</p>
          </div>

          <!-- 8. Admin-Controlled Ad Slot inside Detail Page -->
          <div class="ad-slot-wrapper" id="adSlotPropertyDetail" data-slot="detail_bottom"></div>

          <!-- 9. Anti-Broker Safety Guard -->
          <div class="anti-broker-report-bar">
            <span>Broker ya fake listing lage toh turant report karein.</span>
            <button type="button" class="report-broker-btn" onclick="BhumiPropertyDetail.reportBroker('${prop.id}')">
              Report Broker
            </button>
          </div>

        </div>
      `;

      // Fixed Bottom Direct Call & WhatsApp Lead Bar
      footer.innerHTML = `
        <button type="button" class="lead-btn-call" onclick="BhumiPropertyDetail.handleLeadAction('call', '${prop.id}')">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round">
            <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.127.96.361 1.903.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.907.339 1.85.573 2.81.7A2 2 0 0 1 22 16.92z"></path>
          </svg>
          <span>Call Owner</span>
        </button>

        <button type="button" class="lead-btn-whatsapp" onclick="BhumiPropertyDetail.handleLeadAction('whatsapp', '${prop.id}')">
          <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round">
            <path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z"></path>
          </svg>
          <span>WhatsApp</span>
        </button>

        <button type="button" class="lead-btn-chat" aria-label="In-App Chat" title="In-App Chat" onclick="BhumiPropertyDetail.handleLeadAction('chat', '${prop.id}')">
          <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round">
            <rect x="3" y="4" width="18" height="18" rx="2" ry="2"></rect>
            <line x1="16" y1="2" x2="16" y2="6"></line>
            <line x1="8" y1="2" x2="8" y2="6"></line>
            <line x1="3" y1="10" x2="21" y2="10"></line>
          </svg>
        </button>
      `;

      stage.classList.add('open');
      stage.setAttribute('aria-hidden', 'false');

      // Update SEO Meta & Google Rich Snippet Schema for this Property
      this.injectPropertySEO(prop);

      if (!fromHistory) {
        try {
          window.history.pushState({ bhumiProp: prop.id }, prop.title, `?property=${prop.id}`);
        } catch (e) {}
      }
    },

    close(fromPopState = false) {
      const stage = document.getElementById('propertyDetailStage');
      if (stage) {
        stage.classList.remove('open');
        stage.setAttribute('aria-hidden', 'true');
      }
      activePropertyId = null;

      window.BhumiSEO.updatePageMeta({
        title: 'Bhumi-Go — Direct Owner Rent Rooms, Flats, Houses & Plots | Zero Brokerage',
        description: 'Find verified rooms, PG, flats, houses, commercial shops, and plots directly from owners on Bhumi-Go.',
        url: `${window.BhumiConfig.DOMAIN}/`
      });

      if (!fromPopState && window.location.search.includes('property=')) {
        try {
          window.history.pushState({}, 'Bhumi-Go', window.location.pathname);
        } catch (e) {}
      }
    },

    handleGalleryScroll(totalPhotos) {
      const track = document.getElementById('detailGalleryTrack');
      const counter = document.getElementById('detailPhotoCounter');
      if (!track || !counter || !totalPhotos) return;

      const slideWidth = track.clientWidth || 1;
      const currentIndex = Math.min(
        totalPhotos,
        Math.max(1, Math.round(track.scrollLeft / slideWidth) + 1)
      );
      counter.textContent = `${currentIndex} / ${totalPhotos}`;
    },

    toggleDetailSave(id) {
      if (window.BhumiApp) {
        window.BhumiApp.toggleSave(id);
      }
      const savedIds = JSON.parse(localStorage.getItem('bhumigo_saved_ids') || '[]');
      const isSaved = savedIds.includes(id);
      const btn = document.getElementById('detailHeartBtn');
      if (btn) {
        btn.classList.toggle('saved', isSaved);
        const svg = btn.querySelector('svg');
        if (svg) svg.setAttribute('fill', isSaved ? 'currentColor' : 'none');
      }
    },

    revealOwnerNumber(id) {
      const user = window.BhumiAuth ? window.BhumiAuth.getCurrentUser() : null;
      if (!user) {
        window.BhumiAuth.openAuthModal();
        return;
      }

      if (!window.BhumiSecurity.checkRateLimit('reveal_phone', 8, 60000)) {
        window.BhumiApp.showToast('Thoda ruk kar number unlock karein');
        return;
      }

      phoneUnlockedForSession.add(id);
      this.open(id, true);
      window.BhumiApp.showToast('Direct Owner Number Unlocked ✓');
    },

    handleLeadAction(type, id) {
      const user = window.BhumiAuth ? window.BhumiAuth.getCurrentUser() : null;
      if (!user) {
        window.BhumiApp.showToast('Owner se baat karne ke liye pehle login karein');
        if (window.BhumiAuth) window.BhumiAuth.openAuthModal();
        return;
      }

      const prop = this.getPropertyById(id);
      if (!prop) return;

      // Track lead locally (synced with Owner Dashboard in Batch 7 & Admin in Batch 16)
      this.recordLeadEvent(type, prop, user);

      if (type === 'call') {
        phoneUnlockedForSession.add(id);
        window.location.href = `tel:+91${prop.ownerMobile}`;
      } else if (type === 'whatsapp') {
        phoneUnlockedForSession.add(id);
        const msg = encodeURIComponent(
          `Namaste ${prop.ownerName} ji, maine Bhumi-Go app par aapki property dekhi:\n` +
          `• ID: ${prop.id} — ${prop.title}\n` +
          `• Location: ${prop.location}\n` +
          `• Price: ${prop.priceText}${prop.priceUnit}\n` +
          `Kya yeh abhi available hai? (Sent by ${user.name})`
        );
        window.open(`https://wa.me/91${prop.ownerMobile}?text=${msg}`, '_blank', 'noopener');
      } else if (type === 'chat') {
        window.BhumiApp.showToast('In-App Chat & Visit Scheduler Batch 9 mein active hoga');
      }
    },

    recordLeadEvent(type, prop, user) {
      try {
        const leads = JSON.parse(localStorage.getItem('bhumigo_leads_v1') || '[]');
        leads.unshift({
          leadId: `LD-${Date.now()}`,
          type,
          propertyId: prop.id,
          propertyTitle: prop.title,
          ownerName: prop.ownerName,
          seekerName: user.name,
          seekerMobile: user.mobile,
          timestamp: new Date().toISOString()
        });
        localStorage.setItem('bhumigo_leads_v1', JSON.stringify(leads.slice(0, 200)));
      } catch (e) {}
    },

    shareProperty(id) {
      const prop = this.getPropertyById(id);
      if (!prop) return;

      const shareURL = `${window.location.origin}${window.location.pathname}?property=${prop.id}`;
      const text =
        `🏡 *${prop.title}* (0% Brokerage)\n` +
        `💰 Price: ${prop.priceText}${prop.priceUnit}\n` +
        `📍 Location: ${prop.location}\n` +
        `👤 Direct Owner: ${prop.ownerName}\n` +
        `👉 Dekhein Bhumi-Go par: ${shareURL}`;

      if (navigator.share) {
        navigator.share({ title: prop.title, text, url: shareURL }).catch(() => {});
      } else if (navigator.clipboard) {
        navigator.clipboard.writeText(text);
        window.BhumiApp.showToast('Property WhatsApp Card Copied!');
      }
    },

    reportBroker(id) {
      if (!window.BhumiSecurity.checkRateLimit('report_broker', 3, 60000)) {
        window.BhumiApp.showToast('Report pehle hi submit ho chuki hai');
        return;
      }

      try {
        const reports = JSON.parse(localStorage.getItem('bhumigo_broker_reports_v1') || '[]');
        reports.unshift({
          propertyId: id,
          reportedAt: new Date().toISOString(),
          status: 'pending_admin_review'
        });
        localStorage.setItem('bhumigo_broker_reports_v1', JSON.stringify(reports.slice(0, 100)));
      } catch (e) {}

      window.BhumiApp.showToast('Reported! Admin team verify karke action legi.');
    },

    injectPropertySEO(prop) {
      const propURL = `${window.BhumiConfig.DOMAIN}/?property=${prop.id}`;
      const mainImg = (prop.photos && prop.photos[0]) || prop.image;

      window.BhumiSEO.updatePageMeta({
        title: `${prop.title} in ${prop.location} (${prop.priceText}${prop.priceUnit}) — Bhumi-Go`,
        description: `${prop.statusLabel} by Direct Owner: ${prop.title} at ${prop.location}. ${prop.beds}, ${prop.area}. Zero Brokerage on Bhumi-Go.`,
        image: mainImg,
        url: propURL
      });

      const schemaEl = document.getElementById('bhumigo-schema');
      if (schemaEl) {
        schemaEl.textContent = JSON.stringify({
          '@context': 'https://schema.org',
          '@type': 'RealEstateListing',
          name: prop.title,
          description: prop.description,
          url: propURL,
          image: mainImg,
          offers: {
            '@type': 'Offer',
            price: prop.priceValue,
            priceCurrency: 'INR',
            availability: 'https://schema.org/InStock'
          }
        });
      }
    },

    bindBrowserHistory() {
      window.addEventListener('popstate', (event) => {
        if (event.state && event.state.bhumiProp) {
          this.open(event.state.bhumiProp, true);
        } else if (activePropertyId) {
          this.close(true);
        }
      });
    },

    checkInitialPropertyURL() {
      const params = new URLSearchParams(window.location.search);
      const propId = params.get('property');
      if (propId && this.getPropertyById(propId)) {
        setTimeout(() => this.open(propId, true), 80);
      }
    }
  };

  window.BhumiPropertyDetail = BhumiPropertyDetail;
  document.addEventListener('DOMContentLoaded', () => BhumiPropertyDetail.init());
})(window);
