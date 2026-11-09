import { FunnelStage } from "@prisma/client";

/**
 * 12 Sales Funnel Steps Configuration
 * 1 New Lead
 * 2 Attempting Contact
 * 3 Contacted
 * 4 Qualified
 * 5 Sales Ready
 * 6 Visit Scheduled
 * 7 Visit Completed
 * 8 Negotiation
 * 9 Booking In Progress
 * 10 Booked
 * 11 Agreement & Collections
 * 12 Possession / Closed
 */
export interface StageConfig {
  id: FunnelStage;
  label: string;
  order: number;
  isTerminal?: boolean;
  category: "INCOMING" | "ENGAGEMENT" | "PIPELINE" | "DECISION" | "CLOSED";
}

export const MASTER_STAGES: StageConfig[] = [
  { id: "NEW_LEAD", label: "1. New Lead", order: 1, category: "INCOMING" },
  { id: "ATTEMPTING_CONTACT", label: "2. Attempting Contact", order: 2, category: "INCOMING" },
  { id: "CONTACTED", label: "3. Contacted", order: 3, category: "ENGAGEMENT" },
  { id: "QUALIFIED", label: "4. Qualified", order: 4, category: "ENGAGEMENT" },
  { id: "SALES_READY", label: "5. Sales Ready", order: 5, category: "ENGAGEMENT" },
  { id: "VISIT_SCHEDULED", label: "6. Visit Scheduled", order: 6, category: "PIPELINE" },
  { id: "VISIT_COMPLETED", label: "7. Visit Completed", order: 7, category: "PIPELINE" },
  { id: "NEGOTIATION", label: "8. Negotiation", order: 8, category: "DECISION" },
  { id: "BOOKING_IN_PROGRESS", label: "9. Booking In Progress", order: 9, category: "DECISION" },
  { id: "BOOKED", label: "10. Booked", order: 10, category: "CLOSED" },
  { id: "AGREEMENT_COLLECTIONS", label: "11. Agreement & Collections", order: 11, category: "CLOSED" },
  { id: "POSSESSION_CLOSED", label: "12. Possession / Closed", order: 12, category: "CLOSED", isTerminal: true },
];

/**
 * Valid allowed transitions between funnel stages.
 */
export const ALLOWED_STAGE_TRANSITIONS: Record<string, FunnelStage[]> = {
  NEW_LEAD: ["ATTEMPTING_CONTACT", "CONTACTED", "QUALIFIED", "POSSESSION_CLOSED"],
  ATTEMPTING_CONTACT: ["CONTACTED", "QUALIFIED", "POSSESSION_CLOSED"],
  CONTACTED: ["QUALIFIED", "SALES_READY", "VISIT_SCHEDULED", "POSSESSION_CLOSED"],
  QUALIFIED: ["SALES_READY", "VISIT_SCHEDULED", "NEGOTIATION", "POSSESSION_CLOSED"],
  SALES_READY: ["VISIT_SCHEDULED", "VISIT_COMPLETED", "NEGOTIATION", "POSSESSION_CLOSED"],
  VISIT_SCHEDULED: ["VISIT_COMPLETED", "NEGOTIATION", "SALES_READY", "POSSESSION_CLOSED"],
  VISIT_COMPLETED: ["NEGOTIATION", "BOOKING_IN_PROGRESS", "SALES_READY", "POSSESSION_CLOSED"],
  NEGOTIATION: ["BOOKING_IN_PROGRESS", "BOOKED", "VISIT_SCHEDULED", "POSSESSION_CLOSED"],
  BOOKING_IN_PROGRESS: ["BOOKED", "NEGOTIATION", "AGREEMENT_COLLECTIONS", "POSSESSION_CLOSED"],
  BOOKED: ["AGREEMENT_COLLECTIONS", "POSSESSION_CLOSED"],
  AGREEMENT_COLLECTIONS: ["POSSESSION_CLOSED", "BOOKED"],
  POSSESSION_CLOSED: ["NEW_LEAD", "ATTEMPTING_CONTACT"], // Reopening allowed by admin

  // Legacy mappings for existing database records
  CALLING_PENDING: ["ATTEMPTING_CONTACT", "CONTACTED", "QUALIFIED"],
  QUALIFIED_LEAD: ["QUALIFIED", "SALES_READY", "VISIT_SCHEDULED"],
  HOT_LEAD: ["SALES_READY", "VISIT_SCHEDULED", "NEGOTIATION"],
  PROJECT_DETAILS_SENT: ["SALES_READY", "VISIT_SCHEDULED"],
  FOLLOW_UP_DUE: ["CONTACTED", "VISIT_SCHEDULED", "NEGOTIATION"],
  VISIT_PLANNED: ["VISIT_SCHEDULED", "VISIT_COMPLETED"],
  VISITED: ["VISIT_COMPLETED", "NEGOTIATION"],
  BOOKING_WON: ["BOOKED", "AGREEMENT_COLLECTIONS", "POSSESSION_CLOSED"],
  LOST_CLOSED: ["NEW_LEAD", "ATTEMPTING_CONTACT"],
  QUALIFICATION: ["QUALIFIED", "CONTACTED"],
  SITE_VISIT_SCHEDULED: ["VISIT_SCHEDULED", "VISIT_COMPLETED"],
  SITE_VISIT_COMPLETED: ["VISIT_COMPLETED", "NEGOTIATION"],
  FOLLOW_UP_NEGOTIATION: ["NEGOTIATION", "BOOKING_IN_PROGRESS"],
  CLOSED_WON: ["POSSESSION_CLOSED"],
  CLOSED_LOST: ["NEW_LEAD"],
};

/**
 * Validates whether a proposed stage transition is permitted
 */
export function isValidStageTransition(
  currentStage: FunnelStage,
  targetStage: FunnelStage,
  isAdmin: boolean = false
): { valid: boolean; error?: string } {
  if (currentStage === targetStage) {
    return { valid: true };
  }

  // Reopening a closed record requires admin
  if (
    (currentStage === "POSSESSION_CLOSED" || currentStage === "LOST_CLOSED" || currentStage === "CLOSED_LOST") &&
    !isAdmin
  ) {
    return {
      valid: false,
      error: "Only agency administrators can reopen a closed or lost lead.",
    };
  }

  const allowed = ALLOWED_STAGE_TRANSITIONS[currentStage] || [];
  if (!allowed.includes(targetStage) && !isAdmin) {
    return {
      valid: false,
      error: `Transition from ${currentStage} to ${targetStage} is not permitted in the standard workflow.`,
    };
  }

  return { valid: true };
}
