import pino from "pino";
import config from "#core/config";

const logger = pino({
    level: config.LOG_LEVEL || "info"
});

export default logger;