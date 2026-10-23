import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/auth";
import { hasPermission } from "@/lib/permissions";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  try {
    const user = await requireAuth();

    // Only authorized roles can view import history
    if (!hasPermission(user.role, "import", "create") && !hasPermission(user.role, "operational_reports", "view")) {
      return NextResponse.json(
        { error: `FORBIDDEN: Role '${user.role}' lacks permission to view import history.` },
        { status: 403 }
      );
    }

    const batches = await prisma.importBatch.findMany({
      orderBy: { createdAt: "desc" },
      take: 50,
      include: {
        importedBy: {
          select: { id: true, name: true, email: true },
        },
        _count: {
          select: {
            leads: true,
            errors: true,
          },
        },
      },
    });

    return NextResponse.json({ batches });
  } catch (error: any) {
    console.error("Fetch import batches error:", error);
    return NextResponse.json(
      { error: error.message || "Failed to fetch import batches." },
      { status: 500 }
    );
  }
}
