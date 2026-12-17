import $ from "cash-dom";
import Swal from "sweetalert2";
import { marked } from "marked";
import DOMPurify from "dompurify";
import config from "@shared/config.js";
import { errorMsgs } from "@shared/core-messages.js";
import "@bprogress/core/css";
import { BProgress } from "@bprogress/core";

BProgress.configure({
    showSpinner: false,
    trickleSpeed: 200,
    minimum: 0.1,
});

function toObject(obj) {
    return Object.prototype.toString.call(obj) === "[object Object]" ? obj : {};
}

export async function copy(text) {
    try {
        await navigator.clipboard.writeText(text);
        Alert.success({ text: "Copied!" });
    } catch {
        Alert.error({ text: "Failed to copy." });
    }
}

export function renderSafeHtml(raw, parse = true) {
    const parsed = parse ? marked.parse(raw) : raw;
    return DOMPurify.sanitize(parsed, {
        ALLOWED_TAGS: config.ALLOWED_TAGS,
        KEEP_CONTENT: false
    }).trim();
}

export function validateArrayItems(arr, schema) {
    return arr.flatMap(item => {
        const result = schema.safeParse(item);
        return result.success ? [result.data] : [];
    });
}

export function generatePostLink(postId, comments = false) {
    return `${window.location.origin}${comments ? "/comments" : ""}?postId=${postId}`;
}

export function renderEmpty(container) {
    $("<div>")
        .addClass("state-nothing-found")
        .append($("<b>").text("No data found."))
        .appendTo(container);
}

export function lockWhileRunning(fn) {
    return async function (e) {
        const el = $(e.currentTarget);
        if (el.data("locked")) return;
        el.data("locked", true).addClass("disabled");

        try {
            await fn.call(this, e);
        } catch (err) {
            console.error(err);
            Alert.error({ text: errorMsgs.unexpected() });
        } finally {
            el.data("locked", false).removeClass("disabled");
        }
    }
}

export async function sendRequest(options = {}) {
    const {
        body,
        requireAuth = true,
        loading = true,
        ...requestConfig
    } = options;

    if (loading) BProgress.start();

    try {
        if (requireAuth && !userInfo.loggedIn) {
            return {
                error: errorMsgs.notAuthenticated()
            }
        }

        const response = await fetch(requestConfig.url, {
            ...requestConfig,
            headers: {
                "Content-Type": "application/json",
                ...requestConfig.headers
            },
            body: JSON.stringify(body)
        });

        const data = toObject(await response.json());

        if (!response.ok) {
            const { error, ...restErrData } = data;

            return {
                ...restErrData,
                error: error || errorMsgs.unexpected()
            }
        }

        return data;
    } catch (err) {
        console.error(err);

        return {
            error: errorMsgs.unexpected()
        }
    } finally {
        if (loading) BProgress.done();
    }
}

export function capitalize(str) {
    return str.charAt(0).toUpperCase() + str.slice(1);
}

export let userInfo = {};

export async function initUserInfo() {
    const data = await sendRequest({
        url: "/api/v1/me/status",
        loading: false,
        requireAuth: false
    });

    if (data.resetUserInfo) {
        Object.keys(userInfo).forEach(key => delete userInfo[key]);
        Object.assign(userInfo, data);
    }
}

const BaseToast = Swal.mixin({
    toast: true,
    position: "bottom-end",
    showConfirmButton: false,
    timer: 1500,
    timerProgressBar: true,
    didOpen: toast => {
        toast.onmouseenter = Swal.stopTimer;
        toast.onmouseleave = Swal.resumeTimer;
    }
});

export const Alert = {
    success: (options = {}) => BaseToast.fire({ icon: "success", title: "Success", ...options }),
    error: (options = {}) => BaseToast.fire({ icon: "error", title: "Error", ...options }),
    info: (options = {}) => BaseToast.fire({ icon: "info", title: "Info", ...options })
}

export const query = new URLSearchParams(window.location.search);