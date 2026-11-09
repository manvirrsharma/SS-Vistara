import { PrismaClient, PropertyStatus } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  const staff = await prisma.user.findFirst({ where: { status: "ACTIVE" } });
  const owner = await prisma.contact.findFirst({ where: { type: "PROPERTY_OWNER" } });

  // 1. Create a 5-Floor Residential Building: Silver Oak Heights
  const building = await prisma.property.create({
    data: {
      name: "Silver Oak Heights",
      type: "BUILDING",
      address: "Plot 42, Green Park Avenue, Baner",
      locality: "Baner",
      city: "Pune",
      state: "Maharashtra",
      status: "AVAILABLE",
      exclusiveSellingActive: true,
      assignedToId: staff ? staff.id : null,
      ownerId: owner ? owner.id : null,
      description: "Prime modern 5-storey residential tower with 2 & 3 BHK luxury apartments, terrace garden, and parking.",
    },
  });

  console.log("Created Building:", building.name, building.id);

  // Status sample distribution to show real Available / Sold / Booked mix
  const statusList: PropertyStatus[] = [
    "AVAILABLE", "AVAILABLE", "SOLD", "AVAILABLE",
    "BOOKED", "AVAILABLE", "AVAILABLE", "SOLD",
    "AVAILABLE", "AVAILABLE", "BOOKED", "AVAILABLE",
    "AVAILABLE", "SOLD", "AVAILABLE", "AVAILABLE",
    "SOLD", "AVAILABLE", "BOOKED", "AVAILABLE",
  ];

  const flats = [];

  for (let f = 1; f <= 5; f++) {
    for (let u = 1; u <= 4; u++) {
      const idx = (f - 1) * 4 + (u - 1);
      const unitStr = u < 10 ? `${f}0${u}` : `${f}${u}`;
      const is3Bhk = u % 2 === 0;
      const area = is3Bhk ? 1280 : 890;
      const price = is3Bhk ? 8500000 : 6200000;
      const status = statusList[idx] || "AVAILABLE";

      flats.push({
        name: `Silver Oak - Flat ${unitStr}`,
        type: "FLAT" as const,
        parentBuildingId: building.id,
        floorNumber: f,
        unitNumber: unitStr,
        address: "Plot 42, Green Park Avenue, Baner",
        locality: "Baner",
        city: "Pune",
        state: "Maharashtra",
        area: area,
        areaUnit: "sq ft",
        askingPrice: price,
        status: status,
        exclusiveSellingActive: true,
        assignedToId: staff ? staff.id : null,
        ownerId: owner ? owner.id : null,
        description: `Spacious ${is3Bhk ? "3 BHK" : "2 BHK"} flat on Floor ${f}. Well-ventilated with scenic views.`,
      });
    }
  }

  await prisma.property.createMany({ data: flats });
  console.log(`Successfully generated ${flats.length} flats across 5 floors for ${building.name}.`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

