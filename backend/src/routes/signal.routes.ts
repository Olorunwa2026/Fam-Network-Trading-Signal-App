import { Router } from "express";
import { AuthRequest } from "../types";
import { signalCreateSchema, signalUpdateSchema } from "../utils/validation";
import * as signalService from "../services/signal.service";
import * as notificationService from "../services/notification.service";
import { authenticate, requireAdmin } from "../middleware/auth";
import { asyncHandler } from "../utils/asyncHandler";
import rateLimit from "express-rate-limit";

const router = Router();

const signalLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 30,
  message: { error: "Rate limit exceeded" },
});

router.get("/", authenticate, asyncHandler(async (req: AuthRequest, res) => {
  const page = parseInt(req.query.page as string) || 1;
  const limit = parseInt(req.query.limit as string) || 20;
  const status = req.query.status as any;
  const asset = req.query.asset as string;
  const dateFrom = req.query.dateFrom as string;
  const dateTo = req.query.dateTo as string;

  const result = await signalService.getSignals(page, limit, status, asset, dateFrom, dateTo);
  return res.json(result);
}));

router.get("/assets", authenticate, asyncHandler(async (req, res) => {
  const assets = await signalService.getAvailableAssets();
  return res.json(assets);
}));

router.get("/stats", authenticate, requireAdmin, asyncHandler(async (req, res) => {
  const [subscriberCount, performance] = await Promise.all([
    signalService.getSubscriberCount(),
    signalService.getPerformanceStats(),
  ]);
  return res.json({ subscriberCount, performance });
}));

router.get("/:id", authenticate, asyncHandler(async (req: AuthRequest, res) => {
  const signal = await signalService.getSignalById(req.params.id);
  if (!signal) return res.status(404).json({ error: "Signal not found" });
  return res.json(signal);
}));

router.post("/", authenticate, requireAdmin, signalLimiter, asyncHandler(async (req: AuthRequest, res) => {
  const body = signalCreateSchema.parse(req.body);
  const signal = await signalService.createSignal(req.user!.id, body);

  notificationService.sendSignalNotification(signal.id).catch((err: any) =>
    console.error("Notification error:", err)
  );

  return res.status(201).json(signal);
}));

router.put("/:id", authenticate, requireAdmin, signalLimiter, asyncHandler(async (req: AuthRequest, res) => {
  const body = signalUpdateSchema.parse(req.body);

  if (body.status) {
    const existing = await signalService.getSignalById(req.params.id);
    if (existing && existing.status !== body.status) {
      notificationService
        .sendStatusUpdateNotification(req.params.id, existing.status, body.status)
        .catch((err: any) => console.error("Status notification error:", err));
    }
  }

  const signal = await signalService.updateSignal(req.params.id, body);
  return res.json(signal);
}));

router.delete("/:id", authenticate, requireAdmin, asyncHandler(async (req: AuthRequest, res) => {
  await signalService.deleteSignal(req.params.id);
  return res.json({ message: "Signal deleted" });
}));

export default router;
