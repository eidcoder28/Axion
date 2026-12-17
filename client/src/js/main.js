import "@fortawesome/fontawesome-free/css/all.min.css";
import "@app/core/components.js";
import "@app/posts/create.js";
import "@app/users/auth.js";
import $ from "cash-dom";
import { initUserInfo, toggleAuthButtons, userInfo } from "@app/core/common.js";

await initUserInfo();
if (userInfo.loggedIn) toggleAuthButtons();

$(document).on("keydown", "[role='button']", function (e) {
    if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        e.stopPropagation();
        this.click();
    }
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