/**
 * ============================================================================
 * BHUMI-GO MORE FEATURES HUB & PRINTABLE QR GATE POSTER ENGINE (BATCH 8 v3.6 — UNCUT)
 * - Fixed ISO/IEC 18004 Format Bit Order (14 - i & i < 7) so Google Lens & Every
 *   Phone Camera Immediately Decodes the Scannable App URL on Gate Posters
 * - Eliminates Vertical Layout Jump ("Jhatka") When Switching Tool Categories
 * - Re-Hydrates Active Tool on Page Refresh (#more/tool/...)
 * - 3 High-Contrast Gate Themes + Anti-Spam Phone Shield + 1240x1754px HD PNG Export
 *   + Clean Android/Desktop A4 Print/PDF via BhumiRouter.printDocumentHTML()
 * ============================================================================
 */

(function (window) {
  'use strict';

  window.BhumiToolsRegistry = window.BhumiToolsRegistry || {};

  const TOOL_CATALOG = [
    {
      id: 'qr-tolet',
      category: 'growth',
      tag: 'Viral Owner Tool',
      title: 'Printable QR "TO-LET" Gate Poster',
      desc: 'Apne gate par lagane ke liye 1-click A4 QR poster banayein.'
    },
    {
      id: 'unit-converter',
      category: 'calculators',
      tag: 'Google SEO #1',
      title: 'Land & Area Unit Converter',
      desc: 'Kattha, Dhur, Bigha, Gaj & Sq.Ft state-wise calculator.'
    },
    {
      id: 'area-rates',
      category: 'local',
      tag: 'Market Index',
      title: 'Colony Live Rent & Plot Rates',
      desc: 'Har mohalle ka average rent aur plot rate check karein.'
    },
    {
      id: 'rent-agreement',
      category: 'legal',
      tag: 'Free Legal PDF',
      title: '11-Month Rent Agreement Maker',
      desc: 'Ready-to-print A4 Rent Agreement PDF generator.'
    },
    {
      id: 'police-verification',
      category: 'legal',
      tag: 'Safety First',
      title: 'Tenant Police Verification Form',
      desc: 'Local Thana mein jama karne wala Kirayedar Satyapan Form.'
    },
    {
      id: 'hra-receipt',
      category: 'legal',
      tag: 'Tax Saving',
      title: 'Digital HRA Rent Receipt Slip',
      desc: 'Income Tax HRA exemption ke liye official rent slip.'
    },
    {
      id: 'emi-calculator',
      category: 'calculators',
      tag: 'Buyer Tool',
      title: 'Home Loan EMI & Stamp Duty Calc',
      desc: 'Monthly EMI aur state registry kharch turant dekhein.'
    },
    {
      id: 'vastu-compass',
      category: 'local',
      tag: '60fps Sensor',
      title: 'Live Vastu & Sun Compass',
      desc: 'Ghar aur plot ki North-East disha aur dhoop check karein.'
    },
    {
      id: 'post-requirement',
      category: 'growth',
      tag: 'Reverse Search',
      title: 'Post Your Room / Plot Requirement',
      desc: 'Apna budget post karein, owners khud room offer karenge.'
    },
    {
      id: 'roommate-finder',
      category: 'growth',
      tag: 'Youth Hub',
      title: 'Roommate & Flatmate Finder',
      desc: 'Students & bachelors ke liye verified room sharing.'
    },
    {
      id: 'shifting-services',
      category: 'local',
      tag: 'Local Directory',
      title: 'Shifting Tempo & Home Services',
      desc: 'Mini-Truck, Electrician, Plumber & Fiber Wi-Fi.'
    },
    {
      id: 'visit-checklist',
      category: 'legal',
      tag: 'Smart Guide',
      title: 'Visit Checklist & Token Slip',
      desc: 'Ghar inspection list aur advance token acknowledgement slip.'
    }
  ];

  /* ==========================================================================
     FULL ISO/IEC 18004 BYTE-MODE QR CODE MATRIX ENGINE (VERSIONS 1 TO 10, ECC-M)
     ========================================================================== */
  const IsoQrEngine = (function () {
    const GF_EXP = new Uint8Array(512);
    const GF_LOG = new Uint8Array(256);
    let val = 1;
    for (let i = 0; i < 255; i++) {
      GF_EXP[i] = val;
      GF_LOG[val] = i;
      val <<= 1;
      if (val & 0x100) val ^= 0x11d;
    }
    for (let i = 255; i < 512; i++) {
      GF_EXP[i] = GF_EXP[i - 255];
    }

    function gfMul(a, b) {
      if (a === 0 || b === 0) return 0;
      return GF_EXP[GF_LOG[a] + GF_LOG[b]];
    }

    function buildRsGenerator(eccCount) {
      let poly = [1];
      for (let i = 0; i < eccCount; i++) {
        const next = new Array(poly.length + 1).fill(0);
        const factor = GF_EXP[i];
        for (let j = 0; j < poly.length; j++) {
          next[j] ^= poly[j];
          next[j + 1] ^= gfMul(poly[j], factor);
        }
        poly = next;
      }
      return poly;
    }

    function computeBlockEcc(dataBytes, eccCount) {
      const gen = buildRsGenerator(eccCount);
      const rem = new Uint8Array(eccCount);
      for (let i = 0; i < dataBytes.length; i++) {
        const lead = dataBytes[i] ^ rem[0];
        rem.copyWithin(0, 1);
        rem[eccCount - 1] = 0;
        for (let j = 0; j < eccCount; j++) {
          rem[j] ^= gfMul(gen[j + 1], lead);
        }
      }
      return rem;
    }

    const VERSION_SPECS_M = [
      { ver: 1, totalData: 16, eccPerBlock: 10, g1Count: 1, g1Data: 16, g2Count: 0, g2Data: 0, align: [], verBits: 0 },
      { ver: 2, totalData: 28, eccPerBlock: 16, g1Count: 1, g1Data: 28, g2Count: 0, g2Data: 0, align: [6, 18], verBits: 0 },
      { ver: 3, totalData: 44, eccPerBlock: 26, g1Count: 1, g1Data: 44, g2Count: 0, g2Data: 0, align: [6, 22], verBits: 0 },
      { ver: 4, totalData: 64, eccPerBlock: 18, g1Count: 2, g1Data: 32, g2Count: 0, g2Data: 0, align: [6, 26], verBits: 0 },
      { ver: 5, totalData: 86, eccPerBlock: 24, g1Count: 2, g1Data: 43, g2Count: 0, g2Data: 0, align: [6, 30], verBits: 0 },
      { ver: 6, totalData: 108, eccPerBlock: 16, g1Count: 4, g1Data: 27, g2Count: 0, g2Data: 0, align: [6, 34], verBits: 0 },
      { ver: 7, totalData: 124, eccPerBlock: 18, g1Count: 4, g1Data: 31, g2Count: 0, g2Data: 0, align: [6, 22, 38], verBits: 0x07c94 },
      { ver: 8, totalData: 154, eccPerBlock: 22, g1Count: 2, g1Data: 38, g2Count: 2, g2Data: 39, align: [6, 24, 42], verBits: 0x085bc },
      { ver: 9, totalData: 182, eccPerBlock: 22, g1Count: 3, g1Data: 36, g2Count: 2, g2Data: 37, align: [6, 26, 46], verBits: 0x09a99 },
      { ver: 10, totalData: 216, eccPerBlock: 26, g1Count: 4, g1Data: 43, g2Count: 1, g2Data: 44, align: [6, 28, 50], verBits: 0x0a4d3 }
    ];

    function selectSpecForPayload(byteLen) {
      for (let i = 0; i < VERSION_SPECS_M.length; i++) {
        const sp = VERSION_SPECS_M[i];
        const headerBits = sp.ver <= 9 ? 12 : 20;
        const capacityBytes = Math.floor((sp.totalData * 8 - headerBits) / 8);
        if (byteLen <= capacityBytes) return sp;
      }
      return VERSION_SPECS_M[VERSION_SPECS_M.length - 1];
    }

    function encodeInterleavedCodewords(rawBytes, spec) {
      const charCountBits = spec.ver <= 9 ? 8 : 16;
      const maxBytes = Math.floor((spec.totalData * 8 - (4 + charCountBits)) / 8);
      const bytes = rawBytes.slice(0, maxBytes);

      const bitBuf = [];
      const appendBits = (num, count) => {
        for (let i = count - 1; i >= 0; i--) {
          bitBuf.push((num >>> i) & 1);
        }
      };

      appendBits(0b0100, 4);
      appendBits(bytes.length, charCountBits);
      for (let i = 0; i < bytes.length; i++) {
        appendBits(bytes[i], 8);
      }

      const maxBits = spec.totalData * 8;
      appendBits(0, Math.min(4, maxBits - bitBuf.length));
      while (bitBuf.length % 8 !== 0) {
        bitBuf.push(0);
      }

      const codewords = [];
      for (let i = 0; i < bitBuf.length; i += 8) {
        let b = 0;
        for (let j = 0; j < 8; j++) {
          b = (b << 1) | bitBuf[i + j];
        }
        codewords.push(b);
      }

      const padSequence = [0xec, 0x11];
      let padIdx = 0;
      while (codewords.length < spec.totalData) {
        codewords.push(padSequence[padIdx % 2]);
        padIdx++;
      }

      const dataBlocks = [];
      const eccBlocks = [];
      let cursor = 0;

      for (let b = 0; b < spec.g1Count; b++) {
        const slice = codewords.slice(cursor, cursor + spec.g1Data);
        cursor += spec.g1Data;
        dataBlocks.push(slice);
        eccBlocks.push(computeBlockEcc(slice, spec.eccPerBlock));
      }
      for (let b = 0; b < spec.g2Count; b++) {
        const slice = codewords.slice(cursor, cursor + spec.g2Data);
        cursor += spec.g2Data;
        dataBlocks.push(slice);
        eccBlocks.push(computeBlockEcc(slice, spec.eccPerBlock));
      }

      const finalBytes = [];
      const maxDataLen = Math.max(spec.g1Data, spec.g2Data);
      for (let i = 0; i < maxDataLen; i++) {
        for (let b = 0; b < dataBlocks.length; b++) {
          if (i < dataBlocks[b].length) {
            finalBytes.push(dataBlocks[b][i]);
          }
        }
      }

      for (let i = 0; i < spec.eccPerBlock; i++) {
        for (let b = 0; b < eccBlocks.length; b++) {
          finalBytes.push(eccBlocks[b][i]);
        }
      }

      return finalBytes;
    }

    function buildMatrix(text) {
      const utf8Bytes = new TextEncoder().encode(String(text || 'https://bhumi-go.pages.dev/'));
      const spec = selectSpecForPayload(utf8Bytes.length);
      const size = 17 + spec.ver * 4;

      const modules = Array.from({ length: size }, () => new Int8Array(size));
      const reserved = Array.from({ length: size }, () => new Uint8Array(size));

      const setFunctionModule = (r, c, isDark) => {
        if (r >= 0 && r < size && c >= 0 && c < size) {
          modules[r][c] = isDark ? 1 : -1;
          reserved[r][c] = 1;
        }
      };

      const placeFinder = (rTop, cLeft) => {
        for (let dr = -1; dr <= 7; dr++) {
          for (let dc = -1; dc <= 7; dc++) {
            const inBox = dr >= 0 && dr <= 6 && dc >= 0 && dc <= 6;
            const onEdge = dr === 0 || dr === 6 || dc === 0 || dc === 6;
            const inCore = dr >= 2 && dr <= 4 && dc >= 2 && dc <= 4;
            setFunctionModule(rTop + dr, cLeft + dc, inBox && (onEdge || inCore));
          }
        }
      };
      placeFinder(0, 0);
      placeFinder(0, size - 7);
      placeFinder(size - 7, 0);

      for (let i = 0; i < spec.align.length; i++) {
        for (let j = 0; j < spec.align.length; j++) {
          const rCenter = spec.align[i];
          const cCenter = spec.align[j];
          if (reserved[rCenter][cCenter]) continue;
          for (let dr = -2; dr <= 2; dr++) {
            for (let dc = -2; dc <= 2; dc++) {
              const dark = Math.max(Math.abs(dr), Math.abs(dc)) !== 1;
              setFunctionModule(rCenter + dr, cCenter + dc, dark);
            }
          }
        }
      }

      for (let i = 8; i < size - 8; i++) {
        if (!reserved[6][i]) setFunctionModule(6, i, i % 2 === 0);
        if (!reserved[i][6]) setFunctionModule(i, 6, i % 2 === 0);
      }

      for (let i = 0; i <= 8; i++) {
        if (!reserved[8][i]) setFunctionModule(8, i, false);
        if (!reserved[i][8]) setFunctionModule(i, 8, false);
      }
      for (let i = 0; i < 8; i++) {
        setFunctionModule(8, size - 1 - i, false);
        setFunctionModule(size - 1 - i, 8, false);
      }
      setFunctionModule(size - 8, 8, true);

      if (spec.ver >= 7 && spec.verBits) {
        for (let i = 0; i < 18; i++) {
          const bit = ((spec.verBits >>> i) & 1) === 1;
          const a = Math.floor(i / 3);
          const b = (i % 3) + size - 11;
          setFunctionModule(a, b, bit);
          setFunctionModule(b, a, bit);
        }
      }

      const stream = encodeInterleavedCodewords(utf8Bytes, spec);
      const totalStreamBits = stream.length * 8;
      let bitCursor = 0;
      let goingUp = true;

      for (let rightCol = size - 1; rightCol >= 1; rightCol -= 2) {
        if (rightCol === 6) rightCol = 5;
        for (let step = 0; step < size; step++) {
          const r = goingUp ? size - 1 - step : step;
          for (let dx = 0; dx < 2; dx++) {
            const c = rightCol - dx;
            if (reserved[r][c]) continue;
            let bit = 0;
            if (bitCursor < totalStreamBits) {
              bit = (stream[bitCursor >>> 3] >>> (7 - (bitCursor & 7))) & 1;
              bitCursor++;
            }
            if ((r + c) % 2 === 0) bit ^= 1;
            modules[r][c] = bit ? 1 : -1;
          }
        }
        goingUp = !goingUp;
      }

      // ISO/IEC 18004 Exact Format Info Placement (MSB Bit 14 First, Split 7 + 8 on Secondary)
      const fmtBits = 0x5412;
      const fmtCoords = [
        [8, 0], [8, 1], [8, 2], [8, 3], [8, 4], [8, 5], [8, 7], [8, 8],
        [7, 8], [5, 8], [4, 8], [3, 8], [2, 8], [1, 8], [0, 8]
      ];
      for (let i = 0; i < 15; i++) {
        const dark = ((fmtBits >>> (14 - i)) & 1) === 1;
        const [r1, c1] = fmtCoords[i];
        modules[r1][c1] = dark ? 1 : -1;
        if (i < 7) {
          modules[size - 1 - i][8] = dark ? 1 : -1;
        } else {
          modules[8][size - 15 + i] = dark ? 1 : -1;
        }
      }

      return { size, modules };
    }

    function toSVG(text, darkHex = '#13221B') {
      const { size, modules } = buildMatrix(text);
      const quiet = 3;
      const dim = size + quiet * 2;
      const pathParts = [];
      for (let r = 0; r < size; r++) {
        for (let c = 0; c < size; c++) {
          if (modules[r][c] === 1) {
            pathParts.push(`M${c + quiet},${r + quiet}h1v1h-1z`);
          }
        }
      }
      return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${dim} ${dim}" shape-rendering="crispEdges"><rect width="${dim}" height="${dim}" fill="#FFFFFF"/><path d="${pathParts.join('')}" fill="${darkHex}"/></svg>`;
    }

    return { buildMatrix, toSVG };
  })();

  /* ==========================================================================
     MORE FEATURES HUB + QR GATE POSTER CONTROLLER
     ========================================================================== */
  let hubSearchText = '';
  let hubActiveCat = 'all';
  let activeToolId = 'qr-tolet';
  let hubInitialized = false;

  let posterDraft = {
    selectedPropId: 'BG-101',
    theme: 'forest',
    headline: 'TO-LET',
    subHeadline: 'Modern 3BHK Independent Floor with Balcony',
    priceBadge: '₹14,500 / Month',
    highlights: '24x7 Water Supply • Separate Sub-Meter • 0% Brokerage',
    locationText: 'Boring Road, Patna',
    ownerName: 'Rajesh Verma',
    ownerMobile: '9835241890',
    hidePhoneOnGate: true
  };

  const BhumiToolsHub = {
    init() {
      if (hubInitialized) return;
      hubInitialized = true;
      this.ensureAllBatchModulesBooted();
      this.registerQrPosterTool();
      this.upgradeMoreFeaturesHubDOM();
      this.bindRouterStageEvents();

      if (window.BhumiRouter && window.BhumiRouter.isOverlayOpen('tool')) {
        const top = window.BhumiRouter.getTopOverlay();
        const tid = top && top.payload && top.payload.toolId ? top.payload.toolId : 'qr-tolet';
        this.openToolStage(tid);
      }
    },

    ensureAllBatchModulesBooted() {
      if (!window.BhumiToolsRegistry['unit-converter'] && window.BhumiLandRates) {
        window.BhumiLandRates.init();
      }
      if (!window.BhumiToolsRegistry['rent-agreement'] && window.BhumiLegalEmiVastu) {
        window.BhumiLegalEmiVastu.init();
      }
      if (!window.BhumiToolsRegistry['post-requirement'] && window.BhumiCommunityLocal) {
        window.BhumiCommunityLocal.init();
      }
      if (window.BhumiAdminAndAgent && !window.BhumiAdminAndAgent._booted) {
        window.BhumiAdminAndAgent._booted = true;
        window.BhumiAdminAndAgent.init();
      }
    },

    getCatalog() {
      return TOOL_CATALOG;
    },

    upgradeMoreFeaturesHubDOM() {
      const moreGrid = document.getElementById('moreFeaturesMount');
      if (!moreGrid) return;

      // Prevent vertical "jhatka" layout jump when filtering from 12 cards down to 2 cards
      moreGrid.style.minHeight = '420px';
      moreGrid.style.alignContent = 'start';

      if (!document.getElementById('hubFilterControlsMount')) {
        const controlsDiv = document.createElement('div');
        controlsDiv.id = 'hubFilterControlsMount';
        controlsDiv.className = 'hub-controls-stack';
        controlsDiv.innerHTML = `
          <div class="hub-search-pill">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#52665B" stroke-width="2.2" stroke-linecap="round">
              <circle cx="11" cy="11" r="8" />
              <line x1="21" y1="21" x2="16.65" y2="16.65" />
            </svg>
            <input
              type="text"
              id="moreHubSearchField"
              placeholder="Search Kattha converter, Rent Agreement, QR Poster..."
              maxlength="60"
              autocomplete="off"
              oninput="BhumiToolsHub.handleHubSearch(this.value)"
            />
          </div>

          <div class="hub-cats-strip" role="tablist">
            <button type="button" class="hub-cat-chip active" onclick="BhumiToolsHub.setHubCategory('all', this)">All (12)</button>
            <button type="button" class="hub-cat-chip" onclick="BhumiToolsHub.setHubCategory('calculators', this)">Calculators</button>
            <button type="button" class="hub-cat-chip" onclick="BhumiToolsHub.setHubCategory('legal', this)">Legal &amp; PDFs</button>
            <button type="button" class="hub-cat-chip" onclick="BhumiToolsHub.setHubCategory('growth', this)">Viral &amp; Community</button>
            <button type="button" class="hub-cat-chip" onclick="BhumiToolsHub.setHubCategory('local', this)">Vastu &amp; Local</button>
          </div>

          <div class="hub-spotlight-banner" onclick="BhumiToolsHub.launchToolDirect('qr-tolet')">
            <div style="min-width: 0; flex: 1;">
              <span style="display: inline-block; font-size: 9.5px; font-weight: 800; letter-spacing: 0.05em; background: rgba(255,255,255,0.2); padding: 3px 9px; border-radius: 9999px; margin-bottom: 5px;">
                ★ MOST POPULAR FOR PROPERTY OWNERS
              </span>
              <h3 style="font-size: 16px; font-weight: 800; margin-bottom: 3px;">
                Printable QR "TO-LET" Gate Poster
              </h3>
              <p style="font-size: 12px; opacity: 0.9;">
                Apne gate par chipkane ke liye 1-click A4 QR poster banayein.
              </p>
            </div>
            <div style="width: 36px; height: 36px; border-radius: 50%; background: #FFFFFF; color: #1B5E3A; font-weight: 800; display: flex; align-items: center; justify-content: center; flex-shrink: 0;">
              →
            </div>
          </div>
        `;
        moreGrid.parentNode.insertBefore(controlsDiv, moreGrid);
      }

      this.renderFilteredHubGrid();
    },

    handleHubSearch(rawVal) {
      hubSearchText = window.BhumiSecurity.sanitizeQuery(rawVal).toLowerCase();
      this.renderFilteredHubGrid();
    },

    setHubCategory(catKey, btnEl) {
      hubActiveCat = catKey;
      document.querySelectorAll('#hubFilterControlsMount .hub-cat-chip').forEach((chip) => {
        chip.classList.remove('active');
      });
      if (btnEl) btnEl.classList.add('active');
      this.renderFilteredHubGrid();
    },

    renderFilteredHubGrid() {
      const grid = document.getElementById('moreFeaturesMount');
      if (!grid) return;

      const filtered = TOOL_CATALOG.filter((tool) => {
        const catOk = hubActiveCat === 'all' || tool.category === hubActiveCat;
        const textOk =
          !hubSearchText ||
          tool.title.toLowerCase().includes(hubSearchText) ||
          tool.desc.toLowerCase().includes(hubSearchText) ||
          tool.tag.toLowerCase().includes(hubSearchText);
        return catOk && textOk;
      });

      if (filtered.length === 0) {
        grid.innerHTML = `
          <div class="bg-empty-box" style="grid-column: 1 / -1;">
            <p>Is search se milta-julta koi tool nahi mila.</p>
          </div>
        `;
        return;
      }

      grid.innerHTML = filtered
        .map(
          (t) => `
          <div
            class="bg-prop-card"
            style="padding: 15px;"
            onclick="BhumiToolsHub.launchToolDirect('${t.id}')"
          >
            <span class="bg-zero-pill" style="display: inline-block; margin-bottom: 8px;">${t.tag}</span>
            <h4 style="font-size: 14.5px; font-weight: 800; margin-bottom: 4px;">${t.title}</h4>
            <p style="font-size: 12px; color: #52665B;">${t.desc}</p>
          </div>
        `
        )
        .join('');
    },

    launchToolDirect(toolId, propertyId = '') {
      const payload = propertyId ? { toolId, propertyId } : { toolId };
      if (window.BhumiRouter) {
        window.BhumiRouter.openOverlay('tool', payload);
      }
      if (propertyId && toolId === 'qr-tolet') {
        this.applyPropertyToPoster(propertyId, false);
      }
      this.openToolStage(toolId);
    },

    bindRouterStageEvents() {
      if (!window.BhumiRouter) return;

      window.BhumiRouter.onOverlayChange((action, overlayName, payload) => {
        if (overlayName !== 'tool') return;
        if (action === 'open') {
          this.ensureAllBatchModulesBooted();
          const targetTool = payload && payload.toolId ? payload.toolId : 'qr-tolet';
          if (payload && payload.propertyId && targetTool === 'qr-tolet') {
            this.applyPropertyToPoster(payload.propertyId, false);
          }
          this.openToolStage(targetTool);
        }
      });
    },

    openToolStage(toolId, retryAttempt = 0) {
      this.ensureAllBatchModulesBooted();
      activeToolId = toolId;
      const meta = TOOL_CATALOG.find((t) => t.id === toolId) || TOOL_CATALOG[0];
      const headerEl = document.getElementById('stageToolHeaderTitle');
      const mount = document.getElementById('stageToolMount');
      if (!mount) return;

      if (headerEl) {
        headerEl.textContent = meta.title;
      }

      const jumpStripHTML = `
        <div class="tool-quick-jump-strip">
          ${TOOL_CATALOG.map(
            (t) => `
            <button
              type="button"
              class="tool-jump-pill ${t.id === meta.id ? 'active' : ''}"
              onclick="BhumiToolsHub.switchToolInsideStage('${t.id}')"
            >
              ${t.title.split(' ').slice(0, 3).join(' ')}
            </button>
          `
          ).join('')}
        </div>
      `;

      mount.scrollTop = 0;
      mount.innerHTML = `
        <div class="tool-stage-shell">
          ${jumpStripHTML}
          <div id="activeToolWorkspaceMount"></div>
        </div>
      `;

      const workspace = document.getElementById('activeToolWorkspaceMount');
      const renderFn = window.BhumiToolsRegistry[meta.id];
      if (typeof renderFn === 'function') {
        renderFn(workspace);
      } else if (retryAttempt < 6) {
        setTimeout(() => this.openToolStage(meta.id, retryAttempt + 1), 150);
      } else if (workspace) {
        workspace.innerHTML = `
          <div class="bg-empty-box">
            <div class="bg-empty-icon">🛠️</div>
            <h3 style="font-size: 16px; font-weight: 800; margin-bottom: 6px;">${meta.title}</h3>
            <p style="font-size: 12.5px; color: #52665B; margin-bottom: 12px;">${meta.desc}</p>
            <button type="button" class="bg-cta-green" onclick="BhumiToolsHub.openToolStage('${meta.id}', 0)">
              🔄 Reload Tool
            </button>
          </div>
        `;
      }
    },

    switchToolInsideStage(toolId) {
      this.launchToolDirect(toolId);
    },

    registerQrPosterTool() {
      window.BhumiToolsRegistry['qr-tolet'] = (workspaceEl) => {
        this.renderQrPosterWorkspace(workspaceEl);
      };
    },

    getAllAvailableProperties() {
      if (window.BhumiHomeFeed && typeof window.BhumiHomeFeed.getAllProperties === 'function') {
        return window.BhumiHomeFeed.getAllProperties();
      }
      return [];
    },

    applyPropertyToPoster(propId, rerender = true) {
      const all = this.getAllAvailableProperties();
      const prop = all.find((p) => p.id === propId) || all[0];
      if (!prop) return;

      posterDraft.selectedPropId = prop.id;
      posterDraft.headline =
        prop.mode === 'buy'
          ? prop.category === 'plot'
            ? 'PLOT FOR SALE'
            : 'HOUSE FOR SALE'
          : prop.category === 'commercial'
          ? 'SHOP FOR RENT'
          : 'TO-LET';
      posterDraft.subHeadline = prop.title;
      posterDraft.priceBadge = `${prop.priceText}${prop.priceUnit || ''}`;
      posterDraft.highlights = `${(prop.amenities || []).slice(0, 3).join(' • ')} • 0% Brokerage`;
      posterDraft.locationText = prop.location;
      posterDraft.ownerName = prop.ownerName || 'Direct Owner';
      posterDraft.ownerMobile = prop.ownerMobile || '';

      if (rerender) {
        const ws = document.getElementById('activeToolWorkspaceMount');
        if (ws) this.renderQrPosterWorkspace(ws);
      }
    },

    getScannablePropertyUrl() {
      const origin =
        window.location.origin && window.location.origin.startsWith('http')
          ? `${window.location.origin}${window.location.pathname}`
          : 'https://bhumi-go.pages.dev/';
      return `${origin}#home/detail/${encodeURIComponent(posterDraft.selectedPropId || 'BG-101')}`;
    },

    renderQrPosterWorkspace(workspaceEl) {
      if (!workspaceEl) return;
      const allProps = this.getAllAvailableProperties();
      const user = window.BhumiCloud ? window.BhumiCloud.getUser() : null;

      if (user && allProps.length > 0 && posterDraft.selectedPropId === 'BG-101') {
        const ownProp = allProps.find((p) => p.ownerId === user.uid);
        if (ownProp) {
          this.applyPropertyToPoster(ownProp.id, false);
        }
      }

      const s = window.BhumiSecurity.sanitize;
      const propOptionsHTML = allProps
        .map(
          (p) => `
          <option value="${s(p.id)}" ${p.id === posterDraft.selectedPropId ? 'selected' : ''}>
            ${s(p.id)} — ${s(p.title)} (${s(p.priceText)})
          </option>
        `
        )
        .join('');

      const headlineChips = ['TO-LET', 'ROOM AVAILABLE', 'FLAT FOR RENT', 'PLOT FOR SALE', 'SHOP FOR RENT'];
      const scanUrl = this.getScannablePropertyUrl();

      workspaceEl.innerHTML = `
        <div class="tool-hero-banner">
          <span class="tool-hero-badge">VIRAL OWNER GROWTH TOOL • ISO SCANNABLE QR</span>
          <h3>Printable QR "TO-LET" Gate Poster</h3>
          <p>Apne gate par chipkane ke liye A4 QR poster banayein. Phone camera ya Google Lens se QR scan karte hi seedha aapka Bhumi-Go app/page khulega!</p>
        </div>

        <div class="tool-work-card">
          <div class="tool-card-heading">
            <span>1. Auto-Fill Property &amp; Gate Theme</span>
            <span class="bg-zero-pill">${s(posterDraft.selectedPropId)}</span>
          </div>

          <div class="wiz-field-group">
            <label class="wiz-label" for="qrPropertyPicker">Select Your Listed Property</label>
            <select
              id="qrPropertyPicker"
              class="tool-select"
              onchange="BhumiToolsHub.applyPropertyToPoster(this.value, true)"
            >
              ${propOptionsHTML}
            </select>
          </div>

          <label class="wiz-label">Poster Color Theme</label>
          <div class="qr-theme-selector-grid">
            <button
              type="button"
              class="qr-theme-card-btn ${posterDraft.theme === 'forest' ? 'active' : ''}"
              onclick="BhumiToolsHub.setPosterTheme('forest')"
            >
              <span class="qr-swatch-circle" style="background: #1B5E3A;"></span>
              <span>Forest Green</span>
            </button>

            <button
              type="button"
              class="qr-theme-card-btn ${posterDraft.theme === 'crimson' ? 'active' : ''}"
              onclick="BhumiToolsHub.setPosterTheme('crimson')"
            >
              <span class="qr-swatch-circle" style="background: #B91C1C;"></span>
              <span>Crimson Alert</span>
            </button>

            <button
              type="button"
              class="qr-theme-card-btn ${posterDraft.theme === 'mono' ? 'active' : ''}"
              onclick="BhumiToolsHub.setPosterTheme('mono')"
            >
              <span class="qr-swatch-circle" style="background: #111827;"></span>
              <span>B&amp;W Ink-Saver</span>
            </button>
          </div>

          <div class="wiz-field-group">
            <label class="wiz-label" for="qrGateHeadlineInput">Gate Poster Headline</label>
            <div style="display: flex; flex-wrap: wrap; gap: 6px; margin-bottom: 8px;">
              ${headlineChips
                .map(
                  (h) =>
                    `<button type="button" class="wiz-suggest-chip" onclick="BhumiToolsHub.setPosterHeadline('${h}')">${h}</button>`
                )
                .join('')}
            </div>
            <input
              type="text"
              id="qrGateHeadlineInput"
              class="tool-number-input"
              value="${s(posterDraft.headline)}"
              maxlength="24"
              oninput="BhumiToolsHub.updatePosterField('headline', this.value)"
            />
          </div>

          <div class="tool-grid-2" style="margin-bottom: 0;">
            <div>
              <label class="wiz-label">Rent / Price Tag</label>
              <input
                type="text"
                class="tool-number-input"
                value="${s(posterDraft.priceBadge)}"
                maxlength="28"
                oninput="BhumiToolsHub.updatePosterField('priceBadge', this.value)"
              />
            </div>
            <div>
              <label class="wiz-label">Colony / Location</label>
              <input
                type="text"
                class="tool-number-input"
                value="${s(posterDraft.locationText)}"
                maxlength="36"
                oninput="BhumiToolsHub.updatePosterField('locationText', this.value)"
              />
            </div>
          </div>

          <label class="qr-privacy-switch-row" for="qrHidePhoneCheckbox">
            <div>
              <strong style="display: block; font-size: 12.5px;">Hide Mobile Number on Gate (Anti-Broker Shield)</strong>
              <small style="font-size: 11px; color: #52665B;">Visitor scans QR → opens Bhumi-Go app &amp; enters number to unlock owner contact</small>
            </div>
            <input
              type="checkbox"
              id="qrHidePhoneCheckbox"
              ${posterDraft.hidePhoneOnGate ? 'checked' : ''}
              onchange="BhumiToolsHub.toggleHidePhone(this.checked)"
            />
          </label>

          <div style="margin-top:10px;padding:8px 11px;background:#F4F7F5;border:1px solid var(--border-subtle);border-radius:11px;font-size:11px;color:#1B5E3A;word-break:break-all;">
            🔗 <strong>QR Direct App Link:</strong> ${s(scanUrl)}
          </div>
        </div>

        <div class="a4-poster-stage-frame" id="qrLivePosterMount">
          ${this.buildA4GatePosterMarkup()}
        </div>

        <div class="poster-export-actions">
          <button
            type="button"
            class="bg-cta-green"
            style="width: 100%; height: 44px; font-size: 13px;"
            onclick="BhumiToolsHub.downloadHighResPosterPNG()"
          >
            ⬇️ Save HD Poster Image
          </button>

          <button
            type="button"
            class="wiz-btn-secondary"
            style="width: 100%; height: 44px;"
            onclick="BhumiToolsHub.printA4GatePoster()"
          >
            🖨️ Print / Save A4 PDF
          </button>
        </div>

        <button
          type="button"
          class="btn-direct-whatsapp"
          style="width: 100%; height: 44px;"
          onclick="BhumiToolsHub.sharePosterWhatsApp()"
        >
          💬 Share Gate Poster &amp; Link on WhatsApp
        </button>
      `;
    },

    buildA4GatePosterMarkup() {
      const themeClass =
        posterDraft.theme === 'crimson'
          ? 'theme-crimson'
          : posterDraft.theme === 'mono'
          ? 'theme-mono'
          : '';

      const qrHex =
        posterDraft.theme === 'crimson'
          ? '#7F1D1D'
          : posterDraft.theme === 'mono'
          ? '#111827'
          : '#13221B';

      const targetUrl = this.getScannablePropertyUrl();
      const qrSvgMarkup = IsoQrEngine.toSVG(targetUrl, qrHex);
      const s = window.BhumiSecurity.sanitize;

      const ownerFooterText =
        !posterDraft.hidePhoneOnGate && posterDraft.ownerMobile
          ? `Direct Owner: ${s(posterDraft.ownerName)} • 📞 +91 ${s(posterDraft.ownerMobile)}`
          : `Direct Owner: ${s(posterDraft.ownerName)} • Scan QR Above to Open App & Unlock Contact`;

      return `
        <div class="a4-gate-poster-card ${themeClass}">
          <div class="poster-ribbon-top">
            <span class="poster-broker-pill">DIRECT OWNER • 0% BROKERAGE</span>
            <div class="poster-main-headline">${s(posterDraft.headline || 'TO-LET')}</div>
            <div class="poster-sub-title">${s(posterDraft.subHeadline)}</div>
          </div>

          <div class="poster-center-body">
            <div class="poster-rent-pill">${s(posterDraft.priceBadge)}</div>
            <div class="poster-meta-lines">
              ${s(posterDraft.highlights)}<br />
              📍 ${s(posterDraft.locationText)}
            </div>

            <div class="poster-qr-box">
              ${qrSvgMarkup}
              <span class="poster-scan-caption">📱 Scan QR to Open Bhumi-Go App &amp; Contact Owner</span>
            </div>

            <div class="poster-owner-line">
              ${ownerFooterText}
            </div>
          </div>

          <div class="poster-bottom-brand">
            bhumi-go.pages.dev • Listing ID: ${s(posterDraft.selectedPropId)}
          </div>
        </div>
      `;
    },

    refreshPosterPreview() {
      const mount = document.getElementById('qrLivePosterMount');
      if (mount) {
        mount.innerHTML = this.buildA4GatePosterMarkup();
      }
    },

    setPosterTheme(theme) {
      posterDraft.theme = theme;
      const ws = document.getElementById('activeToolWorkspaceMount');
      if (ws) this.renderQrPosterWorkspace(ws);
    },

    setPosterHeadline(val) {
      posterDraft.headline = val;
      const inp = document.getElementById('qrGateHeadlineInput');
      if (inp) inp.value = val;
      this.refreshPosterPreview();
    },

    updatePosterField(key, val) {
      posterDraft[key] = val;
      this.refreshPosterPreview();
    },

    toggleHidePhone(hide) {
      posterDraft.hidePhoneOnGate = hide;
      this.refreshPosterPreview();
    },

    printA4GatePoster() {
      if (window.BhumiRouter && typeof window.BhumiRouter.printDocumentHTML === 'function') {
        window.BhumiRouter.printDocumentHTML(this.buildA4GatePosterMarkup());
      } else {
        window.print();
      }
    },

    downloadHighResPosterPNG() {
      window.BhumiRouter.showToast('Generating HD 1240×1754 A4 Poster...');

      const W = 1240;
      const H = 1754;
      const canvas = document.createElement('canvas');
      canvas.width = W;
      canvas.height = H;
      const ctx = canvas.getContext('2d');

      const colors =
        posterDraft.theme === 'crimson'
          ? { primary: '#B91C1C', soft: '#FEF2F2', dark: '#7F1D1D' }
          : posterDraft.theme === 'mono'
          ? { primary: '#111827', soft: '#F3F4F6', dark: '#111827' }
          : { primary: '#1B5E3A', soft: '#EBF3EE', dark: '#13221B' };

      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, W, H);
      ctx.strokeStyle = colors.primary;
      ctx.lineWidth = 24;
      ctx.strokeRect(24, 24, W - 48, H - 48);

      ctx.fillStyle = colors.primary;
      ctx.fillRect(24, 24, W - 48, 430);

      ctx.textAlign = 'center';
      ctx.fillStyle = 'rgba(255,255,255,0.9)';
      ctx.font = 'bold 30px sans-serif';
      ctx.fillText('DIRECT OWNER • 0% BROKERAGE', W / 2, 105);

      ctx.fillStyle = '#FFFFFF';
      ctx.font = '900 130px sans-serif';
      ctx.fillText((posterDraft.headline || 'TO-LET').toUpperCase(), W / 2, 265);

      ctx.font = 'bold 42px sans-serif';
      ctx.fillText((posterDraft.subHeadline || '').slice(0, 44), W / 2, 365);

      ctx.fillStyle = colors.soft;
      ctx.beginPath();
      ctx.roundRect(W / 2 - 330, 505, 660, 108, 54);
      ctx.fill();
      ctx.strokeStyle = colors.primary;
      ctx.lineWidth = 5;
      ctx.stroke();

      ctx.fillStyle = colors.primary;
      ctx.font = '900 56px sans-serif';
      ctx.fillText(posterDraft.priceBadge || '', W / 2, 578);

      ctx.fillStyle = '#1F2937';
      ctx.font = 'bold 33px sans-serif';
      ctx.fillText((posterDraft.highlights || '').slice(0, 56), W / 2, 685);

      ctx.fillStyle = '#4B5563';
      ctx.font = 'bold 35px sans-serif';
      ctx.fillText(`Location: ${posterDraft.locationText || ''}`, W / 2, 745);

      const { size, modules } = IsoQrEngine.buildMatrix(this.getScannablePropertyUrl());
      const targetBox = 560;
      const cell = Math.floor(targetBox / (size + 8));
      const qrDim = cell * (size + 8);
      const qrX = Math.floor((W - qrDim) / 2);
      const qrY = 805;

      ctx.strokeStyle = colors.primary;
      ctx.lineWidth = 6;
      ctx.strokeRect(qrX - 24, qrY - 24, qrDim + 48, qrDim + 115);

      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(qrX, qrY, qrDim, qrDim);
      ctx.fillStyle = colors.dark;

      for (let r = 0; r < size; r++) {
        for (let c = 0; c < size; c++) {
          if (modules[r][c] === 1) {
            ctx.fillRect(qrX + (c + 4) * cell, qrY + (r + 4) * cell, cell, cell);
          }
        }
      }

      ctx.fillStyle = colors.primary;
      ctx.font = '900 30px sans-serif';
      ctx.fillText('SCAN QR TO OPEN BHUMI-GO APP & CONTACT', W / 2, qrY + qrDim + 54);

      ctx.fillStyle = '#111827';
      ctx.font = 'bold 36px sans-serif';
      const footerLine =
        !posterDraft.hidePhoneOnGate && posterDraft.ownerMobile
          ? `Owner: ${posterDraft.ownerName} • +91 ${posterDraft.ownerMobile}`
          : `Direct Owner: ${posterDraft.ownerName} • Scan QR Above to Open App`;
      ctx.fillText(footerLine, W / 2, 1565);

      ctx.fillStyle = '#6B7280';
      ctx.font = 'bold 28px sans-serif';
      ctx.fillText(`bhumi-go.pages.dev • Listing ID: ${posterDraft.selectedPropId}`, W / 2, 1655);

      const link = document.createElement('a');
      link.download = `BhumiGo-TOLET-${posterDraft.selectedPropId}.png`;
      link.href = canvas.toDataURL('image/png');
      link.click();
      window.BhumiRouter.showToast('HD Gate Poster Saved to Gallery! ✓');
    },

    sharePosterWhatsApp() {
      const url = this.getScannablePropertyUrl();
      const text =
        `🏠 *${posterDraft.headline}* — ${posterDraft.subHeadline}\n` +
        `💰 ${posterDraft.priceBadge}\n` +
        `📍 ${posterDraft.locationText}\n` +
        `✨ ${posterDraft.highlights}\n` +
        `👉 Photos aur Direct Owner Number ke liye link kholein: ${url}`;

      if (navigator.share) {
        navigator.share({ title: `${posterDraft.headline} — Bhumi-Go`, text, url }).catch(() => {});
      } else if (navigator.clipboard) {
        navigator.clipboard.writeText(text);
        window.BhumiRouter.showToast('Poster details & link copied for WhatsApp! ✓');
      }
    }
  };

  window.BhumiToolsHub = BhumiToolsHub;

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => BhumiToolsHub.init());
  } else {
    BhumiToolsHub.init();
  }
})(window);
