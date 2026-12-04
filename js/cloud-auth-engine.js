/**
 * ============================================================================
 * BHUMI-GO CLOUD, AUTH, 5-REPORT AUTO-LOCK & 5-SHARE FEATURED ENGINE (v3.2 — UNCUT)
 * - 0ms Instant Session Hydration via Ephemeral Tab sessionStorage (Zero localStorage)
 * - Parallel Cloudflare Edge + Firebase SDK Boot (3x Faster Cloud Connection)
 * - Real-Time Firebase Auto-Block Watchdog:
 *   If any Owner, Broker, or Agent receives 5 unique reports, their account is
 *   permanently locked in Firestore (blocked_accounts + users.banned) and immediately
 *   signed out—they CANNOT unblock themselves (only Master Admin can).
 * - Viral 5-Share Top Featured Engine:
 *   When a user shares 5 different listings of other owners on WhatsApp, all of
 *   their own active listings automatically promote to ★ Top Featured!
 * - Preserves 100% of Notifications, Mobile Number Save, Before/After UI & Roles
 * ============================================================================
 */

(function (window) {
  'use strict';

  const SESSION_HINT_KEY = 'bg_ephemeral_session_v3';

  function readSessionHint() {
    try {
      const raw = window.sessionStorage.getItem(SESSION_HINT_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      if (parsed && parsed.uid && parsed.name) {
        return { ...parsed, _fromSessionHint: true };
      }
    } catch (e) {}
    return null;
  }

  function writeSessionHint(userObj) {
    try {
      if (!userObj || !userObj.uid) {
        window.sessionStorage.removeItem(SESSION_HINT_KEY);
        return;
      }
      window.sessionStorage.setItem(
        SESSION_HINT_KEY,
        JSON.stringify({
          uid: userObj.uid,
          name: userObj.name || 'Bhumi-Go Member',
          email: userObj.email || '',
          photoURL: userObj.photoURL || '',
          mobile: userObj.mobile || '',
          role: userObj.role || 'member',
          isAgent: Boolean(userObj.isAgent),
          isMasterAdmin: Boolean(userObj.isMasterAdmin),
          savedIds: Array.isArray(userObj.savedIds) ? userObj.savedIds : [],
          sharedOtherPropIds: Array.isArray(userObj.sharedOtherPropIds)
            ? userObj.sharedOtherPropIds
            : [],
          viralFeaturedUnlocked: Boolean(userObj.viralFeaturedUnlocked)
        })
      );
    } catch (e) {}
  }

  let firebaseApp = null;
  let auth = null;
  let db = null;
  let cloudReady = false;
  let adminSetupRequired = false;
  let emailServiceReady = false;
  let isBootstrapping = true;
  let bootstrapDiagnostic = 'Connecting to Bhumi-Go Secure Cloud...';

  let currentUser = readSessionHint();
  let pendingPostAuthCallback = null;
  let previewMode = 'rent';
  let initialized = false;
  let unsubUserBlockWatch = null;
  let unsubHardBlockWatch = null;

  const authSubscribers = new Set();

  const SYSTEM_NOTIFICATIONS = [
    {
      id: 'welcome-bg',
      title: 'Welcome to Bhumi-Go! 🏡',
      body: '100% Zero-Brokerage Property & Rental Platform. Google Direct Login se aapka account surakshit hai.',
      time: 'Just now',
      unread: true
    },
    {
      id: 'viral-share-reward',
      title: '🔥 Free Top Featured Offer!',
      body: 'Doosre owners ki 5 listings WhatsApp par share karein aur apni property ko app ke ★ Top Featured mein bilkul free lagayein!',
      time: 'Offer Active',
      unread: true
    },
    {
      id: 'anti-broker-shield',
      title: '🛡️ 5-Report Auto-Block Shield',
      body: 'Agar kisi broker ya fake owner par 5 users report karte hain toh wo Firebase se automatic lock ho jata hai.',
      time: 'Security',
      unread: false
    }
  ];

  const BhumiCloud = {
    async init() {
      if (initialized) return;
      initialized = true;

      this.syncHomeBeforeAfterUI();
      this.updateRoleNavigationUI();
      this.renderAccountView();

      await this.bootstrapFromCloudflareEdge();
    },

    onAuthStateChange(fn) {
      if (typeof fn !== 'function') return;
      authSubscribers.add(fn);
      if (currentUser || !isBootstrapping) {
        try {
          fn(currentUser);
        } catch (err) {}
      }
    },

    notifyAuthSubscribers() {
      writeSessionHint(currentUser);
      this.syncHomeBeforeAfterUI();
      this.updateRoleNavigationUI();
      this.renderAccountView();
      authSubscribers.forEach((cb) => {
        try {
          cb(currentUser);
        } catch (err) {}
      });
    },

    getUser() {
      return currentUser;
    },

    getDb() {
      return db;
    },

    getAuth() {
      return auth;
    },

    isCloudConnected() {
      return cloudReady && Boolean(db);
    },

    isAdminSetupRequired() {
      return adminSetupRequired;
    },

    isEmailServiceReady() {
      return emailServiceReady;
    },

    async sendTransactionalEmail(payload) {
      if (!payload || !payload.to) return { ok: false, error: 'Recipient missing' };
      try {
        const res = await fetch('/api/send-email', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload)
        });
        return await res.json().catch(() => ({ ok: false }));
      } catch (err) {
        return { ok: false, error: 'Network error' };
      }
    },

    getTimeGreeting() {
      const hr = new Date().getHours();
      if (hr < 12) return 'Good morning';
      if (hr < 17) return 'Good afternoon';
      return 'Good evening';
    },

    getInitials(name) {
      const clean = String(name || 'BG').trim();
      const parts = clean.split(/\s+/);
      if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
      return (parts[0][0] + parts[1][0]).toUpperCase();
    },

    /* ========================================================================
       1. PARALLEL CLOUDFLARE EDGE + FIREBASE SDK BOOT
       ======================================================================== */
    async bootstrapFromCloudflareEdge() {
      isBootstrapping = true;
      const statusPill = document.getElementById('cloudConnectionPill');
      if (statusPill) {
        statusPill.textContent = currentUser ? 'Firebase Cloud Live ✓' : 'Syncing Cloud...';
      }

      try {
        const edgePromise = fetch(`/api/bootstrap?t=${Date.now()}`, {
          method: 'GET',
          headers: { Accept: 'application/json' },
          cache: 'no-store'
        });

        const sdkPromise = this.preloadFirebaseSdksInParallel();
        const [res] = await Promise.all([edgePromise, sdkPromise]);

        if (!res.ok) {
          throw new Error(`Edge HTTP ${res.status}`);
        }

        const data = await res.json();
        adminSetupRequired = Boolean(data.adminSetupRequired);
        emailServiceReady = Boolean(data.emailServiceReady);

        if (!data.ok || !data.cloudReady || !data.firebaseConfig) {
          cloudReady = false;
          isBootstrapping = false;
          bootstrapDiagnostic = data.secretPresent
            ? 'FIREBASE_WEB_CONFIG format invalid — paste valid Firebase Web JSON in Secrets.'
            : 'Firebase Cloud sync optional: Add FIREBASE_WEB_CONFIG in Secrets for Google Direct Login & live listings.';
          if (statusPill) statusPill.textContent = 'Local Mode Active';
          this.renderAccountView();
          return;
        }

        await this.activateFirebaseInstances(data.firebaseConfig);
      } catch (err) {
        cloudReady = false;
        isBootstrapping = false;
        bootstrapDiagnostic = `Server connection check (${err && err.message ? err.message : 'Network'}).`;
        if (statusPill) statusPill.textContent = 'Connection Retry';
        this.renderAccountView();
      }
    },

    loadScriptWithRetry(src, retries = 1) {
      return new Promise((resolve, reject) => {
        const existing = document.querySelector(`script[src="${src}"]`);
        if (existing) {
          if (existing.dataset.loaded === '1') {
            resolve();
            return;
          }
          existing.addEventListener('load', () => resolve(), { once: true });
          existing.addEventListener('error', () => reject(new Error(`Failed: ${src}`)), { once: true });
          return;
        }

        const script = document.createElement('script');
        script.src = src;
        script.async = true;
        script.crossOrigin = 'anonymous';
        script.onload = () => {
          script.dataset.loaded = '1';
          resolve();
        };
        script.onerror = () => {
          script.remove();
          if (retries > 0) {
            setTimeout(() => {
              this.loadScriptWithRetry(src, retries - 1).then(resolve).catch(reject);
            }, 350);
          } else {
            reject(new Error(`Script blocked or unreachable: ${src}`));
          }
        };
        document.head.appendChild(script);
      });
    },

    async preloadFirebaseSdksInParallel() {
      await this.loadScriptWithRetry('https://www.gstatic.com/firebasejs/10.12.2/firebase-app-compat.js', 1);
      await Promise.all([
        this.loadScriptWithRetry('https://www.gstatic.com/firebasejs/10.12.2/firebase-auth-compat.js', 1),
        this.loadScriptWithRetry('https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore-compat.js', 1)
      ]);
    },

    async activateFirebaseInstances(cfg) {
      const statusPill = document.getElementById('cloudConnectionPill');
      try {
        if (!window.firebase || typeof window.firebase.initializeApp !== 'function') {
          await this.preloadFirebaseSdksInParallel();
        }

        firebaseApp =
          Array.isArray(window.firebase.apps) && window.firebase.apps.length > 0
            ? window.firebase.app()
            : window.firebase.initializeApp(cfg);

        auth = window.firebase.auth();
        db = window.firebase.firestore();
        cloudReady = true;
        bootstrapDiagnostic = 'Firebase Cloud & Google Auth Connected';

        if (statusPill) statusPill.textContent = 'Firebase Cloud Live ✓';

        auth.getRedirectResult().catch(() => {});

        auth.onAuthStateChanged(async (fbUser) => {
          if (!fbUser) {
            this.detachBlockWatchers();
            currentUser = null;
            isBootstrapping = false;
            this.notifyAuthSubscribers();
            return;
          }
          await this.hydrateVerifiedUserProfile(fbUser);
        });
      } catch (err) {
        cloudReady = false;
        isBootstrapping = false;
        const detail = err && err.message ? err.message : 'SDK Load Error';
        bootstrapDiagnostic = `Firebase SDK load error (${detail}). Re-Connect par tap karein.`;
        if (statusPill) statusPill.textContent = 'Cloud Init Error';
        this.renderAccountView();
      }
    },

    /* ========================================================================
       2. 5-REPORT PERMANENT LOCK WATCHDOG & USER HYDRATION
       ======================================================================== */
    detachBlockWatchers() {
      if (typeof unsubUserBlockWatch === 'function') {
        unsubUserBlockWatch();
        unsubUserBlockWatch = null;
      }
      if (typeof unsubHardBlockWatch === 'function') {
        unsubHardBlockWatch();
        unsubHardBlockWatch = null;
      }
    },

    async enforcePermanentBlockLockout(reasonText = '') {
      this.detachBlockWatchers();
      if (auth) {
        try {
          await auth.signOut();
        } catch (e) {}
      }
      currentUser = null;
      writeSessionHint(null);
      isBootstrapping = false;
      this.notifyAuthSubscribers();

      const msg =
        reasonText ||
        '🚫 5 Verified Users ki Broker/Spam Report ke baad aapka account Firebase se permanently lock kar diya gaya hai.';
      window.BhumiRouter.openSheet(`
        <div style="text-align:center;padding:10px 6px;">
          <div style="width:58px;height:58px;border-radius:50%;background:#FEE2E2;color:#B91C1C;font-size:26px;display:flex;align-items:center;justify-content:center;margin:0 auto 12px;">🚫</div>
          <h3 style="font-size:18px;font-weight:800;color:#991B1B;margin-bottom:6px;">Account Permanently Locked</h3>
          <p style="font-size:12.5px;color:#52665B;line-height:1.5;margin-bottom:16px;">${BhumiSecurity.sanitize(msg)}</p>
          <button type="button" class="bg-cta-green" style="width:100%;height:42px;background:#991B1B;" onclick="BhumiRouter.closeSheet()">Close</button>
        </div>
      `);
    },

    attachRealtimeBlockWatchers(uid) {
      this.detachBlockWatchers();
      if (!db || !uid) return;

      // Watch users/{uid} for banned == true
      unsubUserBlockWatch = db
        .collection('users')
        .doc(uid)
        .onSnapshot(
          (snap) => {
            if (snap.exists && snap.data()?.banned === true) {
              this.enforcePermanentBlockLockout();
            }
          },
          () => {}
        );

      // Watch blocked_accounts/{uid} for blocked == true (5-report threshold)
      unsubHardBlockWatch = db
        .collection('blocked_accounts')
        .doc(uid)
        .onSnapshot(
          (snap) => {
            if (snap.exists && snap.data()?.blocked === true) {
              this.enforcePermanentBlockLockout();
            }
          },
          () => {}
        );
    },

    async hydrateVerifiedUserProfile(fbUser) {
      if (!db || !fbUser) return;

      try {
        const uid = fbUser.uid;
        const userRef = db.collection('users').doc(uid);

        const [userSnap, hardBlockSnap, agentSnap, adminSnap] = await Promise.all([
          userRef.get(),
          db.collection('blocked_accounts').doc(uid).get().catch(() => null),
          db.collection('agents').doc(uid).get().catch(() => null),
          db.collection('master_admins').doc(uid).get().catch(() => null)
        ]);

        let profileData = userSnap && userSnap.exists ? userSnap.data() : null;
        const isHardBlocked = Boolean(
          (profileData && profileData.banned === true) ||
            (hardBlockSnap && hardBlockSnap.exists && hardBlockSnap.data()?.blocked === true)
        );

        // Enforce permanent lock even if user tries re-logging in with Google
        if (isHardBlocked) {
          if (profileData && profileData.banned !== true) {
            try {
              await userRef.update({ banned: true });
            } catch (e) {}
          }
          await this.enforcePermanentBlockLockout();
          return;
        }

        if (!profileData) {
          profileData = {
            uid,
            name: BhumiSecurity.sanitize(fbUser.displayName || 'Bhumi-Go Member'),
            email: BhumiSecurity.sanitize(fbUser.email || ''),
            photoURL: BhumiSecurity.sanitizeUrl(fbUser.photoURL || ''),
            mobile: '',
            role: 'member',
            dpdpConsent: true,
            banned: false,
            sharedOtherPropIds: [],
            viralFeaturedUnlocked: false,
            createdAt: new Date().toISOString()
          };
          await userRef.set(profileData);
          if (emailServiceReady && fbUser.email) {
            this.sendTransactionalEmail({
              type: 'welcome',
              to: fbUser.email,
              name: profileData.name
            }).catch(() => {});
          }
        }

        const isAgent = Boolean(agentSnap && agentSnap.exists && agentSnap.data()?.active === true);
        const isMasterAdmin = Boolean(adminSnap && adminSnap.exists);

        currentUser = {
          ...profileData,
          photoURL: BhumiSecurity.sanitizeUrl(fbUser.photoURL || profileData.photoURL || ''),
          sharedOtherPropIds: Array.isArray(profileData.sharedOtherPropIds)
            ? profileData.sharedOtherPropIds
            : [],
          viralFeaturedUnlocked: Boolean(profileData.viralFeaturedUnlocked),
          isAgent,
          isMasterAdmin
        };

        this.attachRealtimeBlockWatchers(uid);

        // If user already unlocked 5-share reward, ensure any newly posted properties also get Top Featured
        if (currentUser.viralFeaturedUnlocked) {
          this.promoteUserOwnListingsToTopFeatured(uid).catch(() => {});
        }

        isBootstrapping = false;
        this.notifyAuthSubscribers();

        if (typeof pendingPostAuthCallback === 'function') {
          const fn = pendingPostAuthCallback;
          pendingPostAuthCallback = null;
          fn(currentUser);
        }
      } catch (err) {
        isBootstrapping = false;
        this.notifyAuthSubscribers();
        window.BhumiRouter.showToast('Account sync error — please retry');
      }
    },

    /* ========================================================================
       3. VIRAL 5-SHARE REWARD ENGINE (SHARE 5 OTHERS' LISTINGS -> TOP FEATURED)
       ======================================================================== */
    getViralShareProgress() {
      const list =
        currentUser && Array.isArray(currentUser.sharedOtherPropIds)
          ? currentUser.sharedOtherPropIds
          : [];
      return {
        count: list.length,
        target: 5,
        unlocked: Boolean(currentUser && currentUser.viralFeaturedUnlocked) || list.length >= 5,
        sharedIds: list
      };
    },

    async recordOtherListingShare(propId, propOwnerId) {
      if (!currentUser || !db || !propId) return;

      // Sharing your own property does NOT count — must be another owner's property
      if (propOwnerId && propOwnerId === currentUser.uid) {
        window.BhumiRouter.showToast('Doosre owners ki 5 properties share karne par Top Featured unlock hota hai!');
        return;
      }

      const prevList = Array.isArray(currentUser.sharedOtherPropIds)
        ? [...currentUser.sharedOtherPropIds]
        : [];

      if (prevList.includes(propId)) {
        const doneCount = prevList.length;
        window.BhumiRouter.showToast(
          doneCount >= 5
            ? '★ Aapki listing pehle se Top Featured mein live hai!'
            : `Yeh property pehle share ho chuki hai (${doneCount}/5 unique shared)`
        );
        return;
      }

      const nextList = [...prevList, propId];
      const justUnlocked = nextList.length >= 5;

      currentUser.sharedOtherPropIds = nextList;
      if (justUnlocked) {
        currentUser.viralFeaturedUnlocked = true;
      }
      this.notifyAuthSubscribers();

      try {
        await db.collection('users').doc(currentUser.uid).update({
          sharedOtherPropIds: nextList,
          viralFeaturedUnlocked: justUnlocked || Boolean(currentUser.viralFeaturedUnlocked)
        });

        if (justUnlocked) {
          await this.promoteUserOwnListingsToTopFeatured(currentUser.uid);
          window.BhumiRouter.showToast('🎉 5/5 Shares Complete! Aapki apni listing ★ Top Featured mein live ho gayi hai!');
        } else {
          const left = 5 - nextList.length;
          window.BhumiRouter.showToast(`🔥 Share ${nextList.length}/5 Done! ${left} aur share karein -> Top Featured Free!`);
        }
      } catch (err) {}
    },

    async promoteUserOwnListingsToTopFeatured(uid) {
      if (!db || !uid) return;
      try {
        const snap = await db.collection('properties').where('ownerId', '==', uid).get();
        if (snap.empty) return;
        const updates = [];
        snap.forEach((doc) => {
          const d = doc.data() || {};
          if (!d.featuredPinned || !d.viralFeatured) {
            updates.push(
              db.collection('properties').doc(doc.id).update({
                featuredPinned: true,
                viralFeatured: true,
                viralFeaturedAt: new Date().toISOString()
              })
            );
          }
        });
        if (updates.length > 0) {
          await Promise.all(updates);
        }
      } catch (e) {}
    },

    /* ========================================================================
       4. 1-TAP GOOGLE DIRECT LOGIN & UI SYNC
       ======================================================================== */
    async signInWithGoogle(afterLoginCallback = null) {
      if (typeof afterLoginCallback === 'function') {
        pendingPostAuthCallback = afterLoginCallback;
      }

      if (!cloudReady || !auth) {
        await this.bootstrapFromCloudflareEdge();
      }

      if (!cloudReady || !auth) {
        window.BhumiRouter.showToast(bootstrapDiagnostic);
        return;
      }

      const consentCheck = document.getElementById('googleLoginDpdpCheck');
      if (consentCheck && !consentCheck.checked) {
        window.BhumiRouter.showToast('Kripya DPDP Privacy Policy checkbox par tick karein');
        return;
      }

      const provider = new window.firebase.auth.GoogleAuthProvider();
      provider.setCustomParameters({ prompt: 'select_account' });

      try {
        await auth.signInWithPopup(provider);
        window.BhumiRouter.closeSheet();
        window.BhumiRouter.showToast('Google Login Successful ✓');
      } catch (err) {
        if (
          err &&
          (err.code === 'auth/popup-blocked' ||
            err.code === 'auth/operation-not-supported-in-this-environment')
        ) {
          await auth.signInWithRedirect(provider);
        } else if (err && err.code === 'auth/unauthorized-domain') {
          window.BhumiRouter.showToast(
            'Firebase Console > Authentication > Settings > Authorized domains mein bhumi-go.pages.dev add karein'
          );
        } else if (err && err.code !== 'auth/popup-closed-by-user') {
          window.BhumiRouter.showToast(`Login error: ${err.code || 'please retry'}`);
        }
      }
    },

    requireAuthThen(callback) {
      if (currentUser && !currentUser._fromSessionHint) {
        callback(currentUser);
        return;
      }
      if (currentUser && currentUser._fromSessionHint && isBootstrapping) {
        pendingPostAuthCallback = callback;
        window.BhumiRouter.showToast('Verifying session...');
        return;
      }
      this.openGoogleLoginSheet(callback);
    },

    openGoogleLoginSheet(afterLoginCb = null) {
      if (typeof afterLoginCb === 'function') {
        pendingPostAuthCallback = afterLoginCb;
      }

      window.BhumiRouter.openSheet(`
        <div style="text-align: center; padding: 6px 4px 10px;">
          <div style="width: 56px; height: 56px; border-radius: 16px; background: #EBF3EE; color: #1B5E3A; display: flex; align-items: center; justify-content: center; margin: 0 auto 12px;">
            <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2">
              <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
            </svg>
          </div>

          <h3 style="font-size: 18.5px; font-weight: 800; color: #13221B; margin-bottom: 5px;">
            Continue with Google
          </h3>
          <p style="font-size: 12.5px; color: #52665B; max-width: 320px; margin: 0 auto 14px; line-height: 1.45;">
            100% Verified Google Direct Login. Ek hi account se aap ghar khoj bhi sakte hain aur apni property free mein post bhi kar sakte hain.
          </p>

          <label for="googleLoginDpdpCheck" style="display: flex; align-items: flex-start; gap: 8px; text-align: left; background: #F4F7F5; border: 1px solid var(--border-subtle); border-radius: 12px; padding: 10px 12px; margin-bottom: 14px; cursor: pointer;">
            <input type="checkbox" id="googleLoginDpdpCheck" checked style="width: 16px; height: 16px; margin-top: 2px; accent-color: #1B5E3A;" />
            <span style="font-size: 11px; color: #52665B; line-height: 1.38;">
              Main Bhumi-Go ki Privacy Policy (DPDP Act) se sahmat hoon. Mera data Firebase encrypted rules mein surakshit rahega.
            </span>
          </label>

          <button type="button" onclick="BhumiCloud.signInWithGoogle()" style="width: 100%; height: 46px; border-radius: 9999px; background: #1B5E3A; color: #FFFFFF; font-size: 14px; font-weight: 800; display: flex; align-items: center; justify-content: center; gap: 10px; box-shadow: 0 6px 18px rgba(27, 94, 58, 0.25);">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="#FFFFFF">
              <path d="M21.35 11.1h-9.17v2.73h6.51c-.33 3.81-3.5 5.44-6.5 5.44C8.36 19.27 5 16.25 5 12c0-4.1 3.2-7.27 7.2-7.27 3.09 0 4.9 1.97 4.9 1.97L19 4.72S16.56 2 12.1 2C6.42 2 2.03 6.8 2.03 12c0 5.05 4.13 10 10.22 10 5.35 0 9.25-3.67 9.25-9.09 0-1.15-.15-1.81-.15-1.81z" />
            </svg>
            <span>Sign in with Google (1-Tap)</span>
          </button>
        </div>
      `);
    },

    syncHomeBeforeAfterUI() {
      const isLoggedIn = Boolean(currentUser);
      document.documentElement.classList.toggle('bg-has-session', isLoggedIn);

      const guestHeader = document.getElementById('homeGuestHeader');
      const userHeader = document.getElementById('homeUserHeader');
      const filterSq = document.getElementById('homeAfterFilterSquare');
      const promoBefore = document.getElementById('homePromoBefore');
      const promoAfter = document.getElementById('homePromoAfter');

      if (guestHeader) guestHeader.classList.toggle('hidden', isLoggedIn);
      if (userHeader) userHeader.classList.toggle('hidden', !isLoggedIn);
      if (filterSq) filterSq.classList.toggle('hidden', !isLoggedIn);
      if (promoBefore) promoBefore.classList.toggle('hidden', isLoggedIn);
      if (promoAfter) promoAfter.classList.toggle('hidden', !isLoggedIn);

      if (isLoggedIn) {
        const greetEl = document.getElementById('homeGreetingTime');
        const nameEl = document.getElementById('homeUserDisplayName');
        const avatarEl = document.getElementById('homeUserAvatar');

        if (greetEl) greetEl.textContent = this.getTimeGreeting();
        if (nameEl) nameEl.textContent = currentUser.name;
        if (avatarEl) {
          if (currentUser.photoURL) {
            avatarEl.innerHTML = `<img src="${currentUser.photoURL}" alt="" />`;
          } else {
            avatarEl.textContent = this.getInitials(currentUser.name);
          }
        }
      }
    },

    previewModeToggle(mode) {
      previewMode = mode;
      const rentBtn = document.getElementById('modePillRent');
      const buyBtn = document.getElementById('modePillBuy');
      if (rentBtn) rentBtn.classList.toggle('active', mode === 'rent');
      if (buyBtn) buyBtn.classList.toggle('active', mode === 'buy');
      window.BhumiRouter.showToast(mode === 'rent' ? 'Showing Rental Properties' : 'Showing Properties For Sale');
    },

    openNotificationsSheet() {
      const dot = document.getElementById('homeNotifUnreadDot');
      if (dot) dot.classList.add('hidden');

      const itemsHTML = SYSTEM_NOTIFICATIONS.map(
        (n) => `
        <div style="padding: 12px; border-radius: 14px; background: ${n.unread ? '#EBF3EE' : '#F4F7F5'}; border: 1px solid var(--border-subtle); margin-bottom: 9px;">
          <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 3px;">
            <strong style="font-size: 13px; color: #13221B;">${BhumiSecurity.sanitize(n.title)}</strong>
            <span style="font-size: 10px; color: #7F9287;">${n.time}</span>
          </div>
          <p style="font-size: 12px; color: #52665B; line-height: 1.4;">${BhumiSecurity.sanitize(n.body)}</p>
        </div>
      `
      ).join('');

      window.BhumiRouter.openSheet(`
        <h3 style="font-size: 17px; font-weight: 800; margin-bottom: 12px;">Notifications</h3>
        ${itemsHTML}
      `);
    },

    async updateMyMobileNumber(newMobile) {
      if (!currentUser || !db) return false;
      const clean = String(newMobile || '').replace(/\D/g, '');
      if (!/^[6-9]\d{9}$/.test(clean)) {
        window.BhumiRouter.showToast('Sahi 10-digit Indian mobile number daalein');
        return false;
      }

      if (!BhumiSecurity.checkRateLimit('update_mobile', 4, 30000)) {
        window.BhumiRouter.showToast('Thoda ruk kar try karein');
        return false;
      }

      try {
        await db.collection('users').doc(currentUser.uid).update({ mobile: clean });
        currentUser.mobile = clean;
        this.notifyAuthSubscribers();
        window.BhumiRouter.showToast('Mobile Number Saved in Firestore ✓');
        return true;
      } catch (e) {
        window.BhumiRouter.showToast('Number update failed');
        return false;
      }
    },

    async signOut() {
      this.detachBlockWatchers();
      if (auth) {
        await auth.signOut();
      }
      currentUser = null;
      writeSessionHint(null);
      this.notifyAuthSubscribers();
      window.BhumiRouter.navigateTab('home');
      window.BhumiRouter.showToast('Signed Out Safely');
    },

    updateRoleNavigationUI() {
      const sideAgent = document.getElementById('sidebarAgentBtn');
      const sideAdmin = document.getElementById('sidebarAdminBtn');
      const mobLbl = document.getElementById('mobileListingsNavLabel');

      if (sideAgent) sideAgent.classList.toggle('hidden', !(currentUser && currentUser.isAgent));
      if (sideAdmin) sideAdmin.classList.toggle('hidden', !(currentUser && currentUser.isMasterAdmin));
      if (mobLbl) mobLbl.textContent = currentUser ? 'My Listings' : 'Saved';
    },

    renderAccountView() {
      const mount = document.getElementById('profileViewMount');
      if (!mount) return;

      if (isBootstrapping && !currentUser) {
        mount.innerHTML = `
          <div style="max-width: 620px; display: flex; flex-direction: column; gap: 12px;">
            <div class="skeleton-shimmer" style="height: 88px; border-radius: 20px;"></div>
            <div class="skeleton-shimmer" style="height: 110px; border-radius: 18px;"></div>
          </div>
        `;
        return;
      }

      if (!cloudReady && !currentUser) {
        mount.innerHTML = `
          <div class="bg-empty-box" style="max-width: 560px; text-align: left;">
            <span class="bg-zero-pill" style="display:inline-block;margin-bottom:8px;">Bhumi-Go Account &amp; Security</span>
            <h3 style="font-size: 18px; font-weight: 800; margin-bottom: 6px;">Explore Mode &amp; Master Admin</h3>
            <p style="font-size: 12.5px; color: #52665B; line-height: 1.5; margin-bottom: 14px;">
              ${BhumiSecurity.sanitize(bootstrapDiagnostic)}
            </p>
            <div style="display:flex;flex-direction:column;gap:10px;">
              <button type="button" onclick="BhumiRouter.openOverlay('admin')" style="width: 100%; height: 46px; border-radius: 14px; background: #13221B; color: #4ADE80; font-size: 13.5px; font-weight: 800;">
                🔐 Master Admin Security Gate →
              </button>
              <button type="button" class="bg-cta-green" style="width: 100%; height: 42px;" onclick="BhumiCloud.bootstrapFromCloudflareEdge()">
                🔄 Sync Firebase Cloud
              </button>
            </div>
          </div>
        `;
        return;
      }

      if (!currentUser) {
        mount.innerHTML = `
          <div class="bg-empty-box">
            <div class="bg-empty-icon">BG</div>
            <h3 style="font-size: 18px; font-weight: 800; margin-bottom: 6px;">Welcome to Bhumi-Go</h3>
            <p style="font-size: 12.5px; color: #52665B; margin-bottom: 16px; line-height: 1.45;">
              Tenant, Buyer, Landlord, Field Agent ya Master Admin — apne Google account se 1-tap login karein.
            </p>
            <div style="display:flex;flex-direction:column;gap:10px;">
              <button type="button" class="bg-cta-green" style="width: 100%; height: 44px; font-size: 13.5px;" onclick="BhumiCloud.signInWithGoogle()">
                Continue with Google →
              </button>
              <button type="button" onclick="BhumiRouter.openOverlay('admin')" style="width: 100%; height: 44px; border-radius: 14px; background: #13221B; color: #4ADE80; font-size: 13px; font-weight: 800;">
                🔐 Master Admin Security Gate →
              </button>
            </div>
          </div>
        `;
        return;
      }

      const s = BhumiSecurity.sanitize;
      const initials = this.getInitials(currentUser.name);
      const shareProg = this.getViralShareProgress();

      mount.innerHTML = `
        <div style="max-width: 640px;">
          <div style="background: linear-gradient(135deg, #1B5E3A 0%, #13452A 100%); color: #FFFFFF; border-radius: 20px; padding: 18px; display: flex; align-items: center; gap: 14px; margin-bottom: 14px; box-shadow: var(--shadow-card);">
            ${
              currentUser.photoURL
                ? `<img src="${currentUser.photoURL}" alt="" style="width: 54px; height: 54px; border-radius: 50%; border: 2px solid #FFFFFF; object-fit: cover;" />`
                : `<div style="width: 54px; height: 54px; border-radius: 50%; background: rgba(255,255,255,0.2); display: flex; align-items: center; justify-content: center; font-size: 18px; font-weight: 800;">${initials}</div>`
            }
            <div style="min-width: 0; flex: 1;">
              <h3 style="font-size: 17px; font-weight: 800;">${s(currentUser.name)}</h3>
              <p style="font-size: 12px; opacity: 0.9;">${s(currentUser.email)}</p>
              <span style="display: inline-block; margin-top: 6px; font-size: 10px; font-weight: 800; background: rgba(255,255,255,0.18); padding: 3px 9px; border-radius: 9999px;">
                ✓ Google Verified • 5-Report Shield Active
              </span>
            </div>
          </div>

          <div style="background: #EBF3EE; border: 1.5px solid #BFE0CE; border-radius: 18px; padding: 14px 15px; margin-bottom: 13px;">
            <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:4px;">
              <strong style="font-size: 13.5px; color: #13221B;">★ Viral Top Featured Reward</strong>
              <span class="bg-zero-pill">${shareProg.unlocked ? '✓ UNLOCKED' : `${Math.min(5, shareProg.count)} / 5 Shared`}</span>
            </div>
            <p style="font-size: 12px; color: #52665B; line-height: 1.4;">
              ${
                shareProg.unlocked
                  ? 'Badhai ho! Aapki apni active listings ab Home Screen ke ★ Top Featured mein dikh rahi hain.'
                  : 'Doosre owners ki 5 listings WhatsApp par share karein aur apni property ko Home Screen ke ★ Top Featured mein bilkul free lagayein!'
              }
            </p>
          </div>

          <div style="background: #FFFFFF; border: 1px solid var(--border-subtle); border-radius: 18px; padding: 15px; margin-bottom: 13px; box-shadow: var(--shadow-sm);">
            <div style="font-size: 13.5px; font-weight: 800; margin-bottom: 4px;">Direct Call &amp; WhatsApp Number</div>
            <p style="font-size: 11.5px; color: #52665B; margin-bottom: 10px;">
              Property post karne ya owners se call/WhatsApp par baat karne ke liye apna 10-digit mobile number save karein:
            </p>
            <div style="display: flex; gap: 8px;">
              <input type="tel" id="profileMobileInput" value="${s(currentUser.mobile || '')}" placeholder="10-digit Mobile Number" maxlength="10" inputmode="numeric" style="flex: 1; height: 42px; background: #F4F7F5; border: 1.5px solid var(--border-pill); border-radius: 12px; padding: 0 12px; font-weight: 700;" />
              <button type="button" onclick="BhumiCloud.updateMyMobileNumber(document.getElementById('profileMobileInput').value)" style="height: 42px; padding: 0 18px; border-radius: 9999px; background: #1B5E3A; color: #FFFFFF; font-size: 12.5px; font-weight: 800;">
                Save
              </button>
            </div>
          </div>

          ${
            currentUser.isAgent
              ? `<button type="button" onclick="BhumiRouter.openOverlay('agent')" style="width: 100%; height: 46px; border-radius: 14px; background: #EBF3EE; border: 1.5px solid #1B5E3A; color: #1B5E3A; font-size: 13.5px; font-weight: 800; margin-bottom: 10px;">
                  🛡️ Open Field Agent / Moderator Panel →
                </button>`
              : ''
          }

          <button type="button" onclick="BhumiRouter.openOverlay('admin')" style="width: 100%; height: 46px; border-radius: 14px; background: #13221B; color: #4ADE80; font-size: 13.5px; font-weight: 800; margin-bottom: 12px;">
            🔐 Master Admin Security Gate →
          </button>

          <button type="button" onclick="BhumiCloud.signOut()" style="width: 100%; height: 42px; border-radius: 9999px; background: #FEF2F2; border: 1px solid #FECACA; color: #DC2626; font-size: 13px; font-weight: 800;">
            Sign Out Account
          </button>
        </div>
      `;
    }
  };

  window.BhumiCloud = BhumiCloud;

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => BhumiCloud.init());
  } else {
    BhumiCloud.init();
  }
})(window);
