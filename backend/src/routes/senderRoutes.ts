import { Router } from "express";
import prisma from "../config/database.js";
import { requireAuth } from "../middleware/requireAuth.js";

const router = Router();

// Protect all sender routes
router.use(requireAuth);

// Get authenticated user's senders
router.get("/", async (req, res) => {
    try {
        const userId = req.session.userId!;

        const senders = await prisma.sender.findMany({
            where: {
                userId,
            },

            select: {
                id: true,
                name: true,
                email: true,
            },

            orderBy: {
                createdAt: "asc",
            },
        });

        res.status(200).json({
            count: senders.length,
            senders,
        });

    } catch (error) {
        console.error("Failed to retrieve senders:", error);

        res.status(500).json({
            message: "Failed to retrieve senders",
        });
    }
});

export default router;