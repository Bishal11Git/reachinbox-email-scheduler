import elasticsearch from "../config/elasticsearch.js";

async function testElasticsearch() {
    try {
        const info = await elasticsearch.info();

        console.log("Elasticsearch connected successfully");
        console.log("Cluster:", info.cluster_name);
        console.log("Version:", info.version.number);

        const health = await elasticsearch.cluster.health();

        console.log("Cluster health:", health.status);
    } catch (error) {
        console.error("Elasticsearch connection failed:", error);
        process.exitCode = 1;
    } finally {
        await elasticsearch.close();
    }
}

void testElasticsearch();