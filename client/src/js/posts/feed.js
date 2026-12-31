import openCommentEditor from "@app/posts/comment-editor.js";
import config from "@shared/config.js";
import * as validators from "@shared/validation-schemas.js";
import $ from "cash-dom";
import { successMsgs, errorMsgs } from "@shared/core-messages.js";
import {
    sendRequest,
    capitalize,
    renderSafeHtml,
    generatePostLink,
    lockWhileRunning,
    Alert,
    userSession,
    renderEmptyCard,
    query,
    validateArrayItems,
    insertEditedBadge,
    generateProfileLink
} from "@app/common/utils.js";

const targetPostId = query.get("postId");
export const feedState = {
    skip: 0,
    customId: validators.idSchema("post ID").safeParse({ id: targetPostId }).data?.id || null
}

const feed = $("#feed");
const feedNavigation = $("#feed-navigation");

feed.on("click", ".post-view-btn, .post-comments-btn", function () {
    const isComments = $(this).hasClass("post-comments-btn");
    window.location.href = generatePostLink(this.dataset.id, isComments);
});

feed.on("click", ".post-author", function () {
    const id = this.dataset.userId;
    const link = id === userSession?._id ? "/profile" : generateProfileLink(id);
    window.location.href = link;
});

feed.on("click", ".post-like-btn", lockWhileRunning(async function () {
    const id = this.dataset.id;
    const likeBtn = $(this);
    const likesCount = likeBtn.find(".likes-count");
    const liked = likeBtn.hasClass("is-liked");
    const increment = liked ? -1 : 1;

    const { response } = await sendRequest({
        url: `/api/v1/posts/${id}/like`,
        method: liked ? "DELETE" : "POST"
    });

    if (!response.success) return Alert.error({ text: response.msg });

    likesCount.text(Number(likesCount.text()) + increment);
    likeBtn.toggleClass("is-liked");

    Alert.success({ text: `Post ${liked ? "unliked" : "liked"}.` });
}));

feed.on("click", ".post-add-comment-btn", lockWhileRunning(async function () {
    const result = await openCommentEditor("Add comment");
    if (!result.isConfirmed) return;

    const { response } = await sendRequest({
        url: `/api/v1/posts/${this.dataset.id}/comments`,
        method: "POST",
        body: { content: result.value }
    });

    if (!response.success) return Alert.error({ text: response.msg });
    Alert.success({ text: successMsgs.created("comment") });
}));

if (!targetPostId) {
    $("<button>")
        .attr("id", "feed-prev-btn")
        .prop("disabled", true)
        .html("<i class='fas fa-caret-left'></i>")
        .on("click", lockWhileRunning(async () => {
            const nextSkip = feedState.skip - config.POSTS_LIMIT;
            await getFeed(null, nextSkip);
        }))
        .appendTo(feedNavigation);

    $("<button>")
        .attr("id", "feed-next-btn")
        .prop("disabled", true)
        .html("<i class='fas fa-caret-right'></i>")
        .on("click", lockWhileRunning(async () => {
            await getFeed(null, feedState.skip + config.POSTS_LIMIT);
        }))
        .appendTo(feedNavigation);
}

async function renderPosts(posts = [], viewMode = true) {
    feed.empty();
    const validPosts = validateArrayItems(posts, validators.postSchema);
    const hasPosts = validPosts.length > 0;
    $("#feed-prev-btn").prop("disabled", !feedState.skip);
    $("#feed-next-btn").prop("disabled", !hasPosts || feedState.skip + config.POSTS_LIMIT > config.PAGINATION_MAX_SKIP);
    if (!hasPosts) return renderEmptyCard(feed);

    validPosts.forEach(post => {
        const loggedIn = userSession.loggedIn;
        const user = post.user;
        const id = post._id;
        const card = $("<div>").addClass("card").appendTo(feed);
        const header = $("<div>").addClass("space-between").appendTo(card);

        $("<h2>")
            .addClass("overflow")
            .text(capitalize(post.title))
            .appendTo(header);

        $("<i>")
            .addClass("fas fa-link icon post-share-btn")
            .attr({ role: "button", tabindex: "0", "data-id": id })
            .appendTo(header);

        if (viewMode) {
            $("<div>")
                .addClass("post-content")
                .html(renderSafeHtml(post.content))
                .appendTo(card);
        } else {
            $("<button>")
                .addClass("post-view-btn w-full")
                .attr("data-id", id)
                .html("<i class='fas fa-eye'></i> View post")
                .appendTo(card);
        }

        const meta = $("<div>")
            .addClass("space-between")
            .appendTo(card);

        $("<p>")
            .addClass("post-author")
            .attr({ role: "button", tabindex: "0", "data-user-id": user._id })
            .text(`Created by: ${capitalize(user.username)}`)
            .appendTo(meta);

        if (post.editedAt) {
            insertEditedBadge(meta);
        }

        const reactions = $("<div>")
            .addClass("post-actions-container")
            .appendTo(card);

        const likeBtn = $("<button>")
            .addClass("post-like-btn")
            .attr("data-id", id)
            .html(`<i class="fas fa-thumbs-up"></i> <span class="likes-count">${post.likes}</span>`)
            .prop("disabled", !loggedIn)
            .appendTo(reactions);

        if (post.likedByMe) {
            likeBtn.addClass("is-liked");
        }

        $("<button>")
            .addClass("post-comments-btn")
            .attr("data-id", id)
            .html(`<i class="fas fa-comments"></i>`)
            .appendTo(reactions);

        $("<button>")
            .addClass("post-add-comment-btn")
            .attr("data-id", id)
            .html(`<i class="fas fa-comment-medical"></i>`)
            .prop("disabled", !loggedIn)
            .appendTo(reactions);
    });
}

export async function getFeed(customId = null, nextSkip = feedState.skip) {
    if (targetPostId && !customId) {
        renderEmptyCard(feed, errorMsgs.validation.invalidFormat("post ID"));
        $("#feed-next-btn").prop("disabled", true);
        return;
    }

    const { response, statusCode } = await sendRequest({
        url: customId ?
            `/api/v1/posts/${customId}` :
            `/api/v1/posts/?skip=${nextSkip}`,
        requireAuth: false
    });

    if (statusCode === 404) {
        renderEmptyCard(feed, response.msg);
        $("#feed-next-btn").prop("disabled", true);
        return;
    }

    if (!response.success) return Alert.error({ text: response.msg });

    feedState.skip = nextSkip;
    renderPosts(response.posts, !!customId);
}