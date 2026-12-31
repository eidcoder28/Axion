import openCommentEditor from "@app/posts/comment-editor.js";
import config from "@shared/config.js";
import $ from "cash-dom";
import * as validators from "@shared/validation-schemas.js";
import { successMsgs, errorMsgs } from "@shared/core-messages.js";
import {
    sendRequest,
    capitalize,
    lockWhileRunning,
    userSession,
    Alert,
    renderEmptyCard,
    query,
    validateArrayItems,
    generatePostLink,
    insertEditedBadge,
    renderSafeHtml
} from "@app/common/utils.js";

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
    await showComments(commentState.skip + config.COMMENTS_LIMIT);
}));

feed.on("click", ".comment-edit-btn", lockWhileRunning(async function () {
    const id = this.dataset.id;
    const comment = commentState.items.get(id);
    const result = await openCommentEditor("Edit comment", comment.content);
    if (!result.isConfirmed) return;

    const { response } = await sendRequest({
        url: `/api/v1/comments/${id}`,
        method: "PUT",
        body: { content: result.value }
    });

    if (!response.success) return Alert.error({ text: response.msg });

    const updatedComment = { ...comment, ...response.comment };
    commentState.items.set(id, updatedComment);

    const card = $(this).closest(".card");
    card.find(".comment-content").html(renderSafeHtml(updatedComment.content));

    insertEditedBadge(card);
    Alert.success({ text: successMsgs.updated("comment") });
}));

feed.on("click", ".comment-delete-btn", lockWhileRunning(async function () {
    const id = this.dataset.id;
    const { response } = await sendRequest({
        url: `/api/v1/comments/${id}`,
        method: "DELETE"
    });

    if (!response.success) return Alert.error({ text: response.msg });

    commentState.items.delete(id);
    $(this).closest(".card").remove();

    if (!commentState.items.size) {
        !commentState.skip
            ? renderComments()
            : await showComments(commentState.skip - config.COMMENTS_LIMIT);
    }

    Alert.success({ text: successMsgs.deleted("comment") });
}));

function renderComments(comments = []) {
    feed.empty();
    commentState.items.clear();
    const validComments = validateArrayItems(comments, validators.commentSchema);
    const hasComments = validComments.length > 0;
    prevBtn.prop("disabled", !commentState.skip);
    nextBtn.prop("disabled", !hasComments || commentState.skip + config.COMMENTS_LIMIT > config.PAGINATION_MAX_SKIP);
    if (!hasComments) return renderEmptyCard(feed);

    validComments.forEach(comment => {
        const user = comment.user;
        const id = comment._id;
        const card = $("<div>").addClass("card").appendTo(feed);
        const header = $("<div>").addClass("space-between").appendTo(card);
        commentState.items.set(id, comment);

        $("<h3>")
            .addClass("overflow")
            .text(capitalize(user.username))
            .appendTo(header);

        if (user._id === userSession._id) {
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
            .html(renderSafeHtml(comment.content))
            .appendTo(card);

        if (comment.editedAt) {
            insertEditedBadge(card);
        }
    });
}

export default async function showComments(nextSkip = commentState.skip) {
    const id = commentState.postId;
    if (!id) {
        renderEmptyCard(feed, errorMsgs.validation.invalidFormat("post ID"));
        backToPostBtn.prop("disabled", true);
        nextBtn.prop("disabled", true);
        return;
    }

    const { response, statusCode } = await sendRequest({
        url: `/api/v1/posts/${id}/comments/?skip=${nextSkip}`,
        requireAuth: false
    });

    if (statusCode === 404) {
        renderEmptyCard(feed, response.msg);
        backToPostBtn.prop("disabled", true);
        nextBtn.prop("disabled", true);
        return;
    }

    if (!response.success) return Alert.error({ text: response.msg });

    commentState.skip = nextSkip;
    renderComments(response.comments);
}