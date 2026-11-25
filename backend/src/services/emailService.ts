
import nodemailer from "nodemailer";

interface SenderConfig {
    host: string;
    port: number;
    user: string;
    password: string;
    name: string;
    email: string;
}

interface EmailContent {
    recipient: string;
    subject: string;
    body: string;
}

export async function sendEmail(
    sender: SenderConfig,
    email: EmailContent
) {
    const transporter = nodemailer.createTransport({
        host: sender.host,
        port: sender.port,
        secure: sender.port === 465,
        auth: {
            user: sender.user,
            pass: sender.password
        }
    });

    const info = await transporter.sendMail({
        from: {
            name: sender.name,
            address: sender.email
        },
        to: email.recipient,
        subject: email.subject,
        text: email.body
    });

    return {
        messageId: info.messageId,
        previewUrl: nodemailer.getTestMessageUrl(info)
    };
}
