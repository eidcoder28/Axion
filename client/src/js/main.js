import "@fortawesome/fontawesome-free/css/all.min.css";
import { initQuickInfo, query } from "@app/common.js";
import $ from "cash-dom";
import { getPosts, postsState } from "@app/posts/main-feed.js";
import showProfile from "@app/users/profile.js"; 
import { toggleAuthButtons } from "@app/users/auth.js";
import "@app/posts/create.js";

const userId = query.get("userId");

await initQuickInfo();
toggleAuthButtons();

$(document).on("keydown", "[role='button']", function (e) {
    if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        e.stopPropagation();
        this.click();
    }
});

// I WON'T let you fetch both at once
if (userId) {
    showProfile(userId, true);
} else {
    getPosts(postsState.customId);
}