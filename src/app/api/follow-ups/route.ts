import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/auth";

export async function GET(req: NextRequest) {
  try {
    const user = await requireAuth();
    const { searchParams } = new URL(req.url);
    const status = searchParams.get("status");
    const assignedToId = searchParams.get("assignedToId");
    const view = searchParams.get("view"); // "mine", "today", "overdue", "upcoming", "all"

    const where: any = {};

    if (view === "mine" || user.role !== "OWNER") {
      where.assignedToId = user.id;
    } else if (assignedToId && assignedToId !== "ALL") {
      where.assignedToId = assignedToId;
    }

    if (status && status !== "ALL") {
      where.status = status;
    }

    const now = new Date();
    const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const endOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59, 999);

    if (view === "today") {
      where.dueDate = { gte: startOfToday, lte: endOfToday };
      where.status = "PENDING";
    } else if (view === "overdue") {
      where.dueDate = { lt: startOfToday };
      where.status = "PENDING";
    } else if (view === "upcoming") {
      where.dueDate = { gt: endOfToday };
      where.status = "PENDING";
    }

    const followUps = await prisma.followUp.findMany({
      where,
      orderBy: { dueDate: "asc" },
      include: {
        lead: {
          include: {
            contact: { select: { id: true, name: true, phone: true } },
            propertyInterests: {
              include: { property: { select: { name: true } } },
              take: 1,
            },
          },
        },
        assignedTo: { select: { id: true, name: true } },
      },
    });

    return NextResponse.json({ followUps });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const user = await requireAuth();
    const data = await req.json();

    if (!data.dueDate || !data.description) {
      return NextResponse.json(
        { error: "Due date and description are required for a follow-up." },
        { status: 400 }
      );
    }

    const followUp = await prisma.followUp.create({
      data: {
        leadId: data.leadId || null,
        assignedToId: data.assignedToId || user.id,
        createdById: user.id,
        dueDate: new Date(data.dueDate),
        actionType: data.actionType || "CALL",
        description: data.description,
        status: "PENDING",
      },
    });

    if (data.leadId) {
      await prisma.activity.create({
        data: {
          leadId: data.leadId,
          userId: user.id,
          type: "FOLLOW_UP_CREATED",
          description: `Created follow-up: ${followUp.actionType} due ${new Date(data.dueDate).toLocaleString()}`,
        },
      });

      // Update lead's nextAction if specified
      if (data.nextAction) {
        await prisma.lead.update({
          where: { id: data.leadId },
          data: { nextAction: data.nextAction },
        });
      }
    }

    return NextResponse.json({ success: true, followUp });
  } catch (error: any) {
    console.error("Create follow-up error:", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
