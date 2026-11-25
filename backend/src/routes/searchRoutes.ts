import { Router } from "express";
import { z } from "zod";

import { requireAuth } from "../middleware/requireAuth.js";
import { searchEmails } from "../services/emailSearchService.js";

const router = Router();

router.use(requireAuth);

const searchSchema = z.object({
    q: z.string().trim().min(1).max(200),

    status: z.enum(["scheduled", "sent"]),
});

router.get("/", async (req, res) => {
    try {
        const parsed = searchSchema.safeParse(req.query);

        if (!parsed.success) {
            res.status(400).json({
                message: "Invalid search parameters",
            });

            return;
        }

        const result = await searchEmails({
            userId: req.session.userId!,
            query: parsed.data.q,
            status: parsed.data.status,
        });

        res.status(200).json(result);

    } catch (error) {
        console.error(
            "Email search failed:",
            error instanceof Error
                ? error.message
                : "Unknown error"
        );

        res.status(503).json({
            message: "Email search is temporarily unavailable",
        });
    }
});

export default router;