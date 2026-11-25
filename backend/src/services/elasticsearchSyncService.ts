import prisma from "../config/database.js";

import {
    initializeEmailIndex,
    indexEmails,
} from "./elasticsearchService.js";

export async function syncExistingEmails() {
    await initializeEmailIndex();

    const batchSize = 500;

    let cursor: string | undefined;
    let totalProcessed = 0;

    while (true) {
        const emails = await prisma.email.findMany({
            take: batchSize,

            ...(cursor
                ? {
                    cursor: { id: cursor },
                    skip: 1,
                }
                : {}),

            orderBy: {
                id: "asc",
            },

            select: {
                id: true,
            },
        });

        if (emails.length === 0) {
            break;
        }

        await indexEmails(
            emails.map((email) => email.id)
        );

        totalProcessed += emails.length;

        cursor = emails[emails.length - 1].id;
    }

    console.log(
        "Email synchronization processed:",
        totalProcessed
    );
}