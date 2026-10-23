import { NextRequest, NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth";
import { getExpensesScoped, createExpenseSafe } from "@/lib/expenses/expenseService";

export async function GET(req: NextRequest) {
  try {
    const user = await requireAuth();
    const { searchParams } = new URL(req.url);

    const expenses = await getExpensesScoped(user, {
      startDate: searchParams.get("startDate"),
      endDate: searchParams.get("endDate"),
      category: searchParams.get("category"),
      propertyId: searchParams.get("propertyId"),
      projectId: searchParams.get("projectId"),
      createdById: searchParams.get("createdById"),
    });

    return NextResponse.json(expenses);
  } catch (error: any) {
    if (error.message === "UNAUTHORIZED") {
      return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 });
    }
    if (error.message?.startsWith("FORBIDDEN")) {
      return NextResponse.json({ error: error.message }, { status: 403 });
    }
    return NextResponse.json({ error: error.message || "Failed to fetch expenses" }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const user = await requireAuth();
    const data = await req.json();

    const expense = await createExpenseSafe(user, data);

    return NextResponse.json({ success: true, expense }, { status: 201 });
  } catch (error: any) {
    if (error.message === "UNAUTHORIZED") {
      return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 });
    }
    if (error.message?.startsWith("FORBIDDEN")) {
      return NextResponse.json({ error: error.message }, { status: 403 });
    }
    if (
      error.message?.includes("required") ||
      error.message?.includes("positive") ||
      error.message?.includes("Invalid") ||
      error.message?.includes("not found")
    ) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }
    return NextResponse.json({ error: error.message || "Failed to record expense" }, { status: 500 });
  }
}
