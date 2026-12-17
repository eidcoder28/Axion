import validate, { setGlobalOptions } from "express-zod-safe";
import * as sharedValidators from "#shared/validation-schemas";
import * as validators from "#extras/validation-schemas";
import { errorMsgs } from "#shared/core-messages";
import { OperationalError } from "#core/common";

setGlobalOptions({
    handler: (data) => {
        const msg = data[0].errors.issues[0].message || errorMsgs.invalidCredentials();
        throw new OperationalError(msg);
    }
});

export const createPost = validate({ body: sharedValidators.postInputSchema });
export const updatePost = validate({ params: sharedValidators.idSchema("post ID"), body: sharedValidators.postInputSchema });
export const getPosts = validate({ query: validators.skipSchema });
export const getPost = validate({ params: sharedValidators.idSchema("post ID") });
export const deletePost = validate({ params: sharedValidators.idSchema("post ID") });
export const likePost = validate({ params: sharedValidators.idSchema("post ID") });
export const unlikePost = validate({ params: sharedValidators.idSchema("post ID") });

export const createComment = validate({ params: sharedValidators.idSchema("post ID"), body: sharedValidators.commentInputSchema });
export const updateComment = validate({ params: sharedValidators.idSchema("comment ID"), body: sharedValidators.commentInputSchema });
export const getComments = validate({ query: validators.skipSchema, params: sharedValidators.idSchema("post ID") });
export const deleteComment = validate({ params: sharedValidators.idSchema("comment ID") });

export const login = validate({ body: sharedValidators.loginSchema });
export const signup = validate({ body: sharedValidators.signupSchema });
export const getUserProfile = validate({ query: validators.skipSchema });