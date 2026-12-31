import "@fortawesome/fontawesome-free/css/all.min.css";
import "@app/common/components.js";
import "@app/posts/create.js";
import "@app/users/auth.js";
import $ from "cash-dom";
import {
    initUserSession,
    toggleAuthButtons,
    copy,
    userSession,
    generatePostLink
} from "@app/common/utils.js";

await initUserSession();
if (userSession.loggedIn) toggleAuthButtons();

$(document).on("keydown", "[role='button']", function (e) {
    if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        e.stopPropagation();
        this.click();
    }
});

$(document).on("click", ".post-share-btn", function () {
    copy(generatePostLink(this.dataset.id));
});

const path = window.location.pathname;

if (path === "/") {
    const { getFeed, feedState } = await import("@app/posts/feed.js");
    getFeed(feedState.customId);
    document.addEventListener("auth:changed", () => getFeed(feedState.customId));
} else if (path === "/profile") {
    const { default: showProfile } = await import("@app/users/profile.js");
    showProfile();
} else if (path === "/comments") {
    const { default: showComments } = await import("@app/posts/comments.js");
    showComments();
    document.addEventListener("auth:changed", () => showComments());
}