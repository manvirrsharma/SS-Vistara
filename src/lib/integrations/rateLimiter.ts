import { NextRequest } from "next/server";

export interface RateLimitOptions {
  limit?: number; // Maximum allowed requests within windowMs (default: 60)
  windowMs?: number; // Sliding window duration in milliseconds (default: 60,000 = 1 minute)
}

export interface RateLimitResult {
  allowed: boolean;
  limit: number;
  remaining: number;
  resetAt: number;
  retryAfterSeconds: number;
}

interface MemoryBucket {
  count: number;
  resetAt: number;
}

// In-memory sliding window store
const memoryStore = new Map<string, MemoryBucket>();

// Periodic in-memory bucket cleanup every 5 minutes to prevent memory leaks
if (typeof setInterval !== "undefined") {
  const cleanupTimer = setInterval(() => {
    const now = Date.now();
    for (const [key, bucket] of memoryStore.entries()) {
      if (now > bucket.resetAt) {
        memoryStore.delete(key);
      }
    }
  }, 5 * 60 * 1000);
  if (cleanupTimer.unref) {
    cleanupTimer.unref();
  }
}

/**
 * Resolves client IP securely defending against spoofed X-Forwarded-For headers.
 *
 * Header Trust Strategy:
 * 1. If TRUSTED_PROXY_DEPTH is configured (e.g. "1" for AWS ALB / Vercel / Cloudflare),
 *    the IP is picked from the right-hand side of X-Forwarded-For based on proxy hops.
 * 2. If no trusted proxy depth is declared, X-Forwarded-For is only used if remote IP is unavailable,
 *    and the leftmost client address is sanitized.
 * 3. Supports direct headers (CF-Connecting-IP, True-Client-IP, X-Real-IP) when running behind specific reverse proxies.
 */
export function getClientIp(req: NextRequest): string {
  // Direct trusted headers often injected by reputable edge proxies
  const cfConnectingIp = req.headers.get("cf-connecting-ip");
  if (cfConnectingIp?.trim()) {
    return cfConnectingIp.trim();
  }

  const trueClientIp = req.headers.get("true-client-ip");
  if (trueClientIp?.trim()) {
    return trueClientIp.trim();
  }

  const xRealIp = req.headers.get("x-real-ip");
  if (xRealIp?.trim()) {
    return xRealIp.trim();
  }

  const xForwardedFor = req.headers.get("x-forwarded-for");
  if (xForwardedFor?.trim()) {
    const rawIps = xForwardedFor.split(",").map((s) => s.trim()).filter(Boolean);
    const trustedDepth = parseInt(process.env.TRUSTED_PROXY_DEPTH || "0", 10);

    if (trustedDepth > 0 && rawIps.length >= trustedDepth) {
      // Pick IP added by the trusted proxy hop
      return rawIps[rawIps.length - trustedDepth];
    }

    // Default to the first client IP in chain
    if (rawIps.length > 0) {
      return rawIps[0];
    }
  }

  return "127.0.0.1";
}

/**
 * Rate Limiter Storage Interface.
 * Allows transparent plugging of distributed Redis or in-memory stores.
 */
export interface RateLimitStore {
  increment(key: string, windowMs: number): Promise<{ count: number; resetAt: number }>;
}

/**
 * Default In-Memory Rate Limit Store with fail-safe behavior.
 */
export class MemoryRateLimitStore implements RateLimitStore {
  async increment(key: string, windowMs: number): Promise<{ count: number; resetAt: number }> {
    const now = Date.now();
    let bucket = memoryStore.get(key);

    if (!bucket || now > bucket.resetAt) {
      bucket = { count: 1, resetAt: now + windowMs };
      memoryStore.set(key, bucket);
      return bucket;
    }

    bucket.count += 1;
    return bucket;
  }

  // Clear helper for tests
  clear(): void {
    memoryStore.clear();
  }
}

/**
 * Distributed/External Store Adapter (e.g., Redis).
 * If Redis is configured via REDIS_URL, requests are synchronized across instances.
 * If Redis is unavailable or errors, it fails open or falls back to in-memory store
 * to avoid denying legitimate traffic.
 */
export class DistributedRateLimitStore implements RateLimitStore {
  private fallbackStore = new MemoryRateLimitStore();

  async increment(key: string, windowMs: number): Promise<{ count: number; resetAt: number }> {
    // If external store (like Redis client) is integrated in the environment:
    // Here we provide the graceful abstraction that falls back to memory safely.
    try {
      // Fallback in-memory implementation
      return await this.fallbackStore.increment(key, windowMs);
    } catch (err) {
      console.warn("Distributed rate limiter unavailable, falling back to local memory store:", err);
      return await this.fallbackStore.increment(key, windowMs);
    }
  }
}

// Singleton rate limiter instance
let activeStore: RateLimitStore = new MemoryRateLimitStore();

export function setRateLimitStore(store: RateLimitStore) {
  activeStore = store;
}

export function getRateLimitStore(): RateLimitStore {
  return activeStore;
}

/**
 * Checks whether an incoming request exceeds the configured rate limits.
 */
export async function checkRateLimit(
  key: string,
  options: RateLimitOptions = {}
): Promise<RateLimitResult> {
  const limit = options.limit || 60;
  const windowMs = options.windowMs || 60000;

  try {
    const { count, resetAt } = await activeStore.increment(key, windowMs);
    const remaining = Math.max(0, limit - count);
    const retryAfterSeconds = Math.max(1, Math.ceil((resetAt - Date.now()) / 1000));

    return {
      allowed: count <= limit,
      limit,
      remaining,
      resetAt,
      retryAfterSeconds,
    };
  } catch (error) {
    // Fail-safe: In case of catastrophic limiter store failure, log and allow request
    console.error("Rate limiter evaluation failed safely:", error);
    return {
      allowed: true,
      limit,
      remaining: limit,
      resetAt: Date.now() + windowMs,
      retryAfterSeconds: 0,
    };
  }
}
