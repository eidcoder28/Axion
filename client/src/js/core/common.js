import $ from "cash-dom";
import Swal from "sweetalert2";
import { marked } from "marked";
import config from "@shared/config.js";
import { errorMsgs } from "@shared/core-messages.js";
import "@bprogress/core/css";
import { BProgress } from "@bprogress/core";
import xss from "xss";
import { htmlTagNames } from "html-tag-names";

const allowedTags = new Set(config.ALLOWED_TAGS);
const realTags = new Set(htmlTagNames);
export const query = new URLSearchParams(window.location.search);
export let userInfo = {};

function toObject(obj) {
    return Object.prototype.toString.call(obj) === "[object Object]" ? obj : {};
}

export async function initUserInfo() {
    const { response: { success, ...userData } } = await sendRequest({
        url: "/api/v1/me/status",
        loading: false,
        requireAuth: false
    });

    if (success) Object.assign(userInfo, userData);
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
    const clean = xss(parsed, {
        whiteList: Object.fromEntries([...allowedTags].map(tag => [tag, []])),
        stripIgnoreTagBody: ["script", "style"],
        onIgnoreTag(tag, html) {
            if (realTags.has(tag)) {
                return "";
            }

            return html.replace(/</g, "&lt;").replace(/>/g, "&gt;");
        }
    });

    return clean;
}

export function renderEmptyCard(dest, msg = "No data found.") {
    $("<div>")
        .addClass("state-nothing-found")
        .append($("<b>").text(msg))
        .appendTo(dest);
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
                statusCode: 401,
                response: {
                    msg: errorMsgs.notAuthenticated()
                }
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

        if (response.status === 401) {
            Object.keys(userInfo).forEach(key => delete userInfo[key]);
            Object.assign(userInfo, { loggedIn: false });
            toggleAuthButtons();
        }

        return {
            statusCode: response.status,
            response: data
        }
    } catch (err) {
        console.error(err);

        return {
            statusCode: null,
            response: {
                msg: errorMsgs.unexpected()
            }
        }
    } finally {
        if (loading) BProgress.done();
    }
}

export function capitalize(str) {
    return str.charAt(0).toUpperCase() + str.slice(1);
}

export function toggleAuthButtons() {
    const loggedIn = userInfo.loggedIn;
    $("#auth-buttons").toggle(loggedIn);
    $("#signup-btn").toggle(!loggedIn);
}

export async function handleAuthSuccess(options = {}) {
    if (options.home) {
        window.location.href = "/";
        return;
    }

    await initUserInfo();
    toggleAuthButtons();
    document.dispatchEvent(new CustomEvent("auth:changed"));

    Alert.success({ text: options.msg });
}

export function insertEditedBadge(dest) {
    if (!dest.find(".is-edited").length) {
        $("<small>")
            .addClass("is-edited")
            .text("(Edited)")
            .appendTo(dest);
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