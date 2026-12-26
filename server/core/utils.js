import models from "#core/db-models";
import config from "#core/config";
import logger from "#core/logger";
import { errorMsgs } from "#shared/core-messages";
import { rateLimit, ipKeyGenerator } from "express-rate-limit";

export async function requireAuth(req, res, next) {
    if (!req.session.loggedIn || !req.session.userId) {
        return res.sendError({
            statusCode: 401,
            response: {
                msg: errorMsgs.notAuthenticated(),
                loggedIn: false
            }
        });
    }

    const user = await models.User.findById(req.session.userId).select("username").lean();

    if (!user) {
        await destroySession(req, res);
        return res.sendError({
            statusCode: 401,
            response: {
                msg: errorMsgs.notFound("account"),
                loggedIn: false
            }
        });
    }

    req.user = user;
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
            if (req.session?.loggedIn) {
                return req.session.userId;
            }

            return ipKeyGenerator(req.ip);
        },
        ...rateLimitOptions
    });
}

export function initSession(req, userId) {
    return new Promise((resolve, reject) => {
        req.session.regenerate(regenErr => {
            const fail = () => reject(new OperationalError("Session initialization failed.", 500));
            if (regenErr) return fail();

            req.session.loggedIn = true;
            req.session.userId = userId;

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