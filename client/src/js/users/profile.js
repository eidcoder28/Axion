import PostEditor from "@app/posts/post-editor.js";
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
    renderEmpty,
    validateArrayItems
} from "@app/core/common.js";

const profileState = {
    skip: 0,
    items: new Map(),
    user: null
}

const feed = $("#profile-feed");
const prevBtn = $("#profile-feed-prev-btn");
const nextBtn = $("#profile-feed-next-btn");

prevBtn.on("click", lockWhileRunning(async () => {
    await showProfile(profileState.skip - config.USER_POSTS_LIMIT);
}));

nextBtn.on("click", lockWhileRunning(async () => {
    const nextSkip = profileState.skip + config.USER_POSTS_LIMIT;
    if (nextSkip > config.PAGINATION_MAX_SKIP) return;

    await showProfile(nextSkip);
}));

feed.on("click", ".profile-post-share-btn", function () {
    const post = profileState.items.get(this.dataset.id);
    copy(generatePostLink(post._id));
});

feed.on("click", ".profile-post-delete-btn", lockWhileRunning(async function () {
    const post = profileState.items.get(this.dataset.id);
    const { response } = await sendRequest({
        url: `/api/v1/posts/${post._id}`,
        method: "DELETE"
    });

    if (!response.success) return Alert.error({ text: response.msg });

    profileState.items.delete(post._id);
    $(this).closest(".card").remove();

    if (!profileState.items.size) {
        !profileState.skip
            ? renderPosts()
            : await showProfile(profileState.skip - config.USER_POSTS_LIMIT);
    }

    Alert.success({ text: successMsgs.deleted("post") });
}));

feed.on("click", ".profile-post-edit-btn", lockWhileRunning(async function () {
    const post = profileState.items.get(this.dataset.id);
    const instance = new PostEditor("Update post", post);
    const result = await instance.open();
    if (!result.isConfirmed) return;

    const { response } = await sendRequest({
        url: `/api/v1/posts/${post._id}`,
        method: "PUT",
        body: result.value
    });

    if (!response.success) return Alert.error({ text: response.msg });

    const updatedPost = { ...post, ...response.post };
    profileState.items.set(post._id, updatedPost);

    const card = $(this).closest(".card");
    card.find(".post-title").text(capitalize(updatedPost.title));
    card.find(".post-content").html(renderSafeHtml(updatedPost.content) || "No content found.");

    Alert.success({ text: successMsgs.updated("post") });
}));

function renderPosts(posts = []) {
    profileState.items.clear();
    feed.empty();

    const validPosts = validateArrayItems(posts, validators.postSchema);
    const hasPosts = validPosts.length > 0;

    prevBtn.prop("disabled", !profileState.skip);
    nextBtn.prop("disabled", !hasPosts);

    if (!hasPosts) return renderEmpty(feed);

    const fragment = new DocumentFragment();
    validPosts.forEach(post => {
        const id = post._id;
        const card = $("<div>").addClass("card").appendTo(fragment);
        const header = $("<div>").addClass("space-between").appendTo(card);
        profileState.items.set(id, post);

        $("<h2>")
            .addClass("overflow post-title")
            .text(capitalize(post.title))
            .appendTo(header);

        $("<i>")
            .addClass("fas fa-link icon profile-post-share-btn")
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

    feed.append(fragment);
}

export default async function showProfile(nextSkip = profileState.skip) {
    const { response } = await sendRequest({
        url: `/api/v1/me/profile/?skip=${nextSkip}`
    });

    if (!response.success) return Alert.error({ text: response.msg });

    const user = response.user;
    
    if (!validators.userSchema.safeParse(user).success) {
        return Alert.error({ text: errorMsgs.unexpected() });
    }

    profileState.skip = nextSkip;
    profileState.user = {
        username: capitalize(user.username),
        id: user._id,
        me: user._id === userInfo._id
    }

    renderPosts(response.posts);
}