import { Router } from "express";
import { AuthRequest } from "../types";
import { registerSchema, loginSchema } from "../utils/validation";
import * as authService from "../services/auth.service";
import { authenticate } from "../middleware/auth";
import { asyncHandler } from "../utils/asyncHandler";
import rateLimit from "express-rate-limit";

const router = Router();

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 20,
  message: { error: "Too many attempts, please try again later" },
});

router.post("/register", authLimiter, asyncHandler(async (req, res) => {
  const body = registerSchema.parse(req.body);
  const result = await authService.register(body.email, body.password, body.name);
  return res.status(201).json(result);
}));

router.post("/login", authLimiter, asyncHandler(async (req, res) => {
  const body = loginSchema.parse(req.body);
  const result = await authService.login(body.email, body.password);
  return res.json(result);
}));

router.post("/refresh", asyncHandler(async (req, res) => {
  const { refreshToken } = req.body;
  if (!refreshToken) return res.status(400).json({ error: "Refresh token required" });
  const result = await authService.refreshAccessToken(refreshToken);
  return res.json(result);
}));

router.post("/logout", asyncHandler(async (req, res) => {
  const { refreshToken } = req.body;
  if (refreshToken) await authService.logout(refreshToken);
  return res.json({ message: "Logged out" });
}));

router.get("/profile", authenticate, asyncHandler(async (req: AuthRequest, res) => {
  const profile = await authService.getProfile(req.user!.id);
  return res.json(profile);
}));

router.put("/profile", authenticate, asyncHandler(async (req: AuthRequest, res) => {
  const profile = await authService.updateProfile(req.user!.id, req.body);
  return res.json(profile);
}));

export default router;
