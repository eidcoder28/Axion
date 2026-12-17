import PostEditor from "@app/posts/post-editor.js";
import $ from "cash-dom";
import { successMsgs } from "@shared/core-messages.js";
import {
    lockWhileRunning,
    sendRequest,
    Alert
} from "@app/core/common.js";

$("#create-post-btn").on("click", lockWhileRunning(async () => {
    const instance = new PostEditor("Create post");
    const result = await instance.open();
    if (!result.isConfirmed) return;

    const { response } = await sendRequest({
        url: "/api/v1/posts",
        method: "POST",
        body: result.value
    });

    if (!response.success) return Alert.error({ text: response.msg });
    Alert.success({ text: successMsgs.created("post") });
}));