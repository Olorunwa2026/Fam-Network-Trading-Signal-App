import { z } from "zod";

export const registerSchema = z.object({
  email: z.string().email("Invalid email address"),
  password: z.string().min(8, "Password must be at least 8 characters"),
  name: z.string().min(2, "Name must be at least 2 characters"),
});

export const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

export const signalCreateSchema = z.object({
  asset: z.string().min(1, "Asset is required"),
  direction: z.enum(["BUY", "SELL", "LONG", "SHORT"]),
  entryPrice: z.string().min(1, "Entry price is required"),
  entryRangeLow: z.string().optional(),
  entryRangeHigh: z.string().optional(),
  stopLoss: z.string().min(1, "Stop loss is required"),
  takeProfits: z.array(z.string()).min(1, "At least one take profit required"),
  timeframe: z.string().min(1, "Timeframe is required"),
  signalType: z.enum(["SCALP", "SWING", "DAY_TRADE"]),
  analysisNotes: z.string().optional(),
  chartImageUrl: z.string().url().optional(),
});

export const signalUpdateSchema = z.object({
  asset: z.string().optional(),
  direction: z.enum(["BUY", "SELL", "LONG", "SHORT"]).optional(),
  entryPrice: z.string().optional(),
  entryRangeLow: z.string().optional(),
  entryRangeHigh: z.string().optional(),
  stopLoss: z.string().optional(),
  takeProfits: z.array(z.string()).optional(),
  timeframe: z.string().optional(),
  signalType: z.enum(["SCALP", "SWING", "DAY_TRADE"]).optional(),
  analysisNotes: z.string().optional(),
  chartImageUrl: z.string().url().optional().nullable(),
  status: z.enum(["ACTIVE", "HIT_TP", "HIT_SL", "CANCELLED", "EXPIRED"]).optional(),
});

export const feedbackSchema = z.object({
  comment: z.string().min(1, "Comment is required").max(1000, "Comment too long"),
});

export const fcmTokenSchema = z.object({
  token: z.string().min(1, "FCM token is required"),
});

export const notificationPrefsSchema = z.object({
  pushNotifications: z.boolean().optional(),
  emailNotifications: z.boolean().optional(),
  mutedAssets: z.array(z.string()).optional(),
});
