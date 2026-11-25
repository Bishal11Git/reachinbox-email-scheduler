
import prisma from "../config/database.js";
import redis from "../config/redis.js";
import emailQueue from "../queues/emailQueue.js";

async function cleanupLoadTest() {

    try {

        const campaignIds = [
            "b21013de-1bd9-4c30-b8ce-0590cec003b0",
            "636fe3e4-c8f2-4508-9c3c-e8f05ab5f3d9"
        ];

        const emails = await prisma.email.findMany({
            where: {
                campaignId: {
                    in: campaignIds
                }
            }
        });

        console.log("Test emails found:", emails.length);

        if (
            emails.length !== 2200 ||
            emails.some(email => email.status !== "SCHEDULED")
        ) {
            throw new Error("Unexpected test records. Cleanup stopped.");
        }

        // Check job states before removing anything
        for (const email of emails) {

            const job = await emailQueue.getJob(email.jobId);

            if (job) {
                const state = await job.getState();

                if (state !== "delayed" && state !== "waiting") {
                    throw new Error("Unexpected job state: " + state);
                }
            }
        }

        let removedJobs = 0;

        for (const email of emails) {

            const job = await emailQueue.getJob(email.jobId);

            if (job) {
                await job.remove();
                removedJobs++;
            }
        }

        const result = await prisma.$transaction(async (tx) => {

            const deletedEmails = await tx.email.deleteMany({
                where: {
                    campaignId: {
                        in: campaignIds
                    }
                }
            });

            const deletedCampaigns = await tx.campaign.deleteMany({
                where: {
                    id: {
                        in: campaignIds
                    }
                }
            });

            return {
                deletedEmails,
                deletedCampaigns
            };
        });

        console.log("Redis jobs removed:", removedJobs);
        console.log("Email records deleted:", result.deletedEmails.count);
        console.log("Campaigns deleted:", result.deletedCampaigns.count);
        console.log("Load test cleanup completed successfully");

    } catch (error) {
        console.error("Cleanup failed:", error);
        process.exitCode = 1;
    } finally {
        await emailQueue.close();
        await redis.quit();
        await prisma.$disconnect();
    }
}

cleanupLoadTest();
