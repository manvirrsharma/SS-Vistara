import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuth, requirePermission } from "@/lib/auth";
import { hasPermission } from "@/lib/permissions";
import { logActivity } from "@/lib/activity";

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await requireAuth();
    if (!hasPermission(user.role, "projects", "view")) {
      return NextResponse.json({ error: "FORBIDDEN" }, { status: 403 });
    }

    const { id } = await params;
    const project = await prisma.project.findUnique({
      where: { id },
      include: {
        assignedTo: { select: { id: true, name: true, email: true } },
        units: {
          orderBy: [{ floorNumber: "asc" }, { unitNumber: "asc" }],
          include: {
            assignedTo: { select: { id: true, name: true } },
            deals: { where: { status: { in: ["BOOKED", "CLOSED"] } } },
          },
        },
        leadInterests: {
          include: {
            lead: {
              include: {
                contact: { select: { name: true, phone: true } },
                assignedTo: { select: { name: true } },
              },
            },
          },
        },
      },
    });

    if (!project) {
      return NextResponse.json({ error: "Project not found" }, { status: 404 });
    }

    return NextResponse.json(project);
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
    const user = await requirePermission("projects", "edit");
    const { id } = await params;
    const data = await req.json();

    const existing = await prisma.project.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json({ error: "Project not found" }, { status: 404 });
    }

    if (data.code && data.code.trim().toUpperCase() !== existing.code) {
      const formattedCode = data.code.trim().toUpperCase();
      const codeConflict = await prisma.project.findUnique({
        where: { code: formattedCode },
      });
      if (codeConflict) {
        return NextResponse.json(
          { error: `Project code '${formattedCode}' is already in use by another project.` },
          { status: 400 }
        );
      }
    }

    const updated = await prisma.project.update({
      where: { id },
      data: {
        name: data.name?.trim() || existing.name,
        code: data.code ? data.code.trim().toUpperCase() : existing.code,
        builderName: data.builderName !== undefined ? data.builderName?.trim() : existing.builderName,
        builderPhone: data.builderPhone !== undefined ? data.builderPhone?.trim() : existing.builderPhone,
        builderEmail: data.builderEmail !== undefined ? data.builderEmail?.trim() : existing.builderEmail,
        address: data.address?.trim() || existing.address,
        locality: data.locality?.trim() || existing.locality,
        city: data.city?.trim() || existing.city,
        state: data.state?.trim() || existing.state,
        pincode: data.pincode !== undefined ? data.pincode?.trim() : existing.pincode,
        mapLocation: data.mapLocation !== undefined ? data.mapLocation?.trim() : existing.mapLocation,
        facebookUrl: data.facebookUrl !== undefined ? data.facebookUrl?.trim() : existing.facebookUrl,
        instagramUrl: data.instagramUrl !== undefined ? data.instagramUrl?.trim() : existing.instagramUrl,
        googleReviewsUrl: data.googleReviewsUrl !== undefined ? data.googleReviewsUrl?.trim() : existing.googleReviewsUrl,
        propertyType: data.propertyType || existing.propertyType,
        configurations: Array.isArray(data.configurations) ? data.configurations : existing.configurations,
        priceMin: data.priceMin !== undefined ? (data.priceMin ? parseFloat(data.priceMin) : null) : existing.priceMin,
        priceMax: data.priceMax !== undefined ? (data.priceMax ? parseFloat(data.priceMax) : null) : existing.priceMax,
        possessionStatus: data.possessionStatus !== undefined ? data.possessionStatus?.trim() : existing.possessionStatus,
        reraNumber: data.reraNumber !== undefined ? data.reraNumber?.trim() : existing.reraNumber,
        amenities: Array.isArray(data.amenities) ? data.amenities : existing.amenities,
        brochureUrl: data.brochureUrl !== undefined ? data.brochureUrl?.trim() : existing.brochureUrl,
        images: Array.isArray(data.images) ? data.images : existing.images,
        projectContact: data.projectContact !== undefined ? data.projectContact?.trim() : existing.projectContact,
        contactPhone: data.contactPhone !== undefined ? data.contactPhone?.trim() : existing.contactPhone,
        status: data.status || existing.status,
        notes: data.notes !== undefined ? data.notes?.trim() : existing.notes,
        assignedToId: data.assignedToId !== undefined ? data.assignedToId : existing.assignedToId,
      },
    });

    await logActivity({
      userId: user.id,
      action: "PROJECT_UPDATED",
      entityType: "Project",
      entityId: updated.id,
      description: `Updated project master: ${updated.name} (${updated.code})`,
    });

    return NextResponse.json({ success: true, project: updated });
  } catch (error: any) {
    if (error.message === "UNAUTHORIZED") {
      return NextResponse.json({ error: "Authentication required" }, { status: 401 });
    }
    if (error.message.startsWith("FORBIDDEN")) {
      return NextResponse.json({ error: error.message }, { status: 403 });
    }
    return NextResponse.json({ error: error.message || "Failed to update project" }, { status: 500 });
  }
}

export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await requirePermission("projects", "delete");
    const { id } = await params;

    const unitCount = await prisma.property.count({ where: { projectId: id } });
    if (unitCount > 0) {
      return NextResponse.json(
        { error: `Cannot delete project with ${unitCount} linked property units. Reassign or remove units first.` },
        { status: 400 }
      );
    }

    const project = await prisma.project.delete({ where: { id } });

    await logActivity({
      userId: user.id,
      action: "PROJECT_DELETED",
      entityType: "Project",
      entityId: id,
      description: `Deleted project record: ${project.name} (${project.code})`,
    });

    return NextResponse.json({ success: true });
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
