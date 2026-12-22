import { Schema, model } from "mongoose";
import config from "#core/config";

const usersSchema = new Schema({
    password: { type: String, required: true },
    email: {
        type: String,
        trim: true,
        match: /.+\@.+\..+/,
        required: true,
        maxLength: config.EMAIL_MAX_LENGTH
    },
    username: {
        type: String,
        trim: true,
        required: true,
        lowercase: true,
        minLength: config.USERNAME_MIN_LENGTH,
        maxLength: config.USERNAME_MAX_LENGTH
    }
}, { timestamps: true });

usersSchema.index({ username: -1 }, { unique: true });
usersSchema.index({ email: -1 }, { unique: true });

const likesSchema = new Schema({
    user: { type: Schema.Types.ObjectId, ref: "User", required: true },
    post: { type: Schema.Types.ObjectId, ref: "Post", required: true },
}, { timestamps: true });

likesSchema.index({ post: -1, user: -1 }, { unique: true });

const postsSchema = new Schema({
    title: { type: String, trim: true, required: true, maxLength: config.POST_TITLE_MAX_LENGTH },
    content: { type: String, trim: true, required: true, maxLength: config.POST_CONTENT_MAX_LENGTH },
    likes: { type: Number, default: 0, min: 0 },
    user: { type: Schema.Types.ObjectId, ref: "User", required: true },
    editedAt: { type: Date, default: null }
}, { timestamps: true });

postsSchema.index({ user: -1 });
postsSchema.index({ createdAt: -1, _id: -1 });
postsSchema.virtual("likedByMe", {
    ref: "Like",
    localField: "_id",
    foreignField: "post",
    count: true
});

const commentsSchema = new Schema({
    post: { type: Schema.Types.ObjectId, ref: "Post", required: true },
    user: { type: Schema.Types.ObjectId, ref: "User", required: true },
    content: { type: String, trim: true, required: true, maxLength: config.COMMENTS_MAX_LENGTH },
    editedAt: { type: Date, default: null }
}, { timestamps: true });

commentsSchema.index({ post: -1, createdAt: -1, _id: -1 });

export default {
    User: model("User", usersSchema, "users"),
    Like: model("Like", likesSchema, "likes"),
    Post: model("Post", postsSchema, "posts"),
    Comment: model("Comment", commentsSchema, "comments")
}