import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/auth";
import { hasPermission } from "@/lib/permissions";
import { redactSensitiveData } from "@/lib/integrations/crypto";

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await requireAuth();

    if (!hasPermission(user.role, "integrations", "view")) {
      return NextResponse.json(
        { error: `FORBIDDEN: Role '${user.role}' lacks permission to view integration events.` },
        { status: 403 }
      );
    }

    const { id } = await params;

    const event = await prisma.integrationEvent.findUnique({
      where: { id },
      include: {
        integrationAccount: {
          select: { id: true, name: true, provider: true },
        },
      },
    });

    if (!event) {
      return NextResponse.json({ error: "Integration event not found." }, { status: 404 });
    }

    // Ensure sanitizedPayload has all sensitive tokens redacted
    const safeEvent = {
      ...event,
      sanitizedPayload: redactSensitiveData(event.sanitizedPayload),
    };

    return NextResponse.json({ event: safeEvent });
  } catch (error: any) {
    if (error.message === "UNAUTHORIZED") {
      return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 });
    }
    return NextResponse.json({ error: error.message || "Failed to fetch event" }, { status: 500 });
  }
}
