import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/auth";
import { logActivity } from "@/lib/activity";

export async function GET(req: NextRequest) {
  try {
    await requireAuth();
    const expenses = await prisma.expense.findMany({
      orderBy: { date: "desc" },
      include: { createdBy: { select: { name: true } } },
    });
    return NextResponse.json(expenses);
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 401 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const user = await requireAuth();
    const data = await req.json();

    if (!data.category || !data.amount || !data.description || !data.date) {
      return NextResponse.json(
        { error: "Category, amount, description and date are required." },
        { status: 400 }
      );
    }

    const expense = await prisma.expense.create({
      data: {
        category: data.category,
        amount: data.amount,
        date: new Date(data.date),
        description: data.description,
        propertyId: data.propertyId || null,
        dealId: data.dealId || null,
        createdById: user.id,
      },
    });

    await logActivity({
      userId: user.id,
      action: "EXPENSE_RECORDED",
      entityType: "Expense",
      entityId: expense.id,
      description: `Recorded expense of ₹${data.amount} for ${data.category}`,
    });

    return NextResponse.json({ success: true, expense });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || "Failed to record expense" }, { status: 500 });
  }
}
