import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/auth";
import { hasPermission, getResourceScope, isAdministrativeRole } from "@/lib/permissions";
import { getActiveRemindersForStaff } from "@/lib/funnel/reminders";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  try {
    const user = await requireAuth();

    if (!hasPermission(user.role, "tasks", "view") && !hasPermission(user.role, "leads", "view")) {
      return NextResponse.json(
        { error: `FORBIDDEN: Role '${user.role}' lacks permission to view reminders.` },
        { status: 403 }
      );
    }

    const isAdmin = isAdministrativeRole(user.role);
    const result = await getActiveRemindersForStaff(user.id, isAdmin);

    return NextResponse.json({
      success: true,
      ...result,
    });
  } catch (error: any) {
    console.error("GET /api/reminders error:", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
