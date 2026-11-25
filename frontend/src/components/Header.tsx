
import type { EmailTab } from "../types";

interface HeaderProps {
    activeTab: EmailTab;
}

export default function Header({
    activeTab
}: HeaderProps) {

    return (
        <header className="dashboard-header">

            <h1>
                {activeTab === "scheduled"
                    ? "Scheduled Emails"
                    : "Sent Emails"}
            </h1>

            <p>
                {activeTab === "scheduled"
                    ? "Manage your upcoming emails"
                    : "View your email delivery history"}
            </p>

        </header>
    );
}
