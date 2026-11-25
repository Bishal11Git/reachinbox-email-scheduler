import api from "./api";
import type { User } from "../types";

interface AuthResponse {
    user: User;
}

export function loginWithGoogle(): void {
    const apiUrl =
        import.meta.env.VITE_API_URL ||
        "http://localhost:5000/api";

    window.location.assign(
        `${apiUrl.replace(/\/$/, "")}/auth/google`
    );
}

export async function getCurrentUser(): Promise<User> {
    const response = await api.get<AuthResponse>("/auth/me");

    return response.data.user;
}

export async function logout(): Promise<void> {
    await api.post("/auth/logout");
}