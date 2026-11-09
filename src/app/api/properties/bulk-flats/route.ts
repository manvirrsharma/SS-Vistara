import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requirePermission } from "@/lib/auth";
import { logActivity } from "@/lib/activity";
import { PropertyStatus } from "@prisma/client";

interface FlatUpdateItem {
  id: string;
  unitNumber?: string;
  floorNumber?: number | null;
  askingPrice?: number | null;
  monthlyRent?: number | null;
  area?: number | null;
  status?: PropertyStatus;
}

export async function PUT(req: NextRequest) {
  try {
    const user = await requirePermission("properties", "edit");
    const body = await req.json();
    const { updates }: { updates: FlatUpdateItem[] } = body;

    if (!Array.isArray(updates) || updates.length === 0) {
      return NextResponse.json({ error: "No flats provided for update" }, { status: 400 });
    }

    // Execute bulk update in a transaction
    const updateOps = updates.map((item) => {
      const data: any = {};
      if (item.unitNumber !== undefined) data.unitNumber = item.unitNumber.trim();
      if (item.floorNumber !== undefined) data.floorNumber = item.floorNumber;
      if (item.askingPrice !== undefined) data.askingPrice = item.askingPrice;
      if (item.monthlyRent !== undefined) data.monthlyRent = item.monthlyRent;
      if (item.area !== undefined) data.area = item.area;
      if (item.status !== undefined) data.status = item.status;

      return prisma.property.update({
        where: { id: item.id },
        data,
      });
    });

    const results = await prisma.$transaction(updateOps);

    await logActivity({
      userId: user.id,
      action: "PROPERTY_UPDATED",
      entityType: "Property",
      entityId: updates[0]?.id || "BULK",
      description: `Bulk updated ${results.length} flat records via Bulk Flats Editor.`,
    });

    return NextResponse.json({ success: true, count: results.length });
  } catch (error: any) {
    console.error("Bulk flats update error:", error);
    return NextResponse.json(
      { error: error.message || "Failed to bulk update flats" },
      { status: 500 }
    );
  }
}

