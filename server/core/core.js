import express from "express";
import mongoose from "mongoose";
import pino from "pino";
import config from "#core/config";

export const logger = pino({
    level: config.LOG_LEVEL || "info",
});

export const app = express();

export async function connectMongo() {
    await mongoose.connect(config.MONGO_URI);
    logger.info("Mongo connected");
}

mongoose.connection.on("error", (err) => {
    logger.error({ err }, "Mongo runtime error");
});

mongoose.connection.on("disconnected", () => {
    logger.warn("Mongo disconnected; attempting to reconnect");
});

mongoose.connection.on("reconnected", () => {
    logger.info("Mongo reconnected");
});