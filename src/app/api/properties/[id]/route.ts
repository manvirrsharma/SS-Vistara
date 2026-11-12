import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuth, requirePermission } from "@/lib/auth";
import { logActivity } from "@/lib/activity";
import { hasPermission } from "@/lib/permissions";

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await requireAuth();
    if (!hasPermission(user.role, "properties", "view")) {
      return NextResponse.json({ error: "FORBIDDEN" }, { status: 403 });
    }
    const { id } = await params;
    const property = await prisma.property.findUnique({
      where: { id },
      include: {
        project: true,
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
    const status = error.message === "UNAUTHORIZED" ? 401 : 500;
    return NextResponse.json({ error: error.message }, { status });
  }
}

export async function PUT(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await requirePermission("properties", "edit");
    const { id } = await params;
    const data = await req.json();

    const existing = await prisma.property.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json({ error: "Property not found" }, { status: 404 });
    }

    // Check project / unit number uniqueness if unitNumber is updated or projectId is updated
    const targetProjectId = data.projectId !== undefined ? data.projectId : existing.projectId;
    const targetUnitNumber = data.unitNumber !== undefined ? data.unitNumber?.trim() : existing.unitNumber;

    if (targetProjectId && targetUnitNumber) {
      const duplicate = await prisma.property.findFirst({
        where: {
          id: { not: id },
          projectId: targetProjectId,
          unitNumber: { equals: targetUnitNumber, mode: "insensitive" },
        },
      });
      if (duplicate) {
        return NextResponse.json(
          { error: `Unit number '${targetUnitNumber}' is already taken in this project.` },
          { status: 400 }
        );
      }
    }

    const updated = await prisma.property.update({
      where: { id },
      data: {
        name: data.name !== undefined ? data.name.trim() : existing.name,
        projectId: data.projectId !== undefined ? (data.projectId || null) : existing.projectId,
        unitNumber: data.unitNumber !== undefined ? (data.unitNumber?.trim() || null) : existing.unitNumber,
        floorNumber: data.floorNumber !== undefined ? (data.floorNumber !== null && data.floorNumber !== "" ? parseInt(String(data.floorNumber), 10) : null) : existing.floorNumber,
        type: data.type || existing.type,
        parentBuildingId: data.parentBuildingId !== undefined ? (data.parentBuildingId || null) : existing.parentBuildingId,
        address: data.address !== undefined ? data.address.trim() : existing.address,
        locality: data.locality !== undefined ? data.locality.trim() : existing.locality,
        city: data.city !== undefined ? data.city.trim() : existing.city,
        state: data.state || existing.state,
        area: data.area !== undefined ? (data.area ? parseFloat(data.area) : null) : existing.area,
        areaUnit: data.areaUnit || existing.areaUnit,
        askingPrice: data.askingPrice !== undefined ? (data.askingPrice ? parseFloat(data.askingPrice) : null) : existing.askingPrice,
        monthlyRent: data.monthlyRent !== undefined ? (data.monthlyRent ? parseFloat(data.monthlyRent) : null) : existing.monthlyRent,
        ownerId: data.ownerId !== undefined ? (data.ownerId || null) : existing.ownerId,
        assignedToId: data.assignedToId !== undefined ? (data.assignedToId || null) : existing.assignedToId,
        status: data.status || existing.status,
        description: data.description !== undefined ? data.description : existing.description,
        images: Array.isArray(data.images) ? data.images : existing.images,
        videos: Array.isArray(data.videos) ? data.videos : existing.videos,
        driveLinks: Array.isArray(data.driveLinks) ? data.driveLinks : existing.driveLinks,
        exclusiveSellingActive: data.exclusiveSellingActive !== undefined ? data.exclusiveSellingActive : existing.exclusiveSellingActive,
        exclusiveAgreementStart: data.exclusiveAgreementStart ? new Date(data.exclusiveAgreementStart) : (data.exclusiveAgreementStart === null ? null : existing.exclusiveAgreementStart),
        exclusiveAgreementEnd: data.exclusiveAgreementEnd ? new Date(data.exclusiveAgreementEnd) : (data.exclusiveAgreementEnd === null ? null : existing.exclusiveAgreementEnd),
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
    if (error.message === "UNAUTHORIZED") {
      return NextResponse.json({ error: "Authentication required" }, { status: 401 });
    }
    if (error.message.startsWith("FORBIDDEN")) {
      return NextResponse.json({ error: error.message }, { status: 403 });
    }
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await requirePermission("properties", "delete");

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
