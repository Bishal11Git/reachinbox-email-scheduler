
import prisma from "../config/database.js";
import emailQueue from "../queues/emailQueue.js";

export async function recoverScheduledEmails() {

    let recoveredCount = 0;
    let checkedCount = 0;
    let cursor: string | undefined;

    while (true) {

        const emails = await prisma.email.findMany({
            where: {
                status: "SCHEDULED"
            },
            orderBy: {
                id: "asc"
            },
            take: 500,
            ...(cursor
                ? {
                    cursor: { id: cursor },
                    skip: 1
                }
                : {})
        });

        if (emails.length === 0) {
            break;
        }

        for (const email of emails) {

            checkedCount++;

            const existingJob = await emailQueue.getJob(
                email.jobId
            );

            if (!existingJob) {

                await emailQueue.add(
                    "send-email",
                    {
                        emailId: email.id
                    },
                    {
                        jobId: email.jobId,
                        delay: Math.max(
                            0,
                            email.scheduledAt.getTime() - Date.now()
                        )
                    }
                );

                recoveredCount++;
            }
        }

        cursor = emails[emails.length - 1].id;
    }

    console.log("Scheduled emails checked:", checkedCount);
    console.log("Missing jobs recovered:", recoveredCount);
}
