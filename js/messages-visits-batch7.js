/**
 * ============================================================================
 * BHUMI-GO DIRECT IN-APP MESSAGES & SITE VISIT SCHEDULER (BATCH 7 v3.4 — UNCUT)
 * - Fixes 0ms Session Hint Race Condition (Never blocks listener before db is ready)
 * - Dual Real-Time Firestore Queries (participants array-contains + ownerId == uid)
 *   so BOTH Tenant/Buyer AND Direct Property Owner receive every message instantly
 * - Atomic FieldValue.arrayUnion() Message Appending (Zero message overwrites)
 * - Direct "+ Message Owner" Picker + 1-Tap Quick Inquiry Chips + Site Visit Pass
 * ============================================================================
 */

(function (window) {
  'use strict';

  const QUICK_INQUIRY_CHIPS = [
    'Kya room / property abhi available hai?',
    'Final rent / price kitna hoga?',
    'Family / Bachelors allowed hain?',
    'Aaj shaam ko dekhne aa sakte hain?',
    'Bijli sub-meter aur paani 24x7 hai?',
    'Security deposit kitna lagega?'
  ];

  const VISIT_TIME_SLOTS = [
    '09:30 AM – 11:30 AM',
    '11:30 AM – 01:30 PM',
    '02:00 PM – 04:30 PM',
    '05:00 PM – 07:00 PM',
    '07:00 PM – 08:30 PM',
    'Flexible / Call Before'
  ];

  const threadsByIdMap = new Map();
  let unsubParticipantStream = null;
  let unsubOwnerStream = null;
  let activeStreamsUid = null;
  let retryStreamTimer = null;
  let initialized = false;

  let inboxFilter = 'all';
  let activeThreadId = null;

  let visitSchedulerDraft = {
    visitType: 'In-Person Property Visit',
    dateISO: '',
    timeSlot: VISIT_TIME_SLOTS[3],
    visitorNote: ''
  };

  const BhumiMessagesVisits = {
    init() {
      if (initialized) return;
      initialized = true;
      this.bindRouterAndCloudEvents();
      this.renderInboxHub();
    },

    getSortedThreads() {
      return Array.from(threadsByIdMap.values()).sort((a, b) =>
        String(b.updatedAt || '').localeCompare(String(a.updatedAt || ''))
      );
    },

    handleAuthSync(user) {
      if (!user) {
        this.detachChatsStreams();
        threadsByIdMap.clear();
        activeStreamsUid = null;
        activeThreadId = null;
        this.updateNavUnreadBadges();
        this.renderInboxHub();
        return;
      }

      this.ensureChatsStreamsAttached(user.uid);
      this.renderInboxHub();
    },

    bindRouterAndCloudEvents() {
      if (window.BhumiRouter) {
        window.BhumiRouter.onTabChange((tabName) => {
          if (tabName === 'messages') {
            const currentU = window.BhumiCloud ? window.BhumiCloud.getUser() : null;
            if (currentU) {
              this.ensureChatsStreamsAttached(currentU.uid);
            }
            this.renderInboxHub();
          }
        });

        window.BhumiRouter.onOverlayChange((action, overlayName, payload) => {
          if (overlayName !== 'chat') return;

          if (action === 'open') {
            if (payload && payload.threadId) {
              this.openThreadById(payload.threadId, Boolean(payload.autoBookVisit));
            } else if (payload && payload.propertyId) {
              this.openOrCreateThreadForProperty(payload.propertyId, Boolean(payload.autoBookVisit));
            }
          } else if (action === 'close') {
            activeThreadId = null;
            this.renderInboxHub();
          }
        });
      }

      document.querySelectorAll('[data-nav="messages"]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const currentU = window.BhumiCloud ? window.BhumiCloud.getUser() : null;
          if (currentU) {
            this.ensureChatsStreamsAttached(currentU.uid);
          }
          this.renderInboxHub();
        });
      });

      if (window.BhumiCloud) {
        window.BhumiCloud.onAuthStateChange((user) => {
          this.handleAuthSync(user);
        });

        const existingUser = window.BhumiCloud.getUser();
        if (existingUser) {
          this.handleAuthSync(existingUser);
        }
      }
    },

    detachChatsStreams() {
      clearTimeout(retryStreamTimer);
      if (typeof unsubParticipantStream === 'function') {
        unsubParticipantStream();
        unsubParticipantStream = null;
      }
      if (typeof unsubOwnerStream === 'function') {
        unsubOwnerStream();
        unsubOwnerStream = null;
      }
    },

    ensureChatsStreamsAttached(uid) {
      if (!uid) return;
      const db = window.BhumiCloud ? window.BhumiCloud.getDb() : null;

      if (!db) {
        clearTimeout(retryStreamTimer);
        retryStreamTimer = setTimeout(() => this.ensureChatsStreamsAttached(uid), 350);
        return;
      }

      if (activeStreamsUid === uid && unsubParticipantStream && unsubOwnerStream) {
        return;
      }

      this.detachChatsStreams();
      activeStreamsUid = uid;

      const handleSnapshotUpdate = (snapshot) => {
        snapshot.forEach((doc) => {
          threadsByIdMap.set(doc.id, { id: doc.id, ...doc.data() });
        });

        this.updateNavUnreadBadges();

        if (activeThreadId && window.BhumiRouter && window.BhumiRouter.isOverlayOpen('chat')) {
          const activeDoc = threadsByIdMap.get(activeThreadId);
          if (activeDoc) {
            this.markThreadAsRead(activeDoc);
            this.renderChatRoomUI(activeDoc);
          }
        } else if (window.BhumiRouter && window.BhumiRouter.getActiveTab() === 'messages') {
          this.renderInboxHub();
        }
      };

      // Stream 1: All threads where current user is in participants array
      unsubParticipantStream = db
        .collection('chats')
        .where('participants', 'array-contains', uid)
        .onSnapshot(handleSnapshotUpdate, (err) => {
          if (window.BhumiDiagnostics) {
            window.BhumiDiagnostics.record(
              'FIRESTORE_CHAT_STREAM',
              err && err.message ? err.message : 'Chats participant stream error',
              err && err.code ? `Code: ${err.code}` : '',
              'js/messages-visits-batch7.js'
            );
          }
        });

      // Stream 2: All threads where current user is the property ownerId
      unsubOwnerStream = db
        .collection('chats')
        .where('ownerId', '==', uid)
        .onSnapshot(handleSnapshotUpdate, () => {});
    },

    updateNavUnreadBadges() {
      const user = window.BhumiCloud ? window.BhumiCloud.getUser() : null;
      const threads = this.getSortedThreads();
      const totalUnread = user
        ? threads.reduce((sum, t) => sum + (Number(t.unreadBy?.[user.uid]) || 0), 0)
        : 0;

      const sideSpan = document.querySelector('#bgDesktopSidebar .sidebar-nav-btn[data-nav="messages"] span');
      const mobSpan = document.querySelector('#bgMobileBottomNav .nav-tab-mobile[data-nav="messages"] span');

      if (sideSpan) {
        sideSpan.textContent = totalUnread > 0 ? `Chats & Visits (${totalUnread})` : 'Chats & Visits';
      }
      if (mobSpan) {
        mobSpan.textContent = totalUnread > 0 ? `Messages (${totalUnread})` : 'Messages';
      }
    },

    /* ========================================================================
       1. INBOX HUB RENDERER (#messagesViewMount)
       ======================================================================== */
    setInboxFilter(filterKey) {
      inboxFilter = filterKey;
      this.renderInboxHub();
    },

    renderInboxHub() {
      const mount = document.getElementById('messagesViewMount');
      if (!mount) return;

      const user = window.BhumiCloud ? window.BhumiCloud.getUser() : null;
      if (!user) {
        mount.innerHTML = `
          <div class="bg-empty-box">
            <div class="bg-empty-icon">💬</div>
            <h3 style="font-size: 17px; font-weight: 800; margin-bottom: 6px;">
              Direct Owner Chat &amp; Site Visit Pass
            </h3>
            <p style="font-size: 12.5px; color: #52665B; line-height: 1.48; margin-bottom: 16px;">
              Google Direct Login ke baad aap kisi bhi makan malik se seedha app mein chat aur site visit time slot book kar sakte hain—0% brokerage ke sath.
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

      const threads = this.getSortedThreads();
      const visitsCount = threads.filter((t) => Boolean(t.activeVisit)).length;
      const unreadCount = threads.filter((t) => (Number(t.unreadBy?.[user.uid]) || 0) > 0).length;
      const asOwnerCount = threads.filter((t) => t.ownerId === user.uid).length;

      const filterBarHTML = `
        <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;">
          <div class="msg-filter-bar" role="tablist" style="flex:1;">
            <button
              type="button"
              class="msg-filter-chip ${inboxFilter === 'all' ? 'active' : ''}"
              onclick="BhumiMessagesVisits.setInboxFilter('all')"
            >
              All Chats (${threads.length})
            </button>
            <button
              type="button"
              class="msg-filter-chip ${inboxFilter === 'visits' ? 'active' : ''}"
              onclick="BhumiMessagesVisits.setInboxFilter('visits')"
            >
              📅 Site Visits (${visitsCount})
            </button>
            <button
              type="button"
              class="msg-filter-chip ${inboxFilter === 'unread' ? 'active' : ''}"
              onclick="BhumiMessagesVisits.setInboxFilter('unread')"
            >
              Unread (${unreadCount})
            </button>
            ${
              asOwnerCount > 0
                ? `<button
                    type="button"
                    class="msg-filter-chip ${inboxFilter === 'owner' ? 'active' : ''}"
                    onclick="BhumiMessagesVisits.setInboxFilter('owner')"
                  >
                    Owner Inbox (${asOwnerCount})
                  </button>`
                : ''
            }
          </div>

          <button
            type="button"
            class="bg-cta-green"
            style="height:32px;padding:0 13px;font-size:11.5px;"
            onclick="BhumiMessagesVisits.openNewOwnerChatPicker()"
          >
            + Message Owner
          </button>
        </div>
      `;

      if (threads.length === 0) {
        mount.innerHTML = `
          <div class="msg-hub-shell">
            ${filterBarHTML}
            <div class="bg-empty-box">
              <div class="bg-empty-icon">💬</div>
              <h3 style="font-size: 16.5px; font-weight: 800; margin-bottom: 6px;">
                Start Your First Direct Owner Chat
              </h3>
              <p style="font-size: 12.5px; color: #52665B; margin-bottom: 15px;">
                Kisi bhi property owner ko seedha app ke andar message bhejein (WhatsApp ke alawa unke Bhumi-Go Messages inbox mein bhi real-time pahunchega).
              </p>
              <button
                type="button"
                class="bg-cta-green"
                onclick="BhumiMessagesVisits.openNewOwnerChatPicker()"
              >
                💬 Select Property &amp; Send Message →
              </button>
            </div>
          </div>
        `;
        return;
      }

      const filteredThreads = threads.filter((t) => {
        if (inboxFilter === 'visits') return Boolean(t.activeVisit);
        if (inboxFilter === 'unread') return (Number(t.unreadBy?.[user.uid]) || 0) > 0;
        if (inboxFilter === 'owner') return t.ownerId === user.uid;
        return true;
      });

      const s = window.BhumiSecurity.sanitize;
      const cardsHTML = filteredThreads
        .map((thread) => {
          const isOwner = thread.ownerId === user.uid;
          const peerName = isOwner ? thread.seekerName || 'Tenant / Buyer' : thread.ownerName || 'Direct Owner';
          const roleLabel = isOwner ? 'Tenant / Buyer Inquiry' : 'Direct Owner';
          const myUnread = Number(thread.unreadBy?.[user.uid]) || 0;

          const liveProp = window.BhumiHomeFeed
            ? window.BhumiHomeFeed.getPropertyById(thread.propertyId)
            : null;
          const thumbSrc = window.BhumiMedia.resolvePhoto(
            liveProp?.photos?.[0] || '',
            thread.propertyCategory || 'all',
            thread.propertyLocation || 'Bhumi-Go'
          );
          const fallbackSrc = window.BhumiMedia.getArtworkDataUri(
            thread.propertyCategory || 'all',
            thread.propertyLocation || 'Bhumi-Go'
          );

          const visitPill = thread.activeVisit
            ? `<div class="msg-visit-pill ${thread.activeVisit.status === 'Confirmed' ? 'confirmed' : ''}">
                ${thread.activeVisit.status === 'Confirmed' ? '✓ Visit Confirmed' : '📅 Visit Requested'}: ${s(thread.activeVisit.dateLabel)} (${s(thread.activeVisit.timeSlot)})
              </div>`
            : '';

          return `
            <article
              class="msg-thread-item ${myUnread > 0 ? 'is-unread' : ''}"
              onclick="BhumiMessagesVisits.launchThread('${s(thread.id)}')"
            >
              <div class="msg-thread-thumb">
                <img
                  src="${thumbSrc}"
                  alt="${s(thread.propertyTitle)}"
                  onerror="this.onerror=null;this.src='${fallbackSrc}';"
                />
              </div>

              <div class="msg-thread-main">
                <div class="msg-thread-head">
                  <div style="min-width: 0; display: flex; align-items: center;">
                    <span class="msg-peer-name">${s(peerName)}</span>
                    <span class="msg-role-tag">${roleLabel}</span>
                  </div>
                  <span class="msg-timestamp">${s(thread.lastTimeLabel || 'Now')}</span>
                </div>

                <div class="msg-prop-headline">
                  ${s(thread.propertyPrice || '')} • ${s(thread.propertyTitle || thread.propertyId)}
                </div>

                <div class="msg-snippet-line">
                  ${s(thread.lastMessage || 'Tap to view conversation')}
                </div>

                ${visitPill}
              </div>

              ${myUnread > 0 ? `<span class="msg-unread-badge">${myUnread}</span>` : ''}
            </article>
          `;
        })
        .join('');

      mount.innerHTML = `
        <div class="msg-hub-shell">
          ${filterBarHTML}
          <div class="msg-threads-grid">
            ${
              filteredThreads.length === 0
                ? '<div class="bg-empty-box" style="grid-column:1 / -1;"><p>Is filter mein abhi koi chat thread nahi hai.</p></div>'
                : cardsHTML
            }
          </div>
        </div>
      `;
    },

    openNewOwnerChatPicker() {
      const user = window.BhumiCloud ? window.BhumiCloud.getUser() : null;
      if (!user) {
        window.BhumiCloud.openGoogleLoginSheet(() => this.openNewOwnerChatPicker());
        return;
      }

      const allProps = window.BhumiHomeFeed ? window.BhumiHomeFeed.getAllProperties() : [];
      const s = window.BhumiSecurity.sanitize;

      window.BhumiRouter.openSheet(`
        <h3 style="font-size:17px;font-weight:800;margin-bottom:4px;">💬 Direct In-App Message</h3>
        <p style="font-size:12px;color:#52665B;margin-bottom:12px;">
          Property chunein—aapka message seedha owner ke <strong>Bhumi-Go Messages</strong> section mein jayega:
        </p>

        <div style="max-height:56dvh;overflow-y:auto;display:flex;flex-direction:column;gap:8px;">
          ${allProps
            .map(
              (p) => `
              <div
                style="display:flex;align-items:center;justify-content:space-between;gap:10px;padding:10px 12px;background:#F4F7F5;border:1px solid var(--border-subtle);border-radius:14px;cursor:pointer;"
                onclick="BhumiRouter.closeSheet(); BhumiMessagesVisits.openOrCreateThreadForProperty('${s(p.id)}', false);"
              >
                <div style="min-width:0;flex:1;">
                  <strong style="display:block;font-size:13px;color:#13221B;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${s(p.title)}</strong>
                  <span style="font-size:11px;color:#52665B;">Owner: <b>${s(p.ownerName)}</b> • ${s(p.priceText)}${s(p.priceUnit || '')}</span>
                </div>
                <span class="bg-zero-pill">Chat →</span>
              </div>
            `
            )
            .join('')}
        </div>
      `);
    },

    /* ========================================================================
       2. CREATE OR OPEN FIRESTORE CHAT THREAD
       ======================================================================== */
    launchThread(threadId, autoBookVisit = false) {
      window.BhumiRouter.openOverlay('chat', { threadId, autoBookVisit });
    },

    async openOrCreateThreadForProperty(propId, autoBookVisit = false) {
      const user = window.BhumiCloud ? window.BhumiCloud.getUser() : null;
      const db = window.BhumiCloud ? window.BhumiCloud.getDb() : null;

      if (!user) {
        window.BhumiCloud.openGoogleLoginSheet(() =>
          this.openOrCreateThreadForProperty(propId, autoBookVisit)
        );
        return;
      }

      if (!db) {
        window.BhumiRouter.showToast('Cloud connection ready nahi hai — 1 second baad dobara tap karein');
        return;
      }

      let prop = window.BhumiHomeFeed ? window.BhumiHomeFeed.getPropertyById(propId) : null;
      try {
        const livePropSnap = await db.collection('properties').doc(propId).get();
        if (livePropSnap.exists) {
          prop = { id: livePropSnap.id, ...livePropSnap.data() };
        }
      } catch (e) {}

      if (!prop) {
        window.BhumiRouter.showToast('Property details nahi milin');
        return;
      }

      const threadId = `TH_${prop.id}_${user.uid}`;
      let existing = threadsByIdMap.get(threadId) || null;

      if (!existing) {
        try {
          const remoteSnap = await db.collection('chats').doc(threadId).get();
          if (remoteSnap.exists) {
            existing = { id: remoteSnap.id, ...remoteSnap.data() };
            threadsByIdMap.set(threadId, existing);
          }
        } catch (e) {}
      }

      if (existing) {
        this.launchThread(threadId, autoBookVisit);
        return;
      }

      const ownerUid = prop.ownerId || 'verified_owner_bg';
      const participants = ownerUid === user.uid ? [user.uid] : [user.uid, ownerUid];
      const nowISO = new Date().toISOString();
      const timeLabel = this.formatTimeLabel();

      const welcomeMsg = {
        id: `MSG_${Date.now()}`,
        senderId: ownerUid,
        senderName: prop.ownerName || 'Direct Owner',
        type: 'text',
        text: `Namaste ${user.name} ji! Main ${prop.ownerName} (Direct Owner). Aap ${prop.title} (${prop.id}) ke baare mein yahan message bhej sakte hain ya "📅 Visit" se site visit book kar sakte hain.`,
        timeLabel,
        createdAt: nowISO
      };

      const newThreadDoc = {
        id: threadId,
        propertyId: prop.id,
        propertyTitle: prop.title,
        propertyCategory: prop.category || 'all',
        propertyLocation: prop.location || '',
        propertyPrice: `${prop.priceText}${prop.priceUnit || ''}`,
        ownerId: ownerUid,
        ownerName: prop.ownerName || 'Direct Owner',
        ownerMobile: prop.ownerMobile || '',
        seekerId: user.uid,
        seekerName: user.name,
        seekerMobile: user.mobile || '',
        participants,
        unreadBy: {
          [user.uid]: 0,
          [ownerUid]: 0
        },
        activeVisit: null,
        lastMessage: welcomeMsg.text,
        lastTimeLabel: timeLabel,
        messages: [welcomeMsg],
        createdAt: nowISO,
        updatedAt: nowISO
      };

      threadsByIdMap.set(threadId, newThreadDoc);
      this.launchThread(threadId, autoBookVisit);

      try {
        await db.collection('chats').doc(threadId).set(newThreadDoc);
      } catch (err) {
        if (window.BhumiDiagnostics) {
          window.BhumiDiagnostics.record(
            'FIRESTORE_CHAT_CREATE',
            err && err.message ? err.message : 'Chat thread create failed',
            err && err.code ? `Code: ${err.code}` : '',
            'js/messages-visits-batch7.js'
          );
        }
        window.BhumiRouter.showToast('Firestore sync error — network check karein');
      }
    },

    async openThreadById(threadId, autoBookVisit = false) {
      const user = window.BhumiCloud ? window.BhumiCloud.getUser() : null;
      const db = window.BhumiCloud ? window.BhumiCloud.getDb() : null;
      if (!user) return;

      activeThreadId = threadId;
      let thread = threadsByIdMap.get(threadId) || null;

      if (!thread && db) {
        try {
          const snap = await db.collection('chats').doc(threadId).get();
          if (snap.exists) {
            thread = { id: snap.id, ...snap.data() };
            threadsByIdMap.set(threadId, thread);
          }
        } catch (e) {}
      }

      if (!thread) {
        window.BhumiRouter.showToast('Conversation nahi mili');
        return;
      }

      this.renderChatRoomUI(thread);
      await this.markThreadAsRead(thread);

      if (autoBookVisit) {
        setTimeout(() => {
          this.openVisitSchedulerModal(thread.id);
        }, 260);
      }
    },

    async markThreadAsRead(thread) {
      const user = window.BhumiCloud ? window.BhumiCloud.getUser() : null;
      const db = window.BhumiCloud ? window.BhumiCloud.getDb() : null;
      if (!user || !db || !thread) return;

      const currentUnread = Number(thread.unreadBy?.[user.uid]) || 0;
      if (currentUnread === 0) return;

      thread.unreadBy = { ...(thread.unreadBy || {}), [user.uid]: 0 };
      this.updateNavUnreadBadges();

      try {
        await db.collection('chats').doc(thread.id).update({
          [`unreadBy.${user.uid}`]: 0
        });
      } catch (e) {}
    },

    /* ========================================================================
       3. RENDER FULL-SCREEN 60FPS CHAT & VISIT ROOM (#stageChatMount)
       ======================================================================== */
    renderChatRoomUI(thread) {
      const mount = document.getElementById('stageChatMount');
      const user = window.BhumiCloud ? window.BhumiCloud.getUser() : null;
      if (!mount || !user || !thread) return;

      const s = window.BhumiSecurity.sanitize;
      const isOwner = thread.ownerId === user.uid;
      const peerName = isOwner ? thread.seekerName || 'Tenant / Buyer' : thread.ownerName || 'Direct Owner';
      const peerPhone = isOwner ? thread.seekerMobile : thread.ownerMobile;

      const liveProp = window.BhumiHomeFeed
        ? window.BhumiHomeFeed.getPropertyById(thread.propertyId)
        : null;
      const thumbSrc = window.BhumiMedia.resolvePhoto(
        liveProp?.photos?.[0] || '',
        thread.propertyCategory || 'all',
        thread.propertyLocation || 'Bhumi-Go'
      );

      const messagesList = Array.isArray(thread.messages) ? thread.messages : [];
      const streamHTML = messagesList
        .map((m) => {
          if (m.type === 'visit' && m.visit) {
            const v = m.visit;
            const isConfirmed = v.status === 'Confirmed';

            return `
              <div class="visit-pass-box">
                <div class="vp-header-line">
                  <span class="vp-status-badge ${isConfirmed ? 'confirmed' : ''}">
                    ${isConfirmed ? '✓ SITE VISIT CONFIRMED' : '📅 SITE VISIT REQUESTED'}
                  </span>
                  <span style="font-size: 10.5px; font-weight: 700; color: #7F9287;">${s(m.timeLabel || '')}</span>
                </div>

                <h4 class="vp-title-h4">${s(v.visitType)}</h4>

                <div class="vp-info-list">
                  📆 <strong>Date:</strong> ${s(v.dateLabel)}<br />
                  ⏰ <strong>Time Slot:</strong> ${s(v.timeSlot)}<br />
                  📍 <strong>Property:</strong> ${s(thread.propertyTitle)} (${s(thread.propertyId)})
                  ${v.note ? `<br />📝 <strong>Note:</strong> ${s(v.note)}` : ''}
                </div>

                <div class="vp-buttons-grid">
                  ${
                    isOwner && !isConfirmed
                      ? `<button
                          type="button"
                          class="vp-action-green"
                          onclick="BhumiMessagesVisits.confirmVisitByOwner('${s(thread.id)}', '${s(v.visitId)}')"
                        >
                          ✓ Confirm Visit
                        </button>`
                      : `<button
                          type="button"
                          class="vp-action-green"
                          onclick="BhumiMessagesVisits.shareVisitPassWhatsApp('${s(thread.id)}')"
                        >
                          💬 Share on WhatsApp
                        </button>`
                  }
                  <button
                    type="button"
                    class="vp-action-soft"
                    onclick="BhumiMessagesVisits.openVisitSchedulerModal('${s(thread.id)}')"
                  >
                    🔄 Reschedule
                  </button>
                </div>
              </div>
            `;
          }

          const isMe = m.senderId === user.uid;
          return `
            <div class="chat-msg-group ${isMe ? 'me' : 'them'}">
              <span class="chat-msg-sender-lbl">${isMe ? 'You' : s(m.senderName || peerName)}</span>
              <div class="chat-msg-bubble">${s(m.text)}</div>
              <span class="chat-msg-time">${s(m.timeLabel || '')}</span>
            </div>
          `;
        })
        .join('');

      mount.innerHTML = `
        <div class="chat-room-shell">

          <div class="chat-context-bar">
            <div
              class="chat-context-left"
              onclick="BhumiMessagesVisits.openPropertyFromChat('${s(thread.propertyId)}')"
            >
              <img src="${thumbSrc}" alt="" />
              <div class="chat-context-meta">
                <strong>${s(peerName)} • ${s(thread.propertyTitle)}</strong>
                <span>${s(thread.propertyPrice)} • 📍 ${s(thread.propertyLocation)}</span>
              </div>
            </div>

            <div class="chat-context-actions">
              ${
                /^[6-9]\d{9}$/.test(String(peerPhone || ''))
                  ? `<a href="tel:+91${s(peerPhone)}" class="chat-mini-call-btn">📞 Call</a>`
                  : ''
              }
              <button
                type="button"
                class="chat-mini-visit-btn"
                onclick="BhumiMessagesVisits.openVisitSchedulerModal('${s(thread.id)}')"
              >
                📅 Book Visit
              </button>
            </div>
          </div>

          <div class="chat-stream-scroll" id="activeChatMessagesFeed">
            <div class="chat-security-notice">
              🔒 Direct In-App Conversation • Delivers Instantly to ${s(peerName)}'s Messages Tab
            </div>
            ${streamHTML}
          </div>

          <div class="chat-chips-bar">
            ${QUICK_INQUIRY_CHIPS.map(
              (chip) => `
              <button
                type="button"
                class="chat-quick-pill"
                data-thread-id="${s(thread.id)}"
                data-chip-text="${s(chip)}"
                onclick="BhumiMessagesVisits.sendQuickChipFromEl(this)"
              >
                ${s(chip)}
              </button>
            `
            ).join('')}
          </div>

          <form
            class="chat-composer-footer"
            onsubmit="BhumiMessagesVisits.handleComposerSubmit(event, '${s(thread.id)}')"
          >
            <button
              type="button"
              class="chat-visit-trigger-btn"
              onclick="BhumiMessagesVisits.openVisitSchedulerModal('${s(thread.id)}')"
              title="Schedule Site Visit"
            >
              📅 Visit
            </button>
            <input
              type="text"
              id="activeChatComposerInput"
              class="chat-composer-input"
              placeholder="Write a direct message to ${s(peerName)}..."
              maxlength="280"
              autocomplete="off"
            />
            <button type="submit" class="chat-send-btn" aria-label="Send Message">
              <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">
                <line x1="22" y1="2" x2="11" y2="13" />
                <polygon points="22 2 15 22 11 13 2 9 22 2" />
              </svg>
            </button>
          </form>
        </div>
      `;

      const feedBox = document.getElementById('activeChatMessagesFeed');
      if (feedBox) {
        feedBox.scrollTop = feedBox.scrollHeight;
      }
    },

    openPropertyFromChat(propId) {
      window.BhumiRouter.closeTopOverlay();
      setTimeout(() => {
        if (window.BhumiDetailPage) {
          window.BhumiDetailPage.open(propId);
        }
      }, 70);
    },

    formatTimeLabel() {
      return new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' });
    },

    /* ========================================================================
       4. ATOMIC TWO-WAY MESSAGE SEND (NEVER OVERWRITES OTHER PARTY'S MESSAGES)
       ======================================================================== */
    handleComposerSubmit(e, threadId) {
      e.preventDefault();
      const input = document.getElementById('activeChatComposerInput');
      if (!input) return;
      const raw = input.value;
      input.value = '';
      this.sendChatMessage(threadId, raw);
    },

    sendQuickChipFromEl(btnEl) {
      if (!btnEl) return;
      const threadId = btnEl.getAttribute('data-thread-id') || '';
      const chipText = btnEl.getAttribute('data-chip-text') || '';
      this.sendChatMessage(threadId, chipText);
    },

    sendQuickChip(threadId, chipText) {
      this.sendChatMessage(threadId, chipText);
    },

    async sendChatMessage(threadId, rawText) {
      const user = window.BhumiCloud ? window.BhumiCloud.getUser() : null;
      const db = window.BhumiCloud ? window.BhumiCloud.getDb() : null;
      if (!user || !db || !threadId) return;

      const cleanText = window.BhumiSecurity.sanitize(rawText);
      if (!cleanText) return;

      if (!window.BhumiSecurity.checkRateLimit('chat_msg_send', 12, 15000)) {
        window.BhumiRouter.showToast('Thoda ruk kar message bhejein');
        return;
      }

      const thread = threadsByIdMap.get(threadId);
      if (!thread) return;

      const otherUid = thread.ownerId === user.uid ? thread.seekerId : thread.ownerId;
      const nowISO = new Date().toISOString();
      const timeLabel = this.formatTimeLabel();

      const msgObj = {
        id: `MSG_${Date.now()}_${user.uid.slice(0, 5)}`,
        senderId: user.uid,
        senderName: user.name,
        type: 'text',
        text: cleanText,
        timeLabel,
        createdAt: nowISO
      };

      const nextMessages = [...(Array.isArray(thread.messages) ? thread.messages : []), msgObj].slice(-80);
      const nextUnreadOther = (Number(thread.unreadBy?.[otherUid]) || 0) + 1;

      thread.messages = nextMessages;
      thread.lastMessage = cleanText;
      thread.lastTimeLabel = timeLabel;
      thread.updatedAt = nowISO;
      this.renderChatRoomUI(thread);

      try {
        const FieldValue = window.firebase && window.firebase.firestore && window.firebase.firestore.FieldValue;
        if (FieldValue && typeof FieldValue.arrayUnion === 'function') {
          await db.collection('chats').doc(threadId).update({
            messages: FieldValue.arrayUnion(msgObj),
            lastMessage: cleanText,
            lastTimeLabel: timeLabel,
            updatedAt: nowISO,
            [`unreadBy.${otherUid}`]: nextUnreadOther,
            [`unreadBy.${user.uid}`]: 0
          });
        } else {
          await db.collection('chats').doc(threadId).set(
            {
              ...thread,
              messages: nextMessages,
              lastMessage: cleanText,
              lastTimeLabel: timeLabel,
              updatedAt: nowISO,
              unreadBy: {
                ...(thread.unreadBy || {}),
                [otherUid]: nextUnreadOther,
                [user.uid]: 0
              }
            },
            { merge: true }
          );
        }

        window.BhumiRouter.showToast(
          `✓ Delivered to ${thread.ownerId === user.uid ? thread.seekerName : thread.ownerName}`
        );
      } catch (err) {
        if (window.BhumiDiagnostics) {
          window.BhumiDiagnostics.record(
            'FIRESTORE_MSG_SEND',
            err && err.message ? err.message : 'Message send failed',
            err && err.code ? `Code: ${err.code}` : '',
            'js/messages-visits-batch7.js'
          );
        }
        window.BhumiRouter.showToast('Message send nahi ho paya — network check karein');
      }
    },

    /* ========================================================================
       5. INTERACTIVE SITE VISIT SCHEDULER & OWNER CONFIRMATION ENGINE
       ======================================================================== */
    getTomorrowISO() {
      return new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString().split('T')[0];
    },

    openVisitSchedulerModal(threadId) {
      const thread = threadsByIdMap.get(threadId);
      if (!thread) return;

      if (!visitSchedulerDraft.dateISO) {
        visitSchedulerDraft.dateISO = this.getTomorrowISO();
      }

      const todayISO = new Date().toISOString().split('T')[0];
      const tomorrowISO = this.getTomorrowISO();
      const s = window.BhumiSecurity.sanitize;

      window.BhumiRouter.openSheet(`
        <div style="margin-bottom: 12px;">
          <span class="bg-zero-pill" style="display: inline-block; margin-bottom: 5px;">
            📅 0% BROKERAGE SITE VISIT
          </span>
          <h3 style="font-size: 17.5px; font-weight: 800; color: #13221B;">
            Schedule Property Visit
          </h3>
          <p style="font-size: 12px; color: #52665B;">
            ${s(thread.propertyTitle)} (${s(thread.propertyId)})
          </p>
        </div>

        <div class="wiz-field-group">
          <label class="wiz-label">1. Visit Mode Chunein</label>
          <div class="wizard-deal-grid">
            <button
              type="button"
              class="wiz-deal-card ${visitSchedulerDraft.visitType === 'In-Person Property Visit' ? 'active' : ''}"
              onclick="BhumiMessagesVisits.selectVisitMode('In-Person Property Visit', this)"
            >
              <span class="wiz-deal-emoji">🏠</span>
              <strong>In-Person Visit</strong>
              <span>Ghar / Plot par jakar dekhein</span>
            </button>

            <button
              type="button"
              class="wiz-deal-card ${visitSchedulerDraft.visitType === 'Live WhatsApp Video Tour' ? 'active' : ''}"
              onclick="BhumiMessagesVisits.selectVisitMode('Live WhatsApp Video Tour', this)"
            >
              <span class="wiz-deal-emoji">📹</span>
              <strong>Live Video Tour</strong>
              <span>Ghar baithe video call dekhein</span>
            </button>
          </div>
        </div>

        <div class="wiz-field-group">
          <label class="wiz-label" for="sheetVisitDateInput">2. Preferred Visit Date</label>
          <div style="display: flex; gap: 7px; margin-bottom: 8px;">
            <button type="button" class="wiz-suggest-chip" onclick="BhumiMessagesVisits.quickPickVisitDate('${todayISO}')">Today</button>
            <button type="button" class="wiz-suggest-chip" onclick="BhumiMessagesVisits.quickPickVisitDate('${tomorrowISO}')">Tomorrow</button>
          </div>
          <div class="wiz-input-wrap">
            <input
              type="date"
              id="sheetVisitDateInput"
              min="${todayISO}"
              value="${visitSchedulerDraft.dateISO}"
              onchange="BhumiMessagesVisits.setVisitDate(this.value)"
            />
          </div>
        </div>

        <div class="wiz-field-group">
          <label class="wiz-label">3. Preferred Time Slot</label>
          <div class="visit-slot-grid">
            ${VISIT_TIME_SLOTS.map(
              (slot) => `
              <button
                type="button"
                class="visit-slot-pill ${visitSchedulerDraft.timeSlot === slot ? 'active' : ''}"
                data-slot-label="${s(slot)}"
                onclick="BhumiMessagesVisits.selectVisitSlot(this.getAttribute('data-slot-label'), this)"
              >
                ${s(slot)}
              </button>
            `
            ).join('')}
          </div>
        </div>

        <div class="wiz-field-group">
          <label class="wiz-label" for="sheetVisitNoteInput">4. Optional Note for Owner</label>
          <div class="wiz-input-wrap">
            <input
              type="text"
              id="sheetVisitNoteInput"
              placeholder="e.g. Family ke sath aaunga / Gate par call karunga"
              maxlength="90"
              value="${s(visitSchedulerDraft.visitorNote)}"
              oninput="BhumiMessagesVisits.setVisitNote(this.value)"
            />
          </div>
        </div>

        <button
          type="button"
          class="bg-cta-green"
          style="width: 100%; height: 44px; font-size: 13.5px; margin-top: 6px;"
          onclick="BhumiMessagesVisits.submitSiteVisitBooking('${s(thread.id)}')"
        >
          ✓ Generate &amp; Send Site Visit Pass
        </button>
      `);
    },

    selectVisitMode(modeLabel, btnEl) {
      visitSchedulerDraft.visitType = modeLabel;
      document.querySelectorAll('#bgSheetBody .wiz-deal-card').forEach((card) => {
        card.classList.remove('active');
      });
      if (btnEl) btnEl.classList.add('active');
    },

    quickPickVisitDate(isoDate) {
      visitSchedulerDraft.dateISO = isoDate;
      const input = document.getElementById('sheetVisitDateInput');
      if (input) input.value = isoDate;
    },

    setVisitDate(isoDate) {
      visitSchedulerDraft.dateISO = isoDate;
    },

    selectVisitSlot(slotLabel, btnEl) {
      visitSchedulerDraft.timeSlot = slotLabel;
      document.querySelectorAll('#bgSheetBody .visit-slot-pill').forEach((pill) => {
        pill.classList.remove('active');
      });
      if (btnEl) btnEl.classList.add('active');
    },

    setVisitNote(noteVal) {
      visitSchedulerDraft.visitorNote = noteVal;
    },

    formatReadableDate(iso) {
      if (!iso) return 'Tomorrow';
      const d = new Date(`${iso}T00:00:00`);
      return d.toLocaleDateString('en-IN', {
        weekday: 'short',
        day: 'numeric',
        month: 'short',
        year: 'numeric'
      });
    },

    async submitSiteVisitBooking(threadId) {
      const user = window.BhumiCloud ? window.BhumiCloud.getUser() : null;
      const db = window.BhumiCloud ? window.BhumiCloud.getDb() : null;
      const thread = threadsByIdMap.get(threadId);
      if (!user || !db || !thread) return;

      const dateVal =
        document.getElementById('sheetVisitDateInput')?.value ||
        visitSchedulerDraft.dateISO ||
        this.getTomorrowISO();
      const dateLabel = this.formatReadableDate(dateVal);
      const cleanNote = window.BhumiSecurity.sanitize(
        document.getElementById('sheetVisitNoteInput')?.value || visitSchedulerDraft.visitorNote
      );

      const isOwnerBooking = thread.ownerId === user.uid;
      const otherUid = isOwnerBooking ? thread.seekerId : thread.ownerId;
      const nowISO = new Date().toISOString();
      const timeLabel = this.formatTimeLabel();

      const visitObj = {
        visitId: `VST_${Date.now()}`,
        visitType: visitSchedulerDraft.visitType,
        dateISO: dateVal,
        dateLabel,
        timeSlot: visitSchedulerDraft.timeSlot,
        note: cleanNote,
        status: isOwnerBooking ? 'Confirmed' : 'Requested'
      };

      const visitMessage = {
        id: `MSG_${Date.now() + 1}`,
        senderId: user.uid,
        senderName: user.name,
        type: 'visit',
        visit: visitObj,
        text: `📅 Site Visit Pass: ${dateLabel} (${visitSchedulerDraft.timeSlot})`,
        timeLabel,
        createdAt: nowISO
      };

      const nextMessages = [...(Array.isArray(thread.messages) ? thread.messages : []), visitMessage].slice(-80);
      const nextUnreadOther = (Number(thread.unreadBy?.[otherUid]) || 0) + 1;

      thread.activeVisit = visitObj;
      thread.messages = nextMessages;
      thread.lastMessage = visitMessage.text;
      thread.lastTimeLabel = timeLabel;
      thread.updatedAt = nowISO;

      window.BhumiRouter.closeSheet();
      this.renderChatRoomUI(thread);

      try {
        const FieldValue = window.firebase && window.firebase.firestore && window.firebase.firestore.FieldValue;
        if (FieldValue && typeof FieldValue.arrayUnion === 'function') {
          await db.collection('chats').doc(threadId).update({
            activeVisit: visitObj,
            messages: FieldValue.arrayUnion(visitMessage),
            lastMessage: visitMessage.text,
            lastTimeLabel: timeLabel,
            updatedAt: nowISO,
            [`unreadBy.${otherUid}`]: nextUnreadOther,
            [`unreadBy.${user.uid}`]: 0
          });
        } else {
          await db.collection('chats').doc(threadId).set(
            {
              ...thread,
              activeVisit: visitObj,
              messages: nextMessages,
              lastMessage: visitMessage.text,
              lastTimeLabel: timeLabel,
              updatedAt: nowISO,
              unreadBy: {
                ...(thread.unreadBy || {}),
                [otherUid]: nextUnreadOther,
                [user.uid]: 0
              }
            },
            { merge: true }
          );
        }

        if (window.BhumiCloud && window.BhumiCloud.isEmailServiceReady() && user.email) {
          window.BhumiCloud.sendTransactionalEmail({
            type: 'visit_pass',
            to: user.email,
            name: user.name,
            propertyTitle: thread.propertyTitle,
            location: thread.propertyLocation,
            code: `${visitObj.visitId} (${dateLabel}, ${visitObj.timeSlot})`
          }).catch(() => {});
        }

        window.BhumiRouter.showToast('📅 Site Visit Pass Sent! ✓');
      } catch (err) {
        window.BhumiRouter.showToast('Visit schedule sync failed — retry karein');
      }
    },

    async confirmVisitByOwner(threadId, visitId) {
      const user = window.BhumiCloud ? window.BhumiCloud.getUser() : null;
      const db = window.BhumiCloud ? window.BhumiCloud.getDb() : null;
      const thread = threadsByIdMap.get(threadId);
      if (!user || !db || !thread || thread.ownerId !== user.uid) return;

      const updatedMessages = (thread.messages || []).map((m) => {
        if (m.type === 'visit' && m.visit && m.visit.visitId === visitId) {
          return {
            ...m,
            visit: { ...m.visit, status: 'Confirmed' }
          };
        }
        return m;
      });

      const updatedActiveVisit = thread.activeVisit
        ? { ...thread.activeVisit, status: 'Confirmed' }
        : null;

      try {
        await db.collection('chats').doc(threadId).update({
          activeVisit: updatedActiveVisit,
          messages: updatedMessages,
          lastMessage: '✓ Owner Confirmed Site Visit Pass',
          updatedAt: new Date().toISOString(),
          [`unreadBy.${thread.seekerId}`]: (Number(thread.unreadBy?.[thread.seekerId]) || 0) + 1
        });
        window.BhumiRouter.showToast('✓ Site Visit Confirmed!');
      } catch (err) {
        window.BhumiRouter.showToast('Confirmation failed — please retry');
      }
    },

    shareVisitPassWhatsApp(threadId) {
      const user = window.BhumiCloud ? window.BhumiCloud.getUser() : null;
      const thread = threadsByIdMap.get(threadId);
      if (!user || !thread || !thread.activeVisit) return;

      const v = thread.activeVisit;
      const targetPhone = thread.ownerId === user.uid ? thread.seekerMobile : thread.ownerMobile;

      const text = encodeURIComponent(
        `📅 *Bhumi-Go Site Visit Pass (${v.status})*\n` +
        `• Property: ${thread.propertyTitle} (${thread.propertyId})\n` +
        `• Location: ${thread.propertyLocation}\n` +
        `• Visit Type: ${v.visitType}\n` +
        `• Date: ${v.dateLabel}\n` +
        `• Time Slot: ${v.timeSlot}\n` +
        `• Sent by: ${user.name} (0% Brokerage)`
      );

      if (/^[6-9]\d{9}$/.test(String(targetPhone || ''))) {
        window.open(`https://wa.me/91${targetPhone}?text=${text}`, '_blank', 'noopener');
      } else {
        window.open(`https://wa.me/?text=${text}`, '_blank', 'noopener');
      }
    }
  };

  window.BhumiMessagesVisits = BhumiMessagesVisits;

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => BhumiMessagesVisits.init());
  } else {
    BhumiMessagesVisits.init();
  }
})(window);
