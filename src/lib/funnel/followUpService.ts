import { prisma } from "@/lib/prisma";
import { FollowUpActionType, FollowUpStatus, FollowUp } from "@prisma/client";

export interface ScheduleFollowUpInput {
  leadId?: string | null;
  assignedToId: string;
  createdById: string;
  dueDate: Date | string;
  actionType?: FollowUpActionType;
  description: string;
}

export interface ScheduleFollowUpResult {
  followUp: FollowUp;
  wasMerged: boolean;
}

/**
 * Computes a signed 32-bit integer hash from a string ID for PostgreSQL advisory lock.
 * pg_advisory_xact_lock(bigint) or pg_advisory_xact_lock(int) accepts integer identifiers.
 */
function hashStringToLockId(str: string): number {
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    hash = (hash << 5) - hash + str.charCodeAt(i);
    hash |= 0; // Convert to 32bit integer
  }
  return hash;
}

/**
 * Transaction-safe follow-up scheduler and deduplicator.
 *
 * Concurrency Safety:
 * Uses PostgreSQL transaction-scoped advisory locks (`pg_advisory_xact_lock`) keyed deterministically
 * by the leadId. Because it is transaction-scoped, the lock is acquired immediately when the transaction
 * starts, serializing concurrent requests targeting the same lead on the same connection, and is released
 * automatically when the transaction completes or rolls back.
 *
 * DNC Enforcement:
 * If the actionType is 'CALL', checks if the contact has `doNotCall: true`.
 * If so, throws an error blocking outbound CALL creation while allowing other non-call activities.
 */
export async function scheduleOrMergeFollowUp(
  input: ScheduleFollowUpInput
): Promise<ScheduleFollowUpResult> {
  const parsedDueDate = new Date(input.dueDate);
  if (isNaN(parsedDueDate.getTime())) {
    throw new Error("Invalid due date provided for follow-up.");
  }

  const actionType = input.actionType || FollowUpActionType.CALL;

  return await prisma.$transaction(async (tx) => {
    // 1. If leadId is present, acquire a PostgreSQL transaction-level advisory lock
    if (input.leadId) {
      const lockKey = hashStringToLockId(`followup_lead_${input.leadId}`);
      // Advisory xact lock automatically releases on commit or rollback
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(${lockKey})`;

      // 2. Fetch lead and contact to verify existence and DNC status
      const lead = await tx.lead.findUnique({
        where: { id: input.leadId },
        include: { contact: true },
      });

      if (!lead) {
        throw new Error("Lead not found.");
      }

      // 3. Strict DNC Enforcement: If contact is DNC, outbound CALL actions are rejected
      if (actionType === FollowUpActionType.CALL && lead.contact.doNotCall) {
        throw new Error(
          "DNC_RESTRICTION: This contact is marked as 'Do Not Call'. Scheduling outbound call tasks is prohibited."
        );
      }

      // 4. Concurrency-safe deduplication for CALL actions:
      // Check if an active PENDING call already exists under lock protection
      if (actionType === FollowUpActionType.CALL) {
        const existingPending = await tx.followUp.findFirst({
          where: {
            leadId: input.leadId,
            status: FollowUpStatus.PENDING,
            actionType: FollowUpActionType.CALL,
          },
        });

        if (existingPending) {
          const updated = await tx.followUp.update({
            where: { id: existingPending.id },
            data: {
              dueDate: parsedDueDate,
              description: input.description,
              assignedToId: input.assignedToId || existingPending.assignedToId,
              updatedAt: new Date(),
            },
          });

          await tx.activity.create({
            data: {
              leadId: input.leadId,
              userId: input.createdById,
              type: "FOLLOW_UP_CREATED",
              description: `Merged/rescheduled pending call follow-up for ${parsedDueDate.toLocaleDateString()}: "${input.description}"`,
            },
          });

          return { followUp: updated, wasMerged: true };
        }
      }
    }

    // 5. Create new follow-up
    const followUp = await tx.followUp.create({
      data: {
        leadId: input.leadId || null,
        assignedToId: input.assignedToId,
        createdById: input.createdById,
        dueDate: parsedDueDate,
        actionType,
        description: input.description,
        status: FollowUpStatus.PENDING,
      },
    });

    if (input.leadId) {
      await tx.activity.create({
        data: {
          leadId: input.leadId,
          userId: input.createdById,
          type: "FOLLOW_UP_CREATED",
          description: `Scheduled ${followUp.actionType} follow-up for ${parsedDueDate.toLocaleDateString()}: "${input.description}"`,
        },
      });
    }

    return { followUp, wasMerged: false };
  });
}
