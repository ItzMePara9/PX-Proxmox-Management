"use strict";

const path = require("path");
const helmet = require("helmet");

function isAllowedSameOrigin(originHeader, req, extraAllowedOrigins = []) {
  if (!originHeader) return true;
  try {
    const parsedOrigin = new URL(String(originHeader));
    const originHost = parsedOrigin.host.toLowerCase();
    const hostHdr = String(req?.headers?.host || "").toLowerCase();
    const fwdHostHdr = String(req?.headers?.["x-forwarded-host"] || "").split(",")[0].trim().toLowerCase();
    const envAllowed = Array.isArray(extraAllowedOrigins) && extraAllowedOrigins.length > 0
      ? extraAllowedOrigins
      : String(process.env.ALLOWED_ORIGINS || "")
          .split(",")
          .map((s) => s.trim().toLowerCase())
          .filter(Boolean);

    if (hostHdr && originHost === hostHdr) return true;
    if (fwdHostHdr && originHost === fwdHostHdr) return true;
    if (envAllowed.some((allowed) => allowed === originHost || allowed === parsedOrigin.origin.toLowerCase())) {
      return true;
    }
    return false;
  } catch {
    return false;
  }
}

function ipInCidr(clientIp, cidr) {
  if (!cidr || !clientIp) return false;
  const cleanCidr = cidr.trim();
  let ip = clientIp.trim();
  if (cleanCidr === "*" || cleanCidr === "0.0.0.0/0" || cleanCidr === "::/0") return true;
  if (ip.startsWith("::ffff:")) ip = ip.replace("::ffff:", "");
  if (!cleanCidr.includes("/")) return ip === cleanCidr;

  const [rangeIp, prefixStr] = cleanCidr.split("/");
  const prefix = parseInt(prefixStr, 10);
  if (Number.isNaN(prefix)) return false;
  if (rangeIp.includes(".") && ip.includes(".")) {
    const ip2int = (addr) => addr.split(".").reduce((acc, oct) => ((acc << 8) + parseInt(oct, 10)) >>> 0, 0);
    const mask = prefix === 0 ? 0 : (~0 << (32 - prefix)) >>> 0;
    return (ip2int(ip) & mask) === (ip2int(rangeIp) & mask);
  }
  return ip === rangeIp;
}

function checkIpWhitelist(clientIp, allowedIpsStr) {
  if (!allowedIpsStr || !allowedIpsStr.trim()) return true;
  const rawEntries = allowedIpsStr.split(/[\r\n,;\s]+/).map((s) => s.trim()).filter(Boolean);
  if (rawEntries.length === 0 || rawEntries.includes("*")) return true;

  let normalizedIp = clientIp || "";
  if (normalizedIp.startsWith("::ffff:")) normalizedIp = normalizedIp.replace("::ffff:", "");
  if (normalizedIp === "::1") normalizedIp = "127.0.0.1";

  for (const entry of rawEntries) {
    const cleanEntry = entry === "localhost" || entry === "::1" ? "127.0.0.1" : entry;
    if (ipInCidr(normalizedIp, cleanEntry)) return true;
  }
  return false;
}

const FORBIDDEN_EXT_REGEX = /\.(env|sqlite|sqlite3|db|db-shm|db-wal|sql|bak|backup|zip|tar|gz|rar|7z|log|lock|js|mjs|cjs|ts|jsx|tsx|json|yml|yaml|conf|ini|sh|bat|cmd|ps1)$/i;
const FORBIDDEN_NAMES_REGEX = /^\/(\.env|\.git|\.github|\.vscode|\.idea|config|lib|data|services|scratch|node_modules|panel\.db|vps\.db|sessions\.sqlite|package\.json|package-lock\.json|app\.js|backup1\.zip|Proxmox Panel\.zip)(\/.*)?$/i;
const PUBLIC_SEO_ASSETS = ["/robots.txt", "/sitemap.xml", "/llms.txt", "/llms-full.txt", "/.well-known/ai-plugin.json"];

function createPathShieldMiddleware(getAuditFn) {
  return (req, res, next) => {
    let decodedPath = "";
    try {
      decodedPath = decodeURIComponent(req.path);
    } catch {
      return res.status(400).json({ error: "Malformed request URI." });
    }

    const normalized = path.normalize(decodedPath).replace(/\\/g, "/");

    if (
      req.path.includes("..") ||
      decodedPath.includes("..") ||
      normalized.includes("..") ||
      req.path.includes("\0") ||
      decodedPath.includes("\0")
    ) {
      const auditFn = typeof getAuditFn === "function" ? getAuditFn() : null;
      if (typeof auditFn === "function") {
        try {
          auditFn(req.session?.user?.id || null, "security.path_traversal_blocked", `Blocked directory traversal: ${req.path}`, req);
        } catch {}
      }
      return res.status(403).json({ error: "Access Denied: Path traversal is strictly prohibited." });
    }

    const isXtermAsset = /^\/(xterm|xterm-addon-fit)\/(css|lib)\/[a-zA-Z0-9_\-.]+\.(css|js|map)$/i.test(normalized);
    const isNovncAsset = /^\/novnc\/(core|vendor)\/[a-zA-Z0-9_\-./]+\.(js|mjs|css|map)$/i.test(normalized) && !normalized.includes("..");
    const isPublicAsset = /^\/assets\/[a-zA-Z0-9_\-./]+\.(css|js|map|png|jpg|jpeg|webp|svg|ico|woff2?)$/i.test(normalized) && !normalized.includes("..");
    const isSpaBundleAsset = /^\/app-assets\/[a-zA-Z0-9_\-./]+\.(css|js|mjs|map|png|jpg|jpeg|webp|svg|ico|woff2?)$/i.test(normalized) && !normalized.includes("..");
    const isAllowedUpload = /^\/uploads\/(avatars\/|backgrounds\/)?[a-zA-Z0-9_\-.]+\.(png|jpg|jpeg|gif|webp|svg|ico|mp4|webm)$/i.test(normalized);
    const isApiRoute = normalized.startsWith("/api/");
    const isFavicon = normalized === "/favicon.ico" || normalized === "/apple-touch-icon.png";
    const isRootOrHtml = normalized === "/" || normalized === "/index.html";
    const isPublicSeoAsset = PUBLIC_SEO_ASSETS.includes(normalized);

    if (!isXtermAsset && !isNovncAsset && !isPublicAsset && !isSpaBundleAsset && !isAllowedUpload && !isApiRoute && !isFavicon && !isRootOrHtml && !isPublicSeoAsset) {
      if (FORBIDDEN_EXT_REGEX.test(normalized) || FORBIDDEN_NAMES_REGEX.test(normalized) || normalized.startsWith("/.")) {
        const auditFn = typeof getAuditFn === "function" ? getAuditFn() : null;
        if (typeof auditFn === "function") {
          try {
            auditFn(req.session?.user?.id || null, "security.sensitive_file_blocked", `Blocked request to sensitive file/dir: ${req.path}`, req);
          } catch {}
        }
        return res.status(403).json({ error: "Access Denied: Requested resource is strictly protected and cannot be downloaded or read." });
      }
    }

    if (normalized.startsWith("/uploads/")) {
      const isSafeUpload = /^\/uploads\/(avatars\/|backgrounds\/)?[a-zA-Z0-9_\-.]+\.(png|jpg|jpeg|gif|webp|svg|ico|mp4|webm)$/i.test(normalized);
      if (!isSafeUpload) {
        return res.status(403).json({ error: "Access Denied: Upload resource is restricted." });
      }
    }

    next();
  };
}

function buildHelmetMiddleware({ allowFrameEmbed, enableHsts }) {
  return helmet({
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        scriptSrc: ["'self'", "'unsafe-inline'", "https://cdn.jsdelivr.net", "https://ajax.cloudflare.com", "https://static.cloudflareinsights.com"],
        scriptSrcAttr: ["'unsafe-inline'"],
        styleSrc: ["'self'", "'unsafe-inline'", "https://fonts.googleapis.com", "https://cdn.jsdelivr.net"],
        fontSrc: ["'self'", "https://fonts.gstatic.com", "data:"],
        imgSrc: ["'self'", "data:", "blob:", "https:", "http:"],
        mediaSrc: ["'self'", "data:", "blob:", "https:", "http:"],
        connectSrc: ["'self'", "ws:", "wss:", "https:", "http:", "https://cloudflareinsights.com"],
        baseUri: ["'self'"],
        formAction: ["'self'"],
        objectSrc: ["'none'"],
        frameAncestors: allowFrameEmbed ? ["'self'", "https:"] : ["'none'"]
      }
    },
    referrerPolicy: { policy: "strict-origin-when-cross-origin" },
    crossOriginOpenerPolicy: allowFrameEmbed ? false : { policy: "same-origin" },
    xFrameOptions: allowFrameEmbed ? false : { action: "deny" },
    hsts: enableHsts ? { maxAge: 31536000, includeSubDomains: true } : false,
    crossOriginEmbedderPolicy: false
  });
}

module.exports = {
  isAllowedSameOrigin,
  ipInCidr,
  checkIpWhitelist,
  createPathShieldMiddleware,
  buildHelmetMiddleware
};
