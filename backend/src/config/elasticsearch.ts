import "dotenv/config";
import { Client } from "@elastic/elasticsearch";

const elasticsearchUrl =
    process.env.ELASTICSEARCH_URL || "http://localhost:9200";

const elasticsearch = new Client({
    node: elasticsearchUrl,
    maxRetries: 3,
    requestTimeout: 10000,
});

export const EMAIL_INDEX =
    process.env.ELASTICSEARCH_INDEX || "mailflow-emails";

export default elasticsearch;