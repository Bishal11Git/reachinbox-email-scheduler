import "dotenv/config";
import { Router } from "express";
import { randomBytes } from "node:crypto";
import googleClient from "../config/google.js";
import prisma from "../config/database.js";
import { provisionSenders } from "../services/senderService.js";

const router = Router();

const frontendUrl =
    process.env.FRONTEND_URL || "http://localhost:5173";

// Start Google login
router.get("/google", (req, res) => {
    const state = randomBytes(32).toString("hex");

    req.session.oauthState = state;

    const authUrl = googleClient.generateAuthUrl({
        access_type: "online",
        scope: ["openid", "email", "profile"],
        state,
        prompt: "select_account",
    });

    req.session.save((error) => {
    if (error) {
        console.error("Google session save error:", error);

        return res.status(500).json({
            message: "Failed to start Google login",
        });
    }

    res.redirect(authUrl);
});
});

// Google OAuth callback
router.get("/google/callback", async (req, res) => {
    try {
        const { code, state } = req.query;

        if (
            typeof code !== "string" ||
            typeof state !== "string" ||
            !req.session.oauthState ||
            state !== req.session.oauthState
        ) {
            return res.redirect(
                `${frontendUrl}/?error=invalid_oauth_request`
            );
        }

        delete req.session.oauthState;

        await new Promise<void>((resolve, reject) => {
            req.session.save((error) => {
                if (error) reject(error);
                else resolve();
            });
        });

        const { tokens } = await googleClient.getToken(code);

        if (!tokens.id_token) {
            throw new Error("Google ID token is missing");
        }

        const ticket = await googleClient.verifyIdToken({
            idToken: tokens.id_token,
            audience: process.env.GOOGLE_CLIENT_ID,
        });

        const profile = ticket.getPayload();

        if (
            !profile ||
            !profile.sub ||
            !profile.email ||
            !profile.email_verified
        ) {
            throw new Error("Invalid Google profile");
        }

        const user = await prisma.user.upsert({
            where: {
                googleId: profile.sub,
            },

            update: {
                name: profile.name || profile.email,
                email: profile.email,
                avatar: profile.picture || null,
            },

            create: {
                googleId: profile.sub,
                name: profile.name || profile.email,
                email: profile.email,
                avatar: profile.picture || null,
            },
        });

        // Automatically configure Ethereal senders
        await provisionSenders(user.id);

        // Regenerate session after successful authentication
        await new Promise<void>((resolve, reject) => {
            req.session.regenerate((error) => {
                if (error) reject(error);
                else resolve();
            });
        });

        req.session.userId = user.id;

        await new Promise<void>((resolve, reject) => {
            req.session.save((error) => {
                if (error) reject(error);
                else resolve();
            });
        });

        res.redirect(frontendUrl);

    } catch {
        console.error("Google authentication failed");

        res.redirect(
            `${frontendUrl}/?error=google_login_failed`
        );
    }
});

// Get currently logged-in user
router.get("/me", async (req, res) => {
    try {
        if (!req.session.userId) {
            return res.status(401).json({
                message: "Not authenticated",
            });
        }

        const user = await prisma.user.findUnique({
            where: {
                id: req.session.userId,
            },

            select: {
                id: true,
                name: true,
                email: true,
                avatar: true,
            },
        });

        if (!user) {
            return res.status(401).json({
                message: "User not found",
            });
        }

        res.status(200).json({ user });

    } catch {
        res.status(500).json({
            message: "Failed to get user profile",
        });
    }
});

// Logout
router.post("/logout", (req, res) => {
    req.session.destroy((error) => {
        if (error) {
            return res.status(500).json({
                message: "Logout failed",
            });
        }

        res.clearCookie("mailflow.sid", {
            httpOnly: true,
            secure: process.env.NODE_ENV === "production",
            sameSite: "lax",
            path: "/",
        });

        res.status(200).json({
            message: "Logged out successfully",
        });
    });
});

export default router;