import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuth, requirePermission } from "@/lib/auth";
import { hasPermission } from "@/lib/permissions";
import { logActivity } from "@/lib/activity";

export async function GET(req: NextRequest) {
  try {
    const user = await requireAuth();
    if (!hasPermission(user.role, "projects", "view")) {
      return NextResponse.json({ error: "FORBIDDEN" }, { status: 403 });
    }

    const { searchParams } = new URL(req.url);
    const status = searchParams.get("status");
    const query = searchParams.get("query");

    const where: any = {};
    if (status && status !== "ALL") {
      where.status = status;
    }
    if (query) {
      where.OR = [
        { name: { contains: query, mode: "insensitive" } },
        { code: { contains: query, mode: "insensitive" } },
        { locality: { contains: query, mode: "insensitive" } },
        { city: { contains: query, mode: "insensitive" } },
        { builderName: { contains: query, mode: "insensitive" } },
      ];
    }

    const projects = await prisma.project.findMany({
      where,
      orderBy: { createdAt: "desc" },
      include: {
        assignedTo: { select: { id: true, name: true } },
        _count: { select: { units: true, leadInterests: true } },
      },
    });

    return NextResponse.json(projects);
  } catch (error: any) {
    const status = error.message === "UNAUTHORIZED" ? 401 : 500;
    return NextResponse.json({ error: error.message }, { status });
  }
}

export async function POST(req: NextRequest) {
  try {
    const user = await requirePermission("projects", "create");
    const data = await req.json();

    if (!data.name || !data.code || !data.address || !data.locality || !data.city) {
      return NextResponse.json(
        { error: "Project name, code, address, locality, and city are required." },
        { status: 400 }
      );
    }

    // Check unique project code
    const formattedCode = data.code.trim().toUpperCase();
    const existing = await prisma.project.findUnique({
      where: { code: formattedCode },
    });
    if (existing) {
      return NextResponse.json(
        { error: `A project with code '${formattedCode}' already exists.` },
        { status: 400 }
      );
    }

    const project = await prisma.project.create({
      data: {
        name: data.name.trim(),
        code: formattedCode,
        builderName: data.builderName?.trim() || null,
        builderPhone: data.builderPhone?.trim() || null,
        builderEmail: data.builderEmail?.trim() || null,
        address: data.address.trim(),
        locality: data.locality.trim(),
        city: data.city.trim(),
        state: data.state?.trim() || "Maharashtra",
        pincode: data.pincode?.trim() || null,
        mapLocation: data.mapLocation?.trim() || null,
        facebookUrl: data.facebookUrl?.trim() || null,
        instagramUrl: data.instagramUrl?.trim() || null,
        googleReviewsUrl: data.googleReviewsUrl?.trim() || null,
        propertyType: data.propertyType || "BUILDING",
        configurations: Array.isArray(data.configurations) ? data.configurations : [],
        priceMin: data.priceMin ? parseFloat(data.priceMin) : null,
        priceMax: data.priceMax ? parseFloat(data.priceMax) : null,
        possessionStatus: data.possessionStatus?.trim() || null,
        reraNumber: data.reraNumber?.trim() || null,
        amenities: Array.isArray(data.amenities) ? data.amenities : [],
        brochureUrl: data.brochureUrl?.trim() || null,
        images: Array.isArray(data.images) ? data.images : [],
        projectContact: data.projectContact?.trim() || null,
        contactPhone: data.contactPhone?.trim() || null,
        status: data.status || "ACTIVE",
        notes: data.notes?.trim() || null,
        assignedToId: data.assignedToId || user.id,
      },
    });

    await logActivity({
      userId: user.id,
      action: "PROJECT_CREATED",
      entityType: "Project",
      entityId: project.id,
      description: `Created project master record: ${project.name} (${project.code})`,
    });

    return NextResponse.json({ success: true, project }, { status: 201 });
  } catch (error: any) {
    console.error("Error creating project:", error);
    if (error.message === "UNAUTHORIZED") {
      return NextResponse.json({ error: "Authentication required" }, { status: 401 });
    }
    if (error.message.startsWith("FORBIDDEN")) {
      return NextResponse.json({ error: error.message }, { status: 403 });
    }
    return NextResponse.json({ error: error.message || "Failed to create project" }, { status: 500 });
  }
}
