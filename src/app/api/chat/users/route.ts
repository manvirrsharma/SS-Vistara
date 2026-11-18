import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

// GET /api/chat/users - List active team members to start a chat with
export async function GET(req: NextRequest) {
  try {
    const session = await getSession(req);
    if (!session?.userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const users = await prisma.user.findMany({
      where: {
        status: "ACTIVE",
        id: { not: session.userId },
      },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        phone: true,
        employeeProfile: {
          select: {
            designation: true,
            department: true,
          },
        },
      },
      orderBy: { name: "asc" },
    });

    return NextResponse.json({
      users: users.map((u) => ({
        id: u.id,
        name: u.name,
        email: u.email,
        role: u.role,
        phone: u.phone,
        designation: u.employeeProfile?.designation || u.role,
        department: u.employeeProfile?.department || "General",
      })),
    });
  } catch (error: any) {
    console.error("GET /api/chat/users error:", error);
    return NextResponse.json({ error: error.message || "Failed to load team" }, { status: 500 });
  }
}
