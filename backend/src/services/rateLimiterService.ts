
import "dotenv/config";
import redis from "../config/redis.js";

interface RateLimitResult {
    allowed: boolean;
    retryAt: number;
    reason: string;
}

const rateLimitScript = `
    local currentTime = redis.call("TIME")
    local now = tonumber(currentTime[1]) * 1000
        + math.floor(tonumber(currentTime[2]) / 1000)

    local hourStart = math.floor(now / 3600000) * 3600000
    local hourEnd = hourStart + 3600000

    local countKey = KEYS[1] .. ":" .. hourStart
    local delayKey = KEYS[2]

    local hourlyLimit = tonumber(ARGV[1])
    local delayMs = tonumber(ARGV[2])

    local count = tonumber(redis.call("GET", countKey) or "0")

    if count >= hourlyLimit then
        return {0, hourEnd, "HOURLY_LIMIT"}
    end

    local nextAllowed = tonumber(
        redis.call("GET", delayKey) or "0"
    )

    if now < nextAllowed then
        return {0, nextAllowed, "MINIMUM_DELAY"}
    end

    redis.call("INCR", countKey)
    redis.call("PEXPIREAT", countKey, hourEnd)

    redis.call(
        "SET",
        delayKey,
        now + delayMs,
        "PX",
        delayMs
    )

    return {1, 0, "ALLOWED"}
`;

export async function checkRateLimit(
    senderId: string,
    campaignLimit: number,
    campaignDelay: number
): Promise<RateLimitResult> {

    const hourlyLimit = Math.min(
        campaignLimit,
        Number(process.env.HOURLY_EMAIL_LIMIT || 100)
    );

    const delayMs = Math.max(
        campaignDelay,
        Number(process.env.MIN_EMAIL_DELAY_MS || 2000),
        1
    );

    const result = await redis.eval(
        rateLimitScript,
        2,
        "email:rate:" + senderId,
        "email:delay:" + senderId,
        hourlyLimit,
        delayMs
    ) as [number, number, string];

    return {
        allowed: result[0] === 1,
        retryAt: result[1],
        reason: result[2]
    };
}
