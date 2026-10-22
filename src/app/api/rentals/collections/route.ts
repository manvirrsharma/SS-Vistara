import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/auth";
import { logActivity } from "@/lib/activity";

export async function POST(req: NextRequest) {
  try {
    const user = await requireAuth();
    const data = await req.json();

    if (!data.rentalAgreementId || !data.amountPaid || !data.paymentDate) {
      return NextResponse.json(
        { error: "Agreement, amount paid and payment date are required." },
        { status: 400 }
      );
    }

    const agreement = await prisma.rentalAgreement.findUnique({
      where: { id: data.rentalAgreementId },
      include: { property: true },
    });

    if (!agreement) {
      return NextResponse.json({ error: "Rental agreement not found" }, { status: 404 });
    }

    const periodMonth = data.periodMonth || new Date(data.paymentDate).getMonth() + 1;
    const periodYear = data.periodYear || new Date(data.paymentDate).getFullYear();

    // Upsert the monthly rent obligation payment
    const rentPayment = await prisma.rentPayment.upsert({
      where: {
        rentalAgreementId_periodYear_periodMonth: {
          rentalAgreementId: agreement.id,
          periodYear,
          periodMonth,
        },
      },
      update: {},
      create: {
        rentalAgreementId: agreement.id,
        periodMonth,
        periodYear,
        amountDue: agreement.monthlyRent,
        dueDate: new Date(periodYear, periodMonth - 1, agreement.rentDueDay || 1),
      },
    });

    // Create the individual collection payment record
    const collection = await prisma.rentCollection.create({
      data: {
        rentPaymentId: rentPayment.id,
        amountPaid: data.amountPaid,
        paymentDate: new Date(data.paymentDate),
        paymentMethod: data.paymentMethod || "UPI",
        referenceNote: data.referenceNote || null,
        collectedById: user.id,
      },
    });

    await logActivity({
      userId: user.id,
      action: "RENT_COLLECTED",
      entityType: "RentCollection",
      entityId: collection.id,
      description: `Collected ₹${data.amountPaid} via ${data.paymentMethod} for ${agreement.property.name} (${periodMonth}/${periodYear})`,
    });

    return NextResponse.json({ success: true, collection });
  } catch (error: any) {
    console.error("Rent collection error:", error);
    return NextResponse.json({ error: error.message || "Failed to record rent collection" }, { status: 500 });
  }
}
