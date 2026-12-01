/**
 * ============================================================================
 * BHUMI-GO BATCH 9 — IN-APP MESSAGES & SITE VISIT SCHEDULER ENGINE
 * - Direct Tenant ↔ Owner Chat Threads with Persistent LocalStorage Sync
 * - 1-Tap Hinglish & English Quick Inquiry Chips
 * - Interactive Site Visit Scheduler (Date + Time Slot + In-Person/Video Tour)
 * - Structured Site Visit Pass Card with Confirm, Reschedule & WhatsApp Share
 * - Bottom Nav Unread Badge & Browser History API Back-Button Support
 * ============================================================================
 */

(function (window) {
  'use strict';

  const THREADS_STORAGE_KEY = 'bhumigo_chat_threads_v1';

  const QUICK_INQUIRY_CHIPS = [
    'Kya room abhi available hai?',
    'Final rent / price kitna hoga?',
    'Family / Bachelors allowed hain?',
    'Aaj shaam ko dekhne aa sakte hain?',
    'Bijli sub-meter aur paani 24x7 hai?'
  ];

  const VISIT_TIME_SLOTS = [
    '10:00 AM – 12:00 PM',
    '01:00 PM – 04:00 PM',
    '05:00 PM – 07:00 PM',
    '07:00 PM – 08:30 PM'
  ];

  let activeChatPropId = null;
  let messagesFilter = 'all'; // 'all' | 'visits' | 'unread'
  let visitDraft = {
    dateStr: '',
    timeSlot: VISIT_TIME_SLOTS[2],
    visitType: 'In-Person Visit'
  };

  const BhumiMessages = {
    init() {
      this.hookIntoApp();
      this.bindBrowserHistory();
      this.updateNavUnreadBadge();
      this.renderThreadsList();
    },

    getAllThreads() {
      try {
        return JSON.parse(localStorage.getItem(THREADS_STORAGE_KEY) || '[]');
      } catch (e) {
        return [];
      }
    },

    saveAllThreads(threads) {
      try {
        localStorage.setItem(THREADS_STORAGE_KEY, JSON.stringify(threads));
      } catch (e) {}
      this.updateNavUnreadBadge();
    },

    getPropById(id) {
      if (window.BhumiPropertyDetail && typeof window.BhumiPropertyDetail.getPropertyById === 'function') {
        return window.BhumiPropertyDetail.getPropertyById(id);
      }
      return null;
    },

    hookIntoApp() {
      // 1. Connect Batch 4 bottom bar Chat/Calendar button to Batch 9 Chat & Visit Thread
      if (window.BhumiPropertyDetail) {
        const origLead = window.BhumiPropertyDetail.handleLeadAction.bind(window.BhumiPropertyDetail);
        window.BhumiPropertyDetail.handleLeadAction = (type, id) => {
          if (type === 'chat') {
            this.openThread(id);
            return;
          }
          origLead(type, id);
        };

        // Also inject "📅 Book Site Visit" button inside Property Detail Owner Card
        const origOpenDetail = window.BhumiPropertyDetail.open.bind(window.BhumiPropertyDetail);
        window.BhumiPropertyDetail.open = (id, fromHistory = false) => {
          origOpenDetail(id, fromHistory);
          this.injectBookVisitButtonInDetail(id);
        };
      }

      // 2. Render Messages Tab whenever user logs in or switches to Messages tab
      if (window.BhumiAuth) {
        const origRenderMsg = window.BhumiAuth.renderMessagesTab.bind(window.BhumiAuth);
        window.BhumiAuth.renderMessagesTab = () => {
          const user = window.BhumiAuth.getCurrentUser();
          if (!user) {
            origRenderMsg();
            return;
          }
          this.renderThreadsList();
        };
      }

      if (window.BhumiApp) {
        const origSwitch = window.BhumiApp.switchTab.bind(window.BhumiApp);
        window.BhumiApp.switchTab = (tabName) => {
          origSwitch(tabName);
          if (tabName === 'messages') {
            this.renderThreadsList();
          }
        };
      }
    },

    injectBookVisitButtonInDetail(propId) {
      const ownerTopRow = document.querySelector('#propertyDetailBody .owner-top-row');
      if (!ownerTopRow || document.getElementById('detailBookVisitPill')) return;

      const btn = document.createElement('button');
      btn.type = 'button';
      btn.id = 'detailBookVisitPill';
      btn.className = 'unlock-phone-btn';
      btn.textContent = '📅 Book Visit';
      btn.onclick = () => {
        this.openThread(propId, false, true);
      };
      ownerTopRow.appendChild(btn);
    },

    /* ======================================================================
       MESSAGES HUB TAB LISTING
       ====================================================================== */
    setMessagesFilter(mode) {
      messagesFilter = mode;
      this.renderThreadsList();
    },

    updateNavUnreadBadge() {
      const user = window.BhumiAuth ? window.BhumiAuth.getCurrentUser() : null;
      const badge = document.getElementById('messagesNavBadge');
      if (!badge) return;

      if (!user) {
        badge.classList.add('hidden');
        return;
      }

      const threads = this.getAllThreads().filter((t) => t.userId === user.uid);
      const totalUnread = threads.reduce((sum, t) => sum + (Number(t.unreadCount) || 0), 0);
      badge.textContent = String(totalUnread);
      badge.classList.toggle('hidden', totalUnread === 0);
    },

    renderThreadsList() {
      const user = window.BhumiAuth ? window.BhumiAuth.getCurrentUser() : null;
      const box = document.getElementById('messagesViewBody');
      const headerBadge = document.getElementById('messagesHeaderBadge');
      if (!box) return;

      if (!user) return;

      const allThreads = this.getAllThreads().filter((t) => t.userId === user.uid);
      const visitThreadsCount = allThreads.filter((t) => Boolean(t.activeVisit)).length;
      if (headerBadge) {
        headerBadge.textContent = `${visitThreadsCount} Visits`;
      }

      const filtered = allThreads.filter((t) => {
        if (messagesFilter === 'visits') return Boolean(t.activeVisit);
        if (messagesFilter === 'unread') return (t.unreadCount || 0) > 0;
        return true;
      });

      const filterBarHTML = `
        <div class="msg-filter-strip">
          <button type="button" class="saved-mini-pill ${messagesFilter === 'all' ? 'active' : ''}" onclick="BhumiMessages.setMessagesFilter('all')">All (${allThreads.length})</button>
          <button type="button" class="saved-mini-pill ${messagesFilter === 'visits' ? 'active' : ''}" onclick="BhumiMessages.setMessagesFilter('visits')">📅 Site Visits (${visitThreadsCount})</button>
          <button type="button" class="saved-mini-pill ${messagesFilter === 'unread' ? 'active' : ''}" onclick="BhumiMessages.setMessagesFilter('unread')">Unread</button>
        </div>
      `;

      if (allThreads.length === 0) {
        box.innerHTML = `
          <div class="empty-state-card">
            <div class="empty-icon-circle">💬</div>
            <h3>No Inquiries or Site Visits Yet</h3>
            <p>Kisi bhi ghar ya plot ke detail page par jakar <strong>Book Visit</strong> ya <strong>Chat</strong> par tap karein.</p>
            <button type="button" class="promo-cta-btn" onclick="BhumiApp.switchTab('home')">Browse Properties</button>
          </div>
        `;
        return;
      }

      const listHTML = filtered
        .map((t) => {
          const prop = this.getPropById(t.propertyId);
          if (!prop) return '';
          const lastMsg = t.messages[t.messages.length - 1];
          const previewText = lastMsg
            ? lastMsg.type === 'visit'
              ? `📅 Visit: ${lastMsg.visit.dateLabel} (${lastMsg.visit.timeSlot})`
              : lastMsg.text
            : 'Tap to start chat';

          const visitChip = t.activeVisit
            ? `<span class="msg-visit-status-chip ${t.activeVisit.status === 'Confirmed' ? 'confirmed' : ''}">
                📅 ${t.activeVisit.status}: ${t.activeVisit.dateLabel}
              </span>`
            : '';

          return `
            <article class="msg-thread-card ${t.unreadCount > 0 ? 'has-unread' : ''}" onclick="BhumiMessages.openThread('${prop.id}')">
              <div class="msg-prop-thumb">
                <img src="${prop.image}" alt="" loading="lazy" />
              </div>
              <div class="msg-thread-body">
                <div class="msg-thread-top">
                  <span class="msg-owner-name">${window.BhumiSecurity.sanitize(prop.ownerName)}</span>
                  <span class="msg-time-label">${lastMsg ? lastMsg.time : 'Now'}</span>
                </div>
                <div class="msg-prop-ref">${prop.priceText}${prop.priceUnit} • ${window.BhumiSecurity.sanitize(prop.title)}</div>
                <div class="msg-last-preview">${window.BhumiSecurity.sanitize(previewText)}</div>
                ${visitChip}
              </div>
              ${t.unreadCount > 0 ? `<span class="msg-unread-count-dot">${t.unreadCount}</span>` : ''}
            </article>
          `;
        })
        .join('');

      box.innerHTML = `
        ${filterBarHTML}
        ${filtered.length === 0 ? '<div class="empty-state-card"><p>Is filter mein abhi koi chat nahi hai.</p></div>' : listHTML}
      `;
    },

    /* ======================================================================
       OPEN / CLOSE FULL-SCREEN 60FPS CHAT & VISIT THREAD
       ====================================================================== */
    ensureThreadExists(prop, user) {
      const threads = this.getAllThreads();
      let thread = threads.find((t) => t.userId === user.uid && t.propertyId === prop.id);
      if (!thread) {
        thread = {
          threadId: `TH-${user.uid}-${prop.id}`,
          userId: user.uid,
          propertyId: prop.id,
          unreadCount: 0,
          activeVisit: null,
          messages: [
            {
              id: `M-${Date.now()}`,
              sender: 'them',
              type: 'text',
              text: `Namaste ${user.name} ji! Main ${prop.ownerName} (Direct Owner). Aap is property (${prop.id}) ke baare mein pooch sakte hain ya site visit schedule kar sakte hain.`,
              time: this.formatCurrentTime()
            }
          ]
        };
        threads.unshift(thread);
        this.saveAllThreads(threads);
      }
      return thread;
    },

    openThread(propId, fromHistory = false, autoOpenVisitModal = false) {
      const user = window.BhumiAuth ? window.BhumiAuth.getCurrentUser() : null;
      if (!user) {
        window.BhumiApp.showToast('Chat & Visit book karne ke liye pehle login karein');
        if (window.BhumiAuth) window.BhumiAuth.openAuthModal();
        return;
      }

      const prop = this.getPropById(propId);
      if (!prop) return;

      activeChatPropId = prop.id;
      const thread = this.ensureThreadExists(prop, user);

      // Mark thread as read
      const allThreads = this.getAllThreads();
      const tIdx = allThreads.findIndex((t) => t.threadId === thread.threadId);
      if (tIdx !== -1) {
        allThreads[tIdx].unreadCount = 0;
        this.saveAllThreads(allThreads);
      }

      this.renderActiveThreadUI(prop, thread);

      const stage = document.getElementById('chatThreadStage');
      if (stage) {
        stage.classList.add('open');
        stage.setAttribute('aria-hidden', 'false');
      }

      if (!fromHistory) {
        try {
          window.history.pushState({ bhumiChatProp: prop.id }, `Chat with ${prop.ownerName}`, `?chat=${prop.id}`);
        } catch (e) {}
      }

      if (autoOpenVisitModal) {
        setTimeout(() => this.openVisitSchedulerModal(), 240);
      }
    },

    closeThread(fromPopState = false) {
      const stage = document.getElementById('chatThreadStage');
      if (stage) {
        stage.classList.remove('open');
        stage.setAttribute('aria-hidden', 'true');
      }
      activeChatPropId = null;
      this.renderThreadsList();

      if (!fromPopState && window.location.search.includes('chat=')) {
        try {
          window.history.pushState({}, 'Bhumi-Go', window.location.pathname);
        } catch (e) {}
      }
    },

    renderActiveThreadUI(prop, thread) {
      const headerName = document.getElementById('chatHeaderOwnerName');
      const headerStatus = document.getElementById('chatHeaderStatus');
      const pinnedBar = document.getElementById('chatPinnedPropBar');
      const feed = document.getElementById('chatMessagesFeed');
      const chipsStrip = document.getElementById('chatQuickChipsStrip');

      if (headerName) headerName.textContent = prop.ownerName;
      if (headerStatus) headerStatus.textContent = `✓ Direct Owner • ${prop.id} • 0% Brokerage`;

      if (pinnedBar) {
        pinnedBar.innerHTML = `
          <div class="pinned-prop-left" onclick="BhumiMessages.jumpToPropertyDetail('${prop.id}')">
            <img src="${prop.image}" alt="" />
            <div class="pinned-prop-meta">
              <strong>${window.BhumiSecurity.sanitize(prop.title)}</strong>
              <span>${prop.priceText}${prop.priceUnit} • ${window.BhumiSecurity.sanitize(prop.location)}</span>
            </div>
          </div>
          <a href="tel:+91${prop.ownerMobile}" class="pinned-call-mini">📞 Call</a>
        `;
      }

      if (chipsStrip) {
        chipsStrip.innerHTML = QUICK_INQUIRY_CHIPS.map(
          (q) => `<button type="button" class="quick-inquiry-chip" onclick="BhumiMessages.sendTextMessage('${q}')">${q}</button>`
        ).join('');
      }

      if (feed) {
        const msgsHTML = thread.messages
          .map((m) => {
            if (m.type === 'visit' && m.visit) {
              const v = m.visit;
              const isConfirmed = v.status === 'Confirmed';
              return `
                <div class="visit-pass-card">
                  <div class="visit-pass-top">
                    <span class="visit-pass-badge ${isConfirmed ? 'confirmed' : ''}">
                      ${isConfirmed ? '✓ VISIT CONFIRMED' : '📅 SITE VISIT PASS'}
                    </span>
                    <span style="font-size:10.5px;font-weight:700;color:#56685E;">${m.time}</span>
                  </div>
                  <h4>${window.BhumiSecurity.sanitize(v.visitType)}</h4>
                  <div class="visit-pass-details">
                    📆 <strong>${window.BhumiSecurity.sanitize(v.dateLabel)}</strong><br/>
                    ⏰ <strong>${window.BhumiSecurity.sanitize(v.timeSlot)}</strong><br/>
                    📍 ${window.BhumiSecurity.sanitize(prop.location)} (${prop.id})
                  </div>
                  <div class="visit-pass-actions">
                    <button type="button" class="vp-btn-primary" onclick="BhumiMessages.shareVisitPassWhatsApp('${prop.id}')">
                      Share on WhatsApp
                    </button>
                    <button type="button" class="vp-btn-secondary" onclick="BhumiMessages.openVisitSchedulerModal()">
                      Reschedule
                    </button>
                  </div>
                </div>
              `;
            }

            return `
              <div class="chat-bubble-row ${m.sender}">
                <div class="chat-bubble-box">${window.BhumiSecurity.sanitize(m.text)}</div>
                <span class="chat-bubble-time">${m.time}</span>
              </div>
            `;
          })
          .join('');

        feed.innerHTML = `
          <div class="chat-system-banner">🔒 Direct Owner Chat • Spam &amp; Broker Protected</div>
          ${msgsHTML}
        `;
        feed.scrollTop = feed.scrollHeight;
      }
    },

    jumpToPropertyDetail(propId) {
      this.closeThread();
      if (window.BhumiPropertyDetail) {
        window.BhumiPropertyDetail.open(propId);
      }
    },

    formatCurrentTime() {
      return new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    },

    /* ======================================================================
       SEND TEXT INQUIRY & SMART OWNER RESPONSE
       ====================================================================== */
    handleSendForm(e) {
      e.preventDefault();
      const input = document.getElementById('chatMessageInput');
      if (!input) return;
      const val = input.value;
      input.value = '';
      this.sendTextMessage(val);
    },

    sendTextMessage(rawText) {
      if (!activeChatPropId) return;
      const user = window.BhumiAuth ? window.BhumiAuth.getCurrentUser() : null;
      if (!user) return;

      const cleanText = window.BhumiSecurity.sanitize(rawText);
      if (!cleanText) return;

      if (!window.BhumiSecurity.checkRateLimit('chat_send', 12, 15000)) {
        window.BhumiApp.showToast('Thoda ruk kar message bhejein');
        return;
      }

      const prop = this.getPropById(activeChatPropId);
      if (!prop) return;

      const allThreads = this.getAllThreads();
      const thread = allThreads.find((t) => t.userId === user.uid && t.propertyId === prop.id);
      if (!thread) return;

      thread.messages.push({
        id: `M-${Date.now()}`,
        sender: 'me',
        type: 'text',
        text: cleanText,
        time: this.formatCurrentTime()
      });

      this.saveAllThreads(allThreads);
      this.renderActiveThreadUI(prop, thread);

      // Record lead in Batch 4/7 lead tracker
      if (window.BhumiPropertyDetail) {
        window.BhumiPropertyDetail.recordLeadEvent('chat', prop, user);
      }

      // Smart realistic owner reply after 850ms if user is inquiring on another owner's property
      if (prop.ownerId !== user.uid) {
        const snapPropId = prop.id;
        setTimeout(() => {
          this.appendSmartOwnerReply(user.uid, snapPropId, cleanText);
        }, 850);
      }
    },

    appendSmartOwnerReply(userUid, propId, userQuestion) {
      const prop = this.getPropById(propId);
      if (!prop) return;

      const lower = userQuestion.toLowerCase();
      let replyText = `Ji bilkul! Yeh property (${prop.id}) abhi available hai. Aap neeche "📅 Visit" button se apna time slot book kar sakte hain.`;
      if (lower.includes('rent') || lower.includes('price') || lower.includes('final')) {
        replyText = `Listed ${prop.mode === 'rent' ? 'rent' : 'price'} ${prop.priceText}${prop.priceUnit} hai (${prop.depositText || 'Direct deal'}). Aap property dekhne aayein, direct owner deal mein koi brokerage nahi lagega.`;
      } else if (lower.includes('family') || lower.includes('bachelor')) {
        replyText = `Is property ke liye preferred: ${prop.preferredTenant || 'Family & Working'}. Visit ke liye time slot select kar lein.`;
      } else if (lower.includes('shaam') || lower.includes('visit') || lower.includes('dekhne')) {
        replyText = `Bilkul aa sakte hain! Neeche "📅 Visit" button dabakar aaj ya kal ka time slot confirm kar dein.`;
      }

      const allThreads = this.getAllThreads();
      const thread = allThreads.find((t) => t.userId === userUid && t.propertyId === propId);
      if (!thread) return;

      thread.messages.push({
        id: `M-${Date.now() + 1}`,
        sender: 'them',
        type: 'text',
        text: replyText,
        time: this.formatCurrentTime()
      });

      if (activeChatPropId !== propId) {
        thread.unreadCount = (thread.unreadCount || 0) + 1;
      }

      this.saveAllThreads(allThreads);
      if (activeChatPropId === propId) {
        this.renderActiveThreadUI(prop, thread);
      } else {
        this.renderThreadsList();
      }
    },

    /* ======================================================================
       INTERACTIVE SITE VISIT SCHEDULER MODAL
       ====================================================================== */
    getDefaultTomorrowISO() {
      const d = new Date(Date.now() + 24 * 60 * 60 * 1000);
      return d.toISOString().split('T')[0];
    },

    openVisitSchedulerModal() {
      if (!activeChatPropId) return;
      const prop = this.getPropById(activeChatPropId);
      if (!prop) return;

      if (!visitDraft.dateStr) {
        visitDraft.dateStr = this.getDefaultTomorrowISO();
      }

      const todayISO = new Date().toISOString().split('T')[0];
      const tomorrowISO = this.getDefaultTomorrowISO();

      const html = `
        <div class="auth-sheet-header">
          <div class="auth-shield-badge">📅</div>
          <div>
            <h3 class="auth-sheet-title">Schedule Site Visit</h3>
            <p class="auth-sheet-sub">${window.BhumiSecurity.sanitize(prop.title)} (${prop.id})</p>
          </div>
        </div>

        <div class="auth-form-group">
          <label class="auth-field-label">1. Visit Mode Chunein</label>
          <div class="wizard-mode-grid">
            <button type="button" class="wiz-mode-card ${visitDraft.visitType === 'In-Person Visit' ? 'active' : ''}" onclick="BhumiMessages.setVisitType('In-Person Visit', this)">
              <strong>🏠 In-Person Visit</strong>
              <span>Ghar / Plot par jakar dekhein</span>
            </button>
            <button type="button" class="wiz-mode-card ${visitDraft.visitType === 'WhatsApp Video Tour' ? 'active' : ''}" onclick="BhumiMessages.setVisitType('WhatsApp Video Tour', this)">
              <strong>📹 Live Video Tour</strong>
              <span>Ghar baithe video call dekhein</span>
            </button>
          </div>
        </div>

        <div class="auth-form-group">
          <label class="auth-field-label" for="visitDateInput">2. Visit Date</label>
          <div class="quick-suggest-strip" style="margin-bottom:8px;margin-top:0;">
            <button type="button" class="suggest-pill-btn" onclick="BhumiMessages.quickSetVisitDate('${todayISO}')">Today</button>
            <button type="button" class="suggest-pill-btn" onclick="BhumiMessages.quickSetVisitDate('${tomorrowISO}')">Tomorrow</button>
          </div>
          <div class="auth-input-box">
            <input
              type="date"
              id="visitDateInput"
              class="auth-text-input"
              min="${todayISO}"
              value="${visitDraft.dateStr}"
              onchange="BhumiMessages.setVisitDate(this.value)"
            />
          </div>
        </div>

        <div class="auth-form-group">
          <label class="auth-field-label">3. Preferred Time Slot</label>
          <div class="config-pill-grid">
            ${VISIT_TIME_SLOTS.map(
              (slot) => `
              <button type="button" class="wiz-option-pill ${visitDraft.timeSlot === slot ? 'active' : ''}" onclick="BhumiMessages.setVisitSlot('${slot}', this)">
                ${slot}
              </button>
            `
            ).join('')}
          </div>
        </div>

        <button type="button" class="promo-cta-btn full-w" onclick="BhumiMessages.confirmSiteVisitBooking()">
          ✓ Confirm Site Visit Pass
        </button>
      `;

      window.BhumiApp.openBottomSheet(html);
    },

    setVisitType(type, btnEl) {
      visitDraft.visitType = type;
      document.querySelectorAll('#bottomSheetContent .wiz-mode-card').forEach((c) => c.classList.remove('active'));
      if (btnEl) btnEl.classList.add('active');
    },

    quickSetVisitDate(iso) {
      visitDraft.dateStr = iso;
      const el = document.getElementById('visitDateInput');
      if (el) el.value = iso;
    },

    setVisitDate(iso) {
      visitDraft.dateStr = iso;
    },

    setVisitSlot(slot, btnEl) {
      visitDraft.timeSlot = slot;
      document.querySelectorAll('#bottomSheetContent .wiz-option-pill').forEach((p) => p.classList.remove('active'));
      if (btnEl) btnEl.classList.add('active');
    },

    formatReadableDate(iso) {
      if (!iso) return 'Tomorrow';
      const d = new Date(`${iso}T00:00:00`);
      return d.toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' });
    },

    confirmSiteVisitBooking() {
      const user = window.BhumiAuth ? window.BhumiAuth.getCurrentUser() : null;
      if (!user || !activeChatPropId) return;

      const prop = this.getPropById(activeChatPropId);
      if (!prop) return;

      const dateVal = document.getElementById('visitDateInput')?.value || visitDraft.dateStr || this.getDefaultTomorrowISO();
      const dateLabel = this.formatReadableDate(dateVal);

      const visitObj = {
        visitId: `VST-${Date.now()}`,
        visitType: visitDraft.visitType,
        dateISO: dateVal,
        dateLabel,
        timeSlot: visitDraft.timeSlot,
        status: 'Confirmed'
      };

      const allThreads = this.getAllThreads();
      const thread = allThreads.find((t) => t.userId === user.uid && t.propertyId === prop.id);
      if (!thread) return;

      thread.activeVisit = visitObj;
      thread.messages.push({
        id: `M-${Date.now()}`,
        sender: 'me',
        type: 'visit',
        visit: visitObj,
        time: this.formatCurrentTime()
      });

      this.saveAllThreads(allThreads);
      window.BhumiApp.closeBottomSheet();
      this.renderActiveThreadUI(prop, thread);
      window.BhumiApp.showToast('📅 Site Visit Confirmed!');
    },

    shareVisitPassWhatsApp(propId) {
      const user = window.BhumiAuth ? window.BhumiAuth.getCurrentUser() : null;
      const prop = this.getPropById(propId);
      if (!user || !prop) return;

      const thread = this.getAllThreads().find((t) => t.userId === user.uid && t.propertyId === propId);
      const v = thread?.activeVisit;
      if (!v) return;

      const msg = encodeURIComponent(
        `Namaste ${prop.ownerName} ji, maine Bhumi-Go par Site Visit schedule ki hai:\n` +
        `• Property: ${prop.title} (${prop.id})\n` +
        `• Type: ${v.visitType}\n` +
        `• Date: ${v.dateLabel}\n` +
        `• Time: ${v.timeSlot}\n` +
        `• Visitor: ${user.name} (+91 ${user.mobile})`
      );
      window.open(`https://wa.me/91${prop.ownerMobile}?text=${msg}`, '_blank', 'noopener');
    },

    bindBrowserHistory() {
      window.addEventListener('popstate', (event) => {
        if (event.state && event.state.bhumiChatProp) {
          this.openThread(event.state.bhumiChatProp, true);
        } else if (activeChatPropId) {
          this.closeThread(true);
        }
      });
    }
  };

  window.BhumiMessages = BhumiMessages;
  document.addEventListener('DOMContentLoaded', () => BhumiMessages.init());
})(window);
