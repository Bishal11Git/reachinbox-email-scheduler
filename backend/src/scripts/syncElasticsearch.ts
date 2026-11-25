import prisma from "../config/database.js";
import elasticsearch from "../config/elasticsearch.js";

import {
    syncExistingEmails,
} from "../services/elasticsearchSyncService.js";

async function syncElasticsearch() {
    try {
        await prisma.$connect();

        console.log("PostgreSQL connected");

        await syncExistingEmails();

    } catch (error) {
        console.error("Synchronization failed:", error);

        process.exitCode = 1;

    } finally {
        await prisma.$disconnect();
        await elasticsearch.close();
    }
}

void syncElasticsearch();