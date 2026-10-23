import { FunnelStage } from "@prisma/client";

/**
 * Master CRM 12 Funnel Stages Configuration
 */
export interface StageConfig {
  id: FunnelStage;
  label: string;
  order: number;
  isTerminal?: boolean;
  category: "INCOMING" | "ENGAGEMENT" | "PIPELINE" | "DECISION" | "CLOSED";
}

export const MASTER_STAGES: StageConfig[] = [
  { id: "NEW_LEAD", label: "New Lead", order: 1, category: "INCOMING" },
  { id: "CALLING_PENDING", label: "Calling Pending", order: 2, category: "INCOMING" },
  { id: "CONTACTED", label: "Contacted", order: 3, category: "ENGAGEMENT" },
  { id: "QUALIFIED_LEAD", label: "Qualified Lead", order: 4, category: "ENGAGEMENT" },
  { id: "HOT_LEAD", label: "Hot Lead", order: 5, category: "ENGAGEMENT" },
  { id: "PROJECT_DETAILS_SENT", label: "Project Details Sent", order: 6, category: "PIPELINE" },
  { id: "FOLLOW_UP_DUE", label: "Follow-up Due", order: 7, category: "PIPELINE" },
  { id: "VISIT_PLANNED", label: "Visit Planned", order: 8, category: "PIPELINE" },
  { id: "VISITED", label: "Visited", order: 9, category: "PIPELINE" },
  { id: "NEGOTIATION", label: "Negotiation", order: 10, category: "DECISION" },
  { id: "BOOKING_WON", label: "Booking Won", order: 11, category: "CLOSED", isTerminal: true },
  { id: "LOST_CLOSED", label: "Lost / Closed", order: 12, category: "CLOSED", isTerminal: true },
];

/**
 * Valid allowed forward and backward transitions between funnel stages.
 * Prevents impossible jumps (e.g. jumping directly from NEW_LEAD to BOOKING_WON without deal/booking workflow).
 */
export const ALLOWED_STAGE_TRANSITIONS: Record<FunnelStage, FunnelStage[]> = {
  NEW_LEAD: ["CALLING_PENDING", "CONTACTED", "LOST_CLOSED", "QUALIFIED_LEAD"],
  CALLING_PENDING: ["CONTACTED", "FOLLOW_UP_DUE", "LOST_CLOSED", "QUALIFIED_LEAD"],
  CONTACTED: ["QUALIFIED_LEAD", "HOT_LEAD", "PROJECT_DETAILS_SENT", "FOLLOW_UP_DUE", "VISIT_PLANNED", "LOST_CLOSED"],
  QUALIFIED_LEAD: ["HOT_LEAD", "PROJECT_DETAILS_SENT", "FOLLOW_UP_DUE", "VISIT_PLANNED", "LOST_CLOSED"],
  HOT_LEAD: ["PROJECT_DETAILS_SENT", "VISIT_PLANNED", "NEGOTIATION", "FOLLOW_UP_DUE", "LOST_CLOSED"],
  PROJECT_DETAILS_SENT: ["FOLLOW_UP_DUE", "VISIT_PLANNED", "HOT_LEAD", "NEGOTIATION", "LOST_CLOSED"],
  FOLLOW_UP_DUE: ["CONTACTED", "VISIT_PLANNED", "HOT_LEAD", "NEGOTIATION", "LOST_CLOSED"],
  VISIT_PLANNED: ["VISITED", "FOLLOW_UP_DUE", "LOST_CLOSED"],
  VISITED: ["NEGOTIATION", "HOT_LEAD", "FOLLOW_UP_DUE", "VISIT_PLANNED", "LOST_CLOSED"],
  NEGOTIATION: ["BOOKING_WON", "FOLLOW_UP_DUE", "LOST_CLOSED", "VISITED"],
  BOOKING_WON: [], // Terminal stage: require admin reopening permission
  LOST_CLOSED: ["NEW_LEAD", "CALLING_PENDING"], // Only allowed when reopened with reason

  // Legacy mappings
  QUALIFICATION: ["CONTACTED", "QUALIFIED_LEAD", "LOST_CLOSED"],
  SITE_VISIT_SCHEDULED: ["VISIT_PLANNED", "VISITED", "LOST_CLOSED"],
  SITE_VISIT_COMPLETED: ["VISITED", "NEGOTIATION", "LOST_CLOSED"],
  FOLLOW_UP_NEGOTIATION: ["FOLLOW_UP_DUE", "NEGOTIATION", "LOST_CLOSED"],
  BOOKED: ["BOOKING_WON"],
  CLOSED_WON: ["BOOKING_WON"],
  CLOSED_LOST: ["LOST_CLOSED"],
};

/**
 * Validates whether a proposed stage transition is permitted by business rules
 */
export function isValidStageTransition(
  currentStage: FunnelStage,
  targetStage: FunnelStage,
  isAdmin: boolean = false
): { valid: boolean; error?: string } {
  if (currentStage === targetStage) {
    return { valid: true };
  }

  // BOOKING_WON constraint: cannot jump to BOOKING_WON without valid booking workflow (Phase 6)
  if (targetStage === "BOOKING_WON" && currentStage !== "NEGOTIATION" && !isAdmin) {
    return {
      valid: false,
      error: "Leads can only transition to 'Booking Won' through an active deal negotiation with a recorded booking token.",
    };
  }

  // Terminal reopening restriction: reopening a closed/lost lead requires admin approval
  if (
    (currentStage === "BOOKING_WON" || currentStage === "LOST_CLOSED" || currentStage === "CLOSED_WON" || currentStage === "CLOSED_LOST") &&
    !isAdmin
  ) {
    return {
      valid: false,
      error: "Only agency administrators can reopen a terminal closed or lost lead.",
    };
  }

  const allowed = ALLOWED_STAGE_TRANSITIONS[currentStage] || [];
  if (!allowed.includes(targetStage) && !isAdmin) {
    return {
      valid: false,
      error: `Invalid transition from stage '${currentStage.replace(/_/g, " ")}' to '${targetStage.replace(/_/g, " ")}'.`,
    };
  }

  return { valid: true };
}
