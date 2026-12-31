import { Schema, model } from "mongoose";

const usersSchema = new Schema({
    password: String,
    email: String,
    username: String
}, { timestamps: true });

usersSchema.index({ username: -1 }, { unique: true });
usersSchema.index({ email: -1 }, { unique: true });

const likesSchema = new Schema({
    user: { type: Schema.Types.ObjectId, ref: "User" },
    post: { type: Schema.Types.ObjectId, ref: "Post" }
}, { timestamps: true });

likesSchema.index({ post: -1, user: -1 }, { unique: true });

const postsSchema = new Schema({
    title: String,
    content: String,
    likes: { type: Number, default: 0 },
    user: { type: Schema.Types.ObjectId, ref: "User" },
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
    post: { type: Schema.Types.ObjectId, ref: "Post" },
    user: { type: Schema.Types.ObjectId, ref: "User" },
    content: String,
    editedAt: { type: Date, default: null }
}, { timestamps: true });

commentsSchema.index({ post: -1, createdAt: -1, _id: -1 });

export default {
    User: model("User", usersSchema, "users"),
    Like: model("Like", likesSchema, "likes"),
    Post: model("Post", postsSchema, "posts"),
    Comment: model("Comment", commentsSchema, "comments")
}