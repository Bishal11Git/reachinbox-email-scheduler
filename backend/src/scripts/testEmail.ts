
import "dotenv/config";
import { sendEmail } from "../services/emailService.js";

async function testEmail() {
    try {
        const smtpUser = process.env.SMTP_USER;
        const smtpPassword = process.env.SMTP_PASSWORD;

        if (!smtpUser || !smtpPassword) {
            throw new Error("SMTP credentials are missing");
        }

        const result = await sendEmail(
            {
                host: process.env.SMTP_HOST || "smtp.ethereal.email",
                port: Number(process.env.SMTP_PORT || 587),
                user: smtpUser,
                password: smtpPassword,
                name: process.env.SMTP_FROM_NAME || "ReachInbox Scheduler",
                email: smtpUser
            },
            {
                recipient: "test@example.com",
                subject: "ReachInbox Email Scheduler Test",
                body: "This is our first test email using Ethereal SMTP."
            }
        );

        console.log("Email sent successfully");
        console.log("Message ID:", result.messageId);
        console.log("Preview URL:", result.previewUrl);

    } catch (error) {
        console.error("Email sending failed:", error);
        process.exitCode = 1;
    }
}

testEmail();
