import { app } from "#core/core";
import { errorMsgs } from "#shared/core-messages";

// TODO: Convert these to helpers to avoid name collisions

app.response.sendError = function ({
    statusCode = 400,
    response = {}
} = {}) {
    const { success, msg, ...restResponse } = response;

    this.status(statusCode).json({
        success: false,
        msg: msg || errorMsgs.unexpected(),
        ...restResponse
    });
}

app.response.sendSuccess = function ({
    statusCode = 200,
    response = {}
} = {}) {
    const { success, ...restResponse } = response;

    this.status(statusCode).json({
        success: true,
        ...restResponse
    });
}