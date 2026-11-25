import elasticsearch, {
    EMAIL_INDEX,
} from "../config/elasticsearch.js";

import prisma from "../config/database.js";

interface SearchInput {
    userId: string;
    query: string;
    status: "scheduled" | "sent";
}

export async function searchEmails(input: SearchInput) {
    const statuses =
        input.status === "scheduled"
            ? ["SCHEDULED", "PROCESSING"]
            : ["SENT", "FAILED"];

    const result = await elasticsearch.search({
        index: EMAIL_INDEX,

        size: 1000,

        _source: false,

        query: {
            bool: {
                filter: [
                    {
                        term: {
                            userId: input.userId,
                        },
                    },
                    {
                        terms: {
                            status: statuses,
                        },
                    },
                ],

                should: [
                    {
                        multi_match: {
                            query: input.query,

                            fields: [
                                "recipient^3",
                                "subject^3",
                                "senderEmail^2",
                                "senderName",
                                "body",
                                "status",
                            ],

                            type: "best_fields",
                        },
                    },
                    {
                        wildcard: {
                            "recipient.keyword": {
                                value: `*${input.query.replace(/[\\*?]/g, "\\$&")}*`,
                                case_insensitive: true,
                            },
                        },
                    },
                    {
                        wildcard: {
                            "senderEmail.keyword": {
                                value: `*${input.query.replace(/[\\*?]/g, "\\$&")}*`,
                                case_insensitive: true,
                            },
                        },
                    },
                ],

                minimum_should_match: 1,
            },
        },

        sort:
            input.status === "scheduled"
                ? [{ scheduledAt: "asc" }]
                : [{ updatedAt: "desc" }],
    });

    const emailIds = result.hits.hits
        .map((hit) => hit._id)
        .filter((id): id is string => Boolean(id));

    const emails = await prisma.email.findMany({
        where: {
            id: {
                in: emailIds,
            },

            campaign: {
                userId: input.userId,
            },

            status: {
                in:
                    input.status === "scheduled"
                        ? ["SCHEDULED", "PROCESSING"]
                        : ["SENT", "FAILED"],
            },
        },

        select: {
            id: true,
            recipient: true,
            status: true,
            scheduledAt: true,
            sentAt: true,
            errorMessage: true,

            campaign: {
                select: {
                    subject: true,
                },
            },

            sender: {
                select: {
                    name: true,
                    email: true,
                },
            },
        },

        orderBy:
            input.status === "scheduled"
                ? { scheduledAt: "asc" }
                : { updatedAt: "desc" },
    });

    return {
        count: emails.length,
        emails,
    };
}