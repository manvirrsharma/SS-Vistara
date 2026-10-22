import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/auth";
import { logActivity } from "@/lib/activity";

export async function GET(req: NextRequest) {
  try {
    await requireAuth();
    const agreements = await prisma.rentalAgreement.findMany({
      orderBy: { createdAt: "desc" },
      include: {
        property: true,
        tenant: true,
        rentPayments: {
          include: { collections: true },
        },
      },
    });
    return NextResponse.json(agreements);
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 401 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const user = await requireAuth();
    const data = await req.json();

    if (!data.propertyId || !data.tenantId || !data.startDate || !data.endDate || !data.monthlyRent) {
      return NextResponse.json(
        { error: "Property, tenant, dates, and monthly rent are required." },
        { status: 400 }
      );
    }

    const agreement = await prisma.rentalAgreement.create({
      data: {
        propertyId: data.propertyId,
        tenantId: data.tenantId,
        assignedToId: data.assignedToId || user.id,
        startDate: new Date(data.startDate),
        endDate: new Date(data.endDate),
        monthlyRent: data.monthlyRent,
        securityDeposit: data.securityDeposit || null,
        rentDueDay: data.rentDueDay || 1,
        notes: data.notes || null,
      },
      include: { property: true },
    });

    // Mark the property as booked / occupied
    await prisma.property.update({
      where: { id: data.propertyId },
      data: { status: "BOOKED" },
    });

    await logActivity({
      userId: user.id,
      action: "RENTAL_AGREEMENT_CREATED",
      entityType: "RentalAgreement",
      entityId: agreement.id,
      description: `Registered rental agreement for ${agreement.property.name} at ₹${agreement.monthlyRent}/month`,
    });

    return NextResponse.json({ success: true, agreement });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || "Failed to create agreement" }, { status: 500 });
  }
}
