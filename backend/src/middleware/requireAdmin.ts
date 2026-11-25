import "dotenv/config";

import type {
    Request,
    Response,
    NextFunction,
} from "express";

import prisma from "../config/database.js";

export async function requireAdmin(
    req: Request,
    res: Response,
    next: NextFunction
): Promise<void> {

    try {
        const userId = req.session?.userId;

        if (!userId) {
            res.status(401).json({
                message: "Authentication required",
            });

            return;
        }

        const user = await prisma.user.findUnique({
            where: {
                id: userId,
            },

            select: {
                email: true,
            },
        });

        const adminEmail = process.env.ADMIN_EMAIL
            ?.trim()
            .toLowerCase();

        if (
            !adminEmail ||
            !user ||
            user.email.toLowerCase() !== adminEmail
        ) {
            res.status(403).json({
                message: "Administrator access required",
            });

            return;
        }

        next();

    } catch (error) {
        console.error("Admin verification failed");

        res.status(500).json({
            message: "Unable to verify administrator",
        });
    }
}