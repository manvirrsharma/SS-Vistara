import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireOwner } from "@/lib/auth";
import { logActivity } from "@/lib/activity";

export async function PUT(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const owner = await requireOwner();
    const { id } = await params;
    const data = await req.json();

    const targetUser = await prisma.user.findUnique({ where: { id } });
    if (!targetUser) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    // Protect owner from accidentally deactivating themselves
    if (targetUser.id === owner.id && data.status === "INACTIVE") {
      return NextResponse.json(
        { error: "Cannot deactivate primary owner account" },
        { status: 400 }
      );
    }

    const updated = await prisma.user.update({
      where: { id },
      data: {
        name: data.name !== undefined ? data.name : undefined,
        phone: data.phone !== undefined ? data.phone : undefined,
        jobTitle: data.jobTitle !== undefined ? data.jobTitle : undefined,
        status: data.status !== undefined ? data.status : undefined,
      },
    });

    await logActivity({
      userId: owner.id,
      action: "STAFF_STATUS_UPDATED",
      entityType: "User",
      entityId: updated.id,
      description: `Updated status for ${updated.name} to ${updated.status}`,
    });

    return NextResponse.json({ success: true, user: updated });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 403 });
  }
}
