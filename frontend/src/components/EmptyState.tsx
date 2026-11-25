import { Mail } from "lucide-react";
import type { EmailTab } from "../types";

interface EmptyStateProps {
    activeTab: EmailTab;
}

export default function EmptyState({
    activeTab
}: EmptyStateProps) {

    return (
        <div className="empty-state">

            <Mail size={48} />

            <h3>
                {activeTab === "scheduled"
                    ? "No scheduled emails"
                    : "No sent emails"}
            </h3>

            <p>Email records will appear here.</p>

        </div>
    );
}