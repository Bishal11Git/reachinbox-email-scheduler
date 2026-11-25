import { useState, useEffect } from "react";

import { RefreshCw, Search } from "lucide-react";
import toast from "react-hot-toast";

import ComposeModal from "../components/ComposeModal";
import Sidebar from "../components/Sidebar";
import Header from "../components/Header";
import EmailTable from "../components/EmailTable";
import EmptyState from "../components/EmptyState";
import LoadingSpinner from "../components/LoadingSpinner";

import {
    getEmails,
    searchEmails,
} from "../services/emailService";

import type {
    Email,
    EmailTab,
    User,
} from "../types";

interface DashboardProps {
    user: User;
    onLogout: () => Promise<void>;
    loggingOut: boolean;
}

export default function Dashboard({
    user,
    onLogout,
    loggingOut,
}: DashboardProps) {

    const [activeTab, setActiveTab] =
        useState<EmailTab>("scheduled");

    const [scheduledCount, setScheduledCount] =
        useState(0);

    const [sentCount, setSentCount] =
        useState(0);

    const [searchQuery, setSearchQuery] =
        useState("");

    const [debouncedQuery, setDebouncedQuery] =
        useState("");

    const [emails, setEmails] =
        useState<Email[]>([]);

    const [loading, setLoading] =
        useState(true);

    const [error, setError] =
        useState("");

    const [refreshKey, setRefreshKey] =
        useState(0);

    const [showCompose, setShowCompose] =
        useState(false);

    // Wait until the user stops typing.
    useEffect(() => {
        const timeout = window.setTimeout(() => {
            setDebouncedQuery(searchQuery.trim());
        }, 400);

        return () => {
            window.clearTimeout(timeout);
        };
    }, [searchQuery]);

    useEffect(() => {
        let cancelled = false;
        let fetching = false;

        async function loadEmails(showLoading = false) {
            if (fetching || cancelled) {
                return;
            }

            fetching = true;

            if (showLoading) {
                setLoading(true);
                setError("");
            }

            try {
                const [
                    scheduledResponse,
                    sentResponse,
                ] = await Promise.all([
                    getEmails("scheduled"),
                    getEmails("sent"),
                ]);

                if (cancelled) {
                    return;
                }

                setScheduledCount(
                    scheduledResponse.count
                );

                setSentCount(
                    sentResponse.count
                );

                if (debouncedQuery) {
                    const searchResponse =
                        await searchEmails(
                            debouncedQuery,
                            activeTab
                        );

                    if (!cancelled) {
                        setEmails(searchResponse.emails);
                    }

                } else {
                    setEmails(
                        activeTab === "scheduled"
                            ? scheduledResponse.emails
                            : sentResponse.emails
                    );
                }

                if (!cancelled) {
                    setError("");
                }

            } catch {
                if (!cancelled && showLoading) {
                    const message = debouncedQuery
                        ? "Failed to search emails"
                        : "Failed to load emails";

                    setError(message);
                    toast.error(message);
                }

            } finally {
                fetching = false;

                if (!cancelled) {
                    setLoading(false);
                }
            }
        }

        void loadEmails(true);

        const interval = window.setInterval(() => {
            void loadEmails(false);
        }, 5000);

        return () => {
            cancelled = true;
            window.clearInterval(interval);
        };

    }, [activeTab, refreshKey, debouncedQuery]);

    function handleCompose() {
        setShowCompose(true);
    }

    return (
        <div className="dashboard">

            <Sidebar
                user={user}
                onLogout={onLogout}
                loggingOut={loggingOut}
                activeTab={activeTab}
                onTabChange={setActiveTab}
                onCompose={handleCompose}
                scheduledCount={scheduledCount}
                sentCount={sentCount}
            />

            <main className="main-content">

                <Header activeTab={activeTab} />

                <div className="table-toolbar">

                    <div className="search-box">

                        <Search size={17} />

                        <input
                            type="search"
                            placeholder="Search emails..."
                            value={searchQuery}
                            maxLength={200}
                            onChange={(event) =>
                                setSearchQuery(
                                    event.target.value
                                )
                            }
                            aria-label="Search emails"
                        />

                    </div>

                    <p>
                        {loading
                            ? "Loading..."
                            : `${emails.length} emails`}
                    </p>

                    <button
                        className="refresh-button"
                        disabled={loading}
                        onClick={() =>
                            setRefreshKey(
                                (previous) => previous + 1
                            )
                        }
                    >
                        <RefreshCw size={16} />
                        Refresh
                    </button>

                </div>

                <section className="email-panel">

                    {loading ? (

                        <LoadingSpinner />

                    ) : error ? (

                        <div className="empty-state">
                            <h3>{error}</h3>
                            <p>
                                Click Refresh to try again.
                            </p>
                        </div>

                    ) : emails.length === 0 ? (

                        debouncedQuery ? (

                            <div className="empty-state">
                                <h3>No matching emails</h3>
                                <p>
                                    Try a different search keyword.
                                </p>
                            </div>

                        ) : (

                            <EmptyState
                                activeTab={activeTab}
                            />

                        )

                    ) : (

                        <EmailTable
                            emails={emails}
                            activeTab={activeTab}
                        />

                    )}

                </section>

            </main>

            {showCompose && (

                <ComposeModal
                    onClose={() =>
                        setShowCompose(false)
                    }
                    onSuccess={() => {
                        setShowCompose(false);
                        setActiveTab("scheduled");
                        setSearchQuery("");
                        setDebouncedQuery("");

                        setRefreshKey(
                            (previous) => previous + 1
                        );
                    }}
                />

            )}

        </div>
    );
}