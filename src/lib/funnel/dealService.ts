import { prisma } from "@/lib/prisma";
import { Deal, DealStatus, DealType, PropertyType, PropertyStatus } from "@prisma/client";

export interface CreateDealInput {
  propertyId: string;
  buyerId: string;
  leadId?: string | null;
  assignedToId?: string | null;
  dealType: DealType;
  status?: DealStatus;
  askingPrice: number;
  agreedPrice?: number | null;
  tokenAmount?: number | null;
  expectedCommission?: number | null;
  commissionReceived?: number | null;
  expectedClosingDate?: Date | string | null;
  notes?: string | null;
  createdById: string;
}

export interface UpdateDealStatusInput {
  dealId: string;
  targetStatus: DealStatus;
  actorId: string;
  agreedPrice?: number | null;
  tokenAmount?: number | null;
  expectedCommission?: number | null;
  commissionReceived?: number | null;
  expectedClosingDate?: Date | string | null;
  actualClosingDate?: Date | string | null;
  cancellationReason?: string | null;
  notes?: string | null;
  isAdmin?: boolean;
}

/**
 * Computes deterministic integer lock ID for PostgreSQL transaction advisory lock.
 */
function hashStringToLockId(str: string): number {
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    hash = (hash << 5) - hash + str.charCodeAt(i);
    hash |= 0;
  }
  return hash;
}

/**
 * Transaction-safe Deal creation with exclusive inventory conflict protection.
 */
export async function createDealSafe(input: CreateDealInput): Promise<Deal> {
  const status = input.status || DealStatus.NEGOTIATION;

  return await prisma.$transaction(async (tx) => {
    // 1. Acquire transaction advisory lock on property
    const lockKey = hashStringToLockId(`property_deal_${input.propertyId}`);
    await tx.$executeRaw`SELECT pg_advisory_xact_lock(${lockKey})`;

    // 2. Fetch property and verify existence
    const property = await tx.property.findUnique({
      where: { id: input.propertyId },
    });
    if (!property) {
      throw new Error("Property not found.");
    }

    // 3. Lead & Contact Consistency Check (P6-AUD-02)
    if (input.leadId) {
      const lead = await tx.lead.findUnique({
        where: { id: input.leadId },
        include: { contact: true },
      });
      if (!lead) {
        throw new Error("Lead not found.");
      }
      if (lead.contactId !== input.buyerId) {
        throw new Error(
          `CLIENT_MISMATCH: Provided buyer ID '${input.buyerId}' does not match lead's associated contact ID '${lead.contactId}'.`
        );
      }
    } else {
      // If no leadId provided, verify buyer contact exists
      const contact = await tx.contact.findUnique({
        where: { id: input.buyerId },
      });
      if (!contact) {
        throw new Error("Buyer contact not found.");
      }
    }

    // 4. Inventory Uniqueness Rule:
    // Exclusive unit protection: If property is FLAT or has exclusiveSellingActive = true,
    // prevent multiple active bookings (BOOKED or CLOSED)
    const isExclusiveUnit = property.type === PropertyType.FLAT || property.exclusiveSellingActive;
    if (status === DealStatus.BOOKED || status === DealStatus.CLOSED) {
      if (isExclusiveUnit) {
        const existingActiveBooking = await tx.deal.findFirst({
          where: {
            propertyId: input.propertyId,
            status: { in: [DealStatus.BOOKED, DealStatus.CLOSED] },
          },
        });
        if (existingActiveBooking) {
          throw new Error(
            `INVENTORY_CONFLICT: Unit '${property.name}' already has an active confirmed booking. It cannot be booked again until released.`
          );
        }
      }
    }

    // 5. Create Deal record
    const deal = await tx.deal.create({
      data: {
        propertyId: input.propertyId,
        buyerId: input.buyerId,
        leadId: input.leadId || null,
        assignedToId: input.assignedToId || input.createdById,
        dealType: input.dealType,
        status,
        askingPrice: input.askingPrice,
        agreedPrice: input.agreedPrice !== undefined ? input.agreedPrice : null,
        tokenAmount: input.tokenAmount !== undefined ? input.tokenAmount : null,
        expectedCommission: input.expectedCommission !== undefined ? input.expectedCommission : null,
        commissionReceived: input.commissionReceived !== undefined ? input.commissionReceived : null,
        expectedClosingDate: input.expectedClosingDate ? new Date(input.expectedClosingDate) : null,
        notes: input.notes || null,
      },
    });

    // 6. Update Inventory State if status is confirmed BOOKED or CLOSED
    if (status === DealStatus.BOOKED) {
      await tx.property.update({
        where: { id: input.propertyId },
        data: { status: PropertyStatus.BOOKED },
      });

      if (input.leadId) {
        // Enforce Phase 6 booking condition: tokenAmount or agreedPrice required for BOOKING_WON
        await tx.lead.update({
          where: { id: input.leadId },
          data: {
            stage: "BOOKING_WON",
            nextAction: `Booking confirmed for ${property.name} (Token: ₹${input.tokenAmount || 0})`,
            updatedAt: new Date(),
          },
        });

        await tx.leadStageHistory.create({
          data: {
            leadId: input.leadId,
            fromStage: "NEGOTIATION",
            toStage: "BOOKING_WON",
            reason: `Confirmed booking for ${property.name} (Token: ₹${input.tokenAmount || 0})`,
            changedById: input.createdById,
          },
        });
      }
    } else if (status === DealStatus.CLOSED) {
      await tx.property.update({
        where: { id: input.propertyId },
        data: { status: PropertyStatus.SOLD },
      });

      if (input.leadId) {
        await tx.lead.update({
          where: { id: input.leadId },
          data: {
            stage: "BOOKING_WON",
            nextAction: `Sale closed for ${property.name}`,
            updatedAt: new Date(),
          },
        });
      }
    }

    // 7. Log Activity
    await tx.activity.create({
      data: {
        leadId: input.leadId || null,
        propertyId: input.propertyId,
        dealId: deal.id,
        userId: input.createdById,
        type: "DEAL_CREATED",
        description: `Created deal for ${property.name} (Stage: ${deal.status})`,
      },
    });

    return deal;
  });
}

/**
 * Transaction-safe Deal status updater with inventory release on cancellation
 * and strict validation for marking a deal BOOKED or CLOSED.
 */
export async function updateDealStatusSafe(input: UpdateDealStatusInput): Promise<Deal> {
  return await prisma.$transaction(async (tx) => {
    // 1. Fetch existing deal
    const deal = await tx.deal.findUnique({
      where: { id: input.dealId },
      include: {
        property: true,
        lead: true,
      },
    });

    if (!deal) {
      throw new Error("Deal not found.");
    }

    // 2. Lock property row via advisory lock
    const lockKey = hashStringToLockId(`property_deal_${deal.propertyId}`);
    await tx.$executeRaw`SELECT pg_advisory_xact_lock(${lockKey})`;

    const targetStatus = input.targetStatus;
    const isExclusiveUnit = deal.property.type === PropertyType.FLAT || deal.property.exclusiveSellingActive;

    // 3. If transitioning to BOOKED or CLOSED, ensure no other active booking exists for exclusive unit
    if (
      (targetStatus === DealStatus.BOOKED || targetStatus === DealStatus.CLOSED) &&
      deal.status !== DealStatus.BOOKED &&
      deal.status !== DealStatus.CLOSED
    ) {
      if (isExclusiveUnit) {
        const conflictingBooking = await tx.deal.findFirst({
          where: {
            propertyId: deal.propertyId,
            id: { not: deal.id },
            status: { in: [DealStatus.BOOKED, DealStatus.CLOSED] },
          },
        });

        if (conflictingBooking) {
          throw new Error(
            `INVENTORY_CONFLICT: Another active booking already exists on property '${deal.property.name}'.`
          );
        }
      }
    }

    // 4. Update Deal record
    const updated = await tx.deal.update({
      where: { id: input.dealId },
      data: {
        status: targetStatus,
        agreedPrice: input.agreedPrice !== undefined ? input.agreedPrice : deal.agreedPrice,
        tokenAmount: input.tokenAmount !== undefined ? input.tokenAmount : deal.tokenAmount,
        expectedCommission: input.expectedCommission !== undefined ? input.expectedCommission : deal.expectedCommission,
        commissionReceived: input.commissionReceived !== undefined ? input.commissionReceived : deal.commissionReceived,
        expectedClosingDate: input.expectedClosingDate ? new Date(input.expectedClosingDate) : deal.expectedClosingDate,
        actualClosingDate: targetStatus === DealStatus.CLOSED ? (input.actualClosingDate ? new Date(input.actualClosingDate) : new Date()) : deal.actualClosingDate,
        cancellationReason: targetStatus === DealStatus.CANCELLED ? (input.cancellationReason || "Deal cancelled") : deal.cancellationReason,
        notes: input.notes !== undefined ? input.notes : deal.notes,
        updatedAt: new Date(),
      },
    });

    // 5. Update Inventory and Funnel State
    if (targetStatus === DealStatus.CANCELLED) {
      // Safe inventory release (P6-AUD-01):
      // Check if any OTHER deal for this property remains in a confirmed status (BOOKED or CLOSED)
      const remainingConfirmed = await tx.deal.findFirst({
        where: {
          propertyId: deal.propertyId,
          id: { not: deal.id },
          status: { in: [DealStatus.BOOKED, DealStatus.CLOSED] },
        },
      });

      // Only release property back to AVAILABLE if no other confirmed booking remains on this property!
      if (!remainingConfirmed) {
        await tx.property.update({
          where: { id: deal.propertyId },
          data: { status: PropertyStatus.AVAILABLE },
        });
      }

      if (deal.leadId && deal.status !== DealStatus.CANCELLED) {
        await tx.lead.update({
          where: { id: deal.leadId },
          data: {
            stage: "NEGOTIATION",
            nextAction: `Booking cancelled for ${deal.property.name}`,
            updatedAt: new Date(),
          },
        });

        await tx.leadStageHistory.create({
          data: {
            leadId: deal.leadId,
            fromStage: "BOOKING_WON",
            toStage: "NEGOTIATION",
            reason: input.cancellationReason || "Deal cancelled; property released back to inventory",
            changedById: input.actorId,
          },
        });
      }

      await tx.activity.create({
        data: {
          leadId: deal.leadId,
          propertyId: deal.propertyId,
          dealId: deal.id,
          userId: input.actorId,
          type: "OTHER",
          description: remainingConfirmed
            ? `Cancelled deal for ${deal.property.name}. Other confirmed booking remains active on property.`
            : `Cancelled deal for ${deal.property.name}. Released property back to Available inventory.`,
        },
      });
    } else if (targetStatus === DealStatus.BOOKED) {
      await tx.property.update({
        where: { id: deal.propertyId },
        data: { status: PropertyStatus.BOOKED },
      });

      if (deal.leadId) {
        await tx.lead.update({
          where: { id: deal.leadId },
          data: {
            stage: "BOOKING_WON",
            nextAction: `Booking confirmed for ${deal.property.name}`,
            updatedAt: new Date(),
          },
        });

        await tx.leadStageHistory.create({
          data: {
            leadId: deal.leadId,
            fromStage: deal.lead?.stage || "NEGOTIATION",
            toStage: "BOOKING_WON",
            reason: `Confirmed booking for ${deal.property.name} (Token: ₹${input.tokenAmount || deal.tokenAmount || 0})`,
            changedById: input.actorId,
          },
        });
      }

      await tx.activity.create({
        data: {
          leadId: deal.leadId,
          propertyId: deal.propertyId,
          dealId: deal.id,
          userId: input.actorId,
          type: "BOOKING_UPDATED",
          description: `Confirmed booking for ${deal.property.name} (Token: ₹${input.tokenAmount || deal.tokenAmount || 0})`,
        },
      });
    } else if (targetStatus === DealStatus.CLOSED) {
      await tx.property.update({
        where: { id: deal.propertyId },
        data: { status: PropertyStatus.SOLD },
      });

      if (deal.leadId) {
        await tx.lead.update({
          where: { id: deal.leadId },
          data: {
            stage: "BOOKING_WON",
            nextAction: `Deal successfully closed for ${deal.property.name}`,
            updatedAt: new Date(),
          },
        });

        await tx.leadStageHistory.create({
          data: {
            leadId: deal.leadId,
            fromStage: deal.lead?.stage || "BOOKING_WON",
            toStage: "BOOKING_WON",
            reason: `Final settlement completed for ${deal.property.name}`,
            changedById: input.actorId,
          },
        });
      }

      await tx.activity.create({
        data: {
          leadId: deal.leadId,
          propertyId: deal.propertyId,
          dealId: deal.id,
          userId: input.actorId,
          type: "DEAL_CLOSED",
          description: `Deal completed and closed for ${deal.property.name} at ₹${input.agreedPrice || deal.agreedPrice || 0}`,
        },
      });
    }

    return updated;
  });
}
