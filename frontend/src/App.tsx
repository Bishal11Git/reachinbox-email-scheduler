import { useEffect, useState } from "react";
import { Toaster } from "react-hot-toast";
import toast from "react-hot-toast";
import axios from "axios";

import Dashboard from "./pages/Dashboard";
import Login from "./pages/Login";
import LoadingSpinner from "./components/LoadingSpinner";

import {
    getCurrentUser,
    logout
} from "./services/authService";

import type { User } from "./types";

import "./styles/global.css";

export default function App() {

    const [user, setUser] = useState<User | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [loggingOut, setLoggingOut] = useState(false);

    useEffect(() => {

        let cancelled = false;

        async function checkAuthentication() {
            try {
                const currentUser = await getCurrentUser();

                if (!cancelled) {
                    setUser(currentUser);
                }

            } catch (error) {

                if (!cancelled) {
                    setUser(null);

                    if (
                        !axios.isAxiosError(error) ||
                        error.response?.status !== 401
                    ) {
                        setError(
                            "Unable to connect to the server."
                        );
                    }
                }

            } finally {
                if (!cancelled) {
                    setLoading(false);
                }
            }
        }

        void checkAuthentication();

        return () => {
            cancelled = true;
        };

    }, []);

    async function handleLogout() {

        if (loggingOut) return;

        setLoggingOut(true);

        try {
            await logout();

            setUser(null);

            toast.success("Logged out successfully");

        } catch {
            toast.error("Failed to log out. Please try again.");

        } finally {
            setLoggingOut(false);
        }
    }

    return (
        <>
            <Toaster position="top-right" />

            {loading ? (
                <div className="auth-loading">
                    <LoadingSpinner />
                </div>
            ) : error ? (
                <div className="auth-loading">
                    <h3>{error}</h3>

                    <button
                        className="google-login-button"
                        onClick={() => window.location.reload()}
                    >
                        Try Again
                    </button>
                </div>
            ) : user ? (
                <Dashboard
                    user={user}
                    onLogout={handleLogout}
                    loggingOut={loggingOut}
                />
            ) : (
                <Login />
            )}
        </>
    );
}