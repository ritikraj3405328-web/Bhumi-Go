/**
 * ============================================================================
 * BHUMI-GO BATCH 2 AUTHENTICATION & AFTER-LOGIN ENGINE
 * - Instant Name + 10-Digit Mobile Number Registration & Login
 * - Security: Indian Mobile Validation, Rate Limiter, Math CAPTCHA & DPDP Consent
 * - 60fps State Morph between "Before Login" & "After Login" Screens
 * - Notification Bell Center & Dynamic Greeting ("Good morning, [Name]")
 * ============================================================================
 */

(function (window) {
  'use strict';

  const STORAGE_KEY_USER = 'bhumigo_user_session_v1';
  const STORAGE_KEY_NOTIFS = 'bhumigo_notifications_v1';

  const DEFAULT_NOTIFICATIONS = [
    {
      id: 'N-1',
      title: 'Welcome to Bhumi-Go! 🏡',
      message: 'Aapka account active hai. Ab aap 0% brokerage par ghar khoj sakte hain ya free mein property post kar sakte hain.',
      time: 'Just now',
      unread: true
    },
    {
      id: 'N-2',
      title: 'Direct Owner Listings Verified',
      message: 'Boring Road, Kankarbagh aur Rajendra Nagar mein 6 nayi Direct Owner properties live hui hain.',
      time: '1 hour ago',
      unread: true
    },
    {
      id: 'N-3',
      title: 'Free QR TO-LET Poster Ready',
      message: 'Apni property post karne ke baad gate par lagane ke liye QR poster download karein.',
      time: 'Today',
      unread: false
    }
  ];

  let currentUser = null;
  let activeCaptcha = null;
  let selectedRole = 'both';
  let ownerSubTab = 'mylistings';
  let notifications = [];

  const BhumiAuth = {
    init() {
      this.loadSession();
      this.loadNotifications();
      this.hookIntoBatch1();
      this.syncUIState();
    },

    loadSession() {
      try {
        const raw = localStorage.getItem(STORAGE_KEY_USER);
        if (raw) {
          const parsed = JSON.parse(raw);
          if (parsed && parsed.name && parsed.mobile) {
            currentUser = parsed;
          }
        }
      } catch (e) {
        currentUser = null;
      }
    },

    loadNotifications() {
      try {
        const raw = localStorage.getItem(STORAGE_KEY_NOTIFS);
        notifications = raw ? JSON.parse(raw) : [...DEFAULT_NOTIFICATIONS];
      } catch (e) {
        notifications = [...DEFAULT_NOTIFICATIONS];
      }
    },

    saveNotifications() {
      try {
        localStorage.setItem(STORAGE_KEY_NOTIFS, JSON.stringify(notifications));
      } catch (e) {}
      this.updateNotifDot();
    },

    /**
     * Bridges Batch 1 triggers cleanly to Batch 2 Auth & After-Login views
     */
    hookIntoBatch1() {
      if (!window.BhumiApp) return;

      // Override Batch 1 auth placeholder with real Batch 2 modal
      window.BhumiApp.openAuthPrompt = () => {
        this.openAuthModal();
      };

      // Sync sort label across both Before and After bars
      const origCycleSort = window.BhumiApp.cycleSort.bind(window.BhumiApp);
      window.BhumiApp.cycleSort = () => {
        origCycleSort();
        const mainLbl = document.getElementById('sortBtnLabel');
        document.querySelectorAll('.after-sort-label').forEach((el) => {
          if (mainLbl) el.textContent = mainLbl.textContent;
        });
      };

      // When user switches to 'saved' tab while logged in, respect My Listings / Saved sub-tab
      const origSwitchTab = window.BhumiApp.switchTab.bind(window.BhumiApp);
      window.BhumiApp.switchTab = (tabName) => {
        origSwitchTab(tabName);
        if (tabName === 'saved' && currentUser) {
          this.renderAfterSavedOrListings();
        }
        if (tabName === 'profile') {
          this.renderProfileTab();
        }
      };
    },

    /**
     * Returns Dynamic Time-of-Day Greeting
     */
    getTimeGreeting() {
      const hour = new Date().getHours();
      if (hour < 12) return 'Good morning';
      if (hour < 17) return 'Good afternoon';
      return 'Good evening';
    },

    getInitials(name) {
      const clean = (name || 'BG').trim();
      const parts = clean.split(/\s+/);
      if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
      return (parts[0][0] + parts[1][0]).toUpperCase();
    },

    maskMobile(mobile) {
      if (!mobile || mobile.length < 10) return mobile;
      return `${mobile.slice(0, 2)}XXXX${mobile.slice(6)}`;
    },

    /**
     * Core 60fps State Switcher: Toggles Between "Before Login" and "After Login"
     */
    syncUIState() {
      const isLoggedIn = Boolean(currentUser);

      // 1. Headers
      const guestHeader = document.getElementById('topBrandBarGuest');
      const userHeader = document.getElementById('topBrandBarUser');
      if (guestHeader) guestHeader.classList.toggle('hidden', isLoggedIn);
      if (userHeader) userHeader.classList.toggle('hidden', !isLoggedIn);

      if (isLoggedIn) {
        const greetEl = document.getElementById('headerGreetingTime');
        const nameEl = document.getElementById('headerUserName');
        const avatarEl = document.getElementById('headerUserAvatar');
        if (greetEl) greetEl.textContent = this.getTimeGreeting();
        if (nameEl) nameEl.textContent = currentUser.name;
        if (avatarEl) avatarEl.textContent = this.getInitials(currentUser.name);
      }

      // 2. Search Bar + Dark Green Filter Square
      const searchFlex = document.querySelector('.search-row-flex');
      const searchInput = document.getElementById('homeSearchInput');
      const greenFilterBtn = document.getElementById('afterGreenFilterBtn');
      if (searchFlex) searchFlex.classList.toggle('after-mode', isLoggedIn);
      if (greenFilterBtn) greenFilterBtn.classList.toggle('hidden', !isLoggedIn);
      if (searchInput) {
        searchInput.placeholder = isLoggedIn
          ? 'Search location, property type, or ID'
          : 'Search city, neighborhood, or listing ID';
      }

      // 3. Action Pills & Promo Banners (Before vs After Screenshot Layouts)
      const pillsBefore = document.getElementById('actionPillsBefore');
      const pillsAfter = document.getElementById('actionPillsAfter');
      const bannerBefore = document.getElementById('promoBannerBefore');
      const bannerAfter = document.getElementById('promoBannerAfter');

      if (pillsBefore) pillsBefore.classList.toggle('hidden', isLoggedIn);
      if (pillsAfter) pillsAfter.classList.toggle('hidden', !isLoggedIn);
      if (bannerBefore) bannerBefore.classList.toggle('hidden', isLoggedIn);
      if (bannerAfter) bannerAfter.classList.toggle('hidden', !isLoggedIn);

      // 4. Featured Section Header ("★ Featured Listings ->" vs "Featured Properties | See All")
      const starIcon = document.getElementById('featuredStarIcon');
      const featHeading = document.getElementById('featuredSectionHeading');
      const rightAction = document.getElementById('featuredRightAction');

      if (starIcon) starIcon.classList.toggle('hidden', isLoggedIn);
      if (featHeading) {
        featHeading.textContent = isLoggedIn ? 'Featured Properties' : 'Featured Listings';
      }
      if (rightAction) {
        if (isLoggedIn) {
          rightAction.className = 'see-all-green-link';
          rightAction.innerHTML = 'See All';
        } else {
          rightAction.className = 'section-arrow-btn';
          rightAction.innerHTML = `
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
              <line x1="5" y1="12" x2="19" y2="12"></line>
              <polyline points="12 5 19 12 12 19"></polyline>
            </svg>
          `;
        }
      }

      // 5. Bottom Nav 2nd Tab ("Saved" in Before Mode -> "My Listings" in After Mode)
      const navLabel = document.getElementById('navLabelSavedOrListings');
      const navIcon = document.getElementById('navIconSavedOrListings');
      const subSwitch = document.getElementById('afterSavedListingsSwitch');
      const subTitle = document.getElementById('savedOrListingsTitle');

      if (isLoggedIn) {
        if (navLabel) navLabel.textContent = 'My Listings';
        if (navIcon) {
          navIcon.innerHTML = `
            <svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path>
              <polyline points="14 2 14 8 20 8"></polyline>
              <line x1="16" y1="13" x2="8" y2="13"></line>
              <line x1="16" y1="17" x2="8" y2="17"></line>
            </svg>
          `;
        }
        if (subSwitch) subSwitch.classList.remove('hidden');
        if (subTitle) subTitle.textContent = 'My Listings & Saved';
      } else {
        if (navLabel) navLabel.textContent = 'Saved';
        if (navIcon) {
          navIcon.innerHTML = `
            <svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"></path>
            </svg>
            <span class="nav-dot-badge hidden" id="savedNavBadge">0</span>
          `;
          if (window.BhumiApp) window.BhumiApp.updateSavedBadges();
        }
        if (subSwitch) subSwitch.classList.add('hidden');
        if (subTitle) subTitle.textContent = 'Saved Properties';
      }

      this.updateNotifDot();
      this.renderProfileTab();
      this.renderMessagesTab();
    },

    updateNotifDot() {
      const dot = document.getElementById('notifUnreadDot');
      if (!dot) return;
      const hasUnread = notifications.some((n) => n.unread);
      dot.classList.toggle('hidden', !hasUnread);
    },

    /**
     * Opens 60fps Name + Mobile Number Login/Signup Sheet
     */
    openAuthModal() {
      activeCaptcha = window.BhumiSecurity.generateMathCaptcha();
      selectedRole = 'both';

      const html = `
        <div class="auth-sheet-header">
          <div class="auth-shield-badge">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
              <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"></path>
            </svg>
          </div>
          <div>
            <h3 class="auth-sheet-title">Quick Login / Register</h3>
            <p class="auth-sheet-sub">Sirf Naam aur Mobile Number daalein — 100% Free</p>
          </div>
        </div>

        <div id="authErrorBox" class="auth-error-banner hidden"></div>

        <form id="bhumiAuthForm" onsubmit="BhumiAuth.handleAuthSubmit(event)" novalidate>
          <div class="auth-form-group">
            <label class="auth-field-label" for="authFullName">Aapka Poora Naam (Full Name)</label>
            <div class="auth-input-box">
              <input
                type="text"
                id="authFullName"
                class="auth-text-input"
                placeholder="e.g. Ritik Raj"
                maxlength="45"
                required
              />
            </div>
          </div>

          <div class="auth-form-group">
            <label class="auth-field-label" for="authMobileNumber">10-Digit Mobile Number</label>
            <div class="auth-input-box">
              <span class="country-prefix-tag">+91</span>
              <input
                type="tel"
                id="authMobileNumber"
                class="auth-text-input"
                placeholder="98350XXXXX"
                inputmode="numeric"
                maxlength="10"
                required
              />
            </div>
          </div>

          <div class="auth-form-group">
            <label class="auth-field-label">Aapka Purpose (Ek hi account mein dono suvidha)</label>
            <div class="role-choice-row">
              <button type="button" class="role-chip-btn active" data-role="both" onclick="BhumiAuth.selectRoleChip('both', this)">
                Both (All-in-1)
              </button>
              <button type="button" class="role-chip-btn" data-role="seeker" onclick="BhumiAuth.selectRoleChip('seeker', this)">
                Rent / Buy
              </button>
              <button type="button" class="role-chip-btn" data-role="owner" onclick="BhumiAuth.selectRoleChip('owner', this)">
                Landlord / Owner
              </button>
            </div>
          </div>

          <div class="auth-form-group">
            <label class="auth-field-label" for="authCaptchaInput">Security Check (Bot Protection)</label>
            <div class="captcha-security-row">
              <div class="captcha-question-pill" id="captchaQuestionText">${activeCaptcha.question}</div>
              <div class="auth-input-box" style="flex:1;">
                <input
                  type="number"
                  id="authCaptchaInput"
                  class="auth-text-input"
                  placeholder="Answer likhein"
                  inputmode="numeric"
                  required
                />
              </div>
            </div>
          </div>

          <label class="dpdp-consent-row" for="dpdpConsentCheck">
            <input type="checkbox" id="dpdpConsentCheck" checked />
            <span class="dpdp-consent-text">
              Main Bhumi-Go ki Privacy Policy (DPDP Act) se sahmat hoon. Mera number bina meri permission ke public spam ke liye share nahi hoga.
            </span>
          </label>

          <button type="submit" class="promo-cta-btn full-w">
            Continue to Bhumi-Go →
          </button>
        </form>
      `;

      window.BhumiApp.openBottomSheet(html);
    },

    selectRoleChip(role, btnEl) {
      selectedRole = role;
      document.querySelectorAll('.role-chip-btn').forEach((btn) => btn.classList.remove('active'));
      if (btnEl) btnEl.classList.add('active');
    },

    showAuthError(msg) {
      const errBox = document.getElementById('authErrorBox');
      if (!errBox) return;
      errBox.textContent = msg;
      errBox.classList.remove('hidden');
    },

    handleAuthSubmit(e) {
      e.preventDefault();

      // 1. Rate-limit login attempts (Video 2 security check)
      if (!window.BhumiSecurity.checkRateLimit('auth_submit', 5, 20000)) {
        this.showAuthError('Bahut zyada attempts. Kripya 20 second baad try karein.');
        return;
      }

      const rawName = document.getElementById('authFullName')?.value || '';
      const rawMobile = (document.getElementById('authMobileNumber')?.value || '').replace(/\D/g, '');
      const captchaAns = (document.getElementById('authCaptchaInput')?.value || '').trim();
      const consentChecked = document.getElementById('dpdpConsentCheck')?.checked;

      const cleanName = window.BhumiSecurity.sanitize(rawName);

      // 2. Strict Field Validations
      if (cleanName.length < 2) {
        this.showAuthError('Kripya apna sahi naam darj karein (kam se kam 2 akshar).');
        return;
      }

      if (!/^[6-9]\d{9}$/.test(rawMobile)) {
        this.showAuthError('Kripya sahi 10-digit Indian mobile number daalein (6, 7, 8 ya 9 se shuru).');
        return;
      }

      if (!activeCaptcha || captchaAns !== activeCaptcha.answer) {
        this.showAuthError('Security math answer galat hai. Dobara check karein.');
        activeCaptcha = window.BhumiSecurity.generateMathCaptcha();
        const qEl = document.getElementById('captchaQuestionText');
        if (qEl) qEl.textContent = activeCaptcha.question;
        return;
      }

      if (!consentChecked) {
        this.showAuthError('Aage badhne ke liye DPDP privacy consent checkbox par tick karein.');
        return;
      }

      // 3. Create Session Object (Firebase UID format ready for Batch 18 sync)
      currentUser = {
        uid: `bg_usr_${rawMobile}`,
        name: cleanName,
        mobile: rawMobile,
        maskedMobile: this.maskMobile(rawMobile),
        role: selectedRole,
        joinedAt: new Date().toISOString()
      };

      try {
        localStorage.setItem(STORAGE_KEY_USER, JSON.stringify(currentUser));
      } catch (err) {}

      window.BhumiApp.closeBottomSheet();
      this.syncUIState();
      window.BhumiApp.showToast(`Welcome, ${currentUser.name}!`);
    },

    /**
     * Opens Notification Bell Drawer
     */
    openNotifications() {
      const listHTML = notifications
        .map(
          (n) => `
          <div class="notif-item-card ${n.unread ? 'unread' : ''}">
            <div class="notif-icon-dot">BG</div>
            <div class="notif-item-body">
              <h4>${window.BhumiSecurity.sanitize(n.title)}</h4>
              <p>${window.BhumiSecurity.sanitize(n.message)}</p>
              <span class="notif-time-stamp">${n.time}</span>
            </div>
          </div>
        `
        )
        .join('');

      window.BhumiApp.openBottomSheet(`
        <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:12px;">
          <h3 style="font-size:16.5px;font-weight:800;">Notifications</h3>
          <button type="button" class="see-all-green-link" onclick="BhumiAuth.markAllNotificationsRead()">Mark all read</button>
        </div>
        ${listHTML}
      `);
    },

    markAllNotificationsRead() {
      notifications = notifications.map((n) => ({ ...n, unread: false }));
      this.saveNotifications();
      this.openNotifications();
      window.BhumiApp.showToast('All notifications marked read');
    },

    switchOwnerSubTab(sub, btnEl) {
      ownerSubTab = sub;
      document.querySelectorAll('.segment-btn').forEach((b) => b.classList.remove('active'));
      if (btnEl) btnEl.classList.add('active');
      this.renderAfterSavedOrListings();
    },

    renderAfterSavedOrListings() {
      const container = document.getElementById('savedListingsContainer');
      const badge = document.getElementById('savedTotalBadge');
      if (!container) return;

      if (ownerSubTab === 'saved') {
        window.BhumiApp.renderSavedView();
        return;
      }

      if (badge) badge.textContent = '0 Active';
      container.innerHTML = `
        <div class="empty-state-card">
          <div class="empty-icon-circle">+</div>
          <h3>No Properties Listed Yet</h3>
          <p>Apna room, flat, makan, dukan ya plot free mein list karein aur seedha tenants/buyers se calls paayein.</p>
          <button type="button" class="promo-cta-btn" onclick="BhumiApp.handlePlusClick()">+ Post Your First Property</button>
        </div>
      `;
    },

    renderMessagesTab() {
      const box = document.getElementById('messagesViewBody');
      if (!box) return;

      if (!currentUser) return;

      box.innerHTML = `
        <div class="empty-state-card">
          <div class="empty-icon-circle">💬</div>
          <h3>No Inquiries Yet, ${window.BhumiSecurity.sanitize(currentUser.name)}</h3>
          <p>Jab aap kisi property par message bhejenge ya koi tenant aapki property par contact karega, toh saari chats yahan dikhengi.</p>
          <button type="button" class="promo-cta-btn" onclick="BhumiApp.switchTab('home')">Browse Properties</button>
        </div>
      `;
    },

    renderProfileTab() {
      const container = document.getElementById('profileViewContainer');
      const badge = document.getElementById('profileStatusBadge');
      if (!container) return;

      if (!currentUser) {
        if (badge) badge.textContent = 'Guest Mode';
        container.innerHTML = `
          <div class="profile-guest-card">
            <div class="guest-avatar-circle">BG</div>
            <h3>Welcome to Bhumi-Go</h3>
            <p>Tenant, Buyer ya Landlord banne ke liye sirf apna Naam aur Mobile Number daalein.</p>
            <button type="button" class="promo-cta-btn full-w" onclick="BhumiAuth.openAuthModal()">
              Continue with Name &amp; Mobile
            </button>
          </div>
        `;
        return;
      }

      const savedCount = JSON.parse(localStorage.getItem('bhumigo_saved_ids') || '[]').length;
      if (badge) badge.textContent = 'Verified Member';

      container.innerHTML = `
        <div class="logged-profile-hero">
          <div class="hero-avatar-lg">${this.getInitials(currentUser.name)}</div>
          <div class="hero-user-info">
            <h3>${window.BhumiSecurity.sanitize(currentUser.name)}</h3>
            <p>+91 ${currentUser.mobile}</p>
            <span class="hero-verified-chip">✓ Direct Owner &amp; Seeker Enabled</span>
          </div>
        </div>

        <div class="profile-stats-grid">
          <div class="p-stat-card" onclick="BhumiApp.switchTab('saved')">
            <div class="p-stat-num">0</div>
            <div class="p-stat-lbl">My Listings</div>
          </div>
          <div class="p-stat-card" onclick="BhumiAuth.openSavedFromProfile()">
            <div class="p-stat-num">${savedCount}</div>
            <div class="p-stat-lbl">Saved ♥</div>
          </div>
          <div class="p-stat-card" onclick="BhumiApp.switchTab('more')">
            <div class="p-stat-num">8+</div>
            <div class="p-stat-lbl">Free Tools</div>
          </div>
        </div>

        <div class="profile-menu-list">
          <button type="button" class="profile-menu-item" onclick="BhumiApp.handlePlusClick()">
            <span>+ Post New Property (Free)</span>
            <span>→</span>
          </button>
          <button type="button" class="profile-menu-item" onclick="BhumiAuth.openSavedFromProfile()">
            <span>My Saved Favorites (${savedCount})</span>
            <span>→</span>
          </button>
          <button type="button" class="profile-menu-item" onclick="BhumiApp.switchTab('more')">
            <span>Rent Agreement, QR Poster &amp; Unit Converter</span>
            <span>→</span>
          </button>
        </div>

        <button type="button" class="logout-danger-btn" onclick="BhumiAuth.logout()">
          Logout Account
        </button>
      `;
    },

    openSavedFromProfile() {
      window.BhumiApp.switchTab('saved');
      const savedBtn = document.querySelector('.segment-btn[data-sub="saved"]');
      if (savedBtn) this.switchOwnerSubTab('saved', savedBtn);
    },

    logout() {
      currentUser = null;
      try {
        localStorage.removeItem(STORAGE_KEY_USER);
      } catch (e) {}
      this.syncUIState();
      window.BhumiApp.switchTab('home');
      window.BhumiApp.showToast('Logged out — Switched to Guest View');
    },

    getCurrentUser() {
      return currentUser;
    }
  };

  window.BhumiAuth = BhumiAuth;
  document.addEventListener('DOMContentLoaded', () => BhumiAuth.init());
})(window);
