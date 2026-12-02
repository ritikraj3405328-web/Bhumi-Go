/**
 * ============================================================================
 * BHUMI-GO SINGLE CENTRAL 60FPS ROUTER (BATCH 2 v3.0 — UNCUT)
 * - Unified State Stack eliminating all White-Screen Back-Button Bugs
 * - Immediate readyState Boot (Fixes mobile 5G DOMContentLoaded race condition)
 * - Hardware Back Button + Browser Back + Escape Key + Left-Edge Swipe-Back
 * - 60fps GPU-Accelerated Transitions (requestAnimationFrame + translate3d)
 * - Clean A4 Print / PDF Document Engine (Fixes Android Chrome White Print Bug)
 * ============================================================================
 */

(function (window) {
  'use strict';

  const VALID_TABS = ['home', 'listings', 'messages', 'profile', 'more'];
  const VALID_OVERLAYS = ['detail', 'wizard', 'compare', 'chat', 'tool', 'agent', 'admin'];

  const routerState = {
    activeTab: 'home',
    overlayStack: [],
    sheetOpen: false
  };

  let toastTimer = null;
  let initialized = false;
  const tabChangeSubscribers = new Set();
  const overlayChangeSubscribers = new Set();

  const BhumiRouter = {
    init() {
      if (initialized) return;
      initialized = true;
      this.bindUnifiedPopstate();
      this.bindKeyboardEscape();
      this.bindEdgeSwipeBack();
      this.restoreFromInitialHash();
      this.syncTabDOM(routerState.activeTab);
      this.syncOverlayDOM();
    },

    onTabChange(callback) {
      if (typeof callback === 'function') tabChangeSubscribers.add(callback);
    },

    onOverlayChange(callback) {
      if (typeof callback === 'function') overlayChangeSubscribers.add(callback);
    },

    getActiveTab() {
      return routerState.activeTab;
    },

    getTopOverlay() {
      return routerState.overlayStack.length > 0
        ? routerState.overlayStack[routerState.overlayStack.length - 1]
        : null;
    },

    isOverlayOpen(name) {
      return routerState.overlayStack.some((item) => item.name === name);
    },

    /**
     * Navigate to one of the 5 primary routes: 'home' | 'listings' | 'messages' | 'profile' | 'more'
     */
    navigateTab(tabName, pushHistory = true) {
      const targetTab = VALID_TABS.includes(tabName) ? tabName : 'home';

      if (routerState.sheetOpen) {
        this.closeSheet();
      }

      if (routerState.overlayStack.length > 0) {
        routerState.overlayStack = [];
        this.syncOverlayDOM();
      }

      routerState.activeTab = targetTab;

      window.requestAnimationFrame(() => {
        this.syncTabDOM(targetTab);
        window.scrollTo({ top: 0, behavior: 'smooth' });
      });

      if (pushHistory) {
        this.pushCurrentHistoryState(`#${targetTab}`);
      }

      tabChangeSubscribers.forEach((fn) => {
        try {
          fn(targetTab);
        } catch (err) {}
      });
    },

    syncTabDOM(targetTab) {
      document.querySelectorAll('.bg-route-view').forEach((section) => {
        section.classList.toggle('is-active', section.dataset.route === targetTab);
      });

      document.querySelectorAll('#bgDesktopSidebar .sidebar-nav-btn[data-nav]').forEach((btn) => {
        btn.classList.toggle('active', btn.dataset.nav === targetTab);
      });

      document.querySelectorAll('#bgMobileBottomNav .nav-tab-mobile[data-nav]').forEach((btn) => {
        const isAct = btn.dataset.nav === targetTab;
        btn.classList.toggle('active', isAct);
        btn.style.color = isAct ? '#1B5E3A' : '#7F9287';
        const span = btn.querySelector('span');
        if (span) span.style.fontWeight = isAct ? '800' : '600';
      });
    },

    /**
     * Open any full-screen 60fps slide-over stage ('detail', 'wizard', 'compare', 'chat', 'tool', 'agent', 'admin')
     */
    openOverlay(overlayName, payload = {}, pushHistory = true) {
      if (!VALID_OVERLAYS.includes(overlayName)) return;

      if (routerState.sheetOpen) {
        this.closeSheet();
      }

      const existingIdx = routerState.overlayStack.findIndex((o) => o.name === overlayName);
      if (existingIdx !== -1) {
        routerState.overlayStack.splice(existingIdx, 1);
      }
      routerState.overlayStack.push({ name: overlayName, payload: payload || {} });

      window.requestAnimationFrame(() => {
        this.syncOverlayDOM();
      });

      if (pushHistory) {
        const subSlug =
          payload && payload.toolId
            ? `/${payload.toolId}`
            : payload && payload.propertyId
            ? `/${payload.propertyId}`
            : '';
        this.pushCurrentHistoryState(`#${routerState.activeTab}/${overlayName}${subSlug}`);
      }

      overlayChangeSubscribers.forEach((fn) => {
        try {
          fn('open', overlayName, payload || {});
        } catch (err) {}
      });
    },

    /**
     * Close the topmost open overlay cleanly (never leaves a white screen)
     */
    closeTopOverlay(fromPopState = false) {
      if (routerState.overlayStack.length === 0) {
        this.syncOverlayDOM();
        this.syncTabDOM(routerState.activeTab);
        return;
      }

      const popped = routerState.overlayStack.pop();

      window.requestAnimationFrame(() => {
        this.syncOverlayDOM();
        this.syncTabDOM(routerState.activeTab);
      });

      if (!fromPopState) {
        const nextTop = this.getTopOverlay();
        const nextHash = nextTop ? `#${routerState.activeTab}/${nextTop.name}` : `#${routerState.activeTab}`;
        this.pushCurrentHistoryState(nextHash);
      }

      overlayChangeSubscribers.forEach((fn) => {
        try {
          fn('close', popped.name, popped.payload || {});
        } catch (err) {}
      });
    },

    syncOverlayDOM() {
      const openNames = new Set(routerState.overlayStack.map((o) => o.name));
      VALID_OVERLAYS.forEach((name) => {
        const stageEl = document.getElementById(`stage-${name}`);
        if (!stageEl) return;
        const isOpen = openNames.has(name);
        stageEl.classList.toggle('is-open', isOpen);
        stageEl.setAttribute('aria-hidden', isOpen ? 'false' : 'true');

        if (isOpen) {
          const stackIndex = routerState.overlayStack.findIndex((o) => o.name === name);
          stageEl.style.zIndex = String(50 + stackIndex);
        }
      });
    },

    pushCurrentHistoryState(hashStr) {
      try {
        window.history.pushState(
          {
            bgTab: routerState.activeTab,
            bgOverlays: routerState.overlayStack.map((o) => ({
              name: o.name,
              payload: o.payload
            }))
          },
          '',
          hashStr
        );
      } catch (e) {}
    },

    /**
     * 60fps Bottom Sheet (Mobile) / Centered Modal (Desktop & Laptop)
     */
    openSheet(htmlContent) {
      const backdrop = document.getElementById('bgSheetBackdrop');
      const modal = document.getElementById('bgSheetModal');
      const body = document.getElementById('bgSheetBody');
      if (!backdrop || !modal || !body) return;

      body.innerHTML = htmlContent;
      routerState.sheetOpen = true;

      window.requestAnimationFrame(() => {
        backdrop.classList.add('is-open');
        modal.classList.add('is-open');
      });
    },

    closeSheet() {
      const backdrop = document.getElementById('bgSheetBackdrop');
      const modal = document.getElementById('bgSheetModal');
      routerState.sheetOpen = false;
      if (backdrop) backdrop.classList.remove('is-open');
      if (modal) modal.classList.remove('is-open');
    },

    /**
     * Single Central Popstate Listener (Fixes Back Button White Screen Forever)
     */
    bindUnifiedPopstate() {
      window.addEventListener('popstate', (event) => {
        if (routerState.sheetOpen) {
          this.closeSheet();
          return;
        }

        const st = event.state;
        if (st && st.bgTab) {
          routerState.activeTab = VALID_TABS.includes(st.bgTab) ? st.bgTab : 'home';
          routerState.overlayStack = Array.isArray(st.bgOverlays) ? st.bgOverlays : [];
          this.syncTabDOM(routerState.activeTab);
          this.syncOverlayDOM();

          const top = this.getTopOverlay();
          if (top) {
            overlayChangeSubscribers.forEach((fn) => {
              try {
                fn('open', top.name, top.payload || {});
              } catch (err) {}
            });
          }
          return;
        }

        if (routerState.overlayStack.length > 0) {
          routerState.overlayStack = [];
          this.syncOverlayDOM();
        }
        this.syncTabDOM(routerState.activeTab || 'home');
      });
    },

    /**
     * Desktop & Laptop Escape Key Support
     */
    bindKeyboardEscape() {
      window.addEventListener('keydown', (e) => {
        if (e.key !== 'Escape') return;
        if (routerState.sheetOpen) {
          this.closeSheet();
        } else if (routerState.overlayStack.length > 0) {
          this.closeTopOverlay(false);
        }
      });
    },

    /**
     * Mobile Left-Edge Swipe-Back Gesture for 60fps Native App Feel
     */
    bindEdgeSwipeBack() {
      let touchStartX = 0;
      let touchStartY = 0;

      window.addEventListener(
        'touchstart',
        (e) => {
          if (e.touches.length !== 1) return;
          touchStartX = e.touches[0].clientX;
          touchStartY = e.touches[0].clientY;
        },
        { passive: true }
      );

      window.addEventListener(
        'touchend',
        (e) => {
          if (touchStartX > 28 || routerState.overlayStack.length === 0) return;
          const touchEndX = e.changedTouches[0].clientX;
          const touchEndY = e.changedTouches[0].clientY;
          const deltaX = touchEndX - touchStartX;
          const deltaY = Math.abs(touchEndY - touchStartY);

          if (deltaX > 85 && deltaY < 60) {
            this.closeTopOverlay(false);
          }
        },
        { passive: true }
      );
    },

    restoreFromInitialHash() {
      const rawHash = (window.location.hash || '').replace(/^#/, '');
      const params = new URLSearchParams(window.location.search);

      if (params.get('admin') === '1') {
        this.openOverlay('admin', {}, false);
        return;
      }

      if (!rawHash) return;
      const parts = rawHash.split('/');
      if (VALID_TABS.includes(parts[0])) {
        routerState.activeTab = parts[0];
      }
      if (parts[1] && VALID_OVERLAYS.includes(parts[1])) {
        const payload = parts[2] ? { toolId: parts[2], propertyId: parts[2] } : {};
        routerState.overlayStack = [{ name: parts[1], payload }];
      }
    },

    showToast(msg) {
      const pill = document.getElementById('bgToastPill');
      if (!pill) return;
      pill.textContent = msg;
      pill.classList.add('is-visible');
      clearTimeout(toastTimer);
      toastTimer = setTimeout(() => {
        pill.classList.remove('is-visible');
      }, 2400);
    },

    /**
     * Clean A4 Print / Save PDF Trigger (Works reliably on Android Chrome & Desktop)
     */
    printDocumentHTML(htmlContent) {
      const printRoot = document.getElementById('bhumigoPrintRoot');
      if (!printRoot) return;
      printRoot.innerHTML = htmlContent;
      window.requestAnimationFrame(() => {
        setTimeout(() => {
          window.print();
        }, 140);
      });
    }
  };

  window.BhumiRouter = BhumiRouter;

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => BhumiRouter.init());
  } else {
    BhumiRouter.init();
  }
})(window);
