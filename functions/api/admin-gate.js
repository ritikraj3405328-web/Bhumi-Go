/**
 * ============================================================================
 * BHUMI-GO CLOUDFLARE PAGES FUNCTION: /api/admin-gate (v3.8 — UNCUT)
 * - Auto-strips accidental quotes ("..." / '...') & whitespace from Cloudflare
 *   Secrets (MASTER_ADMIN_EMAIL & MASTER_ADMIN_PASSCODE)
 * - Dual Firebase Token Verification (Identity Toolkit + Google SecureToken)
 * - Enforces Tamper-Proof 5-Attempt Lockout (30-minute cooldown) via HMAC Cookie
 * - Issues Signed HttpOnly Session Proof on Successful Verification
 * ============================================================================
 */

const MAX_ATTEMPTS = 5;
const LOCKOUT_SECONDS = 1800; // 30 minutes
const COOKIE_NAME = 'bg_admin_gate_state';

function cleanSecretString(raw) {
  if (raw === null || raw === undefined) return '';
  return String(raw)
    .trim()
    .replace(/^["'`]+|["'`]+$/g, '')
    .trim();
}

function parseFlexibleConfig(rawSecret) {
  if (!rawSecret || typeof rawSecret !== 'string') return null;
  let cleaned = rawSecret.trim();
  const firstBrace = cleaned.indexOf('{');
  const lastBrace = cleaned.lastIndexOf('}');
  if (firstBrace !== -1 && lastBrace > firstBrace) {
    cleaned = cleaned.slice(firstBrace, lastBrace + 1);
  }
  try {
    return JSON.parse(cleaned);
  } catch (e) {}
  try {
    const jsonified = cleaned
      .replace(/\/\*[\s\S]*?\*\/|\/\/.*/g, '')
      .replace(/([{,]\s*)([a-zA-Z0-9_]+)\s*:/g, '$1"$2":')
      .replace(/'([^'\\]*(\\.[^'\\]*)*)'/g, '"$1"')
      .replace(/,\s*}/g, '}');
    return JSON.parse(jsonified);
  } catch (e) {}
  return null;
}

function parseCookies(cookieHeader) {
  const map = {};
  if (!cookieHeader) return map;
  cookieHeader.split(';').forEach((part) => {
    const eq = part.indexOf('=');
    if (eq > 0) {
      const k = part.slice(0, eq).trim();
      const v = part.slice(eq + 1).trim();
      map[k] = v;
    }
  });
  return map;
}

function constantTimeEquals(a, b) {
  const strA = String(a || '');
  const strB = String(b || '');
  const len = Math.max(strA.length, strB.length);
  let mismatch = strA.length === strB.length ? 0 : 1;
  for (let i = 0; i < len; i++) {
    const ca = i < strA.length ? strA.charCodeAt(i) : 0;
    const cb = i < strB.length ? strB.charCodeAt(i) : 0;
    mismatch |= ca ^ cb;
  }
  return mismatch === 0;
}

async function hmacSign(secret, message) {
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey(
    'raw',
    enc.encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );
  const sig = await crypto.subtle.sign('HMAC', key, enc.encode(message));
  return Array.from(new Uint8Array(sig))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

async function encodeSignedState(secret, stateObj) {
  const json = JSON.stringify(stateObj);
  const b64 = btoa(json);
  const sig = await hmacSign(secret, b64);
  return `${b64}.${sig}`;
}

async function decodeSignedState(secret, rawCookie) {
  if (!rawCookie || !rawCookie.includes('.')) return { fails: 0, lockUntil: 0 };
  const [b64, sig] = rawCookie.split('.');
  const expectedSig = await hmacSign(secret, b64);
  if (!constantTimeEquals(sig, expectedSig)) {
    return { fails: 0, lockUntil: 0 };
  }
  try {
    const parsed = JSON.parse(atob(b64));
    return {
      fails: Number(parsed.fails) || 0,
      lockUntil: Number(parsed.lockUntil) || 0
    };
  } catch (e) {
    return { fails: 0, lockUntil: 0 };
  }
}

/**
 * Dual-Verification for Firebase Auth ID Token (Identity Toolkit + TokenInfo Fallback)
 */
async function verifyFirebaseAuthIdToken(idToken, firebaseApiKey, expectedProjectId) {
  if (!idToken || typeof idToken !== 'string') return null;

  // Method 1: Official Firebase Identity Toolkit accounts:lookup
  if (firebaseApiKey) {
    try {
      const res = await fetch(
        `https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${encodeURIComponent(firebaseApiKey)}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ idToken })
        }
      );

      if (res.ok) {
        const data = await res.json();
        const userRec = Array.isArray(data.users) && data.users.length > 0 ? data.users[0] : null;
        if (userRec && userRec.email && userRec.disabled !== true) {
          return {
            uid: String(userRec.localId || ''),
            email: String(userRec.email || '').toLowerCase().trim()
          };
        }
      }
    } catch (e) {}
  }

  // Method 2: Fallback Google TokenInfo Verification
  try {
    const res2 = await fetch(
      `https://oauth2.googleapis.com/tokeninfo?id_token=${encodeURIComponent(idToken)}`
    );
    if (res2.ok) {
      const claims = await res2.json();
      const nowSec = Math.floor(Date.now() / 1000);
      if (Number(claims.exp || 0) > nowSec && claims.email) {
        if (!expectedProjectId || claims.aud === expectedProjectId) {
          return {
            uid: String(claims.user_id || claims.sub || ''),
            email: String(claims.email || '').toLowerCase().trim()
          };
        }
      }
    }
  } catch (e) {}

  return null;
}

export async function onRequestPost(context) {
  const { env, request } = context;

  const baseHeaders = {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store, no-cache, must-revalidate, max-age=0',
    'X-Content-Type-Options': 'nosniff',
    'X-Frame-Options': 'DENY'
  };

  try {
    const signingSecret =
      cleanSecretString(env && env.SESSION_SIGNING_SECRET) ||
      'bhumigo-default-edge-signing-key-2026';

    const expectedEmail = cleanSecretString(env && env.MASTER_ADMIN_EMAIL).toLowerCase();
    const expectedPasscode = cleanSecretString(env && env.MASTER_ADMIN_PASSCODE);

    const parsedFb = parseFlexibleConfig(env && env.FIREBASE_WEB_CONFIG ? String(env.FIREBASE_WEB_CONFIG) : '');
    const firebaseApiKey = parsedFb && parsedFb.apiKey ? String(parsedFb.apiKey).trim() : '';
    const expectedProjectId = parsedFb && parsedFb.projectId ? String(parsedFb.projectId).trim() : '';

    if (!expectedEmail || !expectedPasscode) {
      return new Response(
        JSON.stringify({
          ok: false,
          locked: false,
          message:
            'Cloudflare Dashboard > Settings > Variables and Secrets mein MASTER_ADMIN_EMAIL aur MASTER_ADMIN_PASSCODE save karke Retry Deployment karein.'
        }),
        { status: 503, headers: baseHeaders }
      );
    }

    const cookies = parseCookies(request.headers.get('Cookie') || '');
    const gateState = await decodeSignedState(signingSecret, cookies[COOKIE_NAME]);
    const nowSec = Math.floor(Date.now() / 1000);

    if (gateState.lockUntil > nowSec) {
      const minsLeft = Math.ceil((gateState.lockUntil - nowSec) / 60);
      return new Response(
        JSON.stringify({
          ok: false,
          locked: true,
          attemptsLeft: 0,
          message: `Security Lockout: 5 galat attempts ke karan gate ${minsLeft} minute ke liye lock hai.`
        }),
        { status: 429, headers: baseHeaders }
      );
    }

    const body = await request.json().catch(() => ({}));
    const idToken = String(body.idToken || '').trim();
    const passcode = cleanSecretString(body.passcode);

    const verifiedGoogle = await verifyFirebaseAuthIdToken(idToken, firebaseApiKey, expectedProjectId);
    if (!verifiedGoogle) {
      return new Response(
        JSON.stringify({
          ok: false,
          locked: false,
          message: 'Google ID Token verify nahi ho paya — ek baar Sign Out karke dobara Google se login karein.'
        }),
        { status: 401, headers: baseHeaders }
      );
    }

    const emailMatch = constantTimeEquals(verifiedGoogle.email, expectedEmail);
    const passMatch = constantTimeEquals(passcode, expectedPasscode);

    if (!emailMatch || !passMatch) {
      const nextFails = (gateState.lockUntil > 0 ? 0 : gateState.fails) + 1;
      const shouldLock = nextFails >= MAX_ATTEMPTS;
      const nextLockUntil = shouldLock ? nowSec + LOCKOUT_SECONDS : 0;
      const attemptsLeft = Math.max(0, MAX_ATTEMPTS - nextFails);

      const signedCookieVal = await encodeSignedState(signingSecret, {
        fails: nextFails,
        lockUntil: nextLockUntil
      });

      const headers = new Headers(baseHeaders);
      headers.append(
        'Set-Cookie',
        `${COOKIE_NAME}=${signedCookieVal}; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=${LOCKOUT_SECONDS}`
      );

      const exactReason = !emailMatch
        ? `Cloudflare Secret MASTER_ADMIN_EMAIL (${expectedEmail.slice(0, 3)}***) aapke Gmail (${verifiedGoogle.email}) se match nahi kar raha (${attemptsLeft} attempts left).`
        : `Galat Security Passcode! Cloudflare Secret MASTER_ADMIN_PASSCODE check karein (${attemptsLeft} attempts left).`;

      return new Response(
        JSON.stringify({
          ok: false,
          locked: shouldLock,
          attemptsLeft,
          message: shouldLock
            ? '🚫 5/5 galat attempts! Security ke liye Master Admin Gate 30 minute ke liye lock kar diya gaya hai.'
            : exactReason
        }),
        { status: shouldLock ? 429 : 401, headers }
      );
    }

    // Success: Reset failed attempts & issue signed session proof
    const cleanCookieVal = await encodeSignedState(signingSecret, { fails: 0, lockUntil: 0 });
    const sessionProof = await hmacSign(
      signingSecret,
      `${verifiedGoogle.uid}:${verifiedGoogle.email}:${nowSec}`
    );

    const headers = new Headers(baseHeaders);
    headers.append(
      'Set-Cookie',
      `${COOKIE_NAME}=${cleanCookieVal}; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=3600`
    );

    return new Response(
      JSON.stringify({
        ok: true,
        locked: false,
        uid: verifiedGoogle.uid,
        email: verifiedGoogle.email,
        sessionProof,
        verifiedAt: new Date().toISOString()
      }),
      { status: 200, headers }
    );
  } catch (err) {
    return new Response(
      JSON.stringify({
        ok: false,
        locked: false,
        message: 'Edge gate verification error — please retry.'
      }),
      { status: 500, headers: baseHeaders }
    );
  }
}
