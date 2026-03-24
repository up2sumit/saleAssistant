/**
 * In-memory JWT token blacklist.
 * For multi-process production deployments, replace with a Redis-backed implementation.
 * Interface is intentionally simple so the swap is a 1-file change.
 */

// Map of revoked JWT `jti` values → their expiry timestamps (ms)
const blacklist = new Map<string, number>();

// Prune expired entries every 30 minutes to prevent unbounded memory growth
setInterval(() => {
  const now = Date.now();
  for (const [jti, expiresAt] of blacklist.entries()) {
    if (expiresAt <= now) blacklist.delete(jti);
  }
}, 30 * 60 * 1000).unref(); // .unref() so this timer doesn't keep the process alive

export const tokenBlacklist = {
  revoke(jti: string, expiresAtMs: number): void {
    blacklist.set(jti, expiresAtMs);
  },

  isRevoked(jti: string): boolean {
    return blacklist.has(jti);
  },
};
