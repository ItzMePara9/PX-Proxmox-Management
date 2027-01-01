import { execFileSync, spawn } from "node:child_process";
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const pxDir = path.resolve(__dirname, "px-proxmox");
const pxNodeModules = path.join(pxDir, "node_modules");

if (!fs.existsSync(path.join(pxNodeModules, "express-session"))) {
  const npmCmd = process.platform === "win32" ? "npm.cmd" : "npm";
  execFileSync(npmCmd, ["install", "--no-audit", "--no-fund"], {
    cwd: pxDir,
    stdio: "inherit",
  });
}

const hasPersistentSessionSecret = Boolean(process.env.SESSION_SECRET && process.env.SESSION_SECRET.length >= 32);
const hasPersistentEncryptionKey = Boolean(process.env.ENCRYPTION_KEY && process.env.ENCRYPTION_KEY.length >= 32);
if (!hasPersistentSessionSecret) {
  console.warn("[Security Notice] SESSION_SECRET is missing or shorter than 32 chars; using an ephemeral secret for this run. Set SESSION_SECRET in production.");
}
if (!hasPersistentEncryptionKey) {
  console.warn("[Security Notice] ENCRYPTION_KEY is missing or shorter than 32 chars; using an ephemeral key for this run. Set ENCRYPTION_KEY in production so encrypted credentials survive restarts.");
}

const env: NodeJS.ProcessEnv = {
  ...process.env,
  PORT: process.env.PORT || "3000",
  HOST: process.env.HOST || "0.0.0.0",
  TRUST_PROXY: process.env.TRUST_PROXY || "1",
  ALLOW_FRAME_EMBED: process.env.ALLOW_FRAME_EMBED ?? "true",
  COOKIE_SAMESITE: process.env.COOKIE_SAMESITE || "none",
  COOKIE_SECURE: process.env.COOKIE_SECURE || "true",
  DB_PATH: process.env.DB_PATH || "./data/px-proxmox.sqlite",
  SESSION_SECRET: hasPersistentSessionSecret
    ? process.env.SESSION_SECRET
    : crypto.randomBytes(32).toString("hex"),
  ENCRYPTION_KEY: hasPersistentEncryptionKey
    ? process.env.ENCRYPTION_KEY
    : crypto.randomBytes(32).toString("hex"),
};

const child = spawn(process.execPath, ["app.js"], {
  cwd: pxDir,
  env,
  stdio: "inherit",
});

const shutdown = (signal: NodeJS.Signals) => {
  if (!child.killed) {
    child.kill(signal);
  }
};

process.on("SIGINT", () => shutdown("SIGINT"));
process.on("SIGTERM", () => shutdown("SIGTERM"));

child.on("exit", (code, signal) => {
  if (signal) {
    process.kill(process.pid, signal);
    return;
  }
  process.exit(code ?? 0);
});
