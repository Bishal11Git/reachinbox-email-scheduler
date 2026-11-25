import elasticsearch, {
    EMAIL_INDEX,
} from "../config/elasticsearch.js";

import prisma from "../config/database.js";

export async function initializeEmailIndex() {
    const exists = await elasticsearch.indices.exists({
        index: EMAIL_INDEX,
    });

    if (exists) {
        console.log("Elasticsearch email index already exists");
        return;
    }

    await elasticsearch.indices.create({
        index: EMAIL_INDEX,

        settings: {
            number_of_shards: 1,
            number_of_replicas: 0,
        },

        mappings: {
            dynamic: "strict",

            properties: {
                id: { type: "keyword" },
                userId: { type: "keyword" },
                campaignId: { type: "keyword" },
                senderId: { type: "keyword" },

                recipient: {
                    type: "text",
                    fields: {
                        keyword: { type: "keyword" },
                    },
                },

                senderEmail: {
                    type: "text",
                    fields: {
                        keyword: { type: "keyword" },
                    },
                },

                senderName: { type: "text" },
                subject: { type: "text" },
                body: { type: "text" },
                status: { type: "keyword" },

                scheduledAt: { type: "date" },
                sentAt: { type: "date" },
                createdAt: { type: "date" },
                updatedAt: { type: "date" },
            },
        },
    });

    console.log("Elasticsearch email index created successfully");
}

export async function indexEmails(emailIds: string[]) {
    if (emailIds.length === 0) {
        return;
    }

    try {
        const batchSize = 500;

        for (let i = 0; i < emailIds.length; i += batchSize) {
            const batch = emailIds.slice(i, i + batchSize);

            const emails = await prisma.email.findMany({
                where: {
                    id: {
                        in: batch,
                    },
                },

                include: {
                    campaign: true,
                    sender: {
                        select: {
                            name: true,
                            email: true,
                        },
                    },
                },
            });

            if (emails.length === 0) {
                continue;
            }

            const response = await elasticsearch.bulk({
                refresh: "wait_for",

                operations: emails.flatMap((email) => [
                    {
                        index: {
                            _index: EMAIL_INDEX,
                            _id: email.id,
                            version: email.updatedAt.getTime(),
                            version_type: "external_gte" as const,
                        },
                    },
                    {
                        id: email.id,
                        userId: email.campaign.userId,
                        campaignId: email.campaignId,
                        senderId: email.senderId,
                        recipient: email.recipient,
                        senderEmail: email.sender.email,
                        senderName: email.sender.name,
                        subject: email.campaign.subject,
                        body: email.campaign.body,
                        status: email.status,
                        scheduledAt: email.scheduledAt.toISOString(),
                        sentAt: email.sentAt?.toISOString() ?? null,
                        createdAt: email.createdAt.toISOString(),
                        updatedAt: email.updatedAt.toISOString(),
                    },
                ]),
            });

            let indexedCount = 0;
            let failedCount = 0;

            for (const item of response.items) {
                const result = item.index;

                if (result?.status === 409) {
                    continue;
                }

                if (result?.error) {
                    failedCount++;
                } else {
                    indexedCount++;
                }
            }

            console.log("Emails indexed:", indexedCount);

            if (failedCount > 0) {
                console.error("Email indexing failures:", failedCount);
            }
        }
    } catch (error) {
        console.error(
            "Elasticsearch indexing failed:",
            error instanceof Error
                ? error.message
                : "Unknown error"
        );
    }
}