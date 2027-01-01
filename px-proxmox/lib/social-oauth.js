"use strict";

const crypto = require("crypto");

const STATE_TTL_MS = 10 * 60 * 1000; // 10 minutes
const MAX_PENDING_STATES = 1000;
const STATE_COOKIE_NAME = "oauth_state_nonce";
const VALID_PROVIDERS = new Set(["google", "github"]);

const globalStore = globalThis;
if (!globalStore.__pxOAuthPendingStates) {
  globalStore.__pxOAuthPendingStates = new Map();
}
const pendingStates = globalStore.__pxOAuthPendingStates;

function sha256Hex(value) {
  return crypto.createHash("sha256").update(String(value), "utf8").digest("hex");
}

function base64Url(buf) {
  return buf.toString("base64").replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}

function parseCookies(req) {
  const header = req && req.headers && req.headers.cookie ? String(req.headers.cookie) : "";
  const out = {};
  if (!header) return out;
  for (const part of header.split(";")) {
    const eq = part.indexOf("=");
    if (eq === -1) continue;
    const key = part.slice(0, eq).trim();
    const val = part.slice(eq + 1).trim();
    try {
      out[key] = decodeURIComponent(val);
    } catch {
      out[key] = val;
    }
  }
  return out;
}

function getAppUrl(fallbackPort = 3000) {
  const raw = String(process.env.APP_URL || "").trim();
  if (raw) return raw.replace(/\/+$/, "");
  return `http://localhost:${fallbackPort}`;
}

function getRedirectUri(fallbackPort = 3000) {
  return `${getAppUrl(fallbackPort)}/auth/callback`;
}

function createOAuthState({ provider, keepSignedIn = false, codeVerifier = "" }) {
  const now = Date.now();
  for (const [k, v] of pendingStates.entries()) {
    if (v.expiresAt <= now) pendingStates.delete(k);
  }
  while (pendingStates.size >= MAX_PENDING_STATES) {
    const oldest = pendingStates.keys().next().value;
    if (!oldest) break;
    pendingStates.delete(oldest);
  }
  const state = crypto.randomBytes(32).toString("hex");
  const nonce = crypto.randomBytes(32).toString("hex");
  pendingStates.set(state, {
    provider,
    keepSignedIn: Boolean(keepSignedIn),
    codeVerifier: codeVerifier || "",
    nonceHash: sha256Hex(nonce),
    expiresAt: now + STATE_TTL_MS
  });
  return { state, nonce };
}

function consumeOAuthState(incomingState, cookieNonce) {
  if (!incomingState || !cookieNonce || typeof incomingState !== "string" || typeof cookieNonce !== "string") {
    return null;
  }
  const entry = pendingStates.get(incomingState);
  if (!entry) return null;
  pendingStates.delete(incomingState); // Single-use
  if (entry.expiresAt <= Date.now()) return null;

  const expected = Buffer.from(entry.nonceHash, "utf8");
  const actual = Buffer.from(sha256Hex(cookieNonce), "utf8");
  if (expected.length !== actual.length || !crypto.timingSafeEqual(expected, actual)) {
    return null;
  }
  return entry;
}

function generatePkcePair() {
  const codeVerifier = base64Url(crypto.randomBytes(48));
  const codeChallenge = base64Url(crypto.createHash("sha256").update(codeVerifier, "utf8").digest());
  return { codeVerifier, codeChallenge };
}

function renderOAuthCallbackHtml(success, errorMessage = "", redirectTo = "/") {
  const payload = success
    ? { type: "OAUTH_AUTH_SUCCESS", redirectTo }
    : { type: "OAUTH_AUTH_ERROR", error: String(errorMessage || "Authentication failed.") };
  const safeJson = JSON.stringify(payload).replace(/</g, "\\u003c");
  const safeRedirect = JSON.stringify(String(redirectTo || "/")).replace(/</g, "\\u003c");
  const title = success ? "Signed in" : "Sign-in failed";
  const msg = success
    ? "Authentication successful. This window will close automatically."
    : String(errorMessage || "Authentication failed. You can close this window and try again.");

  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <title>${title}</title>
  <style>
    body{margin:0;min-height:100vh;display:flex;align-items:center;justify-content:center;background:#090b10;color:#e2e8f0;font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif;text-align:center;padding:24px}
    p{max-width:340px;font-size:14px;line-height:1.5;margin:0}
  </style>
</head>
<body>
  <script>
    (function () {
      var msg = ${safeJson};
      if (window.opener && !window.opener.closed) {
        try {
          window.opener.postMessage(msg, window.location.origin);
        } catch (e) {}
        setTimeout(function () { window.close(); }, 60);
      } else {
        window.location.href = msg.type === "OAUTH_AUTH_SUCCESS" ? ${safeRedirect} : "/login";
      }
    })();
  </script>
  <p>${msg.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")}</p>
</body>
</html>`;
}

function getProviderConfig(provider, settings, decryptFn) {
  if (!VALID_PROVIDERS.has(provider)) return null;
  const upper = provider.toUpperCase();
  const envClientId = String(process.env[`${upper}_CLIENT_ID`] || "").trim();
  const envClientSecret = String(process.env[`${upper}_CLIENT_SECRET`] || "").trim();

  const dbEnabled = settings[`oauth_${provider}_enabled`] === "1" || settings[`oauth_${provider}_enabled`] === true || settings[`oauth_${provider}_enabled`] === "true";
  const dbClientId = String(settings[`oauth_${provider}_client_id`] || "").trim();
  let dbClientSecret = "";
  const encSecret = String(settings[`oauth_${provider}_client_secret_enc`] || "").trim();
  if (encSecret && typeof decryptFn === "function") {
    try {
      dbClientSecret = decryptFn(encSecret);
    } catch {
      dbClientSecret = "";
    }
  }

  const clientId = envClientId || dbClientId;
  const clientSecret = envClientSecret || dbClientSecret;
  const configured = Boolean(clientId && clientSecret);
  const usingEnv = Boolean(envClientId && envClientSecret);
  // If explicitly configured via env vars and admin hasn't explicitly disabled it, allow enabled
  const enabled = dbEnabled || (usingEnv && settings[`oauth_${provider}_enabled`] !== "0");

  return {
    provider,
    enabled,
    configured,
    clientId,
    clientSecret,
    usingEnv,
    hasDbSecret: Boolean(encSecret)
  };
}

function buildAuthorizeUrl(provider, clientId, redirectUri, state, pkceChallenge = "") {
  if (provider === "google") {
    const params = new URLSearchParams({
      client_id: clientId,
      redirect_uri: redirectUri,
      response_type: "code",
      scope: "openid email profile",
      state,
      prompt: "select_account",
      code_challenge: pkceChallenge,
      code_challenge_method: "S256"
    });
    return `https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}`;
  }
  if (provider === "github") {
    const params = new URLSearchParams({
      client_id: clientId,
      redirect_uri: redirectUri,
      scope: "read:user user:email",
      state
    });
    return `https://github.com/login/oauth/authorize?${params.toString()}`;
  }
  throw new Error("Unsupported OAuth provider.");
}

async function exchangeCodeAndFetchProfile(provider, { code, clientId, clientSecret, redirectUri, codeVerifier }) {
  if (provider === "google") {
    const tokenRes = await fetch("https://oauth2.googleapis.com/token", {
      method: "POST",
      headers: {
        "Content-Type": "application/x-www-form-urlencoded",
        Accept: "application/json"
      },
      body: new URLSearchParams({
        grant_type: "authorization_code",
        client_id: clientId,
        client_secret: clientSecret,
        code,
        redirect_uri: redirectUri,
        code_verifier: codeVerifier || ""
      })
    });
    const tokenData = await tokenRes.json().catch(() => ({}));
    if (!tokenRes.ok || !tokenData.access_token) {
      throw new Error(tokenData.error_description || tokenData.error || "Google token exchange failed.");
    }

    const userRes = await fetch("https://openidconnect.googleapis.com/v1/userinfo", {
      headers: { Authorization: `Bearer ${tokenData.access_token}` }
    });
    const profile = await userRes.json().catch(() => ({}));
    if (!userRes.ok || !profile.sub) {
      throw new Error("Failed to fetch Google user profile.");
    }
    if (!profile.email || profile.email_verified === false) {
      throw new Error("Your Google account must have a verified email address.");
    }

    return {
      provider: "google",
      providerUserId: String(profile.sub),
      email: String(profile.email).trim().toLowerCase(),
      name: String(profile.name || profile.given_name || profile.email.split("@")[0]).trim(),
      avatar: typeof profile.picture === "string" && profile.picture.startsWith("https://") ? profile.picture : ""
    };
  }

  if (provider === "github") {
    const tokenRes = await fetch("https://github.com/login/oauth/access_token", {
      method: "POST",
      headers: {
        Accept: "application/json",
        "Content-Type": "application/x-www-form-urlencoded"
      },
      body: new URLSearchParams({
        grant_type: "authorization_code",
        client_id: clientId,
        client_secret: clientSecret,
        code,
        redirect_uri: redirectUri
      })
    });
    const tokenData = await tokenRes.json().catch(() => ({}));
    if (!tokenRes.ok || !tokenData.access_token) {
      throw new Error(tokenData.error_description || tokenData.error || "GitHub token exchange failed.");
    }

    const ghHeaders = {
      Authorization: `Bearer ${tokenData.access_token}`,
      Accept: "application/vnd.github+json",
      "User-Agent": "PX-Proxmox-Panel"
    };

    const [userRes, emailRes] = await Promise.all([
      fetch("https://api.github.com/user", { headers: ghHeaders }),
      fetch("https://api.github.com/user/emails", { headers: ghHeaders })
    ]);

    const profile = await userRes.json().catch(() => ({}));
    if (!userRes.ok || !profile.id) {
      throw new Error("Failed to fetch GitHub user profile.");
    }

    let verifiedEmail = "";
    const emails = await emailRes.json().catch(() => []);
    if (Array.isArray(emails)) {
      const primary = emails.find((e) => e && e.primary && e.verified && e.email);
      const anyVerified = emails.find((e) => e && e.verified && e.email);
      verifiedEmail = String((primary || anyVerified || {}).email || "").trim().toLowerCase();
    }
    if (!verifiedEmail && profile.email) {
      verifiedEmail = String(profile.email).trim().toLowerCase();
    }
    if (!verifiedEmail) {
      throw new Error("Your GitHub account must have a verified email address.");
    }

    return {
      provider: "github",
      providerUserId: String(profile.id),
      email: verifiedEmail,
      name: String(profile.login || profile.name || verifiedEmail.split("@")[0]).trim(),
      avatar: typeof profile.avatar_url === "string" && profile.avatar_url.startsWith("https://") ? profile.avatar_url : ""
    };
  }

  throw new Error("Unsupported OAuth provider.");
}

function buildSafeUsername(rawName, email, db) {
  const reserved = new Set(["admin", "administrator", "root", "system", "moderator", "superuser", "owner"]);
  let base = String(rawName || (email ? email.split("@")[0] : "user"))
    .toLowerCase()
    .replace(/[^a-z0-9_.-]+/g, "_")
    .replace(/^[_.-]+|[_.-]+$/g, "")
    .slice(0, 22);
  if (base.length < 3 || reserved.has(base)) base = `user_${base || "cloud"}`.slice(0, 22);

  let candidate = base;
  for (let i = 0; i < 20; i++) {
    const exists = db.prepare("SELECT id FROM users WHERE username=? COLLATE NOCASE").get(candidate);
    if (!exists) return candidate;
    const suffix = crypto.randomBytes(2).toString("hex");
    candidate = `${base.slice(0, 26)}_${suffix}`;
  }
  return `user_${crypto.randomBytes(4).toString("hex")}`;
}

module.exports = {
  STATE_COOKIE_NAME,
  VALID_PROVIDERS,
  parseCookies,
  getAppUrl,
  getRedirectUri,
  createOAuthState,
  consumeOAuthState,
  generatePkcePair,
  renderOAuthCallbackHtml,
  getProviderConfig,
  buildAuthorizeUrl,
  exchangeCodeAndFetchProfile,
  buildSafeUsername
};
