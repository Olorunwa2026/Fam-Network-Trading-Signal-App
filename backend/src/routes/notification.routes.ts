import { Router, Response } from "express";
import { AuthRequest } from "../types";
import { fcmTokenSchema } from "../utils/validation";
import * as notificationService from "../services/notification.service";
import { authenticate } from "../middleware/auth";

const router = Router();

router.post("/fcm-token", authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const { token } = fcmTokenSchema.parse(req.body);
    await notificationService.registerFcmToken(req.user!.id, token);
    res.json({ message: "FCM token registered" });
  } catch (error: any) {
    if (error.name === "ZodError") {
      return res.status(400).json({ error: "Validation failed", details: error.errors });
    }
    res.status(400).json({ error: error.message });
  }
});

router.get("/delivery/:signalId", authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const stats = await notificationService.getDeliveryStats(req.params.signalId);
    res.json(stats);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

router.post("/read/:signalId", authenticate, async (req: AuthRequest, res: Response) => {
  try {
    await notificationService.markSignalRead(req.params.signalId, req.user!.id);
    res.json({ message: "Marked as read" });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

export default router;
