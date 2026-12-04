/**
 * ============================================================================
 * BHUMI-GO CLOUDFLARE PAGES FUNCTION: /api/bootstrap (v4.1 — HARDENED)
 * - Reads encrypted Cloudflare Secrets at runtime (Zero secrets in GitHub repo)
 * - Flexible Parser: Supports strict JSON {"apiKey":"..."} & JS object literals
 * - Exposes safe Firebase Web Config + emailServiceReady + adminSetupRequired
 * - Never exposes ADMIN_USERNAME, ADMIN_PASSWORD_HASH, ADMIN_ALERT_EMAIL,
 *   EMAIL_WEBHOOK_URL, EMAIL_WEBHOOK_SECRET, or SESSION_SIGNING_SECRET
 * ============================================================================
 */

function cleanSecretString(raw) {
  if (raw === null || raw === undefined) return '';
  return String(raw)
    .trim()
    .replace(/^["'`]+|["'`]+$/g, '')
    .trim();
}

function parseFlexibleFirebaseConfig(rawSecret) {
  if (!rawSecret || typeof rawSecret !== 'string') return null;

  let cleaned = rawSecret.trim();

  const firstBrace = cleaned.indexOf('{');
  const lastBrace = cleaned.lastIndexOf('}');
  if (firstBrace !== -1 && lastBrace > firstBrace) {
    cleaned = cleaned.slice(firstBrace, lastBrace + 1);
  }

  try {
    const direct = JSON.parse(cleaned);
    if (direct && direct.apiKey && direct.projectId && direct.authDomain) {
      return direct;
    }
  } catch (e) {}

  try {
    const jsonified = cleaned
      .replace(/\/\*[\s\S]*?\*\/|\/\/.*/g, '')
      .replace(/([{,]\s*)([a-zA-Z0-9_]+)\s*:/g, '$1"$2":')
      .replace(/'([^'\\]*(\\.[^'\\]*)*)'/g, '"$1"')
      .replace(/,\s*}/g, '}');

    const parsed = JSON.parse(jsonified);
    if (parsed && parsed.apiKey && parsed.projectId && parsed.authDomain) {
      return parsed;
    }
  } catch (e) {}

  return null;
}

export async function onRequestGet(context) {
  const { env, request } = context;

  const baseHeaders = {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store, no-cache, must-revalidate, max-age=0',
    'X-Content-Type-Options': 'nosniff'
  };

  try {
    const rawVal = env && env.FIREBASE_WEB_CONFIG ? String(env.FIREBASE_WEB_CONFIG) : '';
    const parsed = parseFlexibleFirebaseConfig(rawVal);

    let firebaseConfig = null;
    if (parsed) {
      firebaseConfig = {
        apiKey: String(parsed.apiKey).trim(),
        authDomain: String(parsed.authDomain).trim(),
        projectId: String(parsed.projectId).trim(),
        storageBucket: parsed.storageBucket ? String(parsed.storageBucket).trim() : '',
        messagingSenderId: parsed.messagingSenderId ? String(parsed.messagingSenderId).trim() : '',
        appId: parsed.appId ? String(parsed.appId).trim() : ''
      };
    }

    const hasAdminCredential = Boolean(
      cleanSecretString(env && env.ADMIN_PASSWORD_HASH) ||
      cleanSecretString(env && env.MASTER_ADMIN_PASSCODE)
    );
    const emailServiceReady = Boolean(
      cleanSecretString(env && env.EMAIL_WEBHOOK_URL) &&
      cleanSecretString(env && env.EMAIL_WEBHOOK_SECRET)
    );

    const cfRay = request.headers.get('cf-ray') || `bg-${Date.now()}`;
    const country = request.cf && request.cf.country ? request.cf.country : 'IN';

    const payload = {
      ok: true,
      appName: 'Bhumi-Go',
      version: '4.1.0-hardened',
      serverTimestamp: new Date().toISOString(),
      region: country,
      rayId: cfRay,
      secretPresent: Boolean(rawVal.length > 10),
      cloudReady: Boolean(firebaseConfig),
      firebaseConfig,
      adminSetupRequired: !hasAdminCredential,
      emailServiceReady,
      limits: {
        maxPhotosPerProperty: 4,
        maxCompressedImageKB: 95,
        maxAdminAttempts: 5
      }
    };

    return new Response(JSON.stringify(payload), {
      status: 200,
      headers: baseHeaders
    });
  } catch (err) {
    return new Response(
      JSON.stringify({
        ok: false,
        secretPresent: false,
        cloudReady: false,
        error: 'Bootstrap initialization failed'
      }),
      {
        status: 500,
        headers: baseHeaders
      }
    );
  }
}
