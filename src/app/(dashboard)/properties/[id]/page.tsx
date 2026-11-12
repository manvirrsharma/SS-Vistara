import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { notFound } from "next/navigation";
import { PropertyViewClient } from "./PropertyViewClient";

export default async function PropertyDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const user = await getCurrentUser();
  if (!user) return null;

  const { id } = await params;
  const property = await prisma.property.findUnique({
    where: { id },
    include: {
      project: true,
      owner: true,
      assignedTo: { select: { id: true, name: true, email: true } },
      parentBuilding: true,
      flats: {
        orderBy: [{ floorNumber: "asc" }, { unitNumber: "asc" }],
        include: {
          deals: { where: { status: { in: ["BOOKED", "CLOSED"] } } },
        },
      },
      documents: {
        include: { uploadedBy: { select: { name: true } } },
        orderBy: { createdAt: "desc" },
      },
      deals: {
        include: {
          buyer: true,
          assignedTo: { select: { name: true } },
        },
        orderBy: { createdAt: "desc" },
      },
    },
  });

  if (!property) notFound();

  const isOwner = user.role === "OWNER";

  // Recursively serialize Prisma Decimals and Dates to plain JSON-serializable primitives
  const serializedProperty = JSON.parse(
    JSON.stringify(property, (key, value) => {
      // Handle Prisma Decimal instances or objects with d/s/e structure
      if (
        value &&
        typeof value === "object" &&
        ("d" in value || "toFixed" in value || value.isDecimal)
      ) {
        return Number(value);
      }
      return value;
    })
  );

  return (
    <PropertyViewClient
      property={serializedProperty}
      currentUser={user}
      isOwner={isOwner}
    />
  );
}
