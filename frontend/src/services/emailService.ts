import api from "./api";

import type {
    EmailTab,
    EmailResponse,
    SenderResponse,
    ScheduleEmailRequest,
    ScheduleEmailResponse,
} from "../types";

export async function getEmails(status: EmailTab) {
    const response = await api.get<EmailResponse>(
        "/emails",
        {
            params: { status },
        }
    );

    return response.data;
}

export async function getSenders() {
    const response = await api.get<SenderResponse>(
        "/senders"
    );

    return response.data;
}

export async function scheduleEmails(
    data: ScheduleEmailRequest
) {
    const response = await api.post<ScheduleEmailResponse>(
        "/emails/schedule",
        data
    );

    return response.data;
}

export async function searchEmails(
    query: string,
    status: EmailTab
) {
    const response = await api.get<EmailResponse>(
        "/search",
        {
            params: {
                q: query,
                status,
            },
        }
    );

    return response.data;
}