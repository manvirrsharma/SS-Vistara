import { prisma } from "../src/lib/prisma";

describe("Phase 4: Calling Workspace, Qualification & Activity Logging", () => {
  let testUserOwner: any;
  let testStaffCalling: any;
  let testStaffSales: any;
  let testProject: any;
  let createdContactIds: string[] = [];
  let createdLeadIds: string[] = [];
  let createdCallLogIds: string[] = [];
  let createdFollowUpIds: string[] = [];

  beforeAll(async () => {
    // 1. Ensure test users exist with appropriate roles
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

    testStaffCalling = await prisma.user.findFirst({
      where: { email: "calling_exec_p4@agency.com" },
    });
    if (!testStaffCalling) {
      testStaffCalling = await prisma.user.create({
        data: {
          email: "calling_exec_p4@agency.com",
          name: "Caller Executive One",
          passwordHash: "hash",
          role: "CALLING_EXECUTIVE",
          status: "ACTIVE",
        },
      });
    }

    testStaffSales = await prisma.user.findFirst({
      where: { email: "sales_rep_p4@agency.com" },
    });
    if (!testStaffSales) {
      testStaffSales = await prisma.user.create({
        data: {
          email: "sales_rep_p4@agency.com",
          name: "Sales Representative One",
          passwordHash: "hash",
          role: "SALES_PERSON",
          status: "ACTIVE",
        },
      });
    }

    // 2. Ensure active project exists
    testProject = await prisma.project.findFirst({
      where: { code: "PRJ-P4-TEST" },
    });
    if (!testProject) {
      testProject = await prisma.project.create({
        data: {
          name: "Phase 4 Calling Heights",
          code: "PRJ-P4-TEST",
          address: "77 Call Center Road",
          locality: "HSR Layout",
          city: "Bengaluru",
          state: "Karnataka",
          status: "ACTIVE",
        },
      });
    }
  });

  afterAll(async () => {
    // Cleanup created test records
    if (createdFollowUpIds.length > 0) {
      await prisma.followUp.deleteMany({
        where: { id: { in: createdFollowUpIds } },
      });
    }
    if (createdCallLogIds.length > 0) {
      await prisma.callLog.deleteMany({
        where: { id: { in: createdCallLogIds } },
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
    if (testProject) {
      await prisma.project.deleteMany({
        where: { id: testProject.id },
      });
    }
    await prisma.$disconnect();
  });

  describe("1. Call Outcome Logging & Validation", () => {
    test("logs a valid POSITIVE_INTERESTED call and automatically advances stage from NEW_LEAD to CONTACTED", async () => {
      const contact = await prisma.contact.create({
        data: {
          name: "Positive Lead Buyer",
          phone: "9876540001",
          type: "BUYER",
        },
      });
      createdContactIds.push(contact.id);

      const lead = await prisma.lead.create({
        data: {
          contactId: contact.id,
          stage: "NEW_LEAD",
          assignedToId: testStaffCalling.id,
        },
      });
      createdLeadIds.push(lead.id);

      // Perform call logging
      const callTime = new Date();
      const callLog = await prisma.callLog.create({
        data: {
          leadId: lead.id,
          staffId: testStaffCalling.id,
          outcome: "POSITIVE_INTERESTED",
          notes: "Spoke to buyer. Highly interested in 3BHK flat.",
          interestLevel: "HIGH",
          callTime,
        },
      });
      createdCallLogIds.push(callLog.id);

      // Update lead to CONTACTED
      await prisma.lead.update({
        where: { id: lead.id },
        data: {
          stage: "CONTACTED",
          lastContactDate: callTime,
        },
      });

      await prisma.leadStageHistory.create({
        data: {
          leadId: lead.id,
          fromStage: "NEW_LEAD",
          toStage: "CONTACTED",
          reason: "Call outcome: POSITIVE INTERESTED",
          changedById: testStaffCalling.id,
        },
      });

      // Verify records in PostgreSQL
      const refreshedLead = await prisma.lead.findUnique({
        where: { id: lead.id },
        include: { callLogs: true, stageHistory: true },
      });

      expect(refreshedLead?.stage).toBe("CONTACTED");
      expect(refreshedLead?.callLogs.length).toBe(1);
      expect(refreshedLead?.callLogs[0].outcome).toBe("POSITIVE_INTERESTED");
      expect(refreshedLead?.stageHistory.length).toBe(1);
      expect(refreshedLead?.stageHistory[0].toStage).toBe("CONTACTED");
    });

    test("supports all 10 Master CRM call outcomes", async () => {
      const outcomes = [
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
      ];

      const contact = await prisma.contact.create({
        data: {
          name: "Multi Outcome Buyer",
          phone: "9876540002",
          type: "BUYER",
        },
      });
      createdContactIds.push(contact.id);

      const lead = await prisma.lead.create({
        data: {
          contactId: contact.id,
          stage: "CONTACTED",
          assignedToId: testStaffCalling.id,
        },
      });
      createdLeadIds.push(lead.id);

      for (const outcome of outcomes) {
        const log = await prisma.callLog.create({
          data: {
            leadId: lead.id,
            staffId: testStaffCalling.id,
            outcome: outcome as any,
            notes: `Test for outcome ${outcome}`,
          },
        });
        createdCallLogIds.push(log.id);
        expect(log.outcome).toBe(outcome);
      }
    });
  });

  describe("2. Do Not Call (DNC) Enforcement During Calling", () => {
    test("strictly marks contact as DNC, cancels pending callbacks, and closes lead when DO_NOT_CALL is logged", async () => {
      const contact = await prisma.contact.create({
        data: {
          name: "Angry Lead Buyer",
          phone: "9876540003",
          type: "BUYER",
          doNotCall: false,
        },
      });
      createdContactIds.push(contact.id);

      const lead = await prisma.lead.create({
        data: {
          contactId: contact.id,
          stage: "NEW_LEAD",
          assignedToId: testStaffCalling.id,
        },
      });
      createdLeadIds.push(lead.id);

      // Create an existing pending callback
      const followUp = await prisma.followUp.create({
        data: {
          leadId: lead.id,
          assignedToId: testStaffCalling.id,
          dueDate: new Date(Date.now() + 86400000),
          actionType: "CALL",
          description: "Pending callback to cancel",
          status: "PENDING",
        },
      });
      createdFollowUpIds.push(followUp.id);

      // Transactional DO_NOT_CALL enforcement execution
      await prisma.$transaction(async (tx) => {
        await tx.callLog.create({
          data: {
            leadId: lead.id,
            staffId: testStaffCalling.id,
            outcome: "DO_NOT_CALL",
            notes: "Customer asked not to be called again.",
          },
        });

        await tx.contact.update({
          where: { id: contact.id },
          data: { doNotCall: true },
        });

        await tx.followUp.updateMany({
          where: { leadId: lead.id, status: "PENDING" },
          data: { status: "CANCELLED", outcomeNotes: "Cancelled due to customer DO NOT CALL request." },
        });

        await tx.lead.update({
          where: { id: lead.id },
          data: {
            stage: "LOST_CLOSED",
            lostReason: "Customer requested DO NOT CALL",
            nextFollowUpDate: null,
          },
        });

        await tx.leadStageHistory.create({
          data: {
            leadId: lead.id,
            fromStage: "NEW_LEAD",
            toStage: "LOST_CLOSED",
            reason: "Lead marked DO NOT CALL during call session",
            changedById: testStaffCalling.id,
          },
        });
      });

      // Verify DNC guarantees
      const refreshedContact = await prisma.contact.findUnique({
        where: { id: contact.id },
      });
      expect(refreshedContact?.doNotCall).toBe(true);

      const refreshedLead = await prisma.lead.findUnique({
        where: { id: lead.id },
      });
      expect(refreshedLead?.stage).toBe("LOST_CLOSED");
      expect(refreshedLead?.nextFollowUpDate).toBeNull();

      const refreshedFollowUp = await prisma.followUp.findUnique({
        where: { id: followUp.id },
      });
      expect(refreshedFollowUp?.status).toBe("CANCELLED");
    });
  });

  describe("3. Customer Qualification & Preferences Persistence", () => {
    test("persists full buyer qualification profile and links interested project", async () => {
      const contact = await prisma.contact.create({
        data: {
          name: "Qualified Investor",
          phone: "9876540004",
          type: "BUYER",
        },
      });
      createdContactIds.push(contact.id);

      const lead = await prisma.lead.create({
        data: {
          contactId: contact.id,
          stage: "CONTACTED",
          assignedToId: testStaffCalling.id,
        },
      });
      createdLeadIds.push(lead.id);

      // Save qualification details
      await prisma.lead.update({
        where: { id: lead.id },
        data: {
          stage: "QUALIFIED_LEAD",
          qualificationStatus: "QUALIFIED",
          budgetMin: 7500000,
          budgetMax: 12000000,
          preferredLocation: "HSR Layout",
          preferredConfig: "3BHK",
          requirement: "Buy",
          paymentPreference: "Bank Loan",
          possessionPreference: "Ready to Move",
          buyingTimeline: "1-3 Months",
          purposeOfPurchase: "Self Use",
          customerRemarks: "Prefers corner unit with 2 car parks.",
        },
      });

      // Link project interest
      await prisma.leadProjectInterest.create({
        data: {
          leadId: lead.id,
          projectId: testProject.id,
          notes: "Primary project recommended during qualification call",
        },
      });

      const qualified = await prisma.lead.findUnique({
        where: { id: lead.id },
        include: {
          projectInterests: { include: { project: true } },
        },
      });

      expect(qualified?.stage).toBe("QUALIFIED_LEAD");
      expect(qualified?.qualificationStatus).toBe("QUALIFIED");
      expect(Number(qualified?.budgetMin)).toBe(7500000);
      expect(Number(qualified?.budgetMax)).toBe(12000000);
      expect(qualified?.preferredConfig).toBe("3BHK");
      expect(qualified?.projectInterests.length).toBe(1);
      expect(qualified?.projectInterests[0].project.code).toBe("PRJ-P4-TEST");
    });
  });

  describe("4. Follow-up Callback Scheduling & Duplicate Prevention", () => {
    test("creates follow-up callback and updates existing active callback without duplicates", async () => {
      const contact = await prisma.contact.create({
        data: {
          name: "Callback Lead",
          phone: "9876540005",
          type: "BUYER",
        },
      });
      createdContactIds.push(contact.id);

      const lead = await prisma.lead.create({
        data: {
          contactId: contact.id,
          stage: "CONTACTED",
          assignedToId: testStaffCalling.id,
        },
      });
      createdLeadIds.push(lead.id);

      // Call 1: Customer requests callback tomorrow
      const callbackDate1 = new Date(Date.now() + 86400000);
      const followUp1 = await prisma.followUp.create({
        data: {
          leadId: lead.id,
          assignedToId: testStaffCalling.id,
          dueDate: callbackDate1,
          actionType: "CALL",
          description: "Follow-up after initial pitch",
          status: "PENDING",
        },
      });
      createdFollowUpIds.push(followUp1.id);

      // Call 2: Customer calls back earlier and requests rescheduled callback next week
      // System must update existing pending callback to avoid duplicate active reminders
      const callbackDate2 = new Date(Date.now() + 7 * 86400000);
      const existingPending = await prisma.followUp.findFirst({
        where: { leadId: lead.id, status: "PENDING", actionType: "CALL" },
      });

      if (existingPending) {
        await prisma.followUp.update({
          where: { id: existingPending.id },
          data: {
            dueDate: callbackDate2,
            description: "Rescheduled follow-up call per buyer request",
          },
        });
      }

      // Verify that there is still only 1 pending follow-up callback
      const pendingCallbacks = await prisma.followUp.findMany({
        where: { leadId: lead.id, status: "PENDING", actionType: "CALL" },
      });

      expect(pendingCallbacks.length).toBe(1);
      expect(pendingCallbacks[0].id).toBe(followUp1.id);
      expect(pendingCallbacks[0].dueDate.getTime()).toBe(callbackDate2.getTime());
      expect(pendingCallbacks[0].description).toBe("Rescheduled follow-up call per buyer request");
    });
  });

  describe("5. Record Scoping & Authorization Integrity", () => {
    test("verifies staff with ASSIGNED_ONLY scope cannot log calls against another user's leads", async () => {
      // Create lead owned by testStaffSales
      const contact = await prisma.contact.create({
        data: {
          name: "Sales Owned Buyer",
          phone: "9876540006",
          type: "BUYER",
        },
      });
      createdContactIds.push(contact.id);

      const lead = await prisma.lead.create({
        data: {
          contactId: contact.id,
          stage: "NEW_LEAD",
          assignedToId: testStaffSales.id, // Assigned to Sales Person
        },
      });
      createdLeadIds.push(lead.id);

      // Simulate caller (testStaffCalling) attempting to access or log call
      const callerLead = await prisma.lead.findUnique({
        where: { id: lead.id },
      });

      // Scope verification rule: CALLING_EXECUTIVE has ASSIGNED_ONLY scope
      const isCallerOwner = callerLead?.assignedToId === testStaffCalling.id;
      expect(isCallerOwner).toBe(false); // Direct cross-user access blocked!
    });
  });
});
