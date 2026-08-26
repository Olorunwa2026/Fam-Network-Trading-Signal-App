import dotenv from "dotenv";
dotenv.config();

import express, { NextFunction, Request, Response } from "express";
import cors from "cors";
import { createServer } from "http";
import { Server as SocketServer } from "socket.io";
import { initializeFirebase, setSocketIO } from "./services/notification.service";
import authRoutes from "./routes/auth.routes";
import signalRoutes from "./routes/signal.routes";
import feedbackRoutes from "./routes/feedback.routes";
import notificationRoutes from "./routes/notification.routes";

const app = express();
const httpServer = createServer(app);

const PORT = parseInt(process.env.PORT || "3001");
const CORS_ORIGIN = process.env.CORS_ORIGIN || "http://localhost:5173";

app.use(cors({ origin: CORS_ORIGIN, credentials: true }));
app.use(express.json({ limit: "10mb" }));

const io = new SocketServer(httpServer, {
  cors: {
    origin: CORS_ORIGIN,
    methods: ["GET", "POST"],
    credentials: true,
  },
});

io.use((socket, next) => {
  const token = socket.handshake.auth.token;
  if (!token) return next(new Error("Authentication required"));

  try {
    const jwt = require("jsonwebtoken");
    const decoded = jwt.verify(token, process.env.JWT_SECRET || "dev-secret");
    (socket.data as any).user = decoded;
    next();
  } catch {
    next(new Error("Invalid token"));
  }
});

io.on("connection", (socket) => {
  const user = (socket.data as any).user;
  console.log(`Client connected: ${user.email} (${user.role})`);

  if (user.role === "SUBSCRIBER") {
    socket.join("subscribers");
  } else if (user.role === "ADMIN") {
    socket.join("admins");
  }

  socket.on("mark_read", async (signalId: string) => {
    const notificationService = require("./services/notification.service");
    await notificationService.markSignalRead(signalId, user.userId);
  });

  socket.on("disconnect", () => {
    console.log(`Client disconnected: ${user.email}`);
  });
});

initializeFirebase();
setSocketIO(io);

app.use("/api/auth", authRoutes);
app.use("/api/signals", signalRoutes);
app.use("/api/feedback", feedbackRoutes);
app.use("/api/notifications", notificationRoutes);

app.get("/api/health", (_req, res) => {
  res.json({ status: "ok", timestamp: new Date().toISOString() });
});

app.use((err: any, _req: Request, res: Response, _next: NextFunction) => {
  console.error("Unhandled error:", err);
  if (res.headersSent) return;
  res.status(500).json({ error: "Internal server error" });
});

process.on("unhandledRejection", (reason) => {
  console.error("Unhandled rejection:", reason);
});

httpServer.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
  console.log(`WebSocket ready on port ${PORT}`);
});

export { app, io };
