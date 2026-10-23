import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuth, requirePermission } from "@/lib/auth";
import { logActivity } from "@/lib/activity";
import { hasPermission } from "@/lib/permissions";

export async function GET(req: NextRequest) {
  try {
    const user = await requireAuth();
    if (!hasPermission(user.role, "properties", "view")) {
      return NextResponse.json({ error: "FORBIDDEN" }, { status: 403 });
    }
    const properties = await prisma.property.findMany({
      orderBy: { createdAt: "desc" },
      include: {
        project: { select: { id: true, name: true, code: true, status: true } },
      },
    });
    return NextResponse.json(properties);
  } catch (error: any) {
    const status = error.message === "UNAUTHORIZED" ? 401 : 500;
    return NextResponse.json({ error: error.message }, { status });
  }
}

export async function POST(req: NextRequest) {
  try {
    const user = await requirePermission("properties", "create");
    const data = await req.json();

    if (!data.name || !data.type || !data.address || !data.locality || !data.city) {
      return NextResponse.json(
        { error: "Name, type, address, locality and city are required." },
        { status: 400 }
      );
    }

    // Check project warning / validation if linked to a project
    if (data.projectId) {
      const project = await prisma.project.findUnique({
        where: { id: data.projectId },
      });
      if (!project) {
        return NextResponse.json({ error: "Selected project not found" }, { status: 400 });
      }

      // If unitNumber is provided, check for duplicates in the same project
      if (data.unitNumber && data.unitNumber.trim()) {
        const duplicateUnit = await prisma.property.findFirst({
          where: {
            projectId: data.projectId,
            unitNumber: { equals: data.unitNumber.trim(), mode: "insensitive" },
          },
        });
        if (duplicateUnit) {
          return NextResponse.json(
            { error: `Unit number '${data.unitNumber.trim()}' already exists in project '${project.name}'.` },
            { status: 400 }
          );
        }
      }
    }

    // Also check duplicate unit number in parentBuilding if parentBuildingId is given
    if (data.parentBuildingId && data.unitNumber && data.unitNumber.trim()) {
      const duplicateFlat = await prisma.property.findFirst({
        where: {
          parentBuildingId: data.parentBuildingId,
          unitNumber: { equals: data.unitNumber.trim(), mode: "insensitive" },
        },
      });
      if (duplicateFlat) {
        return NextResponse.json(
          { error: `Unit number '${data.unitNumber.trim()}' already exists in this building.` },
          { status: 400 }
        );
      }
    }

    const property = await prisma.property.create({
      data: {
        name: data.name.trim(),
        projectId: data.projectId || null,
        unitNumber: data.unitNumber?.trim() || null,
        floorNumber: data.floorNumber !== undefined && data.floorNumber !== null && data.floorNumber !== "" ? parseInt(String(data.floorNumber), 10) : null,
        type: data.type,
        parentBuildingId: data.parentBuildingId || null,
        address: data.address.trim(),
        locality: data.locality.trim(),
        city: data.city.trim(),
        state: data.state || "Maharashtra",
        area: data.area ? parseFloat(data.area) : null,
        areaUnit: data.areaUnit || "sq ft",
        askingPrice: data.askingPrice ? parseFloat(data.askingPrice) : null,
        monthlyRent: data.monthlyRent ? parseFloat(data.monthlyRent) : null,
        ownerId: data.ownerId || null,
        assignedToId: data.assignedToId || null,
        status: data.status || "AVAILABLE",
        description: data.description || null,
        exclusiveSellingActive: data.exclusiveSellingActive || false,
        exclusiveAgreementStart: data.exclusiveAgreementStart ? new Date(data.exclusiveAgreementStart) : null,
        exclusiveAgreementEnd: data.exclusiveAgreementEnd ? new Date(data.exclusiveAgreementEnd) : null,
      },
    });

    await logActivity({
      userId: user.id,
      action: "PROPERTY_CREATED",
      entityType: "Property",
      entityId: property.id,
      description: `Created new ${property.type.toLowerCase()}: ${property.name}`,
    });

    return NextResponse.json({ success: true, property });
  } catch (error: any) {
    console.error("Error creating property:", error);
    return NextResponse.json({ error: error.message || "Failed to create property" }, { status: 500 });
  }
}
