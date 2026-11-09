import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requirePermission } from "@/lib/auth";
import { logActivity } from "@/lib/activity";
import { PropertyStatus } from "@prisma/client";

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await requirePermission("properties", "edit");
    const { id } = await params;
    const body = await req.json();

    const { status } = body;

    const validStatuses: PropertyStatus[] = ["AVAILABLE", "BOOKED", "ON_HOLD", "SOLD", "INACTIVE"];
    if (!validStatuses.includes(status)) {
      return NextResponse.json(
        { error: `Invalid status. Must be one of: ${validStatuses.join(", ")}` },
        { status: 400 }
      );
    }

    const property = await prisma.property.findUnique({
      where: { id },
      select: { id: true, name: true, status: true },
    });

    if (!property) {
      return NextResponse.json({ error: "Property record not found" }, { status: 404 });
    }

    const updated = await prisma.property.update({
      where: { id },
      data: { status },
      select: { id: true, name: true, status: true, updatedAt: true },
    });

    await logActivity({
      userId: user.id,
      action: "PROPERTY_UPDATED",
      entityType: "Property",
      entityId: updated.id,
      description: `Quick status updated for "${updated.name}" from ${property.status} to ${status}`,
    });

    return NextResponse.json({ success: true, property: updated });
  } catch (error: any) {
    console.error("Status update error:", error);
    return NextResponse.json(
      { error: error.message || "Failed to update status" },
      { status: 500 }
    );
  }
}

