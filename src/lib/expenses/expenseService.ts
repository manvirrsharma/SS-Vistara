import { prisma } from "@/lib/prisma";
import { hasPermission, getResourceScope } from "@/lib/permissions";
import { logActivity } from "@/lib/activity";

export interface CreateExpenseInput {
  category: string;
  amount: number;
  date: Date | string;
  description: string;
  propertyId?: string | null;
  dealId?: string | null;
  status?: string;
  approvalNote?: string;
}

export interface ExpenseFilter {
  startDate?: string | null;
  endDate?: string | null;
  category?: string | null;
  propertyId?: string | null;
  projectId?: string | null;
  createdById?: string | null;
}

/**
 * Validate and list expenses scoped to user's permissions
 */
export async function getExpensesScoped(
  user: { id: string; role: any },
  filters: ExpenseFilter = {}
) {
  if (!hasPermission(user.role, "expenses", "view")) {
    throw new Error("FORBIDDEN: Insufficient permissions to view expenses");
  }

  const scope = getResourceScope(user.role, "expenses", "view");
  const where: any = {};

  if (scope === "ASSIGNED_ONLY") {
    where.createdById = user.id;
  } else if (filters.createdById) {
    where.createdById = filters.createdById;
  }

  if (filters.startDate || filters.endDate) {
    where.date = {};
    if (filters.startDate) {
      const start = new Date(filters.startDate);
      if (!isNaN(start.getTime())) {
        where.date.gte = start;
      }
    }
    if (filters.endDate) {
      const end = new Date(filters.endDate);
      if (!isNaN(end.getTime())) {
        if (filters.endDate.length === 10) {
          end.setUTCHours(23, 59, 59, 999);
        }
        where.date.lte = end;
      }
    }
  }

  if (filters.category && filters.category !== "ALL") {
    where.category = filters.category;
  }

  if (filters.propertyId) {
    where.propertyId = filters.propertyId;
  }

  if (filters.projectId) {
    where.property = {
      projectId: filters.projectId,
    };
  }

  return await prisma.expense.findMany({
    where,
    orderBy: { date: "desc" },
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
}

/**
 * Create an expense record with server-side validation and activity logging
 */
export async function createExpenseSafe(
  user: { id: string; role: any },
  input: CreateExpenseInput
) {
  if (!hasPermission(user.role, "expenses", "create")) {
    throw new Error("FORBIDDEN: Insufficient permissions to create expenses");
  }

  if (!input.category || typeof input.category !== "string" || !input.category.trim()) {
    throw new Error("Valid category is required.");
  }

  if (input.amount === undefined || input.amount === null || isNaN(Number(input.amount)) || Number(input.amount) <= 0) {
    throw new Error("Amount must be a positive number.");
  }

  if (!input.description || typeof input.description !== "string" || !input.description.trim()) {
    throw new Error("Description is required.");
  }

  if (!input.date) {
    throw new Error("Expense date is required.");
  }

  const parsedDate = new Date(input.date);
  if (isNaN(parsedDate.getTime())) {
    throw new Error("Invalid date format.");
  }

  if (input.propertyId) {
    const propExists = await prisma.property.findUnique({
      where: { id: input.propertyId },
      select: { id: true },
    });
    if (!propExists) {
      throw new Error("Selected property not found.");
    }
  }

  if (input.dealId) {
    const dealExists = await prisma.deal.findUnique({
      where: { id: input.dealId },
      select: { id: true },
    });
    if (!dealExists) {
      throw new Error("Selected deal not found.");
    }
  }

  const expense = await prisma.expense.create({
    data: {
      category: input.category.trim(),
      amount: input.amount,
      date: parsedDate,
      description: input.description.trim(),
      propertyId: input.propertyId || null,
      dealId: input.dealId || null,
      createdById: user.id,
      status: "APPROVED",
    },
    include: {
      createdBy: { select: { id: true, name: true, role: true } },
      property: { select: { id: true, name: true } },
    },
  });

  await logActivity({
    userId: user.id,
    action: "EXPENSE_RECORDED",
    entityType: "Expense",
    entityId: expense.id,
    description: `Recorded expense of ₹${input.amount} for ${input.category}`,
  });

  return expense;
}

/**
 * Update an expense record with scoping checks and validation
 */
export async function updateExpenseSafe(
  user: { id: string; role: any },
  id: string,
  input: Partial<CreateExpenseInput>
) {
  if (!hasPermission(user.role, "expenses", "edit")) {
    throw new Error("FORBIDDEN: Insufficient permissions to edit expenses");
  }

  const existing = await prisma.expense.findUnique({
    where: { id },
  });

  if (!existing) {
    throw new Error("Expense not found");
  }

  const scope = getResourceScope(user.role, "expenses", "edit");
  if (scope === "ASSIGNED_ONLY" && existing.createdById !== user.id) {
    throw new Error("FORBIDDEN: You can only edit expenses you created");
  }

  const updateData: any = {};

  if (input.category !== undefined) {
    if (typeof input.category !== "string" || !input.category.trim()) {
      throw new Error("Valid category is required.");
    }
    updateData.category = input.category.trim();
  }

  if (input.amount !== undefined) {
    if (isNaN(Number(input.amount)) || Number(input.amount) <= 0) {
      throw new Error("Amount must be a positive number.");
    }
    updateData.amount = input.amount;
  }

  if (input.description !== undefined) {
    if (typeof input.description !== "string" || !input.description.trim()) {
      throw new Error("Description is required.");
    }
    updateData.description = input.description.trim();
  }

  if (input.date !== undefined) {
    const parsedDate = new Date(input.date);
    if (isNaN(parsedDate.getTime())) {
      throw new Error("Invalid date format.");
    }
    updateData.date = parsedDate;
  }

  if (input.propertyId !== undefined) {
    if (input.propertyId) {
      const propExists = await prisma.property.findUnique({
        where: { id: input.propertyId },
        select: { id: true },
      });
      if (!propExists) {
        throw new Error("Selected property not found.");
      }
      updateData.propertyId = input.propertyId;
    } else {
      updateData.propertyId = null;
    }
  }

  if (input.dealId !== undefined) {
    if (input.dealId) {
      const dealExists = await prisma.deal.findUnique({
        where: { id: input.dealId },
        select: { id: true },
      });
      if (!dealExists) {
        throw new Error("Selected deal not found.");
      }
      updateData.dealId = input.dealId;
    } else {
      updateData.dealId = null;
    }
  }

  if (input.status !== undefined || input.approvalNote !== undefined) {
    if (hasPermission(user.role, "expenses", "approve")) {
      if (input.status) updateData.status = input.status;
      if (input.approvalNote !== undefined) updateData.approvalNote = input.approvalNote;
      updateData.approvedBy = user.id;
    }
  }

  const updated = await prisma.expense.update({
    where: { id },
    data: updateData,
    include: {
      createdBy: { select: { id: true, name: true, role: true } },
      property: { select: { id: true, name: true } },
    },
  });

  await logActivity({
    userId: user.id,
    action: "EXPENSE_UPDATED",
    entityType: "Expense",
    entityId: updated.id,
    description: `Updated expense #${updated.id.slice(0, 8)}: ₹${updated.amount} (${updated.category})`,
  });

  return updated;
}
