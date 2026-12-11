import express from "express";
import { requireAuth } from "#core/common";
import * as validators from "#core/express-validators";
import * as controllers from "#controllers/posts";

const router = express.Router();

router.get("/posts", validators.getPostsValidator, controllers.getPosts);
router.post("/posts", requireAuth, validators.createPostsValidator, controllers.createPost);
router.get("/posts/:id", requireAuth, validators.getPostValidator, controllers.getPost);
router.put("/posts/:id", requireAuth, validators.editPostsValidator, controllers.updatePost);
router.delete("/posts/:id", requireAuth, validators.getPostValidator, controllers.deletePost);
router.post("/posts/:id/like", requireAuth, validators.getPostValidator, controllers.likePost);
router.delete("/posts/:id/like", requireAuth, validators.getPostValidator, controllers.unlikePost);
router.get("/posts/:id/comments", requireAuth, validators.getCommentsValidator, controllers.getComments);
router.post("/posts/:id/comments", requireAuth, validators.commentsValidator, controllers.createComment);
router.put("/comments/:id", requireAuth, validators.editCommentsValidator, controllers.updateComment);
router.delete("/comments/:id", requireAuth, validators.getCommentValidator, controllers.deleteComment);

export default router;
