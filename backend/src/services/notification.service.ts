import { PrismaClient } from "@prisma/client";
import admin from "firebase-admin";
import { Server as SocketServer } from "socket.io";
import path from "path";

const prisma = new PrismaClient();

let firebaseApp: admin.app.App | null = null;
let io: SocketServer | null = null;

export function initializeFirebase() {
  try {
    let serviceAccount: any;

    if (process.env.FIREBASE_SERVICE_ACCOUNT) {
      serviceAccount = JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT);
    } else {
      const serviceAccountPath =
        process.env.FIREBASE_SERVICE_ACCOUNT_PATH || "./firebase-service-account.json";
      serviceAccount = require(path.resolve(serviceAccountPath));
    }

    firebaseApp = admin.initializeApp({
      credential: admin.credential.cert(serviceAccount),
    });
    console.log("Firebase Admin SDK initialized");
  } catch (error) {
    console.warn(
      "Firebase service account not found. Push notifications will be logged but not sent."
    );
  }
}

export function setSocketIO(socketIO: SocketServer) {
  io = socketIO;
}

const MAX_RETRIES = 3;
const RETRY_DELAY_MS = 2000;

export async function sendSignalNotification(signalId: string) {
  const signal = await prisma.signal.findUnique({
    where: { id: signalId },
    include: { admin: { select: { name: true } } },
  });

  if (!signal) throw new Error("Signal not found");

  const subscribers = await prisma.user.findMany({
    where: {
      role: "SUBSCRIBER",
      pushNotifications: true,
      NOT: { mutedAssets: { has: signal.asset } },
    },
  });

  if (subscribers.length === 0) {
    console.log("No eligible subscribers for notification");
    return;
  }

  const notificationLogs = await Promise.all(
    subscribers.map((sub) =>
      prisma.notificationLog.create({
        data: {
          signalId,
          userId: sub.id,
          status: "PENDING",
        },
      })
    )
  );

  const notificationPromises = subscribers.map((sub, index) =>
    deliverNotification(sub.id, sub.fcmToken, signal, notificationLogs[index].id)
  );

  await Promise.allSettled(notificationPromises);

  if (io) {
    io.to("subscribers").emit("new_signal", {
      id: signal.id,
      asset: signal.asset,
      direction: signal.direction,
      entryPrice: signal.entryPrice,
      status: signal.status,
      signalType: signal.signalType,
      timeframe: signal.timeframe,
      publishedAt: signal.publishedAt,
    });
  }

  console.log(`Signal notification sent to ${subscribers.length} subscribers`);
}

export async function sendStatusUpdateNotification(signalId: string, oldStatus: string, newStatus: string) {
  const signal = await prisma.signal.findUnique({
    where: { id: signalId },
  });

  if (!signal) return;

  const statusLabels: Record<string, string> = {
    HIT_TP: "Hit Take Profit",
    HIT_SL: "Hit Stop Loss",
    CANCELLED: "Cancelled",
    EXPIRED: "Expired",
  };

  const label = statusLabels[newStatus] || newStatus;

  const subscribers = await prisma.user.findMany({
    where: {
      role: "SUBSCRIBER",
      pushNotifications: true,
    },
  });

  const notificationLogs = await Promise.all(
    subscribers.map((sub) =>
      prisma.notificationLog.create({
        data: {
          signalId,
          userId: sub.id,
          status: "PENDING",
        },
      })
    )
  );

  const title = `${signal.asset} Signal Updated`;
  const body = `Your ${signal.asset} ${signal.direction} signal has ${label}. Entry: ${signal.entryPrice}`;

  const notificationPromises = subscribers.map((sub, index) =>
    deliverSimpleNotification(sub.id, sub.fcmToken, title, body, notificationLogs[index].id, signalId)
  );

  await Promise.allSettled(notificationPromises);

  if (io) {
    io.to("subscribers").emit("signal_status_update", {
      signalId: signal.id,
      oldStatus,
      newStatus,
      asset: signal.asset,
    });
  }
}

async function deliverNotification(
  userId: string,
  fcmToken: string | null,
  signal: any,
  logId: string
) {
  const title = `New Signal: ${signal.asset} ${signal.direction}`;
  const body = `Entry: ${signal.entryPrice} | SL: ${signal.stopLoss} | ${signal.signalType} (${signal.timeframe})`;

  await deliverSimpleNotification(userId, fcmToken, title, body, logId, signal.id);
}

async function deliverSimpleNotification(
  userId: string,
  fcmToken: string | null,
  title: string,
  body: string,
  logId: string,
  signalId: string
) {
  if (!fcmToken) {
    await prisma.notificationLog.update({
      where: { id: logId },
      data: { status: "FAILED", error: "No FCM token" },
    });
    return;
  }

  let success = false;
  let lastError: string | null = null;

  for (let attempt = 0; attempt <= MAX_RETRIES; attempt++) {
    try {
      if (firebaseApp) {
        await admin.messaging().send({
          token: fcmToken,
          notification: { title, body },
          data: { signalId, type: "signal" },
          android: {
            priority: "high",
            notification: {
              channelId: "trading-signals",
              priority: "high",
            },
          },
          apns: {
            payload: {
              aps: {
                alert: { title, body },
                sound: "default",
                "content-available": 1,
              },
            },
          },
        });
      }

      success = true;
      break;
    } catch (error: any) {
      lastError = error.message || "Unknown error";
      console.error(`Notification delivery attempt ${attempt + 1} failed:`, lastError);

      if (attempt < MAX_RETRIES) {
        await new Promise((resolve) => setTimeout(resolve, RETRY_DELAY_MS * (attempt + 1)));
      }
    }
  }

  await prisma.notificationLog.update({
    where: { id: logId },
    data: {
      status: success ? "SENT" : "FAILED",
      error: success ? null : lastError,
      retryCount: MAX_RETRIES,
      sentAt: success ? new Date() : null,
    },
  });
}

export async function markSignalRead(signalId: string, userId: string) {
  const log = await prisma.notificationLog.findFirst({
    where: { signalId, userId },
  });

  if (log && log.status === "SENT") {
    await prisma.notificationLog.update({
      where: { id: log.id },
      data: { status: "DELIVERED" },
    });
  }
}

export async function registerFcmToken(userId: string, token: string) {
  await prisma.user.update({
    where: { id: userId },
    data: { fcmToken: token },
  });
}

export async function getDeliveryStats(signalId: string) {
  const logs = await prisma.notificationLog.groupBy({
    by: ["status"],
    where: { signalId },
    _count: true,
  });

  return {
    total: logs.reduce((sum, l) => sum + l._count, 0),
    delivered: logs.find((l) => l.status === "DELIVERED")?._count || 0,
    sent: logs.find((l) => l.status === "SENT")?._count || 0,
    failed: logs.find((l) => l.status === "FAILED")?._count || 0,
    pending: logs.find((l) => l.status === "PENDING")?._count || 0,
  };
}
