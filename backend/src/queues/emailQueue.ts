
import { Queue } from "bullmq";
import redis from "../config/redis.js";

export interface EmailJobData {
    emailId: string;
}

const emailQueue = new Queue<EmailJobData>("email-queue", {
    connection: redis,
    defaultJobOptions: {
        attempts: 3,
        backoff: {
            type: "exponential",
            delay: 5000
        },
        removeOnComplete: false,
        removeOnFail: false
    }
});

export default emailQueue;
