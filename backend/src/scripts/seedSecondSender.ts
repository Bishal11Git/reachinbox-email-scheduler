
import "dotenv/config";
import prisma from "../config/database.js";
import { encrypt } from "../utils/encryption.js";

async function seedSecondSender() {

    try {

        const user = await prisma.user.findUnique({
            where: {
                googleId: "development-user"
            }
        });

        if (!user) {
            throw new Error("Development user not found");
        }

        const smtpUser = process.env.SMTP2_USER;
        const smtpPassword = process.env.SMTP2_PASSWORD;

        if (!smtpUser || !smtpPassword) {
            throw new Error("Second SMTP credentials are missing");
        }

        const existingSender = await prisma.sender.findUnique({
            where: {
                userId_email: {
                    userId: user.id,
                    email: smtpUser
                }
            }
        });

        if (existingSender) {
            console.log("Sender already registered");
            console.log("Sender ID:", existingSender.id);
            return;
        }

        const sender = await prisma.sender.create({
            data: {
                userId: user.id,
                name: process.env.SMTP2_FROM_NAME || "ReachInbox Sender 2",
                email: smtpUser,
                smtpHost: process.env.SMTP2_HOST || "smtp.ethereal.email",
                smtpPort: Number(process.env.SMTP2_PORT || 587),
                smtpUser: smtpUser,
                smtpPassword: encrypt(smtpPassword)
            }
        });

        console.log("Second sender registered successfully");
        console.log("Sender ID:", sender.id);
        console.log("Sender Email:", sender.email);

    } catch (error) {
        console.error("Sender registration failed:", error);
        process.exitCode = 1;
    } finally {
        await prisma.$disconnect();
    }
}

seedSecondSender();
