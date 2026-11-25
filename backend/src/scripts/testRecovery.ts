
import emailQueue from "../queues/emailQueue.js";
import redis from "../config/redis.js";

async function testRecovery() {

    try {
        const jobId = "f2f911a4-95a0-4912-9ce6-407b30db919f";

        const job = await emailQueue.getJob(jobId);

        if (!job) {
            console.log("Job not found");
            return;
        }

        const state = await job.getState();

        console.log("Job ID:", job.id);
        console.log("Current state:", state);

        if (state !== "delayed" && state !== "waiting") {
            console.log("Job is not safe to remove");
            return;
        }

        await job.remove();

        console.log("Test job removed successfully");
        console.log("PostgreSQL record remains unchanged");

    } catch (error) {
        console.error("Recovery test failed:", error);
        process.exitCode = 1;
    } finally {
        await emailQueue.close();
        await redis.quit();
    }
}

testRecovery();
