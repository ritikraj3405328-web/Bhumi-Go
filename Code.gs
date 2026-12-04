/**
 * ============================================================================
 * BHUMI-GO GOOGLE APPS SCRIPT EMAIL RELAY (Code.gs — Anti-Spam & Colorful UI)
 * ----------------------------------------------------------------------------
 * Setup Steps:
 * 1. Open https://script.google.com and create/open your Bhumi-Go Mailer project.
 * 2. Paste this entire Code.gs file and Save (Ctrl+S).
 * 3. Go to Project Settings -> Script Properties -> Add Property:
 *      Property: WEBHOOK_SECRET
 *      Value:    <Your exact EMAIL_WEBHOOK_SECRET from server env>
 *    (Optional fallback: replace '' below ONLY inside Apps Script, never commit secrets to GitHub)
 * 4. Click Deploy -> Manage deployments -> Edit -> Version: New version
 *    - Execute as: Me (ritikraj3405328@gmail.com)
 *    - Who has access: Anyone
 * 5. Copy the /exec Web App URL into your server env as EMAIL_WEBHOOK_URL.
 * ============================================================================
 */

const SENDER_NAME = 'Bhumi-Go';
const REPLY_TO_EMAIL = 'ritikraj3405328@gmail.com';

function getWebhookSecret_() {
  try {
    const prop = PropertiesService.getScriptProperties().getProperty('WEBHOOK_SECRET');
    if (prop && String(prop).trim()) {
      return String(prop).trim();
    }
  } catch (e) {}
  return '';
}

function jsonResponse_(obj) {
  return ContentService
    .createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}

function escapeHtml_(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function constantTimeEquals_(a, b) {
  const s1 = String(a || '');
  const s2 = String(b || '');
  const len = Math.max(s1.length, s2.length);
  let diff = s1.length === s2.length ? 0 : 1;
  for (let i = 0; i < len; i++) {
    const c1 = i < s1.length ? s1.charCodeAt(i) : 0;
    const c2 = i < s2.length ? s2.charCodeAt(i) : 0;
    diff |= c1 ^ c2;
  }
  return diff === 0;
}

/**
 * Builds a colorful, Gmail-inbox-friendly, responsive HTML email + plain text fallback.
 * Uses table layout, balanced text-to-HTML ratio, zero spam keywords, and verified branding.
 */
function buildColorfulEmail_(opts) {
  const title = escapeHtml_(opts.title || 'Bhumi-Go Notification');
  const badge = escapeHtml_(opts.badge || '0% Brokerage Verified');
  const greeting = escapeHtml_(opts.greeting || 'Namaste,');
  const message = escapeHtml_(opts.message || 'Your Bhumi-Go account update is ready.');
  const highlightLabel = escapeHtml_(opts.highlightLabel || '');
  const highlightValue = escapeHtml_(opts.highlightValue || '');
  const ctaLabel = escapeHtml_(opts.ctaLabel || 'Open Bhumi-Go');
  const ctaUrl = String(opts.ctaUrl || 'https://bhumi-go.pages.dev/').replace(/["'<>]/g, '');
  const safeUrl = /^https?:\/\//i.test(ctaUrl) ? ctaUrl : 'https://bhumi-go.pages.dev/';

  const highlightBlock = highlightValue
    ? `
      <tr>
        <td style="padding: 8px 28px 18px;">
          <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background:#EBF3EE;border:1px solid #CFE0D6;border-radius:14px;">
            <tr>
              <td style="padding:16px 18px;text-align:center;">
                ${highlightLabel ? `<div style="font-size:11px;font-weight:700;letter-spacing:0.6px;text-transform:uppercase;color:#1B5E3A;margin-bottom:6px;">${highlightLabel}</div>` : ''}
                <div style="font-size:22px;font-weight:800;color:#13221B;letter-spacing:1.2px;">${highlightValue}</div>
              </td>
            </tr>
          </table>
        </td>
      </tr>`
    : '';

  const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${title}</title>
</head>
<body style="margin:0;padding:0;background-color:#F4F7F5;font-family:'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#13221B;">
  <div style="display:none;max-height:0;overflow:hidden;opacity:0;">
    ${message}
  </div>
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color:#F4F7F5;padding:24px 12px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:560px;background-color:#FFFFFF;border-radius:20px;overflow:hidden;border:1px solid #E2EBE5;">
          <!-- Header Gradient Banner -->
          <tr>
            <td style="background:linear-gradient(135deg,#13452A 0%,#1B5E3A 60%,#2E8555 100%);padding:24px 28px;color:#FFFFFF;">
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0">
                <tr>
                  <td>
                    <div style="font-size:20px;font-weight:800;letter-spacing:-0.3px;color:#FFFFFF;">Bhumi-Go</div>
                    <div style="font-size:12px;color:#D8F3E3;margin-top:2px;">Direct Owner Rooms, Flats &amp; Plots</div>
                  </td>
                  <td align="right" valign="middle">
                    <span style="display:inline-block;background-color:#FEF3C7;color:#92400E;font-size:11px;font-weight:700;padding:5px 11px;border-radius:999px;">${badge}</span>
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- Main Body -->
          <tr>
            <td style="padding:26px 28px 12px;">
              <h1 style="margin:0 0 10px;font-size:20px;line-height:1.3;font-weight:800;color:#13221B;">${title}</h1>
              <p style="margin:0 0 10px;font-size:14px;line-height:1.6;color:#33473D;font-weight:600;">${greeting}</p>
              <p style="margin:0 0 14px;font-size:14px;line-height:1.65;color:#52665B;">${message}</p>
            </td>
          </tr>

          ${highlightBlock}

          <!-- Action CTA -->
          <tr>
            <td style="padding:6px 28px 26px;" align="left">
              <a href="${safeUrl}" style="display:inline-block;background-color:#1B5E3A;color:#FFFFFF;text-decoration:none;font-size:14px;font-weight:700;padding:12px 24px;border-radius:999px;">
                ${ctaLabel} &rarr;
              </a>
            </td>
          </tr>

          <!-- Footer -->
          <tr>
            <td style="background-color:#F8FBF9;border-top:1px solid #E2EBE5;padding:18px 28px;">
              <p style="margin:0 0 6px;font-size:12px;color:#52665B;line-height:1.5;">
                This transactional message was sent by Bhumi-Go in response to activity on your account.
              </p>
              <p style="margin:0;font-size:11px;color:#7F9287;">
                Bhumi-Go Real Estate &amp; Rental Platform &bull; 0% Brokerage Direct Owner Network
              </p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;

  const plainText = [
    'Bhumi-Go — Direct Owner Property & Rental Platform',
    '',
    title,
    greeting,
    message,
    highlightValue ? `${highlightLabel ? highlightLabel + ': ' : ''}${highlightValue}` : '',
    '',
    `${ctaLabel}: ${safeUrl}`,
    '',
    'This is an automated transactional notification from Bhumi-Go.'
  ].filter(Boolean).join('\n');

  return { html, plainText };
}

function doGet() {
  return jsonResponse_({
    ok: true,
    service: 'Bhumi-Go Gmail Relay Active',
    secretConfigured: Boolean(getWebhookSecret_())
  });
}

function doPost(e) {
  try {
    const expectedSecret = getWebhookSecret_();
    if (!expectedSecret) {
      return jsonResponse_({
        ok: false,
        error: 'WEBHOOK_SECRET Script Property is not configured in Apps Script.'
      });
    }

    const raw = e && e.postData && e.postData.contents ? String(e.postData.contents) : '';
    const data = raw ? JSON.parse(raw) : {};
    const incomingSecret = String(data.secret || data.secretKey || '').trim();

    if (!incomingSecret || !constantTimeEquals_(incomingSecret, expectedSecret)) {
      return jsonResponse_({ ok: false, error: 'Unauthorized webhook secret' });
    }

    const to = String(data.to || '').trim();
    const subject = String(data.subject || 'Bhumi-Go Account Update')
      .replace(/[\r\n]+/g, ' ')
      .trim()
      .slice(0, 140);

    if (!to || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(to)) {
      return jsonResponse_({ ok: false, error: 'Invalid recipient email address' });
    }

    let htmlBody = String(data.htmlBody || '');
    let textBody = String(data.textBody || '');

    if (!htmlBody) {
      const built = buildColorfulEmail_({
        title: data.title || subject,
        badge: data.badge || '0% Brokerage Verified',
        greeting: data.greeting || 'Namaste,',
        message: data.message || '',
        highlightLabel: data.highlightLabel || '',
        highlightValue: data.highlightValue || '',
        ctaLabel: data.ctaLabel || 'Open Bhumi-Go',
        ctaUrl: data.ctaUrl || 'https://bhumi-go.pages.dev/'
      });
      htmlBody = built.html;
      textBody = textBody || built.plainText;
    }

    MailApp.sendEmail({
      to: to,
      subject: subject,
      body: textBody || subject,
      htmlBody: htmlBody,
      name: SENDER_NAME,
      replyTo: REPLY_TO_EMAIL
    });

    return jsonResponse_({ ok: true, delivered: true });
  } catch (err) {
    return jsonResponse_({
      ok: false,
      error: err && err.message ? err.message : String(err)
    });
  }
}
