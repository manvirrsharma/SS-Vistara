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

  return (
    <PropertyViewClient
      property={{
        ...property,
        askingPrice: property.askingPrice ? Number(property.askingPrice) : null,
        monthlyRent: property.monthlyRent ? Number(property.monthlyRent) : null,
        area: property.area ? Number(property.area) : null,
      }}
      currentUser={user}
      isOwner={isOwner}
    />
  );
}
