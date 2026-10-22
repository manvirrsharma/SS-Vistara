import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/auth";
import { logActivity } from "@/lib/activity";

export async function GET(req: NextRequest) {
  try {
    await requireAuth();
    const contacts = await prisma.contact.findMany({
      orderBy: { createdAt: "desc" },
    });
    return NextResponse.json(contacts);
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 401 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const user = await requireAuth();
    const data = await req.json();

    if (!data.name || !data.phone || !data.type) {
      return NextResponse.json(
        { error: "Name, phone, and contact category are required." },
        { status: 400 }
      );
    }

    const contact = await prisma.contact.create({
      data: {
        name: data.name,
        phone: data.phone,
        email: data.email || null,
        type: data.type,
        address: data.address || null,
        notes: data.notes || null,
        assignedToId: data.assignedToId || null,
        createdById: user.id,
      },
    });

    if (data.createLead) {
      const lead = await prisma.lead.create({
        data: {
          contactId: contact.id,
          source: data.leadSource || "PHONE_CALL",
          stage: data.leadStatus || "NEW_LEAD",
          assignedToId: data.assignedToId || null,
          createdById: user.id,
          notes: data.notes || null,
        },
      });

      if (data.followUpDate) {
        await prisma.followUp.create({
          data: {
            leadId: lead.id,
            assignedToId: data.assignedToId || user.id,
            createdById: user.id,
            dueDate: new Date(data.followUpDate),
            actionType: "CALL",
            description: "Initial follow-up call with new contact",
            status: "PENDING",
          },
        });
      }
    }

    await logActivity({
      userId: user.id,
      action: "CONTACT_CREATED",
      entityType: "Contact",
      entityId: contact.id,
      description: `Created new contact: ${contact.name} (${contact.type})`,
    });

    return NextResponse.json({ success: true, contact });
  } catch (error: any) {
    console.error("Create contact error:", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
