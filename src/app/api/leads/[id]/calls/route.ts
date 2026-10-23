import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/auth";
import { hasPermission, getResourceScope } from "@/lib/permissions";
import { CallOutcome, FunnelStage } from "@prisma/client";

export const dynamic = "force-dynamic";

// Valid Master CRM and legacy Call Outcomes
const VALID_CALL_OUTCOMES: string[] = [
  "POSITIVE_INTERESTED",
  "NOT_INTERESTED",
  "NOT_REACHABLE",
  "SWITCH_OFF",
  "BUSY",
  "OUT_OF_COVERAGE",
  "CALLBACK_REQUESTED",
  "WRONG_NUMBER",
  "REQUIREMENT_CLOSED",
  "DO_NOT_CALL",
  // Legacy values
  "ANSWERED",
  "NO_ANSWER",
  "OTHER",
];

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await requireAuth();

    // Check permission to log calls
    if (!hasPermission(user.role, "calls", "create")) {
      return NextResponse.json(
        { error: `FORBIDDEN: Role '${user.role}' lacks permission to log calls.` },
        { status: 403 }
      );
    }

    const { id: leadId } = await params;
    const body = await req.json();

    const {
      outcome,
      callTime,
      notes,
      interestLevel,
      nextAction,
      nextFollowUpDate,
      nextFollowUpAction,
      nextFollowUpDesc,
      // Qualification updates
      stage,
      qualificationStatus,
      budgetMin,
      budgetMax,
      preferredLocation,
      preferredConfig,
      requirement,
      paymentPreference,
      possessionPreference,
      buyingTimeline,
      purposeOfPurchase,
      customerRemarks,
      interestedProjectIds,
    } = body;

    // 1. Validate outcome
    if (!outcome || !VALID_CALL_OUTCOMES.includes(outcome)) {
      return NextResponse.json(
        { error: `Invalid call outcome '${outcome}'.` },
        { status: 400 }
      );
    }

    // 2. Query target lead and verify record scope
    const lead = await prisma.lead.findUnique({
      where: { id: leadId },
      include: { contact: true, followUps: { where: { status: "PENDING" } } },
    });

    if (!lead) {
      return NextResponse.json({ error: "Lead not found." }, { status: 404 });
    }

    const scope = getResourceScope(user.role, "leads", "view");
    if (scope === "ASSIGNED_ONLY" && lead.assignedToId !== user.id) {
      return NextResponse.json(
        { error: "FORBIDDEN: You cannot log calls for leads assigned to another staff member." },
        { status: 403 }
      );
    }

    // 3. Callback validation: if outcome is CALLBACK_REQUESTED, require due date and action
    if (outcome === "CALLBACK_REQUESTED" && !nextFollowUpDate) {
      return NextResponse.json(
        { error: "A follow-up callback due date is required when outcome is CALLBACK REQUESTED." },
        { status: 400 }
      );
    }

    // 4. Execute call logging, qualification update, DNC enforcement, and follow-up inside atomic transaction
    const result = await prisma.$transaction(async (tx) => {
      // 4.1 Record CallLog
      const callLog = await tx.callLog.create({
        data: {
          leadId,
          staffId: user.id,
          callTime: callTime ? new Date(callTime) : new Date(),
          outcome: outcome as CallOutcome,
          notes: notes || null,
          interestLevel: interestLevel || null,
          nextAction: nextAction || null,
          nextFollowUp: nextFollowUpDate ? new Date(nextFollowUpDate) : null,
        },
      });

      // 4.2 If outcome is DO_NOT_CALL, strictly enforce DNC on contact and update lead stage
      if (outcome === "DO_NOT_CALL") {
        await tx.contact.update({
          where: { id: lead.contactId },
          data: { doNotCall: true },
        });

        // Cancel any pending follow-ups so this contact never enters an outbound queue
        await tx.followUp.updateMany({
          where: { leadId, status: "PENDING" },
          data: { status: "CANCELLED", outcomeNotes: "Cancelled due to customer DO NOT CALL request." },
        });

        // Set lead stage to LOST_CLOSED or CLOSED_LOST
        const newStage: FunnelStage = "LOST_CLOSED";
        await tx.lead.update({
          where: { id: leadId },
          data: {
            stage: newStage,
            lostReason: "Customer requested DO NOT CALL",
            lastContactDate: new Date(),
            nextAction: null,
            nextFollowUpDate: null,
          },
        });

        await tx.leadStageHistory.create({
          data: {
            leadId,
            fromStage: lead.stage,
            toStage: newStage,
            reason: "Lead marked DO NOT CALL during call session",
            changedById: user.id,
          },
        });
      } else {
        // Normal outcome: handle stage transition if requested and valid
        let targetStage = lead.stage;
        let stageChanged = false;

        if (stage && stage !== lead.stage) {
          // Allow valid calling/qualification stage transitions:
          // CALLING_PENDING -> CONTACTED / QUALIFIED_LEAD / HOT_LEAD / LOST_CLOSED
          targetStage = stage as FunnelStage;
          stageChanged = true;

          await tx.leadStageHistory.create({
            data: {
              leadId,
              fromStage: lead.stage,
              toStage: targetStage,
              reason: `Call outcome: ${outcome.replace("_", " ")}${notes ? ` (${notes})` : ""}`,
              changedById: user.id,
            },
          });
        } else if (lead.stage === "NEW_LEAD" || lead.stage === "CALLING_PENDING") {
          // Automatically advance from new/pending to CONTACTED if answered/interested
          if (outcome === "POSITIVE_INTERESTED" || outcome === "ANSWERED") {
            targetStage = "CONTACTED";
            stageChanged = true;
            await tx.leadStageHistory.create({
              data: {
                leadId,
                fromStage: lead.stage,
                toStage: targetStage,
                reason: "Lead contacted via calling workspace",
                changedById: user.id,
              },
            });
          }
        }

        // 4.3 Update Lead details & qualification fields
        await tx.lead.update({
          where: { id: leadId },
          data: {
            stage: targetStage,
            lastContactDate: new Date(),
            nextAction: nextAction || (nextFollowUpDate ? "Follow-up Callback" : lead.nextAction),
            nextFollowUpDate: nextFollowUpDate ? new Date(nextFollowUpDate) : lead.nextFollowUpDate,
            qualificationStatus: qualificationStatus || (outcome === "POSITIVE_INTERESTED" ? "QUALIFIED" : lead.qualificationStatus),
            ...(budgetMin !== undefined ? { budgetMin: budgetMin ? parseFloat(budgetMin) : null } : {}),
            ...(budgetMax !== undefined ? { budgetMax: budgetMax ? parseFloat(budgetMax) : null } : {}),
            ...(preferredLocation !== undefined ? { preferredLocation: preferredLocation || null } : {}),
            ...(preferredConfig !== undefined ? { preferredConfig: preferredConfig || null } : {}),
            ...(requirement !== undefined ? { requirement: requirement || null } : {}),
            ...(paymentPreference !== undefined ? { paymentPreference: paymentPreference || null } : {}),
            ...(possessionPreference !== undefined ? { possessionPreference: possessionPreference || null } : {}),
            ...(buyingTimeline !== undefined ? { buyingTimeline: buyingTimeline || null } : {}),
            ...(purposeOfPurchase !== undefined ? { purposeOfPurchase: purposeOfPurchase || null } : {}),
            ...(customerRemarks !== undefined ? { customerRemarks: customerRemarks || null } : {}),
            ...(notes ? { notes: lead.notes ? `${lead.notes}\n[Call ${new Date().toISOString().split("T")[0]}]: ${notes}` : notes } : {}),
          },
        });

        // 4.4 Update project interests if provided
        if (interestedProjectIds && Array.isArray(interestedProjectIds)) {
          for (const projId of interestedProjectIds) {
            await tx.leadProjectInterest.upsert({
              where: { leadId_projectId: { leadId, projectId: projId } },
              create: { leadId, projectId: projId },
              update: {},
            });
          }
        }
      }

      // 4.5 Manage Callback / Follow-Up Task
      if (nextFollowUpDate && outcome !== "DO_NOT_CALL") {
        const dueDate = new Date(nextFollowUpDate);
        const actionType = nextFollowUpAction || "CALL";
        const desc = nextFollowUpDesc || `Follow-up call with ${lead.contact.name} (${outcome.replace("_", " ")})`;

        // Check if an active pending callback already exists to avoid accidental duplicates
        const existingPending = await tx.followUp.findFirst({
          where: {
            leadId,
            status: "PENDING",
            actionType: "CALL",
          },
        });

        if (existingPending) {
          // Update the existing callback with new due date and description
          await tx.followUp.update({
            where: { id: existingPending.id },
            data: {
              dueDate,
              description: desc,
              assignedToId: user.id,
              updatedAt: new Date(),
            },
          });
        } else {
          // Create fresh follow-up record
          await tx.followUp.create({
            data: {
              leadId,
              assignedToId: user.id,
              createdById: user.id,
              dueDate,
              actionType,
              description: desc,
              status: "PENDING",
            },
          });
        }
      }

      // 4.6 Activity Record
      await tx.activity.create({
        data: {
          leadId,
          userId: user.id,
          type: "CALL_LOGGED",
          description: `Logged call: ${outcome.replace("_", " ")}${notes ? ` - "${notes}"` : ""}`,
        },
      });

      return callLog;
    });

    return NextResponse.json({ success: true, callLog: result });
  } catch (error: any) {
    console.error("Call logging error:", error);
    return NextResponse.json(
      { error: error.message || "Failed to log call." },
      { status: error.message?.startsWith("FORBIDDEN") ? 403 : 500 }
    );
  }
}
