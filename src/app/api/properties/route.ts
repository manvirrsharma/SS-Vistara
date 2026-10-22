import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/auth";
import { logActivity } from "@/lib/activity";

export async function GET(req: NextRequest) {
  try {
    await requireAuth();
    const properties = await prisma.property.findMany({
      orderBy: { createdAt: "desc" },
    });
    return NextResponse.json(properties);
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 401 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const user = await requireAuth();
    const data = await req.json();

    if (!data.name || !data.type || !data.address || !data.locality || !data.city) {
      return NextResponse.json(
        { error: "Name, type, address, locality and city are required." },
        { status: 400 }
      );
    }

    const property = await prisma.property.create({
      data: {
        name: data.name,
        type: data.type,
        parentBuildingId: data.parentBuildingId || null,
        address: data.address,
        locality: data.locality,
        city: data.city,
        state: data.state || "Maharashtra",
        area: data.area || null,
        areaUnit: data.areaUnit || "sq ft",
        askingPrice: data.askingPrice || null,
        monthlyRent: data.monthlyRent || null,
        ownerId: data.ownerId || null,
        assignedToId: data.assignedToId || null,
        status: data.status || "AVAILABLE",
        description: data.description || null,
        exclusiveSellingActive: data.exclusiveSellingActive || false,
        exclusiveAgreementStart: data.exclusiveAgreementStart || null,
        exclusiveAgreementEnd: data.exclusiveAgreementEnd || null,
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
