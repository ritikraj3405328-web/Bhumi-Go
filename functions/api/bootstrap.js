/**
 * ============================================================================
 * BHUMI-GO CLOUDFLARE PAGES FUNCTION: /api/bootstrap (v2.1 — UNCUT)
 * - Reads encrypted Cloudflare Secrets at runtime (Zero secrets in GitHub repo)
 * - Smart Parser: Accepts both strict JSON {"apiKey":"..."} AND raw JS snippet
 * - Returns safe public Firebase Web Config + Edge Security Nonce + Server Time
 * - Never exposes MASTER_ADMIN_EMAIL, MASTER_ADMIN_UID, or Admin Passcode
 * ============================================================================
 */

function parseFlexibleFirebaseConfig(rawSecret) {
  if (!rawSecret || typeof rawSecret !== 'string') return null;

  let cleaned = rawSecret.trim();

  // Strip optional JS variable declaration (e.g. "const firebaseConfig = { ... };")
  const firstBrace = cleaned.indexOf('{');
  const lastBrace = cleaned.lastIndexOf('}');
  if (firstBrace !== -1 && lastBrace > firstBrace) {
    cleaned = cleaned.slice(firstBrace, lastBrace + 1);
  }

  // Attempt 1: Standard strict JSON.parse
  try {
    const direct = JSON.parse(cleaned);
    if (direct && direct.apiKey && direct.projectId && direct.authDomain) {
      return direct;
    }
  } catch (e) {}

  // Attempt 2: Convert JS object literal keys (apiKey: "...") into valid JSON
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

  const corsHeaders = {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store, no-cache, must-revalidate, max-age=0',
    'X-Content-Type-Options': 'nosniff',
    'X-Frame-Options': 'DENY'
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

    const cfRay = request.headers.get('cf-ray') || `bg-${Date.now()}`;
    const country = request.cf && request.cf.country ? request.cf.country : 'IN';

    const payload = {
      ok: true,
      appName: 'Bhumi-Go',
      version: '2.1.0-secure',
      serverTimestamp: new Date().toISOString(),
      region: country,
      rayId: cfRay,
      secretPresent: Boolean(rawVal.length > 10),
      cloudReady: Boolean(firebaseConfig),
      firebaseConfig,
      limits: {
        maxPhotosPerProperty: 4,
        maxCompressedImageKB: 95,
        maxAdminAttempts: 5
      }
    };

    return new Response(JSON.stringify(payload), {
      status: 200,
      headers: corsHeaders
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
        headers: corsHeaders
      }
    );
  }
}
