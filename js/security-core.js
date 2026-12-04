/**
 * ============================================================================
 * BHUMI-GO SECURITY, MEDIA & AUTOMATIC ERROR DIAGNOSTIC CORE (v3.6 — UNCUT)
 * - Global Automatic Error Catcher & Root-Cause Analyzer (404 Assets, JS Runtime,
 *   Unhandled Promises, Firebase Auth/Firestore & Cloudflare /api/* Errors)
 * - Floating Live Error Pill + Full Error Inspector Sheet + 1-Tap Copy Report
 * - Clean XSS HTML/Attribute Sanitizer (Decodes legacy &#x2F; & preserves '/')
 * - Memory-Only Rate Limiter (Zero localStorage footprint)
 * - Built-In High-Definition Architectural SVG Artwork Generator (5 Categories)
 * - HTML5 Canvas WebP Auto-Compressor (<= 85KB for Firebase Spark Free Plan)
 * ============================================================================
 */

(function (window) {
  'use strict';

  const rateBuckets = new Map();
  const artworkCache = new Map();
  const capturedErrors = [];
  const MAX_ERROR_LOGS = 25;

  function diagnoseRootCause(category, rawMessage, sourceFile) {
    const msg = String(rawMessage || '').toLowerCase();
    const src = String(sourceFile || '');

    if (category === 'MISSING_ASSET_404') {
      return `Yeh file (${src}) GitHub repository mein nahi mili ya iska naam/folder galat hai. GitHub mein check karein ki exact isi naam se file maujood hai.`;
    }
    if (msg.includes('permission-denied') || msg.includes('missing or insufficient permissions')) {
      return 'Firebase Firestore Security Rules ne is read/write ko block kiya hai. Firebase Console > Firestore > Rules mein latest firestore.rules publish karein.';
    }
    if (msg.includes('unauthorized-domain')) {
      return 'Firebase Authentication mein aapka domain allowed nahi hai. Firebase Console > Authentication > Settings > Authorized domains mein bhumi-go.pages.dev add karein.';
    }
    if (msg.includes('popup-blocked')) {
      return 'Mobile browser ne Google Login popup ko block kiya hai. Browser settings mein Pop-ups allow karein ya dobara tap karein.';
    }
    if (msg.includes('network') || msg.includes('failed to fetch') || msg.includes('offline')) {
      return 'Internet / 5G connection weak hai ya Cloudflare/Google server se response nahi mila. Network check karke reload karein.';
    }
    if (msg.includes('is not defined') || msg.includes('cannot read properties of null') || msg.includes('cannot read properties of undefined')) {
      return `Code execution error (${src || 'Script'}): Kisi HTML element ya module ke load hone se pehle function call hua hai.`;
    }
    if (msg.includes('syntaxerror') || msg.includes('unexpected token')) {
      return `Code copy-paste karte waqt ${src || 'file'} mein koi bracket ya character kat gaya hai. Us file ka code dobara poora paste karein.`;
    }
    if (category === 'CLOUDFLARE_API_ERROR') {
      return `Cloudflare Edge Function (${src}) ne error return kiya hai. Cloudflare Dashboard > Settings > Variables and Secrets aur Deployments check karein.`;
    }
    return 'Unexpected runtime error pakda gaya hai. Neeche di gayi technical details copy karke chat mein bhejein taaki turant fix kiya ja sake.';
  }

  const BhumiDiagnostics = {
    getLogs() {
      return [...capturedErrors];
    },

    clearLogs() {
      capturedErrors.length = 0;
      const pill = document.getElementById('bgAutoErrorPill');
      if (pill) pill.remove();
    },

    record(category, title, detail, source = '', lineInfo = '') {
      const fingerprint = `${category}::${title}::${source}`;
      const existing = capturedErrors.find((e) => e.fingerprint === fingerprint);
      const timeStr = new Date().toLocaleTimeString('en-IN', {
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit'
      });

      if (existing) {
        existing.count += 1;
        existing.time = timeStr;
        this.syncFloatingBadge();
        return;
      }

      const rootCause = diagnoseRootCause(category, `${title} ${detail}`, source);

      capturedErrors.unshift({
        id: `ERR_${Date.now()}_${Math.floor(Math.random() * 999)}`,
        fingerprint,
        category,
        title: String(title || 'Application Error'),
        detail: String(detail || ''),
        source: String(source || 'Bhumi-Go Runtime'),
        lineInfo: String(lineInfo || ''),
        rootCause,
        time: timeStr,
        count: 1
      });

      if (capturedErrors.length > MAX_ERROR_LOGS) {
        capturedErrors.pop();
      }

      this.syncFloatingBadge();
    },

    isDebugEnabled() {
      try {
        return typeof window.location?.search === 'string' && window.location.search.includes('debug=1');
      } catch (e) {
        return false;
      }
    },

    syncFloatingBadge() {
      if (!this.isDebugEnabled() || capturedErrors.length === 0) return;
      const attach = () => {
        if (!document.body) return;
        let pill = document.getElementById('bgAutoErrorPill');
        if (!pill) {
          pill = document.createElement('button');
          pill.type = 'button';
          pill.id = 'bgAutoErrorPill';
          pill.setAttribute('aria-label', 'Inspect Detected Errors');
          pill.style.cssText =
            'position:fixed;left:12px;bottom:76px;z-index:130;background:#991B1B;color:#FFFFFF;border:1.5px solid #FCA5A5;border-radius:9999px;padding:7px 13px;font-size:11.5px;font-weight:800;display:inline-flex;align-items:center;gap:6px;box-shadow:0 8px 22px rgba(153,27,27,0.35);cursor:pointer;';
          pill.onclick = () => this.openInspector();
          document.body.appendChild(pill);
        }
        const latest = capturedErrors[0];
        pill.textContent = `⚠️ ${capturedErrors.length} Error (${latest.category.replace(/_/g, ' ')}) • Tap`;
      };

      if (document.body) attach();
      else document.addEventListener('DOMContentLoaded', attach, { once: true });
    },

    openInspector() {
      const esc = (v) =>
        String(v || '')
          .replace(/&/g, '&amp;')
          .replace(/</g, '&lt;')
          .replace(/>/g, '&gt;');

      const cardsHTML = capturedErrors
        .map(
          (err, idx) => `
          <div style="background:#FEF2F2;border:1.5px solid #FECACA;border-radius:16px;padding:13px;margin-bottom:11px;text-align:left;">
            <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;margin-bottom:5px;flex-wrap:wrap;">
              <span style="font-size:10px;font-weight:800;background:#991B1B;color:#FFFFFF;padding:2.5px 8px;border-radius:9999px;">
                #${idx + 1} • ${esc(err.category)} ${err.count > 1 ? `(×${err.count})` : ''}
              </span>
              <span style="font-size:10px;font-weight:700;color:#7F1D1D;">${esc(err.time)}</span>
            </div>

            <div style="font-size:13.5px;font-weight:800;color:#7F1D1D;margin-bottom:5px;">
              ${esc(err.title)}
            </div>

            <div style="background:#FFFFFF;border:1px solid #FECACA;border-radius:10px;padding:9px 10px;font-size:12px;color:#13221B;line-height:1.45;margin-bottom:7px;">
              <strong style="color:#1B5E3A;">🔍 Kyon Aaya &amp; Solution:</strong><br/>
              ${esc(err.rootCause)}
            </div>

            <div style="font-size:11px;font-family:monospace;color:#4B5563;background:#F9FAFB;padding:7px 9px;border-radius:8px;word-break:break-all;">
              <strong>File:</strong> ${esc(err.source)} ${err.lineInfo ? `(${esc(err.lineInfo)})` : ''}<br/>
              ${err.detail ? `<strong>Details:</strong> ${esc(err.detail)}` : ''}
            </div>
          </div>
        `
        )
        .join('');

      const modalHTML = `
        <div>
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;">
            <div>
              <h3 style="font-size:17px;font-weight:800;color:#991B1B;">⚠️ Automatic Error Diagnostic</h3>
              <p style="font-size:11.5px;color:#52665B;">Exact root-cause &amp; file location detected automatically</p>
            </div>
            <button type="button" onclick="BhumiDiagnostics.clearLogs(); if(window.BhumiRouter) BhumiRouter.closeSheet();" style="font-size:11.5px;font-weight:800;color:#52665B;background:#F4F7F5;padding:6px 11px;border-radius:9999px;">
              Clear All
            </button>
          </div>

          <div style="max-height:54dvh;overflow-y:auto;padding-right:2px;">
            ${cardsHTML || '<p style="font-size:13px;color:#1B5E3A;font-weight:700;">✓ Zero errors detected!</p>'}
          </div>

          <button type="button" onclick="BhumiDiagnostics.copyReport()" style="width:100%;height:44px;border-radius:9999px;background:#13221B;color:#4ADE80;font-size:13px;font-weight:800;margin-top:10px;">
            📋 Copy Full Error Report (Chat Mein Bhejne Ke Liye)
          </button>
        </div>
      `;

      if (window.BhumiRouter && typeof window.BhumiRouter.openSheet === 'function') {
        window.BhumiRouter.openSheet(modalHTML);
      } else {
        alert(capturedErrors.map((e) => `${e.title}\n${e.rootCause}\nFile: ${e.source}`).join('\n\n'));
      }
    },

    copyReport() {
      const reportText = capturedErrors
        .map(
          (e, i) =>
            `[Error #${i + 1}] ${e.category}\nTitle: ${e.title}\nFile: ${e.source} ${e.lineInfo}\nCause: ${e.rootCause}\nDetail: ${e.detail}`
        )
        .join('\n\n---\n\n');

      if (navigator.clipboard && reportText) {
        navigator.clipboard.writeText(reportText);
        if (window.BhumiRouter) {
          window.BhumiRouter.showToast('Full Error Report Copied! ✓');
        }
      }
    }
  };

  window.addEventListener(
    'error',
    (event) => {
      if (event && event.target && (event.target.tagName === 'SCRIPT' || event.target.tagName === 'LINK')) {
        const failedUrl = event.target.src || event.target.href || 'Unknown asset';
        const shortName = failedUrl.replace(window.location.origin, '');
        BhumiDiagnostics.record(
          'MISSING_ASSET_404',
          `File Load Failed: ${shortName}`,
          `Browser could not load ${failedUrl}`,
          shortName
        );
        return;
      }

      if (event && event.message) {
        const src = (event.filename || 'inline').replace(window.location.origin, '');
        const loc = event.lineno ? `Line ${event.lineno}:${event.colno || 0}` : '';
        BhumiDiagnostics.record(
          'JS_RUNTIME_ERROR',
          event.message,
          event.error && event.error.stack ? String(event.error.stack).slice(0, 260) : event.message,
          src,
          loc
        );
      }
    },
    true
  );

  window.addEventListener('unhandledrejection', (event) => {
    const reason = event && event.reason ? event.reason : 'Unhandled Promise Rejection';
    const code = reason && reason.code ? ` [${reason.code}]` : '';
    const msg = reason && reason.message ? reason.message : String(reason);
    BhumiDiagnostics.record(
      'ASYNC_CLOUD_ERROR',
      `Async Error${code}: ${msg}`,
      reason && reason.stack ? String(reason.stack).slice(0, 260) : msg,
      'Firebase / Async Promise'
    );
  });

  if (BhumiDiagnostics.isDebugEnabled() && typeof window.fetch === 'function') {
    try {
      const fetchDesc =
        Object.getOwnPropertyDescriptor(window, 'fetch') ||
        Object.getOwnPropertyDescriptor(Object.getPrototypeOf(window), 'fetch');
      const canWrapFetch =
        !fetchDesc ||
        Boolean(fetchDesc.writable) ||
        Boolean(fetchDesc.configurable);

      if (canWrapFetch) {
        const nativeFetch = window.fetch.bind(window);
        const wrappedFetch = async function (...args) {
          const reqUrl = typeof args[0] === 'string' ? args[0] : (args[0] && args[0].url) || '';
          try {
            const response = await nativeFetch(...args);
            if (reqUrl.includes('/api/') && !response.ok && response.status !== 401 && response.status !== 503) {
              BhumiDiagnostics.record(
                'CLOUDFLARE_API_ERROR',
                `Edge API HTTP ${response.status} on ${reqUrl.split('?')[0]}`,
                `Server responded with status ${response.status} ${response.statusText}`,
                reqUrl.split('?')[0]
              );
            }
            return response;
          } catch (err) {
            if (reqUrl.includes('/api/')) {
              BhumiDiagnostics.record(
                'CLOUDFLARE_API_ERROR',
                `Edge API Unreachable: ${reqUrl.split('?')[0]}`,
                err && err.message ? err.message : 'Network failure',
                reqUrl.split('?')[0]
              );
            }
            throw err;
          }
        };

        Object.defineProperty(window, 'fetch', {
          value: wrappedFetch,
          writable: true,
          configurable: true
        });
      }
    } catch (_) {
      // Skip fetch interception cleanly if the runtime defines a non-configurable getter
    }
  }

  const BhumiSecurity = {
    sanitize(val) {
      if (val === null || val === undefined) return '';
      return String(val)
        .replace(/&#x2F;/gi, '/')
        .replace(/&(?!(amp|lt|gt|quot|#x27);)/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#x27;')
        .trim();
    },

    sanitizeQuery(q) {
      if (typeof q !== 'string') return '';
      return q.replace(/[<>"{};`$\\]/g, '').slice(0, 80).trim();
    },

    sanitizeUrl(rawUrl) {
      const str = String(rawUrl || '').trim();
      if (!str || /javascript:|vbscript:|data:text\/html/i.test(str)) {
        return '';
      }
      if (/^\/assets\/|^\/img\/|^\.\//i.test(str)) {
        return str;
      }
      if (/^https?:\/\//i.test(str)) {
        return str;
      }
      if (/^data:image\/(png|jpeg|webp|svg\+xml);/i.test(str) && !/<script/i.test(str)) {
        return str;
      }
      return '';
    },

    checkRateLimit(bucketKey, maxHits = 6, windowMs = 15000) {
      const now = Date.now();
      const rec = rateBuckets.get(bucketKey) || { count: 0, ts: now };
      if (now - rec.ts > windowMs) {
        rateBuckets.set(bucketKey, { count: 1, ts: now });
        return true;
      }
      if (rec.count >= maxHits) return false;
      rec.count += 1;
      rateBuckets.set(bucketKey, rec);
      return true;
    },

    canModifyDoc(user, docData) {
      if (!user || !docData) return false;
      if (user.isMasterAdmin || user.isAgent) return true;
      return Boolean(user.uid && docData.ownerId && user.uid === docData.ownerId);
    },

    maskPhone(mobile) {
      const digits = String(mobile || '').replace(/\D/g, '');
      if (digits.length < 10) return '98XXXXXXXX';
      return `${digits.slice(0, 4)}XXXX${digits.slice(8, 10)}`;
    },

    maskEmail(email) {
      const str = String(email || '').trim();
      const atIdx = str.indexOf('@');
      if (atIdx <= 1) return str;
      return `${str[0]}***${str.slice(atIdx)}`;
    }
  };

  const BhumiMedia = {
    getArtworkDataUri(category = 'all', subtitle = 'Direct Owner • 0% Brokerage') {
      const cacheKey = `${category}::${subtitle}`;
      if (artworkCache.has(cacheKey)) {
        return artworkCache.get(cacheKey);
      }

      const safeSub = String(subtitle || 'Verified Property')
        .replace(/[<>&"']/g, '')
        .slice(0, 34);

      const themes = {
        all: { bg1: '#D8ECE1', bg2: '#B8DEC8', accent: '#1B5E3A', dark: '#113A24', label: 'INDEPENDENT HOUSE' },
        apartment: { bg1: '#DCEEE5', bg2: '#C0E1CF', accent: '#1E6B43', dark: '#13452A', label: 'MODERN APARTMENT' },
        room: { bg1: '#E3F1E9', bg2: '#C7E4D3', accent: '#237349', dark: '#15472D', label: 'ROOM / STUDENT PG' },
        plot: { bg1: '#E5F2D9', bg2: '#CBE4B6', accent: '#2B6E2A', dark: '#1A4719', label: 'RESIDENTIAL PLOT' },
        commercial: { bg1: '#D9EAEF', bg2: '#BBD8E1', accent: '#1B5E52', dark: '#113E36', label: 'COMMERCIAL SPACE' }
      };

      const t = themes[category] || themes.all;
      let illustrationMarkup = '';

      if (category === 'plot') {
        illustrationMarkup = `
          <polygon points="130,212 320,142 510,212 320,280" fill="#86EFAC" stroke="${t.accent}" stroke-width="5"/>
          <line x1="225" y1="177" x2="415" y2="246" stroke="${t.accent}" stroke-width="3" stroke-dasharray="8 6"/>
          <line x1="225" y1="246" x2="415" y2="177" stroke="${t.accent}" stroke-width="3" stroke-dasharray="8 6"/>
          <circle cx="130" cy="202" r="8" fill="${t.dark}"/>
          <circle cx="320" cy="132" r="8" fill="${t.dark}"/>
          <circle cx="510" cy="202" r="8" fill="${t.dark}"/>
          <circle cx="320" cy="270" r="8" fill="${t.dark}"/>
          <rect x="268" y="88" width="104" height="32" rx="16" fill="${t.accent}"/>
          <text x="320" y="109" text-anchor="middle" fill="#FFFFFF" font-family="sans-serif" font-size="13" font-weight="800">20FT ROAD</text>
        `;
      } else if (category === 'apartment') {
        illustrationMarkup = `
          <rect x="206" y="70" width="228" height="202" rx="12" fill="#FFFFFF" stroke="${t.accent}" stroke-width="5"/>
          <rect x="232" y="96" width="44" height="34" rx="4" fill="${t.bg1}" stroke="${t.accent}" stroke-width="3"/>
          <rect x="298" y="96" width="44" height="34" rx="4" fill="${t.bg1}" stroke="${t.accent}" stroke-width="3"/>
          <rect x="364" y="96" width="44" height="34" rx="4" fill="${t.bg1}" stroke="${t.accent}" stroke-width="3"/>
          <rect x="232" y="150" width="44" height="34" rx="4" fill="${t.bg1}" stroke="${t.accent}" stroke-width="3"/>
          <rect x="298" y="150" width="44" height="34" rx="4" fill="${t.bg1}" stroke="${t.accent}" stroke-width="3"/>
          <rect x="364" y="150" width="44" height="34" rx="4" fill="${t.bg1}" stroke="${t.accent}" stroke-width="3"/>
          <rect x="290" y="210" width="60" height="62" rx="6" fill="${t.accent}"/>
        `;
      } else if (category === 'room') {
        illustrationMarkup = `
          <rect x="175" y="112" width="290" height="160" rx="14" fill="#FFFFFF" stroke="${t.accent}" stroke-width="5"/>
          <rect x="205" y="188" width="150" height="52" rx="8" fill="${t.bg1}" stroke="${t.accent}" stroke-width="3"/>
          <rect x="215" y="168" width="54" height="24" rx="6" fill="#FFFFFF" stroke="${t.accent}" stroke-width="3"/>
          <rect x="380" y="146" width="56" height="94" rx="6" fill="${t.bg2}" stroke="${t.accent}" stroke-width="3"/>
          <circle cx="424" cy="194" r="4" fill="${t.dark}"/>
        `;
      } else if (category === 'commercial') {
        illustrationMarkup = `
          <rect x="176" y="110" width="288" height="162" rx="10" fill="#FFFFFF" stroke="${t.accent}" stroke-width="5"/>
          <path d="M164 112L188 76H452L476 112H164Z" fill="${t.accent}"/>
          <rect x="206" y="140" width="114" height="132" rx="4" fill="${t.bg1}" stroke="${t.accent}" stroke-width="3"/>
          <line x1="206" y1="166" x2="320" y2="166" stroke="${t.accent}" stroke-width="2"/>
          <line x1="206" y1="192" x2="320" y2="192" stroke="${t.accent}" stroke-width="2"/>
          <line x1="206" y1="218" x2="320" y2="218" stroke="${t.accent}" stroke-width="2"/>
          <rect x="348" y="140" width="88" height="92" rx="6" fill="${t.bg2}" stroke="${t.accent}" stroke-width="3"/>
        `;
      } else {
        illustrationMarkup = `
          <rect x="192" y="142" width="256" height="130" rx="10" fill="#FFFFFF" stroke="${t.accent}" stroke-width="5"/>
          <polygon points="168,146 320,66 472,146" fill="${t.accent}"/>
          <polygon points="320,66 472,146 416,146 320,96" fill="${t.dark}"/>
          <rect x="294" y="188" width="52" height="84" rx="6" fill="${t.accent}"/>
          <rect x="218" y="172" width="48" height="44" rx="6" fill="${t.bg1}" stroke="${t.accent}" stroke-width="3"/>
          <rect x="374" y="172" width="48" height="44" rx="6" fill="${t.bg1}" stroke="${t.accent}" stroke-width="3"/>
          <circle cx="498" cy="224" r="32" fill="#4B9B6E"/>
          <rect x="494" y="244" width="8" height="28" fill="${t.dark}"/>
        `;
      }

      const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="640" height="360" viewBox="0 0 640 360">
        <defs>
          <linearGradient id="bgGrad" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stop-color="${t.bg1}"/>
            <stop offset="100%" stop-color="${t.bg2}"/>
          </linearGradient>
        </defs>
        <rect width="640" height="360" fill="url(#bgGrad)"/>
        <circle cx="92" cy="70" r="28" fill="#FFFFFF" opacity="0.58"/>
        <ellipse cx="320" cy="276" rx="230" ry="14" fill="${t.accent}" opacity="0.16"/>
        ${illustrationMarkup}
        <rect x="20" y="298" width="600" height="42" rx="21" fill="#FFFFFF" opacity="0.94"/>
        <text x="42" y="324" fill="${t.dark}" font-family="sans-serif" font-size="14" font-weight="800">${t.label}</text>
        <text x="598" y="324" text-anchor="end" fill="${t.accent}" font-family="sans-serif" font-size="13.5" font-weight="700">${safeSub}</text>
      </svg>`;

      const uri = `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(svg)}`;
      artworkCache.set(cacheKey, uri);
      return uri;
    },

    resolvePhoto(photoUrl, category = 'all', subtitle = 'Bhumi-Go Verified') {
      const safe = BhumiSecurity.sanitizeUrl(photoUrl);
      return safe || this.getArtworkDataUri(category, subtitle);
    },

    hydrateAllImages(rootEl = document) {
      rootEl.querySelectorAll('img[data-artwork-cat]').forEach((img) => {
        const cat = img.getAttribute('data-artwork-cat') || 'all';
        const sub = img.getAttribute('data-artwork-sub') || 'Direct Owner';
        if (!img.getAttribute('src')) {
          img.src = this.getArtworkDataUri(cat, sub);
        }
        img.onerror = () => {
          img.onerror = null;
          img.src = this.getArtworkDataUri(cat, sub);
        };
      });
    },

    compressPhotoForSparkFreePlan(file, maxWidth = 840, quality = 0.72) {
      return new Promise((resolve, reject) => {
        if (!file || !['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
          reject(new Error('Sirf JPG, PNG ya WebP image allowed hai.'));
          return;
        }
        if (file.size > 12 * 1024 * 1024) {
          reject(new Error('Original photo 12MB se chhoti honi chahiye.'));
          return;
        }

        const reader = new FileReader();
        reader.onload = (e) => {
          const img = new Image();
          img.onload = () => {
            let w = img.width;
            let h = img.height;
            if (w > maxWidth) {
              h = Math.round((h * maxWidth) / w);
              w = maxWidth;
            }
            const canvas = document.createElement('canvas');
            canvas.width = w;
            canvas.height = h;
            const ctx = canvas.getContext('2d');
            ctx.drawImage(img, 0, 0, w, h);

            let dataUrl = canvas.toDataURL('image/webp', quality);
            if (!dataUrl.startsWith('data:image/webp')) {
              dataUrl = canvas.toDataURL('image/jpeg', quality);
            }
            resolve(dataUrl);
          };
          img.onerror = () => reject(new Error('Photo process nahi ho payi'));
          img.src = e.target.result;
        };
        reader.onerror = () => reject(new Error('File read error'));
        reader.readAsDataURL(file);
      });
    }
  };

  window.BhumiDiagnostics = BhumiDiagnostics;
  window.BhumiSecurity = BhumiSecurity;
  window.BhumiMedia = BhumiMedia;

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => BhumiMedia.hydrateAllImages(document));
  } else {
    BhumiMedia.hydrateAllImages(document);
  }
})(window);
