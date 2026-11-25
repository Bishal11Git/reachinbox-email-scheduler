import { useState } from "react";
import {
    Mail,
    Plus,
    Clock,
    Send,
    LogOut
} from "lucide-react";

import type { EmailTab, User } from "../types";

interface SidebarProps {
    user: User;
    onLogout: () => Promise<void>;
    loggingOut: boolean;
    activeTab: EmailTab;
    onTabChange: (tab: EmailTab) => void;
    onCompose: () => void;
    scheduledCount: number;
    sentCount: number;
}

export default function Sidebar({
    user,
    onLogout,
    loggingOut,
    activeTab,
    onTabChange,
    onCompose,
    scheduledCount,
    sentCount
}: SidebarProps) {

    const [avatarFailed, setAvatarFailed] = useState(false);

    return (
        <aside className="sidebar">

            <div className="brand">
                <Mail size={25} />
                <span>MailFlow</span>
            </div>

            <div className="profile-card">

                <div className="profile-avatar">

                    {user.avatar && !avatarFailed ? (

                        <img
                            src={user.avatar}
                            alt="Profile"
                            className="profile-image"
                            referrerPolicy="no-referrer"
                            onError={() => setAvatarFailed(true)}
                        />

                    ) : (

                        user.name.charAt(0).toUpperCase()

                    )}

                </div>

                <div className="profile-details">

                    <strong title={user.name}>
                        {user.name}
                    </strong>

                    <span title={user.email}>
                        {user.email}
                    </span>

                </div>

            </div>

            <button
                type="button"
                className="compose-button"
                onClick={onCompose}
            >
                <Plus size={19} />
                Compose
            </button>

            <p className="nav-label">CORE</p>

            <nav className="sidebar-nav">

                <button
                    type="button"
                    className={`nav-item ${
                        activeTab === "scheduled" ? "active" : ""
                    }`}
                    onClick={() => onTabChange("scheduled")}
                >
                    <Clock size={18} />

                    <span>Scheduled</span>

                    <span className="nav-count">
                        {scheduledCount}
                    </span>
                </button>

                <button
                    type="button"
                    className={`nav-item ${
                        activeTab === "sent" ? "active" : ""
                    }`}
                    onClick={() => onTabChange("sent")}
                >
                    <Send size={18} />

                    <span>Sent</span>

                    <span className="nav-count">
                        {sentCount}
                    </span>
                </button>

            </nav>

            <div className="sidebar-footer">

                <button
                    type="button"
                    className="logout-button"
                    disabled={loggingOut}
                    onClick={() => void onLogout()}
                >
                    <LogOut size={18} />

                    <span>
                        {loggingOut ? "Logging out..." : "Logout"}
                    </span>
                </button>

            </div>

        </aside>
    );
}