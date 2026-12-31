import config from "#core/config";
import { logger } from "#core/core";
import { errorMsgs } from "#shared/core-messages";
import { rateLimit, ipKeyGenerator } from "express-rate-limit";

export function requireAuth(req, res, next) {
    if (!req.session.loggedIn) {
        return res.sendError({
            statusCode: 401,
            response: {
                msg: errorMsgs.notAuthenticated(),
                user: { loggedIn: false }
            }
        });
    }

    next();
}

export function limit(options = {}) {
    const { error = "Too many requests. Please try again later.", ...rateLimitOptions } = options;

    return rateLimit({
        windowMs: config.RATE_LIMIT_WINDOW_MS,
        limit: config.MAIN_RATE_LIMIT_MAX_REQ,
        standardHeaders: true,
        legacyHeaders: false,
        handler: (req, res) => res.sendError({
            statusCode: 429,
            response: { msg: error }
        }),
        keyGenerator: (req) => {
            if (req.session?.loggedIn && req.session.user?._id) {
                return req.session.user._id.toString();
            }

            return ipKeyGenerator(req.ip);
        },
        ...rateLimitOptions
    });
}

export function initSession(req, user) {
    return new Promise((resolve, reject) => {
        req.session.regenerate(regenErr => {
            const fail = () => reject(new OperationalError("Session initialization failed.", 500));
            if (regenErr) return fail();

            req.session.loggedIn = true;
            req.session.user = user;

            req.session.save(saveErr => {
                if (saveErr) return fail();
                resolve();
            });
        });
    });
}

export function destroySession(req, res) {
    return new Promise((resolve) => {
        req.session.destroy((err) => {
            if (err) {
                logger.error({ err }, "Failed to destroy session");
                return resolve(false);
            }

            res.clearCookie("connect.sid");
            resolve(true);
        });
    });
}

export class OperationalError extends Error {
    constructor(msg, statusCode = 400) {
        super(msg);
        this.name = this.constructor.name;
        this.statusCode = statusCode;
        this.isOperational = true;
    }
}