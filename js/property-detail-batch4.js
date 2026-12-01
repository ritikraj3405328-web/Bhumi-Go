/**
 * ============================================================================
 * BHUMI-GO PROPERTY FULL DETAIL SCREEN & DIRECT LEAD ENGINE (BATCH 4 — UNCUT)
 * - Connects seamlessly to BhumiRouter ('detail' stage) & BhumiHomeFeed
 * - Mobile 1-Column & Laptop/Desktop 2-Column Sticky Layout
 * - Multi-Photo HD Gallery + Full-Screen Zoom Lightbox (Guaranteed Crisp Artwork)
 * - Owner Mobile Number Privacy Shield (Masked 9835XXXX12 -> Google Login Unlock)
 * - Direct Call, Pre-Filled WhatsApp Inquiry & Book Site Visit Action Bar
 * - Firestore Cloud Lead Recording (leads collection) + Broker Report Submission
 * - 1-Click 1080x1080 High-Resolution WhatsApp Status Card PNG Generator
 * - Dynamic JSON-LD RealEstateListing Schema Injection for Google Rich Results
 * ============================================================================
 */

(function (window) {
  'use strict';

  let currentDetailPropId = null;
  let activeSlideIndex = 0;
  const unlockedPhoneIds = new Set();

  const BhumiDetailPage = {
    init() {
      this.bindRouterEvents();
      this.bindAuthRefresh();
    },

    bindRouterEvents() {
      if (!window.BhumiRouter) return;

      window.BhumiRouter.onOverlayChange((action, overlayName, payload) => {
        if (overlayName !== 'detail') return;
        if (action === 'open' && payload && payload.propertyId) {
          this.renderDetailView(payload.propertyId);
        } else if (action === 'close') {
          currentDetailPropId = null;
          this.restoreDefaultHomeSchema();
        }
      });
    },

    bindAuthRefresh() {
      if (!window.BhumiCloud) return;
      window.BhumiCloud.onAuthStateChange(() => {
        if (currentDetailPropId && window.BhumiRouter && window.BhumiRouter.isOverlayOpen('detail')) {
          this.renderDetailView(currentDetailPropId);
        }
      });
    },

    /**
     * Public entry point called by Property Cards across Home, Saved & Compare
     */
    open(propId, pushHistory = true) {
      const prop = window.BhumiHomeFeed ? window.BhumiHomeFeed.getPropertyById(propId) : null;
      if (!prop) {
        window.BhumiRouter.showToast('Property not found');
        return;
      }

      currentDetailPropId = prop.id;
      activeSlideIndex = 0;
      this.renderDetailView(prop.id);
      window.BhumiRouter.openOverlay('detail', { propertyId: prop.id }, pushHistory);
    },

    /**
     * Builds guaranteed crisp photo array (uploaded WebP photos + architectural views)
     */
    getGalleryPhotosForProperty(prop) {
      const list = [];
      if (Array.isArray(prop.photos)) {
        prop.photos.forEach((raw) => {
          const safe = BhumiSecurity.sanitizeUrl(raw);
          if (safe) list.push(safe);
        });
      }

      if (list.length === 0) {
        list.push(BhumiMedia.getArtworkDataUri(prop.category, `${prop.location} • Front View`));
        list.push(
          BhumiMedia.getArtworkDataUri(
            prop.category === 'plot' ? 'plot' : 'room',
            `${prop.area} • ${prop.beds}`
          )
        );
        list.push(
          BhumiMedia.getArtworkDataUri(
            prop.category === 'commercial' ? 'commercial' : 'apartment',
            'Direct Owner • 0% Brokerage'
          )
        );
      }
      return list;
    },

    renderDetailView(propId) {
      const prop = window.BhumiHomeFeed ? window.BhumiHomeFeed.getPropertyById(propId) : null;
      if (!prop) return;

      const headerTitle = document.getElementById('stageDetailHeaderTitle');
      const headerActions = document.getElementById('stageDetailHeaderActions');
      const mount = document.getElementById('stageDetailMount');
      const footerMount = document.getElementById('stageDetailLeadFooter');

      if (!mount || !footerMount) return;

      const s = BhumiSecurity.sanitize;
      const user = window.BhumiCloud ? window.BhumiCloud.getUser() : null;
      const isLoggedIn = Boolean(user);
      const isUnlocked = isLoggedIn && unlockedPhoneIds.has(prop.id);
      const savedIds = window.BhumiHomeFeed ? window.BhumiHomeFeed.getSavedIds() : [];
      const isSaved = savedIds.includes(prop.id);

      const photos = this.getGalleryPhotosForProperty(prop);
      const fallbackArt = BhumiMedia.getArtworkDataUri(prop.category, prop.location);
      const ownerInitials = s(prop.ownerName || 'DO')
        .split(/\s+/)
        .map((w) => w[0])
        .join('')
        .slice(0, 2)
        .toUpperCase();

      if (headerTitle) {
        headerTitle.textContent = `${prop.id} • ${prop.statusLabel}`;
      }

      if (headerActions) {
        headerActions.innerHTML = `
          <button
            type="button"
            class="bg-pill-chip"
            style="height: 32px; padding: 0 11px; font-size: 11px;"
            onclick="BhumiDetailPage.generateVisualStatusCard('${s(prop.id)}')"
            title="Download WhatsApp Status Card"
          >
            🖼️ Status Card
          </button>
          <button
            type="button"
            class="bg-stage-back-circle"
            aria-label="Save Property"
            style="color: ${isSaved ? '#E11D48' : '#1B5E3A'};"
            onclick="BhumiDetailPage.toggleSaveFromDetail('${s(prop.id)}')"
          >
            ${isSaved ? '♥' : '♡'}
          </button>
        `;
      }

      const slidesHTML = photos
        .map(
          (src, idx) => `
          <div class="detail-gallery-frame" onclick="BhumiDetailPage.openPhotoLightbox(${idx})">
            <img
              src="${src}"
              alt="${s(prop.title)} - View ${idx + 1}"
              onerror="this.onerror=null;this.src='${fallbackArt}';"
            />
            <div class="detail-gallery-shade"></div>
          </div>
        `
        )
        .join('');

      const dotsHTML = photos
        .map(
          (_, idx) =>
            `<span class="gallery-dot ${idx === 0 ? 'active' : ''}" data-dot-idx="${idx}"></span>`
        )
        .join('');

      const amenitiesList = Array.isArray(prop.amenities) && prop.amenities.length > 0
        ? prop.amenities
        : ['24x7 Water Supply', 'Direct Owner', '0% Brokerage'];

      const landmarksList = Array.isArray(prop.landmarks) && prop.landmarks.length > 0
        ? prop.landmarks
        : [{ name: prop.location, dist: 'Prime Area' }];

      mount.scrollTop = 0;
      mount.innerHTML = `
        <div class="detail-responsive-shell">

          <!-- LEFT COLUMN: HD GALLERY + OVERVIEW + AMENITIES + LANDMARKS -->
          <div class="detail-left-column">

            <!-- 1. Multi-Photo HD Gallery -->
            <div class="detail-gallery-box">
              <div
                class="detail-gallery-scroller"
                id="detailGalleryScroller"
                onscroll="BhumiDetailPage.onGalleryScroll(${photos.length})"
              >
                ${slidesHTML}
              </div>

              ${
                photos.length > 1
                  ? `
                  <button type="button" class="gallery-arrow-btn prev" aria-label="Previous Photo" onclick="BhumiDetailPage.stepGallery(-1, ${photos.length})">‹</button>
                  <button type="button" class="gallery-arrow-btn next" aria-label="Next Photo" onclick="BhumiDetailPage.stepGallery(1, ${photos.length})">›</button>
                `
                  : ''
              }

              <div class="gallery-bottom-hud">
                <span class="gallery-id-badge">ID: ${s(prop.id)} • 0% Brokerage</span>
                <div class="gallery-dots-cluster" id="detailGalleryDots">${dotsHTML}</div>
                <span class="gallery-counter-pill" id="detailGalleryCounter">1 / ${photos.length}</span>
              </div>
            </div>

            <!-- 2. Price, Title, Address & Financial Strip -->
            <div class="detail-surface-card">
              <div class="detail-price-top">
                <div class="detail-hero-price">
                  ${s(prop.priceText)}<small>${s(prop.priceUnit || '')}</small>
                </div>
                <div class="detail-badges-group">
                  <span class="bg-zero-pill">${s(prop.statusLabel)}</span>
                  <span class="bg-zero-pill">✓ Direct Owner</span>
                </div>
              </div>

              <h1 class="detail-headline-h1">${s(prop.title)}</h1>
              <div class="detail-address-line">
                <span>📍 ${s(prop.location)}</span>
              </div>

              <div class="detail-money-grid">
                <div class="money-stat-cell">
                  <span>Deposit / Registry</span>
                  <strong>${s(prop.depositText || 'Direct Term')}</strong>
                </div>
                <div class="money-stat-cell">
                  <span>Maintenance / Fee</span>
                  <strong>${s(prop.maintenanceText || '0% Brokerage')}</strong>
                </div>
                <div class="money-stat-cell">
                  <span>Possession</span>
                  <strong>${s(prop.availableFrom || 'Immediate')}</strong>
                </div>
              </div>
            </div>

            <!-- 3. Property Overview & 6-Box Specifications Grid -->
            <div class="detail-surface-card">
              <div class="detail-card-title">
                <span>Property Specifications</span>
                <span style="font-size: 11px; color: #1B5E3A;">Verified Details</span>
              </div>

              <div class="detail-overview-grid">
                <div class="overview-item-box">
                  <div class="overview-item-icon">⌂</div>
                  <div class="overview-item-meta">
                    <span>Configuration</span>
                    <strong>${s(prop.beds)}</strong>
                  </div>
                </div>

                <div class="overview-item-box">
                  <div class="overview-item-icon">⊞</div>
                  <div class="overview-item-meta">
                    <span>Total Area</span>
                    <strong>${s(prop.area)}</strong>
                  </div>
                </div>

                <div class="overview-item-box">
                  <div class="overview-item-icon">◈</div>
                  <div class="overview-item-meta">
                    <span>Bath / Road</span>
                    <strong>${s(prop.baths)}</strong>
                  </div>
                </div>

                <div class="overview-item-box">
                  <div class="overview-item-icon">✦</div>
                  <div class="overview-item-meta">
                    <span>Furnishing</span>
                    <strong>${s(prop.furnishing || 'Semi-Furnished')}</strong>
                  </div>
                </div>

                <div class="overview-item-box">
                  <div class="overview-item-icon">⇅</div>
                  <div class="overview-item-meta">
                    <span>Floor / Access</span>
                    <strong>${s(prop.floorInfo || 'Ground / 1st Floor')}</strong>
                  </div>
                </div>

                <div class="overview-item-box">
                  <div class="overview-item-icon">☺</div>
                  <div class="overview-item-meta">
                    <span>Preferred</span>
                    <strong>${s(prop.preferredTenant || 'Family / Working')}</strong>
                  </div>
                </div>
              </div>
            </div>

            <!-- 4. Amenities & Facilities -->
            <div class="detail-surface-card">
              <div class="detail-card-title">
                <span>Facilities &amp; Amenities</span>
              </div>
              <div class="detail-amenities-flex">
                ${amenitiesList
                  .map((am) => `<span class="detail-amenity-tag">✓ ${s(am)}</span>`)
                  .join('')}
              </div>
            </div>

            <!-- 5. About Property Description -->
            <div class="detail-surface-card">
              <div class="detail-card-title">
                <span>About This Property</span>
              </div>
              <p style="font-size: 13px; color: #52665B; line-height: 1.55;">
                ${s(prop.description)}
              </p>
            </div>
          </div>

          <!-- RIGHT STICKY COLUMN: DIRECT OWNER PRIVACY CARD + LANDMARKS + TOOLS -->
          <div class="detail-sticky-sidebar">

            <!-- 6. Direct Owner Card & Masked Phone Number Shield -->
            <div class="owner-shield-card">
              <div class="owner-profile-row">
                <div class="owner-left-cluster">
                  <div class="owner-circle-initials">${ownerInitials}</div>
                  <div style="min-width: 0;">
                    <h3 style="font-size: 15px; font-weight: 800; color: #13221B;">
                      ${s(prop.ownerName)}
                    </h3>
                    <p style="font-size: 11.5px; font-weight: 700; color: #1B5E3A;">
                      ✓ Verified Direct Owner • Zero Commission
                    </p>
                  </div>
                </div>
              </div>

              <div class="owner-phone-lock-strip">
                <div>
                  <span style="display: block; font-size: 10px; font-weight: 700; color: #52665B;">
                    Owner Contact Number
                  </span>
                  <span class="owner-number-text">
                    +91 ${isUnlocked ? s(prop.ownerMobile) : BhumiSecurity.maskPhone(prop.ownerMobile)}
                  </span>
                </div>

                ${
                  !isLoggedIn
                    ? `<button type="button" class="unlock-number-pill" onclick="BhumiCloud.openGoogleLoginSheet(() => BhumiDetailPage.unlockOwnerPhone('${s(prop.id)}'))">Google Login to Unlock</button>`
                    : !isUnlocked
                    ? `<button type="button" class="unlock-number-pill" onclick="BhumiDetailPage.unlockOwnerPhone('${s(prop.id)}')">Show Number</button>`
                    : `<span class="bg-zero-pill">Unlocked ✓</span>`
                }
              </div>
            </div>

            <!-- 7. Nearby Landmarks & Connectivity -->
            <div class="detail-surface-card">
              <div class="detail-card-title">
                <span>Nearby Landmarks</span>
              </div>
              ${landmarksList
                .map(
                  (lm) => `
                  <div class="detail-landmark-item">
                    <span>📍 ${s(lm.name)}</span>
                    <span class="bg-zero-pill">${s(lm.dist)}</span>
                  </div>
                `
                )
                .join('')}
            </div>

            <!-- 8. Quick Property Action Tools -->
            <div class="detail-surface-card">
              <div class="detail-card-title">
                <span>Smart Owner &amp; Buyer Actions</span>
              </div>
              <div class="detail-quick-tools-grid">
                <button
                  type="button"
                  class="detail-mini-tool-btn"
                  onclick="BhumiDetailPage.generateVisualStatusCard('${s(prop.id)}')"
                >
                  🖼️ WhatsApp Card
                </button>
                <button
                  type="button"
                  class="detail-mini-tool-btn"
                  onclick="BhumiDetailPage.sharePropertyLink('${s(prop.id)}')"
                >
                  🔗 Copy / Share Link
                </button>
                <button
                  type="button"
                  class="detail-mini-tool-btn"
                  onclick="BhumiRouter.openOverlay('tool', { toolId: '${prop.mode === 'buy' ? 'emi-calculator' : 'rent-agreement'}' })"
                >
                  ${prop.mode === 'buy' ? '🏦 Check EMI & Registry' : '📄 Rent Agreement PDF'}
                </button>
                <button
                  type="button"
                  class="detail-mini-tool-btn"
                  onclick="BhumiRouter.openOverlay('tool', { toolId: 'qr-tolet' })"
                >
                  🖨️ Gate QR Poster
                </button>
              </div>
            </div>

            <!-- 9. Anti-Broker Safety Flag Bar -->
            <div class="detail-broker-alert-box">
              <span style="font-size: 11.5px; font-weight: 700; color: #92400E;">
                Broker ya galat listing lage toh turant flag karein.
              </span>
              <button
                type="button"
                class="detail-report-flag-btn"
                onclick="BhumiDetailPage.openBrokerReportSheet('${s(prop.id)}')"
              >
                Report Broker
              </button>
            </div>

          </div>
        </div>
      `;

      // Sticky Bottom Direct Call, WhatsApp & Book Visit Bar
      footerMount.className = 'detail-sticky-leadbar';
      footerMount.innerHTML = `
        <div class="detail-leadbar-inner">
          <button
            type="button"
            class="btn-direct-call"
            onclick="BhumiDetailPage.triggerDirectLead('call', '${s(prop.id)}')"
          >
            <span>📞 Call Owner</span>
          </button>

          <button
            type="button"
            class="btn-direct-whatsapp"
            onclick="BhumiDetailPage.triggerDirectLead('whatsapp', '${s(prop.id)}')"
          >
            <span>💬 WhatsApp</span>
          </button>

          <button
            type="button"
            class="btn-book-visit-pill"
            onclick="BhumiDetailPage.triggerDirectLead('visit', '${s(prop.id)}')"
          >
            <span>📅 Book Visit</span>
          </button>
        </div>
      `;

      this.injectRealEstateListingSchema(prop, photos[0]);
    },

    /* ========================================================================
       GALLERY SCROLL, STEP ARROWS & LIGHTBOX VIEWER
       ======================================================================== */
    onGalleryScroll(totalCount) {
      const scroller = document.getElementById('detailGalleryScroller');
      const counter = document.getElementById('detailGalleryCounter');
      if (!scroller || !totalCount) return;

      const width = scroller.clientWidth || 1;
      const idx = Math.min(totalCount - 1, Math.max(0, Math.round(scroller.scrollLeft / width)));
      activeSlideIndex = idx;

      if (counter) counter.textContent = `${idx + 1} / ${totalCount}`;
      document.querySelectorAll('#detailGalleryDots .gallery-dot').forEach((dot, dIdx) => {
        dot.classList.toggle('active', dIdx === idx);
      });
    },

    stepGallery(delta, totalCount) {
      const scroller = document.getElementById('detailGalleryScroller');
      if (!scroller || !totalCount) return;
      const nextIdx = (activeSlideIndex + delta + totalCount) % totalCount;
      scroller.scrollTo({ left: nextIdx * scroller.clientWidth, behavior: 'smooth' });
    },

    openPhotoLightbox(startIdx) {
      const prop = currentDetailPropId && window.BhumiHomeFeed
        ? window.BhumiHomeFeed.getPropertyById(currentDetailPropId)
        : null;
      if (!prop) return;

      const photos = this.getGalleryPhotosForProperty(prop);
      const src = photos[startIdx] || photos[0];
      const s = BhumiSecurity.sanitize;

      window.BhumiRouter.openSheet(`
        <div style="text-align: center;">
          <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 10px;">
            <strong style="font-size: 14px;">${s(prop.title)}</strong>
            <span class="bg-zero-pill">Photo ${startIdx + 1} / ${photos.length}</span>
          </div>
          <img
            src="${src}"
            alt="${s(prop.title)}"
            style="width: 100%; max-height: 62dvh; object-fit: contain; border-radius: 14px; background: #F4F7F5;"
          />
        </div>
      `);
    },

    /* ========================================================================
       OWNER NUMBER UNLOCK & FIRESTORE LEAD RECORDING (STRICT RULES COMPLIANT)
       ======================================================================== */
    unlockOwnerPhone(propId) {
      const user = window.BhumiCloud ? window.BhumiCloud.getUser() : null;
      if (!user) {
        window.BhumiCloud.openGoogleLoginSheet(() => this.unlockOwnerPhone(propId));
        return;
      }

      if (!BhumiSecurity.checkRateLimit('unlock_phone', 10, 60000)) {
        window.BhumiRouter.showToast('Thoda ruk kar number unlock karein');
        return;
      }

      unlockedPhoneIds.add(propId);
      this.renderDetailView(propId);
      window.BhumiRouter.showToast('Direct Owner Number Unlocked ✓');
    },

    async triggerDirectLead(channel, propId) {
      const user = window.BhumiCloud ? window.BhumiCloud.getUser() : null;
      if (!user) {
        window.BhumiRouter.showToast('Owner se baat karne ke liye Google se login karein');
        window.BhumiCloud.openGoogleLoginSheet(() => this.triggerDirectLead(channel, propId));
        return;
      }

      const prop = window.BhumiHomeFeed ? window.BhumiHomeFeed.getPropertyById(propId) : null;
      if (!prop) return;

      unlockedPhoneIds.add(prop.id);

      // Record Lead in Firestore 'leads' collection (Strictly matches firestore.rules)
      const db = window.BhumiCloud.getDb();
      if (db && user.uid && BhumiSecurity.checkRateLimit(`lead_${prop.id}_${channel}`, 2, 30000)) {
        const leadId = `LD_${Date.now()}_${user.uid.slice(0, 6)}`;
        db.collection('leads')
          .doc(leadId)
          .set({
            leadId,
            channel,
            propertyId: prop.id,
            propertyTitle: prop.title,
            ownerId: prop.ownerId || 'verified_owner',
            ownerName: prop.ownerName || 'Direct Owner',
            seekerId: user.uid,
            seekerName: user.name,
            seekerEmail: user.email || '',
            seekerMobile: user.mobile || '',
            createdAt: new Date().toISOString()
          })
          .catch(() => {});
      }

      if (channel === 'call') {
        this.renderDetailView(prop.id);
        window.location.href = `tel:+91${prop.ownerMobile}`;
      } else if (channel === 'whatsapp') {
        this.renderDetailView(prop.id);
        const text = encodeURIComponent(
          `Namaste ${prop.ownerName} ji, maine Bhumi-Go par aapki property dekhi:\n` +
          `• ID: ${prop.id} — ${prop.title}\n` +
          `• Location: ${prop.location}\n` +
          `• Price: ${prop.priceText}${prop.priceUnit || ''}\n` +
          `Kya yeh abhi available hai? (Sent by ${user.name})`
        );
        window.open(`https://wa.me/91${prop.ownerMobile}?text=${text}`, '_blank', 'noopener');
      } else if (channel === 'visit') {
        window.BhumiRouter.openOverlay('chat', { propertyId: prop.id, autoBookVisit: true });
      }
    },

    async toggleSaveFromDetail(propId) {
      if (window.BhumiHomeFeed) {
        await window.BhumiHomeFeed.toggleCloudSave(propId);
        this.renderDetailView(propId);
      }
    },

    /* ========================================================================
       ANTI-BROKER REPORT MODAL (WRITES TO FIRESTORE 'broker_reports')
       ======================================================================== */
    openBrokerReportSheet(propId) {
      const user = window.BhumiCloud ? window.BhumiCloud.getUser() : null;
      if (!user) {
        window.BhumiRouter.showToast('Report submit karne ke liye Google se login karein');
        window.BhumiCloud.openGoogleLoginSheet(() => this.openBrokerReportSheet(propId));
        return;
      }

      window.BhumiRouter.openSheet(`
        <h3 style="font-size: 17px; font-weight: 800; color: #B91C1C; margin-bottom: 5px;">
          Report Broker / Fake Listing (${BhumiSecurity.sanitize(propId)})
        </h3>
        <p style="font-size: 12px; color: #52665B; margin-bottom: 12px;">
          Bhumi-Go 100% zero-brokerage platform hai. Agar koi commission maang raha hai toh reason chunein:
        </p>

        <form onsubmit="BhumiDetailPage.submitBrokerReport(event, '${BhumiSecurity.sanitize(propId)}')">
          <select
            id="brokerReportReasonSelect"
            style="width: 100%; height: 42px; background: #F4F7F5; border: 1.5px solid var(--border-pill); border-radius: 12px; padding: 0 12px; font-weight: 700; margin-bottom: 12px;"
          >
            <option value="Asking Brokerage Commission">Broker / Dalal commission maang raha hai</option>
            <option value="Already Rented or Sold">Property pehle hi rent/sell ho chuki hai</option>
            <option value="Fake Photos or Wrong Price">Fake photos ya galat kiraya likha hai</option>
            <option value="Wrong Phone Number">Phone number galat ya spam hai</option>
          </select>

          <button
            type="submit"
            style="width: 100%; height: 44px; border-radius: 9999px; background: #DC2626; color: #FFFFFF; font-size: 13.5px; font-weight: 800;"
          >
            Submit Report to Admin &amp; Agents
          </button>
        </form>
      `);
    },

    async submitBrokerReport(e, propId) {
      e.preventDefault();
      const user = window.BhumiCloud ? window.BhumiCloud.getUser() : null;
      const db = window.BhumiCloud ? window.BhumiCloud.getDb() : null;
      if (!user || !db) return;

      if (!BhumiSecurity.checkRateLimit('broker_report', 3, 60000)) {
        window.BhumiRouter.showToast('Report pehle hi bheji ja chuki hai');
        return;
      }

      const reason = BhumiSecurity.sanitize(
        document.getElementById('brokerReportReasonSelect')?.value || 'Brokerage Activity'
      );
      const prop = window.BhumiHomeFeed ? window.BhumiHomeFeed.getPropertyById(propId) : null;

      try {
        const repId = `REP_${Date.now()}_${user.uid.slice(0, 6)}`;
        await db.collection('broker_reports').doc(repId).set({
          reportId: repId,
          propertyId: propId,
          propertyTitle: prop ? prop.title : propId,
          ownerId: prop ? prop.ownerId : '',
          reporterId: user.uid,
          reporterName: user.name,
          reason,
          status: 'open',
          createdAt: new Date().toISOString()
        });

        window.BhumiRouter.closeSheet();
        window.BhumiRouter.showToast('Report Submitted! Agents & Master Admin verify karenge ✓');
      } catch (err) {
        window.BhumiRouter.showToast('Report submit nahi ho payi — retry karein');
      }
    },

    /* ========================================================================
       1-CLICK WHATSAPP STATUS CARD (1080x1080 PNG) & SHARE LINK
       ======================================================================== */
    sharePropertyLink(propId) {
      const prop = window.BhumiHomeFeed ? window.BhumiHomeFeed.getPropertyById(propId) : null;
      if (!prop) return;

      const shareUrl = `${window.location.origin}${window.location.pathname}#home/detail/${prop.id}`;
      const text =
        `🏡 *${prop.title}* (0% Brokerage)\n` +
        `💰 ${prop.priceText}${prop.priceUnit || ''}\n` +
        `📍 ${prop.location} • ${prop.beds} • ${prop.area}\n` +
        `👤 Direct Owner: ${prop.ownerName}\n` +
        `👉 Bhumi-Go par dekhein: ${shareUrl}`;

      if (navigator.share) {
        navigator.share({ title: prop.title, text, url: shareUrl }).catch(() => {});
      } else if (navigator.clipboard) {
        navigator.clipboard.writeText(text);
        window.BhumiRouter.showToast('Property Link Copied for WhatsApp! ✓');
      }
    },

    generateVisualStatusCard(propId) {
      const prop = window.BhumiHomeFeed ? window.BhumiHomeFeed.getPropertyById(propId) : null;
      if (!prop) return;

      window.BhumiRouter.showToast('Creating 1080x1080 WhatsApp Status Card...');

      const W = 1080;
      const H = 1080;
      const canvas = document.createElement('canvas');
      canvas.width = W;
      canvas.height = H;
      const ctx = canvas.getContext('2d');

      // Forest Green Background
      ctx.fillStyle = '#1B5E3A';
      ctx.fillRect(0, 0, W, H);

      // White Rounded Card
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.roundRect(46, 46, W - 92, H - 92, 36);
      ctx.fill();

      // Header Row
      ctx.fillStyle = '#1B5E3A';
      ctx.font = '900 36px sans-serif';
      ctx.fillText('BHUMI-GO • 0% BROKERAGE', 90, 125);

      ctx.fillStyle = '#EBF3EE';
      ctx.beginPath();
      ctx.roundRect(745, 84, 245, 56, 28);
      ctx.fill();
      ctx.fillStyle = '#1B5E3A';
      ctx.font = '800 26px sans-serif';
      ctx.fillText(`ID: ${prop.id}`, 790, 121);

      // Main Price & Status
      ctx.fillStyle = '#13221B';
      ctx.font = '900 72px sans-serif';
      ctx.fillText(`${prop.priceText}${prop.priceUnit || ''}`, 90, 245);

      ctx.fillStyle = '#1B5E3A';
      ctx.font = 'bold 34px sans-serif';
      ctx.fillText(`${prop.statusLabel.toUpperCase()}  •  ${prop.beds}  •  ${prop.area}`, 90, 310);

      // Title & Location
      ctx.fillStyle = '#13221B';
      ctx.font = 'bold 38px sans-serif';
      ctx.fillText((prop.title || '').slice(0, 42), 90, 405);

      ctx.fillStyle = '#52665B';
      ctx.font = 'bold 32px sans-serif';
      ctx.fillText(`Location: ${prop.location}`, 90, 468);

      // Facilities Box
      ctx.fillStyle = '#F2F9F5';
      ctx.beginPath();
      ctx.roundRect(90, 525, W - 180, 230, 24);
      ctx.fill();

      ctx.fillStyle = '#1B5E3A';
      ctx.font = 'bold 28px sans-serif';
      ctx.fillText('Key Highlights & Facilities:', 124, 584);

      const ams = Array.isArray(prop.amenities) ? prop.amenities : ['Direct Owner', '24x7 Water'];
      ctx.fillStyle = '#13221B';
      ctx.font = '28px sans-serif';
      ctx.fillText(ams.slice(0, 3).join('   •   '), 124, 642);
      if (ams.length > 3) {
        ctx.fillText(ams.slice(3, 6).join('   •   '), 124, 695);
      }

      // Footer Owner Info
      ctx.fillStyle = '#13221B';
      ctx.font = 'bold 34px sans-serif';
      ctx.fillText(`Verified Direct Owner: ${prop.ownerName}`, 90, 845);

      ctx.fillStyle = '#1B5E3A';
      ctx.font = 'bold 28px sans-serif';
      ctx.fillText('Search this ID on Bhumi-Go for Instant Call & WhatsApp', 90, 910);

      const link = document.createElement('a');
      link.download = `BhumiGo-Status-${prop.id}.png`;
      link.href = canvas.toDataURL('image/png');
      link.click();
      window.BhumiRouter.showToast('WhatsApp Status Card Saved! ✓');
    },

    /* ========================================================================
       SEO RICH RESULTS SCHEMA INJECTION
       ======================================================================== */
    injectRealEstateListingSchema(prop, primaryImg) {
      const schemaEl = document.getElementById('bhumigo-schema');
      if (!schemaEl) return;

      schemaEl.textContent = JSON.stringify({
        '@context': 'https://schema.org',
        '@type': 'RealEstateListing',
        name: prop.title,
        description: prop.description,
        url: `https://bhumi-go.pages.dev/#home/detail/${prop.id}`,
        image: primaryImg,
        offers: {
          '@type': 'Offer',
          price: prop.priceValue,
          priceCurrency: 'INR',
          availability: 'https://schema.org/InStock'
        }
      });
    },

    restoreDefaultHomeSchema() {
      const schemaEl = document.getElementById('bhumigo-schema');
      if (!schemaEl) return;
      schemaEl.textContent = JSON.stringify({
        '@context': 'https://schema.org',
        '@type': 'WebSite',
        name: 'Bhumi-Go',
        url: 'https://bhumi-go.pages.dev/'
      });
    }
  };

  window.BhumiDetailPage = BhumiDetailPage;
  document.addEventListener('DOMContentLoaded', () => BhumiDetailPage.init());
})(window);
