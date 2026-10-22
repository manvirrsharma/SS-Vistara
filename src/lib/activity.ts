import { prisma } from "./prisma";

export async function logActivity({
  userId,
  action,
  entityType,
  entityId,
  description,
}: {
  userId?: string | null;
  action: string;
  entityType: string;
  entityId: string;
  description: string;
}) {
  try {
    return await prisma.activityLog.create({
      data: {
        userId: userId || null,
        action,
        entityType,
        entityId,
        description,
      },
    });
  } catch (error) {
    console.error("Failed to write activity log:", error);
    return null;
  }
}
