import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { v4 as uuidv4 } from "uuid";
import { AuthUser, JwtPayload } from "../types";

const prisma = new PrismaClient();

const JWT_SECRET = process.env.JWT_SECRET || "dev-secret";
const JWT_REFRESH_SECRET = process.env.JWT_REFRESH_SECRET || "dev-refresh-secret";
const JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || "15m";
const JWT_REFRESH_EXPIRES_IN = process.env.JWT_REFRESH_EXPIRES_IN || "7d";

function parseExpiresIn(expiresIn: string): number {
  const match = expiresIn.match(/^(\d+)([smhd])$/);
  if (!match) return 7 * 24 * 60 * 60 * 1000;
  const value = parseInt(match[1]);
  switch (match[2]) {
    case "s": return value * 1000;
    case "m": return value * 60 * 1000;
    case "h": return value * 60 * 60 * 1000;
    case "d": return value * 24 * 60 * 60 * 1000;
    default: return 7 * 24 * 60 * 60 * 1000;
  }
}

export async function register(email: string, password: string, name: string) {
  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) {
    throw new Error("Email already registered");
  }

  const hashedPassword = await bcrypt.hash(password, 12);
  const user = await prisma.user.create({
    data: { email, password: hashedPassword, name, role: "SUBSCRIBER" },
  });

  const tokens = generateTokens(user.id, user.email, user.role);
  await saveRefreshToken(user.id, tokens.refreshToken);

  return {
    user: { id: user.id, email: user.email, name: user.name, role: user.role },
    ...tokens,
  };
}

export async function login(email: string, password: string) {
  const user = await prisma.user.findUnique({ where: { email } });
  if (!user) throw new Error("Invalid credentials");

  const valid = await bcrypt.compare(password, user.password);
  if (!valid) throw new Error("Invalid credentials");

  const tokens = generateTokens(user.id, user.email, user.role);
  await saveRefreshToken(user.id, tokens.refreshToken);

  return {
    user: { id: user.id, email: user.email, name: user.name, role: user.role },
    ...tokens,
  };
}

export async function refreshAccessToken(refreshToken: string) {
  const stored = await prisma.refreshToken.findUnique({
    where: { token: refreshToken },
    include: { user: true },
  });

  if (!stored || stored.expiresAt < new Date()) {
    throw new Error("Invalid or expired refresh token");
  }

  await prisma.refreshToken.delete({ where: { id: stored.id } });

  const tokens = generateTokens(
    stored.user.id,
    stored.user.email,
    stored.user.role
  );
  await saveRefreshToken(stored.user.id, tokens.refreshToken);

  return {
    user: {
      id: stored.user.id,
      email: stored.user.email,
      name: stored.user.name,
      role: stored.user.role,
    },
    ...tokens,
  };
}

export async function logout(refreshToken: string) {
  await prisma.refreshToken.deleteMany({ where: { token: refreshToken } });
}

export async function getProfile(userId: string) {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      id: true,
      email: true,
      name: true,
      role: true,
      pushNotifications: true,
      emailNotifications: true,
      mutedAssets: true,
      createdAt: true,
    },
  });
  if (!user) throw new Error("User not found");
  return user;
}

export async function updateProfile(
  userId: string,
  data: { name?: string; pushNotifications?: boolean; emailNotifications?: boolean; mutedAssets?: string[] }
) {
  const user = await prisma.user.update({
    where: { id: userId },
    data,
    select: {
      id: true,
      email: true,
      name: true,
      role: true,
      pushNotifications: true,
      emailNotifications: true,
      mutedAssets: true,
    },
  });
  return user;
}

function generateTokens(userId: string, email: string, role: string) {
  const payload: AuthUser = { id: userId, email, role: role as "ADMIN" | "SUBSCRIBER" };

  const accessToken = jwt.sign(payload, JWT_SECRET, {
    expiresIn: parseExpiresIn(JWT_EXPIRES_IN) / 1000,
  });

  const refreshToken = jwt.sign({ userId }, JWT_REFRESH_SECRET, {
    expiresIn: parseExpiresIn(JWT_REFRESH_EXPIRES_IN) / 1000,
  });

  return { accessToken, refreshToken };
}

async function saveRefreshToken(userId: string, token: string) {
  const expiresIn = parseExpiresIn(JWT_REFRESH_EXPIRES_IN);
  await prisma.refreshToken.create({
    data: {
      token,
      userId,
      expiresAt: new Date(Date.now() + expiresIn),
    },
  });
}
