import { Router } from "express";
import { AuthRequest } from "../types";
import { fcmTokenSchema } from "../utils/validation";
import * as notificationService from "../services/notification.service";
import { authenticate } from "../middleware/auth";
import { asyncHandler } from "../utils/asyncHandler";

const router = Router();

router.post("/fcm-token", authenticate, asyncHandler(async (req: AuthRequest, res) => {
  const { token } = fcmTokenSchema.parse(req.body);
  await notificationService.registerFcmToken(req.user!.id, token);
  return res.json({ message: "FCM token registered" });
}));

router.get("/delivery/:signalId", authenticate, asyncHandler(async (req: AuthRequest, res) => {
  const stats = await notificationService.getDeliveryStats(req.params.signalId);
  return res.json(stats);
}));

router.post("/read/:signalId", authenticate, asyncHandler(async (req: AuthRequest, res) => {
  await notificationService.markSignalRead(req.params.signalId, req.user!.id);
  return res.json({ message: "Marked as read" });
}));

export default router;
