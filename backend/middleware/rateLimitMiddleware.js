/**
 * Lightweight in-memory sliding-window rate limiter middleware for OTP endpoints.
 */
function createRateLimiter({
  windowMs = 15 * 60 * 1000,
  max = 60,
  message = "Too many requests. Please try again later.",
} = {}) {
  const hits = new Map();

  return (req, res, next) => {
    const key = req.ip || req.socket?.remoteAddress || "unknown";
    const now = Date.now();
    const record = hits.get(key);

    if (!record || now > record.resetAt) {
      hits.set(key, { count: 1, resetAt: now + windowMs });
      return next();
    }

    if (record.count >= max) {
      const retryAfter = Math.ceil((record.resetAt - now) / 1000);
      res.set("Retry-After", String(retryAfter));
      return res.status(429).json({
        error: true,
        message,
        retryAfter,
      });
    }

    record.count += 1;
    return next();
  };
}

const otpRateLimiter = createRateLimiter({
  windowMs: 15 * 60 * 1000,
  max: 60,
  message: "Too many OTP requests. Please try again later.",
});

module.exports = {
  createRateLimiter,
  otpRateLimiter,
};
