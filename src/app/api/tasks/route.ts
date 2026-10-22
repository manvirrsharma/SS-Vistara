import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/auth";
import { logActivity } from "@/lib/activity";

export async function GET(req: NextRequest) {
  try {
    const user = await requireAuth();
    const tasks = await prisma.task.findMany({
      where: user.role === "OWNER" ? {} : { assignedToId: user.id },
      orderBy: [{ status: "asc" }, { dueDate: "asc" }],
      include: {
        assignedTo: { select: { id: true, name: true } },
        property: { select: { id: true, name: true } },
        contact: { select: { id: true, name: true } },
      },
    });
    return NextResponse.json(tasks);
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 401 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const user = await requireAuth();
    const data = await req.json();

    if (!data.title) {
      return NextResponse.json({ error: "Title is required" }, { status: 400 });
    }

    const task = await prisma.task.create({
      data: {
        title: data.title,
        description: data.description || null,
        assignedToId: data.assignedToId || user.id,
        createdById: user.id,
        contactId: data.contactId || null,
        propertyId: data.propertyId || null,
        dealId: data.dealId || null,
        rentalId: data.rentalId || null,
        dueDate: data.dueDate ? new Date(data.dueDate) : null,
        priority: data.priority || "NORMAL",
        status: data.status || "PENDING",
      },
    });

    await logActivity({
      userId: user.id,
      action: "TASK_CREATED",
      entityType: "Task",
      entityId: task.id,
      description: `Created task: "${task.title}"`,
    });

    return NextResponse.json({ success: true, task });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
