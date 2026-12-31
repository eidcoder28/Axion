import express from "express";
import { requireAuth } from "#domain/utils";
import * as validators from "#domain/express-validators";
import * as controllers from "#controllers/posts";

const router = express.Router();

router.get("/posts", validators.getPosts, controllers.getPosts);
router.post("/posts", requireAuth, validators.createPost, controllers.createPost);
router.get("/posts/:id", validators.getPost, controllers.getPost);
router.put("/posts/:id", requireAuth, validators.updatePost, controllers.updatePost);
router.delete("/posts/:id", requireAuth, validators.getPost, controllers.deletePost);
router.post("/posts/:id/like", requireAuth, validators.getPost, controllers.likePost);
router.delete("/posts/:id/like", requireAuth, validators.getPost, controllers.unlikePost);
router.get("/posts/:id/comments", validators.getComments, controllers.getComments);
router.post("/posts/:id/comments", requireAuth, validators.createComment, controllers.createComment);
router.put("/comments/:id", requireAuth, validators.updateComment, controllers.updateComment);
router.delete("/comments/:id", requireAuth, validators.deleteComment, controllers.deleteComment);

export default router;