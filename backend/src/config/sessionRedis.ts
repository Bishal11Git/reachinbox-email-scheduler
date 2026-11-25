import "dotenv/config";
import { createClient } from "redis";

const sessionRedis = createClient({
    password: process.env.REDIS_PASSWORD || undefined,
    socket: {
        host: process.env.REDIS_HOST || "localhost",
        port: Number(process.env.REDIS_PORT || 6379),
        ...(process.env.REDIS_TLS === "true"
            ? { tls: true as const }
            : {}),
    },
});

sessionRedis.on("error", (error) => {
    console.error("Session Redis error:", error.message);
});

export default sessionRedis;