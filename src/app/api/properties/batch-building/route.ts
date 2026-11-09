import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requirePermission } from "@/lib/auth";
import { logActivity } from "@/lib/activity";

export async function POST(req: NextRequest) {
  try {
    const user = await requirePermission("properties", "create");
    const data = await req.json();

    const {
      buildingName,
      address,
      locality,
      city,
      state = "Maharashtra",
      projectId,
      ownerId,
      assignedToId,
      floorsCount,
      flatsPerFloor,
      defaultAskingPrice,
      defaultMonthlyRent,
      defaultArea,
      defaultAreaUnit = "sq ft",
      exclusiveSellingActive = false,
      namingPattern = "standard", // "standard" (e.g. 101, 102, 201...) or "floor_dash" (e.g. 1-A, 1-B or 1-1, 1-2)
    } = data;

    if (!buildingName?.trim() || !address?.trim() || !locality?.trim() || !city?.trim()) {
      return NextResponse.json(
        { error: "Building Name, Address, Locality and City are required." },
        { status: 400 }
      );
    }

    const numFloors = parseInt(String(floorsCount), 10);
    const numFlats = parseInt(String(flatsPerFloor), 10);

    if (isNaN(numFloors) || numFloors < 1 || isNaN(numFlats) || numFlats < 1) {
      return NextResponse.json(
        { error: "Floors count and flats per floor must be at least 1." },
        { status: 400 }
      );
    }

    if (numFloors > 100 || numFlats > 50) {
      return NextResponse.json(
        { error: "To maintain system performance, maximum 100 floors and 50 flats per floor can be generated at once." },
        { status: 400 }
      );
    }

    // Step 1: Create the parent BUILDING property record
    const parentBuilding = await prisma.property.create({
      data: {
        name: buildingName.trim(),
        type: "BUILDING",
        projectId: projectId || null,
        address: address.trim(),
        locality: locality.trim(),
        city: city.trim(),
        state: state.trim(),
        ownerId: ownerId || null,
        assignedToId: assignedToId || null,
        status: "AVAILABLE",
        exclusiveSellingActive: Boolean(exclusiveSellingActive),
      },
    });

    // Step 2: Generate flat records for each floor
    const flatsToCreate = [];

    for (let f = 1; f <= numFloors; f++) {
      for (let u = 1; u <= numFlats; u++) {
        let unitStr = "";
        if (namingPattern === "standard") {
          // e.g. Floor 1: 101, 102... Floor 10: 1001, 1002
          const unitSuffix = u < 10 ? `0${u}` : `${u}`;
          unitStr = `${f}${unitSuffix}`;
        } else {
          unitStr = `F${f}-${u}`;
        }

        const flatName = `${buildingName.trim()} - Flat ${unitStr}`;

        flatsToCreate.push({
          name: flatName,
          type: "FLAT" as const,
          projectId: projectId || null,
          parentBuildingId: parentBuilding.id,
          floorNumber: f,
          unitNumber: unitStr,
          address: address.trim(),
          locality: locality.trim(),
          city: city.trim(),
          state: state.trim(),
          area: defaultArea ? parseFloat(defaultArea) : null,
          areaUnit: defaultAreaUnit,
          askingPrice: defaultAskingPrice ? parseFloat(defaultAskingPrice) : null,
          monthlyRent: defaultMonthlyRent ? parseFloat(defaultMonthlyRent) : null,
          ownerId: ownerId || null,
          assignedToId: assignedToId || null,
          status: "AVAILABLE" as const,
          exclusiveSellingActive: Boolean(exclusiveSellingActive),
        });
      }
    }

    await prisma.property.createMany({
      data: flatsToCreate,
    });

    await logActivity({
      userId: user.id,
      action: "PROPERTY_CREATED",
      entityType: "Property",
      entityId: parentBuilding.id,
      description: `Created building "${parentBuilding.name}" with ${flatsToCreate.length} apartments across ${numFloors} floors.`,
    });

    return NextResponse.json({
      success: true,
      buildingId: parentBuilding.id,
      createdCount: flatsToCreate.length,
    });
  } catch (error: any) {
    console.error("Batch building creation error:", error);
    return NextResponse.json(
      { error: error.message || "Failed to batch create building inventory" },
      { status: 500 }
    );
  }
}

