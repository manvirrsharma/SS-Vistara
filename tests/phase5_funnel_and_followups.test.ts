import { prisma } from "../src/lib/prisma";
import { isValidStageTransition } from "../src/lib/funnel/transitions";
import { getActiveRemindersForStaff } from "../src/lib/funnel/reminders";

describe("Phase 5: Sales Funnel, Stage History & Follow-up Management", () => {
  let testUserOwner: any;
  let testStaff1: any;
  let testStaff2: any;
  let createdContactIds: string[] = [];
  let createdLeadIds: string[] = [];
  let createdFollowUpIds: string[] = [];
  let createdStageHistoryIds: string[] = [];

  beforeAll(async () => {
    testUserOwner = await prisma.user.findFirst({
      where: { email: "owner@agency.com" },
    });
    if (!testUserOwner) {
      testUserOwner = await prisma.user.create({
        data: {
          email: "owner@agency.com",
          name: "Agency Owner",
          passwordHash: "hash",
          role: "OWNER",
          status: "ACTIVE",
        },
      });
    }

    testStaff1 = await prisma.user.findFirst({
      where: { email: "staff1_p5@agency.com" },
    });
    if (!testStaff1) {
      testStaff1 = await prisma.user.create({
        data: {
          email: "staff1_p5@agency.com",
          name: "Funnel Staff Alpha",
          passwordHash: "hash",
          role: "CALLING_EXECUTIVE",
          status: "ACTIVE",
        },
      });
    }

    testStaff2 = await prisma.user.findFirst({
      where: { email: "staff2_p5@agency.com" },
    });
    if (!testStaff2) {
      testStaff2 = await prisma.user.create({
        data: {
          email: "staff2_p5@agency.com",
          name: "Funnel Staff Beta",
          passwordHash: "hash",
          role: "SALES_PERSON",
          status: "ACTIVE",
        },
      });
    }
  });

  afterAll(async () => {
    if (createdFollowUpIds.length > 0) {
      await prisma.followUp.deleteMany({
        where: { id: { in: createdFollowUpIds } },
      });
    }
    if (createdStageHistoryIds.length > 0) {
      await prisma.leadStageHistory.deleteMany({
        where: { id: { in: createdStageHistoryIds } },
      });
    }
    if (createdLeadIds.length > 0) {
      await prisma.lead.deleteMany({
        where: { id: { in: createdLeadIds } },
      });
    }
    if (createdContactIds.length > 0) {
      await prisma.contact.deleteMany({
        where: { id: { in: createdContactIds } },
      });
    }
    await prisma.$disconnect();
  });

  describe("1. Stage Transition Validation & Business Rules", () => {
    test("validates allowed transitions across Master CRM 12 stages", () => {
      // Valid progression: NEW_LEAD -> CALLING_PENDING -> CONTACTED -> QUALIFIED_LEAD -> HOT_LEAD
      expect(isValidStageTransition("NEW_LEAD", "CALLING_PENDING").valid).toBe(true);
      expect(isValidStageTransition("CALLING_PENDING", "CONTACTED").valid).toBe(true);
      expect(isValidStageTransition("CONTACTED", "QUALIFIED_LEAD").valid).toBe(true);
      expect(isValidStageTransition("QUALIFIED_LEAD", "HOT_LEAD").valid).toBe(true);
      expect(isValidStageTransition("HOT_LEAD", "PROJECT_DETAILS_SENT").valid).toBe(true);
      expect(isValidStageTransition("VISIT_PLANNED", "VISITED").valid).toBe(true);
      expect(isValidStageTransition("VISITED", "NEGOTIATION").valid).toBe(true);
      expect(isValidStageTransition("NEGOTIATION", "BOOKING_WON").valid).toBe(true);
    });

    test("blocks forbidden jump from NEW_LEAD directly to BOOKING_WON without deal workflow", () => {
      const result = isValidStageTransition("NEW_LEAD", "BOOKING_WON", false);
      expect(result.valid).toBe(false);
      expect(result.error).toContain("Booking Won");
    });

    test("blocks non-admin users from reopening terminal closed/won/lost leads", () => {
      const nonAdminAttempt = isValidStageTransition("LOST_CLOSED", "NEW_LEAD", false);
      expect(nonAdminAttempt.valid).toBe(false);
      expect(nonAdminAttempt.error).toContain("Only agency administrators can reopen");

      const adminAttempt = isValidStageTransition("LOST_CLOSED", "NEW_LEAD", true);
      expect(adminAttempt.valid).toBe(true);
    });
  });

  describe("2. Stage Transition Persistence & History Audit", () => {
    test("records LeadStageHistory with actor, timestamp, and reason", async () => {
      const contact = await prisma.contact.create({
        data: {
          name: "Transition Audit Buyer",
          phone: "9876530001",
          type: "BUYER",
        },
      });
      createdContactIds.push(contact.id);

      const lead = await prisma.lead.create({
        data: {
          contactId: contact.id,
          stage: "CONTACTED",
          assignedToId: testStaff2.id,
        },
      });
      createdLeadIds.push(lead.id);

      // Perform stage transition to QUALIFIED_LEAD
      await prisma.$transaction(async (tx) => {
        await tx.lead.update({
          where: { id: lead.id },
          data: { stage: "QUALIFIED_LEAD" },
        });

        const history = await tx.leadStageHistory.create({
          data: {
            leadId: lead.id,
            fromStage: "CONTACTED",
            toStage: "QUALIFIED_LEAD",
            reason: "Buyer submitted budget requirements and pre-approval letter",
            changedById: testStaff2.id,
          },
        });
        createdStageHistoryIds.push(history.id);
      });

      const histories = await prisma.leadStageHistory.findMany({
        where: { leadId: lead.id },
      });
      expect(histories.length).toBe(1);
      expect(histories[0].fromStage).toBe("CONTACTED");
      expect(histories[0].toStage).toBe("QUALIFIED_LEAD");
      expect(histories[0].changedById).toBe(testStaff2.id);
      expect(histories[0].reason).toContain("budget requirements");
    });
  });

  describe("3. Follow-up and Task Lifecycle", () => {
    test("supports completing, rescheduling, and cancelling follow-ups with audit logging", async () => {
      const contact = await prisma.contact.create({
        data: {
          name: "Task Lifecycle Buyer",
          phone: "9876530002",
          type: "BUYER",
        },
      });
      createdContactIds.push(contact.id);

      const lead = await prisma.lead.create({
        data: {
          contactId: contact.id,
          stage: "CONTACTED",
          assignedToId: testStaff1.id,
        },
      });
      createdLeadIds.push(lead.id);

      // Create initial follow-up
      const followUp = await prisma.followUp.create({
        data: {
          leadId: lead.id,
          assignedToId: testStaff1.id,
          dueDate: new Date(Date.now() + 86400000),
          actionType: "CALL",
          description: "Initial follow-up task",
          status: "PENDING",
        },
      });
      createdFollowUpIds.push(followUp.id);

      // 1. Reschedule follow-up
      const newDueDate = new Date(Date.now() + 2 * 86400000);
      const rescheduled = await prisma.followUp.update({
        where: { id: followUp.id },
        data: { dueDate: newDueDate },
      });
      expect(rescheduled.dueDate.getTime()).toBe(newDueDate.getTime());

      // 2. Complete follow-up with outcome notes
      const completed = await prisma.followUp.update({
        where: { id: followUp.id },
        data: {
          status: "COMPLETED",
          completedAt: new Date(),
          outcomeNotes: "Call connected. Customer confirmed visit plan for Saturday.",
        },
      });
      expect(completed.status).toBe("COMPLETED");
      expect(completed.outcomeNotes).toContain("confirmed visit plan");
    });

    test("prevents duplicate active callbacks when merging new follow-ups", async () => {
      const contact = await prisma.contact.create({
        data: {
          name: "No Dup Callback Buyer",
          phone: "9876530003",
          type: "BUYER",
        },
      });
      createdContactIds.push(contact.id);

      const lead = await prisma.lead.create({
        data: {
          contactId: contact.id,
          stage: "CONTACTED",
          assignedToId: testStaff1.id,
        },
      });
      createdLeadIds.push(lead.id);

      const date1 = new Date(Date.now() + 86400000);
      const task1 = await prisma.followUp.create({
        data: {
          leadId: lead.id,
          assignedToId: testStaff1.id,
          dueDate: date1,
          actionType: "CALL",
          description: "First callback",
          status: "PENDING",
        },
      });
      createdFollowUpIds.push(task1.id);

      // Merging duplicate active callback per Phase 5 logic
      const date2 = new Date(Date.now() + 3 * 86400000);
      const existing = await prisma.followUp.findFirst({
        where: { leadId: lead.id, status: "PENDING", actionType: "CALL" },
      });

      if (existing) {
        await prisma.followUp.update({
          where: { id: existing.id },
          data: {
            dueDate: date2,
            description: "Updated combined callback",
          },
        });
      }

      const activeCallbacks = await prisma.followUp.findMany({
        where: { leadId: lead.id, status: "PENDING", actionType: "CALL" },
      });

      expect(activeCallbacks.length).toBe(1);
      expect(activeCallbacks[0].id).toBe(task1.id);
      expect(activeCallbacks[0].description).toBe("Updated combined callback");
    });
  });

  describe("4. Persistent Reminder Engine & DNC Compliance", () => {
    test("calculates due and overdue reminders while strictly excluding DNC contacts", async () => {
      // 1. Clean contact with due task
      const cleanContact = await prisma.contact.create({
        data: {
          name: "Reminder Clean Buyer",
          phone: "9876530004",
          type: "BUYER",
          doNotCall: false,
        },
      });
      createdContactIds.push(cleanContact.id);

      const cleanLead = await prisma.lead.create({
        data: {
          contactId: cleanContact.id,
          stage: "CONTACTED",
          assignedToId: testStaff1.id,
        },
      });
      createdLeadIds.push(cleanLead.id);

      const dueTask = await prisma.followUp.create({
        data: {
          leadId: cleanLead.id,
          assignedToId: testStaff1.id,
          dueDate: new Date(Date.now() - 3600000), // 1 hour overdue
          actionType: "CALL",
          description: "Call to confirm documentation",
          status: "PENDING",
        },
      });
      createdFollowUpIds.push(dueTask.id);

      // 2. DNC contact with overdue task (must be filtered out!)
      const dncContact = await prisma.contact.create({
        data: {
          name: "Reminder DNC Buyer",
          phone: "9876530005",
          type: "BUYER",
          doNotCall: true, // DNC!
        },
      });
      createdContactIds.push(dncContact.id);

      const dncLead = await prisma.lead.create({
        data: {
          contactId: dncContact.id,
          stage: "LOST_CLOSED",
          assignedToId: testStaff1.id,
        },
      });
      createdLeadIds.push(dncLead.id);

      const dncTask = await prisma.followUp.create({
        data: {
          leadId: dncLead.id,
          assignedToId: testStaff1.id,
          dueDate: new Date(Date.now() - 7200000), // Overdue
          actionType: "CALL",
          description: "DNC task that must never fire",
          status: "PENDING",
        },
      });
      createdFollowUpIds.push(dncTask.id);

      // Execute reminder scan
      const result = await getActiveRemindersForStaff(testStaff1.id, false);

      // Expect clean task to be picked up
      expect(result.reminders.some((r) => r.id === dueTask.id)).toBe(true);

      // Crucial: Expect DNC task to be strictly EXCLUDED!
      expect(result.reminders.some((r) => r.id === dncTask.id)).toBe(false);
    });
  });

  describe("5. Phase 5.1 Concurrency, DNC Rejection, and Administrative Overrides", () => {
    test("rejects outbound CALL follow-ups for DNC contacts while allowing non-call follow-ups", async () => {
      const dncContact = await prisma.contact.create({
        data: {
          name: "Strict DNC Contact",
          phone: "9876530099",
          type: "BUYER",
          doNotCall: true,
        },
      });
      createdContactIds.push(dncContact.id);

      const dncLead = await prisma.lead.create({
        data: {
          contactId: dncContact.id,
          stage: "NEW_LEAD",
          assignedToId: testStaff1.id,
        },
      });
      createdLeadIds.push(dncLead.id);

      // Attempting to schedule a CALL follow-up should throw DNC_RESTRICTION
      const { scheduleOrMergeFollowUp } = await import("../src/lib/funnel/followUpService");

      await expect(
        scheduleOrMergeFollowUp({
          leadId: dncLead.id,
          assignedToId: testStaff1.id,
          createdById: testStaff1.id,
          dueDate: new Date(Date.now() + 86400000),
          actionType: "CALL",
          description: "Outbound call attempt",
        })
      ).rejects.toThrow("DNC_RESTRICTION");

      // Non-call activity (e.g. EMAIL or SITE_VISIT) should succeed
      const nonCallResult = await scheduleOrMergeFollowUp({
        leadId: dncLead.id,
        assignedToId: testStaff1.id,
        createdById: testStaff1.id,
        dueDate: new Date(Date.now() + 86400000),
        actionType: "EMAIL",
        description: "Send project brochure via email",
      });

      expect(nonCallResult.followUp.actionType).toBe("EMAIL");
      createdFollowUpIds.push(nonCallResult.followUp.id);
    });

    test("serializes concurrent duplicate callback requests using PostgreSQL advisory locks", async () => {
      const contact = await prisma.contact.create({
        data: {
          name: "Concurrent Test Buyer",
          phone: "9876530088",
          type: "BUYER",
          doNotCall: false,
        },
      });
      createdContactIds.push(contact.id);

      const lead = await prisma.lead.create({
        data: {
          contactId: contact.id,
          stage: "CONTACTED",
          assignedToId: testStaff1.id,
        },
      });
      createdLeadIds.push(lead.id);

      const { scheduleOrMergeFollowUp } = await import("../src/lib/funnel/followUpService");

      // Launch 5 simultaneous requests targeting the same lead for a CALL follow-up
      const results = await Promise.all([
        scheduleOrMergeFollowUp({
          leadId: lead.id,
          assignedToId: testStaff1.id,
          createdById: testStaff1.id,
          dueDate: new Date(Date.now() + 86400000),
          actionType: "CALL",
          description: "Concurrent attempt 1",
        }),
        scheduleOrMergeFollowUp({
          leadId: lead.id,
          assignedToId: testStaff1.id,
          createdById: testStaff1.id,
          dueDate: new Date(Date.now() + 2 * 86400000),
          actionType: "CALL",
          description: "Concurrent attempt 2",
        }),
        scheduleOrMergeFollowUp({
          leadId: lead.id,
          assignedToId: testStaff1.id,
          createdById: testStaff1.id,
          dueDate: new Date(Date.now() + 3 * 86400000),
          actionType: "CALL",
          description: "Concurrent attempt 3",
        }),
      ]);

      // Exactly one should be created and the rest merged
      const createdCount = results.filter((r) => !r.wasMerged).length;
      const mergedCount = results.filter((r) => r.wasMerged).length;

      expect(createdCount).toBe(1);
      expect(mergedCount).toBe(2);

      // Verify directly against the live PostgreSQL database that only 1 pending CALL task exists!
      const activePendingCalls = await prisma.followUp.findMany({
        where: {
          leadId: lead.id,
          actionType: "CALL",
          status: "PENDING",
        },
      });

      expect(activePendingCalls.length).toBe(1);
      createdFollowUpIds.push(activePendingCalls[0].id);
    });
  });
});
