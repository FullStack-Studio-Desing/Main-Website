import "server-only";
import { createCipheriv, createDecipheriv, createHash, randomBytes } from "crypto";

/**
 * AES-256-GCM for stored secrets (project logins). The key comes from CREDENTIALS_KEY,
 * any long random string (e.g. `openssl rand -base64 32`), hashed to 32 bytes.
 * Changing the key makes existing secrets unreadable, so set it once and keep it.
 */

const VERSION = "v1";

function key() {
  const secret = process.env.CREDENTIALS_KEY?.trim();
  if (!secret || secret.length < 16) return null;
  return createHash("sha256").update(secret).digest();
}

export function isVaultConfigured() {
  return key() !== null;
}

export function encryptSecret(plain: string) {
  const k = key();
  if (!k) throw new Error("Add CREDENTIALS_KEY to the server environment to store passwords.");
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", k, iv);
  const body = Buffer.concat([cipher.update(plain, "utf8"), cipher.final()]);
  const tag = cipher.getAuthTag();
  return [VERSION, iv.toString("base64"), tag.toString("base64"), body.toString("base64")].join(":");
}

export function decryptSecret(stored: string) {
  const k = key();
  if (!k) throw new Error("Add CREDENTIALS_KEY to the server environment to read passwords.");
  const [version, iv, tag, body] = stored.split(":");
  if (version !== VERSION || !iv || !tag || body === undefined) throw new Error("This secret is in an unknown format.");
  const decipher = createDecipheriv("aes-256-gcm", k, Buffer.from(iv, "base64"));
  decipher.setAuthTag(Buffer.from(tag, "base64"));
  try {
    return Buffer.concat([decipher.update(Buffer.from(body, "base64")), decipher.final()]).toString("utf8");
  } catch {
    throw new Error("This secret can't be decrypted. CREDENTIALS_KEY may have changed.");
  }
}
