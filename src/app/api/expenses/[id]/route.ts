import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/auth";
import { hasPermission, getResourceScope } from "@/lib/permissions";
import { updateExpenseSafe } from "@/lib/expenses/expenseService";

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await requireAuth();
    const { id } = await params;

    if (!hasPermission(user.role, "expenses", "view")) {
      return NextResponse.json({ error: "FORBIDDEN: Insufficient permissions to view expenses" }, { status: 403 });
    }

    const expense = await prisma.expense.findUnique({
      where: { id },
      include: {
        createdBy: { select: { id: true, name: true, email: true, role: true } },
        property: {
          select: {
            id: true,
            name: true,
            unitNumber: true,
            projectId: true,
            project: { select: { id: true, name: true, code: true } },
          },
        },
        deal: {
          select: {
            id: true,
            dealType: true,
            status: true,
          },
        },
      },
    });

    if (!expense) {
      return NextResponse.json({ error: "Expense not found" }, { status: 404 });
    }

    const scope = getResourceScope(user.role, "expenses", "view");
    if (scope === "ASSIGNED_ONLY" && expense.createdById !== user.id) {
      return NextResponse.json({ error: "FORBIDDEN: Access to this expense record is not permitted" }, { status: 403 });
    }

    return NextResponse.json(expense);
  } catch (error: any) {
    if (error.message === "UNAUTHORIZED") {
      return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 });
    }
    return NextResponse.json({ error: error.message || "Failed to fetch expense" }, { status: 500 });
  }
}

export async function PUT(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await requireAuth();
    const { id } = await params;
    const data = await req.json();

    const updated = await updateExpenseSafe(user, id, data);

    return NextResponse.json({ success: true, expense: updated });
  } catch (error: any) {
    if (error.message === "UNAUTHORIZED") {
      return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 });
    }
    if (error.message?.startsWith("FORBIDDEN")) {
      return NextResponse.json({ error: error.message }, { status: 403 });
    }
    if (error.message === "Expense not found") {
      return NextResponse.json({ error: error.message }, { status: 404 });
    }
    if (
      error.message?.includes("required") ||
      error.message?.includes("positive") ||
      error.message?.includes("Invalid") ||
      error.message?.includes("not found")
    ) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }
    return NextResponse.json({ error: error.message || "Failed to update expense" }, { status: 500 });
  }
}

export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await requireAuth();

    // Reject hard deletion to preserve historical records and audit/reporting significance
    return NextResponse.json(
      {
        error: "Hard deletion of expense records is disabled to protect financial audit integrity. Please edit or mark as REJECTED/ARCHIVED if needed.",
      },
      { status: 405 }
    );
  } catch (error: any) {
    if (error.message === "UNAUTHORIZED") {
      return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 });
    }
    return NextResponse.json({ error: error.message || "Failed to process request" }, { status: 500 });
  }
}
