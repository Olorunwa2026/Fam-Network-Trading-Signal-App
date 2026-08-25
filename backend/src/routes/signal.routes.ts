import { Router, Response } from "express";
import { AuthRequest } from "../types";
import { signalCreateSchema, signalUpdateSchema } from "../utils/validation";
import * as signalService from "../services/signal.service";
import * as notificationService from "../services/notification.service";
import { authenticate, requireAdmin } from "../middleware/auth";
import rateLimit from "express-rate-limit";

const router = Router();

const signalLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 30,
  message: { error: "Rate limit exceeded" },
});

router.get("/", authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const page = parseInt(req.query.page as string) || 1;
    const limit = parseInt(req.query.limit as string) || 20;
    const status = req.query.status as any;
    const asset = req.query.asset as string;
    const dateFrom = req.query.dateFrom as string;
    const dateTo = req.query.dateTo as string;

    const result = await signalService.getSignals(page, limit, status, asset, dateFrom, dateTo);
    res.json(result);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

router.get("/assets", authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const assets = await signalService.getAvailableAssets();
    res.json(assets);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

router.get("/stats", authenticate, requireAdmin, async (req: AuthRequest, res: Response) => {
  try {
    const [subscriberCount, performance] = await Promise.all([
      signalService.getSubscriberCount(),
      signalService.getPerformanceStats(),
    ]);
    res.json({ subscriberCount, performance });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

router.get("/:id", authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const signal = await signalService.getSignalById(req.params.id);
    if (!signal) return res.status(404).json({ error: "Signal not found" });
    res.json(signal);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

router.post("/", authenticate, requireAdmin, signalLimiter, async (req: AuthRequest, res: Response) => {
  try {
    const body = signalCreateSchema.parse(req.body);
    const signal = await signalService.createSignal(req.user!.id, body);

    notificationService.sendSignalNotification(signal.id).catch((err) =>
      console.error("Notification error:", err)
    );

    res.status(201).json(signal);
  } catch (error: any) {
    if (error.name === "ZodError") {
      return res.status(400).json({ error: "Validation failed", details: error.errors });
    }
    res.status(400).json({ error: error.message });
  }
});

router.put("/:id", authenticate, requireAdmin, signalLimiter, async (req: AuthRequest, res: Response) => {
  try {
    const body = signalUpdateSchema.parse(req.body);

    if (body.status) {
      const existing = await signalService.getSignalById(req.params.id);
      if (existing && existing.status !== body.status) {
        notificationService
          .sendStatusUpdateNotification(req.params.id, existing.status, body.status)
          .catch((err) => console.error("Status notification error:", err));
      }
    }

    const signal = await signalService.updateSignal(req.params.id, body);
    res.json(signal);
  } catch (error: any) {
    if (error.name === "ZodError") {
      return res.status(400).json({ error: "Validation failed", details: error.errors });
    }
    res.status(400).json({ error: error.message });
  }
});

router.delete("/:id", authenticate, requireAdmin, async (req: AuthRequest, res: Response) => {
  try {
    await signalService.deleteSignal(req.params.id);
    res.json({ message: "Signal deleted" });
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
});

export default router;
