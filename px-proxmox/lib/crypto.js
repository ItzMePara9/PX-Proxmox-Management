"use strict";

const crypto = require("crypto");

// Preserves exact HKDF derivation salt and info label so all existing
// encrypted Proxmox API tokens and stored credentials remain decryptable.
const HKDF_SALT = "atyro-panel-e2e-salt-v2";
const HKDF_INFO = "aes-256-gcm-storage";

function createCipherSuite(encryptionKeyMaterial) {
  if (!encryptionKeyMaterial || String(encryptionKeyMaterial).length < 32) {
    throw new Error("ENCRYPTION_KEY must be at least 32 characters long.");
  }
  const legacyKey = crypto.createHash("sha256").update(encryptionKeyMaterial).digest();
  const keyV2 = Buffer.from(
    crypto.hkdfSync("sha256", encryptionKeyMaterial, HKDF_SALT, HKDF_INFO, 32)
  );

  function encrypt(plain) {
    const iv = crypto.randomBytes(12);
    const cipher = crypto.createCipheriv("aes-256-gcm", keyV2, iv);
    const data = Buffer.concat([cipher.update(String(plain), "utf8"), cipher.final()]);
    return ["v2", iv.toString("hex"), cipher.getAuthTag().toString("hex"), data.toString("hex")].join(":");
  }

  function decrypt(payload) {
    if (!payload || typeof payload !== "string") {
      throw new Error("Invalid encrypted payload");
    }
    const parts = payload.split(":");
    if (parts[0] === "v2" && parts.length === 4) {
      const [, ivHex, tagHex, dataHex] = parts;
      const decipher = crypto.createDecipheriv("aes-256-gcm", keyV2, Buffer.from(ivHex, "hex"));
      decipher.setAuthTag(Buffer.from(tagHex, "hex"));
      return Buffer.concat([decipher.update(Buffer.from(dataHex, "hex")), decipher.final()]).toString("utf8");
    }
    const [ivHex, tagHex, dataHex] = parts;
    const decipher = crypto.createDecipheriv("aes-256-gcm", legacyKey, Buffer.from(ivHex, "hex"));
    decipher.setAuthTag(Buffer.from(tagHex, "hex"));
    return Buffer.concat([decipher.update(Buffer.from(dataHex, "hex")), decipher.final()]).toString("utf8");
  }

  return { encrypt, decrypt };
}

module.exports = { createCipherSuite };
