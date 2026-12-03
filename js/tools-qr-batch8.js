/**
 * ============================================================================
 * BHUMI-GO MORE FEATURES HUB & 10-DESIGN QR GATE POSTER ENGINE (BATCH 8 v3.8 — UNCUT)
 * - Strictly Shows ONLY the Logged-In Owner's Own Posted Properties/Rooms
 *   (Queries Firestore properties where ownerId == user.uid directly; NEVER
 *   shows dummy sample listings BG-101..BG-110 in the QR Poster selector)
 * - Clean, Crisp Typography & Proper Spacing Across All Cards & Posters
 * - 10 Distinct QR Poster Designs with Different Emojis, Background Colors,
 *   Gradients & Card Frame Styles
 * - Multi-Line Word-Wrapped & Auto-Fitted 1240x1754 HD PNG Export
 * - ISO/IEC 18004 Byte-Mode QR Code Matrix Generator (Versions 1 to 10, ECC-M)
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
      desc: 'Sirf apni posted property ke liye 10 designs & emojis wala A4 QR poster banayein.'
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
     10 DISTINCT QR POSTER DESIGNS (EMOJIS, COLORS, GRADIENTS & FRAME STYLES)
     ========================================================================== */
  const QR_POSTER_DESIGNS = [
    {
      id: 'forest_classic',
      name: 'Forest Classic',
      styleTag: 'Ribbon Style',
      emoji: '🏡',
      primary: '#1B5E3A',
      headerGrad1: '#1B5E3A',
      headerGrad2: '#13452A',
      soft: '#EBF3EE',
      cardBg: '#FFFFFF',
      dark: '#13221B',
      layoutClass: ''
    },
    {
      id: 'royal_gold',
      name: 'Royal Emerald',
      styleTag: 'Arch Card',
      emoji: '👑',
      primary: '#B45309',
      headerGrad1: '#13221B',
      headerGrad2: '#1B5E3A',
      soft: '#FEF3C7',
      cardBg: '#FFFBEB',
      dark: '#13221B',
      layoutClass: 'style-badge-arch'
    },
    {
      id: 'crimson_alert',
      name: 'Crimson Alert',
      styleTag: 'Framed Top',
      emoji: '🚨',
      primary: '#B91C1C',
      headerGrad1: '#DC2626',
      headerGrad2: '#991B1B',
      soft: '#FEF2F2',
      cardBg: '#FFFFFF',
      dark: '#7F1D1D',
      layoutClass: 'style-framed-top'
    },
    {
      id: 'ocean_blue',
      name: 'Ocean Royal',
      styleTag: 'Arch Card',
      emoji: '🌊',
      primary: '#1D4ED8',
      headerGrad1: '#2563EB',
      headerGrad2: '#1E3A8A',
      soft: '#EFF6FF',
      cardBg: '#F8FAFC',
      dark: '#1E3A8A',
      layoutClass: 'style-badge-arch'
    },
    {
      id: 'student_pg',
      name: 'Student PG Teal',
      styleTag: 'Ribbon Style',
      emoji: '🎓',
      primary: '#0F766E',
      headerGrad1: '#0D9488',
      headerGrad2: '#115E59',
      soft: '#F0FDFA',
      cardBg: '#FFFFFF',
      dark: '#134E4A',
      layoutClass: ''
    },
    {
      id: 'sunset_amber',
      name: 'Warm Sunset',
      styleTag: 'Framed Top',
      emoji: '☀️',
      primary: '#C2410C',
      headerGrad1: '#EA580C',
      headerGrad2: '#9A3412',
      soft: '#FFF7ED',
      cardBg: '#FFFBF5',
      dark: '#7C2D12',
      layoutClass: 'style-framed-top'
    },
    {
      id: 'luxury_plum',
      name: 'Luxury Villa',
      styleTag: 'Arch Card',
      emoji: '💎',
      primary: '#6D28D9',
      headerGrad1: '#7C3AED',
      headerGrad2: '#4C1D95',
      soft: '#F5F3FF',
      cardBg: '#FAF5FF',
      dark: '#4C1D95',
      layoutClass: 'style-badge-arch'
    },
    {
      id: 'plot_olive',
      name: 'Plot & Land',
      styleTag: 'Ribbon Style',
      emoji: '🗺️',
      primary: '#3F6212',
      headerGrad1: '#4D7C0F',
      headerGrad2: '#365314',
      soft: '#F7FEE7',
      cardBg: '#FFFFFF',
      dark: '#1A2E05',
      layoutClass: ''
    },
    {
      id: 'shop_cyan',
      name: 'Shop & Office',
      styleTag: 'Framed Top',
      emoji: '🏪',
      primary: '#0369A1',
      headerGrad1: '#0284C7',
      headerGrad2: '#0C4A6E',
      soft: '#F0F9FF',
      cardBg: '#FFFFFF',
      dark: '#0C4A6E',
      layoutClass: 'style-framed-top'
    },
    {
      id: 'mono_inksaver',
      name: 'B&W Ink-Saver',
      styleTag: 'Print Saver',
      emoji: '🖨️',
      primary: '#111827',
      headerGrad1: '#1F2937',
      headerGrad2: '#111827',
      soft: '#F3F4F6',
      cardBg: '#FFFFFF',
      dark: '#111827',
      layoutClass: ''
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
     MORE FEATURES HUB + OWNER-EXCLUSIVE 10-DESIGN QR GATE POSTER CONTROLLER
     ========================================================================== */
  let hubSearchText = '';
  let hubActiveCat = 'all';
  let activeToolId = 'qr-tolet';
  let hubInitialized = false;

  // Direct Firestore stream of ONLY current logged-in owner's properties
  let directOwnerProps = [];
  let unsubDirectOwnerQr = null;
  let boundQrOwnerUid = null;
  let retryQrOwnerTimer = null;

  let posterDraft = {
    selectedPropId: '',
    designId: 'forest_classic',
    headline: 'TO-LET',
    subHeadline: '',
    priceBadge: '',
    highlights: '24x7 Water Supply • Separate Sub-Meter • 0% Brokerage',
    locationText: '',
    ownerName: '',
    ownerMobile: '',
    hidePhoneOnGate: true
  };

  function getDesignSpec(designId) {
    return QR_POSTER_DESIGNS.find((d) => d.id === designId) || QR_POSTER_DESIGNS[0];
  }

  function drawWrappedLines(ctx, text, centerX, startY, maxWidth, lineHeight, maxLines) {
    const words = String(text || '').trim().split(/\s+/);
    if (!words.length || !words[0]) return startY;

    const lines = [];
    let currentLine = words[0];

    for (let i = 1; i < words.length; i++) {
      const testLine = `${currentLine} ${words[i]}`;
      if (ctx.measureText(testLine).width <= maxWidth) {
        currentLine = testLine;
      } else {
        lines.push(currentLine);
        currentLine = words[i];
      }
    }
    lines.push(currentLine);

    const finalLines = lines.slice(0, maxLines);
    let y = startY;
    for (let i = 0; i < finalLines.length; i++) {
      ctx.fillText(finalLines[i], centerX, y);
      y += lineHeight;
    }
    return y;
  }

  function drawAutoFitLine(ctx, text, centerX, y, maxWidth, startPx, minPx, weight = '900') {
    let fontSize = startPx;
    const str = String(text || '');
    while (fontSize > minPx) {
      ctx.font = `${weight} ${fontSize}px sans-serif`;
      if (ctx.measureText(str).width <= maxWidth) break;
      fontSize -= 2;
    }
    ctx.font = `${weight} ${fontSize}px sans-serif`;
    ctx.fillText(str, centerX, y);
  }

  const BhumiToolsHub = {
    init() {
      if (hubInitialized) return;
      hubInitialized = true;
      this.ensureAllBatchModulesBooted();
      this.registerQrPosterTool();
      this.upgradeMoreFeaturesHubDOM();
      this.bindRouterStageEvents();

      if (window.BhumiCloud && typeof window.BhumiCloud.onAuthStateChange === 'function') {
        window.BhumiCloud.onAuthStateChange((user) => {
          if (!user) {
            this.detachDirectOwnerStream();
            directOwnerProps = [];
            boundQrOwnerUid = null;
          } else {
            this.ensureDirectOwnerStream(user.uid);
          }
          if (activeToolId === 'qr-tolet' && document.getElementById('activeToolWorkspaceMount')) {
            this.renderQrPosterWorkspace(document.getElementById('activeToolWorkspaceMount'));
          }
        });

        const existingU = window.BhumiCloud.getUser();
        if (existingU) {
          this.ensureDirectOwnerStream(existingU.uid);
        }
      }

      if (window.BhumiRouter && window.BhumiRouter.isOverlayOpen('tool')) {
        const top = window.BhumiRouter.getTopOverlay();
        const tid = top && top.payload && top.payload.toolId ? top.payload.toolId : 'qr-tolet';
        this.openToolStage(tid);
      }
    },

    detachDirectOwnerStream() {
      clearTimeout(retryQrOwnerTimer);
      if (typeof unsubDirectOwnerQr === 'function') {
        unsubDirectOwnerQr();
        unsubDirectOwnerQr = null;
      }
    },

    ensureDirectOwnerStream(uid) {
      if (!uid) return;
      const db = window.BhumiCloud ? window.BhumiCloud.getDb() : null;
      if (!db) {
        clearTimeout(retryQrOwnerTimer);
        retryQrOwnerTimer = setTimeout(() => this.ensureDirectOwnerStream(uid), 350);
        return;
      }
      if (boundQrOwnerUid === uid && unsubDirectOwnerQr) return;

      this.detachDirectOwnerStream();
      boundQrOwnerUid = uid;

      unsubDirectOwnerQr = db
        .collection('properties')
        .where('ownerId', '==', uid)
        .onSnapshot(
          (snap) => {
            const list = [];
            snap.forEach((doc) => list.push({ id: doc.id, ...doc.data() }));
            list.sort((a, b) => String(b.createdAt || '').localeCompare(String(a.createdAt || '')));
            directOwnerProps = list;
            if (activeToolId === 'qr-tolet' && document.getElementById('activeToolWorkspaceMount')) {
              this.renderQrPosterWorkspace(document.getElementById('activeToolWorkspaceMount'));
            }
          },
          () => {}
        );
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
                ★ 10 DESIGN TEMPLATES &amp; EMOJIS
              </span>
              <h3 style="font-size: 16px; font-weight: 800; margin-bottom: 3px;">
                Printable QR "TO-LET" Gate Poster
              </h3>
              <p style="font-size: 12px; opacity: 0.9;">
                Sirf apni posted property ke liye 10 colorful QR poster designs banayein.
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
      }
    },

    switchToolInsideStage(toolId) {
      this.launchToolDirect(toolId);
    },

    /* ========================================================================
       TOOL #1: 10-DESIGN QR GATE POSTER (STRICTLY ONLY OWNER'S POSTED LISTINGS)
       ======================================================================== */
    registerQrPosterTool() {
      window.BhumiToolsRegistry['qr-tolet'] = (workspaceEl) => {
        this.renderQrPosterWorkspace(workspaceEl);
      };
    },

    getOwnerExclusiveProperties() {
      const user = window.BhumiCloud ? window.BhumiCloud.getUser() : null;
      if (!user) return [];

      const map = new Map();
      directOwnerProps.forEach((p) => map.set(p.id, p));

      if (window.BhumiHomeFeed && typeof window.BhumiHomeFeed.getAllProperties === 'function') {
        window.BhumiHomeFeed.getAllProperties()
          .filter((p) => p.ownerId === user.uid)
          .forEach((p) => map.set(p.id, p));
      }

      return Array.from(map.values());
    },

    applyPropertyToPoster(propId, rerender = true) {
      const user = window.BhumiCloud ? window.BhumiCloud.getUser() : null;
      const ownProps = this.getOwnerExclusiveProperties();
      const prop = ownProps.find((p) => p.id === propId) || ownProps[0];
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
      posterDraft.ownerName = prop.ownerName || (user ? user.name : 'Direct Owner');
      posterDraft.ownerMobile = prop.ownerMobile || (user ? user.mobile : '');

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
      return `${origin}#home/detail/${encodeURIComponent(posterDraft.selectedPropId || '')}`;
    },

    renderQrPosterWorkspace(workspaceEl) {
      if (!workspaceEl) return;
      const user = window.BhumiCloud ? window.BhumiCloud.getUser() : null;
      if (user) {
        this.ensureDirectOwnerStream(user.uid);
      }

      const ownProps = this.getOwnerExclusiveProperties();
      const s = window.BhumiSecurity.sanitize;

      // Case 1: Not logged in -> Clean Google Login prompt (NO dummy BG-101 list)
      if (!user) {
        workspaceEl.innerHTML = `
          <div class="bg-empty-box">
            <div class="bg-empty-icon">🖨️</div>
            <h3 style="font-size: 17px; font-weight: 800; margin-bottom: 6px;">
              Apni Property Ka QR Gate Poster Banayein
            </h3>
            <p style="font-size: 12.5px; color: #52665B; line-height: 1.48; margin-bottom: 16px;">
              Google Direct Login karein taaki aap sirf apni post ki hui property ya room ka QR Gate Poster bana sakein.
            </p>
            <button
              type="button"
              class="bg-cta-green"
              style="width: 100%; height: 44px; font-size: 13.5px;"
              onclick="BhumiCloud.openGoogleLoginSheet()"
            >
              Continue with Google →
            </button>
          </div>
        `;
        return;
      }

      // Case 2: Logged in, but has NOT posted any property yet -> Clean Post CTA (NO dummy BG-101 list)
      if (ownProps.length === 0) {
        workspaceEl.innerHTML = `
          <div class="bg-empty-box">
            <div class="bg-empty-icon">🏡</div>
            <h3 style="font-size: 17px; font-weight: 800; margin-bottom: 6px;">
              Aapne Abhi Koi Property Post Nahi Ki Hai
            </h3>
            <p style="font-size: 12.5px; color: #52665B; line-height: 1.48; margin-bottom: 16px;">
              Pehle apna room, flat, dukan ya plot free mein post karein—uske turant baad yahan aapki listing ka QR Gate Poster ready milega!
            </p>
            <button
              type="button"
              class="bg-cta-green"
              style="width: 100%; height: 44px; font-size: 13.5px;"
              onclick="BhumiPostWizard.launchNewProperty()"
            >
              + Post Your Property Free →
            </button>
          </div>
        `;
        return;
      }

      // Case 3: User has posted properties -> Auto-select user's own listing
      const validSelection = ownProps.some((p) => p.id === posterDraft.selectedPropId);
      if (!validSelection) {
        this.applyPropertyToPoster(ownProps[0].id, false);
      }

      const tenDesignsHTML = QR_POSTER_DESIGNS.map((d) => {
        const isActive = posterDraft.designId === d.id;
        return `
          <button
            type="button"
            class="qr-design-tile ${isActive ? 'active' : ''}"
            style="${isActive ? `border-color:${d.primary};background:${d.soft};` : ''}"
            onclick="BhumiToolsHub.setPosterDesign('${d.id}')"
          >
            <span
              class="qr-design-swatch"
              style="background: linear-gradient(135deg, ${d.headerGrad1} 0%, ${d.headerGrad2} 100%);"
            >
              ${d.emoji}
            </span>
            <span class="qr-design-name">${d.name}</span>
            <span class="qr-design-style-tag">${d.styleTag}</span>
          </button>
        `;
      }).join('');

      const headlineChips = ['TO-LET', 'ROOM AVAILABLE', 'FLAT FOR RENT', 'PLOT FOR SALE', 'SHOP FOR RENT'];
      const scanUrl = this.getScannablePropertyUrl();

      workspaceEl.innerHTML = `
        <div class="tool-hero-banner">
          <span class="tool-hero-badge">10 COLORFUL GATE DESIGNS • ISO SCANNABLE QR</span>
          <h3>Printable QR "TO-LET" Gate Poster</h3>
          <p>Sirf aapki post ki hui properties neeche dikh rahi hain. 10 alag-alag Emoji aur Color Designs mein se apna gate poster chunein.</p>
        </div>

        <div class="tool-work-card">
          <div class="tool-card-heading">
            <span>1. Select Your Posted Property (${ownProps.length})</span>
            <span class="bg-zero-pill">${s(posterDraft.selectedPropId)}</span>
          </div>

          <div class="qr-own-props-list">
            ${ownProps
              .map((p) => {
                const isSel = p.id === posterDraft.selectedPropId;
                return `
                  <button
                    type="button"
                    class="qr-own-prop-option ${isSel ? 'active' : ''}"
                    onclick="BhumiToolsHub.applyPropertyToPoster('${s(p.id)}', true)"
                  >
                    <div style="min-width:0;flex:1;">
                      <strong style="display:block;font-size:13.5px;color:#13221B;line-height:1.3;">${s(p.title)}</strong>
                      <span style="display:block;font-size:11.5px;color:#52665B;margin-top:2px;">
                        ${s(p.id)} • ${s(p.priceText)}${s(p.priceUnit || '')} • 📍 ${s(p.location)}
                      </span>
                    </div>
                    <span class="qr-own-prop-radio">${isSel ? '✓' : ''}</span>
                  </button>
                `;
              })
              .join('')}
          </div>

          <label class="wiz-label">2. Choose Poster Design &amp; Emoji Theme (10 Designs)</label>
          <div class="qr-designs-grid-10">
            ${tenDesignsHTML}
          </div>

          <div class="wiz-field-group">
            <label class="wiz-label" for="qrGateHeadlineInput">3. Gate Poster Headline</label>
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
      const d = getDesignSpec(posterDraft.designId);
      const targetUrl = this.getScannablePropertyUrl();
      const qrSvgMarkup = IsoQrEngine.toSVG(targetUrl, d.dark);
      const s = window.BhumiSecurity.sanitize;

      const ownerFooterText =
        !posterDraft.hidePhoneOnGate && posterDraft.ownerMobile
          ? `Direct Owner: ${s(posterDraft.ownerName)} • 📞 +91 ${s(posterDraft.ownerMobile)}`
          : `Direct Owner: ${s(posterDraft.ownerName)} • Scan QR Above to Open App & Unlock Contact`;

      const cssVars = `--poster-primary:${d.primary};--poster-soft:${d.soft};--poster-card-bg:${d.cardBg};--poster-header-bg:linear-gradient(135deg, ${d.headerGrad1} 0%, ${d.headerGrad2} 100%);`;

      return `
        <div class="a4-gate-poster-card ${d.layoutClass}" style="${cssVars}">
          <div class="poster-ribbon-top">
            <span class="poster-broker-pill">DIRECT OWNER • 0% BROKERAGE</span>
            <div class="poster-emoji-badge">${d.emoji}</div>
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
              <span class="poster-scan-caption">📱 Scan QR to Open App &amp; Contact</span>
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

    setPosterDesign(designId) {
      posterDraft.designId = designId;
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

      const d = getDesignSpec(posterDraft.designId);
      const W = 1240;
      const H = 1754;
      const canvas = document.createElement('canvas');
      canvas.width = W;
      canvas.height = H;
      const ctx = canvas.getContext('2d');

      ctx.fillStyle = d.cardBg;
      ctx.fillRect(0, 0, W, H);
      ctx.strokeStyle = d.primary;
      ctx.lineWidth = 24;
      ctx.strokeRect(24, 24, W - 48, H - 48);

      const hdrGrad = ctx.createLinearGradient(0, 24, W, 480);
      hdrGrad.addColorStop(0, d.headerGrad1);
      hdrGrad.addColorStop(1, d.headerGrad2);
      ctx.fillStyle = hdrGrad;

      if (d.layoutClass === 'style-framed-top') {
        ctx.beginPath();
        ctx.roundRect(54, 54, W - 108, 430, 36);
        ctx.fill();
      } else {
        ctx.fillRect(24, 24, W - 48, 460);
      }

      ctx.textAlign = 'center';

      ctx.fillStyle = 'rgba(255,255,255,0.92)';
      ctx.font = 'bold 27px sans-serif';
      ctx.fillText(`${d.emoji}  DIRECT OWNER • 0% BROKERAGE  ${d.emoji}`, W / 2, 108);

      ctx.fillStyle = '#FFFFFF';
      drawAutoFitLine(
        ctx,
        (posterDraft.headline || 'TO-LET').toUpperCase(),
        W / 2,
        245,
        W - 160,
        122,
        72,
        '900'
      );

      ctx.fillStyle = 'rgba(255,255,255,0.96)';
      ctx.font = 'bold 38px sans-serif';
      drawWrappedLines(ctx, posterDraft.subHeadline || '', W / 2, 325, W - 160, 48, 2);

      ctx.fillStyle = d.soft;
      ctx.beginPath();
      ctx.roundRect(W / 2 - 350, 520, 700, 104, 52);
      ctx.fill();
      ctx.strokeStyle = d.primary;
      ctx.lineWidth = 5;
      ctx.stroke();

      ctx.fillStyle = d.primary;
      drawAutoFitLine(ctx, posterDraft.priceBadge || '', W / 2, 590, 640, 54, 34, '900');

      ctx.fillStyle = '#1F2937';
      ctx.font = 'bold 30px sans-serif';
      const afterHighY = drawWrappedLines(
        ctx,
        posterDraft.highlights || '',
        W / 2,
        680,
        W - 150,
        40,
        2
      );

      ctx.fillStyle = '#4B5563';
      drawAutoFitLine(
        ctx,
        `📍 ${posterDraft.locationText || ''}`,
        W / 2,
        Math.max(765, afterHighY + 12),
        W - 150,
        34,
        24,
        'bold'
      );

      const { size, modules } = IsoQrEngine.buildMatrix(this.getScannablePropertyUrl());
      const targetBox = 510;
      const cell = Math.floor(targetBox / (size + 8));
      const qrDim = cell * (size + 8);
      const boxWidth = Math.max(qrDim + 120, 660);
      const boxHeight = qrDim + 135;
      const boxX = Math.floor((W - boxWidth) / 2);
      const qrX = Math.floor((W - qrDim) / 2);
      const qrY = 825;

      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.roundRect(boxX, qrY - 24, boxWidth, boxHeight, 28);
      ctx.fill();
      ctx.strokeStyle = d.primary;
      ctx.lineWidth = 6;
      ctx.stroke();

      ctx.fillStyle = d.dark;
      for (let r = 0; r < size; r++) {
        for (let c = 0; c < size; c++) {
          if (modules[r][c] === 1) {
            ctx.fillRect(qrX + (c + 4) * cell, qrY + (r + 4) * cell, cell, cell);
          }
        }
      }

      ctx.fillStyle = d.primary;
      drawAutoFitLine(
        ctx,
        '📱 SCAN QR TO OPEN APP & CONTACT',
        W / 2,
        qrY + qrDim + 64,
        boxWidth - 48,
        28,
        20,
        '900'
      );

      ctx.fillStyle = '#111827';
      const footerLine =
        !posterDraft.hidePhoneOnGate && posterDraft.ownerMobile
          ? `Direct Owner: ${posterDraft.ownerName} • +91 ${posterDraft.ownerMobile}`
          : `Direct Owner: ${posterDraft.ownerName} • Scan QR Above to Unlock Contact`;
      drawAutoFitLine(ctx, footerLine, W / 2, 1565, W - 130, 33, 22, 'bold');

      ctx.fillStyle = '#6B7280';
      ctx.font = 'bold 27px sans-serif';
      ctx.fillText(`bhumi-go.pages.dev • Listing ID: ${posterDraft.selectedPropId}`, W / 2, 1655);

      const link = document.createElement('a');
      link.download = `BhumiGo-${d.id}-${posterDraft.selectedPropId}.png`;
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
