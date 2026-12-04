/**
 * ============================================================================
 * BHUMI-GO CLOUDFLARE PAGES FUNCTION: /api/admin-gate (v4.1 — HARDENED)
 * - Supports ADMIN_USERNAME, ADMIN_PASSWORD_HASH ($2a$/$2b$/$2y$ & pbkdf2_sha256$),
 *   ADMIN_ALERT_EMAIL, SESSION_SIGNING_SECRET, and FIREBASE_WEB_CONFIG
 * - Preserves optional backwards compatibility for MASTER_ADMIN_EMAIL / MASTER_ADMIN_PASSCODE
 * - Enforces Same-Origin check + Tamper-Proof 5-Attempt Lockout (30-min HMAC cookie)
 * - Issues Signed HttpOnly Session Cookie + Session Proof Token
 * ============================================================================
 */

const MAX_ATTEMPTS = 5;
const LOCKOUT_SECONDS = 1800; // 30 minutes
const COOKIE_NAME = 'bg_admin_gate_state';
const SESSION_COOKIE_NAME = 'bg_admin_session';

const BCRYPT_ALPHA = './ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
const BCRYPT_LOOKUP = new Int8Array(128).fill(-1);
for (let i = 0; i < BCRYPT_ALPHA.length; i++) {
  BCRYPT_LOOKUP[BCRYPT_ALPHA.charCodeAt(i)] = i;
}

let cachedPiTables = null;

function getBlowfishInitialTables() {
  if (cachedPiTables) return cachedPiTables;

  // Compute fractional 32-bit hex digits of Pi via Machin's formula
  const totalWords = 1042;
  const guardBits = 64n;
  const scale = 1n << (BigInt(totalWords * 32) + guardBits);

  const arctanInv = (inv) => {
    const invSq = BigInt(inv) * BigInt(inv);
    let term = scale / BigInt(inv);
    let sum = term;
    let k = 1n;
    while (term !== 0n) {
      term = -(term / invSq);
      const contrib = term / (2n * k + 1n);
      if (contrib === 0n) break;
      sum += contrib;
      k += 1n;
    }
    return sum;
  };

  const piScaled = (4n * arctanInv(5) - arctanInv(239)) * 4n;
  const mask = (1n << BigInt(totalWords * 32)) - 1n;
  const frac = (piScaled >> guardBits) & mask;

  const P = new Int32Array(18);
  const S = new Int32Array(1024);
  for (let i = 0; i < totalWords; i++) {
    const bitOffset = BigInt((totalWords - 1 - i) * 32);
    const word = Number((frac >> bitOffset) & 0xffffffffn) | 0;
    if (i < 18) P[i] = word;
    else S[i - 18] = word;
  }

  cachedPiTables = { P, S };
  return cachedPiTables;
}

function decodeRadix64(str, maxBytes) {
  const bytes = [];
  let idx = 0;
  const val = (pos) => {
    const code = str.charCodeAt(pos);
    return code < 128 ? BCRYPT_LOOKUP[code] : -1;
  };
  while (idx < str.length - 1 && bytes.length < maxBytes) {
    const c1 = val(idx++);
    const c2 = val(idx++);
    if (c1 < 0 || c2 < 0) break;
    bytes.push(((c1 << 2) | ((c2 & 0x30) >> 4)) & 0xff);
    if (bytes.length >= maxBytes || idx >= str.length) break;
    const c3 = val(idx++);
    if (c3 < 0) break;
    bytes.push((((c2 & 0x0f) << 4) | ((c3 & 0x3c) >> 2)) & 0xff);
    if (bytes.length >= maxBytes || idx >= str.length) break;
    const c4 = val(idx++);
    if (c4 < 0) break;
    bytes.push((((c3 & 0x03) << 6) | c4) & 0xff);
  }
  return Uint8Array.from(bytes);
}

function encodeRadix64(bytes, len) {
  let out = '';
  let i = 0;
  while (i < len) {
    let c1 = bytes[i++] & 0xff;
    out += BCRYPT_ALPHA[(c1 >> 2) & 0x3f];
    c1 = (c1 & 0x03) << 4;
    if (i >= len) {
      out += BCRYPT_ALPHA[c1 & 0x3f];
      break;
    }
    let c2 = bytes[i++] & 0xff;
    c1 |= (c2 >> 4) & 0x0f;
    out += BCRYPT_ALPHA[c1 & 0x3f];
    c1 = (c2 & 0x0f) << 2;
    if (i >= len) {
      out += BCRYPT_ALPHA[c1 & 0x3f];
      break;
    }
    c2 = bytes[i++] & 0xff;
    c1 |= (c2 >> 6) & 0x03;
    out += BCRYPT_ALPHA[c1 & 0x3f];
    out += BCRYPT_ALPHA[c2 & 0x3f];
  }
  return out;
}

function readCyclicWord(buf, cursor) {
  let word = 0;
  for (let i = 0; i < 4; i++) {
    word = (word << 8) | (buf[cursor.i] & 0xff);
    cursor.i = (cursor.i + 1) % buf.length;
  }
  return word | 0;
}

function blowfishBlock(P, S, block, offset) {
  let left = block[offset];
  let right = block[offset + 1];
  left ^= P[0];

  for (let r = 0; r <= 14; r += 2) {
    let f = S[left >>> 24];
    f = (f + S[0x100 | ((left >> 16) & 0xff)]) | 0;
    f ^= S[0x200 | ((left >> 8) & 0xff)];
    f = (f + S[0x300 | (left & 0xff)]) | 0;
    right ^= f ^ P[r + 1];

    f = S[right >>> 24];
    f = (f + S[0x100 | ((right >> 16) & 0xff)]) | 0;
    f ^= S[0x200 | ((right >> 8) & 0xff)];
    f = (f + S[0x300 | (right & 0xff)]) | 0;
    left ^= f ^ P[r + 2];
  }

  block[offset] = right ^ P[17];
  block[offset + 1] = left;
}

function expandKey(P, S, keyBytes, saltBytes) {
  const kPos = { i: 0 };
  for (let i = 0; i < 18; i++) {
    P[i] ^= readCyclicWord(keyBytes, kPos);
  }

  const pair = new Int32Array(2);
  const sPos = { i: 0 };
  for (let i = 0; i < 18; i += 2) {
    if (saltBytes) {
      pair[0] ^= readCyclicWord(saltBytes, sPos);
      pair[1] ^= readCyclicWord(saltBytes, sPos);
    }
    blowfishBlock(P, S, pair, 0);
    P[i] = pair[0];
    P[i + 1] = pair[1];
  }
  for (let i = 0; i < 1024; i += 2) {
    if (saltBytes) {
      pair[0] ^= readCyclicWord(saltBytes, sPos);
      pair[1] ^= readCyclicWord(saltBytes, sPos);
    }
    blowfishBlock(P, S, pair, 0);
    S[i] = pair[0];
    S[i + 1] = pair[1];
  }
}

function verifyBcryptPassword(password, storedHash) {
  if (typeof password !== 'string' || typeof storedHash !== 'string') return false;
  if (!/^\$2[aby]\$\d{2}\$[./A-Za-z0-9]{53}$/.test(storedHash)) return false;

  const rounds = parseInt(storedHash.slice(4, 6), 10);
  if (rounds < 4 || rounds > 14) return false;

  const saltBytes = decodeRadix64(storedHash.slice(7, 29), 16);
  if (saltBytes.length !== 16) return false;

  const utf8 = new TextEncoder().encode(password);
  const clipped = utf8.length > 72 ? utf8.slice(0, 72) : utf8;
  const key = new Uint8Array(clipped.length + 1);
  key.set(clipped);
  key[clipped.length] = 0;

  const initial = getBlowfishInitialTables();
  const P = new Int32Array(initial.P);
  const S = new Int32Array(initial.S);

  expandKey(P, S, key, saltBytes);
  const totalIter = 1 << rounds;
  for (let i = 0; i < totalIter; i++) {
    expandKey(P, S, key, null);
    expandKey(P, S, saltBytes, null);
  }

  // Standard 24-byte magic ciphertext ("OrpheanBeholderScryDoubt")
  const ctext = Int32Array.from([
    0x4f727068, 0x65616e42, 0x65686f6c, 0x64657253, 0x63727944, 0x6f756274
  ]);
  for (let i = 0; i < 64; i++) {
    blowfishBlock(P, S, ctext, 0);
    blowfishBlock(P, S, ctext, 2);
    blowfishBlock(P, S, ctext, 4);
  }

  const outBytes = new Uint8Array(24);
  for (let i = 0, j = 0; i < 6; i++) {
    outBytes[j++] = (ctext[i] >> 24) & 0xff;
    outBytes[j++] = (ctext[i] >> 16) & 0xff;
    outBytes[j++] = (ctext[i] >> 8) & 0xff;
    outBytes[j++] = ctext[i] & 0xff;
  }

  const candidate = storedHash.slice(0, 29) + encodeRadix64(outBytes, 23);
  return constantTimeEquals(candidate, storedHash);
}

async function verifyPbkdf2Hash(password, storedHash) {
  const parts = String(storedHash || '').split('$');
  if (parts.length !== 4 || parts[0] !== 'pbkdf2_sha256') return false;
  const iterations = Number(parts[1]);
  const saltHex = parts[2];
  const expectedHex = parts[3].toLowerCase();
  if (!Number.isFinite(iterations) || iterations < 10000 || iterations > 500000) return false;
  if (!/^[0-9a-f]+$/i.test(saltHex) || !/^[0-9a-f]+$/i.test(expectedHex)) return false;

  const saltBytes = Uint8Array.from(saltHex.match(/.{1,2}/g).map((b) => parseInt(b, 16)));
  const enc = new TextEncoder();
  const baseKey = await crypto.subtle.importKey('raw', enc.encode(password), 'PBKDF2', false, ['deriveBits']);
  const derived = await crypto.subtle.deriveBits(
    { name: 'PBKDF2', hash: 'SHA-256', salt: saltBytes, iterations },
    baseKey,
    (expectedHex.length / 2) * 8
  );
  const actualHex = Array.from(new Uint8Array(derived))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
  return constantTimeEquals(actualHex, expectedHex);
}

async function verifyStoredPasswordHash(password, storedHash) {
  if (!password || !storedHash) return false;
  if (storedHash.startsWith('pbkdf2_sha256$')) {
    return verifyPbkdf2Hash(password, storedHash);
  }
  if (/^\$2[aby]\$/.test(storedHash)) {
    return verifyBcryptPassword(password, storedHash);
  }
  return false;
}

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

async function verifyFirebaseAuthIdToken(idToken, firebaseApiKey, expectedProjectId) {
  if (!idToken || typeof idToken !== 'string') return null;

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

function randomHex(byteLen = 24) {
  const bytes = new Uint8Array(byteLen);
  crypto.getRandomValues(bytes);
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

export async function onRequestPost(context) {
  const { env, request } = context;

  const baseHeaders = {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store, no-cache, must-revalidate, max-age=0',
    'X-Content-Type-Options': 'nosniff'
  };

  if (!verifySameOrigin(request, env)) {
    return new Response(JSON.stringify({ ok: false, message: 'Cross-origin request blocked.' }), {
      status: 403,
      headers: baseHeaders
    });
  }

  try {
    const signingSecret =
      cleanSecretString(env && env.SESSION_SIGNING_SECRET) || randomHex(32);

    const expectedUsername = cleanSecretString(env && env.ADMIN_USERNAME);
    const expectedPasswordHash = cleanSecretString(env && env.ADMIN_PASSWORD_HASH);
    const expectedAlertEmail = cleanSecretString(
      (env && (env.ADMIN_ALERT_EMAIL || env.MASTER_ADMIN_EMAIL)) || ''
    ).toLowerCase();
    const legacyPasscode = cleanSecretString(env && env.MASTER_ADMIN_PASSCODE);

    if (!expectedPasswordHash && !legacyPasscode) {
      return new Response(
        JSON.stringify({
          ok: false,
          locked: false,
          message:
            'Cloudflare Dashboard > Settings > Variables and Secrets mein ADMIN_PASSWORD_HASH (aur ADMIN_USERNAME) save karke Retry Deployment karein.'
        }),
        { status: 503, headers: baseHeaders }
      );
    }

    const parsedFb = parseFlexibleConfig(env && env.FIREBASE_WEB_CONFIG ? String(env.FIREBASE_WEB_CONFIG) : '');
    const firebaseApiKey = parsedFb && parsedFb.apiKey ? String(parsedFb.apiKey).trim() : '';
    const expectedProjectId = parsedFb && parsedFb.projectId ? String(parsedFb.projectId).trim() : '';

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
    const usernameInput = String(body.username || '').trim();
    const idToken = String(body.idToken || '').trim();
    const passcode = cleanSecretString(body.passcode || body.password);

    if (!passcode || passcode.length > 72) {
      return new Response(
        JSON.stringify({
          ok: false,
          locked: false,
          message: 'Please enter a valid security password.'
        }),
        { status: 400, headers: baseHeaders }
      );
    }

    let verifiedGoogle = null;
    if (idToken) {
      verifiedGoogle = await verifyFirebaseAuthIdToken(idToken, firebaseApiKey, expectedProjectId);
    }

    // Identity check: supports ADMIN_USERNAME (with or without Google login) + ADMIN_ALERT_EMAIL / MASTER_ADMIN_EMAIL
    const usernameMatched = Boolean(
      expectedUsername &&
      usernameInput &&
      constantTimeEquals(usernameInput.toUpperCase(), expectedUsername.toUpperCase())
    );
    const emailMatched = Boolean(
      verifiedGoogle &&
      expectedAlertEmail &&
      constantTimeEquals(verifiedGoogle.email, expectedAlertEmail)
    );

    const identityValid = expectedUsername
      ? usernameInput
        ? usernameMatched
        : emailMatched
      : emailMatched || Boolean(expectedPasswordHash && usernameInput);

    // Password check: ADMIN_PASSWORD_HASH (bcrypt / pbkdf2_sha256) or optional legacy MASTER_ADMIN_PASSCODE
    let passwordValid = false;
    if (expectedPasswordHash) {
      passwordValid = await verifyStoredPasswordHash(passcode, expectedPasswordHash);
    } else if (legacyPasscode) {
      passwordValid = constantTimeEquals(passcode, legacyPasscode);
    }

    if (!identityValid || !passwordValid) {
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

      const exactReason = !identityValid
        ? `Admin Username ya Google email mismatch (${attemptsLeft} attempts left).`
        : `Galat Security Password! Dubara check karein (${attemptsLeft} attempts left).`;

      return new Response(
        JSON.stringify({
          ok: false,
          locked: shouldLock,
          attemptsLeft,
          message: shouldLock
            ? '5/5 galat attempts! Security ke liye Master Admin Gate 30 minute ke liye lock kar diya gaya hai.'
            : exactReason
        }),
        { status: shouldLock ? 429 : 401, headers }
      );
    }

    const activeUsername = expectedUsername || usernameInput || 'Master Admin';
    const activeEmail = (verifiedGoogle && verifiedGoogle.email) || expectedAlertEmail || '';
    const activeUid = (verifiedGoogle && verifiedGoogle.uid) || `admin_${activeUsername}`;

    const cleanCookieVal = await encodeSignedState(signingSecret, { fails: 0, lockUntil: 0 });
    const sessionToken = await encodeSignedState(signingSecret, {
      u: activeUsername,
      e: activeEmail,
      exp: nowSec + 3600
    });
    const sessionProof = await hmacSign(
      signingSecret,
      `${activeUsername}:${activeEmail}:${nowSec}`
    );

    const headers = new Headers(baseHeaders);
    headers.append(
      'Set-Cookie',
      `${COOKIE_NAME}=${cleanCookieVal}; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=3600`
    );
    headers.append(
      'Set-Cookie',
      `${SESSION_COOKIE_NAME}=${sessionToken}; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=3600`
    );

    return new Response(
      JSON.stringify({
        ok: true,
        locked: false,
        username: activeUsername,
        uid: activeUid,
        email: activeEmail,
        sessionToken,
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
