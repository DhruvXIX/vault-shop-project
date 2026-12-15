import "server-only";
import { createCipheriv, createDecipheriv, randomBytes } from "node:crypto";

function getKey() {
  const raw = process.env.ENCRYPTION_KEY;
  if (!raw) throw new Error("ENCRYPTION_KEY is not set");
  // Accept base64 (preferred) or hex; fallback to utf8 only if 32 chars.
  let buf: Buffer;
  if (/^[A-Fa-f0-9]{64}$/.test(raw)) buf = Buffer.from(raw, "hex");
  else {
    try {
      buf = Buffer.from(raw, "base64");
    } catch {
      buf = Buffer.from(raw, "utf8");
    }
  }
  if (buf.length !== 32) {
    // Dev-friendly fallback: derive by padding/truncating. Not for production secrets.
    const padded = Buffer.alloc(32);
    Buffer.from(raw, "utf8").copy(padded);
    return padded;
  }
  return buf;
}

export function encryptString(plain: string): string {
  const key = getKey();
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", key, iv);
  const ciphertext = Buffer.concat([cipher.update(plain, "utf8"), cipher.final()]);
  const tag = cipher.getAuthTag();
  return `v1:${iv.toString("base64")}:${tag.toString("base64")}:${ciphertext.toString("base64")}`;
}

export function decryptString(payload: string): string {
  const [version, ivB64, tagB64, dataB64] = payload.split(":");
  if (version !== "v1" || !ivB64 || !tagB64 || !dataB64) throw new Error("Invalid encrypted payload");
  const key = getKey();
  const decipher = createDecipheriv("aes-256-gcm", key, Buffer.from(ivB64, "base64"));
  decipher.setAuthTag(Buffer.from(tagB64, "base64"));
  const plain = Buffer.concat([decipher.update(Buffer.from(dataB64, "base64")), decipher.final()]);
  return plain.toString("utf8");
}
