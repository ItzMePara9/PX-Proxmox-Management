"use strict";

const path = require("path");

function parseBoolean(value, fallback = false) {
  if (value === undefined || value === null || value === "") return fallback;
  const normalized = String(value).trim().toLowerCase();
  if (["1", "true", "yes", "on"].includes(normalized)) return true;
  if (["0", "false", "no", "off"].includes(normalized)) return false;
  return fallback;
}

function parsePositiveInt(value, fallback) {
  const num = Number(value);
  return Number.isFinite(num) && num >= 0 ? Math.floor(num) : fallback;
}

function parseOriginList(raw) {
  return String(raw || "")
    .split(",")
    .map((entry) => entry.trim().toLowerCase())
    .filter(Boolean);
}

/**
 * Centralized, validated environment configuration loader for PX Proxmox Panel.
 * Enforces strict production defaults while honoring opt-in runtime overrides.
 * Never fabricates or hardcodes secret credentials.
 */
function loadEnvConfig(baseDir) {
  const nodeEnv = String(process.env.NODE_ENV || "production").trim();
  const isProduction = nodeEnv === "production";

  const port = parsePositiveInt(process.env.PORT, 3000) || 3000;
  const host = String(process.env.HOST || "0.0.0.0").trim();
  const trustProxy = process.env.TRUST_PROXY !== undefined && process.env.TRUST_PROXY !== ""
    ? parsePositiveInt(process.env.TRUST_PROXY, 1)
    : 1;

  const dbPath = path.resolve(baseDir, process.env.DB_PATH || "./data/px-proxmox.sqlite");
  const spaDistDir = path.resolve(
    baseDir,
    process.env.SPA_DIST_DIR || path.join("..", "dist")
  );

  const sessionSecret = String(process.env.SESSION_SECRET || "");
  const encryptionKey = String(process.env.ENCRYPTION_KEY || "");

  if (sessionSecret.length < 32) {
    console.error("[Config] SESSION_SECRET must be set and at least 32 characters long.");
    process.exit(1);
  }
  if (encryptionKey.length < 32) {
    console.error("[Config] ENCRYPTION_KEY must be set and at least 32 characters long.");
    process.exit(1);
  }

  const cookieSecureRaw = process.env.COOKIE_SECURE;
  const cookieSecure = cookieSecureRaw === "true"
    ? true
    : cookieSecureRaw === "false"
      ? false
      : (isProduction ? "auto" : false);

  const cookieSameSite = String(process.env.COOKIE_SAMESITE || "lax").trim().toLowerCase() === "none"
    ? "none"
    : "lax";

  const allowFrameEmbed = parseBoolean(process.env.ALLOW_FRAME_EMBED, false);
  const allowedOrigins = parseOriginList(process.env.ALLOWED_ORIGINS);

  const discord = {
    botToken: String(process.env.DISCORD_BOT_TOKEN || "").trim(),
    clientId: String(process.env.DISCORD_CLIENT_ID || "").trim(),
    clientSecret: String(process.env.DISCORD_CLIENT_SECRET || "").trim(),
    redirectUri: String(
      process.env.DISCORD_REDIRECT_URI || `http://localhost:${port}/api/auth/discord/callback`
    ).trim(),
    enabled: parseBoolean(process.env.DISCORD_2FA_ENABLED, true)
  };

  return Object.freeze({
    nodeEnv,
    isProduction,
    port,
    host,
    trustProxy,
    dbPath,
    spaDistDir,
    sessionSecret,
    encryptionKey,
    cookieSecure,
    cookieSameSite,
    allowFrameEmbed,
    allowedOrigins,
    discord,
    rawCookieSecureFlag: cookieSecureRaw === "true"
  });
}

module.exports = {
  loadEnvConfig,
  parseBoolean,
  parsePositiveInt,
  parseOriginList
};
