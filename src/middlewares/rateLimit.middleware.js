import rateLimit
    from "express-rate-limit";

export const authRateLimiter =
    rateLimit({

        windowMs:
            15 * 60 * 1000,

        max: 10,

        standardHeaders: true,

        legacyHeaders: false,

        message: {
            success: false,

            message:
                "Too many login attempts. Try again later.",
        },
    });

export const globalRateLimiter =
    rateLimit({
        windowMs: 15 * 60 * 1000, // 15 minutes
        max: 200, // Limit each IP to 200 requests per `window` (here, per 15 minutes)
        standardHeaders: true,
        legacyHeaders: false,
        message: {
            success: false,
            message: "Too many requests from this IP, please try again after 15 minutes",
        },
    });