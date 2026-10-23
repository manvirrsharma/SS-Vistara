import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/auth";
import { hasPermission } from "@/lib/permissions";
import {
  updateIntegrationAccountSafe,
  sanitizeAccountOutput,
} from "@/lib/integrations/lifecycle";

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await requireAuth();

    if (!hasPermission(user.role, "integrations", "view")) {
      return NextResponse.json(
        { error: `FORBIDDEN: Role '${user.role}' lacks permission to view integrations.` },
        { status: 403 }
      );
    }

    const { id } = await params;

    const account = await prisma.integrationAccount.findUnique({
      where: { id },
      include: {
        events: {
          orderBy: { createdAt: "desc" },
          take: 50,
          select: {
            id: true,
            eventType: true,
            externalEventId: true,
            status: true,
            errorMessage: true,
            attemptCount: true,
            processedAt: true,
            createdAt: true,
          },
        },
      },
    });

    if (!account) {
      return NextResponse.json({ error: "Integration account not found." }, { status: 404 });
    }

    return NextResponse.json({ account: sanitizeAccountOutput(account) });
  } catch (error: any) {
    if (error.message === "UNAUTHORIZED") {
      return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 });
    }
    return NextResponse.json({ error: error.message || "Failed to fetch integration account" }, { status: 500 });
  }
}

export async function PUT(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await requireAuth();

    if (!hasPermission(user.role, "integrations", "edit")) {
      return NextResponse.json(
        { error: `FORBIDDEN: Role '${user.role}' lacks permission to configure integrations.` },
        { status: 403 }
      );
    }

    const { id } = await params;
    const data = await req.json();

    const updated = await updateIntegrationAccountSafe(user, id, data);

    return NextResponse.json({ success: true, account: updated });
  } catch (error: any) {
    if (error.message === "UNAUTHORIZED") {
      return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 });
    }
    if (error.message === "Integration account not found.") {
      return NextResponse.json({ error: error.message }, { status: 404 });
    }
    return NextResponse.json({ error: error.message || "Failed to update integration account" }, { status: 500 });
  }
}
