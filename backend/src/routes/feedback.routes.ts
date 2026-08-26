import { Router } from "express";
import { AuthRequest } from "../types";
import { feedbackSchema } from "../utils/validation";
import * as feedbackService from "../services/feedback.service";
import { authenticate } from "../middleware/auth";
import { asyncHandler } from "../utils/asyncHandler";
import rateLimit from "express-rate-limit";

const router = Router();

const feedbackLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 10,
  message: { error: "Rate limit exceeded" },
});

router.get("/signal/:signalId", authenticate, asyncHandler(async (req: AuthRequest, res) => {
  const feedback = await feedbackService.getFeedbackBySignal(req.params.signalId);
  return res.json(feedback);
}));

router.post("/signal/:signalId", authenticate, feedbackLimiter, asyncHandler(async (req: AuthRequest, res) => {
  const body = feedbackSchema.parse(req.body);
  const feedback = await feedbackService.createFeedback(
    req.params.signalId,
    req.user!.id,
    body
  );
  return res.status(201).json(feedback);
}));

router.put("/:id", authenticate, feedbackLimiter, asyncHandler(async (req: AuthRequest, res) => {
  const { comment } = feedbackSchema.parse(req.body);
  const feedback = await feedbackService.updateFeedback(
    req.params.id,
    req.user!.id,
    comment
  );
  return res.json(feedback);
}));

router.delete("/:id", authenticate, asyncHandler(async (req: AuthRequest, res) => {
  await feedbackService.deleteFeedback(req.params.id, req.user!.id, req.user!.role === "ADMIN");
  return res.json({ message: "Feedback deleted" });
}));

export default router;
