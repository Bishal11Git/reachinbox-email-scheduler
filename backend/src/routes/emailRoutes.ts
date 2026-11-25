import { Router } from "express";
import { z } from "zod";
import prisma from "../config/database.js";
import { scheduleEmails } from "../services/schedulerService.js";
import { requireAuth } from "../middleware/requireAuth.js";

const router = Router();

// Protect all email routes
router.use(requireAuth);

const scheduleSchema = z.object({
    senderId: z.string().uuid(),
    recipients: z.array(z.string().email()).min(1).max(10000),
    subject: z.string().trim().min(1).max(500),
    body: z.string().trim().min(1).max(100000),
    startTime: z.string().datetime({ offset: true }),
    delayMs: z.number().int().min(0).max(3600000),
    hourlyLimit: z.number().int().min(1).max(10000),
});

// Schedule emails
router.post("/schedule", async (req, res) => {
    try {
        const userId = req.session.userId!;

        const result = scheduleSchema.safeParse(req.body);

        if (!result.success) {
            return res.status(400).json({
                message: "Invalid scheduling data",
                errors: result.error.flatten(),
            });
        }

        const data = result.data;
        const startTime = new Date(data.startTime);

        if (startTime.getTime() <= Date.now()) {
            return res.status(400).json({
                message: "Start time must be in the future",
            });
        }

        // Verify sender ownership
        const sender = await prisma.sender.findFirst({
            where: {
                id: data.senderId,
                userId,
            },
        });

        if (!sender) {
            return res.status(404).json({
                message: "Sender not found",
            });
        }

        // Remove duplicate recipients
        const recipients = [
            ...new Set(
                data.recipients.map((email) => email.trim())
            ),
        ];

        const scheduled = await scheduleEmails({
            userId,
            senderId: data.senderId,
            recipients,
            subject: data.subject,
            body: data.body,
            startTime,
            delayMs: data.delayMs,
            hourlyLimit: data.hourlyLimit,
        });

        res.status(201).json({
            message: "Emails scheduled successfully",
            ...scheduled,
        });

    } catch (error) {
        console.error("Email scheduling failed:", error);

        res.status(500).json({
            message: "Failed to schedule emails",
        });
    }
});

// Get scheduled or sent emails
router.get("/", async (req, res) => {
    try {
        const userId = req.session.userId!;
        const status = req.query.status;

        if (status !== "scheduled" && status !== "sent") {
            return res.status(400).json({
                message: "Invalid email status",
            });
        }

        const emails = await prisma.email.findMany({
            where: {
                campaign: {
                    userId,
                },

                status: {
                    in: status === "scheduled"
                        ? ["SCHEDULED", "PROCESSING"]
                        : ["SENT", "FAILED"],
                },
            },

            select: {
                id: true,
                recipient: true,
                status: true,
                scheduledAt: true,
                sentAt: true,
                errorMessage: true,

                campaign: {
                    select: {
                        subject: true,
                    },
                },

                sender: {
                    select: {
                        name: true,
                        email: true,
                    },
                },
            },

            orderBy: status === "scheduled"
                ? { scheduledAt: "asc" }
                : { updatedAt: "desc" },
        });

        res.status(200).json({
            count: emails.length,
            emails,
        });

    } catch (error) {
        console.error("Failed to retrieve emails:", error);

        res.status(500).json({
            message: "Failed to retrieve emails",
        });
    }
});

export default router;