import elasticsearch from "../config/elasticsearch.js";
import {
    initializeEmailIndex,
} from "../services/elasticsearchService.js";

async function initializeElasticsearch() {
    try {
        await initializeEmailIndex();
    } catch (error) {
        console.error("Failed to initialize email index:", error);
        process.exitCode = 1;
    } finally {
        await elasticsearch.close();
    }
}

void initializeElasticsearch();