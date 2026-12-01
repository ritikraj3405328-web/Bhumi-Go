/**
 * ============================================================================
 * BHUMI-GO BATCH 10 — VIRAL GROWTH TOOL #1: PRINTABLE QR "TO-LET" GATE POSTER
 * - Built-in ISO/IEC 18004 Byte-Mode QR Code Generator (Zero External APIs)
 * - Auto-fills from Landlord's Listed Properties or Custom Details
 * - 3 High-Contrast A4 Gate Themes (Forest Green, Crimson Red, Ink-Saver Mono)
 * - Anti-Spam Phone Privacy Toggle ("Scan QR to View Owner Number & Photos")
 * - High-DPI (1240x1754px) PNG Image Download + Clean @media print A4 PDF
 * - Hooks directly into More Features Hub (Batch 3), Detail (Batch 4) & Dashboard (Batch 7)
 * ============================================================================
 */

(function (window) {
  'use strict';

  /* ==========================================================================
     COMPACT ISO/IEC 18004 BYTE-MODE QR CODE GENERATOR (VERSIONS 1–6, ECC-M)
     Generates 100% camera-scannable QR codes offline in browser RAM
     ========================================================================== */
  const QRGenerator = (function () {
    const EXP = new Uint8Array(512);
    const LOG = new Uint8Array(256);
    let x = 1;
    for (let i = 0; i < 255; i++) {
      EXP[i] = x;
      LOG[x] = i;
      x <<= 1;
      if (x & 0x100) x ^= 0x11d;
    }
    for (let i = 255; i < 512; i++) EXP[i] = EXP[i - 255];

    function gfMul(a, b) {
      return a === 0 || b === 0 ? 0 : EXP[LOG[a] + LOG[b]];
    }

    function rsGeneratorPoly(degree) {
      let poly = [1];
      for (let i = 0; i < degree; i++) {
        const next = new Array(poly.length + 1).fill(0);
        const factor = EXP[i];
        for (let j = 0; j < poly.length; j++) {
          next[j] ^= poly[j];
          next[j + 1] ^= gfMul(poly[j], factor);
        }
        poly = next;
      }
      return poly;
    }

    function rsComputeECC(dataBytes, eccLen) {
      const gen = rsGeneratorPoly(eccLen);
      const res = new Uint8Array(eccLen);
      for (let i = 0; i < dataBytes.length; i++) {
        const factor = dataBytes[i] ^ res[0];
        res.copyWithin(0, 1);
        res[eccLen - 1] = 0;
        for (let j = 0; j < eccLen; j++) {
          res[j] ^= gfMul(gen[j + 1], factor);
        }
      }
      return res;
    }

    // Version specs for ECC Level M: [version, totalDataBytes, eccBytesPerBlock, numBlocks, alignCenters]
    const VERSIONS_M = [
      null,
      [1, 16, 10, 1, []],
      [2, 28, 16, 1, [6, 18]],
      [3, 44, 26, 1, [6, 22]],
      [4, 64, 18, 2, [6, 26]],
      [5, 86, 24, 2, [6, 30]],
      [6, 108, 16, 4, [6, 34]]
    ];

    function chooseVersion(byteLen) {
      for (let v = 1; v <= 6; v++) {
        if (byteLen + 2 <= VERSIONS_M[v][1]) return VERSIONS_M[v];
      }
      return VERSIONS_M[6];
    }

    function encodeBytesToCodewords(text, spec) {
      const [, totalData, eccPerBlock, numBlocks] = spec;
      const encoder = new TextEncoder();
      const rawBytes = encoder.encode(text);
      const maxPayload = totalData - 2;
      const bytes = rawBytes.slice(0, maxPayload);

      const bits = [];
      const pushBits = (val, len) => {
        for (let i = len - 1; i >= 0; i--) bits.push((val >>> i) & 1);
      };

      pushBits(0b0100, 4); // Byte mode
      pushBits(bytes.length, 8);
      for (let i = 0; i < bytes.length; i++) pushBits(bytes[i], 8);
      pushBits(0, Math.min(4, totalData * 8 - bits.length));
      while (bits.length % 8 !== 0) bits.push(0);

      const dataCW = [];
      for (let i = 0; i < bits.length; i += 8) {
        let b = 0;
        for (let j = 0; j < 8; j++) b = (b << 1) | bits[i + j];
        dataCW.push(b);
      }

      const padBytes = [0xec, 0x11];
      let pIdx = 0;
      while (dataCW.length < totalData) {
        dataCW.push(padBytes[pIdx % 2]);
        pIdx++;
      }

      // Split into blocks & compute ECC
      const blockLen = Math.floor(totalData / numBlocks);
      const dataBlocks = [];
      const eccBlocks = [];
      for (let b = 0; b < numBlocks; b++) {
        const slice = dataCW.slice(b * blockLen, (b + 1) * blockLen);
        dataBlocks.push(slice);
        eccBlocks.push(rsComputeECC(slice, eccPerBlock));
      }

      const finalStream = [];
      for (let i = 0; i < blockLen; i++) {
        for (let b = 0; b < numBlocks; b++) finalStream.push(dataBlocks[b][i]);
      }
      for (let i = 0; i < eccPerBlock; i++) {
        for (let b = 0; b < numBlocks; b++) finalStream.push(eccBlocks[b][i]);
      }
      return finalStream;
    }

    function buildMatrix(text) {
      const spec = chooseVersion(new TextEncoder().encode(text).length);
      const [ver, , , , alignCenters] = spec;
      const size = 17 + ver * 4;
      const modules = Array.from({ length: size }, () => new Int8Array(size)); // 0=empty, 1=dark, -1=light
      const isFunc = Array.from({ length: size }, () => new Uint8Array(size));

      const setFunc = (r, c, dark) => {
        if (r >= 0 && r < size && c >= 0 && c < size) {
          modules[r][c] = dark ? 1 : -1;
          isFunc[r][c] = 1;
        }
      };

      // Finder patterns + separators
      const drawFinder = (r0, c0) => {
        for (let dr = -1; dr <= 7; dr++) {
          for (let dc = -1; dc <= 7; dc++) {
            const inOuter = dr >= 0 && dr <= 6 && dc >= 0 && dc <= 6;
            const onBorder = dr === 0 || dr === 6 || dc === 0 || dc === 6;
            const inCenter = dr >= 2 && dr <= 4 && dc >= 2 && dc <= 4;
            setFunc(r0 + dr, c0 + dc, inOuter && (onBorder || inCenter));
          }
        }
      };
      drawFinder(0, 0);
      drawFinder(0, size - 7);
      drawFinder(size - 7, 0);

      // Alignment patterns
      for (let i = 0; i < alignCenters.length; i++) {
        for (let j = 0; j < alignCenters.length; j++) {
          const r = alignCenters[i];
          const c = alignCenters[j];
          if (isFunc[r][c]) continue;
          for (let dr = -2; dr <= 2; dr++) {
            for (let dc = -2; dc <= 2; dc++) {
              const dark = Math.max(Math.abs(dr), Math.abs(dc)) !== 1;
              setFunc(r + dr, c + dc, dark);
            }
          }
        }
      }

      // Timing patterns
      for (let i = 8; i < size - 8; i++) {
        if (!isFunc[6][i]) setFunc(6, i, i % 2 === 0);
        if (!isFunc[i][6]) setFunc(i, 6, i % 2 === 0);
      }

      // Reserve format info & dark module
      for (let i = 0; i <= 8; i++) {
        if (!isFunc[8][i]) setFunc(8, i, false);
        if (!isFunc[i][8]) setFunc(i, 8, false);
      }
      for (let i = 0; i < 8; i++) {
        setFunc(8, size - 1 - i, false);
        setFunc(size - 1 - i, 8, false);
      }
      setFunc(size - 8, 8, true);

      // Place data bits (zigzag) with Mask 0 ((r + c) % 2 === 0)
      const codewords = encodeBytesToCodewords(text, spec);
      let bitIdx = 0;
      const totalBits = codewords.length * 8;
      let upward = true;

      for (let right = size - 1; right >= 1; right -= 2) {
        if (right === 6) right = 5;
        for (let step = 0; step < size; step++) {
          const r = upward ? size - 1 - step : step;
          for (let dx = 0; dx < 2; dx++) {
            const c = right - dx;
            if (isFunc[r][c]) continue;
            let bit = 0;
            if (bitIdx < totalBits) {
              bit = (codewords[bitIdx >>> 3] >>> (7 - (bitIdx & 7))) & 1;
              bitIdx++;
            }
            if ((r + c) % 2 === 0) bit ^= 1;
            modules[r][c] = bit ? 1 : -1;
          }
        }
        upward = !upward;
      }

      // Format bits for ECC Level M (00) + Mask 0 (000) -> 15-bit BCH: 0x5412
      const fmt = 0x5412;
      const fmtCoords1 = [
        [8, 0], [8, 1], [8, 2], [8, 3], [8, 4], [8, 5], [8, 7], [8, 8],
        [7, 8], [5, 8], [4, 8], [3, 8], [2, 8], [1, 8], [0, 8]
      ];
      for (let i = 0; i < 15; i++) {
        const dark = ((fmt >>> i) & 1) === 1;
        const [r1, c1] = fmtCoords1[i];
        modules[r1][c1] = dark ? 1 : -1;
        if (i < 8) modules[size - 1 - i][8] = dark ? 1 : -1;
        else modules[8][size - 15 + i] = dark ? 1 : -1;
      }

      return { size, modules };
    }

    function toSVG(text, darkColor = '#13221B') {
      const { size, modules } = buildMatrix(text);
      const quiet = 2;
      const dim = size + quiet * 2;
      let rects = '';
      for (let r = 0; r < size; r++) {
        for (let c = 0; c < size; c++) {
          if (modules[r][c] === 1) {
            rects += `<rect x="${c + quiet}" y="${r + quiet}" width="1" height="1" fill="${darkColor}"/>`;
          }
        }
      }
      return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${dim} ${dim}" shape-rendering="crispEdges"><rect width="${dim}" height="${dim}" fill="#FFFFFF"/>${rects}</svg>`;
    }

    return { buildMatrix, toSVG };
  })();

  /* ==========================================================================
     POSTER STATE & BUILDER ENGINE
     ========================================================================== */
  let posterState = {
    selectedPropId: 'BG-101',
    theme: 'forest', // 'forest' | 'crimson' | 'mono'
    headline: 'TO-LET',
    subHeadline: 'Modern 3BHK Independent Floor',
    priceBadge: '₹14,500 / Month',
    highlights: '24x7 Water • Separate Sub-Meter • Balcony • 0% Brokerage',
    locationText: 'Boring Road, Patna',
    ownerName: 'Rajesh Verma',
    ownerMobile: '9835241890',
    showPhoneOnPoster: false // Privacy-first default: forces QR scan to prevent broker spam
  };

  const BhumiQRPoster = {
    init() {
      this.registerInFeaturesHub();
      this.hookIntoDashboardAndDetail();
    },

    getAllProperties() {
      if (window.BhumiFilterEngine && typeof window.BhumiFilterEngine.getAllUnifiedProperties === 'function') {
        return window.BhumiFilterEngine.getAllUnifiedProperties();
      }
      const ids = ['BG-101', 'BG-102', 'BG-103', 'BG-104', 'BG-105', 'BG-106'];
      return ids
        .map((id) => (window.BhumiPropertyDetail ? window.BhumiPropertyDetail.getPropertyById(id) : null))
        .filter(Boolean);
    },

    registerInFeaturesHub() {
      window.BhumiFeatureModules = window.BhumiFeatureModules || {};
      window.BhumiFeatureModules['qr-tolet'] = (containerEl) => {
        this.renderWorkspace(containerEl);
      };
    },

    hookIntoDashboardAndDetail() {
      // Add "🖨️ QR Poster" shortcut inside Property Detail share/status bar (Batch 4)
      if (window.BhumiPropertyDetail) {
        const origOpen = window.BhumiPropertyDetail.open.bind(window.BhumiPropertyDetail);
        window.BhumiPropertyDetail.open = (id, fromHistory = false) => {
          origOpen(id, fromHistory);
          this.injectPosterTriggerInDetail(id);
        };
      }
    },

    injectPosterTriggerInDetail(propId) {
      const statusPills = document.querySelector('#propertyDetailBody .detail-status-pills');
      if (!statusPills || document.getElementById('detailQrPosterBtn')) return;

      const btn = document.createElement('button');
      btn.type = 'button';
      btn.id = 'detailQrPosterBtn';
      btn.className = 'detail-badge-green';
      btn.style.cursor = 'pointer';
      btn.textContent = '🖨️ Gate QR';
      btn.onclick = (e) => {
        e.stopPropagation();
        this.openForProperty(propId);
      };
      statusPills.appendChild(btn);
    },

    openForProperty(propId) {
      this.applyPropertyPreset(propId, false);
      if (window.BhumiPropertyDetail) {
        window.BhumiPropertyDetail.close(true);
      }
      if (window.BhumiFeaturesHub) {
        window.BhumiFeaturesHub.openTool('qr-tolet');
      }
    },

    applyPropertyPreset(propId, rerender = true) {
      const all = this.getAllProperties();
      const prop = all.find((p) => p.id === propId) || all[0];
      if (!prop) return;

      posterState.selectedPropId = prop.id;
      posterState.headline =
        prop.mode === 'buy'
          ? prop.category === 'plot'
            ? 'PLOT FOR SALE'
            : 'HOUSE FOR SALE'
          : prop.category === 'commercial'
          ? 'SHOP FOR RENT'
          : 'TO-LET';
      posterState.subHeadline = prop.title;
      posterState.priceBadge = `${prop.priceText}${prop.priceUnit}`;
      posterState.highlights = `${(prop.amenities || []).slice(0, 3).join(' • ')} • 0% Brokerage`;
      posterState.locationText = prop.location;
      posterState.ownerName = prop.ownerName || 'Direct Owner';
      posterState.ownerMobile = prop.ownerMobile || '';

      if (rerender) {
        const bodyEl = document.getElementById('featureStageBody');
        if (bodyEl) this.renderWorkspace(bodyEl);
      }
    },

    getTargetQRUrl() {
      const base = window.location.origin && window.location.origin.startsWith('http')
        ? `${window.location.origin}${window.location.pathname}`
        : `${window.BhumiConfig.DOMAIN}/`;
      return `${base}?property=${encodeURIComponent(posterState.selectedPropId || 'BG-101')}`;
    },

    renderWorkspace(containerEl) {
      if (!containerEl) return;
      const allProps = this.getAllProperties();

      // Default to user's own posted listing if logged in and hasn't manually picked yet
      const user = window.BhumiAuth ? window.BhumiAuth.getCurrentUser() : null;
      if (user && !allProps.some((p) => p.id === posterState.selectedPropId)) {
        const myFirst = allProps.find((p) => p.ownerId === user.uid) || allProps[0];
        if (myFirst) this.applyPropertyPreset(myFirst.id, false);
      }

      const optionsHTML = allProps
        .map(
          (p) => `
          <option value="${p.id}" ${p.id === posterState.selectedPropId ? 'selected' : ''}>
            ${p.id} — ${window.BhumiSecurity.sanitize(p.title)} (${p.priceText})
          </option>
        `
        )
        .join('');

      const headlinePresets = ['TO-LET', 'ROOM AVAILABLE', 'FLAT FOR RENT', 'PLOT FOR SALE', 'SHOP FOR RENT'];

      containerEl.innerHTML = `
        <div class="tool-hero-banner">
          <span class="tool-hero-badge">VIRAL OWNER GROWTH TOOL • A4 READY</span>
          <h3>Printable QR "TO-LET" Gate Poster</h3>
          <p>Apne makan, room ya plot ke gate par chipkane ke liye A4 QR poster banayein. Scan karte hi photos, rent aur location khulegi!</p>
        </div>

        <!-- 1. Auto-Fill Property & Theme Picker -->
        <div class="tool-work-card">
          <div class="tool-card-heading">
            <span>1. Auto-Fill From Property</span>
            <span class="subpage-badge">${posterState.selectedPropId}</span>
          </div>

          <div class="auth-form-group">
            <select id="qrPropSelector" class="tool-select" onchange="BhumiQRPoster.applyPropertyPreset(this.value, true)">
              ${optionsHTML}
            </select>
          </div>

          <label class="auth-field-label">Gate Poster Color Theme</label>
          <div class="qr-theme-row">
            <button type="button" class="qr-theme-pill ${posterState.theme === 'forest' ? 'active' : ''}" onclick="BhumiQRPoster.setTheme('forest')">
              <span class="theme-swatch-dot" style="background:#1B5E3A;"></span>
              <span>Forest Green</span>
            </button>
            <button type="button" class="qr-theme-pill ${posterState.theme === 'crimson' ? 'active' : ''}" onclick="BhumiQRPoster.setTheme('crimson')">
              <span class="theme-swatch-dot" style="background:#B91C1C;"></span>
              <span>Crimson Alert</span>
            </button>
            <button type="button" class="qr-theme-pill ${posterState.theme === 'mono' ? 'active' : ''}" onclick="BhumiQRPoster.setTheme('mono')">
              <span class="theme-swatch-dot" style="background:#111827;"></span>
              <span>B&amp;W Ink-Saver</span>
            </button>
          </div>

          <label class="auth-field-label">Big Gate Headline</label>
          <div class="quick-suggest-strip" style="margin-top:0;margin-bottom:8px;">
            ${headlinePresets
              .map(
                (h) => `<button type="button" class="suggest-pill-btn" onclick="BhumiQRPoster.setHeadline('${h}')">${h}</button>`
              )
              .join('')}
          </div>
          <div class="auth-input-box" style="margin-bottom:10px;">
            <input
              type="text"
              id="qrHeadlineInput"
              class="auth-text-input"
              value="${window.BhumiSecurity.sanitize(posterState.headline)}"
              maxlength="24"
              oninput="BhumiQRPoster.updateField('headline', this.value)"
            />
          </div>

          <div class="tool-grid-2">
            <div>
              <label class="auth-field-label">Rent / Price Tag</label>
              <input
                type="text"
                class="tool-number-input"
                value="${window.BhumiSecurity.sanitize(posterState.priceBadge)}"
                maxlength="28"
                oninput="BhumiQRPoster.updateField('priceBadge', this.value)"
              />
            </div>
            <div>
              <label class="auth-field-label">Colony / City</label>
              <input
                type="text"
                class="tool-number-input"
                value="${window.BhumiSecurity.sanitize(posterState.locationText)}"
                maxlength="34"
                oninput="BhumiQRPoster.updateField('locationText', this.value)"
              />
            </div>
          </div>

          <label class="adv-toggle-row" for="qrPrivacyPhoneSwitch" style="margin-bottom:0;">
            <span>
              <strong>Hide Phone Number on Gate (Anti-Spam)</strong>
              <small>Passersby scan QR to see photos &amp; call via Bhumi-Go</small>
            </span>
            <input
              type="checkbox"
              id="qrPrivacyPhoneSwitch"
              class="adv-switch-input"
              ${!posterState.showPhoneOnPoster ? 'checked' : ''}
              onchange="BhumiQRPoster.togglePhoneVisibility(!this.checked)"
            />
          </label>
        </div>

        <!-- 2. Live A4 Gate Poster Preview -->
        <div class="a4-poster-preview-wrapper" id="livePosterPreviewMount">
          ${this.buildPosterCardHTML()}
        </div>

        <!-- 3. Export & Print Controls -->
        <div class="poster-export-grid">
          <button type="button" class="promo-cta-btn full-w" onclick="BhumiQRPoster.downloadHighResPNG()">
            ⬇️ Save HD Poster
          </button>
          <button type="button" class="wiz-prev-btn" style="width:100%;height:42px;" onclick="BhumiQRPoster.printA4Poster()">
            🖨️ Print / A4 PDF
          </button>
        </div>

        <button type="button" class="lead-btn-whatsapp" style="width:100%;margin-bottom:14px;" onclick="BhumiQRPoster.sharePosterWhatsApp()">
          Share Gate Poster Link on WhatsApp
        </button>
      `;
    },

    buildPosterCardHTML() {
      const themeClass =
        posterState.theme === 'crimson'
          ? 'theme-crimson'
          : posterState.theme === 'mono'
          ? 'theme-mono'
          : '';

      const qrColor =
        posterState.theme === 'crimson'
          ? '#7F1D1D'
          : posterState.theme === 'mono'
          ? '#111827'
          : '#13221B';

      const qrSVG = QRGenerator.toSVG(this.getTargetQRUrl(), qrColor);
      const safeHeadline = window.BhumiSecurity.sanitize(posterState.headline || 'TO-LET');
      const safeSub = window.BhumiSecurity.sanitize(posterState.subHeadline);
      const safePrice = window.BhumiSecurity.sanitize(posterState.priceBadge);
      const safeHigh = window.BhumiSecurity.sanitize(posterState.highlights);
      const safeLoc = window.BhumiSecurity.sanitize(posterState.locationText);
      const safeOwner = window.BhumiSecurity.sanitize(posterState.ownerName);

      const contactLine =
        posterState.showPhoneOnPoster && posterState.ownerMobile
          ? `Direct Owner: ${safeOwner} • 📞 +91 ${posterState.ownerMobile}`
          : `Direct Owner: ${safeOwner} • Scan QR to Call / WhatsApp`;

      return `
        <div class="a4-poster-sheet ${themeClass}" id="printableGatePosterNode">
          <div class="poster-top-ribbon">
            <span class="poster-zero-broker-pill">DIRECT OWNER • 0% BROKERAGE</span>
            <div class="poster-big-headline">${safeHeadline}</div>
            <div class="poster-sub-category">${safeSub}</div>
          </div>

          <div class="poster-body-area">
            <div class="poster-price-badge">${safePrice}</div>
            <div class="poster-highlights-line">${safeHigh}<br/>📍 ${safeLoc}</div>

            <div class="poster-qr-frame">
              ${qrSVG}
              <span class="poster-scan-cta">📱 Scan QR for Photos, Map &amp; Contact</span>
            </div>

            <div class="poster-owner-footer">
              ${contactLine}
            </div>
          </div>

          <div class="poster-brand-strip">
            Verified Listing ID: ${posterState.selectedPropId} • Powered by Bhumi-Go
          </div>
        </div>
      `;
    },

    refreshPreviewOnly() {
      const mount = document.getElementById('livePosterPreviewMount');
      if (mount) mount.innerHTML = this.buildPosterCardHTML();
    },

    setTheme(theme) {
      posterState.theme = theme;
      const bodyEl = document.getElementById('featureStageBody');
      if (bodyEl) this.renderWorkspace(bodyEl);
    },

    setHeadline(val) {
      posterState.headline = val;
      const inp = document.getElementById('qrHeadlineInput');
      if (inp) inp.value = val;
      this.refreshPreviewOnly();
    },

    updateField(key, val) {
      posterState[key] = val;
      this.refreshPreviewOnly();
    },

    togglePhoneVisibility(show) {
      posterState.showPhoneOnPoster = show;
      this.refreshPreviewOnly();
    },

    /* ======================================================================
       EXPORT 1: 1-CLICK CLEAN A4 PRINT / SAVE AS PDF
       ====================================================================== */
    printA4Poster() {
      const printHost = document.getElementById('bhumigoPrintPosterHost');
      if (!printHost) return;
      printHost.innerHTML = this.buildPosterCardHTML();
      window.print();
    },

    /* ======================================================================
       EXPORT 2: HIGH-RESOLUTION (1240 x 1754px A4) PNG IMAGE GENERATOR
       ====================================================================== */
    downloadHighResPNG() {
      window.BhumiApp.showToast('Generating HD A4 Poster...');

      const W = 1240;
      const H = 1754;
      const canvas = document.createElement('canvas');
      canvas.width = W;
      canvas.height = H;
      const ctx = canvas.getContext('2d');

      const palette =
        posterState.theme === 'crimson'
          ? { primary: '#B91C1C', soft: '#FEF2F2', dark: '#7F1D1D' }
          : posterState.theme === 'mono'
          ? { primary: '#111827', soft: '#F3F4F6', dark: '#111827' }
          : { primary: '#1B5E3A', soft: '#EBF3EE', dark: '#13221B' };

      // White A4 paper base + outer border
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, W, H);
      ctx.strokeStyle = palette.primary;
      ctx.lineWidth = 24;
      ctx.strokeRect(24, 24, W - 48, H - 48);

      // Top Header Ribbon
      ctx.fillStyle = palette.primary;
      ctx.fillRect(24, 24, W - 48, 430);

      ctx.textAlign = 'center';
      ctx.fillStyle = 'rgba(255,255,255,0.88)';
      ctx.font = 'bold 30px sans-serif';
      ctx.fillText('DIRECT OWNER • 0% BROKERAGE', W / 2, 105);

      ctx.fillStyle = '#FFFFFF';
      ctx.font = '900 132px sans-serif';
      ctx.fillText((posterState.headline || 'TO-LET').toUpperCase(), W / 2, 265);

      ctx.font = 'bold 44px sans-serif';
      ctx.fillText((posterState.subHeadline || '').slice(0, 42), W / 2, 365);

      // Price Pill
      ctx.fillStyle = palette.soft;
      ctx.beginPath();
      ctx.roundRect(W / 2 - 320, 505, 640, 108, 54);
      ctx.fill();
      ctx.strokeStyle = palette.primary;
      ctx.lineWidth = 5;
      ctx.stroke();

      ctx.fillStyle = palette.primary;
      ctx.font = '900 58px sans-serif';
      ctx.fillText(posterState.priceBadge || '', W / 2, 578);

      // Highlights & Location
      ctx.fillStyle = '#1F2937';
      ctx.font = 'bold 34px sans-serif';
      ctx.fillText((posterState.highlights || '').slice(0, 56), W / 2, 685);
      ctx.fillStyle = '#4B5563';
      ctx.font = 'bold 36px sans-serif';
      ctx.fillText(`Location: ${posterState.locationText || ''}`, W / 2, 745);

      // Draw Crisp QR Code Matrix in Center
      const { size, modules } = QRGenerator.buildMatrix(this.getTargetQRUrl());
      const qrBoxSize = 560;
      const cell = Math.floor(qrBoxSize / (size + 4));
      const actualQR = cell * (size + 4);
      const qrX = Math.floor((W - actualQR) / 2);
      const qrY = 805;

      ctx.strokeStyle = palette.primary;
      ctx.lineWidth = 6;
      ctx.strokeRect(qrX - 24, qrY - 24, actualQR + 48, actualQR + 115);

      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(qrX, qrY, actualQR, actualQR);
      ctx.fillStyle = palette.dark;

      for (let r = 0; r < size; r++) {
        for (let c = 0; c < size; c++) {
          if (modules[r][c] === 1) {
            ctx.fillRect(qrX + (c + 2) * cell, qrY + (r + 2) * cell, cell, cell);
          }
        }
      }

      ctx.fillStyle = palette.primary;
      ctx.font = '900 32px sans-serif';
      ctx.fillText('SCAN QR FOR PHOTOS, MAP & CONTACT', W / 2, qrY + actualQR + 54);

      // Owner Footer
      ctx.fillStyle = '#111827';
      ctx.font = 'bold 38px sans-serif';
      const footerContact =
        posterState.showPhoneOnPoster && posterState.ownerMobile
          ? `Owner: ${posterState.ownerName} • +91 ${posterState.ownerMobile}`
          : `Direct Owner: ${posterState.ownerName} • Scan Above to Call`;
      ctx.fillText(footerContact, W / 2, 1565);

      ctx.fillStyle = '#6B7280';
      ctx.font = 'bold 28px sans-serif';
      ctx.fillText(`Listing ID: ${posterState.selectedPropId} • Powered by Bhumi-Go`, W / 2, 1655);

      const link = document.createElement('a');
      link.download = `BhumiGo-TOLET-${posterState.selectedPropId}.png`;
      link.href = canvas.toDataURL('image/png');
      link.click();
      window.BhumiApp.showToast('HD Gate Poster Saved! ✓');
    },

    sharePosterWhatsApp() {
      const url = this.getTargetQRUrl();
      const text =
        `🏠 *${posterState.headline}* — ${posterState.subHeadline}\n` +
        `💰 ${posterState.priceBadge}\n` +
        `📍 ${posterState.locationText}\n` +
        `✨ ${posterState.highlights}\n` +
        `👉 Photos aur Direct Owner Number ke liye link kholein: ${url}`;

      if (navigator.share) {
        navigator.share({ title: `${posterState.headline} — Bhumi-Go`, text, url }).catch(() => {});
      } else if (navigator.clipboard) {
        navigator.clipboard.writeText(text);
        window.BhumiApp.showToast('Poster details & QR link copied for WhatsApp!');
      }
    }
  };

  window.BhumiQRPoster = BhumiQRPoster;
  document.addEventListener('DOMContentLoaded', () => BhumiQRPoster.init());
})(window);
