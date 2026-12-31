import openPostEditor from "@app/posts/post-editor.js";
import config from "@shared/config.js";
import * as validators from "@shared/validation-schemas.js";
import $ from "cash-dom";
import { successMsgs, errorMsgs } from "@shared/core-messages.js";
import {
    sendRequest,
    capitalize,
    renderSafeHtml,
    lockWhileRunning,
    copy,
    Alert,
    userSession,
    renderEmptyCard,
    validateArrayItems,
    query,
    generateProfileLink
} from "@app/common/utils.js";

const targetUserId = query.get("userId");
const profileState = {
    skip: 0,
    items: new Map(),
    user: null,
    link: null,
    userId: !targetUserId ? userSession._id : validators.idSchema("user ID").safeParse({ id: targetUserId }).data?.id || null
}

const feed = $("#profile-feed");
const linkContainer = $("#profile-link-container");
const prevBtn = $("#profile-feed-prev-btn");
const nextBtn = $("#profile-feed-next-btn");

prevBtn.on("click", lockWhileRunning(async () => {
    await showProfile(profileState.skip - config.USER_POSTS_LIMIT);
}));

nextBtn.on("click", lockWhileRunning(async () => {
    await showProfile(profileState.skip + config.USER_POSTS_LIMIT);
}));

feed.on("click", ".profile-post-delete-btn", lockWhileRunning(async function () {
    const id = this.dataset.id;
    const { response } = await sendRequest({
        url: `/api/v1/posts/${id}`,
        method: "DELETE"
    });

    if (!response.success) return Alert.error({ text: response.msg });

    profileState.items.delete(id);
    $(this).closest(".card").remove();

    if (!profileState.items.size) {
        !profileState.skip
            ? renderPosts()
            : await showProfile(profileState.skip - config.USER_POSTS_LIMIT);
    }

    Alert.success({ text: successMsgs.deleted("post") });
}));

feed.on("click", ".profile-post-edit-btn", lockWhileRunning(async function () {
    const id = this.dataset.id;
    const post = profileState.items.get(id);
    const result = await openPostEditor("Update post", post);
    if (!result.isConfirmed) return;

    const { response } = await sendRequest({
        url: `/api/v1/posts/${id}`,
        method: "PUT",
        body: result.value
    });

    if (!response.success) return Alert.error({ text: response.msg });

    const updatedPost = { ...post, ...response.post };
    profileState.items.set(id, updatedPost);

    const card = $(this).closest(".card");
    card.find(".post-title").text(capitalize(updatedPost.title));
    card.find(".post-content").html(renderSafeHtml(updatedPost.content) || "No content found.");

    Alert.success({ text: successMsgs.updated("post") });
}));

function renderPosts(posts = []) {
    feed.empty();
    profileState.items.clear();
    const validPosts = validateArrayItems(posts, validators.postSchema);
    const hasPosts = validPosts.length > 0;
    prevBtn.prop("disabled", !profileState.skip);
    nextBtn.prop("disabled", !hasPosts || profileState.skip + config.USER_POSTS_LIMIT > config.PAGINATION_MAX_SKIP);
    if (!hasPosts) return renderEmptyCard(feed);

    validPosts.forEach(post => {
        const id = post._id;
        const card = $("<div>").addClass("card").appendTo(feed);
        const header = $("<div>").addClass("space-between").appendTo(card);
        profileState.items.set(id, post);

        $("<h2>")
            .addClass("overflow post-title")
            .text(capitalize(post.title))
            .appendTo(header);

        $("<i>")
            .addClass("fas fa-link icon post-share-btn")
            .attr({ role: "button", tabindex: "0", "data-id": id })
            .appendTo(header);

        $("<div>")
            .addClass("post-content")
            .html(renderSafeHtml(post.content) || "No content found.")
            .appendTo(card);

        if (profileState.user.me) {
            const buttons = $("<div>").addClass("center-overflow").appendTo(card);

            $("<button>")
                .addClass("btn-danger w-full profile-post-delete-btn")
                .attr("data-id", id)
                .html("<i class='fas fa-trash'></i>")
                .appendTo(buttons);

            $("<button>")
                .addClass("w-full profile-post-edit-btn")
                .attr("data-id", id)
                .html("<i class='fas fa-edit'></i>")
                .appendTo(buttons);
        }
    });
}

export default async function showProfile(nextSkip = profileState.skip) {
    const id = profileState.userId;
    if (!id) {
        renderEmptyCard(feed, errorMsgs.validation.invalidFormat("user ID"));
        nextBtn.prop("disabled", true);
        return;
    }

    const { response, statusCode } = await sendRequest({
        url: `/api/v1/users/${id}/?skip=${nextSkip}`
    });

    if ([404, 401].includes(statusCode)) {
        renderEmptyCard(feed, response.msg);
        nextBtn.prop("disabled", true);
        return;
    }
    if (!response.success) return Alert.error({ text: response.msg });

    const user = response.user;

    if (!validators.userSchema.safeParse(user).success) {
        return Alert.error({ text: errorMsgs.unexpected() });
    }

    profileState.skip = nextSkip;
    profileState.link = generateProfileLink(user._id);
    profileState.user = {
        username: capitalize(user.username),
        id: user._id,
        me: user._id === userSession._id
    }

    $("#profile-username").text(user.username);
    $("#profile-link")
        .attr("href", profileState.link)
        .text(profileState.link);

    if (!linkContainer.find(".fa-copy").length) {
        $("<i>")
            .attr({ role: "button", tabindex: "0" })
            .addClass("fas fa-copy icon")
            .on("click", function () {
                copy(profileState.link);
            })
            .appendTo(linkContainer);
    }

    renderPosts(response.posts);
}