import config from "@shared/config.js";
import * as validators from "@shared/validation-schemas.js";
import $ from "cash-dom";
import Swal from "sweetalert2";
import templates from "@app/core/templates.js";
import {
    sendRequest,
    lockWhileRunning,
    userInfo,
    Alert,
    initUserInfo
} from "@app/core/common.js";

const loggedInGroup = $("#auth-buttons");
const signUpBtn = $("#signup-btn");
const authConfig = {
    login: {
        html: templates.userLogin,
        endpoint: "/api/v1/auth/login",
        successMsg: "Logged in successfully!",
        fields: [
            { key: "username", selector: "#login-username", max: config.USERNAME_MAX_LENGTH },
            { key: "password", selector: "#login-password", max: config.PASSWORD_MAX_LENGTH }
        ],
        title: "Login",
        schema: validators.loginSchema
    },
    signup: {
        html: templates.userSignup,
        endpoint: "/api/v1/auth/signup",
        successMsg: "Account created successfully!",
        fields: [
            { key: "username", selector: "#signup-username", max: config.USERNAME_MAX_LENGTH },
            { key: "password", selector: "#signup-password", max: config.PASSWORD_MAX_LENGTH },
            { key: "email", selector: "#signup-email", max: config.EMAIL_MAX_LENGTH }
        ],
        title: "Signup",
        schema: validators.signupSchema
    }
}

async function openAuthModal(type = "signup") {
    const cfg = authConfig[type];
    const result = await Swal.fire({
        html: cfg.html(),
        title: cfg.title,
        stopKeydownPropagation: false,
        showCancelButton: true,
        confirmButtonText: "Submit",
        cancelButtonText: "Cancel",
        didOpen: () => {
            const popup = $(Swal.getPopup());
            cfg.fields.forEach(field => popup.find(field.selector).attr("maxLength", field.max));
        },
        preConfirm: () => {
            const popup = $(Swal.getPopup());
            const values = Object.fromEntries(
                cfg.fields.map(field => [field.key, popup.find(field.selector).val()])
            );

            const parsed = cfg.schema.safeParse(values);
            return parsed.success
                ? parsed.data
                : Swal.showValidationMessage(parsed.error.issues[0].message);
        }
    });

    if (!result.isConfirmed) return;

    const response = await sendRequest({
        url: cfg.endpoint,
        method: "POST",
        body: result.value,
        requireAuth: false
    });

    if (!response.success) return Alert.error({ text: response.error });
    await handleAuthSuccess({ msg: cfg.successMsg });
}

async function handleAuthSuccess(options = {}) {
    if (options.home) {
        window.location.href = "/";
        return;
    }

    Alert.success({ text: options.msg });
    await initUserInfo();
    toggleAuthButtons();
    document.dispatchEvent(new CustomEvent("auth:changed"));
}

export async function toggleAuthButtons() {
    const loggedIn = !!userInfo.loggedIn;

    signUpBtn.toggle(!loggedIn);
    loggedInGroup.toggle(loggedIn);
}

$(document).on("click", ".auth-link", lockWhileRunning(async function () {
    await openAuthModal($(this).data("target"));
}));

$("#signup-btn").on("click", lockWhileRunning(async () => {
    await openAuthModal();
}));

$("#signout-btn").on("click", lockWhileRunning(async () => {
    const response = await sendRequest({
        url: "/api/v1/auth/signout",
        method: "DELETE"
    });

    if (!response.success) return Alert.error({ text: response.error });
    
    await handleAuthSuccess({
        msg: "You have been logged out!",
        home: window.location.pathname === "/profile"
    });
}));