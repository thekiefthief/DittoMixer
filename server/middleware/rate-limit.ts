import rateLimit from "express-rate-limit";

const commonOpts = {
  standardHeaders: true,
  legacyHeaders: false,
  validate: { xForwardedForHeader: false },
} as const;

export const apiLimiter = rateLimit({
  ...commonOpts,
  windowMs: 15 * 60 * 1000,
  max: 100,
  message: { message: "Too many requests, please try again later." },
});

export const aiLimiter = rateLimit({
  ...commonOpts,
  windowMs: 15 * 60 * 1000,
  max: 30,
  message: { message: "Too many AI requests, please try again later." },
});

export const mixLimiter = rateLimit({
  ...commonOpts,
  windowMs: 60 * 60 * 1000,
  max: 20,
  message: { message: "Too many mix requests, please try again later." },
});

export const stakeLimiter = rateLimit({
  ...commonOpts,
  windowMs: 60 * 60 * 1000,
  max: 20,
  message: { message: "Too many stake requests, please try again later." },
});
