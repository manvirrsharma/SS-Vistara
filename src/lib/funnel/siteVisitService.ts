import { prisma } from "@/lib/prisma";
import { SiteVisitStatus, SiteVisit } from "@prisma/client";

export interface ScheduleSiteVisitInput {
  leadId: string;
  propertyId: string;
  staffId: string;
  createdById: string;
  scheduledDate: Date | string;
  meetingPoint?: string | null;
  notes?: string | null;
  nextAction?: string | null;
}

export interface UpdateSiteVisitOutcomeInput {
  visitId: string;
  actorId: string;
  status: SiteVisitStatus;
  buyerFeedback?: string | null;
  objections?: string | null;
  budgetMatch?: string | null;
  likesDislikes?: string | null;
  nextAction?: string | null;
  notes?: string | null;
  // Optional subsequent follow-up
  nextFollowUpDate?: Date | string | null;
  nextFollowUpAction?: string | null;
  nextFollowUpDesc?: string | null;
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
 * Schedule a site visit with transaction-safe validation and lead stage progression.
 *
 * Concurrency Safety:
 * Uses PostgreSQL transaction advisory lock on the lead to prevent concurrent duplicate active site visits.
 * If an active pending visit for the same lead and property exists at a future date, rejects or updates.
 */
export async function scheduleSiteVisit(
  input: ScheduleSiteVisitInput
): Promise<SiteVisit> {
  const parsedDate = new Date(input.scheduledDate);
  if (isNaN(parsedDate.getTime())) {
    throw new Error("Invalid scheduled date for site visit.");
  }

  // Prevent scheduling in the past
  const now = new Date();
  if (parsedDate < new Date(now.getTime() - 15 * 60000)) { // allow 15m leeway
    throw new Error("Cannot schedule a new site visit in the past.");
  }

  return await prisma.$transaction(async (tx) => {
    // 1. Transaction-scoped advisory lock keyed on lead
    const lockKey = hashStringToLockId(`sitevisit_lead_${input.leadId}`);
    await tx.$executeRaw`SELECT pg_advisory_xact_lock(${lockKey})`;

    // 2. Validate lead existence and contact
    const lead = await tx.lead.findUnique({
      where: { id: input.leadId },
      include: { contact: true },
    });
    if (!lead) {
      throw new Error("Lead not found.");
    }

    // 3. Validate property existence
    const property = await tx.property.findUnique({
      where: { id: input.propertyId },
      include: { project: true },
    });
    if (!property) {
      throw new Error("Property not found.");
    }

    // 4. Duplicate active visit prevention:
    // Check if there is already an active (SCHEDULED or PLANNED or CONFIRMED) visit for this lead and property
    const existingActive = await tx.siteVisit.findFirst({
      where: {
        leadId: input.leadId,
        propertyId: input.propertyId,
        status: { in: [SiteVisitStatus.SCHEDULED, SiteVisitStatus.PLANNED, SiteVisitStatus.CONFIRMED] },
      },
    });

    if (existingActive) {
      throw new Error(
        `DUPLICATE_VISIT: An active site visit is already scheduled for ${property.name} on ${existingActive.scheduledDate.toLocaleDateString()}. Reschedule or cancel the existing visit instead.`
      );
    }

    // 5. Create SiteVisit record
    const siteVisit = await tx.siteVisit.create({
      data: {
        leadId: input.leadId,
        propertyId: input.propertyId,
        staffId: input.staffId,
        scheduledDate: parsedDate,
        status: SiteVisitStatus.SCHEDULED,
        meetingPoint: input.meetingPoint || null,
        notes: input.notes || null,
        nextAction: input.nextAction || null,
      },
    });

    // 6. Ensure property is registered in lead's propertyInterests
    await tx.leadPropertyInterest.upsert({
      where: {
        leadId_propertyId: {
          leadId: input.leadId,
          propertyId: input.propertyId,
        },
      },
      update: {},
      create: {
        leadId: input.leadId,
        propertyId: input.propertyId,
      },
    });

    // If property belongs to a project, also register projectInterest
    if (property.projectId) {
      await tx.leadProjectInterest.upsert({
        where: {
          leadId_projectId: {
            leadId: input.leadId,
            projectId: property.projectId,
          },
        },
        update: {},
        create: {
          leadId: input.leadId,
          projectId: property.projectId,
        },
      });
    }

    // 7. Progress lead funnel stage to VISIT_PLANNED if in earlier stage
    const earlierStages = [
      "NEW_LEAD",
      "CALLING_PENDING",
      "CONTACTED",
      "QUALIFIED_LEAD",
      "HOT_LEAD",
      "PROJECT_DETAILS_SENT",
      "FOLLOW_UP_DUE",
      // Legacy
      "QUALIFICATION",
      "SITE_VISIT_SCHEDULED",
    ];

    if (earlierStages.includes(lead.stage)) {
      await tx.lead.update({
        where: { id: lead.id },
        data: {
          stage: "VISIT_PLANNED",
          nextAction: `Site visit scheduled for ${property.name}`,
          updatedAt: new Date(),
        },
      });

      await tx.leadStageHistory.create({
        data: {
          leadId: lead.id,
          fromStage: lead.stage,
          toStage: "VISIT_PLANNED",
          reason: `Site visit scheduled for ${property.name}`,
          changedById: input.createdById,
        },
      });
    }

    // 8. Log Activity
    await tx.activity.create({
      data: {
        leadId: lead.id,
        propertyId: property.id,
        siteVisitId: siteVisit.id,
        userId: input.createdById,
        type: "SITE_VISIT_SCHEDULED",
        description: `Scheduled site visit to ${property.name} on ${parsedDate.toLocaleString()}`,
      },
    });

    return siteVisit;
  });
}

/**
 * Record site visit outcome (Completed, Customer No-Show, Rescheduled, Cancelled).
 */
export async function updateSiteVisitOutcome(
  input: UpdateSiteVisitOutcomeInput
): Promise<SiteVisit> {
  return await prisma.$transaction(async (tx) => {
    const existing = await tx.siteVisit.findUnique({
      where: { id: input.visitId },
      include: {
        lead: true,
        property: true,
      },
    });

    if (!existing) {
      throw new Error("Site visit not found.");
    }

    // Update visit
    const updated = await tx.siteVisit.update({
      where: { id: input.visitId },
      data: {
        status: input.status,
        buyerFeedback: input.buyerFeedback !== undefined ? input.buyerFeedback : existing.buyerFeedback,
        objections: input.objections !== undefined ? input.objections : existing.objections,
        budgetMatch: input.budgetMatch !== undefined ? input.budgetMatch : existing.budgetMatch,
        likesDislikes: input.likesDislikes !== undefined ? input.likesDislikes : existing.likesDislikes,
        nextAction: input.nextAction !== undefined ? input.nextAction : existing.nextAction,
        notes: input.notes !== undefined ? input.notes : existing.notes,
        updatedAt: new Date(),
      },
    });

    // If marked COMPLETED, advance lead stage to VISITED if currently VISIT_PLANNED
    if (input.status === SiteVisitStatus.COMPLETED) {
      const pendingVisitStages = ["VISIT_PLANNED", "SITE_VISIT_SCHEDULED", "CONTACTED", "QUALIFIED_LEAD", "HOT_LEAD"];
      if (pendingVisitStages.includes(existing.lead.stage)) {
        await tx.lead.update({
          where: { id: existing.leadId },
          data: {
            stage: "VISITED",
            nextAction: input.nextAction || "Post-visit follow-up / feedback review",
            updatedAt: new Date(),
          },
        });

        await tx.leadStageHistory.create({
          data: {
            leadId: existing.leadId,
            fromStage: existing.lead.stage,
            toStage: "VISITED",
            reason: `Site visit completed for ${existing.property.name}${input.buyerFeedback ? `: "${input.buyerFeedback}"` : ""}`,
            changedById: input.actorId,
          },
        });
      }

      await tx.activity.create({
        data: {
          leadId: existing.leadId,
          propertyId: existing.propertyId,
          siteVisitId: existing.id,
          userId: input.actorId,
          type: "SITE_VISIT_COMPLETED",
          description: `Completed site visit to ${existing.property.name}${input.buyerFeedback ? ` - Feedback: "${input.buyerFeedback}"` : ""}`,
        },
      });
    } else if (input.status === SiteVisitStatus.NO_SHOW) {
      await tx.activity.create({
        data: {
          leadId: existing.leadId,
          propertyId: existing.propertyId,
          siteVisitId: existing.id,
          userId: input.actorId,
          type: "OTHER",
          description: `Customer no-show for site visit to ${existing.property.name}${input.notes ? ` (Notes: ${input.notes})` : ""}`,
        },
      });
    } else if (input.status === SiteVisitStatus.CANCELLED) {
      await tx.activity.create({
        data: {
          leadId: existing.leadId,
          propertyId: existing.propertyId,
          siteVisitId: existing.id,
          userId: input.actorId,
          type: "OTHER",
          description: `Cancelled site visit to ${existing.property.name}${input.notes ? ` (Reason: ${input.notes})` : ""}`,
        },
      });
    }

    return updated;
  });
}
