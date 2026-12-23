import config from "#core/config";
import models from "#core/db-models";
import { OperationalError } from "#core/common";
import { errorMsgs } from "#shared/core-messages";
import mongoose from "mongoose";

export async function likePost(req, res) {
    const session = await mongoose.startSession();
    const id = req.params.id;

    try {
        await session.withTransaction(async () => {
            await models.Like.create([{ user: req.session.userId, post: id }], { session });

            const result = await models.Post.updateOne({
                _id: id
            }, {
                $inc: {
                    likes: 1
                }
            }, { session });

            if (result.matchedCount === 0) {
                throw new OperationalError(errorMsgs.notFound("post"), 404);
            }
        });
    } catch (err) {
        if (err.code === 11000) {
            throw new OperationalError("Post already liked.", 409);
        }

        throw err;
    } finally {
        await session.endSession();
    }

    return res.sendSuccess({ statusCode: 201 });
}

export async function unlikePost(req, res) {
    const id = req.params.id;
    const session = await mongoose.startSession();

    try {
        await session.withTransaction(async () => {
            const result = await models.Like.deleteOne({
                post: id,
                user: req.session.userId
            }, { session });


            if (result.deletedCount === 0) {
                throw new OperationalError("Post not liked.", 404);
            }

            await models.Post.updateOne({
                _id: id
            }, {
                $inc: {
                    likes: -1
                }
            }, { session });
        });
    } finally {
        await session.endSession();
    }

    return res.sendSuccess();
}

export async function updatePost(req, res) {
    const { content, title } = req.body;
    const id = req.params.id;
    const titleCond = { $eq: ["$title", { $literal: title }] };
    const contentCond = { $eq: ["$content", { $literal: content }] };
    const titleContentCond = { $and: [titleCond, contentCond] };

    const result = await models.Post.findOneAndUpdate(
        { _id: id, user: req.session.userId },
        [{
            $set: {
                title: { $cond: [titleCond, "$title", { $literal: title }] },
                content: { $cond: [contentCond, "$content", { $literal: content }] },
                editedAt: { $cond: [titleContentCond, "$editedAt", "$$NOW"] },
                updatedAt: { $cond: [titleContentCond, "$updatedAt", "$$NOW"] }
            }
        }],
        {
            timestamps: false,
            updatePipeline: true,
            returnDocument: "after",
            projection: {
                title: 1,
                content: 1,
                changed: { $eq: ["$updatedAt", "$$NOW"] }
            }
        }
    ).lean();

    if (!result) {
        return res.sendError({
            statusCode: 404,
            response: { msg: errorMsgs.notFound("post") }
        });
    }

    return res.sendSuccess({ response: { post: result } });
}

export async function deletePost(req, res) {
    const session = await mongoose.startSession();
    const id = req.params.id;

    try {
        await session.withTransaction(async () => {
            const result = await models.Post.deleteOne({
                _id: id,
                user: req.session.userId
            }, { session });

            if (result.deletedCount === 0) {
                throw new OperationalError(errorMsgs.notFound("post"), 404);
            }

            await models.Like.deleteMany({ post: id }, { session });
            await models.Comment.deleteMany({ post: id }, { session });
        });
    } finally {
        await session.endSession();
    }

    return res.sendSuccess();
}

export async function createPost(req, res) {
    const { title, content } = req.body;

    await models.Post.create({
        title,
        content,
        user: req.session.userId
    });

    return res.sendSuccess({ statusCode: 201 });
}

export async function getPost(req, res) {
    const id = req.params.id;
    const query = models.Post.findById(id)
        .select("-createdAt -updatedAt -__v")
        .populate("user", "username");

    if (req.session.userId) {
        query.populate({
            path: "likedByMe",
            match: { user: req.session.userId }
        });
    }

    const post = await query.lean();
    if (!post) {
        return res.sendError({
            statusCode: 404,
            response: { msg: errorMsgs.notFound("post") }
        });
    }

    return res.sendSuccess({
        response: {
            posts: [{
                ...post,
                likedByMe: Boolean(post.likedByMe)
            }]
        }
    });
}

export async function getPosts(req, res) {
    const skip = req.query.skip;
    const query = models.Post.find({})
        .select("-createdAt -updatedAt -__v")
        .sort({ createdAt: -1, _id: -1 })
        .skip(skip)
        .limit(config.POSTS_LIMIT)
        .populate("user", "username");

    if (req.session.userId) {
        query.populate({
            path: "likedByMe",
            match: { user: req.session.userId }
        });
    }

    const posts = await query.lean();
    const normalizedPosts = posts.map(post => ({
        ...post,
        likedByMe: Boolean(post.likedByMe)
    }));

    return res.sendSuccess({ response: { posts: normalizedPosts } });
}

export async function createComment(req, res) {
    const content = req.body.content;
    const id = req.params.id;
    const post = await models.Post.exists({ _id: id });
    if (!post) {
        return res.sendError({
            statusCode: 404,
            response: { msg: errorMsgs.notFound("post") }
        });
    }

    await models.Comment.create({ content, post: id, user: req.session.userId });
    return res.sendSuccess({ statusCode: 201 });
}

export async function updateComment(req, res) {
    const content = req.body.content;
    const id = req.params.id;
    const contentCond = { $eq: ["$content", { $literal: content }] };

    const result = await models.Comment.findOneAndUpdate(
        { _id: id, user: req.session.userId },
        [{
            $set: {
                content: { $cond: [contentCond, "$content", { $literal: content }] },
                editedAt: { $cond: [contentCond, "$editedAt", "$$NOW"] },
                updatedAt: { $cond: [contentCond, "$updatedAt", "$$NOW"] }
            }
        }],
        {
            timestamps: false,
            updatePipeline: true,
            returnDocument: "after",
            projection: {
                content: 1,
                changed: { $eq: ["$updatedAt", "$$NOW"] }
            }
        }
    ).lean();

    if (!result) {
        return res.sendError({
            statusCode: 404,
            response: { msg: errorMsgs.notFound("comment") }
        });
    }

    return res.sendSuccess({ response: { comment: result } });
}

export async function deleteComment(req, res) {
    const id = req.params.id;
    const result = await models.Comment.deleteOne({
        _id: id,
        user: req.session.userId
    });

    if (result.deletedCount === 0) {
        return res.sendError({
            statusCode: 404,
            response: { msg: errorMsgs.notFound("comment") }
        });
    }

    return res.sendSuccess();
}

export async function getComments(req, res) {
    const id = req.params.id;
    const skip = req.query.skip;
    const comments = await models.Comment.find({ post: id })
        .select("-createdAt -updatedAt -__v")
        .skip(skip)
        .limit(config.COMMENTS_LIMIT)
        .sort({ createdAt: -1, _id: -1 })
        .populate("user", "username")
        .lean();

    if (comments.length === 0) {
        const post = await models.Post.exists({ _id: id });

        if (!post) {
            return res.sendError({
                statusCode: 404,
                response: { msg: errorMsgs.notFound("post") }
            });
        }
    }

    return res.sendSuccess({ response: { comments } });
}