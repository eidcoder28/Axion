import express from "express";
import config from "#core/config";
import { requireAuth, limit } from "#core/common";
import * as validators from "#core/express-validators";
import * as controllers from "#controllers/auth";

const router = express.Router();
const authRateLimit = limit({ limit: config.AUTH_RATE_LIMIT_MAX_REQ });

router.post("/auth/login", authRateLimit, validators.loginValidator, controllers.login);
router.post("/auth/signup", authRateLimit, validators.signupValidator, controllers.signup);
router.delete("/auth/signout", requireAuth, controllers.signout);
router.get("/users/:id/profile", requireAuth, validators.getUserProfileValidator, controllers.getUserProfile);
router.get("/users/:id/posts", requireAuth, validators.getUserPostsValidator, controllers.getUserPosts);
router.get("/me", requireAuth, controllers.getAuthStatus);

export default router;