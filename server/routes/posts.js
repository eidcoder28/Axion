import express from "express";
import { requireAuth } from "#core/common";
import {
    createPostsValidator,
    getPostValidator,
    getPostsValidator,
    getCommentsValidator,
    editPostsValidator,
    commentsValidator,
    editCommentsValidator,
    getCommentValidator
} from "#core/express-validators";
import {
    createPost,
    getPost,
    getPosts,
    getComments,
    likePost,
    updatePost,
    deletePost,
    createComment,
    updateComment,
    deleteComment,
    unlikePost
} from "#controllers/posts";

const router = express.Router();

router.get("/posts", getPostsValidator, getPosts);
router.post("/posts", requireAuth, createPostsValidator, createPost);
router.get("/posts/:id", requireAuth, getPostValidator, getPost);
router.put("/posts/:id", requireAuth, editPostsValidator, updatePost);
router.delete("/posts/:id", requireAuth, getPostValidator, deletePost);
router.post("/posts/:id/like", requireAuth, getPostValidator, likePost);
router.delete("/posts/:id/like", requireAuth, getPostValidator, unlikePost);
router.get("/posts/:id/comments", requireAuth, getCommentsValidator, getComments);
router.post("/posts/:id/comments", requireAuth, commentsValidator, createComment);
router.put("/comments/:id", requireAuth, editCommentsValidator, updateComment);
router.delete("/comments/:id", requireAuth, getCommentValidator, deleteComment);

export default router;
