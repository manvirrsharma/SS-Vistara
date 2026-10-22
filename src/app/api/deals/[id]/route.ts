import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/auth";

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await requireAuth();
    const { id } = await params;

    const deal = await prisma.deal.findUnique({
      where: { id },
      include: {
        property: true,
        buyer: true,
        lead: true,
        assignedTo: { select: { id: true, name: true, email: true } },
        documents: true,
        tasks: {
          include: { assignedTo: { select: { name: true } } },
          orderBy: { dueDate: "asc" },
        },
      },
    });

    if (!deal) {
      return NextResponse.json({ error: "Deal not found" }, { status: 404 });
    }

    return NextResponse.json(deal);
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 401 });
  }
}

export async function PUT(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await requireAuth();
    const { id } = await params;
    const data = await req.json();

    const existingDeal = await prisma.deal.findUnique({
      where: { id },
      include: { property: true },
    });

    if (!existingDeal) {
      return NextResponse.json({ error: "Deal not found" }, { status: 404 });
    }

    // Role check
    if (user.role !== "OWNER" && existingDeal.assignedToId !== user.id) {
      return NextResponse.json({ error: "Not authorized to update this deal" }, { status: 403 });
    }

    // Booking conflict check if status is changing to BOOKED or CLOSED
    if (
      (data.status === "BOOKED" || data.status === "CLOSED") &&
      existingDeal.status !== "BOOKED" &&
      existingDeal.status !== "CLOSED"
    ) {
      const conflictingBooking = await prisma.deal.findFirst({
        where: {
          propertyId: existingDeal.propertyId,
          id: { not: id },
          status: { in: ["BOOKED", "CLOSED"] },
        },
      });

      if (conflictingBooking) {
        return NextResponse.json(
          { error: "Another active booking already exists on this property." },
          { status: 400 }
        );
      }
    }

    const updated = await prisma.$transaction(async (tx) => {
      const deal = await tx.deal.update({
        where: { id },
        data: {
          status: data.status,
          agreedPrice: data.agreedPrice !== undefined ? data.agreedPrice : undefined,
          tokenAmount: data.tokenAmount !== undefined ? data.tokenAmount : undefined,
          expectedCommission: data.expectedCommission !== undefined ? data.expectedCommission : undefined,
          commissionReceived: data.commissionReceived !== undefined ? data.commissionReceived : undefined,
          expectedClosingDate: data.expectedClosingDate ? new Date(data.expectedClosingDate) : undefined,
          actualClosingDate: data.status === "CLOSED" ? new Date() : undefined,
          notes: data.notes !== undefined ? data.notes : undefined,
        },
      });

      // Update Property Availability State accordingly:
      if (data.status === "CANCELLED") {
        await tx.property.update({
          where: { id: existingDeal.propertyId },
          data: { status: "AVAILABLE" },
        });

        if (existingDeal.leadId) {
          await tx.lead.update({
            where: { id: existingDeal.leadId },
            data: { stage: "FOLLOW_UP_NEGOTIATION" },
          });

          await tx.leadStageHistory.create({
            data: {
              leadId: existingDeal.leadId,
              fromStage: "BOOKED",
              toStage: "FOLLOW_UP_NEGOTIATION",
              reason: "Booking cancelled, deal released",
              changedById: user.id,
            },
          });
        }
      } else if (data.status === "BOOKED") {
        await tx.property.update({
          where: { id: existingDeal.propertyId },
          data: { status: "BOOKED" },
        });

        if (existingDeal.leadId) {
          await tx.lead.update({
            where: { id: existingDeal.leadId },
            data: { stage: "BOOKED" },
          });
        }
      } else if (data.status === "CLOSED") {
        await tx.property.update({
          where: { id: existingDeal.propertyId },
          data: { status: "SOLD" },
        });

        if (existingDeal.leadId) {
          await tx.lead.update({
            where: { id: existingDeal.leadId },
            data: { stage: "CLOSED_WON" },
          });

          await tx.leadStageHistory.create({
            data: {
              leadId: existingDeal.leadId,
              fromStage: "BOOKED",
              toStage: "CLOSED_WON",
              reason: `Final settlement completed at agreed price Rs ${data.agreedPrice || existingDeal.agreedPrice}`,
              changedById: user.id,
            },
          });
        }
      }

      await tx.activity.create({
        data: {
          leadId: existingDeal.leadId,
          propertyId: existingDeal.propertyId,
          dealId: id,
          userId: user.id,
          type: data.status === "CLOSED" ? "DEAL_CLOSED" : data.status === "BOOKED" ? "BOOKING_UPDATED" : "OTHER",
          description: `Deal status updated to ${data.status} for ${existingDeal.property.name}`,
        },
      });

      return deal;
    });

    return NextResponse.json({ success: true, deal: updated });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
