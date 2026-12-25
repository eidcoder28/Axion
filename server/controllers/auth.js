import bcrypt from "bcrypt";
import models from "#core/db-models";
import config from "#core/config";
import { errorMsgs } from "#shared/core-messages";
import { initSession, destroySession } from "#core/common";

export async function login(req, res) {
    const fail = () => res.sendError({
        statusCode: 401,
        response: { msg: errorMsgs.invalidCredentials() }
    });

    const { username, password } = req.body;
    const user = await models.User.findOne({ username }).select("password").lean();
    if (!user) return fail();

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) return fail();

    await initSession(req, user._id);
    return res.sendSuccess();
}

export async function signup(req, res) {
    try {
        const { username, password, email } = req.body;
        const hashed = await bcrypt.hash(password, config.BCRYPT_SALT_ROUNDS);
        const user = await models.User.create({ username, email, password: hashed });

        await initSession(req, user._id);
        return res.sendSuccess({ statusCode: 201 });
    } catch (err) {
        if (err.code === 11000) {
            const field = err.keyValue.username ? "Username" : "Email";

            return res.sendError({
                statusCode: 409,
                response: {
                    msg: `${field} already exists.`
                }
            });
        }

        throw err;
    }
}

export async function signout(req, res) {
    const result = await destroySession(req, res);
    if (!result) {
        return res.sendError({
            statusCode: 500,
            response: { msg: "Failed to destroy session." }
        });
    }

    return res.sendSuccess();
}

export async function getUserProfile(req, res) {
    const skip = req.query.skip;
    const user = req.user;
    const posts = await models.Post.find({ user: req.session.userId })
        .sort({ createdAt: -1, _id: -1 })
        .skip(skip)
        .limit(config.USER_POSTS_LIMIT)
        .populate("user", "username")
        .lean();

    return res.sendSuccess({ response: { user, posts } });
}

export function getAuthStatus(req, res) {
    const { username, _id } = req.user;

    return res.sendSuccess({
        response: { loggedIn: true, username, _id }
    });
}