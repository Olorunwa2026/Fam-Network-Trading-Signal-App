import { Router, Response } from "express";
import { AuthRequest } from "../types";
import { feedbackSchema } from "../utils/validation";
import * as feedbackService from "../services/feedback.service";
import { authenticate } from "../middleware/auth";
import rateLimit from "express-rate-limit";

const router = Router();

const feedbackLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 10,
  message: { error: "Rate limit exceeded" },
});

router.get("/signal/:signalId", authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const feedback = await feedbackService.getFeedbackBySignal(req.params.signalId);
    res.json(feedback);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

router.post("/signal/:signalId", authenticate, feedbackLimiter, async (req: AuthRequest, res: Response) => {
  try {
    const body = feedbackSchema.parse(req.body);
    const feedback = await feedbackService.createFeedback(
      req.params.signalId,
      req.user!.id,
      body
    );
    res.status(201).json(feedback);
  } catch (error: any) {
    if (error.name === "ZodError") {
      return res.status(400).json({ error: "Validation failed", details: error.errors });
    }
    res.status(400).json({ error: error.message });
  }
});

router.put("/:id", authenticate, feedbackLimiter, async (req: AuthRequest, res: Response) => {
  try {
    const { comment } = feedbackSchema.parse(req.body);
    const feedback = await feedbackService.updateFeedback(
      req.params.id,
      req.user!.id,
      comment
    );
    res.json(feedback);
  } catch (error: any) {
    if (error.name === "ZodError") {
      return res.status(400).json({ error: "Validation failed", details: error.errors });
    }
    res.status(400).json({ error: error.message });
  }
});

router.delete("/:id", authenticate, async (req: AuthRequest, res: Response) => {
  try {
    await feedbackService.deleteFeedback(req.params.id, req.user!.id, req.user!.role === "ADMIN");
    res.json({ message: "Feedback deleted" });
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
});

export default router;
