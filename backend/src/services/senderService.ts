import "dotenv/config";
import prisma from "../config/database.js";
import { encrypt } from "../utils/encryption.js";

export async function provisionSenders(userId: string) {

    const senderConfigs = [
        {
            name: process.env.SMTP_FROM_NAME || "Sender 1",
            email: process.env.SMTP_USER,
            host: process.env.SMTP_HOST,
            port: Number(process.env.SMTP_PORT || 587),
            user: process.env.SMTP_USER,
            password: process.env.SMTP_PASSWORD,
        },
        {
            name: process.env.SMTP2_FROM_NAME || "Sender 2",
            email: process.env.SMTP2_USER,
            host: process.env.SMTP2_HOST,
            port: Number(process.env.SMTP2_PORT || 587),
            user: process.env.SMTP2_USER,
            password: process.env.SMTP2_PASSWORD,
        },
    ];

    for (const config of senderConfigs) {

        if (
            !config.email ||
            !config.host ||
            !config.user ||
            !config.password
        ) {
            continue;
        }

        await prisma.sender.upsert({
            where: {
                userId_email: {
                    userId,
                    email: config.email,
                },
            },

            update: {},

            create: {
                userId,
                name: config.name,
                email: config.email,
                smtpHost: config.host,
                smtpPort: config.port,
                smtpUser: config.user,
                smtpPassword: encrypt(config.password),
            },
        });
    }

    console.log("Sender provisioning completed:", userId);
}