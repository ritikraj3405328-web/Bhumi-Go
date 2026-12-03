/**
 * ============================================================================
 * BHUMI-GO PROPERTY DETAIL PAGE, DIRECT FIRESTORE QR DEEP-LINK LOADER,
 * QR VISITOR UNLOCK GATE, DIRECT MESSAGE & 5-REPORT AUTO-BLOCK (v3.9 — UNCUT)
 * - Direct Firestore Document Fetch on QR Scan (#home/detail/BG-365):
 *   Waits for Cloudflare Edge + Firebase SDK bootstrap on 5G and fetches
 *   any user-posted property directly from Firestore 'properties/{id}' so
 *   scanning a Gate QR Poster ALWAYS opens the exact posted listing!
 * - QR Code Scan Visitor Contact Unlock Gate (Privacy-Safe Lead Capture)
 * - Fixed Sticky Bottom Footer Across Mobile, Laptop & Desktop
 * - Direct In-App Message ("💬 Message Owner") + 5-Report Permanent Firebase Lock
 * ============================================================================
 */

(function (window) {
  'use strict';

  let activePropId = null;
  let activeSlideIndex = 0;
  let lightboxOpen = false;
  let detailInitialized = false;

  const detailLocalCache = new Map();
  const qrUnlockedVisitors = new Map();

  const BhumiDetailPage = {
    init() {
      if (detailInitialized) return;
      detailInitialized = true;
      this.bindRouterStageEvents();
    },

    bindRouterStageEvents() {
      if (!window.BhumiRouter) return;

      window.BhumiRouter.onOverlayChange((action, overlayName, payload) => {
        if (overlayName !== 'detail') return;
        if (action === 'open' && payload && payload.propertyId) {
          this.renderDetailView(payload.propertyId);
        } else if (action === 'close') {
          this.closeLightbox();
        }
      });
    },

    open(propId) {
      if (!propId) return;
      const cleanId = decodeURIComponent(String(propId)).split('?')[0].trim();
      activePropId = cleanId;
      activeSlideIndex = 0;
      this.renderDetailView(cleanId);
      window.BhumiRouter.openOverlay('detail', { propertyId: cleanId });
    },

    getProperty(propId) {
      const cleanId = decodeURIComponent(String(propId || '')).split('?')[0].trim();
      if (!cleanId) return null;

      if (window.BhumiHomeFeed && typeof window.BhumiHomeFeed.getPropertyById === 'function') {
        const fromFeed = window.BhumiHomeFeed.getPropertyById(cleanId);
        if (fromFeed) {
          detailLocalCache.set(cleanId, fromFeed);
          return fromFeed;
        }
      }
      return detailLocalCache.get(cleanId) || null;
    },

    getPhotoList(prop) {
      const cat = prop.category || 'all';
      const loc = prop.location || 'Bhumi-Go Verified';
      const rawPhotos = Array.isArray(prop.photos) && prop.photos.length > 0 ? prop.photos : [''];
      return rawPhotos.map((p, idx) =>
        window.BhumiMedia.resolvePhoto(
          p,
          cat,
          idx === 0 ? loc : `${loc} • View ${idx + 1}`
        )
      );
    },

    isContactUnlockedForVisitor(propId) {
      const user = window.BhumiCloud ? window.BhumiCloud.getUser() : null;
      if (user) return true;
      return qrUnlockedVisitors.has(propId);
    },

    /**
     * Fetches a user-posted property directly from Firestore when opened via QR scan / link
     */
    async fetchPropertyFromCloudWithRetry(cleanId, attempt = 0) {
      const db = window.BhumiCloud ? window.BhumiCloud.getDb() : null;

      if (!db) {
        if (attempt < 32) {
          setTimeout(() => {
            if (activePropId === cleanId) {
              this.fetchPropertyFromCloudWithRetry(cleanId, attempt + 1);
            }
          }, 250);
        } else {
          this.renderNotFoundState(cleanId);
        }
        return;
      }

      try {
        const snap = await db.collection('properties').doc(cleanId).get();
        if (snap.exists) {
          const propObj = { id: snap.id, ...snap.data() };
          detailLocalCache.set(cleanId, propObj);

          if (window.BhumiHomeFeed && typeof window.BhumiHomeFeed.injectSingleProperty === 'function') {
            window.BhumiHomeFeed.injectSingleProperty(propObj);
          }

          // Increment property views counter silently
          try {
            const FieldValue = window.firebase && window.firebase.firestore && window.firebase.firestore.FieldValue;
            if (FieldValue && typeof FieldValue.increment === 'function') {
              db.collection('properties').doc(cleanId).update({
                viewsCount: FieldValue.increment(1)
              }).catch(() => {});
            }
          } catch (e) {}

          if (activePropId === cleanId) {
            this.renderDetailView(cleanId);
          }
        } else {
          this.renderNotFoundState(cleanId);
        }
      } catch (err) {
        if (attempt < 4) {
          setTimeout(() => this.fetchPropertyFromCloudWithRetry(cleanId, attempt + 1), 400);
        } else {
          this.renderNotFoundState(cleanId);
        }
      }
    },

    renderNotFoundState(cleanId) {
      const mount = document.getElementById('stageDetailMount');
      const footerMount = document.getElementById('stageDetailLeadFooter');
      if (footerMount) footerMount.innerHTML = '';
      if (!mount) return;

      const s = window.BhumiSecurity.sanitize;
      mount.innerHTML = `
        <div class="bg-empty-box">
          <div class="bg-empty-icon">🏡</div>
          <h3 style="font-size:16px;font-weight:800;margin-bottom:6px;">Property (${s(cleanId)}) Not Found</h3>
          <p style="font-size:12.5px;color:#52665B;margin-bottom:14px;">Yeh listing ab available nahi hai, delete ho chuki hai, ya owner ne close kar di hai.</p>
          <button type="button" class="bg-cta-green" onclick="BhumiRouter.closeTopOverlay()">Back to Explore</button>
        </div>
      `;
    },

    renderDetailView(rawPropId) {
      const cleanId = decodeURIComponent(String(rawPropId || '')).split('?')[0].trim();
      const prop = this.getProperty(cleanId);
      const mount = document.getElementById('stageDetailMount');
      const footerMount = document.getElementById('stageDetailLeadFooter');
      const headerTitle = document.getElementById('stageDetailHeaderTitle');
      const headerActions = document.getElementById('stageDetailHeaderActions');

      if (!mount) return;
      activePropId = cleanId;

      if (!prop) {
        if (headerTitle) headerTitle.textContent = `${cleanId} • Loading...`;
        if (headerActions) headerActions.innerHTML = '';
        if (footerMount) footerMount.innerHTML = '';
        mount.innerHTML = `
          <div class="detail-page-shell">
            <div class="skeleton-shimmer" style="height:230px;border-radius:22px;"></div>
            <div class="skeleton-shimmer" style="height:120px;border-radius:20px;"></div>
            <div style="text-align:center;font-size:12.5px;font-weight:700;color:#1B5E3A;padding:8px;">
              🔍 Loading Listing <strong>${window.BhumiSecurity.sanitize(cleanId)}</strong> from Bhumi-Go Cloud...
            </div>
          </div>
        `;
        this.fetchPropertyFromCloudWithRetry(cleanId, 0);
        return;
      }

      const s = window.BhumiSecurity.sanitize;
      const user = window.BhumiCloud ? window.BhumiCloud.getUser() : null;
      const isOwn = Boolean(user && prop.ownerId === user.uid);
      const savedIds = window.BhumiHomeFeed ? window.BhumiHomeFeed.getSavedIds() : [];
      const isSaved = savedIds.includes(prop.id);
      const isUnlocked = this.isContactUnlockedForVisitor(prop.id);
      const qrVisitor = qrUnlockedVisitors.get(prop.id) || null;

      const photos = this.getPhotoList(prop);
      const fallbackArt = window.BhumiMedia.getArtworkDataUri(prop.category, prop.location);

      if (headerTitle) {
        headerTitle.textContent = `${prop.id} • ${prop.statusLabel}`;
      }

      if (headerActions) {
        headerActions.innerHTML = `
          <button
            type="button"
            class="detail-status-card-btn"
            onclick="BhumiDetailPage.openStatusCardModal('${s(prop.id)}')"
          >
            🪪 Status Card
          </button>
          <button
            type="button"
            class="detail-icon-circle ${isSaved ? 'is-saved' : ''}"
            aria-label="Save Property"
            onclick="BhumiDetailPage.handleToggleSave('${s(prop.id)}')"
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="${isSaved ? 'currentColor' : 'none'}" stroke="currentColor" stroke-width="2.2">
              <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/>
            </svg>
          </button>
        `;
      }

      const shareProg = window.BhumiCloud ? window.BhumiCloud.getViralShareProgress() : { count: 0, unlocked: false };
      const isPlot = prop.category === 'plot';
      const areaNum = Number(prop.areaSqFt) || 1361;
      const katthaVal = (areaNum / 1361.25).toFixed(2).replace(/\.?0+$/, '');
      const dhurVal = (areaNum / 68.0625).toFixed(1).replace(/\.0$/, '');
      const gajVal = Math.round(areaNum / 9).toLocaleString('en-IN');

      const landBreakdownHTML = isPlot
        ? `
          <div class="detail-info-card">
            <div class="detail-sec-heading">
              <span>📐 Land Measurement Breakdown</span>
              <span class="bg-zero-pill">Patna / Bihar Std</span>
            </div>
            <div class="detail-specs-matrix">
              <div class="detail-spec-tile">
                <div class="detail-spec-ic">📏</div>
                <div><span>Kattha</span><strong>${katthaVal} Kattha</strong></div>
              </div>
              <div class="detail-spec-tile">
                <div class="detail-spec-ic">📐</div>
                <div><span>Dhur</span><strong>${dhurVal} Dhur</strong></div>
              </div>
              <div class="detail-spec-tile">
                <div class="detail-spec-ic">🗺️</div>
                <div><span>Square Feet</span><strong>${areaNum.toLocaleString('en-IN')} sq.ft</strong></div>
              </div>
              <div class="detail-spec-tile">
                <div class="detail-spec-ic">🧱</div>
                <div><span>Square Gaj</span><strong>${gajVal} Gaj</strong></div>
              </div>
            </div>
          </div>
        `
        : '';

      const amenitiesList = Array.isArray(prop.amenities) && prop.amenities.length > 0
        ? prop.amenities
        : ['24x7 Water Supply', 'Direct Owner Deal', '0% Brokerage'];

      const landmarksList = Array.isArray(prop.landmarks) && prop.landmarks.length > 0
        ? prop.landmarks
        : [{ name: prop.location, dist: 'Prime Area' }];

      const cleanOwnerDigits = String(prop.ownerMobile || '').replace(/\D/g, '');
      const ownerPhoneDisplay = isUnlocked && /^[6-9]\d{9}$/.test(cleanOwnerDigits)
        ? `+91 ${cleanOwnerDigits}`
        : window.BhumiSecurity.maskPhone(prop.ownerMobile);

      const ownerInitials = s(prop.ownerName || 'DO')
        .split(/\s+/)
        .map((w) => w[0])
        .join('')
        .slice(0, 2)
        .toUpperCase();

      const qrVisitorGateHTML = !isUnlocked
        ? `
          <div class="qr-visitor-unlock-card" id="qrVisitorUnlockBox">
            <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:4px;">
              <strong style="font-size:14px;color:#13221B;">📱 Unlock Owner WhatsApp &amp; Call</strong>
              <span class="bg-zero-pill">Owner Privacy Safe</span>
            </div>
            <p style="font-size:12px;color:#52665B;line-height:1.42;">
              Owner ne gate par privacy ke liye number hide rakha hai. Neeche apna naam aur 10-digit mobile number daalein—turant owner ka number &amp; WhatsApp khul jayega!
            </p>
            <form onsubmit="BhumiDetailPage.submitQrVisitorUnlock(event, '${s(prop.id)}')">
              <div class="qr-unlock-inputs-row">
                <input
                  type="text"
                  id="qrVisitorNameInput"
                  class="qr-unlock-field"
                  placeholder="Aapka Naam (e.g. Rahul Kumar)"
                  maxlength="45"
                  required
                />
                <input
                  type="tel"
                  id="qrVisitorMobileInput"
                  class="qr-unlock-field"
                  placeholder="10-digit Mobile Number"
                  maxlength="10"
                  inputmode="numeric"
                  required
                />
              </div>
              <button type="submit" class="bg-cta-green" style="width:100%;height:42px;font-size:13px;">
                🔓 Unlock Direct Owner Number &amp; WhatsApp →
              </button>
            </form>
          </div>
        `
        : '';

      mount.scrollTop = 0;
      mount.innerHTML = `
        <div class="detail-page-shell">

          <div class="detail-gallery-box">
            <div class="detail-gallery-track" id="detailGalleryTrack" onscroll="BhumiDetailPage.onGalleryScroll()">
              ${photos
                .map(
                  (src, i) => `
                  <div class="detail-gallery-slide" onclick="BhumiDetailPage.openLightbox(${i})">
                    <img src="${src}" alt="${s(prop.title)} - Photo ${i + 1}" onerror="this.onerror=null;this.src='${fallbackArt}';" />
                  </div>
                `
                )
                .join('')}
            </div>

            <div class="detail-gallery-badges">
              ${prop.isNew ? '<span class="badge-dark-glass">New</span>' : ''}
              ${prop.featuredPinned || prop.viralFeatured ? '<span class="badge-featured-gold">★ Top Featured</span>' : ''}
              ${prop.fieldVerified ? '<span class="badge-dark-glass" style="background:#1B5E3A;">✓ Field Verified</span>' : ''}
            </div>

            <span class="detail-photo-counter" id="detailPhotoCounter">1 / ${photos.length}</span>

            ${
              photos.length > 1
                ? `
                <button type="button" class="detail-gallery-arrow prev" aria-label="Previous Photo" onclick="BhumiDetailPage.stepSlide(-1)">‹</button>
                <button type="button" class="detail-gallery-arrow next" aria-label="Next Photo" onclick="BhumiDetailPage.stepSlide(1)">›</button>
              `
                : ''
            }
          </div>

          <div class="detail-info-card">
            <div class="detail-price-header">
              <div class="detail-big-price">${s(prop.priceText)}<small>${s(prop.priceUnit || '')}</small></div>
              <span class="bg-zero-pill">0% Brokerage • Direct</span>
            </div>

            <h1 class="detail-main-h1">${s(prop.title)}</h1>
            <div class="detail-loc-sub">📍 ${s(prop.location)}</div>

            <div class="detail-deposit-row">
              <div class="detail-dep-box">
                <span>${prop.mode === 'buy' ? 'Registry / Loan Status' : 'Security Deposit'}</span>
                <strong>${s(prop.depositText || '1 Month')}</strong>
              </div>
              <div class="detail-dep-box">
                <span>${prop.mode === 'buy' ? 'Ownership / Mutation' : 'Maintenance / Extra'}</span>
                <strong>${s(prop.maintenanceText || 'Included')}</strong>
              </div>
            </div>

            ${
              !isOwn
                ? `<button
                    type="button"
                    style="width:100%;margin-top:11px;height:38px;border-radius:9999px;background:#EBF3EE;border:1.5px solid #1B5E3A;color:#1B5E3A;font-size:12px;font-weight:800;display:flex;align-items:center;justify-content:center;gap:6px;"
                    onclick="BhumiHomeFeed.sharePropertyWhatsApp('${s(prop.id)}')"
                  >
                    📤 Share on WhatsApp (${shareProg.unlocked ? '★ Top Featured Active' : `Earn Top Featured: ${Math.min(5, shareProg.count)}/5`})
                  </button>`
                : ''
            }
          </div>

          ${qrVisitorGateHTML}

          <div class="detail-info-card">
            <div class="detail-sec-heading">
              <span>Property Specifications</span>
              <span style="font-size:11px;font-weight:700;color:#1B5E3A;">ID: ${s(prop.id)}</span>
            </div>

            <div class="detail-specs-matrix">
              <div class="detail-spec-tile">
                <div class="detail-spec-ic">🏠</div>
                <div><span>Configuration</span><strong>${s(prop.beds)}</strong></div>
              </div>
              <div class="detail-spec-tile">
                <div class="detail-spec-ic">📐</div>
                <div><span>Total Area</span><strong>${s(prop.area)}</strong></div>
              </div>
              <div class="detail-spec-tile">
                <div class="detail-spec-ic">🚿</div>
                <div><span>Bath / Road</span><strong>${s(prop.baths)}</strong></div>
              </div>
              <div class="detail-spec-tile">
                <div class="detail-spec-ic">🛋️</div>
                <div><span>Furnishing</span><strong>${s(prop.furnishing || 'Semi-Furnished')}</strong></div>
              </div>
              <div class="detail-spec-tile">
                <div class="detail-spec-ic">🏢</div>
                <div><span>Floor / Access</span><strong>${s(prop.floorInfo || 'Ground / 1st')}</strong></div>
              </div>
              <div class="detail-spec-tile">
                <div class="detail-spec-ic">👥</div>
                <div><span>Preferred</span><strong>${s(prop.preferredTenant || 'Family / Working')}</strong></div>
              </div>
            </div>
          </div>

          ${landBreakdownHTML}

          <div class="detail-info-card">
            <div class="detail-sec-heading"><span>About This Property</span></div>
            <p class="detail-desc-para">${s(prop.description)}</p>

            <div class="detail-sec-heading" style="margin-top:14px;"><span>Facilities &amp; Highlights</span></div>
            <div class="detail-amenities-flex">
              ${amenitiesList.map((am) => `<span class="detail-amenity-pill">✓ ${s(am)}</span>`).join('')}
            </div>

            <div class="detail-sec-heading" style="margin-top:14px;"><span>Nearby Landmarks</span></div>
            <div class="detail-landmarks-list">
              ${landmarksList
                .map(
                  (lm) => `
                  <div class="detail-landmark-row">
                    <span>📍 ${s(lm.name)}</span>
                    <strong>${s(lm.dist)}</strong>
                  </div>
                `
                )
                .join('')}
            </div>
          </div>

          <div class="detail-owner-card">
            <div class="detail-owner-top">
              <div class="detail-owner-avatar">${ownerInitials}</div>
              <div style="min-width:0;flex:1;">
                <strong style="display:block;font-size:15px;color:#13221B;">${s(prop.ownerName)}</strong>
                <span style="font-size:11.5px;color:#52665B;">✓ Direct Owner • 📞 ${ownerPhoneDisplay}</span>
              </div>
              <span class="bg-zero-pill">${isUnlocked ? 'Unlocked ✓' : 'No Broker'}</span>
            </div>

            ${
              qrVisitor
                ? `<div style="font-size:11px;font-weight:700;color:#1B5E3A;background:#EBF3EE;padding:7px 10px;border-radius:10px;margin-bottom:10px;">
                    ✓ Contact Unlocked for ${s(qrVisitor.name)} (+91 ${s(qrVisitor.mobile)})
                  </div>`
                : ''
            }

            <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin-bottom:10px;">
              <button
                type="button"
                class="bg-cta-green"
                style="width:100%;height:38px;font-size:12px;"
                onclick="BhumiDetailPage.startInAppMessage('${s(prop.id)}', false)"
              >
                💬 Message
              </button>
              <button
                type="button"
                class="btn-direct-whatsapp"
                style="width:100%;height:38px;font-size:12px;"
                onclick="BhumiDetailPage.contactOwnerWhatsApp('${s(prop.id)}')"
              >
                WhatsApp
              </button>
              <button
                type="button"
                class="btn-direct-call"
                style="width:100%;height:38px;font-size:12px;"
                onclick="BhumiDetailPage.contactOwnerCall('${s(prop.id)}')"
              >
                📞 Call
              </button>
            </div>

            <div class="detail-quick-tools-grid">
              <button
                type="button"
                class="detail-mini-tool-btn"
                onclick="BhumiRouter.openOverlay('tool', { toolId: 'qr-tolet', propertyId: '${s(prop.id)}' })"
              >
                🖨️ QR Gate Poster
              </button>
              <button
                type="button"
                class="detail-mini-tool-btn"
                onclick="BhumiRouter.openOverlay('tool', { toolId: 'rent-agreement' })"
              >
                📄 Rent Agreement
              </button>
              <button
                type="button"
                class="detail-mini-tool-btn"
                onclick="BhumiRouter.openOverlay('tool', { toolId: '${isPlot ? 'unit-converter' : 'emi-calculator'}' })"
              >
                🧮 ${isPlot ? 'Kattha Calc' : 'EMI & Registry'}
              </button>
            </div>
          </div>

          ${
            !isOwn
              ? `<button
                  type="button"
                  class="detail-report-link"
                  onclick="BhumiDetailPage.openReportBrokerModal('${s(prop.id)}')"
                >
                  ⚠️ Report Broker / Agent / Fake Owner (5 Reports = Permanent Firebase Block)
                </button>`
              : ''
          }
        </div>
      `;

      if (footerMount) {
        footerMount.innerHTML = `
          <div class="detail-sticky-lead-footer">
            <div class="detail-lead-inner">
              <button
                type="button"
                class="btn-direct-call"
                style="flex:0.9;"
                onclick="BhumiDetailPage.contactOwnerCall('${s(prop.id)}')"
              >
                📞 Call
              </button>
              <button
                type="button"
                class="btn-book-visit"
                style="flex:1.15;"
                onclick="BhumiDetailPage.startInAppMessage('${s(prop.id)}', false)"
              >
                💬 Message Owner
              </button>
              <button
                type="button"
                class="btn-direct-whatsapp"
                style="flex:1;"
                onclick="BhumiDetailPage.contactOwnerWhatsApp('${s(prop.id)}')"
              >
                WhatsApp
              </button>
            </div>
          </div>
        `;
      }
    },

    async submitQrVisitorUnlock(e, propId) {
      e.preventDefault();
      const prop = this.getProperty(propId);
      if (!prop) return;

      const nameVal = window.BhumiSecurity.sanitize(
        document.getElementById('qrVisitorNameInput')?.value || 'QR Gate Visitor'
      );
      const mobileVal = String(document.getElementById('qrVisitorMobileInput')?.value || '').replace(/\D/g, '');

      if (nameVal.length < 2) {
        window.BhumiRouter.showToast('Kripya apna naam likhein');
        return;
      }
      if (!/^[6-9]\d{9}$/.test(mobileVal)) {
        window.BhumiRouter.showToast('Sahi 10-digit mobile number daalein');
        return;
      }

      qrUnlockedVisitors.set(prop.id, { name: nameVal, mobile: mobileVal });
      this.renderDetailView(prop.id);
      window.BhumiRouter.showToast('✓ Owner Call & WhatsApp Number Unlocked!');

      const user = window.BhumiCloud ? window.BhumiCloud.getUser() : null;
      const db = window.BhumiCloud ? window.BhumiCloud.getDb() : null;
      if (user && db) {
        const leadId = `QRLEAD_${Date.now()}_${user.uid.slice(0, 5)}`;
        try {
          await db.collection('leads').doc(leadId).set({
            leadId,
            propertyId: prop.id,
            propertyTitle: prop.title,
            ownerId: prop.ownerId || 'verified_owner_bg',
            ownerName: prop.ownerName || 'Direct Owner',
            seekerId: user.uid,
            seekerName: nameVal,
            seekerMobile: mobileVal,
            channel: 'qr_gate_scan',
            createdAt: new Date().toISOString()
          });
        } catch (err) {}
      }
    },

    focusQrUnlockBox(propId) {
      const box = document.getElementById('qrVisitorUnlockBox');
      if (box) {
        box.scrollIntoView({ behavior: 'smooth', block: 'center' });
        const inp = document.getElementById('qrVisitorMobileInput');
        if (inp) inp.focus();
        window.BhumiRouter.showToast('Pehle apna 10-digit mobile number daal kar Owner Contact unlock karein');
        return;
      }
      window.BhumiCloud.openGoogleLoginSheet(() => this.renderDetailView(propId));
    },

    onGalleryScroll() {
      const track = document.getElementById('detailGalleryTrack');
      const counter = document.getElementById('detailPhotoCounter');
      if (!track || !counter) return;
      const w = track.clientWidth || 1;
      const idx = Math.round(track.scrollLeft / w);
      const total = track.children.length || 1;
      activeSlideIndex = Math.max(0, Math.min(total - 1, idx));
      counter.textContent = `${activeSlideIndex + 1} / ${total}`;
    },

    stepSlide(delta) {
      const track = document.getElementById('detailGalleryTrack');
      if (!track) return;
      const total = track.children.length || 1;
      const nextIdx = (activeSlideIndex + delta + total) % total;
      track.scrollTo({ left: nextIdx * track.clientWidth, behavior: 'smooth' });
    },

    openLightbox(startIdx = 0) {
      const prop = this.getProperty(activePropId);
      if (!prop) return;
      const photos = this.getPhotoList(prop);
      const idx = Math.max(0, Math.min(photos.length - 1, startIdx));

      let lb = document.getElementById('bhumigoPhotoLightbox');
      if (!lb) {
        lb = document.createElement('div');
        lb.id = 'bhumigoPhotoLightbox';
        lb.className = 'detail-lightbox-backdrop';
        document.body.appendChild(lb);
      }

      lightboxOpen = true;
      lb.innerHTML = `
        <div class="lightbox-top-bar">
          <span>${idx + 1} / ${photos.length} • ${window.BhumiSecurity.sanitize(prop.title)}</span>
          <button type="button" onclick="BhumiDetailPage.closeLightbox()" style="width:36px;height:36px;border-radius:50%;background:rgba(255,255,255,0.18);color:#FFFFFF;font-size:20px;font-weight:800;">×</button>
        </div>
        <div class="lightbox-img-wrap" onclick="BhumiDetailPage.closeLightbox()">
          <img src="${photos[idx]}" alt="" />
        </div>
      `;
      window.requestAnimationFrame(() => lb.classList.add('is-open'));
    },

    closeLightbox() {
      lightboxOpen = false;
      const lb = document.getElementById('bhumigoPhotoLightbox');
      if (lb) lb.classList.remove('is-open');
    },

    handleToggleSave(propId) {
      if (window.BhumiHomeFeed) {
        window.BhumiHomeFeed.toggleCloudSave(propId).then(() => {
          this.renderDetailView(propId);
        });
      }
    },

    startInAppMessage(propId, autoBookVisit = false) {
      if (window.BhumiMessagesVisits && typeof window.BhumiMessagesVisits.openOrCreateThreadForProperty === 'function') {
        window.BhumiMessagesVisits.openOrCreateThreadForProperty(propId, autoBookVisit);
      } else {
        window.BhumiRouter.openOverlay('chat', { propertyId: propId, autoBookVisit });
      }
    },

    async logCloudLead(prop, channel) {
      const user = window.BhumiCloud ? window.BhumiCloud.getUser() : null;
      const db = window.BhumiCloud ? window.BhumiCloud.getDb() : null;
      if (!user || !db || !prop) return;

      const leadId = `LEAD_${Date.now()}_${user.uid.slice(0, 5)}`;
      try {
        await db.collection('leads').doc(leadId).set({
          leadId,
          propertyId: prop.id,
          propertyTitle: prop.title,
          ownerId: prop.ownerId || 'verified_owner_bg',
          ownerName: prop.ownerName || 'Direct Owner',
          seekerId: user.uid,
          seekerName: user.name,
          seekerMobile: user.mobile || '',
          channel,
          createdAt: new Date().toISOString()
        });
      } catch (e) {}
    },

    contactOwnerCall(propId) {
      if (!this.isContactUnlockedForVisitor(propId)) {
        this.focusQrUnlockBox(propId);
        return;
      }

      const prop = this.getProperty(propId);
      if (!prop || !prop.ownerMobile) {
        window.BhumiRouter.showToast('Owner ka mobile number abhi update nahi hai — Message Owner use karein');
        return;
      }

      this.logCloudLead(prop, 'call');
      window.location.href = `tel:+91${String(prop.ownerMobile).replace(/\D/g, '')}`;
    },

    contactOwnerWhatsApp(propId) {
      if (!this.isContactUnlockedForVisitor(propId)) {
        this.focusQrUnlockBox(propId);
        return;
      }

      const prop = this.getProperty(propId);
      if (!prop) return;

      const user = window.BhumiCloud ? window.BhumiCloud.getUser() : null;
      const qrVisitor = qrUnlockedVisitors.get(propId) || null;
      const senderLabel = user
        ? user.name
        : qrVisitor
        ? `${qrVisitor.name} (${qrVisitor.mobile})`
        : 'Bhumi-Go Visitor';

      this.logCloudLead(prop, 'whatsapp');
      const mobile = String(prop.ownerMobile || '').replace(/\D/g, '');
      const text = encodeURIComponent(
        `Namaste ${prop.ownerName} ji, maine Bhumi-Go app par aapki property dekhi:\n` +
        `🏡 ${prop.title} (${prop.id})\n` +
        `💰 ${prop.priceText}${prop.priceUnit || ''} • 📍 ${prop.location}\n` +
        `Kya yeh abhi available hai? — ${senderLabel}`
      );

      if (/^[6-9]\d{9}$/.test(mobile)) {
        window.open(`https://wa.me/91${mobile}?text=${text}`, '_blank', 'noopener');
      } else {
        window.open(`https://wa.me/?text=${text}`, '_blank', 'noopener');
      }
    },

    openReportBrokerModal(propId) {
      const user = window.BhumiCloud ? window.BhumiCloud.getUser() : null;
      if (!user) {
        window.BhumiCloud.openGoogleLoginSheet(() => this.openReportBrokerModal(propId));
        return;
      }

      const prop = this.getProperty(propId);
      if (!prop) return;
      if (prop.ownerId === user.uid) {
        window.BhumiRouter.showToast('Aap apni khud ki listing report nahi kar sakte');
        return;
      }

      const s = window.BhumiSecurity.sanitize;
      const reasons = [
        'Broker / Dalal hai — Commission maang raha hai',
        'Agent fake ID banakar direct owner ban raha hai',
        'Property pehle se Rented / Sold ho chuki hai',
        'Galat kiraya / fake photos / fraud listing'
      ];

      window.BhumiRouter.openSheet(`
        <div>
          <span style="display:inline-block;font-size:10px;font-weight:800;background:#FEE2E2;color:#B91C1C;padding:3px 9px;border-radius:9999px;margin-bottom:6px;">
            🛡️ 5-REPORT AUTO-BLOCK SHIELD
          </span>
          <h3 style="font-size:17px;font-weight:800;color:#13221B;margin-bottom:4px;">
            Report Broker / Agent / Owner
          </h3>
          <p style="font-size:12px;color:#52665B;line-height:1.45;margin-bottom:12px;">
            Agar <strong>5 alag-alag users</strong> is account/listing par report karte hain, toh yeh broker/agent/owner Firebase se <strong>permanently lock</strong> ho jayega aur khud ko unblock nahi kar payega.
          </p>

          <form onsubmit="BhumiDetailPage.submitFiveReportLock(event, '${s(prop.id)}')">
            <div style="display:flex;flex-direction:column;gap:8px;margin-bottom:14px;">
              ${reasons
                .map(
                  (r, i) => `
                  <label style="display:flex;align-items:center;gap:9px;background:#F4F7F5;border:1px solid var(--border-subtle);border-radius:12px;padding:10px 12px;cursor:pointer;">
                    <input type="radio" name="bgReportReason" value="${s(r)}" ${i === 0 ? 'checked' : ''} style="accent-color:#DC2626;" />
                    <span style="font-size:12.5px;font-weight:700;color:#13221B;">${s(r)}</span>
                  </label>
                `
                )
                .join('')}
            </div>

            <button type="submit" class="bg-cta-green" style="width:100%;height:44px;background:#DC2626;font-size:13.5px;">
              🚫 Submit Verified Report
            </button>
          </form>
        </div>
      `);
    },

    async submitFiveReportLock(e, propId) {
      e.preventDefault();
      const user = window.BhumiCloud ? window.BhumiCloud.getUser() : null;
      const db = window.BhumiCloud ? window.BhumiCloud.getDb() : null;
      const prop = this.getProperty(propId);
      if (!user || !db || !prop) return;

      if (!window.BhumiSecurity.checkRateLimit('broker_report_submit', 5, 30000)) {
        window.BhumiRouter.showToast('Thoda ruk kar report submit karein');
        return;
      }

      const checkedRadio = document.querySelector('input[name="bgReportReason"]:checked');
      const reason = window.BhumiSecurity.sanitize(
        checkedRadio ? checkedRadio.value : 'Broker / Spam listing reported'
      );

      const targetOwnerId = prop.ownerId || `owner_${prop.id}`;
      const reportDocId = `REP_${targetOwnerId}_${user.uid}`;
      const nowISO = new Date().toISOString();

      try {
        const existingRep = await db.collection('broker_reports').doc(reportDocId).get();
        if (existingRep.exists) {
          window.BhumiRouter.closeSheet();
          window.BhumiRouter.showToast('Aap pehle hi is account par report darj kar chuke hain ✓');
          return;
        }

        await db.collection('broker_reports').doc(reportDocId).set({
          id: reportDocId,
          propertyId: prop.id,
          propertyTitle: prop.title,
          ownerId: targetOwnerId,
          ownerName: prop.ownerName || 'Owner',
          reporterId: user.uid,
          reporterName: user.name,
          reason,
          status: 'open',
          createdAt: nowISO
        });

        const blockRef = db.collection('blocked_accounts').doc(targetOwnerId);
        const blockSnap = await blockRef.get();
        const prevReporters =
          blockSnap.exists && Array.isArray(blockSnap.data()?.reportedBy)
            ? blockSnap.data().reportedBy
            : [];
        const uniqueReporters = Array.from(new Set([...prevReporters, user.uid]));
        const totalReports = uniqueReporters.length;
        const shouldPermanentLock = totalReports >= 5;

        await blockRef.set(
          {
            targetUid: targetOwnerId,
            targetName: prop.ownerName || 'Reported Account',
            reportedBy: uniqueReporters,
            reportCount: totalReports,
            blocked: shouldPermanentLock,
            lastReason: reason,
            updatedAt: nowISO
          },
          { merge: true }
        );

        try {
          const propRef = db.collection('properties').doc(prop.id);
          const propSnap = await propRef.get();
          if (propSnap.exists) {
            const pData = propSnap.data() || {};
            const pReporters = Array.isArray(pData.reportedBy) ? pData.reportedBy : [];
            const nextPropReporters = Array.from(new Set([...pReporters, user.uid]));
            await propRef.update({
              reportedBy: nextPropReporters,
              moderationStatus: nextPropReporters.length >= 5 ? 'suspended' : (pData.moderationStatus || 'approved')
            });
          }
        } catch (err) {}

        if (shouldPermanentLock && !targetOwnerId.startsWith('verified_owner_')) {
          try {
            await db.collection('users').doc(targetOwnerId).update({
              banned: true,
              reportedBy: uniqueReporters,
              bannedAt: nowISO
            });
          } catch (err) {}
        }

        window.BhumiRouter.closeSheet();
        if (shouldPermanentLock) {
          window.BhumiRouter.showToast('🚫 5/5 Reports Complete! Account Permanently Locked in Firebase!');
          window.BhumiRouter.closeTopOverlay();
        } else {
          window.BhumiRouter.showToast(`🛡️ Report Recorded (${totalReports}/5). 5 reports par automatic block ho jayega!`);
        }
      } catch (err) {
        if (window.BhumiDiagnostics) {
          window.BhumiDiagnostics.record(
            'REPORT_LOCK_ERROR',
            err && err.message ? err.message : 'Report submit failed',
            err && err.code ? `Code: ${err.code}` : '',
            'js/property-detail-batch4.js'
          );
        }
        window.BhumiRouter.showToast('Report submit nahi ho paya — Firestore rules publish check karein');
      }
    },

    openStatusCardModal(propId) {
      const prop = this.getProperty(propId);
      if (!prop) return;

      const defaultBadge = prop.mode === 'buy' ? 'AVAILABLE FOR SALE' : 'AVAILABLE FOR RENT';
      this.renderStatusCardPreview(prop, defaultBadge);
    },

    renderStatusCardPreview(prop, statusBanner) {
      const s = window.BhumiSecurity.sanitize;
      const statuses =
        prop.mode === 'buy'
          ? ['AVAILABLE FOR SALE', 'JUST SOLD • 0% BROKERAGE', 'PRICE REDUCED']
          : ['AVAILABLE FOR RENT', 'RENTED OUT • BHUMI-GO', 'IMMEDIATE SHIFTING'];

      window.BhumiRouter.openSheet(`
        <div>
          <h3 style="font-size:17px;font-weight:800;margin-bottom:4px;">🪪 Viral Property Status Card</h3>
          <p style="font-size:12px;color:#52665B;margin-bottom:10px;">WhatsApp Status ya Instagram par lagane ke liye HD card download karein:</p>

          <div style="display:flex;flex-wrap:wrap;gap:6px;margin-bottom:12px;">
            ${statuses
              .map(
                (st) => `<button type="button" class="wiz-suggest-chip" onclick="BhumiDetailPage.renderStatusCardPreview(BhumiDetailPage.getProperty('${s(prop.id)}'), '${st}')">${st}</button>`
              )
              .join('')}
          </div>

          <div class="status-card-preview-frame">
            <span class="sc-badge-pill">${s(statusBanner)}</span>
            <h4 style="font-size:16px;font-weight:800;margin-bottom:4px;">${s(prop.title)}</h4>
            <div style="font-size:19px;font-weight:800;color:#4ADE80;margin-bottom:6px;">${s(prop.priceText)}${s(prop.priceUnit || '')}</div>
            <div style="font-size:12px;opacity:0.9;">📍 ${s(prop.location)} • ${s(prop.beds)} • ${s(prop.area)}</div>
            <div style="margin-top:10px;padding-top:8px;border-top:1px solid rgba(255,255,255,0.18);font-size:11px;opacity:0.85;">
              Direct Owner: ${s(prop.ownerName)} • Bhumi-Go (0% Brokerage)
            </div>
          </div>

          <button type="button" class="bg-cta-green" style="width:100%;height:44px;" onclick="BhumiDetailPage.downloadStatusCardPNG('${s(prop.id)}', '${s(statusBanner)}')">
            ⬇️ Save HD Status Card Image
          </button>
        </div>
      `);
    },

    downloadStatusCardPNG(propId, statusBanner) {
      const prop = this.getProperty(propId);
      if (!prop) return;

      const W = 1080;
      const H = 1080;
      const canvas = document.createElement('canvas');
      canvas.width = W;
      canvas.height = H;
      const ctx = canvas.getContext('2d');

      const grad = ctx.createLinearGradient(0, 0, W, H);
      grad.addColorStop(0, '#13221B');
      grad.addColorStop(1, '#1B5E3A');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, W, H);

      ctx.fillStyle = '#4ADE80';
      ctx.beginPath();
      ctx.roundRect(72, 90, 560, 64, 32);
      ctx.fill();

      ctx.fillStyle = '#113A24';
      ctx.font = '900 28px sans-serif';
      ctx.fillText(statusBanner, 102, 132);

      ctx.fillStyle = '#FFFFFF';
      ctx.font = '900 54px sans-serif';
      ctx.fillText((prop.title || '').slice(0, 28), 72, 260);
      if ((prop.title || '').length > 28) {
        ctx.fillText((prop.title || '').slice(28, 56), 72, 330);
      }

      ctx.fillStyle = '#4ADE80';
      ctx.font = '900 84px sans-serif';
      ctx.fillText(`${prop.priceText}${prop.priceUnit || ''}`, 72, 470);

      ctx.fillStyle = '#E2EBE5';
      ctx.font = 'bold 34px sans-serif';
      ctx.fillText(`Location: ${prop.location}`, 72, 560);
      ctx.fillText(`Specs: ${prop.beds} • ${prop.area} • ${prop.furnishing || 'Verified'}`, 72, 620);

      ctx.strokeStyle = 'rgba(255,255,255,0.25)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(72, 740);
      ctx.lineTo(W - 72, 740);
      ctx.stroke();

      ctx.fillStyle = '#FFFFFF';
      ctx.font = 'bold 34px sans-serif';
      ctx.fillText(`Direct Owner: ${prop.ownerName} (0% Brokerage)`, 72, 820);
      ctx.fillStyle = '#86EFAC';
      ctx.font = 'bold 28px sans-serif';
      ctx.fillText(`Search ID "${prop.id}" on Bhumi-Go`, 72, 890);

      const link = document.createElement('a');
      link.download = `BhumiGo-Status-${prop.id}.png`;
      link.href = canvas.toDataURL('image/png');
      link.click();
      window.BhumiRouter.showToast('HD Status Card Saved! ✓');
    }
  };

  window.BhumiDetailPage = BhumiDetailPage;

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => BhumiDetailPage.init());
  } else {
    BhumiDetailPage.init();
  }
})(window);
