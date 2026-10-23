import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/auth";
import { hasPermission, getResourceScope } from "@/lib/permissions";
import { createDealSafe } from "@/lib/funnel/dealService";

export async function GET(req: NextRequest) {
  try {
    const user = await requireAuth();

    if (!hasPermission(user.role, "deals", "view")) {
      return NextResponse.json(
        { error: `FORBIDDEN: Role '${user.role}' lacks permission to view deals.` },
        { status: 403 }
      );
    }

    const scope = getResourceScope(user.role, "deals", "view");
    const where: any = {};
    if (scope === "ASSIGNED_ONLY") {
      where.assignedToId = user.id;
    }

    const deals = await prisma.deal.findMany({
      where,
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

    if (!hasPermission(user.role, "deals", "create")) {
      return NextResponse.json(
        { error: `FORBIDDEN: Role '${user.role}' lacks permission to create deals.` },
        { status: 403 }
      );
    }

    const data = await req.json();

    if (!data.propertyId || !data.buyerId || !data.dealType || data.askingPrice === undefined) {
      return NextResponse.json(
        { error: "Property, buyer, deal type and asking price are required." },
        { status: 400 }
      );
    }

    const deal = await createDealSafe({
      propertyId: data.propertyId,
      buyerId: data.buyerId,
      leadId: data.leadId || null,
      assignedToId: data.assignedToId || user.id,
      dealType: data.dealType,
      status: data.status || "NEGOTIATION",
      askingPrice: parseFloat(data.askingPrice),
      agreedPrice: data.agreedPrice !== undefined && data.agreedPrice !== null ? parseFloat(data.agreedPrice) : null,
      tokenAmount: data.tokenAmount !== undefined && data.tokenAmount !== null ? parseFloat(data.tokenAmount) : null,
      expectedCommission: data.expectedCommission !== undefined && data.expectedCommission !== null ? parseFloat(data.expectedCommission) : null,
      commissionReceived: data.commissionReceived !== undefined && data.commissionReceived !== null ? parseFloat(data.commissionReceived) : null,
      expectedClosingDate: data.expectedClosingDate || null,
      notes: data.notes || null,
      createdById: user.id,
    });

    return NextResponse.json({ success: true, deal });
  } catch (error: any) {
    console.error("Deal creation error:", error);
    const isConflict = error.message && error.message.includes("INVENTORY_CONFLICT");
    return NextResponse.json(
      { error: error.message || "Failed to create deal" },
      { status: isConflict ? 400 : 500 }
    );
  }
}
