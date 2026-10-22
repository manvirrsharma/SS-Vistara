import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/auth";
import { logActivity } from "@/lib/activity";

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await requireAuth();
    const { id } = await params;
    const property = await prisma.property.findUnique({
      where: { id },
      include: {
        owner: true,
        assignedTo: { select: { id: true, name: true, email: true } },
        parentBuilding: true,
        flats: true,
        documents: true,
        deals: {
          include: {
            buyer: true,
            assignedTo: { select: { name: true } },
          },
        },
      },
    });

    if (!property) {
      return NextResponse.json({ error: "Property not found" }, { status: 404 });
    }

    return NextResponse.json(property);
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

    const existing = await prisma.property.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json({ error: "Property not found" }, { status: 404 });
    }

    const updated = await prisma.property.update({
      where: { id },
      data: {
        name: data.name,
        type: data.type,
        parentBuildingId: data.parentBuildingId || null,
        address: data.address,
        locality: data.locality,
        city: data.city,
        state: data.state,
        area: data.area || null,
        areaUnit: data.areaUnit || "sq ft",
        askingPrice: data.askingPrice || null,
        monthlyRent: data.monthlyRent || null,
        ownerId: data.ownerId || null,
        assignedToId: data.assignedToId || null,
        status: data.status,
        description: data.description || null,
        exclusiveSellingActive: data.exclusiveSellingActive || false,
        exclusiveAgreementStart: data.exclusiveAgreementStart || null,
        exclusiveAgreementEnd: data.exclusiveAgreementEnd || null,
      },
    });

    await logActivity({
      userId: user.id,
      action: "PROPERTY_UPDATED",
      entityType: "Property",
      entityId: updated.id,
      description: `Updated property details for ${updated.name}`,
    });

    return NextResponse.json({ success: true, property: updated });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await requireAuth();
    if (user.role !== "OWNER") {
      return NextResponse.json({ error: "Only agency owner can delete property records" }, { status: 403 });
    }

    const { id } = await params;

    // Check if property has dependent records
    const childFlats = await prisma.property.count({ where: { parentBuildingId: id } });
    if (childFlats > 0) {
      return NextResponse.json(
        { error: `Cannot delete building with ${childFlats} associated flat records. Please reassign or delete flats first.` },
        { status: 400 }
      );
    }

    const property = await prisma.property.delete({ where: { id } });

    await logActivity({
      userId: user.id,
      action: "PROPERTY_DELETED",
      entityType: "Property",
      entityId: id,
      description: `Deleted property record: ${property.name}`,
    });

    return NextResponse.json({ success: true });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
