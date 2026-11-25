import { randomUUID } from "node:crypto";

import prisma from "../config/database.js";
import emailQueue from "../queues/emailQueue.js";

import { indexEmails } from "./elasticsearchService.js";

interface ScheduleInput {
    userId: string;
    senderId: string;
    recipients: string[];
    subject: string;
    body: string;
    startTime: Date;
    delayMs: number;
    hourlyLimit: number;
}

export async function scheduleEmails(input: ScheduleInput) {
    const sender = await prisma.sender.findFirst({
        where: {
            id: input.senderId,
            userId: input.userId,
        },
    });

    if (!sender) {
        throw new Error("Sender not found");
    }

    const campaign = await prisma.$transaction(async (tx) => {
        const newCampaign = await tx.campaign.create({
            data: {
                userId: input.userId,
                subject: input.subject,
                body: input.body,
                startTime: input.startTime,
                delayMs: input.delayMs,
                hourlyLimit: input.hourlyLimit,
            },
        });

        const emails = input.recipients.map((recipient, index) => {
            const emailId = randomUUID();

            return {
                id: emailId,
                campaignId: newCampaign.id,
                senderId: input.senderId,
                recipient,

                scheduledAt: new Date(
                    input.startTime.getTime() +
                    index * input.delayMs
                ),

                jobId: emailId,
            };
        });

        await tx.email.createMany({
            data: emails,
        });

        return {
            campaign: newCampaign,
            emails,
        };
    });

    await emailQueue.addBulk(
        campaign.emails.map((email) => ({
            name: "send-email",

            data: {
                emailId: email.id,
            },

            opts: {
                jobId: email.jobId,

                delay: Math.max(
                    0,
                    email.scheduledAt.getTime() - Date.now()
                ),
            },
        }))
    );

    // Index scheduled emails without blocking email scheduling.
    void indexEmails(
        campaign.emails.map((email) => email.id)
    );

    return {
        campaignId: campaign.campaign.id,
        scheduledCount: campaign.emails.length,
    };
}