import { PrismaClient, SignalStatus } from "@prisma/client";
import { SignalCreateInput, SignalUpdateInput } from "../types";

const prisma = new PrismaClient();

export async function createSignal(adminId: string, data: SignalCreateInput) {
  const signal = await prisma.signal.create({
    data: {
      adminId,
      asset: data.asset.toUpperCase(),
      direction: data.direction,
      entryPrice: data.entryPrice,
      entryRangeLow: data.entryRangeLow || null,
      entryRangeHigh: data.entryRangeHigh || null,
      stopLoss: data.stopLoss,
      takeProfits: data.takeProfits,
      timeframe: data.timeframe,
      signalType: data.signalType,
      analysisNotes: data.analysisNotes || null,
      chartImageUrl: data.chartImageUrl || null,
    },
    include: {
      admin: { select: { id: true, name: true } },
      _count: { select: { feedbacks: true, notificationLogs: true } },
    },
  });

  return signal;
}

export async function getSignals(
  page: number = 1,
  limit: number = 20,
  status?: SignalStatus,
  asset?: string,
  dateFrom?: string,
  dateTo?: string
) {
  const where: any = {};
  if (status) where.status = status;
  if (asset) where.asset = asset.toUpperCase();
  if (dateFrom || dateTo) {
    where.publishedAt = {};
    if (dateFrom) where.publishedAt.gte = new Date(dateFrom);
    if (dateTo) where.publishedAt.lte = new Date(dateTo);
  }

  const [signals, total] = await Promise.all([
    prisma.signal.findMany({
      where,
      include: {
        admin: { select: { id: true, name: true } },
        _count: { select: { feedbacks: true, notificationLogs: true } },
      },
      orderBy: { publishedAt: "desc" },
      skip: (page - 1) * limit,
      take: limit,
    }),
    prisma.signal.count({ where }),
  ]);

  return {
    data: signals,
    total,
    page,
    limit,
    totalPages: Math.ceil(total / limit),
  };
}

export async function getSignalById(id: string) {
  const signal = await prisma.signal.findUnique({
    where: { id },
    include: {
      admin: { select: { id: true, name: true } },
      feedbacks: {
        include: { user: { select: { id: true, name: true } } },
        orderBy: { createdAt: "desc" },
      },
      _count: { select: { feedbacks: true, notificationLogs: true } },
    },
  });

  if (!signal) return null;

  const deliveryStats = await prisma.notificationLog.groupBy({
    by: ["status"],
    where: { signalId: id },
    _count: true,
  });

  const delivered = deliveryStats.find((s) => s.status === "DELIVERED")?._count || 0;
  const sent = deliveryStats.find((s) => s.status === "SENT")?._count || 0;
  const failed = deliveryStats.find((s) => s.status === "FAILED")?._count || 0;
  const pending = deliveryStats.find((s) => s.status === "PENDING")?._count || 0;

  return {
    ...signal,
    deliveryStats: { delivered, sent, failed, pending },
  };
}

export async function updateSignal(id: string, data: SignalUpdateInput) {
  const signal = await prisma.signal.update({
    where: { id },
    data: {
      ...(data.asset && { asset: data.asset.toUpperCase() }),
      ...(data.direction && { direction: data.direction }),
      ...(data.entryPrice && { entryPrice: data.entryPrice }),
      ...(data.entryRangeLow !== undefined && { entryRangeLow: data.entryRangeLow }),
      ...(data.entryRangeHigh !== undefined && { entryRangeHigh: data.entryRangeHigh }),
      ...(data.stopLoss && { stopLoss: data.stopLoss }),
      ...(data.takeProfits && { takeProfits: data.takeProfits }),
      ...(data.timeframe && { timeframe: data.timeframe }),
      ...(data.signalType && { signalType: data.signalType }),
      ...(data.analysisNotes !== undefined && { analysisNotes: data.analysisNotes }),
      ...(data.chartImageUrl !== undefined && { chartImageUrl: data.chartImageUrl }),
      ...(data.status && { status: data.status }),
    },
    include: {
      admin: { select: { id: true, name: true } },
      _count: { select: { feedbacks: true, notificationLogs: true } },
    },
  });

  return signal;
}

export async function deleteSignal(id: string) {
  await prisma.signal.delete({ where: { id } });
}

export async function getSubscriberCount() {
  return prisma.user.count({ where: { role: "SUBSCRIBER" } });
}

export async function getPerformanceStats() {
  const closedSignals = await prisma.signal.findMany({
    where: { status: { in: ["HIT_TP", "HIT_SL"] } },
  });

  const total = closedSignals.length;
  const wins = closedSignals.filter((s) => s.status === "HIT_TP").length;
  const losses = closedSignals.filter((s) => s.status === "HIT_SL").length;

  return {
    totalSignals: total,
    wins,
    losses,
    winRate: total > 0 ? ((wins / total) * 100).toFixed(1) : "0",
  };
}

export async function getAvailableAssets() {
  const result = await prisma.signal.findMany({
    select: { asset: true },
    distinct: ["asset"],
    orderBy: { asset: "asc" },
  });
  return result.map((r) => r.asset);
}
