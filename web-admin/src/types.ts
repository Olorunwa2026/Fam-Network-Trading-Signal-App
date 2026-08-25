export interface User {
  id: string;
  email: string;
  name: string;
  role: "ADMIN" | "SUBSCRIBER";
}

export interface Signal {
  id: string;
  adminId: string;
  asset: string;
  direction: "BUY" | "SELL" | "LONG" | "SHORT";
  entryPrice: string;
  entryRangeLow: string | null;
  entryRangeHigh: string | null;
  stopLoss: string;
  takeProfits: string[];
  timeframe: string;
  signalType: "SCALP" | "SWING" | "DAY_TRADE";
  analysisNotes: string | null;
  chartImageUrl: string | null;
  status: "ACTIVE" | "HIT_TP" | "HIT_SL" | "CANCELLED" | "EXPIRED";
  publishedAt: string;
  updatedAt: string;
  admin: { id: string; name: string };
  _count: { feedbacks: number; notificationLogs: number };
  feedbacks?: Feedback[];
  deliveryStats?: {
    delivered: number;
    sent: number;
    failed: number;
    pending: number;
  };
}

export interface Feedback {
  id: string;
  signalId: string;
  userId: string;
  comment: string;
  createdAt: string;
  user: { id: string; name: string };
}

export interface PaginatedResponse<T> {
  data: T[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface DashboardStats {
  subscriberCount: number;
  performance: {
    totalSignals: number;
    wins: number;
    losses: number;
    winRate: string;
  };
}
