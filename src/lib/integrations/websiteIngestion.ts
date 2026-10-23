import { prisma } from "@/lib/prisma";
import { LeadSource, PropertyType, FunnelStage } from "@prisma/client";
import {
  normalizePhone,
  normalizeEmail,
  isValidPhone,
  isValidEmail,
  parseBudgetValue,
} from "@/lib/leadImport/normalize";
import { getEligibleStaff } from "@/lib/leadImport/assignment";
import { logActivity } from "@/lib/activity";

export interface WebsiteLeadPayload {
  name: string;
  phone: string;
  email?: string | null;
  requirement?: string | null; // Buy, Rent, Investment, Other
  interestedType?: string | null; // FLAT, LAND, BUILDING, RENTAL_PROPERTY
  budgetMin?: number | string | null;
  budgetMax?: number | string | null;
  preferredLocation?: string | null;
  preferredConfig?: string | null; // 2BHK, 3BHK, Villa, etc.
  notes?: string | null;
  projectId?: string | null;
  projectCode?: string | null;
  projectName?: string | null;
  sourceDetail?: string | null;
  campaignName?: string | null;
  externalLeadId?: string | null;
  submissionId?: string | null; // Idempotency key from client form
}

export interface IngestionResult {
  outcome: "CREATED" | "LINKED_EXISTING" | "DNC_REJECTED" | "DUPLICATE_IDEMPOTENT";
  leadId?: string;
  contactId?: string;
  isExistingContact?: boolean;
  assignedToId?: string | null;
  assignedToName?: string | null;
  message: string;
}

export interface InboundLeadIngestionOptions {
  source?: LeadSource;
  sourceDetail?: string;
  defaultProjectId?: string | null;
}

/**
 * Validates, normalizes, and safely processes an inbound lead submission (Website Form or Meta Lead Ads).
 * Enforces transaction safety, advisory locking on normalized phone to prevent race conditions,
 * checks DNC rules, preserves existing contact details & lead ownership on duplicates,
 * and attributes active project interest.
 */
export async function processWebsiteLeadIngestion(
  accountId: string,
  rawPayload: Record<string, any>,
  accountDefaultProjectIdOrOptions?: string | null | InboundLeadIngestionOptions
): Promise<IngestionResult> {
  let accountDefaultProjectId: string | null = null;
  let customSource: LeadSource = LeadSource.WEBSITE;
  let customSourceDetail: string | null = null;

  if (accountDefaultProjectIdOrOptions && typeof accountDefaultProjectIdOrOptions === "object") {
    accountDefaultProjectId = accountDefaultProjectIdOrOptions.defaultProjectId || null;
    if (accountDefaultProjectIdOrOptions.source) {
      customSource = accountDefaultProjectIdOrOptions.source;
    }
    if (accountDefaultProjectIdOrOptions.sourceDetail) {
      customSourceDetail = accountDefaultProjectIdOrOptions.sourceDetail;
    }
  } else if (typeof accountDefaultProjectIdOrOptions === "string") {
    accountDefaultProjectId = accountDefaultProjectIdOrOptions;
  }

  // 1. Strict server-side validation of required contact fields
  const rawName = String(rawPayload.name || "").trim();
  const rawPhone = String(rawPayload.phone || "").trim();
  const rawEmail = rawPayload.email ? String(rawPayload.email).trim() : null;


  if (!rawName) {
    throw new Error("Validation failed: 'name' is required.");
  }
  if (!rawPhone || !isValidPhone(rawPhone)) {
    throw new Error(`Validation failed: Invalid or missing phone number '${rawPhone}'.`);
  }
  if (rawEmail && !isValidEmail(rawEmail)) {
    throw new Error(`Validation failed: Invalid email format '${rawEmail}'.`);
  }

  const normalizedPhone = normalizePhone(rawPhone);
  const normalizedEmail = rawEmail ? normalizeEmail(rawEmail) : null;

  // 2. Normalize and sanitize lead requirements
  const requirement = rawPayload.requirement ? String(rawPayload.requirement).trim().slice(0, 50) : "Buy";
  
  // Validate property type enum if supplied
  let interestedType: PropertyType | null = null;
  if (rawPayload.interestedType) {
    const candidateType = String(rawPayload.interestedType).trim().toUpperCase();
    if (Object.values(PropertyType).includes(candidateType as PropertyType)) {
      interestedType = candidateType as PropertyType;
    }
  }

  const budgetMin = parseBudgetValue(rawPayload.budgetMin);
  const budgetMax = parseBudgetValue(rawPayload.budgetMax);
  const preferredLocation = rawPayload.preferredLocation ? String(rawPayload.preferredLocation).trim().slice(0, 100) : null;
  const preferredConfig = rawPayload.preferredConfig ? String(rawPayload.preferredConfig).trim().slice(0, 50) : null;
  const rawNotes = rawPayload.notes ? String(rawPayload.notes).trim().slice(0, 1000) : null;
  const campaignName = rawPayload.campaignName ? String(rawPayload.campaignName).trim().slice(0, 100) : null;
  const externalLeadId = rawPayload.externalLeadId ? String(rawPayload.externalLeadId).trim().slice(0, 100) : null;
  const sourceDetail = rawPayload.sourceDetail
    ? String(rawPayload.sourceDetail).trim().slice(0, 100)
    : customSourceDetail || (customSource === LeadSource.META_ADS ? "Meta Lead Ads" : "Website Lead Form");


  // 3. Resolve Project Attribution
  // Priority: 1. Explicit payload.projectId, 2. projectCode/projectName, 3. account default projectId
  let targetProjectId: string | null = null;
  const candidateProjectId = rawPayload.projectId?.trim() || accountDefaultProjectId?.trim();

  if (candidateProjectId) {
    const project = await prisma.project.findFirst({
      where: { id: candidateProjectId, status: "ACTIVE" },
      select: { id: true, name: true },
    });
    if (!project) {
      throw new Error(`Validation failed: Specified project '${candidateProjectId}' does not exist or is not active.`);
    }
    targetProjectId = project.id;
  } else if (rawPayload.projectCode || rawPayload.projectName) {
    const project = await prisma.project.findFirst({
      where: {
        status: "ACTIVE",
        OR: [
          ...(rawPayload.projectCode ? [{ code: String(rawPayload.projectCode).trim() }] : []),
          ...(rawPayload.projectName ? [{ name: { contains: String(rawPayload.projectName).trim(), mode: "insensitive" as const } }] : []),
        ],
      },
      select: { id: true, name: true },
    });
    if (project) {
      targetProjectId = project.id;
    }
  }

  // 4. Concurrency-Safe Transaction with PostgreSQL Advisory Lock on Phone
  // This guarantees that concurrent webhooks or rapid form submissions for the same
  // phone number will queue and execute sequentially without creating duplicate contacts or split leads.
  return await prisma.$transaction(async (tx) => {
    const lockKey = `lead_ingest:${normalizedPhone}`;
    await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${lockKey}))`;

    // 4.1 Lookup existing contact by normalized phone or alternatePhone
    const existingContact = await tx.contact.findFirst({
      where: {
        OR: [
          { phone: normalizedPhone },
          { alternatePhone: normalizedPhone },
        ],
      },
      include: {
        leads: {
          orderBy: { updatedAt: "desc" },
          take: 1,
          select: {
            id: true,
            stage: true,
            assignedToId: true,
            notes: true,
            assignedTo: { select: { id: true, name: true } },
          },
        },
      },
    });

    // 4.2 Strict Do Not Call (DNC) Protection
    if (existingContact?.doNotCall) {
      // DNC contacts must never be assigned or contacted. Record audit activity.
      await logActivity({
        userId: null,
        action: "LEAD_INGEST_DNC_REJECTED",
        entityType: "Contact",
        entityId: existingContact.id,
        description: `Rejected inbound website submission for DNC contact ${existingContact.name} (${normalizedPhone}).`,
      });

      return {
        outcome: "DNC_REJECTED",
        contactId: existingContact.id,
        isExistingContact: true,
        message: "Contact is marked Do Not Call. Inbound lead was logged but rejected for outreach.",
      };
    }

    // 4.3 Handle Duplicate / Existing Contact Match
    if (existingContact) {
      const activeLead = existingContact.leads[0];

      if (activeLead) {
        // NON-DESTRUCTIVE UPDATE:
        // Strictly preserve existing ownership, funnel stage, and existing notes.
        // Append new website inquiry notes with timestamp.
        const timestampStr = new Date().toISOString().split("T")[0];
        const newNoteEntry = `[Website Ingestion ${timestampStr}]: Re-inquiry received from website form.${
          rawNotes ? ` Customer note: "${rawNotes}"` : ""
        }${targetProjectId ? ` Interested in project ID: ${targetProjectId}` : ""}`;

        const updatedNotes = activeLead.notes
          ? `${activeLead.notes}\n${newNoteEntry}`
          : newNoteEntry;

        await tx.lead.update({
          where: { id: activeLead.id },
          data: {
            notes: updatedNotes,
            lastContactDate: new Date(),
            updatedAt: new Date(),
            ...(budgetMin ? { budgetMin } : {}),
            ...(budgetMax ? { budgetMax } : {}),
            ...(preferredLocation ? { preferredLocation } : {}),
            ...(preferredConfig ? { preferredConfig } : {}),
          },
        });

        // Link project interest if not already linked
        if (targetProjectId) {
          const existingInterest = await tx.leadProjectInterest.findFirst({
            where: { leadId: activeLead.id, projectId: targetProjectId },
          });
          if (!existingInterest) {
            await tx.leadProjectInterest.create({
              data: { leadId: activeLead.id, projectId: targetProjectId },
            });
          }
        }

        // Record activity log
        await tx.activity.create({
          data: {
            leadId: activeLead.id,
            type: "NOTE_ADDED",
            description: `Website re-inquiry recorded for existing lead (${sourceDetail})`,
          },
        });

        return {
          outcome: "LINKED_EXISTING",
          leadId: activeLead.id,
          contactId: existingContact.id,
          isExistingContact: true,
          assignedToId: activeLead.assignedToId,
          assignedToName: activeLead.assignedTo?.name || null,
          message: `Linked submission to existing lead ${activeLead.id} without modifying ownership or stage.`,
        };
      }
    }

    // 4.4 Fresh Contact Creation or Unlinked Contact
    let contactId: string;
    let contactAssignedToId: string | null = null;

    if (existingContact) {
      contactId = existingContact.id;
      contactAssignedToId = existingContact.assignedToId;
    } else {
      // Create new contact
      const newContact = await tx.contact.create({
        data: {
          name: rawName,
          phone: normalizedPhone,
          email: normalizedEmail,
          type: "BUYER",
          createdById: null,
        },
      });
      contactId = newContact.id;
    }

    // 4.5 Lead Assignment Determination
    // Determine eligible active staff member
    let assignedStaffId: string | null = null;
    let assignedStaffName: string | null = null;

    if (contactAssignedToId) {
      const assignedUser = await tx.user.findUnique({
        where: { id: contactAssignedToId },
        select: { id: true, name: true, status: true },
      });
      if (assignedUser && assignedUser.status === "ACTIVE") {
        assignedStaffId = assignedUser.id;
        assignedStaffName = assignedUser.name;
      }
    }

    if (!assignedStaffId) {
      // Deterministic round-robin / lowest active load assignment
      const eligibleStaff = await getEligibleStaff();
      for (const candidate of eligibleStaff) {
        // Confirm user actually exists in DB to prevent foreign key errors if users were deleted concurrently
        const existsInTx = await tx.user.findUnique({
          where: { id: candidate.id },
          select: { id: true, name: true, status: true },
        });
        if (existsInTx && existsInTx.status === "ACTIVE") {
          assignedStaffId = existsInTx.id;
          assignedStaffName = existsInTx.name;
          break;
        }
      }
    }

    // Final safety check: if assignedStaffId is set, ensure it exists in tx.user
    if (assignedStaffId) {
      const finalCheck = await tx.user.findUnique({
        where: { id: assignedStaffId },
        select: { id: true },
      });
      if (!finalCheck) {
        assignedStaffId = null;
        assignedStaffName = null;
      }
    }

    // 4.6 Create New Lead Record
    const newLead = await tx.lead.create({
      data: {
        contactId,
        source: customSource,

        sourceDetail,
        campaignName,
        externalLeadId,
        requirement,
        interestedType,
        budgetMin,
        budgetMax,
        preferredLocation,
        preferredConfig,
        notes: rawNotes,
        assignedToId: assignedStaffId,
        stage: FunnelStage.NEW_LEAD,
        qualificationStatus: "UNQUALIFIED",
      },
    });

    // 4.7 Record Initial Stage History
    await tx.leadStageHistory.create({
      data: {
        leadId: newLead.id,
        fromStage: null,
        toStage: FunnelStage.NEW_LEAD,
        reason: `Inbound ${customSource === LeadSource.META_ADS ? "Meta Lead Ads" : "website form"} submission (${sourceDetail})`,
        changedById: null,
      },
    });

    // 4.8 Record Lead Assignment History if assigned
    if (assignedStaffId) {
      await tx.leadAssignmentHistory.create({
        data: {
          leadId: newLead.id,
          assignedFromId: null,
          assignedToId: assignedStaffId,
          assignedById: null,
          reason: `Automated ${customSource === LeadSource.META_ADS ? "Meta Lead Ads" : "website form"} lead assignment`,
        },
      });
    }

    // 4.9 Link Project Interest
    if (targetProjectId) {
      await tx.leadProjectInterest.create({
        data: {
          leadId: newLead.id,
          projectId: targetProjectId,
        },
      });
    }

    // 4.10 Record Activity
    await tx.activity.create({
      data: {
        leadId: newLead.id,
        userId: assignedStaffId,
        type: "LEAD_CREATED",
        description: `Lead registered via ${customSource === LeadSource.META_ADS ? "Meta Lead Ads" : "Website Form"} (${sourceDetail})${
          assignedStaffName ? `. Auto-assigned to ${assignedStaffName}` : ""
        }`,
      },
    });


    return {
      outcome: "CREATED",
      leadId: newLead.id,
      contactId,
      isExistingContact: Boolean(existingContact),
      assignedToId: assignedStaffId,
      assignedToName: assignedStaffName,
      message: "Lead created and assigned successfully.",
    };
  });
}
