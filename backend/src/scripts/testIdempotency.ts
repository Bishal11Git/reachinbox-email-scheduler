
import prisma from "../config/database.js";
import redis from "../config/redis.js";
import emailQueue from "../queues/emailQueue.js";
import { randomUUID } from "node:crypto";

async function testIdempotency() {

    try {

        const email = await prisma.email.findFirst({
            where: {
                recipient: "test1@example.com",
                status: "SENT"
            }
        });

        if (!email) {
            throw new Error("Sent test email not found");
        }

        console.log("Email ID:", email.id);
        console.log("Current status:", email.status);
        console.log("Original attempts:", email.attempts);
        console.log("Original message ID:", email.messageId);

        await emailQueue.add(
            "send-email",
            {
                emailId: email.id
            },
            {
                jobId: "idempotency-test-" + randomUUID()
            }
        );

        console.log("Duplicate test job added successfully");

    } catch (error) {
        console.error("Idempotency test failed:", error);
        process.exitCode = 1;
    } finally {
        await emailQueue.close();
        await redis.quit();
        await prisma.$disconnect();
    }
}

testIdempotency();
