import crypto from "crypto";

/**
 * Robust Authenticated Encryption (AES-256-GCM) Utility for Integration Credentials
 *
 * Security Principles:
 * 1. Uses AES-256-GCM authenticated encryption providing both confidentiality and integrity.
 * 2. Key is loaded strictly from process.env.INTEGRATION_ENCRYPTION_KEY (64 hex characters / 32 bytes).
 * 3. Fails closed with an explicit error if the key is absent, empty, or not exactly 32 bytes (64 hex chars).
 * 4. Generates a fresh random 12-byte initialization vector (IV) for every encryption operation.
 * 5. Returns a structured JSON-safe format: `v1:<iv_hex>:<auth_tag_hex>:<ciphertext_hex>`.
 * 6. Redacts sensitive fields (`accessToken`, `clientSecret`, `webhookSecret`, `appSecret`, `apiKey`, etc.)
 *    from objects, logs, and API payloads.
 */

const ALGORITHM = "aes-256-gcm";
const IV_LENGTH = 12; // 96 bits standard for GCM
const AUTH_TAG_LENGTH = 16; // 128 bits standard for GCM

export interface EncryptedData {
  encryptedString: string;
}

/**
 * Returns the 32-byte encryption key buffer or throws if missing/invalid.
 */
export function getEncryptionKey(): Buffer {
  const hexKey = process.env.INTEGRATION_ENCRYPTION_KEY?.trim();
  if (!hexKey) {
    throw new Error(
      "INTEGRATION_ENCRYPTION_KEY is not configured in server environment. Encryption cannot proceed."
    );
  }

  if (hexKey.length !== 64 || !/^[0-9a-fA-F]{64}$/.test(hexKey)) {
    throw new Error(
      "INTEGRATION_ENCRYPTION_KEY must be a 64-character hexadecimal string representing a 32-byte AES-256 key."
    );
  }

  return Buffer.from(hexKey, "hex");
}

/**
 * Encrypts a plaintext secret into an authenticated ciphertext string.
 */
export function encryptSecret(plainText: string): string {
  if (typeof plainText !== "string" || plainText.length === 0) {
    throw new Error("Plaintext value to encrypt must be a non-empty string.");
  }

  const key = getEncryptionKey();
  const iv = crypto.randomBytes(IV_LENGTH);

  const cipher = crypto.createCipheriv(ALGORITHM, key, iv);
  const encrypted = Buffer.concat([cipher.update(plainText, "utf8"), cipher.final()]);
  const authTag = cipher.getAuthTag();

  return `v1:${iv.toString("hex")}:${authTag.toString("hex")}:${encrypted.toString("hex")}`;
}

/**
 * Decrypts an authenticated ciphertext string back into plaintext.
 */
export function decryptSecret(cipherString: string): string {
  if (typeof cipherString !== "string" || !cipherString.startsWith("v1:")) {
    throw new Error("Invalid or unparseable ciphertext format.");
  }

  const parts = cipherString.split(":");
  if (parts.length !== 4) {
    throw new Error("Corrupted ciphertext structure.");
  }

  const [, ivHex, tagHex, encryptedHex] = parts;
  const iv = Buffer.from(ivHex, "hex");
  const authTag = Buffer.from(tagHex, "hex");
  const encrypted = Buffer.from(encryptedHex, "hex");

  if (iv.length !== IV_LENGTH || authTag.length !== AUTH_TAG_LENGTH) {
    throw new Error("Malformed initialization vector or authentication tag length.");
  }

  const key = getEncryptionKey();
  const decipher = crypto.createDecipheriv(ALGORITHM, key, iv);
  decipher.setAuthTag(authTag);

  const decrypted = Buffer.concat([decipher.update(encrypted), decipher.final()]);
  return decrypted.toString("utf8");
}

/**
 * Safely masks a sensitive secret for display in admin UI (e.g. "whsec_...a8f9").
 */
export function maskSecret(secret: string | null | undefined): string {
  if (!secret) return "••••••••";
  const trimmed = secret.trim();
  if (trimmed.length <= 8) {
    return "••••••••";
  }
  const prefix = trimmed.slice(0, 4);
  const suffix = trimmed.slice(-4);
  return `${prefix}••••••••${suffix}`;
}

/**
 * Sensitive field names to automatically redact from payloads and logs.
 */
const SENSITIVE_KEY_PATTERNS = [
  /token/i,
  /secret/i,
  /password/i,
  /key/i,
  /auth/i,
  /credential/i,
  /signature/i,
  /bearer/i,
];

/**
 * Deeply scrubs sensitive keys from any arbitrary object or array before logging or JSON serialization.
 */
export function redactSensitiveData(data: any): any {
  if (data === null || data === undefined) return data;

  if (typeof data === "string") {
    // Check if looks like a bearer token or hex secret
    if (/^v1:[0-9a-fA-F]{24}:/i.test(data)) {
      return "[ENCRYPTED_CIPHERTEXT]";
    }
    return data;
  }

  if (Array.isArray(data)) {
    return data.map((item) => redactSensitiveData(item));
  }

  if (typeof data === "object") {
    const sanitized: Record<string, any> = {};
    for (const [key, val] of Object.entries(data)) {
      const isSensitive = SENSITIVE_KEY_PATTERNS.some((pattern) => pattern.test(key));
      if (isSensitive) {
        sanitized[key] = "[REDACTED]";
      } else {
        sanitized[key] = redactSensitiveData(val);
      }
    }
    return sanitized;
  }

  return data;
}

/**
 * Computes an HMAC-SHA256 signature for a raw payload string and secret.
 */
export function generateHmacSignature(payload: string, secret: string): string {
  if (!payload || !secret) {
    throw new Error("Payload and secret are required to generate HMAC signature.");
  }
  return crypto.createHmac("sha256", secret).update(payload, "utf8").digest("hex");
}

/**
 * Constant-time verification of HMAC-SHA256 signatures to prevent timing attacks.
 */
export function verifyHmacSignature(
  payload: string,
  secret: string,
  expectedSignatureHex: string
): boolean {
  if (!payload || !secret || !expectedSignatureHex) {
    return false;
  }

  try {
    const computedSignature = generateHmacSignature(payload, secret);
    const computedBuf = Buffer.from(computedSignature, "hex");
    const expectedBuf = Buffer.from(expectedSignatureHex.trim(), "hex");

    if (computedBuf.length !== expectedBuf.length) {
      return false;
    }

    return crypto.timingSafeEqual(computedBuf, expectedBuf);
  } catch {
    return false;
  }
}

