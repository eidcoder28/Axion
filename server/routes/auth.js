import express from "express";
import config from "#core/config";
import { requireAuth, limit } from "#domain/utils";
import * as validators from "#domain/express-validators";
import * as controllers from "#controllers/auth";

const router = express.Router();
const authRateLimit = limit({ limit: config.AUTH_RATE_LIMIT_MAX_REQ });

router.post("/auth/login", authRateLimit, validators.login, controllers.login);
router.post("/auth/signup", authRateLimit, validators.signup, controllers.signup);
router.delete("/auth/signout", authRateLimit, requireAuth, controllers.signout);
router.get("/users/:id", requireAuth, validators.getUserProfile, controllers.getUserProfile);
router.get("/me/status", requireAuth, controllers.getAuthStatus);

export default router;