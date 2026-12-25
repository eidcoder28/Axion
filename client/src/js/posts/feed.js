import CommentEditor from "@app/posts/comment-editor.js";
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
    copy,
    Alert,
    userInfo,
    renderEmptyCard,
    query,
    validateArrayItems,
    insertEditedBadge
} from "@app/core/common.js";

export const feedState = {
    skip: 0,
    items: new Map(),
    customId: validators.idSchema("post ID").safeParse({ id: query.get("postId") }).data?.id || null
}

const feed = $("#feed");
const feedNavigation = $("#feed-navigation");

feed.on("click", ".post-view-btn", async function () {
    const post = feedState.items.get(this.dataset.id);
    window.location.href = generatePostLink(post._id);
});

feed.on("click", ".post-share-btn", function () {
    const post = feedState.items.get(this.dataset.id);
    copy(generatePostLink(post._id));
});

feed.on("click", ".post-like-btn", lockWhileRunning(async function () {
    const post = feedState.items.get(this.dataset.id);
    const likeBtn = $(this);
    const likesCount = likeBtn.find(".likes-count");
    const liked = likeBtn.hasClass("is-liked");
    const increment = liked ? -1 : 1;

    const { response } = await sendRequest({
        url: `/api/v1/posts/${post._id}/like`,
        method: liked ? "DELETE" : "POST"
    });

    if (!response.success) return Alert.error({ text: response.msg });

    likesCount.text(Number(likesCount.text()) + increment);
    likeBtn.toggleClass("is-liked");

    Alert.success({ text: `Post ${liked ? "unliked" : "liked"}.` });
}));

feed.on("click", ".post-comments-btn", lockWhileRunning(async function () {
    const post = feedState.items.get(this.dataset.id);
    window.location.href = generatePostLink(post._id, true);
}));

feed.on("click", ".post-add-comment-btn", lockWhileRunning(async function () {
    const post = feedState.items.get(this.dataset.id);
    const instance = new CommentEditor("Add comment");
    const result = await instance.open();
    if (!result.isConfirmed) return;

    const { response } = await sendRequest({
        url: `/api/v1/posts/${post._id}/comments`,
        method: "POST",
        body: { content: result.value }
    });

    if (!response.success) return Alert.error({ text: response.msg });
    Alert.success({ text: successMsgs.created("comment") });
}));

async function renderPosts(posts = [], viewMode = true) {
    feedState.items.clear();
    feed.empty();

    const validPosts = validateArrayItems(posts, validators.postSchema);
    const hasPosts = validPosts.length > 0;

    $("#feed-prev-btn").prop("disabled", !feedState.skip);
    $("#feed-next-btn").prop("disabled", !hasPosts);

    if (!hasPosts) return renderEmptyCard(feed);

    validPosts.forEach(post => {
        const likes = Number(post.likes) || 0;
        const loggedIn = userInfo.loggedIn;
        const user = post.user;
        const id = post._id;
        const card = $("<div>").addClass("card").appendTo(feed);
        const header = $("<div>").addClass("space-between").appendTo(card);
        feedState.items.set(id, post);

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
                .html(renderSafeHtml(post.content) || "No content found.")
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
            .attr("data-id", id)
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
            .html(`<i class="fas fa-thumbs-up"></i> <span class="likes-count">${likes}</span>`)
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
    const { response, statusCode } = await sendRequest({
        url: customId ?
            `/api/v1/posts/${customId}` :
            `/api/v1/posts/?skip=${nextSkip}`,
        requireAuth: false
    });

    if (statusCode === 404) renderEmptyCard(feed, response.msg);
    if (!response.success) return Alert.error({ text: response.msg });

    feedState.skip = nextSkip;
    renderPosts(response.posts, !!customId);
}

if (!feedState.customId) {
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
        .html("<i class='fas fa-caret-right'></i>")
        .on("click", lockWhileRunning(async () => {
            const nextSkip = feedState.skip + config.POSTS_LIMIT;
            if (nextSkip > config.PAGINATION_MAX_SKIP) return;

            await getFeed(null, nextSkip);
        }))
        .appendTo(feedNavigation);
}