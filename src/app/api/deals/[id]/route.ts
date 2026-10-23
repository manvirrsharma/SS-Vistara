import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/auth";
import { hasPermission, getResourceScope } from "@/lib/permissions";
import { updateDealStatusSafe } from "@/lib/funnel/dealService";

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await requireAuth();

    if (!hasPermission(user.role, "deals", "view")) {
      return NextResponse.json(
        { error: `FORBIDDEN: Role '${user.role}' lacks permission to view deals.` },
        { status: 403 }
      );
    }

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

    const scope = getResourceScope(user.role, "deals", "view");
    if (scope === "ASSIGNED_ONLY" && deal.assignedToId !== user.id) {
      return NextResponse.json(
        { error: "FORBIDDEN: You do not have access to view this deal." },
        { status: 403 }
      );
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

    if (!hasPermission(user.role, "deals", "edit")) {
      return NextResponse.json(
        { error: `FORBIDDEN: Role '${user.role}' lacks permission to update deals.` },
        { status: 403 }
      );
    }

    const { id } = await params;
    const data = await req.json();

    const existingDeal = await prisma.deal.findUnique({
      where: { id },
      include: { property: true },
    });

    if (!existingDeal) {
      return NextResponse.json({ error: "Deal not found" }, { status: 404 });
    }

    // Role check and scoping
    const scope = getResourceScope(user.role, "deals", "edit");
    if (scope === "ASSIGNED_ONLY" && existingDeal.assignedToId !== user.id) {
      return NextResponse.json({ error: "FORBIDDEN: You cannot modify deals assigned to another staff member." }, { status: 403 });
    }

    const updated = await updateDealStatusSafe({
      dealId: id,
      targetStatus: data.status || existingDeal.status,
      actorId: user.id,
      agreedPrice: data.agreedPrice !== undefined ? data.agreedPrice : undefined,
      tokenAmount: data.tokenAmount !== undefined ? data.tokenAmount : undefined,
      expectedCommission: data.expectedCommission !== undefined ? data.expectedCommission : undefined,
      commissionReceived: data.commissionReceived !== undefined ? data.commissionReceived : undefined,
      expectedClosingDate: data.expectedClosingDate ? new Date(data.expectedClosingDate) : undefined,
      actualClosingDate: data.actualClosingDate ? new Date(data.actualClosingDate) : undefined,
      cancellationReason: data.cancellationReason || data.notes || undefined,
      notes: data.notes !== undefined ? data.notes : undefined,
    });

    return NextResponse.json({ success: true, deal: updated });
  } catch (error: any) {
    console.error("PUT /api/deals/[id] error:", error);
    const isConflict = error.message && error.message.includes("INVENTORY_CONFLICT");
    return NextResponse.json(
      { error: error.message || "Failed to update deal" },
      { status: isConflict ? 400 : 500 }
    );
  }
}
