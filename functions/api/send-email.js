/**
 * ============================================================================
 * BHUMI-GO CLOUDFLARE PAGES FUNCTION: /api/send-email (v4.1 — HARDENED)
 * - Server-side relay to Google Apps Script Gmail service (Code.gs)
 * - Keeps EMAIL_WEBHOOK_URL & EMAIL_WEBHOOK_SECRET strictly off the client
 * - Strict Same-Origin verification + HTML-escaped colorful email payloads
 * ============================================================================
 */

function cleanSecretString(raw) {
  if (raw === null || raw === undefined) return '';
  return String(raw)
    .trim()
    .replace(/^["'`]+|["'`]+$/g, '')
    .trim();
}

function sanitizeText(val, maxLen = 200) {
  return String(val || '')
    .replace(/[\r\n\t]+/g, ' ')
    .replace(/[<>]/g, '')
    .trim()
    .slice(0, maxLen);
}

function escapeHtml(val) {
  return String(val || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function verifySameOrigin(request, env) {
  const origin = request.headers.get('Origin');
  if (!origin) return true;
  try {
    const reqUrl = new URL(request.url);
    const orgUrl = new URL(origin);
    if (orgUrl.host.toLowerCase() === reqUrl.host.toLowerCase()) return true;
    const extra = cleanSecretString(env && env.ALLOWED_ORIGINS)
      .split(',')
      .map((s) => s.trim().toLowerCase())
      .filter(Boolean);
    return extra.includes(origin.toLowerCase()) || extra.includes(orgUrl.host.toLowerCase());
  } catch (e) {
    return false;
  }
}

function buildColorfulEmailPayload(type, data) {
  const safeName = escapeHtml(sanitizeText(data.name || 'Bhumi-Go Member', 80));
  const safeProp = escapeHtml(sanitizeText(data.propertyTitle || 'Verified Property', 120));
  const safeLoc = escapeHtml(sanitizeText(data.location || 'Patna, India', 90));
  const safeCode = escapeHtml(sanitizeText(data.code || '', 32));
  const safeExtra = escapeHtml(sanitizeText(data.message || '', 400));
  const safeUrl = /^https?:\/\//i.test(String(data.ctaUrl || ''))
    ? String(data.ctaUrl).replace(/["'<>]/g, '')
    : 'https://bhumi-go.pages.dev/';

  const templates = {
    welcome: {
      subject: 'Welcome to Bhumi-Go — Your Direct Owner Account is Ready',
      title: 'Welcome to Bhumi-Go',
      badge: 'Verified Member',
      greeting: `Namaste ${safeName},`,
      message:
        'Your Google-verified Bhumi-Go account is active. Explore zero-brokerage rooms, flats, houses, and plots or list your own property free.',
      highlightLabel: 'Brokerage Fee',
      highlightValue: '0% Direct Owner',
      ctaLabel: 'Explore Properties'
    },
    visit_pass: {
      subject: `Site Visit Confirmed: ${sanitizeText(data.propertyTitle || 'Property Visit', 60)}`,
      title: 'Site Visit Pass Confirmed',
      badge: 'Visit Scheduled',
      greeting: `Namaste ${safeName},`,
      message: `Your direct owner visit pass for ${safeProp} (${safeLoc}) is confirmed. Present this visit pass ID when meeting the owner.`,
      highlightLabel: 'Visit Pass ID',
      highlightValue: safeCode || 'BG-PASS',
      ctaLabel: 'View Visit Details'
    },
    owner_lead: {
      subject: `New Direct Enquiry for ${sanitizeText(data.propertyTitle || 'Your Listing', 60)}`,
      title: 'New Direct Tenant / Buyer Enquiry',
      badge: '0% Brokerage Lead',
      greeting: `Namaste ${safeName},`,
      message:
        safeExtra ||
        `A verified member has requested details for ${safeProp} in ${safeLoc}. Open your Bhumi-Go inbox to reply directly.`,
      highlightLabel: 'Property Reference',
      highlightValue: safeCode || safeProp,
      ctaLabel: 'Open Direct Chat'
    },
    admin_alert: {
      subject: 'Bhumi-Go Security Alert: Master Admin Sign-In',
      title: 'Master Admin Console Accessed',
      badge: 'Security Notice',
      greeting: 'Security Team,',
      message: safeExtra || 'A verified sign-in occurred on the Bhumi-Go Master Admin Security Console.',
      highlightLabel: 'Admin Account',
      highlightValue: safeName,
      ctaLabel: 'Review Audit Logs'
    }
  };

  const tpl = templates[type] || {
    subject: sanitizeText(data.subject || 'Bhumi-Go Account Notification', 120),
    title: sanitizeText(data.title || 'Bhumi-Go Notification', 100),
    badge: '0% Brokerage Verified',
    greeting: `Namaste ${safeName},`,
    message: safeExtra || 'You have a new update on Bhumi-Go.',
    highlightLabel: sanitizeText(data.highlightLabel || '', 40),
    highlightValue: safeCode,
    ctaLabel: 'Open Bhumi-Go'
  };

  return {
    ...tpl,
    ctaUrl: safeUrl
  };
}

export async function onRequestPost(context) {
  const { env, request } = context;

  const baseHeaders = {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store, no-cache, must-revalidate, max-age=0',
    'X-Content-Type-Options': 'nosniff'
  };

  if (!verifySameOrigin(request, env)) {
    return new Response(JSON.stringify({ ok: false, error: 'Cross-origin request blocked.' }), {
      status: 403,
      headers: baseHeaders
    });
  }

  const webhookUrl = cleanSecretString(env && env.EMAIL_WEBHOOK_URL);
  const webhookSecret = cleanSecretString(env && env.EMAIL_WEBHOOK_SECRET);

  if (!webhookUrl || !webhookSecret) {
    return new Response(
      JSON.stringify({
        ok: false,
        error: 'Email service env variables (EMAIL_WEBHOOK_URL / EMAIL_WEBHOOK_SECRET) not set yet.'
      }),
      { status: 503, headers: baseHeaders }
    );
  }

  try {
    const parsedHook = new URL(webhookUrl);
    if (
      parsedHook.protocol !== 'https:' ||
      (parsedHook.hostname !== 'script.google.com' &&
        !parsedHook.hostname.endsWith('.googleusercontent.com'))
    ) {
      return new Response(JSON.stringify({ ok: false, error: 'Invalid webhook URL host.' }), {
        status: 500,
        headers: baseHeaders
      });
    }
  } catch (e) {
    return new Response(JSON.stringify({ ok: false, error: 'Malformed EMAIL_WEBHOOK_URL.' }), {
      status: 500,
      headers: baseHeaders
    });
  }

  const body = await request.json().catch(() => ({}));
  const to = sanitizeText(body.to || cleanSecretString(env && env.ADMIN_ALERT_EMAIL) || '', 140).toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(to)) {
    return new Response(JSON.stringify({ ok: false, error: 'Valid recipient email required.' }), {
      status: 400,
      headers: baseHeaders
    });
  }

  const type = sanitizeText(body.type || 'custom', 32);
  const mailContent = buildColorfulEmailPayload(type, body);

  try {
    const gasRes = await fetch(webhookUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        secret: webhookSecret,
        to,
        subject: mailContent.subject,
        title: mailContent.title,
        badge: mailContent.badge,
        greeting: mailContent.greeting,
        message: mailContent.message,
        highlightLabel: mailContent.highlightLabel,
        highlightValue: mailContent.highlightValue,
        ctaLabel: mailContent.ctaLabel,
        ctaUrl: mailContent.ctaUrl
      })
    });

    const gasJson = await gasRes.json().catch(() => ({}));
    if (!gasRes.ok || !gasJson.ok) {
      return new Response(
        JSON.stringify({
          ok: false,
          error: gasJson.error || `Email relay responded HTTP ${gasRes.status}`
        }),
        { status: 502, headers: baseHeaders }
      );
    }

    return new Response(JSON.stringify({ ok: true, delivered: true }), {
      status: 200,
      headers: baseHeaders
    });
  } catch (err) {
    return new Response(JSON.stringify({ ok: false, error: 'Email relay request failed.' }), {
      status: 502,
      headers: baseHeaders
    });
  }
}
