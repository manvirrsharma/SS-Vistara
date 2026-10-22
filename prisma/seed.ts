import {
  PrismaClient,
  Role,
  AccountStatus,
  PropertyType,
  PropertyStatus,
  ContactType,
  LeadSource,
  FunnelStage,
  CallOutcome,
  SiteVisitStatus,
  FollowUpActionType,
  FollowUpStatus,
  ActivityType,
  DealType,
  DealStatus,
  TaskStatus,
  TaskPriority,
  RentalAgreementStatus,
  PaymentMethod,
} from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  console.log("Seeding real estate operations database...");

  // 1. Create Default Owner Admin
  const adminPasswordHash = await bcrypt.hash("Admin@123456", 10);
  const owner = await prisma.user.upsert({
    where: { email: "owner@agency.com" },
    update: {},
    create: {
      email: "owner@agency.com",
      passwordHash: adminPasswordHash,
      name: "Rajesh Sharma",
      phone: "+91 98765 43210",
      jobTitle: "Principal Broker & Agency Owner",
      role: Role.OWNER,
      status: AccountStatus.ACTIVE,
      notes: "Agency Owner and Primary Administrator",
    },
  });

  // 2. Create Staff Members
  const staffPasswordHash = await bcrypt.hash("Staff@123456", 10);
  const staff1 = await prisma.user.upsert({
    where: { email: "amit.verma@agency.com" },
    update: {},
    create: {
      email: "amit.verma@agency.com",
      passwordHash: staffPasswordHash,
      name: "Amit Verma",
      phone: "+91 98220 11223",
      jobTitle: "Senior Sales Associate",
      role: Role.STAFF,
      status: AccountStatus.ACTIVE,
      notes: "Handles exclusive flat sales and site visits",
    },
  });

  const staff2 = await prisma.user.upsert({
    where: { email: "priya.nair@agency.com" },
    update: {},
    create: {
      email: "priya.nair@agency.com",
      passwordHash: staffPasswordHash,
      name: "Priya Nair",
      phone: "+91 97110 33445",
      jobTitle: "Leasing & Property Manager",
      role: Role.STAFF,
      status: AccountStatus.ACTIVE,
      notes: "Oversees rental properties, rent collections and agreements",
    },
  });

  console.log("Users created:", owner.email, staff1.email, staff2.email);

  // 3. Create Contacts (Owners, Buyers, Tenants)
  const contactOwner1 = await prisma.contact.create({
    data: {
      name: "Sunil Deshmukh",
      phone: "+91 94220 55667",
      email: "sunil.deshmukh@gmail.com",
      type: ContactType.PROPERTY_OWNER,
      address: "14 Golden Enclave, Baner Road",
      notes: "Promoter & Developer of Horizon Heights Tower A",
      assignedToId: owner.id,
      createdById: owner.id,
    },
  });

  const contactOwner2 = await prisma.contact.create({
    data: {
      name: "Rameshwar Patil",
      phone: "+91 99230 44556",
      email: "rpatil.farms@rediffmail.com",
      type: ContactType.LANDOWNER,
      address: "Gat No 124, Hinjawadi Phase 3",
      notes: "Owns 2.5 acres agricultural/NA commercial land",
      assignedToId: staff1.id,
      createdById: staff1.id,
    },
  });

  const contactBuyer1 = await prisma.contact.create({
    data: {
      name: "Vikram Malhotra",
      phone: "+91 98190 77889",
      email: "vikram.m@techcorp.com",
      type: ContactType.BUYER,
      address: "Flat 402, Green Acre Soc, Aundh",
      notes: "Looking for 3BHK high-rise apartment in Baner",
      assignedToId: staff1.id,
      createdById: staff1.id,
    },
  });

  const contactBuyer2 = await prisma.contact.create({
    data: {
      name: "Rahul Joshi",
      phone: "+91 98221 44332",
      email: "rahul.joshi@infosys.com",
      type: ContactType.BUYER,
      address: "Balewadi High Street",
      notes: "First-time home buyer, seeking 2BHK flat under 90L",
      assignedToId: staff1.id,
      createdById: staff1.id,
    },
  });

  const contactTenant1 = await prisma.contact.create({
    data: {
      name: "Ananya Sen",
      phone: "+91 98300 22334",
      email: "ananya.sen@designstudio.in",
      type: ContactType.TENANT,
      address: "Hinjawadi IT Park Area",
      notes: "Software consultant, 1-year tenancy agreement",
      assignedToId: staff2.id,
      createdById: staff2.id,
    },
  });

  // 4. Create Properties
  const building1 = await prisma.property.create({
    data: {
      name: "Horizon Heights Tower A",
      type: PropertyType.BUILDING,
      address: "Plot 45, Sector 2, Baner",
      locality: "Baner",
      city: "Pune",
      state: "Maharashtra",
      ownerId: contactOwner1.id,
      status: PropertyStatus.AVAILABLE,
      description: "Modern 12-storey residential tower. Exclusive agency sales mandates for 8 premium units.",
      assignedToId: staff1.id,
      exclusiveSellingActive: true,
      exclusiveAgreementStart: new Date("2026-01-01"),
      exclusiveAgreementEnd: new Date("2026-12-31"),
    },
  });

  const flat101 = await prisma.property.create({
    data: {
      name: "Flat 101, Horizon Heights",
      type: PropertyType.FLAT,
      parentBuildingId: building1.id,
      address: "Flat 101, 1st Floor, Horizon Heights Tower A",
      locality: "Baner",
      city: "Pune",
      state: "Maharashtra",
      area: 1250.00,
      areaUnit: "sq ft",
      askingPrice: 8500000.00,
      ownerId: contactOwner1.id,
      status: PropertyStatus.AVAILABLE,
      description: "Spacious 2BHK east-facing apartment with modular kitchen.",
      assignedToId: staff1.id,
      exclusiveSellingActive: true,
    },
  });

  const flat102 = await prisma.property.create({
    data: {
      name: "Flat 102, Horizon Heights",
      type: PropertyType.FLAT,
      parentBuildingId: building1.id,
      address: "Flat 102, 1st Floor, Horizon Heights Tower A",
      locality: "Baner",
      city: "Pune",
      state: "Maharashtra",
      area: 1650.00,
      areaUnit: "sq ft",
      askingPrice: 12500000.00,
      ownerId: contactOwner1.id,
      status: PropertyStatus.BOOKED,
      description: "Luxury 3BHK garden-view apartment.",
      assignedToId: staff1.id,
      exclusiveSellingActive: true,
    },
  });

  const landPlot = await prisma.property.create({
    data: {
      name: "Hinjawadi Commercial / Mixed-Use Land Parcel",
      type: PropertyType.LAND,
      address: "Survey No 88, Near Megapolis Circle",
      locality: "Hinjawadi Phase 3",
      city: "Pune",
      state: "Maharashtra",
      area: 2.50,
      areaUnit: "acres",
      askingPrice: 45000000.00,
      ownerId: contactOwner2.id,
      status: PropertyStatus.AVAILABLE,
      description: "Prime road-touch parcel suitable for logistics or commercial tech warehouse.",
      assignedToId: owner.id,
    },
  });

  const rentalProp1 = await prisma.property.create({
    data: {
      name: "Cosy Studio Apartment - Silver Oaks",
      type: PropertyType.RENTAL_PROPERTY,
      address: "Flat 304, Silver Oaks Residency, Wakad",
      locality: "Wakad",
      city: "Pune",
      state: "Maharashtra",
      area: 650.00,
      areaUnit: "sq ft",
      monthlyRent: 22000.00,
      ownerId: contactOwner1.id,
      status: PropertyStatus.BOOKED,
      description: "Fully furnished 1BHK apartment managed exclusively by agency.",
      assignedToId: staff2.id,
    },
  });

  // 5. Create Leads & Sales Funnel Data
  const lead1 = await prisma.lead.create({
    data: {
      contactId: contactBuyer1.id,
      source: LeadSource.WEBSITE,
      sourceDetail: "Google Organic Search - Horizon Heights Baner",
      interestedType: PropertyType.FLAT,
      stage: FunnelStage.BOOKED,
      qualificationStatus: "QUALIFIED",
      budgetMin: 11000000.00,
      budgetMax: 13000000.00,
      preferredLocation: "Baner, Balewadi",
      preferredConfig: "3 BHK",
      buyingTimeline: "IMMEDIATE",
      purposeOfPurchase: "SELF_USE",
      lastContactDate: new Date(),
      nextAction: "Collect loan sanction documents",
      assignedToId: staff1.id,
      createdById: staff1.id,
      notes: "Enquired via agency website for 3BHK flat at Horizon Heights. Has paid token.",
    },
  });

  const lead2 = await prisma.lead.create({
    data: {
      contactId: contactBuyer2.id,
      source: LeadSource.META_ADS,
      sourceDetail: "FB Baner Luxury Living Campaign Jan 2026",
      interestedType: PropertyType.FLAT,
      stage: FunnelStage.SITE_VISIT_SCHEDULED,
      qualificationStatus: "QUALIFIED",
      budgetMin: 8000000.00,
      budgetMax: 9000000.00,
      preferredLocation: "Baner",
      preferredConfig: "2 BHK",
      buyingTimeline: "1_MONTH",
      purposeOfPurchase: "SELF_USE",
      lastContactDate: new Date(),
      nextAction: "Conduct site visit tomorrow 11:30 AM",
      assignedToId: staff1.id,
      createdById: staff1.id,
      notes: "Interested in Flat 101. Pre-approved loan with ICICI Bank.",
    },
  });

  // Link Property Interests
  await prisma.leadPropertyInterest.createMany({
    data: [
      { leadId: lead1.id, propertyId: flat102.id, notes: "Booked Flat 102" },
      { leadId: lead2.id, propertyId: flat101.id, notes: "Primary interest 2BHK" },
    ],
  });

  // Lead Stage History
  await prisma.leadStageHistory.createMany({
    data: [
      {
        leadId: lead1.id,
        fromStage: null,
        toStage: FunnelStage.NEW_LEAD,
        reason: "Initial web inquiry received",
        changedById: staff1.id,
        createdAt: new Date(Date.now() - 7 * 86400000),
      },
      {
        leadId: lead1.id,
        fromStage: FunnelStage.NEW_LEAD,
        toStage: FunnelStage.CONTACTED,
        reason: "Qualification call completed",
        changedById: staff1.id,
        createdAt: new Date(Date.now() - 6 * 86400000),
      },
      {
        leadId: lead1.id,
        fromStage: FunnelStage.CONTACTED,
        toStage: FunnelStage.SITE_VISIT_COMPLETED,
        reason: "Site visit with family attended",
        changedById: staff1.id,
        createdAt: new Date(Date.now() - 4 * 86400000),
      },
      {
        leadId: lead1.id,
        fromStage: FunnelStage.SITE_VISIT_COMPLETED,
        toStage: FunnelStage.BOOKED,
        reason: "Token of Rs 2,00,000 paid for Flat 102",
        changedById: staff1.id,
        createdAt: new Date(Date.now() - 1 * 86400000),
      },
      {
        leadId: lead2.id,
        fromStage: null,
        toStage: FunnelStage.NEW_LEAD,
        reason: "Meta Ads lead captured",
        changedById: staff1.id,
        createdAt: new Date(Date.now() - 2 * 86400000),
      },
      {
        leadId: lead2.id,
        fromStage: FunnelStage.NEW_LEAD,
        toStage: FunnelStage.SITE_VISIT_SCHEDULED,
        reason: "Scheduled physical visit for Flat 101",
        changedById: staff1.id,
        createdAt: new Date(Date.now() - 1 * 86400000),
      },
    ],
  });

  // 6. Call Logs
  await prisma.callLog.createMany({
    data: [
      {
        leadId: lead1.id,
        staffId: staff1.id,
        outcome: CallOutcome.ANSWERED,
        callTime: new Date(Date.now() - 6 * 86400000),
        interestLevel: "HIGH",
        notes: "Buyer confirmed budget of 1.25 Cr. Very interested in higher floor garden view.",
        nextAction: "Schedule site visit",
      },
      {
        leadId: lead2.id,
        staffId: staff1.id,
        outcome: CallOutcome.ANSWERED,
        callTime: new Date(Date.now() - 1 * 86400000),
        interestLevel: "HIGH",
        notes: "Discussed carpet area of Flat 101. Buyer agreed to visit tomorrow morning.",
        nextAction: "Meet at site entrance",
      },
    ],
  });

  // 7. Site Visits
  const visit1 = await prisma.siteVisit.create({
    data: {
      leadId: lead1.id,
      propertyId: flat102.id,
      staffId: staff1.id,
      scheduledDate: new Date(Date.now() - 4 * 86400000),
      status: SiteVisitStatus.COMPLETED,
      buyerFeedback: "Lived the layout, sunlight and amenities.",
      objections: "Requested slight discount on asking price.",
      nextAction: "Initiated negotiation",
    },
  });

  const visit2 = await prisma.siteVisit.create({
    data: {
      leadId: lead2.id,
      propertyId: flat101.id,
      staffId: staff1.id,
      scheduledDate: new Date(Date.now() + 86400000),
      status: SiteVisitStatus.SCHEDULED,
      notes: "Client arriving with spouse at 11:30 AM.",
      nextAction: "Show sample modular kitchen and balcony view",
    },
  });

  // 8. Follow-up Reminders
  await prisma.followUp.createMany({
    data: [
      {
        leadId: lead1.id,
        assignedToId: staff1.id,
        createdById: owner.id,
        dueDate: new Date(Date.now() + 86400000),
        actionType: FollowUpActionType.DOCUMENT_COLLECTION,
        description: "Collect loan sanction documents from Vikram Malhotra for Flat 102",
        status: FollowUpStatus.PENDING,
      },
      {
        leadId: lead2.id,
        assignedToId: staff1.id,
        createdById: staff1.id,
        dueDate: new Date(Date.now() + 86400000),
        actionType: FollowUpActionType.SITE_VISIT,
        description: "Conduct physical site visit for Flat 101 Horizon Heights",
        status: FollowUpStatus.PENDING,
      },
      {
        leadId: lead1.id,
        assignedToId: staff1.id,
        createdById: staff1.id,
        dueDate: new Date(Date.now() - 2 * 86400000),
        actionType: FollowUpActionType.CALL,
        description: "Discuss price negotiation offer with owner Sunil Deshmukh",
        status: FollowUpStatus.COMPLETED,
        completedAt: new Date(Date.now() - 2 * 86400000),
        outcomeNotes: "Owner agreed to 1.22 Cr final price.",
      },
    ],
  });

  // 9. Deals & Bookings
  const deal1 = await prisma.deal.create({
    data: {
      propertyId: flat102.id,
      buyerId: contactBuyer1.id,
      leadId: lead1.id,
      assignedToId: staff1.id,
      dealType: DealType.FLAT_SALE,
      status: DealStatus.BOOKED,
      askingPrice: 12500000.00,
      agreedPrice: 12200000.00,
      tokenAmount: 200000.00,
      expectedCommission: 244000.00, // 2%
      commissionReceived: 50000.00,
      expectedClosingDate: new Date(Date.now() + 30 * 86400000),
      notes: "Token received. Loan sanction in progress with HDFC Bank.",
    },
  });

  // 10. Rental Agreement & Rent Collections
  const now = new Date();
  const currentMonth = now.getMonth() + 1;
  const currentYear = now.getFullYear();

  const rentalAgreement1 = await prisma.rentalAgreement.create({
    data: {
      propertyId: rentalProp1.id,
      tenantId: contactTenant1.id,
      assignedToId: staff2.id,
      startDate: new Date("2026-01-01"),
      endDate: new Date("2026-12-31"),
      monthlyRent: 22000.00,
      securityDeposit: 66000.00,
      rentDueDay: 5,
      status: RentalAgreementStatus.ACTIVE,
      notes: "11-month registered lease agreement.",
    },
  });

  const rentPaymentMonth = await prisma.rentPayment.create({
    data: {
      rentalAgreementId: rentalAgreement1.id,
      periodMonth: currentMonth,
      periodYear: currentYear,
      amountDue: 22000.00,
      dueDate: new Date(currentYear, currentMonth - 1, 5),
    },
  });

  await prisma.rentCollection.create({
    data: {
      rentPaymentId: rentPaymentMonth.id,
      amountPaid: 15000.00,
      paymentDate: new Date(),
      paymentMethod: PaymentMethod.UPI,
      referenceNote: "UPI Txn #9910482029 - Partial rent paid, remaining 7000 due next week",
      collectedById: staff2.id,
    },
  });

  // 11. Tasks
  await prisma.task.createMany({
    data: [
      {
        title: "Call Vikram Malhotra regarding Flat 102 bank sanction",
        description: "Verify if HDFC home loan approval letter has been issued.",
        assignedToId: staff1.id,
        createdById: owner.id,
        contactId: contactBuyer1.id,
        propertyId: flat102.id,
        dealId: deal1.id,
        dueDate: new Date(),
        priority: TaskPriority.HIGH,
        status: TaskStatus.PENDING,
      },
      {
        title: "Arrange physical site visit for Plot 88 Hinjawadi",
        description: "Prospective warehousing investor coming from Mumbai.",
        assignedToId: staff1.id,
        createdById: owner.id,
        propertyId: landPlot.id,
        dueDate: new Date(Date.now() + 2 * 86400000),
        priority: TaskPriority.NORMAL,
        status: TaskStatus.IN_PROGRESS,
      },
      {
        title: "Collect remaining rent balance (Rs 7,000) from Ananya Sen",
        description: "Follow up for pending balance of current month rent.",
        assignedToId: staff2.id,
        createdById: staff2.id,
        contactId: contactTenant1.id,
        propertyId: rentalProp1.id,
        rentalId: rentalAgreement1.id,
        dueDate: new Date(Date.now() + 86400000),
        priority: TaskPriority.HIGH,
        status: TaskStatus.PENDING,
      },
      {
        title: "Renew exclusive selling agreement for Horizon Heights",
        description: "Review remaining flat inventory with builder Sunil Deshmukh.",
        assignedToId: owner.id,
        createdById: owner.id,
        contactId: contactOwner1.id,
        propertyId: building1.id,
        dueDate: new Date(Date.now() + 15 * 86400000),
        priority: TaskPriority.NORMAL,
        status: TaskStatus.PENDING,
      },
    ],
  });

  // 12. Expenses
  await prisma.expense.createMany({
    data: [
      {
        date: new Date(),
        category: "Marketing & Hoardings",
        amount: 8500.00,
        description: "Directional sign boards printed for Horizon Heights project site",
        propertyId: building1.id,
        createdById: owner.id,
      },
      {
        date: new Date(Date.now() - 3 * 86400000),
        category: "Office Supplies & Fuel",
        amount: 2400.00,
        description: "Staff fuel allowance for client site visits",
        createdById: staff1.id,
      },
    ],
  });

  // 13. Activities
  await prisma.activity.createMany({
    data: [
      {
        leadId: lead1.id,
        userId: staff1.id,
        type: ActivityType.LEAD_CREATED,
        description: "Created lead opportunity for Vikram Malhotra from website enquiry",
      },
      {
        leadId: lead1.id,
        userId: staff1.id,
        type: ActivityType.CALL_LOGGED,
        description: "Logged phone call: Answered, highly interested in 3BHK",
      },
      {
        leadId: lead1.id,
        propertyId: flat102.id,
        userId: staff1.id,
        type: ActivityType.PROPERTY_LINKED,
        description: "Linked Flat 102 Horizon Heights to buyer preferences",
      },
      {
        leadId: lead1.id,
        userId: staff1.id,
        type: ActivityType.SITE_VISIT_COMPLETED,
        description: "Conducted physical site visit for Flat 102 Horizon Heights",
      },
      {
        leadId: lead1.id,
        dealId: deal1.id,
        userId: staff1.id,
        type: ActivityType.DEAL_CREATED,
        description: "Initiated booking deal for Flat 102 at agreed price Rs 1.22 Cr",
      },
      {
        leadId: lead2.id,
        userId: staff1.id,
        type: ActivityType.LEAD_CREATED,
        description: "Created lead opportunity for Rahul Joshi from Meta Ads campaign",
      },
      {
        leadId: lead2.id,
        userId: staff1.id,
        type: ActivityType.SITE_VISIT_SCHEDULED,
        description: "Scheduled site visit for Flat 101 tomorrow at 11:30 AM",
      },
    ],
  });

  // 14. Activity Logs (system-wide)
  await prisma.activityLog.createMany({
    data: [
      {
        userId: owner.id,
        action: "PROPERTY_CREATED",
        entityType: "Property",
        entityId: building1.id,
        description: "Added new residential building: Horizon Heights Tower A",
      },
      {
        userId: staff1.id,
        action: "DEAL_BOOKED",
        entityType: "Deal",
        entityId: deal1.id,
        description: "Booked Flat 102 for Vikram Malhotra. Token Rs 2,00,000 recorded.",
      },
      {
        userId: staff2.id,
        action: "RENT_COLLECTED",
        entityType: "RentCollection",
        entityId: rentPaymentMonth.id,
        description: "Collected partial rent of Rs 15,000 via UPI from Ananya Sen",
      },
    ],
  });

  console.log("Database seeded successfully with comprehensive agency sales funnel data!");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
