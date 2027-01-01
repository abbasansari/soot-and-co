/**
 * Lightweight sliding-window rate limiter.
 *
 * Default backend is an in-memory `Map` keyed by `bucket:identifier` — fine for
 * a single Node instance / dev. To swap in Upstash Redis later, implement the
 * `RateLimiter` interface below (e.g. with `@upstash/ratelimit`) and return it
 * from `getRateLimiter()` when `RATE_LIMIT_BACKEND=upstash` plus
 * `UPSTASH_REDIS_REST_URL` / `UPSTASH_REDIS_REST_TOKEN` are set.
 */

export interface RateLimitResult {
  allowed: boolean;
  limit: number;
  remaining: number;
  /** Epoch ms when the window fully resets. */
  resetAt: number;
  retryAfterSec: number;
}

export interface RateLimiter {
  check(key: string, limit: number, windowMs: number): Promise<RateLimitResult>;
}

const SWEEP_THRESHOLD = 5000;
const MAX_BUCKET_AGE_MS = 60 * 60 * 1000; // drop idle buckets after 1h

class MemoryRateLimiter implements RateLimiter {
  private hits = new Map<string, number[]>();
  private lastSweep = Date.now();

  async check(key: string, limit: number, windowMs: number): Promise<RateLimitResult> {
    const now = Date.now();
    const cutoff = now - windowMs;

    let stamps = this.hits.get(key);
    if (!stamps) {
      stamps = [];
      this.hits.set(key, stamps);
    }
    // Prune timestamps outside the window.
    while (stamps.length > 0 && stamps[0] <= cutoff) stamps.shift();

    const allowed = stamps.length < limit;
    if (allowed) stamps.push(now);

    const oldest = stamps[0] ?? now;
    const resetAt = oldest + windowMs;

    this.maybeSweep(now);

    return {
      allowed,
      limit,
      remaining: Math.max(0, limit - stamps.length),
      resetAt,
      retryAfterSec: allowed ? 0 : Math.max(1, Math.ceil((resetAt - now) / 1000)),
    };
  }

  private maybeSweep(now: number): void {
    if (now - this.lastSweep < 60_000) return;
    this.lastSweep = now;
    if (this.hits.size < SWEEP_THRESHOLD) return;
    for (const [k, stamps] of this.hits) {
      const newest = stamps[stamps.length - 1] ?? 0;
      if (now - newest > MAX_BUCKET_AGE_MS) this.hits.delete(k);
    }
  }
}

let limiter: RateLimiter | null = null;

export function getRateLimiter(): RateLimiter {
  if (limiter) return limiter;

  // Future swap point: when RATE_LIMIT_BACKEND=upstash and the Upstash env vars
  // are configured, return an Upstash-backed RateLimiter here instead.
  if (
    process.env.RATE_LIMIT_BACKEND === "upstash" &&
    process.env.UPSTASH_REDIS_REST_URL &&
    process.env.UPSTASH_REDIS_REST_TOKEN
  ) {
    console.warn(
      "[rateLimit] RATE_LIMIT_BACKEND=upstash is set but no Upstash limiter is wired yet; falling back to in-memory."
    );
  }

  limiter = new MemoryRateLimiter();
  return limiter;
}

/** Best-effort client IP for rate-limit bucketing (Vercel/Cloudflare aware). */
export function clientIp(req: Request): string {
  const fwd = req.headers.get("x-forwarded-for");
  if (fwd) return fwd.split(",")[0].trim();
  return (
    req.headers.get("x-real-ip") ??
    req.headers.get("cf-connecting-ip") ??
    "unknown"
  );
}

/** Standard 429 response matching the { success, error } envelope. */
export function tooManyRequests(retryAfterSec: number): Response {
  return Response.json(
    {
      success: false,
      error: "Too many requests. Please wait a moment and try again.",
      retryAfterSec,
    },
    { status: 429, headers: { "Retry-After": String(retryAfterSec) } }
  );
}
