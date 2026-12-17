import CommentEditor from "@app/posts/comment-editor.js";
import config from "@shared/config.js";
import $ from "cash-dom";
import * as validators from "@shared/validation-schemas.js";
import { successMsgs, errorMsgs } from "@shared/core-messages.js";
import {
    sendRequest,
    capitalize,
    lockWhileRunning,
    userInfo,
    Alert,
    renderEmpty,
    query,
    validateArrayItems,
    generatePostLink
} from "@app/core/common.js";

const commentState = {
    skip: 0,
    items: new Map(),
    postId: validators.idSchema("post ID").safeParse({ id: query.get("postId") }).data?.id || null,
}

const feed = $("#comments-feed");
const prevBtn = $("#comments-prev-btn");
const nextBtn = $("#comments-next-btn");
const backToPostBtn = $("#back-to-post-btn");

backToPostBtn.on("click", () => {
    window.location.href = generatePostLink(commentState.postId);
});

prevBtn.on("click", lockWhileRunning(async () => {
    await showComments(commentState.skip - config.COMMENTS_LIMIT);
}));

nextBtn.on("click", lockWhileRunning(async () => {
    const nextSkip = commentState.skip + config.COMMENTS_LIMIT;
    if (nextSkip > config.PAGINATION_MAX_SKIP) return;

    await showComments(nextSkip);
}));

feed.on("click", ".comment-edit-btn", lockWhileRunning(async function () {
    const comment = commentState.items.get(this.dataset.id);
    const instance = new CommentEditor("Edit comment", comment.content);
    const result = await instance.open();
    if (!result.isConfirmed) return;

    const response = await sendRequest({
        url: `/api/v1/comments/${comment._id}`,
        method: "PUT",
        body: { content: result.value }
    });

    if (!response.success) return Alert.error({ text: response.error });

    const updatedComment = { ...comment, ...response.comment };
    commentState.items.set(comment._id, updatedComment);

    const card = $(this).closest(".card");
    card.find(".comment-content").text(response.comment.content);

    insertEditedBadge(card);
    Alert.success({ text: successMsgs.updated("comment") });
}));

feed.on("click", ".comment-delete-btn", lockWhileRunning(async function () {
    const comment = commentState.items.get(this.dataset.id);
    const response = await sendRequest({
        url: `/api/v1/comments/${comment._id}`,
        method: "DELETE"
    });

    if (!response.success) return Alert.error({ text: response.error });

    commentState.items.delete(comment._id);
    $(this).closest(".card").remove();

    if (!commentState.items.size) {
        !commentState.skip
            ? renderComments()
            : await showComments(commentState.skip - config.COMMENTS_LIMIT);
    }

    Alert.success({ text: successMsgs.deleted("comment") });
}));

function insertEditedBadge(card) {
    if (!card.find(".is-edited").length) {
        $("<small>")
            .addClass("is-edited")
            .text("(Edited)")
            .appendTo(card);
    }
}

function renderComments(comments = []) {
    commentState.items.clear();
    feed.empty();

    const validComments = validateArrayItems(comments, validators.commentSchema);
    const hasComments = validComments.length > 0;

    prevBtn.prop("disabled", !commentState.skip);
    nextBtn.prop("disabled", !hasComments);

    if (!hasComments) return renderEmpty(feed);

    const fragment = new DocumentFragment();
    validComments.forEach(comment => {
        const user = comment.user;
        const id = comment._id;
        const card = $("<div>").addClass("card").appendTo(fragment);
        const header = $("<div>").addClass("space-between").appendTo(card);
        commentState.items.set(id, comment);

        $("<h3>")
            .addClass("overflow")
            .text(capitalize(user.username))
            .appendTo(header);

        if (user._id === userInfo._id) {
            const buttons = $("<div>").addClass("center").appendTo(header);

            $("<i>")
                .addClass("fas fa-pen-to-square icon comment-edit-btn")
                .attr({ role: "button", tabindex: "0", "data-id": id })
                .appendTo(buttons);

            $("<i>")
                .addClass("fas fa-trash icon comment-delete-btn")
                .attr({ role: "button", tabindex: "0", "data-id": id })
                .appendTo(buttons);
        }

        $("<p>")
            .addClass("comment-content")
            .text(comment.content)
            .appendTo(card);

        if (comment.editedAt) {
            insertEditedBadge(card);
        }
    });

    feed.append(fragment);
}

export default async function showComments(nextSkip = commentState.skip) {
    if (!commentState.postId) {
        Alert.error({ text: errorMsgs.validation.invalidFormat("post ID") });
        backToPostBtn.prop("disabled", true);
        return;
    }

    const response = await sendRequest({
        url: `/api/v1/posts/${commentState.postId}/comments/?skip=${nextSkip}`,
        requireAuth: false
    });

    if (!response.success) return Alert.error({ text: response.error });

    commentState.skip = nextSkip;
    renderComments(response.comments);
}