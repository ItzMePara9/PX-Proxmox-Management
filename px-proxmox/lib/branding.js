"use strict";

const path = require("path");
const fs = require("fs");

const DEFAULT_SITE_LOGO = "";
const DEFAULT_SITE_FAVICON = "";

const PX_MONGRAM_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" role="img" aria-label="PX Proxmox Management Panel">
  <rect width="64" height="64" rx="14" fill="#0d0d10"/>
  <rect x="2" y="2" width="60" height="60" rx="12" fill="none" stroke="#3f3f46" stroke-width="2"/>
  <text x="32" y="41" text-anchor="middle" font-family="system-ui,-apple-system,Segoe UI,Roboto,sans-serif" font-size="26" font-weight="800" letter-spacing="-1" fill="#f4f4f5">PX</text>
</svg>`;

function getBrandDirectories(baseDir) {
  return {
    publicAssetsDir: path.join(baseDir, "public", "assets"),
    faviconDir: path.join(baseDir, "public", "assets", "favicon"),
    logoDir: path.join(baseDir, "public", "assets", "logo"),
    brandDir: path.join(baseDir, "public", "assets", "brand")
  };
}

function sendFirstExistingAsset(res, candidatePaths, cacheMaxAgeSec = 86400) {
  for (const filePath of candidatePaths) {
    if (filePath && fs.existsSync(filePath)) {
      res.setHeader("Cache-Control", `public, max-age=${cacheMaxAgeSec}`);
      res.setHeader("X-Content-Type-Options", "nosniff");
      return res.sendFile(filePath);
    }
  }
  return res.status(204).end();
}

function sendMonogramSvg(res) {
  res.setHeader("Content-Type", "image/svg+xml; charset=utf-8");
  res.setHeader("Cache-Control", "public, max-age=86400");
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("Content-Security-Policy", "default-src 'none'; sandbox");
  return res.status(200).send(PX_MONGRAM_SVG);
}

function registerBrandIconRoutes(app, baseDir) {
  const { faviconDir, logoDir } = getBrandDirectories(baseDir);

  app.get("/favicon.ico", (_req, res) => {
    const existing = [
      path.join(faviconDir, "favicon.ico"),
      path.join(faviconDir, "favicon.png"),
      path.join(logoDir, "logo.png")
    ].find((p) => p && fs.existsSync(p));
    if (existing) return sendFirstExistingAsset(res, [existing]);
    return sendMonogramSvg(res);
  });

  app.get("/favicon.svg", (_req, res) => {
    return sendMonogramSvg(res);
  });

  app.get("/apple-touch-icon.png", (_req, res) => {
    return sendFirstExistingAsset(res, [
      path.join(faviconDir, "apple-touch-icon.png"),
      path.join(logoDir, "logo.png")
    ]);
  });
}

module.exports = {
  DEFAULT_SITE_LOGO,
  DEFAULT_SITE_FAVICON,
  PX_MONGRAM_SVG,
  getBrandDirectories,
  sendFirstExistingAsset,
  registerBrandIconRoutes
};
