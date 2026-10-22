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

    const contact = await prisma.contact.findUnique({
      where: { id },
      include: {
        assignedTo: { select: { id: true, name: true } },
        leads: {
          include: { assignedTo: { select: { name: true } } },
          orderBy: { createdAt: "desc" },
        },
        dealsAsBuyer: {
          include: {
            property: true,
            assignedTo: { select: { name: true } },
          },
          orderBy: { createdAt: "desc" },
        },
        ownedProperties: true,
        tasks: {
          include: { assignedTo: { select: { name: true } } },
          orderBy: { dueDate: "asc" },
        },
      },
    });

    if (!contact) {
      return NextResponse.json({ error: "Contact not found" }, { status: 404 });
    }

    return NextResponse.json(contact);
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

    const updated = await prisma.contact.update({
      where: { id },
      data: {
        name: data.name,
        phone: data.phone,
        email: data.email || null,
        type: data.type,
        address: data.address || null,
        notes: data.notes || null,
        assignedToId: data.assignedToId || null,
      },
    });

    await logActivity({
      userId: user.id,
      action: "CONTACT_UPDATED",
      entityType: "Contact",
      entityId: updated.id,
      description: `Updated contact profile for ${updated.name}`,
    });

    return NextResponse.json({ success: true, contact: updated });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
