/**
 * ============================================================================
 * BHUMI-GO CLOUDFLARE PAGES FUNCTION: /api/admin-gate (v3.7 — UNCUT)
 * - Verifies Firebase Auth ID Token via Official Firebase Identity Toolkit API
 *   (Fixes HTTP 401 "Unauthorized Google Account" caused by OAuth2 tokeninfo)
 * - Validates Master Admin Email & Passcode against encrypted Cloudflare Secrets
 * - Enforces Tamper-Proof 5-Attempt Lockout (30-minute cooldown) via HMAC Cookie
 * - Issues Signed HttpOnly Session Proof on Successful Verification
 * ============================================================================
 */

const MAX_ATTEMPTS = 5;
const LOCKOUT_SECONDS = 1800; // 30 minutes
const COOKIE_NAME = 'bg_admin_gate_state';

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
      .replace(/([{,]\s*)([a-zA-Z0-9_]+)\s:/g, '$1"$2":')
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
 * Verifies Firebase Auth ID Token using official Firebase Identity Toolkit REST API
 */
async function verifyFirebaseAuthIdToken(idToken, firebaseApiKey) {
  if (!idToken || typeof idToken !== 'string' || !firebaseApiKey) return null;

  try {
    const res = await fetch(
      `https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${encodeURIComponent(firebaseApiKey)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ idToken })
      }
    );

    if (!res.ok) return null;
    const data = await res.json();
    const userRec = Array.isArray(data.users) && data.users.length > 0 ? data.users[0] : null;
    if (!userRec || !userRec.email || userRec.disabled === true) return null;

    return {
      uid: String(userRec.localId || ''),
      email: String(userRec.email || '').toLowerCase().trim()
    };
  } catch (e) {
    return null;
  }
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
      env && env.SESSION_SIGNING_SECRET
        ? String(env.SESSION_SIGNING_SECRET)
        : 'bhumigo-default-edge-signing-key-2026';

    const expectedEmail =
      env && env.MASTER_ADMIN_EMAIL
        ? String(env.MASTER_ADMIN_EMAIL).toLowerCase().trim()
        : '';

    const expectedPasscode =
      env && env.MASTER_ADMIN_PASSCODE
        ? String(env.MASTER_ADMIN_PASSCODE).trim()
        : '';

    const parsedFb = parseFlexibleConfig(env && env.FIREBASE_WEB_CONFIG ? String(env.FIREBASE_WEB_CONFIG) : '');
    const firebaseApiKey = parsedFb && parsedFb.apiKey ? String(parsedFb.apiKey).trim() : '';

    if (!expectedEmail || !expectedPasscode || !firebaseApiKey) {
      return new Response(
        JSON.stringify({
          ok: false,
          locked: false,
          message:
            'Cloudflare Secrets mein FIREBASE_WEB_CONFIG, MASTER_ADMIN_EMAIL aur MASTER_ADMIN_PASSCODE save karke Redeploy karein.'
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
    const passcode = String(body.passcode || '').trim();

    const verifiedGoogle = await verifyFirebaseAuthIdToken(idToken, firebaseApiKey);
    if (!verifiedGoogle) {
      return new Response(
        JSON.stringify({
          ok: false,
          locked: false,
          message: 'Google session expire ho gaya hai — ek baar Sign Out karke dobara Google se login karein.'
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

      return new Response(
        JSON.stringify({
          ok: false,
          locked: shouldLock,
          attemptsLeft,
          message: shouldLock
            ? '🚫 5/5 galat attempts! Security ke liye Master Admin Gate 30 minute ke liye lock kar diya gaya hai.'
            : !emailMatch
            ? `Unauthorized Google Account (${verifiedGoogle.email}). Sirf Master Admin Gmail allowed hai (${attemptsLeft} attempts left).`
            : `Galat Security Passcode! (${attemptsLeft} attempts left).`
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
}u
