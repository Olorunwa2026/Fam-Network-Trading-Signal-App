import { Request } from "express";

export interface AuthUser {
  id: string;
  email: string;
  role: "ADMIN" | "SUBSCRIBER";
}

export interface AuthRequest extends Request {
  user?: AuthUser;
}

export interface JwtPayload {
  userId: string;
  email: string;
  role: "ADMIN" | "SUBSCRIBER";
}

export interface SignalCreateInput {
  asset: string;
  direction: "BUY" | "SELL" | "LONG" | "SHORT";
  entryPrice: string;
  entryRangeLow?: string;
  entryRangeHigh?: string;
  stopLoss: string;
  takeProfits: string[];
  timeframe: string;
  signalType: "SCALP" | "SWING" | "DAY_TRADE";
  analysisNotes?: string;
  chartImageUrl?: string;
}

export interface SignalUpdateInput extends Partial<Omit<SignalCreateInput, "chartImageUrl">> {
  chartImageUrl?: string | null;
  status?: "ACTIVE" | "HIT_TP" | "HIT_SL" | "CANCELLED" | "EXPIRED";
}

export interface FeedbackInput {
  comment: string;
}

export interface PaginatedResponse<T> {
  data: T[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface SignalWithStats extends Signal {
  _count: {
    feedbacks: number;
    notificationLogs: number;
  };
  deliveredCount?: number;
  readCount?: number;
}

type Signal = {
  id: string;
  adminId: string;
  asset: string;
  direction: string;
  entryPrice: string;
  entryRangeLow: string | null;
  entryRangeHigh: string | null;
  stopLoss: string;
  takeProfits: string[];
  timeframe: string;
  signalType: string;
  analysisNotes: string | null;
  chartImageUrl: string | null;
  status: string;
  publishedAt: Date;
  updatedAt: Date;
};
