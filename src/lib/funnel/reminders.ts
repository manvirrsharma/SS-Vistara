import { prisma } from "@/lib/prisma";

export interface ReminderNotification {
  id: string;
  leadId: string | null;
  leadName?: string;
  buyerPhone?: string;
  assignedToId: string;
  dueDate: Date;
  actionType: string;
  description: string;
  isOverdue: boolean;
}

export interface ReminderProcessingResult {
  processedCount: number;
  dueCount: number;
  overdueCount: number;
  reminders: ReminderNotification[];
}

/**
 * Scans active database follow-ups, identifying due and overdue items for in-app reminders.
 * Avoids duplicate notifications by inspecting pending status and current timestamp window.
 */
export async function getActiveRemindersForStaff(
  staffId: string,
  isAdmin: boolean = false
): Promise<ReminderProcessingResult> {
  const now = new Date();
  const endOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59, 999);

  const where: any = {
    status: "PENDING",
    dueDate: { lte: endOfToday },
    lead: {
      contact: {
        doNotCall: false, // DNC compliance: never trigger active outbound reminders for DNC contacts
      },
    },
  };

  if (!isAdmin) {
    where.assignedToId = staffId;
  }

  const items = await prisma.followUp.findMany({
    where,
    orderBy: { dueDate: "asc" },
    include: {
      lead: {
        include: {
          contact: { select: { id: true, name: true, phone: true } },
        },
      },
      assignedTo: { select: { id: true, name: true } },
    },
  });

  const reminders: ReminderNotification[] = items.map((f) => ({
    id: f.id,
    leadId: f.leadId,
    leadName: f.lead?.contact.name || "Client",
    buyerPhone: f.lead?.contact.phone,
    assignedToId: f.assignedToId,
    dueDate: f.dueDate,
    actionType: f.actionType,
    description: f.description,
    isOverdue: f.dueDate < now,
  }));

  const overdueCount = reminders.filter((r) => r.isOverdue).length;
  const dueCount = reminders.length - overdueCount;

  return {
    processedCount: reminders.length,
    dueCount,
    overdueCount,
    reminders,
  };
}
