import "dotenv/config";
import session from "express-session";
import { RedisStore } from "connect-redis";
import sessionRedis from "./sessionRedis.js";

const sessionSecret = process.env.SESSION_SECRET;

if (!sessionSecret) {
    throw new Error("SESSION_SECRET is missing");
}

declare module "express-session" {
    interface SessionData {
        userId?: string;
        oauthState?: string;
    }
}

const redisStore = new RedisStore({
    client: sessionRedis,
    prefix: "mailflow:session:",
});

const sessionMiddleware = session({
    store: redisStore,
    name: "mailflow.sid",
    secret: sessionSecret,
    resave: false,
    saveUninitialized: false,

    cookie: {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "lax",
        maxAge: 7 * 24 * 60 * 60 * 1000,
    },
});

export default sessionMiddleware;