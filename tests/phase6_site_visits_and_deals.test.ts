import { prisma } from "../src/lib/prisma";
import { scheduleSiteVisit, updateSiteVisitOutcome } from "../src/lib/funnel/siteVisitService";
import { createDealSafe, updateDealStatusSafe } from "../src/lib/funnel/dealService";
import { SiteVisitStatus, DealStatus, DealType, PropertyType, PropertyStatus } from "@prisma/client";

describe("Phase 6: Site Visits, Deal Workflow and Booking Management", () => {
  let testOwner: any;
  let testStaff1: any;
  let testStaff2: any;
  let createdContactIds: string[] = [];
  let createdLeadIds: string[] = [];
  let createdPropertyIds: string[] = [];
  let createdProjectIds: string[] = [];
  let createdVisitIds: string[] = [];
  let createdDealIds: string[] = [];

  beforeAll(async () => {
    testOwner = await prisma.user.findFirst({
      where: { email: "owner@agency.com" },
    });
    if (!testOwner) {
      testOwner = await prisma.user.create({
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
      where: { email: "staff1_p6@agency.com" },
    });
    if (!testStaff1) {
      testStaff1 = await prisma.user.create({
        data: {
          email: "staff1_p6@agency.com",
          name: "Site Visit Staff Alpha",
          passwordHash: "hash",
          role: "CALLING_EXECUTIVE",
          status: "ACTIVE",
        },
      });
    }

    testStaff2 = await prisma.user.findFirst({
      where: { email: "staff2_p6@agency.com" },
    });
    if (!testStaff2) {
      testStaff2 = await prisma.user.create({
        data: {
          email: "staff2_p6@agency.com",
          name: "Site Visit Staff Beta",
          passwordHash: "hash",
          role: "SALES_PERSON",
          status: "ACTIVE",
        },
      });
    }
  });

  afterAll(async () => {
    if (createdDealIds.length > 0) {
      await prisma.deal.deleteMany({ where: { id: { in: createdDealIds } } });
    }
    if (createdVisitIds.length > 0) {
      await prisma.siteVisit.deleteMany({ where: { id: { in: createdVisitIds } } });
    }
    if (createdPropertyIds.length > 0) {
      await prisma.property.deleteMany({ where: { id: { in: createdPropertyIds } } });
    }
    if (createdProjectIds.length > 0) {
      await prisma.project.deleteMany({ where: { id: { in: createdProjectIds } } });
    }
    if (createdLeadIds.length > 0) {
      await prisma.lead.deleteMany({ where: { id: { in: createdLeadIds } } });
    }
    if (createdContactIds.length > 0) {
      await prisma.contact.deleteMany({ where: { id: { in: createdContactIds } } });
    }
    await prisma.$disconnect();
  });

  describe("1. Site Visit Scheduling & Lifecycle Management", () => {
    test("schedules a visit and progresses lead stage to VISIT_PLANNED", async () => {
      const contact = await prisma.contact.create({
        data: {
          name: "Visit Test Buyer",
          phone: "9876540001",
          type: "BUYER",
        },
      });
      createdContactIds.push(contact.id);

      const lead = await prisma.lead.create({
        data: {
          contactId: contact.id,
          stage: "QUALIFIED_LEAD",
          assignedToId: testStaff2.id,
        },
      });
      createdLeadIds.push(lead.id);

      const property = await prisma.property.create({
        data: {
          name: "Aura Towers Flat 402",
          type: PropertyType.FLAT,
          unitNumber: "402",
          address: "Baner Highway",
          locality: "Baner",
          city: "Pune",
          state: "Maharashtra",
          status: PropertyStatus.AVAILABLE,
          askingPrice: 8500000,
        },
      });
      createdPropertyIds.push(property.id);

      // Schedule visit
      const futureDate = new Date(Date.now() + 86400000);
      const visit = await scheduleSiteVisit({
        leadId: lead.id,
        propertyId: property.id,
        staffId: testStaff2.id,
        createdById: testStaff2.id,
        scheduledDate: futureDate,
        meetingPoint: "Aura Towers Main Lobby",
        notes: "Client interested in east-facing layout",
      });
      createdVisitIds.push(visit.id);

      expect(visit.status).toBe(SiteVisitStatus.SCHEDULED);
      expect(visit.meetingPoint).toBe("Aura Towers Main Lobby");

      // Verify lead stage updated to VISIT_PLANNED
      const updatedLead = await prisma.lead.findUnique({ where: { id: lead.id } });
      expect(updatedLead?.stage).toBe("VISIT_PLANNED");

      // Verify LeadStageHistory recorded
      const histories = await prisma.leadStageHistory.findMany({ where: { leadId: lead.id } });
      expect(histories.some((h) => h.toStage === "VISIT_PLANNED")).toBe(true);
    });

    test("prevents duplicate active site visits for the same lead and property", async () => {
      const contact = await prisma.contact.create({
        data: {
          name: "Duplicate Visit Buyer",
          phone: "9876540002",
          type: "BUYER",
        },
      });
      createdContactIds.push(contact.id);

      const lead = await prisma.lead.create({
        data: {
          contactId: contact.id,
          stage: "QUALIFIED_LEAD",
          assignedToId: testStaff2.id,
        },
      });
      createdLeadIds.push(lead.id);

      const property = await prisma.property.create({
        data: {
          name: "Greenfield Land Parcel B",
          type: PropertyType.LAND,
          address: "Hinjawadi Phase 3",
          locality: "Hinjawadi",
          city: "Pune",
          state: "Maharashtra",
          status: PropertyStatus.AVAILABLE,
          askingPrice: 45000000,
        },
      });
      createdPropertyIds.push(property.id);

      // Schedule first visit
      const visit1 = await scheduleSiteVisit({
        leadId: lead.id,
        propertyId: property.id,
        staffId: testStaff2.id,
        createdById: testStaff2.id,
        scheduledDate: new Date(Date.now() + 86400000),
      });
      createdVisitIds.push(visit1.id);

      // Attempting second active visit for same lead & property should throw DUPLICATE_VISIT
      await expect(
        scheduleSiteVisit({
          leadId: lead.id,
          propertyId: property.id,
          staffId: testStaff2.id,
          createdById: testStaff2.id,
          scheduledDate: new Date(Date.now() + 2 * 86400000),
        })
      ).rejects.toThrow("DUPLICATE_VISIT");
    });

    test("completes a visit, records visitor feedback, and advances lead stage to VISITED", async () => {
      const contact = await prisma.contact.create({
        data: {
          name: "Completed Visit Buyer",
          phone: "9876540003",
          type: "BUYER",
        },
      });
      createdContactIds.push(contact.id);

      const lead = await prisma.lead.create({
        data: {
          contactId: contact.id,
          stage: "VISIT_PLANNED",
          assignedToId: testStaff2.id,
        },
      });
      createdLeadIds.push(lead.id);

      const property = await prisma.property.create({
        data: {
          name: "Hillview Flat 101",
          type: PropertyType.FLAT,
          unitNumber: "101",
          address: "Bavdhan Hill",
          locality: "Bavdhan",
          city: "Pune",
          state: "Maharashtra",
          status: PropertyStatus.AVAILABLE,
        },
      });
      createdPropertyIds.push(property.id);

      const visit = await scheduleSiteVisit({
        leadId: lead.id,
        propertyId: property.id,
        staffId: testStaff2.id,
        createdById: testStaff2.id,
        scheduledDate: new Date(Date.now() + 86400000),
      });
      createdVisitIds.push(visit.id);

      // Record Completed Outcome
      const updatedVisit = await updateSiteVisitOutcome({
        visitId: visit.id,
        actorId: testStaff2.id,
        status: SiteVisitStatus.COMPLETED,
        buyerFeedback: "Buyer liked the spacious master bedroom and parking proximity",
        objections: "Demanding 3% discount on asking price",
        nextAction: "Schedule negotiation discussion with owner",
      });

      expect(updatedVisit.status).toBe(SiteVisitStatus.COMPLETED);
      expect(updatedVisit.buyerFeedback).toContain("spacious master bedroom");

      // Verify Lead progressed to VISITED
      const updatedLead = await prisma.lead.findUnique({ where: { id: lead.id } });
      expect(updatedLead?.stage).toBe("VISITED");

      // Verify LeadStageHistory recorded
      const stageHistories = await prisma.leadStageHistory.findMany({ where: { leadId: lead.id } });
      expect(stageHistories.some((h) => h.toStage === "VISITED")).toBe(true);
    });
  });

  describe("2. Deal Workflow, Booking Management & Inventory Protection", () => {
    test("confirms a booking with token, marks inventory BOOKED, and sets lead stage to BOOKING_WON", async () => {
      const contact = await prisma.contact.create({
        data: {
          name: "Deal Booking Buyer",
          phone: "9876540004",
          type: "BUYER",
        },
      });
      createdContactIds.push(contact.id);

      const lead = await prisma.lead.create({
        data: {
          contactId: contact.id,
          stage: "NEGOTIATION",
          assignedToId: testStaff2.id,
        },
      });
      createdLeadIds.push(lead.id);

      const unit = await prisma.property.create({
        data: {
          name: "Parklane Flat 501",
          type: PropertyType.FLAT,
          unitNumber: "501",
          address: "Kalyani Nagar",
          locality: "Kalyani Nagar",
          city: "Pune",
          state: "Maharashtra",
          status: PropertyStatus.AVAILABLE,
          askingPrice: 12000000,
        },
      });
      createdPropertyIds.push(unit.id);

      // Create deal in BOOKED status (with confirmed token)
      const deal = await createDealSafe({
        propertyId: unit.id,
        buyerId: contact.id,
        leadId: lead.id,
        assignedToId: testStaff2.id,
        dealType: DealType.FLAT_SALE,
        status: DealStatus.BOOKED,
        askingPrice: 12000000,
        agreedPrice: 11500000,
        tokenAmount: 200000, // Rs 2,00,000 token received
        expectedCommission: 230000,
        createdById: testStaff2.id,
      });
      createdDealIds.push(deal.id);

      expect(deal.status).toBe(DealStatus.BOOKED);
      expect(Number(deal.tokenAmount)).toBe(200000);

      // Verify Property inventory marked BOOKED
      const updatedUnit = await prisma.property.findUnique({ where: { id: unit.id } });
      expect(updatedUnit?.status).toBe(PropertyStatus.BOOKED);

      // Verify Lead progressed to BOOKING_WON
      const updatedLead = await prisma.lead.findUnique({ where: { id: lead.id } });
      expect(updatedLead?.stage).toBe("BOOKING_WON");
    });

    test("prevents double-booking of an exclusive flat unit under concurrent requests", async () => {
      const contactA = await prisma.contact.create({
        data: { name: "Concurrent Buyer Alpha", phone: "9876540005", type: "BUYER" },
      });
      createdContactIds.push(contactA.id);

      const contactB = await prisma.contact.create({
        data: { name: "Concurrent Buyer Beta", phone: "9876540006", type: "BUYER" },
      });
      createdContactIds.push(contactB.id);

      const exclusiveFlat = await prisma.property.create({
        data: {
          name: "Exclusive Penthouse 901",
          type: PropertyType.FLAT,
          unitNumber: "901",
          address: "Boat Club Road",
          locality: "Boat Club",
          city: "Pune",
          state: "Maharashtra",
          status: PropertyStatus.AVAILABLE,
          askingPrice: 35000000,
          exclusiveSellingActive: true,
        },
      });
      createdPropertyIds.push(exclusiveFlat.id);

      // Launch 2 concurrent booking requests for the exact same exclusive penthouse
      const attempts = await Promise.allSettled([
        createDealSafe({
          propertyId: exclusiveFlat.id,
          buyerId: contactA.id,
          assignedToId: testStaff2.id,
          dealType: DealType.FLAT_SALE,
          status: DealStatus.BOOKED,
          askingPrice: 35000000,
          agreedPrice: 34000000,
          tokenAmount: 500000,
          createdById: testStaff2.id,
        }),
        createDealSafe({
          propertyId: exclusiveFlat.id,
          buyerId: contactB.id,
          assignedToId: testStaff2.id,
          dealType: DealType.FLAT_SALE,
          status: DealStatus.BOOKED,
          askingPrice: 35000000,
          agreedPrice: 34500000,
          tokenAmount: 500000,
          createdById: testStaff2.id,
        }),
      ]);

      // Exactly ONE must succeed and the other must be rejected with INVENTORY_CONFLICT!
      const fulfilled = attempts.filter((a) => a.status === "fulfilled");
      const rejected = attempts.filter((a) => a.status === "rejected");

      expect(fulfilled.length).toBe(1);
      expect(rejected.length).toBe(1);

      if (fulfilled[0].status === "fulfilled") {
        createdDealIds.push(fulfilled[0].value.id);
      }

      if (rejected[0].status === "rejected") {
        expect(rejected[0].reason.message).toContain("INVENTORY_CONFLICT");
      }
    });

    test("cancelling a deal releases the property back to AVAILABLE status", async () => {
      const contact = await prisma.contact.create({
        data: { name: "Cancel Deal Buyer", phone: "9876540007", type: "BUYER" },
      });
      createdContactIds.push(contact.id);

      const unit = await prisma.property.create({
        data: {
          name: "Release Unit 303",
          type: PropertyType.FLAT,
          unitNumber: "303",
          address: "Aundh Main",
          locality: "Aundh",
          city: "Pune",
          state: "Maharashtra",
          status: PropertyStatus.AVAILABLE,
          askingPrice: 9000000,
        },
      });
      createdPropertyIds.push(unit.id);

      // Book deal
      const deal = await createDealSafe({
        propertyId: unit.id,
        buyerId: contact.id,
        assignedToId: testStaff2.id,
        dealType: DealType.FLAT_SALE,
        status: DealStatus.BOOKED,
        askingPrice: 9000000,
        tokenAmount: 100000,
        createdById: testStaff2.id,
      });
      createdDealIds.push(deal.id);

      // Now cancel deal
      const cancelledDeal = await updateDealStatusSafe({
        dealId: deal.id,
        targetStatus: DealStatus.CANCELLED,
        actorId: testStaff2.id,
        cancellationReason: "Buyer home loan pre-approval declined by bank",
      });

      expect(cancelledDeal.status).toBe(DealStatus.CANCELLED);
      expect(cancelledDeal.cancellationReason).toContain("loan pre-approval declined");

      // Verify property released back to AVAILABLE!
      const releasedUnit = await prisma.property.findUnique({ where: { id: unit.id } });
      expect(releasedUnit?.status).toBe(PropertyStatus.AVAILABLE);
    });

    test("allows multiple brokerage negotiations simultaneously for non-exclusive LAND parcels", async () => {
      const contactA = await prisma.contact.create({
        data: { name: "Land Negotiator Alpha", phone: "9876540008", type: "BUYER" },
      });
      createdContactIds.push(contactA.id);

      const contactB = await prisma.contact.create({
        data: { name: "Land Negotiator Beta", phone: "9876540009", type: "BUYER" },
      });
      createdContactIds.push(contactB.id);

      const landParcel = await prisma.property.create({
        data: {
          name: "Commercial Land Acre 5",
          type: PropertyType.LAND,
          address: "Wakad Chowk",
          locality: "Wakad",
          city: "Pune",
          state: "Maharashtra",
          status: PropertyStatus.AVAILABLE,
          askingPrice: 60000000,
          exclusiveSellingActive: false, // Non-exclusive open mandate
        },
      });
      createdPropertyIds.push(landParcel.id);

      // Multiple negotiation deals on open land parcel
      const dealA = await createDealSafe({
        propertyId: landParcel.id,
        buyerId: contactA.id,
        assignedToId: testStaff2.id,
        dealType: DealType.LAND_SALE,
        status: DealStatus.NEGOTIATION,
        askingPrice: 60000000,
        agreedPrice: 55000000,
        createdById: testStaff2.id,
      });
      createdDealIds.push(dealA.id);

      const dealB = await createDealSafe({
        propertyId: landParcel.id,
        buyerId: contactB.id,
        assignedToId: testStaff2.id,
        dealType: DealType.LAND_SALE,
        status: DealStatus.NEGOTIATION,
        askingPrice: 60000000,
        agreedPrice: 57000000,
        createdById: testStaff2.id,
      });
      createdDealIds.push(dealB.id);

      expect(dealA.status).toBe(DealStatus.NEGOTIATION);
      expect(dealB.status).toBe(DealStatus.NEGOTIATION);
    });
  });

  describe("3. Phase 6.1 Data Integrity Fixes (P6-AUD-01 & P6-AUD-02)", () => {
    test("rejects mismatched buyerId and leadId in createDealSafe", async () => {
      const contact1 = await prisma.contact.create({
        data: { name: "Lead Real Contact", phone: "9876540010", type: "BUYER" },
      });
      createdContactIds.push(contact1.id);

      const contact2 = await prisma.contact.create({
        data: { name: "Spoofed Buyer Contact", phone: "9876540011", type: "BUYER" },
      });
      createdContactIds.push(contact2.id);

      const lead = await prisma.lead.create({
        data: {
          contactId: contact1.id,
          stage: "NEGOTIATION",
          assignedToId: testStaff2.id,
        },
      });
      createdLeadIds.push(lead.id);

      const unit = await prisma.property.create({
        data: {
          name: "Mismatch Check Flat 102",
          type: PropertyType.FLAT,
          unitNumber: "102",
          address: "Kothrud Depot",
          locality: "Kothrud",
          city: "Pune",
          state: "Maharashtra",
          status: PropertyStatus.AVAILABLE,
          askingPrice: 7500000,
        },
      });
      createdPropertyIds.push(unit.id);

      // Attempting to create deal with lead.id but buyerId = contact2.id (mismatch!)
      await expect(
        createDealSafe({
          propertyId: unit.id,
          buyerId: contact2.id, // Mismatched!
          leadId: lead.id,
          assignedToId: testStaff2.id,
          dealType: DealType.FLAT_SALE,
          status: DealStatus.NEGOTIATION,
          askingPrice: 7500000,
          createdById: testStaff2.id,
        })
      ).rejects.toThrow("CLIENT_MISMATCH");

      // Valid pairing (contact1.id matches lead.contactId) must succeed
      const validDeal = await createDealSafe({
        propertyId: unit.id,
        buyerId: contact1.id,
        leadId: lead.id,
        assignedToId: testStaff2.id,
        dealType: DealType.FLAT_SALE,
        status: DealStatus.NEGOTIATION,
        askingPrice: 7500000,
        createdById: testStaff2.id,
      });
      createdDealIds.push(validDeal.id);
      expect(validDeal.id).toBeDefined();
    });

    test("cancelling one deal while another confirmed deal exists does NOT release property", async () => {
      const contactA = await prisma.contact.create({
        data: { name: "Dual Deal Buyer A", phone: "9876540012", type: "BUYER" },
      });
      createdContactIds.push(contactA.id);

      const contactB = await prisma.contact.create({
        data: { name: "Dual Deal Buyer B", phone: "9876540013", type: "BUYER" },
      });
      createdContactIds.push(contactB.id);

      // Commercial open floor or land property allowing multiple deals
      const land = await prisma.property.create({
        data: {
          name: "Co-Development Land Acre 2",
          type: PropertyType.LAND,
          address: "Charholi Budruk",
          locality: "Charholi",
          city: "Pune",
          state: "Maharashtra",
          status: PropertyStatus.BOOKED,
          askingPrice: 40000000,
          exclusiveSellingActive: false,
        },
      });
      createdPropertyIds.push(land.id);

      // Deal A: confirmed BOOKED
      const dealA = await createDealSafe({
        propertyId: land.id,
        buyerId: contactA.id,
        assignedToId: testStaff2.id,
        dealType: DealType.LAND_SALE,
        status: DealStatus.BOOKED,
        askingPrice: 40000000,
        tokenAmount: 500000,
        createdById: testStaff2.id,
      });
      createdDealIds.push(dealA.id);

      // Deal B: also confirmed BOOKED (on non-exclusive asset)
      const dealB = await createDealSafe({
        propertyId: land.id,
        buyerId: contactB.id,
        assignedToId: testStaff2.id,
        dealType: DealType.LAND_SALE,
        status: DealStatus.BOOKED,
        askingPrice: 40000000,
        tokenAmount: 500000,
        createdById: testStaff2.id,
      });
      createdDealIds.push(dealB.id);

      // Cancel Deal A: Deal B is STILL BOOKED! Property must remain BOOKED!
      const cancelResultA = await updateDealStatusSafe({
        dealId: dealA.id,
        targetStatus: DealStatus.CANCELLED,
        actorId: testStaff2.id,
        cancellationReason: "Buyer A backed out",
      });

      expect(cancelResultA.status).toBe(DealStatus.CANCELLED);

      // Verify property is STILL BOOKED because Deal B is active!
      const landAfterA = await prisma.property.findUnique({ where: { id: land.id } });
      expect(landAfterA?.status).toBe(PropertyStatus.BOOKED);

      // Now cancel Deal B: Final confirmed booking cancelled, property must now release to AVAILABLE!
      const cancelResultB = await updateDealStatusSafe({
        dealId: dealB.id,
        targetStatus: DealStatus.CANCELLED,
        actorId: testStaff2.id,
        cancellationReason: "Buyer B backed out",
      });

      expect(cancelResultB.status).toBe(DealStatus.CANCELLED);

      const landAfterB = await prisma.property.findUnique({ where: { id: land.id } });
      expect(landAfterB?.status).toBe(PropertyStatus.AVAILABLE);

      // Repeating cancellation on already cancelled Deal B is idempotent and does not corrupt inventory
      const repeatCancelB = await updateDealStatusSafe({
        dealId: dealB.id,
        targetStatus: DealStatus.CANCELLED,
        actorId: testStaff2.id,
        cancellationReason: "Repeated cancellation test",
      });
      expect(repeatCancelB.status).toBe(DealStatus.CANCELLED);
      const landAfterRepeat = await prisma.property.findUnique({ where: { id: land.id } });
      expect(landAfterRepeat?.status).toBe(PropertyStatus.AVAILABLE);
    });
  });
});
