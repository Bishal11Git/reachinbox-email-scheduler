
export type EmailStatus =
    | "SCHEDULED"
    | "PROCESSING"
    | "SENT"
    | "FAILED";

export interface Sender {
    id: string;
    name: string;
    email: string;
}

export interface Email {
    id: string;
    recipient: string;
    status: EmailStatus;
    scheduledAt: string;
    sentAt: string | null;
    errorMessage: string | null;

    campaign: {
        subject: string;
    };

    sender: {
        name: string;
        email: string;
    };
}

export interface EmailResponse {
    count: number;
    emails: Email[];
}

export interface SenderResponse {
    count: number;
    senders: Sender[];
}

export interface ScheduleEmailRequest {
    senderId: string;
    recipients: string[];
    subject: string;
    body: string;
    startTime: string;
    delayMs: number;
    hourlyLimit: number;
}

export interface ScheduleEmailResponse {
    message: string;
    campaignId: string;
    scheduledCount: number;
}

export interface User {
    id: string;
    name: string;
    email: string;
    avatar: string | null;
}

export type EmailTab = "scheduled" | "sent";
