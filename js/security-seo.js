/**
 * ============================================================================
 * BHUMI-GO SECURITY & SEO GUARD MODULE (BATCH 1)
 * Applies Video 1 (Open Graph, Schema, AI/Search SEO) & Video 2 (XSS Sanitizer,
 * Rate Limiter, Anti-IDOR, File Upload Check, CAPTCHA, Audit Logs, Prod Lock)
 * ============================================================================
 */

(function (window) {
  'use strict';

  const APP_CONFIG = Object.freeze({
    APP_NAME: 'Bhumi-Go',
    DOMAIN: 'https://bhumi-go.pages.dev',
    DEBUG_MODE: false, // Video 2: Debug mode turned OFF in production
    MAX_UPLOAD_BYTES: 3 * 1024 * 1024, // 3MB max per property photo
    ALLOWED_IMAGE_TYPES: ['image/jpeg', 'image/png', 'image/webp'],
    RATE_LIMIT_WINDOW_MS: 15000 // 15s cooldown window for spam protection
  });

  // Suppress verbose console debug output in production mode
  if (!APP_CONFIG.DEBUG_MODE) {
    console.debug = function () {};
  }

  const rateLimitTracker = new Map();

  const SecurityGuard = {
    /**
     * 1. XSS Input Sanitization (Video 2: Never trust user input / front-end)
     */
    sanitize(input) {
      if (typeof input !== 'string') return '';
      return input
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#x27;')
        .replace(/\//g, '&#x2F;')
        .trim();
    },

    /**
     * 2. Safe Search Query Cleaner (Prevents injection & excessive length)
     */
    sanitizeQuery(rawQuery) {
      if (typeof rawQuery !== 'string') return '';
      return rawQuery
        .replace(/[<>"{};`$]/g, '')
        .slice(0, 80)
        .trim();
    },

    /**
     * 3. Client-Side Rate Limiter (Video 2: Add rate limiting on actions)
     */
    checkRateLimit(actionKey, limitCount = 5, windowMs = APP_CONFIG.RATE_LIMIT_WINDOW_MS) {
      const now = Date.now();
      const record = rateLimitTracker.get(actionKey) || { count: 0, startTime: now };

      if (now - record.startTime > windowMs) {
        rateLimitTracker.set(actionKey, { count: 1, startTime: now });
        return true;
      }

      if (record.count >= limitCount) {
        return false;
      }

      record.count += 1;
      rateLimitTracker.set(actionKey, record);
      return true;
    },

    /**
     * 4. Anti-IDOR Ownership Check (Video 2: Stop IDOR bugs)
     */
    canModifyListing(currentUser, listing) {
      if (!currentUser || !listing) return false;
      if (currentUser.role === 'master_admin') return true;
      return Boolean(currentUser.uid && listing.ownerId && currentUser.uid === listing.ownerId);
    },

    /**
     * 5. Strict File Upload Type & Size Validator (Video 2: Check file upload types)
     */
    validateImageFile(file) {
      if (!file) return { valid: false, reason: 'No file selected.' };
      if (!APP_CONFIG.ALLOWED_IMAGE_TYPES.includes(file.type)) {
        return { valid: false, reason: 'Sirf JPG, PNG ya WebP photo allowed hai.' };
      }
      if (file.size > APP_CONFIG.MAX_UPLOAD_BYTES) {
        return { valid: false, reason: 'Photo size 3MB se kam hona chahiye.' };
      }
      return { valid: true };
    },

    /**
     * 6. Math CAPTCHA Generator for Public Forms (Video 2: Add captcha to public forms)
     */
    generateMathCaptcha() {
      const a = Math.floor(Math.random() * 9) + 2;
      const b = Math.floor(Math.random() * 8) + 1;
      return {
        question: `${a} + ${b} = ?`,
        answer: String(a + b)
      };
    },

    /**
     * 7. Admin Action Audit Logger (Video 2: Log admin actions)
     */
    logAdminAction(adminUid, actionType, targetId, details = '') {
      const entry = {
        timestamp: new Date().toISOString(),
        adminUid: this.sanitize(adminUid || 'unknown'),
        actionType: this.sanitize(actionType),
        targetId: this.sanitize(targetId),
        details: this.sanitize(details)
      };
      try {
        const existing = JSON.parse(localStorage.getItem('bhumigo_admin_logs') || '[]');
        existing.unshift(entry);
        localStorage.setItem('bhumigo_admin_logs', JSON.stringify(existing.slice(0, 100)));
      } catch (e) {
        // Fail silently in private browsing
      }
      return entry;
    }
  };

  const SEOManager = {
    /**
     * Dynamic Open Graph & Meta Title Updater (Video 1: Open Graph Tags)
     */
    updatePageMeta({ title, description, image, url }) {
      if (title) {
        document.title = title;
        this.setMetaTag('property', 'og:title', title);
        this.setMetaTag('name', 'twitter:title', title);
      }
      if (description) {
        this.setMetaTag('name', 'description', description);
        this.setMetaTag('property', 'og:description', description);
        this.setMetaTag('name', 'twitter:description', description);
      }
      if (image) {
        this.setMetaTag('property', 'og:image', image);
        this.setMetaTag('name', 'twitter:image', image);
      }
      if (url) {
        this.setMetaTag('property', 'og:url', url);
      }
    },

    setMetaTag(attrName, attrValue, content) {
      let tag = document.querySelector(`meta[${attrName}="${attrValue}"]`);
      if (!tag) {
        tag = document.createElement('meta');
        tag.setAttribute(attrName, attrValue);
        document.head.appendChild(tag);
      }
      tag.setAttribute('content', content);
    }
  };

  window.BhumiSecurity = SecurityGuard;
  window.BhumiSEO = SEOManager;
  window.BhumiConfig = APP_CONFIG;
})(window);
