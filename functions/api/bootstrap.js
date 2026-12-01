/**
 * ============================================================================
 * BHUMI-GO CLOUDFLARE PAGES FUNCTION: /api/bootstrap
 * - Reads encrypted Cloudflare Secrets at runtime (Zero secrets in GitHub repo)
 * - Returns safe public Firebase Web Config + Edge Security Nonce + Server Time
 * - Never exposes MASTER_ADMIN_EMAIL, MASTER_ADMIN_UID, or Admin Passcode
 * ============================================================================
 */

export async function onRequestGet(context) {
  const { env, request } = context;

  const corsHeaders = {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store, no-cache, must-revalidate, max-age=0',
    'X-Content-Type-Options': 'nosniff',
    'X-Frame-Options': 'DENY'
  };

  try {
    // Parse FIREBASE_WEB_CONFIG from Cloudflare Pages Encrypted Environment Variables
    let firebaseConfig = null;
    if (env && env.FIREBASE_WEB_CONFIG) {
      try {
        const parsed = JSON.parse(env.FIREBASE_WEB_CONFIG);
        if (parsed && parsed.apiKey && parsed.projectId && parsed.authDomain) {
          firebaseConfig = {
            apiKey: String(parsed.apiKey),
            authDomain: String(parsed.authDomain),
            projectId: String(parsed.projectId),
            storageBucket: parsed.storageBucket ? String(parsed.storageBucket) : '',
            messagingSenderId: parsed.messagingSenderId ? String(parsed.messagingSenderId) : '',
            appId: parsed.appId ? String(parsed.appId) : ''
          };
        }
      } catch (parseErr) {
        firebaseConfig = null;
      }
    }

    const cfRay = request.headers.get('cf-ray') || `bg-${Date.now()}`;
    const country = request.cf && request.cf.country ? request.cf.country : 'IN';

    const payload = {
      ok: true,
      appName: 'Bhumi-Go',
      version: '2.0.0-secure',
      serverTimestamp: new Date().toISOString(),
      region: country,
      rayId: cfRay,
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
