import "dotenv/config";

import {
    Worker,
    UnrecoverableError,
    DelayedError,
} from "bullmq";

import redis from "../config/redis.js";
import prisma from "../config/database.js";

import { sendEmail } from "../services/emailService.js";
import { decrypt } from "../utils/encryption.js";

import type { EmailJobData } from "../queues/emailQueue.js";

import { checkRateLimit } from "../services/rateLimiterService.js";
import { indexEmails } from "../services/elasticsearchService.js";

const emailWorker = new Worker<EmailJobData>(
    "email-queue",

    async (job, token) => {
        const email = await prisma.email.findUnique({
            where: {
                id: job.data.emailId,
            },

            include: {
                campaign: true,
                sender: true,
            },
        });

        if (!email) {
            throw new UnrecoverableError("Email not found");
        }

        if (email.status === "SENT") {
            console.log("Email already sent:", email.id);

            void indexEmails([email.id]);

            return;
        }

        if (email.status === "PROCESSING") {
            await prisma.email.updateMany({
                where: {
                    id: email.id,
                    status: "PROCESSING",
                },

                data: {
                    status: "FAILED",
                    errorMessage:
                        "Previous sending attempt interrupted. Delivery uncertain.",
                },
            });

            void indexEmails([email.id]);

            throw new UnrecoverableError(
                "Interrupted email attempt. Automatic resend prevented."
            );
        }

        if (email.status !== "SCHEDULED") {
            throw new UnrecoverableError(
                "Email is not available for processing"
            );
        }

        const rateLimit = await checkRateLimit(
            email.senderId,
            email.campaign.hourlyLimit,
            email.campaign.delayMs
        );

        if (!rateLimit.allowed) {
            if (!token) {
                throw new Error("Worker token is missing");
            }

            const retryAt = Math.max(
                rateLimit.retryAt,
                Date.now() + 100
            );

            await prisma.email.updateMany({
                where: {
                    id: email.id,
                    status: "SCHEDULED",
                },

                data: {
                    scheduledAt: new Date(retryAt),
                },
            });

            console.log(
                "Email rescheduled:",
                email.recipient,
                "| Reason:",
                rateLimit.reason,
                "| Next attempt:",
                new Date(retryAt).toISOString()
            );

            await job.moveToDelayed(retryAt, token);

            void indexEmails([email.id]);

            throw new DelayedError();
        }

        const claimed = await prisma.email.updateMany({
            where: {
                id: email.id,
                status: "SCHEDULED",
            },

            data: {
                status: "PROCESSING",

                attempts: {
                    increment: 1,
                },
            },
        });

        if (claimed.count === 0) {
            throw new UnrecoverableError(
                "Email is not available for processing"
            );
        }

        void indexEmails([email.id]);

        try {
            const result = await sendEmail(
                {
                    host: email.sender.smtpHost,
                    port: email.sender.smtpPort,
                    user: email.sender.smtpUser,

                    password: decrypt(
                        email.sender.smtpPassword
                    ),

                    name: email.sender.name,
                    email: email.sender.email,
                },

                {
                    recipient: email.recipient,
                    subject: email.campaign.subject,
                    body: email.campaign.body,
                }
            );

            await prisma.email.update({
                where: {
                    id: email.id,
                },

                data: {
                    status: "SENT",
                    sentAt: new Date(),
                    messageId: result.messageId,
                    errorMessage: null,
                },
            });

            void indexEmails([email.id]);

            console.log("Email sent:", email.recipient);
            console.log("Preview URL:", result.previewUrl);

        } catch (error) {
            const message =
                error instanceof Error
                    ? error.message
                    : "Unknown email error";

            await prisma.email.update({
                where: {
                    id: email.id,
                },

                data: {
                    status: "FAILED",
                    errorMessage: message,
                },
            });

            void indexEmails([email.id]);

            throw new UnrecoverableError(message);
        }
    },

    {
        connection: redis,

        concurrency: Number(
            process.env.WORKER_CONCURRENCY || 5
        ),

        autorun: false,
    }
);

emailWorker.on("completed", (job) => {
    console.log("Job completed:", job.id);
});

emailWorker.on("failed", (job, error) => {
    console.error(
        "Job failed:",
        job?.id,
        error.message
    );
});

emailWorker.on("error", (error) => {
    console.error("Worker error:", error.message);
});

export default emailWorker;