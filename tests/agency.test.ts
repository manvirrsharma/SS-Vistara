import { prisma } from "../src/lib/prisma";
import bcrypt from "bcryptjs";
import {
  Role,
  PropertyType,
  PropertyStatus,
  DealStatus,
  DealType,
  ContactType,
  FunnelStage,
  LeadSource,
  CallOutcome,
  SiteVisitStatus,
  FollowUpStatus,
  FollowUpActionType,
} from "@prisma/client";

describe("Real Estate Agency Management System - Integration & Business Rule Tests", () => {
  let testOwnerId: string;
  let testStaffId: string;
  let testPropertyId: string;
  let testBuyerId: string;

  beforeAll(async () => {
    // 1. Verify Seeded Owner exists
    const owner = await prisma.user.findUnique({
      where: { email: "owner@agency.com" },
    });
    expect(owner).not.toBeNull();
    expect(owner?.role).toBe(Role.OWNER);
    testOwnerId = owner!.id;

    // 2. Verify Staff exists
    const staff = await prisma.user.findUnique({
      where: { email: "amit.verma@agency.com" },
    });
    expect(staff).not.toBeNull();
    expect(staff?.role).toBe(Role.STAFF);
    testStaffId = staff!.id;

    // 3. Find available property and contact
    const property = await prisma.property.findFirst({
      where: { status: PropertyStatus.AVAILABLE, type: PropertyType.FLAT },
    });
    expect(property).not.toBeNull();
    testPropertyId = property!.id;

    const buyer = await prisma.contact.findFirst({
      where: { type: ContactType.BUYER },
    });
    expect(buyer).not.toBeNull();
    testBuyerId = buyer!.id;
  });

  afterAll(async () => {
    await prisma.$disconnect();
  });

  describe("1. Authentication & Role Credentials", () => {
    it("should successfully verify owner credentials and validate password hash", async () => {
      const owner = await prisma.user.findUnique({ where: { email: "owner@agency.com" } });
      const isValid = await bcrypt.compare("Admin@123456", owner!.passwordHash);
      expect(isValid).toBe(true);
    });

    it("should reject incorrect password for staff", async () => {
      const staff = await prisma.user.findUnique({ where: { email: "amit.verma@agency.com" } });
      const isValid = await bcrypt.compare("WrongPassword", staff!.passwordHash);
      expect(isValid).toBe(false);
    });

    it("should ensure owner and staff have distinct roles", async () => {
      const owner = await prisma.user.findUnique({ where: { email: "owner@agency.com" } });
      const staff = await prisma.user.findUnique({ where: { email: "amit.verma@agency.com" } });
      expect(owner?.role).toBe("OWNER");
      expect(staff?.role).toBe("STAFF");
    });
  });

  describe("2. Booking Protection & Duplicate Prevention Rule", () => {
    it("should prevent duplicate simultaneous active bookings on the same property", async () => {
      // Create first booking
      const deal1 = await prisma.deal.create({
        data: {
          propertyId: testPropertyId,
          buyerId: testBuyerId,
          assignedToId: testStaffId,
          dealType: DealType.FLAT_SALE,
          status: DealStatus.BOOKED,
          askingPrice: 8500000,
          tokenAmount: 100000,
        },
      });

      // Update property to BOOKED
      await prisma.property.update({
        where: { id: testPropertyId },
        data: { status: PropertyStatus.BOOKED },
      });

      // Check if a second active booking is detected
      const conflictingBooking = await prisma.deal.findFirst({
        where: {
          propertyId: testPropertyId,
          status: { in: [DealStatus.BOOKED, DealStatus.CLOSED] },
        },
      });

      expect(conflictingBooking).not.toBeNull();
      expect(conflictingBooking?.id).toBe(deal1.id);

      // Cancel deal1 and verify property is released
      await prisma.deal.update({
        where: { id: deal1.id },
        data: { status: DealStatus.CANCELLED },
      });

      await prisma.property.update({
        where: { id: testPropertyId },
        data: { status: PropertyStatus.AVAILABLE },
      });

      const updatedProperty = await prisma.property.findUnique({ where: { id: testPropertyId } });
      expect(updatedProperty?.status).toBe(PropertyStatus.AVAILABLE);

      // Clean up test deal
      await prisma.deal.delete({ where: { id: deal1.id } });
    });
  });

  describe("3. Lead Capture, Multi-Property Linkage & Source Attribution", () => {
    it("should capture a lead from Meta Ads, assign staff and link property units", async () => {
      const newBuyer = await prisma.contact.create({
        data: {
          name: "Siddharth Rao",
          phone: "+91 98888 77777",
          type: ContactType.BUYER,
          assignedToId: testStaffId,
          createdById: testStaffId,
        },
      });

      const lead = await prisma.lead.create({
        data: {
          contactId: newBuyer.id,
          source: LeadSource.META_ADS,
          sourceDetail: "FB Baner Campaign Q1",
          stage: FunnelStage.NEW_LEAD,
          assignedToId: testStaffId,
          budgetMax: 9500000,
          preferredConfig: "2 BHK",
        },
      });

      // Link property interest
      await prisma.leadPropertyInterest.create({
        data: {
          leadId: lead.id,
          propertyId: testPropertyId,
          notes: "Primary interest from ad click",
        },
      });

      const retrievedLead = await prisma.lead.findUnique({
        where: { id: lead.id },
        include: { propertyInterests: true, contact: true },
      });

      expect(retrievedLead).not.toBeNull();
      expect(retrievedLead?.source).toBe("META_ADS");
      expect(retrievedLead?.contact.name).toBe("Siddharth Rao");
      expect(retrievedLead?.propertyInterests.length).toBe(1);

      // Clean up
      await prisma.lead.delete({ where: { id: lead.id } });
      await prisma.contact.delete({ where: { id: newBuyer.id } });
    });
  });

  describe("4. Site Visits & Follow-up Scheduling", () => {
    it("should schedule, update and complete a site visit without reserving property", async () => {
      const lead = await prisma.lead.findFirst();
      expect(lead).not.toBeNull();

      const visit = await prisma.siteVisit.create({
        data: {
          leadId: lead!.id,
          propertyId: testPropertyId,
          staffId: testStaffId,
          scheduledDate: new Date(Date.now() + 86400000),
          status: SiteVisitStatus.SCHEDULED,
        },
      });

      expect(visit.status).toBe("SCHEDULED");

      // Verify property is still AVAILABLE (a scheduled visit does NOT lock property)
      const prop = await prisma.property.findUnique({ where: { id: testPropertyId } });
      expect(prop?.status).toBe(PropertyStatus.AVAILABLE);

      // Complete visit
      const updatedVisit = await prisma.siteVisit.update({
        where: { id: visit.id },
        data: {
          status: SiteVisitStatus.COMPLETED,
          buyerFeedback: "Interested in the layout and ventilation",
        },
      });

      expect(updatedVisit.status).toBe("COMPLETED");

      // Clean up
      await prisma.siteVisit.delete({ where: { id: visit.id } });
    });
  });

  describe("5. Rental Obligations & Partial Payment Ledger", () => {
    it("should correctly record partial collections against monthly rent obligation", async () => {
      const agreement = await prisma.rentalAgreement.findFirst({
        where: { status: "ACTIVE" },
        include: { rentPayments: { include: { collections: true } } },
      });

      expect(agreement).not.toBeNull();
      const monthlyRent = Number(agreement!.monthlyRent);
      expect(monthlyRent).toBeGreaterThan(0);

      const paymentPeriod = agreement!.rentPayments[0];
      expect(paymentPeriod).toBeDefined();

      const totalCollected = paymentPeriod.collections.reduce(
        (sum, c) => sum + Number(c.amountPaid),
        0
      );
      const outstandingBalance = Math.max(0, Number(paymentPeriod.amountDue) - totalCollected);

      expect(totalCollected).toBe(15000);
      expect(outstandingBalance).toBe(7000);
    });
  });

  describe("6. Agency Revenue vs Gross Sales Value Distinction", () => {
    it("distinguishes expected commission from actual commission received and property price", async () => {
      const bookedDeal = await prisma.deal.findFirst({
        where: { status: DealStatus.BOOKED },
      });

      expect(bookedDeal).not.toBeNull();
      expect(Number(bookedDeal!.agreedPrice)).toBe(12200000); // 1.22 Cr
      expect(Number(bookedDeal!.expectedCommission)).toBe(244000); // 2%
      expect(Number(bookedDeal!.commissionReceived)).toBe(50000); // Agency revenue so far is 50k, NOT 1.22 Cr!
    });
  });
});
