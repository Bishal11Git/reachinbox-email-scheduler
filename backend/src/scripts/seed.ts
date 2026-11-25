
import "dotenv/config";
import prisma from "../config/database.js";
import { encrypt } from "../utils/encryption.js";

async function seed() {
    try {
        if (process.env.NODE_ENV !== "development") {
            throw new Error("Seed is only for development");
        }

        const smtpUser = process.env.SMTP_USER;
        const smtpPassword = process.env.SMTP_PASSWORD;

        if (!smtpUser || !smtpPassword) {
            throw new Error("SMTP credentials are missing");
        }

        const user = await prisma.user.upsert({
            where: {
                googleId: "development-user"
            },
            update: {},
            create: {
                googleId: "development-user",
                name: "Development User",
                email: "developer@example.com"
            }
        });

        const sender = await prisma.sender.upsert({
            where: {
                userId_email: {
                    userId: user.id,
                    email: smtpUser
                }
            },
            update: {
                smtpPassword: encrypt(smtpPassword)
            },
            create: {
                userId: user.id,
                name: process.env.SMTP_FROM_NAME ||
                    "ReachInbox Scheduler",
                email: smtpUser,
                smtpHost: process.env.SMTP_HOST ||
                    "smtp.ethereal.email",
                smtpPort: Number(process.env.SMTP_PORT || 587),
                smtpUser: smtpUser,
                smtpPassword: encrypt(smtpPassword)
            }
        });

        console.log("Development user created successfully");
        console.log("User ID:", user.id);

        console.log("Sender created successfully");
        console.log("Sender ID:", sender.id);
        console.log("Sender Email:", sender.email);

        console.log("SMTP password stored in encrypted form");

    } catch (error) {
        console.error("Seed failed:", error);
        process.exitCode = 1;
    } finally {
        await prisma.$disconnect();
    }
}

seed();
