import { PrismaClient } from "@prisma/client";
import { FeedbackInput } from "../types";

const prisma = new PrismaClient();

export async function getFeedbackBySignal(signalId: string) {
  return prisma.feedback.findMany({
    where: { signalId },
    include: { user: { select: { id: true, name: true } } },
    orderBy: { createdAt: "desc" },
  });
}

export async function createFeedback(signalId: string, userId: string, data: FeedbackInput) {
  const existing = await prisma.feedback.findUnique({
    where: { signalId_userId: { signalId, userId } },
  });

  if (existing) {
    throw new Error("You have already left feedback on this signal");
  }

  return prisma.feedback.create({
    data: { signalId, userId, comment: data.comment },
    include: { user: { select: { id: true, name: true } } },
  });
}

export async function updateFeedback(id: string, userId: string, comment: string) {
  const existing = await prisma.feedback.findFirst({
    where: { id, userId },
  });

  if (!existing) throw new Error("Feedback not found or unauthorized");

  return prisma.feedback.update({
    where: { id },
    data: { comment },
    include: { user: { select: { id: true, name: true } } },
  });
}

export async function deleteFeedback(id: string, userId: string, isAdmin: boolean) {
  const existing = await prisma.feedback.findUnique({ where: { id } });
  if (!existing) throw new Error("Feedback not found");
  if (!isAdmin && existing.userId !== userId) throw new Error("Unauthorized");

  await prisma.feedback.delete({ where: { id } });
}
