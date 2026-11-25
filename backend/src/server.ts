import "dotenv/config";
import express from "express";
import cors from "cors";
import path from "node:path";

import prisma from "./config/database.js";
import redis from "./config/redis.js";
import sessionRedis from "./config/sessionRedis.js";
import sessionMiddleware from "./config/session.js";
import bullBoard from "./config/bullBoard.js";
import emailQueue from "./queues/emailQueue.js";

import authRoutes from "./routes/authRoutes.js";
import emailRoutes from "./routes/emailRoutes.js";
import senderRoutes from "./routes/senderRoutes.js";
import searchRoutes from "./routes/searchRoutes.js";

import { requireAdmin } from "./middleware/requireAdmin.js";
import emailWorker from "./workers/emailWorker.js";
import { recoverScheduledEmails } from "./services/recoveryService.js";

const app = express();

app.set("trust proxy", 1);

const PORT = Number(process.env.PORT || 5000);

const frontendUrl =
    process.env.FRONTEND_URL || "http://localhost:5173";

app.use(cors({
    origin: frontendUrl,
    credentials: true,
}));

app.use(express.json({ limit: "2mb" }));
app.use(sessionMiddleware);

app.use("/api/auth", authRoutes);
app.use("/api/emails", emailRoutes);
app.use("/api/senders", senderRoutes);
app.use("/api/search", searchRoutes);

app.use(
    "/admin/queues",
    requireAdmin,
    bullBoard.getRouter()
);

app.get("/api/health", async (req, res) => {
    try {
        await prisma.$queryRaw`SELECT 1`;
        await redis.ping();
        await sessionRedis.ping();
        await emailQueue.getJobCounts();

        res.status(200).json({
            status: "success",
            server: "running",
            database: "connected",
            redis: "connected",
            sessionRedis: "connected",
            queue: "ready",
        });

    } catch (error) {
        console.error("Health check failed:", error);

        res.status(503).json({
            status: "error",
            message: "Service unavailable",
        });
    }
});

const frontendPath = path.resolve(
    process.cwd(),
    "../frontend/dist"
);

app.use(express.static(frontendPath));

app.get("/", (req, res) => {
    res.sendFile(
        path.join(frontendPath, "index.html")
    );
});

async function startServer() {
    try {
        await prisma.$connect();
        console.log("PostgreSQL connected");

        await redis.ping();
        console.log("Redis connected");

        await sessionRedis.connect();
        console.log("Session Redis connected");

        await emailQueue.waitUntilReady();
        console.log("Email queue ready");

        await recoverScheduledEmails();

        await emailWorker.waitUntilReady();

        void emailWorker.run().catch((error) => {
            console.error("Email worker failed:", error);
        });

       app.listen(PORT, process.env.HOST || "127.0.0.1", () => {
            console.log(`Server running on port ${PORT}`);
            console.log("Frontend hosting enabled");
            console.log("Google authentication enabled");
            console.log("Elasticsearch search enabled");
            console.log("Bull Board enabled");
            console.log("Email worker started");
        });

    } catch (error) {
        console.error("Failed to start server:", error);
        process.exit(1);
    }
}

void startServer();