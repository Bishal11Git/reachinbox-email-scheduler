
import { Clock } from "lucide-react";

import type { Email, EmailTab } from "../types";
import { formatDate } from "../utils/formatDate";

interface EmailTableProps {
    emails: Email[];
    activeTab: EmailTab;
}

export default function EmailTable({
    emails,
    activeTab
}: EmailTableProps) {

    return (

        <div className="email-list">

            {emails.map((email) => (

                <div
                    className="email-list-row"
                    key={email.id}
                >

                    <div
                        className="email-recipient"
                        title={email.recipient}
                    >
                        <span className="recipient-prefix">
                            To:
                        </span>

                        {email.recipient}
                    </div>

                    <div className="email-time">

                        {activeTab === "scheduled" ? (

                            <span className="scheduled-time-badge">

                                <Clock size={12} />

                                {formatDate(email.scheduledAt)}

                            </span>

                        ) : (

                            <span className="sent-time-text">

                                {formatDate(email.sentAt)}

                            </span>

                        )}

                    </div>

                    <div
                        className="email-subject"
                        title={email.campaign.subject}
                    >
                        {email.campaign.subject}
                    </div>

                    <div
                        className="email-sender"
                        title={email.sender.email}
                    >
                        {email.sender.email}
                    </div>

                    <div className="email-status">

                        <span
                            className={`status-badge ${email.status.toLowerCase()}`}
                            title={email.errorMessage || email.status}
                        >
                            {email.status}
                        </span>

                    </div>

                </div>

            ))}

        </div>

    );
}
