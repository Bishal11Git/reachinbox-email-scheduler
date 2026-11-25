import "dotenv/config";
import { createClient } from "redis";

const sessionRedis = createClient({
    socket: {
        host: process.env.REDIS_HOST || "localhost",
        port: Number(process.env.REDIS_PORT || 6379),
    },
});

sessionRedis.on("error", (error) => {
    console.error("Session Redis error:", error.message);
});

export default sessionRedis;