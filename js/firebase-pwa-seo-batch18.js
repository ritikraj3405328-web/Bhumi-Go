/**
 * ============================================================================
 * BHUMI-GO BATCH 18 — FIREBASE LIVE SYNC, PWA INSTALLER & SEO SITEMAP ENGINE
 * - Registers Offline Service Worker (sw.js) & Captures Native PWA Install Prompt
 * - Firebase Cloud Bridge: Connects seamlessly to Firebase Firestore & Anonymous Auth
 *   when Firebase Web Config is provided (zero-crash LocalStorage fallback if empty)
 * - Dynamic JSON-LD ItemList Rich Schema Generator for Google Top Ranking
 * - 1-Click Dynamic sitemap.xml Exporter inside Master Admin Panel
 * ============================================================================
 */

(function (window) {
  'use strict';

  const FIREBASE_CFG_KEY = 'bhumigo_firebase_web_config_v1';

  // Optional: Paste your Firebase Web App Config here OR save it directly inside Master Admin -> Overview
  window.BHUMIGO_FIREBASE_CONFIG = window.BHUMIGO_FIREBASE_CONFIG || null;

  let deferredInstallPrompt = null;
  let firestoreDb = null;
  let firebaseConnected = false;

  const BhumiPlatformEngine = {
    init() {
      this.registerServiceWorker();
      this.bindPWAInstallPrompt();
      this.injectRichItemListSchema();
      this.hookAdminCloudAndSitemapTools();
      this.bootFirebaseBridge();
    },

    /* ======================================================================
       1. PWA SERVICE WORKER & NATIVE INSTALL PROMPT
       ====================================================================== */
    registerServiceWorker() {
      if ('serviceWorker' in navigator && window.location.protocol.startsWith('http')) {
        navigator.serviceWorker.register('./sw.js').catch(() => {});
      }
    },

    bindPWAInstallPrompt() {
      window.addEventListener('beforeinstallprompt', (e) => {
        e.preventDefault();
        deferredInstallPrompt = e;
        this.injectInstallAppCardInProfile();
      });

      window.addEventListener('appinstalled', () => {
        deferredInstallPrompt = null;
        window.BhumiApp.showToast('🎉 Bhumi-Go App Installed on Home Screen!');
      });

      if (window.BhumiAuth) {
        const origRenderProfile = window.BhumiAuth.renderProfileTab.bind(window.BhumiAuth);
        window.BhumiAuth.renderProfileTab = () => {
          origRenderProfile();
          this.injectInstallAppCardInProfile();
        };
      }
    },

    injectInstallAppCardInProfile() {
      const container = document.getElementById('profileViewContainer');
      if (!container || document.getElementById('pwaInstallBannerBtn')) return;
      if (!deferredInstallPrompt) return;

      const btn = document.createElement('button');
      btn.type = 'button';
      btn.id = 'pwaInstallBannerBtn';
      btn.className = 'promo-cta-btn full-w';
      btn.style.marginTop = '10px';
      btn.innerHTML = '📲 Install Bhumi-Go Mobile App (60fps)';
      btn.onclick = () => this.triggerPWAInstall();
      container.insertBefore(btn, container.firstChild);
    },

    async triggerPWAInstall() {
      if (!deferredInstallPrompt) {
        window.BhumiApp.showToast('Browser menu se "Add to Home Screen" par tap karein');
        return;
      }
      deferredInstallPrompt.prompt();
      await deferredInstallPrompt.userChoice;
      deferredInstallPrompt = null;
    },

    /* ======================================================================
       2. FIREBASE FIRESTORE REAL-TIME CLOUD SYNC BRIDGE
       ====================================================================== */
    getStoredFirebaseConfig() {
      if (window.BHUMIGO_FIREBASE_CONFIG && window.BHUMIGO_FIREBASE_CONFIG.apiKey) {
        return window.BHUMIGO_FIREBASE_CONFIG;
      }
      try {
        const raw = JSON.parse(localStorage.getItem(FIREBASE_CFG_KEY) || 'null');
        if (raw && raw.apiKey && raw.projectId) return raw;
      } catch (e) {}
      return null;
    },

    async bootFirebaseBridge() {
      const cfg = this.getStoredFirebaseConfig();
      const statusBadge = document.getElementById('adminCloudSyncBadge');

      if (!cfg) {
        if (statusBadge) statusBadge.textContent = 'Local Mode • Cloud Ready';
        return;
      }

      try {
        // Dynamically load Firebase Compat SDKs only when valid config is present
        await this.loadScriptOnce('https://www.gstatic.com/firebasejs/10.12.2/firebase-app-compat.js');
        await this.loadScriptOnce('https://www.gstatic.com/firebasejs/10.12.2/firebase-auth-compat.js');
        await this.loadScriptOnce('https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore-compat.js');

        if (!window.firebase.apps.length) {
          window.firebase.initializeApp(cfg);
        }

        // Anonymous Firebase Auth satisfies Firestore isSignedIn() rules
        await window.firebase.auth().signInAnonymously();
        firestoreDb = window.firebase.firestore();
        firebaseConnected = true;

        if (statusBadge) statusBadge.textContent = '● Firebase Cloud Live';
        this.syncPropertiesFromFirestore();
        this.hookLocalWritesToFirestore();
      } catch (err) {
        if (statusBadge) statusBadge.textContent = 'Offline Fallback Active';
      }
    },

    loadScriptOnce(src) {
      return new Promise((resolve, reject) => {
        if (document.querySelector(`script[src="${src}"]`)) {
          resolve();
          return;
        }
        const s = document.createElement('script');
        s.src = src;
        s.onload = resolve;
        s.onerror = reject;
        document.head.appendChild(s);
      });
    },

    syncPropertiesFromFirestore() {
      if (!firestoreDb) return;
      firestoreDb
        .collection('properties')
        .orderBy('createdAt', 'desc')
        .limit(100)
        .onSnapshot(
          (snapshot) => {
            const cloudListings = [];
            snapshot.forEach((doc) => {
              cloudListings.push({ id: doc.id, ...doc.data() });
            });
            if (cloudListings.length > 0 && window.BhumiPostWizard) {
              window.BhumiPostWizard.saveUserListings(cloudListings);
              if (window.BhumiApp) window.BhumiApp.renderListings();
            }
          },
          () => {}
        );
    },

    hookLocalWritesToFirestore() {
      if (!firestoreDb || !window.BhumiPostWizard) return;
      const origSave = window.BhumiPostWizard.saveUserListings.bind(window.BhumiPostWizard);
      window.BhumiPostWizard.saveUserListings = (list) => {
        origSave(list);
        if (!firebaseConnected || !firestoreDb || !Array.isArray(list)) return;
        list.slice(0, 15).forEach((prop) => {
          if (prop && prop.id) {
            firestoreDb.collection('properties').doc(prop.id).set(prop, { merge: true }).catch(() => {});
          }
        });
      };
    },

    /* ======================================================================
       3. GOOGLE RICH SNIPPET SCHEMA & DYNAMIC SITEMAP.XML EXPORTER
       ====================================================================== */
    injectRichItemListSchema() {
      const allProps = window.BhumiFilterEngine
        ? window.BhumiFilterEngine.getAllUnifiedProperties()
        : [];
      if (allProps.length === 0) return;

      const schemaEl = document.getElementById('bhumigo-schema');
      if (!schemaEl) return;

      const domain = window.BhumiConfig ? window.BhumiConfig.DOMAIN : 'https://bhumi-go.pages.dev';
      const itemList = allProps.slice(0, 10).map((p, index) => ({
        '@type': 'ListItem',
        position: index + 1,
        url: `${domain}/?property=${p.id}`,
        name: `${p.title} - ${p.location} (${p.priceText}${p.priceUnit})`
      }));

      schemaEl.textContent = JSON.stringify({
        '@context': 'https://schema.org',
        '@graph': [
          {
            '@type': 'WebSite',
            name: 'Bhumi-Go',
            url: `${domain}/`,
            potentialAction: {
              '@type': 'SearchAction',
              target: `${domain}/?q={search_term_string}`,
              'query-input': 'required name=search_term_string'
            }
          },
          {
            '@type': 'ItemList',
            name: 'Direct Owner Rooms, Flats, Houses & Plots on Bhumi-Go',
            itemListElement: itemList
          }
        ]
      });
    },

    hookAdminCloudAndSitemapTools() {
      if (!window.BhumiMasterAdmin) return;
      const origOverview = window.BhumiMasterAdmin.renderOverviewTab.bind(window.BhumiMasterAdmin);
      window.BhumiMasterAdmin.renderOverviewTab = (body) => {
        origOverview(body);
        if (!body || document.getElementById('adminSeoFirebaseCard')) return;

        const cfg = this.getStoredFirebaseConfig();
        const card = document.createElement('div');
        card.id = 'adminSeoFirebaseCard';
        card.className = 'tool-work-card';
        card.style.marginTop = '12px';
        card.innerHTML = `
          <div class="tool-card-heading">
            <span>SEO Sitemap &amp; Firebase Cloud Sync</span>
            <span class="subpage-badge">${firebaseConnected ? 'Cloud Connected ✓' : 'PWA Ready'}</span>
          </div>
          <p style="font-size:12px;color:#56685E;line-height:1.42;margin-bottom:10px;">
            Google Search Console aur Bing Webmaster mein submit karne ke liye updated <strong>sitemap.xml</strong> download karein, ya real-time multi-device database ke liye apna Firebase JSON config save karein.
          </p>
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-bottom:10px;">
            <button type="button" class="promo-cta-btn full-w" onclick="BhumiPlatformEngine.downloadDynamicSitemap()">
              ⬇️ Export sitemap.xml
            </button>
            <button type="button" class="wiz-prev-btn" style="width:100%;height:42px;" onclick="BhumiPlatformEngine.openFirebaseConfigModal()">
              🔥 Firebase Config
            </button>
          </div>
        `;
        body.appendChild(card);
      };
    },

    downloadDynamicSitemap() {
      const domain = window.BhumiConfig ? window.BhumiConfig.DOMAIN : 'https://bhumi-go.pages.dev';
      const today = new Date().toISOString().split('T')[0];

      const toolIds = window.BhumiFeaturesHub
        ? window.BhumiFeaturesHub.getCatalog().map((t) => t.id)
        : [];
      const allProps = window.BhumiFilterEngine
        ? window.BhumiFilterEngine.getAllUnifiedProperties()
        : [];

      const urls = [
        { loc: `${domain}/`, priority: '1.0', freq: 'daily' },
        { loc: `${domain}/?mode=rent`, priority: '0.9', freq: 'daily' },
        { loc: `${domain}/?mode=buy`, priority: '0.9', freq: 'daily' },
        ...toolIds.map((id) => ({ loc: `${domain}/?tool=${id}`, priority: '0.8', freq: 'weekly' })),
        ...allProps.map((p) => ({ loc: `${domain}/?property=${p.id}`, priority: '0.85', freq: 'daily' }))
      ];

      const xml =
        `<?xml version="1.0" encoding="UTF-8"?>\n` +
        `<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n` +
        urls
          .map(
            (u) =>
              `  <url>\n    <loc>${u.loc}</loc>\n    <lastmod>${today}</lastmod>\n    <changefreq>${u.freq}</changefreq>\n    <priority>${u.priority}</priority>\n  </url>`
          )
          .join('\n') +
        `\n</urlset>`;

      const blob = new Blob([xml], { type: 'application/xml' });
      const link = document.createElement('a');
      link.href = URL.createObjectURL(blob);
      link.download = 'sitemap.xml';
      link.click();
      window.BhumiApp.showToast(`sitemap.xml Exported (${urls.length} URLs) ✓`);
    },

    openFirebaseConfigModal() {
      const existing = this.getStoredFirebaseConfig();
      const rawJson = existing ? JSON.stringify(existing, null, 2) : '';

      window.BhumiApp.openBottomSheet(`
        <h3 style="font-size:16px;font-weight:800;margin-bottom:4px;">Connect Firebase Firestore</h3>
        <p style="font-size:12px;color:#56685E;margin-bottom:10px;">
          Apne Firebase Console &gt; Project Settings se Web App ka <code>firebaseConfig</code> JSON yahan paste karein.
        </p>
        <textarea id="firebaseJsonInput" class="wiz-textarea" style="min-height:120px;font-family:monospace;font-size:11px;" placeholder='{"apiKey":"...","authDomain":"...","projectId":"..."}'>${rawJson}</textarea>
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:10px;">
          <button type="button" class="promo-cta-btn full-w" onclick="BhumiPlatformEngine.saveFirebaseConfig()">Connect Cloud ✓</button>
          <button type="button" class="logout-danger-btn" onclick="BhumiPlatformEngine.clearFirebaseConfig()">Disconnect</button>
        </div>
      `);
    },

    saveFirebaseConfig() {
      const raw = (document.getElementById('firebaseJsonInput')?.value || '').trim();
      try {
        const parsed = JSON.parse(raw);
        if (!parsed.apiKey || !parsed.projectId) {
          window.BhumiApp.showToast('Valid apiKey aur projectId zaroori hai');
          return;
        }
        localStorage.setItem(FIREBASE_CFG_KEY, JSON.stringify(parsed));
        window.BhumiApp.closeBottomSheet();
        this.bootFirebaseBridge();
        window.BhumiApp.showToast('Firebase Config Saved & Syncing...');
      } catch (e) {
        window.BhumiApp.showToast('Invalid JSON format — dobara check karein');
      }
    },

    clearFirebaseConfig() {
      localStorage.removeItem(FIREBASE_CFG_KEY);
      firebaseConnected = false;
      window.BhumiApp.closeBottomSheet();
      window.BhumiApp.showToast('Switched to Local Storage Mode');
    }
  };

  window.BhumiPlatformEngine = BhumiPlatformEngine;
  document.addEventListener('DOMContentLoaded', () => BhumiPlatformEngine.init());
})(window);
