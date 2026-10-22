import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/auth";

export async function GET(req: NextRequest) {
  try {
    const user = await requireAuth();
    const deals = await prisma.deal.findMany({
      where: user.role === "OWNER" ? {} : { assignedToId: user.id },
      orderBy: { updatedAt: "desc" },
      include: {
        property: true,
        buyer: true,
      },
    });
    return NextResponse.json(deals);
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 401 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const user = await requireAuth();
    const data = await req.json();

    if (!data.propertyId || !data.buyerId || !data.dealType || data.askingPrice === undefined) {
      return NextResponse.json(
        { error: "Property, buyer, deal type and asking price are required." },
        { status: 400 }
      );
    }

    const targetProperty = await prisma.property.findUnique({
      where: { id: data.propertyId },
    });

    if (!targetProperty) {
      return NextResponse.json({ error: "Property not found" }, { status: 404 });
    }

    // Safety rule: A property must not have multiple active bookings simultaneously!
    if (data.status === "BOOKED" || data.status === "CLOSED") {
      const activeBooking = await prisma.deal.findFirst({
        where: {
          propertyId: data.propertyId,
          status: { in: ["BOOKED", "CLOSED"] },
        },
      });

      if (activeBooking) {
        return NextResponse.json(
          {
            error:
              "This property already has an active booking or closed sale. It cannot be booked again until released.",
          },
          { status: 400 }
        );
      }
    }

    // Run transactionally to guarantee inventory and booking consistency
    const result = await prisma.$transaction(async (tx) => {
      const deal = await tx.deal.create({
        data: {
          propertyId: data.propertyId,
          buyerId: data.buyerId,
          leadId: data.leadId || null,
          assignedToId: data.assignedToId || user.id,
          dealType: data.dealType,
          status: data.status || "NEGOTIATION",
          askingPrice: data.askingPrice,
          agreedPrice: data.agreedPrice || null,
          tokenAmount: data.tokenAmount || null,
          expectedCommission: data.expectedCommission || null,
          commissionReceived: data.commissionReceived || null,
          expectedClosingDate: data.expectedClosingDate ? new Date(data.expectedClosingDate) : null,
          notes: data.notes || null,
        },
      });

      if (deal.status === "BOOKED") {
        await tx.property.update({
          where: { id: data.propertyId },
          data: { status: "BOOKED" },
        });

        if (data.leadId) {
          await tx.lead.update({
            where: { id: data.leadId },
            data: { stage: "BOOKED" },
          });

          await tx.leadStageHistory.create({
            data: {
              leadId: data.leadId,
              toStage: "BOOKED",
              reason: `Booked unit ${targetProperty.name} (Token: ${data.tokenAmount || 0})`,
              changedById: user.id,
            },
          });
        }
      } else if (deal.status === "CLOSED") {
        await tx.property.update({
          where: { id: data.propertyId },
          data: { status: "SOLD" },
        });

        if (data.leadId) {
          await tx.lead.update({
            where: { id: data.leadId },
            data: { stage: "CLOSED_WON" },
          });

          await tx.leadStageHistory.create({
            data: {
              leadId: data.leadId,
              toStage: "CLOSED_WON",
              reason: `Closed deal on ${targetProperty.name}`,
              changedById: user.id,
            },
          });
        }
      }

      await tx.activity.create({
        data: {
          leadId: data.leadId || null,
          propertyId: data.propertyId,
          dealId: deal.id,
          userId: user.id,
          type: "DEAL_CREATED",
          description: `Created deal for ${targetProperty.name} (Stage: ${deal.status})`,
        },
      });

      return deal;
    });

    return NextResponse.json({ success: true, deal: result });
  } catch (error: any) {
    console.error("Deal error:", error);
    return NextResponse.json({ error: error.message || "Failed to create deal" }, { status: 500 });
  }
}
