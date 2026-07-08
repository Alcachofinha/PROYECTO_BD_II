import rateLimit from "express-rate-limit";

export const voteRateLimiter = rateLimit({
    windowMs: 10 * 60 * 1000,
    limit: 10,
    standardHeaders: true,
    legacyHeaders: false,
    message: { error: "Demasiados intentos. Intente nuevamente en unos minutos." },
});
