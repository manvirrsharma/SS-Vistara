import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/auth";
import { hasPermission } from "@/lib/permissions";
import {
  createIntegrationAccountSafe,
  sanitizeAccountOutput,
} from "@/lib/integrations/lifecycle";

export async function GET(req: NextRequest) {
  try {
    const user = await requireAuth();

    if (!hasPermission(user.role, "integrations", "view")) {
      return NextResponse.json(
        { error: `FORBIDDEN: Role '${user.role}' lacks permission to view integrations.` },
        { status: 403 }
      );
    }

    const accounts = await prisma.integrationAccount.findMany({
      orderBy: { createdAt: "desc" },
      include: {
        _count: {
          select: { events: true },
        },
      },
    });

    const sanitized = accounts.map(sanitizeAccountOutput);
    return NextResponse.json({ accounts: sanitized });
  } catch (error: any) {
    if (error.message === "UNAUTHORIZED") {
      return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 });
    }
    return NextResponse.json({ error: error.message || "Failed to fetch integrations" }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const user = await requireAuth();

    if (!hasPermission(user.role, "integrations", "edit")) {
      return NextResponse.json(
        { error: `FORBIDDEN: Role '${user.role}' lacks permission to configure integrations.` },
        { status: 403 }
      );
    }

    const data = await req.json();

    const account = await createIntegrationAccountSafe(user, data);

    return NextResponse.json({ success: true, account }, { status: 201 });
  } catch (error: any) {
    if (error.message === "UNAUTHORIZED") {
      return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 });
    }
    if (error.message?.includes("required") || error.message?.includes("already exists")) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }
    return NextResponse.json({ error: error.message || "Failed to create integration account" }, { status: 500 });
  }
}
