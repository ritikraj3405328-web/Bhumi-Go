import express from 'express';
import compression from 'compression';
import bcrypt from 'bcryptjs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { randomBytes, webcrypto } from 'node:crypto';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = Number(process.env.PORT) || 3000;
const HOST = '0.0.0.0';
const IS_PROD = process.env.NODE_ENV === 'production';

// Ephemeral in-memory fallback signing key (never hardcoded)
const EPHEMERAL_SIGNING_SECRET = randomBytes(32).toString('hex');

// First-run in-memory claimed admin hash (used ONLY when ADMIN_PASSWORD_HASH env var is unset)
let claimedAdminRecord = null;

// In-memory sliding-window rate limiter stores
const ipGateAttempts = new Map();
const ipEmailBuckets = new Map();
const adminTokenStore = new Map();

const MAX_ATTEMPTS = 5;
const LOCKOUT_SECONDS = 1800; // 30 minutes
const COOKIE_NAME = 'bg_admin_gate_state';
const SESSION_COOKIE_NAME = 'bg_admin_session';

app.disable('x-powered-by');
app.set('trust proxy', true);

// Fast gzip/brotli compression for sub-100ms transfer
app.use(compression({ threshold: 512 }));
app.use(express.json({ limit: '256kb' }));

// ============================================================================
// Security Lock #11 & #7: Production Security Headers + Strict CSP (XSS Lock)
// ============================================================================
app.use((req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('Permissions-Policy', 'camera=(self), microphone=(self), geolocation=(self)');
  res.setHeader('Cross-Origin-Opener-Policy', 'same-origin-allow-popups');
  res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
  res.setHeader(
    'Content-Security-Policy',
    [
      "default-src 'self'",
      "img-src 'self' data: blob: https:",
      "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
      "font-src 'self' data: https://fonts.gstatic.com",
      "script-src 'self' 'unsafe-inline' https://www.gstatic.com https://*.gstatic.com https://apis.google.com https://pagead2.googlesyndication.com",
      "connect-src 'self' https://*.googleapis.com https://*.gstatic.com https://accounts.google.com https://*.firebaseio.com wss://*.firebaseio.com https://identitytoolkit.googleapis.com https://securetoken.googleapis.com",
      "frame-src 'self' https://accounts.google.com https://*.firebaseapp.com https://googleads.g.doubleclick.net",
      "object-src 'none'",
      "base-uri 'self'",
      "form-action 'self'"
    ].join('; ')
  );
  next();
});

// ============================================================================
// Security Lock #10: Strict Origin / Same-Host Verification (No Wildcard CORS)
// ============================================================================
function getExpectedHosts(req) {
  const host = String(req.headers['x-forwarded-host'] || req.headers.host || '').toLowerCase();
  const extra = String(process.env.ALLOWED_ORIGINS || '')
    .split(',')
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean);
  return { host, extra };
}

function verifySameOriginMutation(req, res, next) {
  const origin = req.headers.origin;
  if (!origin) {
    return next();
  }
  try {
    const parsedOrigin = new URL(origin);
    const originHost = parsedOrigin.host.toLowerCase();
    const { host, extra } = getExpectedHosts(req);
    if (originHost === host || extra.includes(origin.toLowerCase()) || extra.includes(originHost)) {
      return next();
    }
  } catch (e) {}
  return res.status(403).json({ ok: false, error: 'Cross-origin request blocked.' });
}

// ============================================================================
// Shared Security Helpers
// ============================================================================
function getSigningSecret() {
  return cleanSecretString(process.env.SESSION_SIGNING_SECRET) || EPHEMERAL_SIGNING_SECRET;
}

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
  const key = await webcrypto.subtle.importKey(
    'raw',
    enc.encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );
  const sig = await webcrypto.subtle.sign('HMAC', key, enc.encode(message));
  return Array.from(new Uint8Array(sig))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

async function encodeSignedState(secret, stateObj) {
  const json = JSON.stringify(stateObj);
  const b64 = Buffer.from(json, 'utf8').toString('base64');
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
    const parsed = JSON.parse(Buffer.from(b64, 'base64').toString('utf8'));
    return {
      fails: Number(parsed.fails) || 0,
      lockUntil: Number(parsed.lockUntil) || 0
    };
  } catch (e) {
    return { fails: 0, lockUntil: 0 };
  }
}

function getClientIp(req) {
  return String(req.headers['cf-connecting-ip'] || req.ip || req.socket?.remoteAddress || 'unknown')
    .split(',')[0]
    .trim();
}

function checkBucketRateLimit(store, key, maxHits, windowMs) {
  const now = Date.now();
  const rec = store.get(key) || { count: 0, resetAt: now + windowMs };
  if (now > rec.resetAt) {
    store.set(key, { count: 1, resetAt: now + windowMs });
    return { allowed: true, retryAfterSec: 0 };
  }
  if (rec.count >= maxHits) {
    return { allowed: false, retryAfterSec: Math.ceil((rec.resetAt - now) / 1000) };
  }
  rec.count += 1;
  store.set(key, rec);
  return { allowed: true, retryAfterSec: 0 };
}

function buildCookieAttrs(req, maxAgeSec) {
  const isHttps = req.secure || req.headers['x-forwarded-proto'] === 'https';
  return isHttps
    ? `Path=/; HttpOnly; Secure; SameSite=None; Partitioned; Max-Age=${maxAgeSec}`
    : `Path=/; HttpOnly; SameSite=Lax; Max-Age=${maxAgeSec}`;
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

function getAdminAuthConfig() {
  const envUsername = cleanSecretString(process.env.ADMIN_USERNAME);
  const envPasswordHash = cleanSecretString(process.env.ADMIN_PASSWORD_HASH);
  const envLegacyPasscode = cleanSecretString(process.env.MASTER_ADMIN_PASSCODE);
  const envAlertEmail = cleanSecretString(process.env.ADMIN_ALERT_EMAIL || process.env.MASTER_ADMIN_EMAIL).toLowerCase();

  return {
    expectedUsername: envUsername,
    expectedPasswordHash: envPasswordHash,
    expectedLegacyPasscode: envLegacyPasscode,
    expectedEmail: envAlertEmail,
    hasConfiguredCredential: Boolean(envPasswordHash || envLegacyPasscode || claimedAdminRecord)
  };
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
  const baseKey = await webcrypto.subtle.importKey('raw', enc.encode(password), 'PBKDF2', false, ['deriveBits']);
  const derived = await webcrypto.subtle.deriveBits(
    { name: 'PBKDF2', hash: 'SHA-256', salt: saltBytes, iterations },
    baseKey,
    (expectedHex.length / 2) * 8
  );
  const actualHex = Array.from(new Uint8Array(derived))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
  return constantTimeEquals(actualHex, expectedHex);
}

async function verifyAdminSessionRequest(req) {
  const authHeader = String(req.headers.authorization || '');
  const bearerToken = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
  const cookies = parseCookies(req.headers.cookie || '');
  const token = bearerToken || cookies[SESSION_COOKIE_NAME] || '';
  if (!token) return null;

  const session = adminTokenStore.get(token);
  if (!session || session.expiresAt < Date.now()) {
    adminTokenStore.delete(token);
    return null;
  }
  return session;
}

// ============================================================================
// Colorful Anti-Spam Transactional Email Builder
// ============================================================================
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
      message: 'Your Google-verified Bhumi-Go account is active. Explore zero-brokerage rooms, flats, houses, and plots or list your own property free.',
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
      message: safeExtra || `A verified member has requested details for ${safeProp} in ${safeLoc}. Open your Bhumi-Go inbox to reply directly.`,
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

// ============================================================================
// API Route: GET /api/bootstrap
// ============================================================================
app.get('/api/bootstrap', (req, res) => {
  res.set({
    'Cache-Control': 'no-store, no-cache, must-revalidate, max-age=0'
  });

  try {
    const rawVal = process.env.FIREBASE_WEB_CONFIG ? String(process.env.FIREBASE_WEB_CONFIG) : '';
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

    const adminCfg = getAdminAuthConfig();
    const emailConfigured = Boolean(
      cleanSecretString(process.env.EMAIL_WEBHOOK_URL) &&
      cleanSecretString(process.env.EMAIL_WEBHOOK_SECRET)
    );

    res.status(200).json({
      ok: true,
      appName: 'Bhumi-Go',
      version: '4.0.0-hardened',
      serverTimestamp: new Date().toISOString(),
      region: 'IN',
      secretPresent: Boolean(rawVal.length > 10),
      cloudReady: Boolean(firebaseConfig),
      firebaseConfig,
      adminSetupRequired: !adminCfg.hasConfiguredCredential,
      emailServiceReady: emailConfigured,
      limits: {
        maxPhotosPerProperty: 4,
        maxCompressedImageKB: 95,
        maxAdminAttempts: MAX_ATTEMPTS
      }
    });
  } catch (err) {
    res.status(500).json({
      ok: false,
      secretPresent: false,
      cloudReady: false,
      error: 'Bootstrap initialization failed'
    });
  }
});

// ============================================================================
// API Route: POST /api/admin-claim (One-Time First-Run Setup when Env Unset)
// ============================================================================
app.post('/api/admin-claim', verifySameOriginMutation, async (req, res) => {
  res.set({ 'Cache-Control': 'no-store' });

  const cfg = getAdminAuthConfig();
  if (cfg.hasConfiguredCredential) {
    return res.status(409).json({
      ok: false,
      message: 'Admin credentials are already configured.'
    });
  }

  const username = sanitizeText(req.body?.username || '', 40);
  const password = String(req.body?.password || '');

  if (!username || username !== cfg.expectedUsername) {
    return res.status(400).json({
      ok: false,
      message: `Username must match configured admin username (${cfg.expectedUsername}).`
    });
  }

  if (password.length < 8 || password.length > 72) {
    return res.status(400).json({
      ok: false,
      message: 'Password must be 8 to 72 characters.'
    });
  }

  try {
    const hash = await bcrypt.hash(password, 12);
    claimedAdminRecord = {
      username,
      passwordHash: hash,
      claimedAt: new Date().toISOString()
    };
    return res.status(201).json({
      ok: true,
      message: 'Admin password hashed & claimed in server memory. Sign in now.'
    });
  } catch (err) {
    return res.status(500).json({ ok: false, message: 'Could not claim admin setup.' });
  }
});

// ============================================================================
// API Route: POST /api/admin-gate (Username + Bcrypt Hash + Google Token)
// ============================================================================
app.post('/api/admin-gate', verifySameOriginMutation, async (req, res) => {
  res.set({
    'Cache-Control': 'no-store, no-cache, must-revalidate, max-age=0'
  });

  try {
    const signingSecret = getSigningSecret();
    const cfg = getAdminAuthConfig();
    const clientIp = getClientIp(req);

    // Server-side IP lockout check
    const ipState = ipGateAttempts.get(clientIp) || { fails: 0, lockUntil: 0 };
    const cookies = parseCookies(req.headers.cookie || '');
    const cookieState = await decodeSignedState(signingSecret, cookies[COOKIE_NAME]);
    const nowSec = Math.floor(Date.now() / 1000);

    const activeLockUntil = Math.max(ipState.lockUntil || 0, cookieState.lockUntil || 0);
    if (activeLockUntil > nowSec) {
      const minsLeft = Math.ceil((activeLockUntil - nowSec) / 60);
      return res.status(429).json({
        ok: false,
        locked: true,
        attemptsLeft: 0,
        message: `Security Lockout: 5 failed attempts detected. Locked for ${minsLeft} minute(s).`
      });
    }

    if (!cfg.hasConfiguredCredential) {
      return res.status(503).json({
        ok: false,
        setupRequired: true,
        locked: false,
        message: 'ADMIN_PASSWORD_HASH is not set yet. Complete first-run setup or add it in Secrets.'
      });
    }

    const body = req.body || {};
    const usernameInput = sanitizeText(body.username || '', 64);
    const idToken = String(body.idToken || '').trim();
    const passcode = String(body.passcode || body.password || '').trim();

    if (!passcode || passcode.length > 72) {
      return res.status(400).json({
        ok: false,
        locked: false,
        message: 'Please enter a valid security password.'
      });
    }

    const parsedFb = parseFlexibleFirebaseConfig(
      process.env.FIREBASE_WEB_CONFIG ? String(process.env.FIREBASE_WEB_CONFIG) : ''
    );
    const firebaseApiKey = parsedFb && parsedFb.apiKey ? String(parsedFb.apiKey).trim() : '';
    const expectedProjectId = parsedFb && parsedFb.projectId ? String(parsedFb.projectId).trim() : '';

    let verifiedIdentity = null;
    if (idToken) {
      verifiedIdentity = await verifyFirebaseAuthIdToken(idToken, firebaseApiKey, expectedProjectId);
    }

    const claimedUsername = claimedAdminRecord ? claimedAdminRecord.username : '';
    const activeExpectedUsername = cfg.expectedUsername || claimedUsername;

    // Username or Google Email verification
    const usernameMatched = Boolean(
      activeExpectedUsername &&
      usernameInput &&
      constantTimeEquals(usernameInput.toUpperCase(), activeExpectedUsername.toUpperCase())
    );
    const emailMatched = Boolean(
      verifiedIdentity &&
      cfg.expectedEmail &&
      constantTimeEquals(verifiedIdentity.email, cfg.expectedEmail)
    );

    const identityValid = activeExpectedUsername
      ? usernameInput
        ? usernameMatched
        : emailMatched
      : emailMatched || Boolean(cfg.expectedPasswordHash && usernameInput);

    // Password verification (PBKDF2-SHA256, Bcrypt, or optional legacy constant-time fallback)
    const activeHash = cfg.expectedPasswordHash || (claimedAdminRecord ? claimedAdminRecord.passwordHash : '');
    let passwordValid = false;
    if (activeHash) {
      if (activeHash.startsWith('pbkdf2_sha256$')) {
        passwordValid = await verifyPbkdf2Hash(passcode, activeHash);
      } else {
        passwordValid = await bcrypt.compare(passcode, activeHash);
      }
    } else if (cfg.expectedLegacyPasscode) {
      passwordValid = constantTimeEquals(passcode, cfg.expectedLegacyPasscode);
    }

    if (!identityValid || !passwordValid) {
      const prevFails = Math.max(
        ipState.lockUntil > 0 ? 0 : ipState.fails,
        cookieState.lockUntil > 0 ? 0 : cookieState.fails
      );
      const nextFails = prevFails + 1;
      const shouldLock = nextFails >= MAX_ATTEMPTS;
      const nextLockUntil = shouldLock ? nowSec + LOCKOUT_SECONDS : 0;
      const attemptsLeft = Math.max(0, MAX_ATTEMPTS - nextFails);

      ipGateAttempts.set(clientIp, { fails: nextFails, lockUntil: nextLockUntil });

      const signedCookieVal = await encodeSignedState(signingSecret, {
        fails: nextFails,
        lockUntil: nextLockUntil
      });

      res.setHeader('Set-Cookie', `${COOKIE_NAME}=${signedCookieVal}; ${buildCookieAttrs(req, LOCKOUT_SECONDS)}`);

      return res.status(shouldLock ? 429 : 401).json({
        ok: false,
        locked: shouldLock,
        attemptsLeft,
        message: shouldLock
          ? '5/5 invalid attempts! Master Admin Gate locked for 30 minutes.'
          : !identityValid
          ? `Username or Google account mismatch (${attemptsLeft} attempts left).`
          : `Incorrect password (${attemptsLeft} attempts left).`
      });
    }

    // Success: reset attempts & issue cryptographically random Bearer session token
    ipGateAttempts.delete(clientIp);
    const activeUsername = activeExpectedUsername || usernameInput || 'Master Admin';
    const cleanCookieVal = await encodeSignedState(signingSecret, { fails: 0, lockUntil: 0 });
    const sessionToken = randomBytes(32).toString('hex');
    const sessionProof = await hmacSign(
      signingSecret,
      `${activeUsername}:${verifiedIdentity?.email || cfg.expectedEmail || 'admin'}:${nowSec}`
    );

    adminTokenStore.set(sessionToken, {
      username: activeUsername,
      email: verifiedIdentity?.email || cfg.expectedEmail || '',
      uid: verifiedIdentity?.uid || `admin_${activeUsername}`,
      expiresAt: Date.now() + 3600 * 1000
    });

    res.setHeader('Set-Cookie', [
      `${COOKIE_NAME}=${cleanCookieVal}; ${buildCookieAttrs(req, 3600)}`,
      `${SESSION_COOKIE_NAME}=${sessionToken}; ${buildCookieAttrs(req, 3600)}`
    ]);

    return res.status(200).json({
      ok: true,
      locked: false,
      username: activeUsername,
      uid: verifiedIdentity?.uid || `admin_${activeUsername}`,
      email: verifiedIdentity?.email || cfg.expectedEmail || '',
      sessionToken,
      sessionProof,
      verifiedAt: new Date().toISOString()
    });
  } catch (err) {
    return res.status(500).json({
      ok: false,
      locked: false,
      message: 'Gate verification error — please retry.'
    });
  }
});

app.get('/api/admin-session', async (req, res) => {
  res.set({ 'Cache-Control': 'no-store' });
  const session = await verifyAdminSessionRequest(req);
  if (!session) {
    return res.status(401).json({ ok: false, authenticated: false });
  }
  return res.status(200).json({
    ok: true,
    authenticated: true,
    username: session.username,
    email: session.email,
    uid: session.uid
  });
});

app.post('/api/admin-logout', verifySameOriginMutation, (req, res) => {
  const authHeader = String(req.headers.authorization || '');
  const bearerToken = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
  const cookies = parseCookies(req.headers.cookie || '');
  const token = bearerToken || cookies[SESSION_COOKIE_NAME] || '';
  if (token) adminTokenStore.delete(token);

  res.setHeader('Set-Cookie', `${SESSION_COOKIE_NAME}=; ${buildCookieAttrs(req, 0)}`);
  return res.status(200).json({ ok: true });
});

// ============================================================================
// API Route: POST /api/send-email (Server-Side Proxy to Google Apps Script)
// ============================================================================
app.post('/api/send-email', verifySameOriginMutation, async (req, res) => {
  res.set({ 'Cache-Control': 'no-store' });

  const clientIp = getClientIp(req);
  const rl = checkBucketRateLimit(ipEmailBuckets, clientIp, 8, 60 * 1000);
  if (!rl.allowed) {
    return res.status(429).json({
      ok: false,
      error: `Too many email requests. Try again in ${rl.retryAfterSec}s.`
    });
  }

  const webhookUrl = cleanSecretString(process.env.EMAIL_WEBHOOK_URL);
  const webhookSecret = cleanSecretString(process.env.EMAIL_WEBHOOK_SECRET);

  if (!webhookUrl || !webhookSecret) {
    return res.status(503).json({
      ok: false,
      configured: false,
      error: 'Email service env variables (EMAIL_WEBHOOK_URL / EMAIL_WEBHOOK_SECRET) not set yet.'
    });
  }

  try {
    const parsedUrl = new URL(webhookUrl);
    if (parsedUrl.protocol !== 'https:' || parsedUrl.hostname !== 'script.google.com') {
      return res.status(500).json({ ok: false, error: 'Invalid email relay endpoint configuration.' });
    }
  } catch (e) {
    return res.status(500).json({ ok: false, error: 'Invalid email relay URL.' });
  }

  const body = req.body || {};
  const to = String(body.to || '').trim();
  const type = sanitizeText(body.type || 'notification', 32);

  if (!to || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(to)) {
    return res.status(400).json({ ok: false, error: 'Valid recipient email is required.' });
  }

  const emailPayload = buildColorfulEmailPayload(type, body);

  try {
    const relayRes = await fetch(webhookUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        secret: webhookSecret,
        to,
        subject: emailPayload.subject,
        title: emailPayload.title,
        badge: emailPayload.badge,
        greeting: emailPayload.greeting,
        message: emailPayload.message,
        highlightLabel: emailPayload.highlightLabel,
        highlightValue: emailPayload.highlightValue,
        ctaLabel: emailPayload.ctaLabel,
        ctaUrl: emailPayload.ctaUrl
      })
    });

    const relayData = await relayRes.json().catch(() => ({}));
    if (!relayRes.ok || !relayData.ok) {
      return res.status(502).json({
        ok: false,
        error: IS_PROD ? 'Email delivery failed.' : (relayData.error || 'Email relay error.')
      });
    }

    return res.status(200).json({ ok: true, delivered: true });
  } catch (err) {
    return res.status(502).json({ ok: false, error: 'Could not reach email relay service.' });
  }
});

// ============================================================================
// Static Frontend Assets (Strict Allowlist — Never Serves .env/server.js/Code.gs)
// ============================================================================
const staticCacheOpts = {
  etag: true,
  lastModified: true,
  maxAge: IS_PROD ? '1h' : '0'
};

app.use('/css', express.static(path.join(__dirname, 'css'), staticCacheOpts));
app.use('/js', express.static(path.join(__dirname, 'js'), staticCacheOpts));

const PUBLIC_ROOT_FILES = new Set([
  'manifest.json',
  'sw.js',
  'robots.txt',
  'sitemap.xml',
  'llms.txt',
  'google1de1c76cd999bd7c.html'
]);

app.get('/:filename', (req, res, next) => {
  if (PUBLIC_ROOT_FILES.has(req.params.filename)) {
    return res.sendFile(path.join(__dirname, req.params.filename));
  }
  next();
});

app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'index.html'));
});

app.get('*', (req, res) => {
  if (
    req.path.startsWith('/api/') ||
    req.path.startsWith('/css/') ||
    req.path.startsWith('/js/') ||
    /\.(js|css|json|env|gs|md|map)$/i.test(req.path)
  ) {
    return res.status(404).json({ error: 'Not found' });
  }
  if (req.path === '/admin' || req.path === '/admin/') {
    res.set({
      'X-Robots-Tag': 'noindex, nofollow, noarchive',
      'Cache-Control': 'no-store'
    });
  }
  return res.sendFile(path.join(__dirname, 'index.html'));
});

app.listen(PORT, HOST, () => {
  console.log(`Bhumi-Go server running at http://${HOST}:${PORT}`);
});
