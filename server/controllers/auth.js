import bcrypt from "bcrypt";
import models from "#domain/db-models";
import config from "#core/config";
import { errorMsgs } from "#shared/core-messages";
import { initSession, destroySession } from "#domain/utils";

export async function login(req, res) {
    const fail = () => res.sendError({
        statusCode: 401,
        response: {
            msg: errorMsgs.invalidCredentials(),
            user: { loggedIn: false }
        }
    });

    const { username, password } = req.body;
    const user = await models.User.findOne({ username }).select("password username").lean();
    if (!user) return fail();

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) return fail();

    await initSession(req, { _id: user._id, username: user.username });
    return res.sendSuccess();
}

export async function signup(req, res) {
    try {
        const { username, password, email } = req.body;
        const hashed = await bcrypt.hash(password, config.BCRYPT_SALT_ROUNDS);
        const { _id } = await models.User.create({ username, email, password: hashed });

        await initSession(req, { _id, username });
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
    const destroyed = await destroySession(req, res);
    if (!destroyed) {
        return res.sendError({
            statusCode: 500,
            response: { msg: "Failed to destroy session." }
        });
    }

    return res.sendSuccess();
}

export async function getUserProfile(req, res) {
    const skip = req.query.skip;
    const id = req.params.id;
    const userId = req.session.user._id;
    const isSelf = userId.toString() === id;

    const user = isSelf
        ? req.session.user
        : await models.User.findOne({ _id: id })
            .select("username")
            .lean();

    if (!user) {
        return res.sendError({
            statusCode: 404,
            response: { msg: errorMsgs.notFound("user") }
        });
    }

    const query = models.Post.find({ user: id })
        .select("-createdAt -updatedAt -__v")
        .sort({ createdAt: -1, _id: -1 })
        .skip(skip)
        .limit(config.USER_POSTS_LIMIT)
        .populate("user", "username")
        .populate({
            path: "likedByMe",
            match: { user: userId }
        });

    const posts = await query.lean();
    const normalizedPosts = posts.map(post => ({
        ...post,
        likedByMe: Boolean(post.likedByMe)
    }));

    return res.sendSuccess({ response: { user, posts: normalizedPosts } });
}

export function getAuthStatus(req, res) {
    return res.sendSuccess({
        response: {
            user: { loggedIn: true, ...req.session.user }
        }
    });
}