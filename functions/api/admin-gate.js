/**
 * ============================================================================
 * BHUMI-GO CLOUDFLARE PAGES FUNCTION: /api/admin-gate
 * - Verifies Google / Firebase ID Token at Cloudflare Edge
 * - Matches verified identity against encrypted MASTER_ADMIN_EMAIL / UID secrets
 * - Enforces strict 5-Attempt Lockout (KV + HMAC-Signed HttpOnly Cookie)
 * ============================================================================
 */

const MAX_ATTEMPTS = 5;
const LOCKOUT_SECONDS = 1800; // 30 minutes hard lockout after 5 failed tries

async function hmacSign(secret, message) {
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey(
    'raw',
    enc.encode(secret || 'bhumigo-fallback-hmac-key'),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );
  const sig = await crypto.subtle.sign('HMAC', key, enc.encode(message));
  return Array.from(new Uint8Array(sig))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

function parseCookies(cookieHeader) {
  const out = {};
  if (!cookieHeader) return out;
  cookieHeader.split(';').forEach((part) => {
    const idx = part.indexOf('=');
    if (idx > -1) {
      const k = part.slice(0, idx).trim();
      const v = part.slice(idx + 1).trim();
      out[k] = v;
    }
  });
  return out;
}

async function readAttemptState(request, env, clientKey) {
  // 1. Prefer Cloudflare KV if bound as BHUMIGO_SEC_KV
  if (env && env.BHUMIGO_SEC_KV) {
    try {
      const raw = await env.BHUMIGO_SEC_KV.get(`admin_lock:${clientKey}`);
      if (raw) return JSON.parse(raw);
    } catch (e) {}
  }

  // 2. Fallback: HMAC-signed HttpOnly cookie (cannot be tampered with via JS/localStorage)
  const cookies = parseCookies(request.headers.get('Cookie'));
  const token = cookies['bg_adm_guard'];
  if (!token) return { attempts: 0, lockedUntil: 0 };

  const [payloadB64, sig] = token.split('.');
  if (!payloadB64 || !sig) return { attempts: 0, lockedUntil: 0 };

  const expectedSig = await hmacSign(env?.SESSION_SIGNING_SECRET, payloadB64);
  if (sig !== expectedSig) {
    // Tampered cookie immediately triggers lockout
    return { attempts: MAX_ATTEMPTS, lockedUntil: Date.now() + LOCKOUT_SECONDS * 1000 };
  }

  try {
    return JSON.parse(atob(payloadB64));
  } catch (e) {
    return { attempts: 0, lockedUntil: 0 };
  }
}

async function writeAttemptCookie(env, stateObj) {
  const payloadB64 = btoa(JSON.stringify(stateObj));
  const sig = await hmacSign(env?.SESSION_SIGNING_SECRET, payloadB64);
  return `bg_adm_guard=${payloadB64}.${sig}; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=${LOCKOUT_SECONDS}`;
}

export async function onRequestPost(context) {
  const { request, env } = context;
  const ip = request.headers.get('CF-Connecting-IP') || 'unknown-ip';
  const clientKey = ip.replace(/[^a-zA-Z0-9.:]/g, '_');

  const baseHeaders = {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store'
  };

  try {
    const state = await readAttemptState(request, env, clientKey);
    const now = Date.now();

    if (state.lockedUntil && now < state.lockedUntil) {
      const minsLeft = Math.ceil((state.lockedUntil - now) / 60000);
      return new Response(
        JSON.stringify({
          ok: false,
          locked: true,
          attemptsLeft: 0,
          message: `Security Lock Active: 5 galat attempts ke karan Admin Panel ${minsLeft} minute ke liye lock hai.`
        }),
        { status: 429, headers: baseHeaders }
      );
    }

    const body = await request.json();
    const idToken = String(body?.idToken || '').trim();
    const passcode = String(body?.passcode || '').trim();

    if (!idToken || !passcode) {
      return new Response(
        JSON.stringify({
          ok: false,
          message: 'Google Direct Login aur Admin Security Passcode dono zaroori hain.'
        }),
        { status: 400, headers: baseHeaders }
      );
    }

    // Verify Google/Firebase ID Token with Google's official token verification endpoint
    let verifiedEmail = '';
    let verifiedUid = '';
    let firebaseCfg = null;

    if (env && env.FIREBASE_WEB_CONFIG) {
      try {
        firebaseCfg = JSON.parse(env.FIREBASE_WEB_CONFIG);
      } catch (e) {}
    }

    if (firebaseCfg && firebaseCfg.apiKey) {
      const lookupRes = await fetch(
        `https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${encodeURIComponent(firebaseCfg.apiKey)}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ idToken })
        }
      );

      if (lookupRes.ok) {
        const lookupData = await lookupRes.json();
        const userRecord = lookupData?.users?.[0];
        if (userRecord && userRecord.emailVerified) {
          verifiedEmail = String(userRecord.email || '').toLowerCase();
          verifiedUid = String(userRecord.localId || '');
        }
      }
    }

    const expectedEmail = String(env?.MASTER_ADMIN_EMAIL || '').toLowerCase().trim();
    const expectedUid = String(env?.MASTER_ADMIN_UID || '').trim();
    const expectedPass = String(env?.MASTER_ADMIN_PASSCODE || '').trim();

    const emailMatched = expectedEmail && verifiedEmail && verifiedEmail === expectedEmail;
    const uidMatched = expectedUid && verifiedUid && verifiedUid === expectedUid;
    const identityOk = emailMatched || uidMatched;
    const passcodeOk = expectedPass && passcode === expectedPass;

    if (!identityOk || !passcodeOk) {
      const nextAttempts = (state.attempts || 0) + 1;
      const isNowLocked = nextAttempts >= MAX_ATTEMPTS;
      const nextState = {
        attempts: nextAttempts,
        lockedUntil: isNowLocked ? now + LOCKOUT_SECONDS * 1000 : 0
      };

      if (env && env.BHUMIGO_SEC_KV) {
        await env.BHUMIGO_SEC_KV.put(`admin_lock:${clientKey}`, JSON.stringify(nextState), {
          expirationTtl: LOCKOUT_SECONDS
        });
      }

      const cookieStr = await writeAttemptCookie(env, nextState);
      const remaining = Math.max(0, MAX_ATTEMPTS - nextAttempts);

      return new Response(
        JSON.stringify({
          ok: false,
          locked: isNowLocked,
          attemptsLeft: remaining,
          message: isNowLocked
            ? '5/5 Attempts Failed! Admin Panel 30 minute ke liye lock kar diya gaya hai.'
            : `Unauthorized! Sirf ${remaining} attempt bache hain.`
        }),
        {
          status: 403,
          headers: {
            ...baseHeaders,
            'Set-Cookie': cookieStr
          }
        }
      );
    }

    // Success: Reset attempt counter & issue verified admin session proof
    const resetState = { attempts: 0, lockedUntil: 0 };
    if (env && env.BHUMIGO_SEC_KV) {
      await env.BHUMIGO_SEC_KV.delete(`admin_lock:${clientKey}`);
    }
    const cleanCookie = await writeAttemptCookie(env, resetState);
    const adminSessionSig = await hmacSign(env?.SESSION_SIGNING_SECRET, `${verifiedUid}:${now}`);

    return new Response(
      JSON.stringify({
        ok: true,
        role: 'master_admin',
        uid: verifiedUid,
        email: verifiedEmail,
        sessionProof: `${now}.${adminSessionSig}`
      }),
      {
        status: 200,
        headers: {
          ...baseHeaders,
          'Set-Cookie': cleanCookie
        }
      }
    );
  } catch (err) {
    return new Response(
      JSON.stringify({ ok: false, message: 'Edge verification error' }),
      { status: 500, headers: baseHeaders }
    );
  }
}
