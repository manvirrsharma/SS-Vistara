import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/auth";
import { hasPermission } from "@/lib/permissions";
import { formatCsvRow } from "@/lib/reports/csvSanitizer";

export const dynamic = "force-dynamic";

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await requireAuth();

    if (!hasPermission(user.role, "import", "create") && !hasPermission(user.role, "operational_reports", "view")) {
      return NextResponse.json(
        { error: `FORBIDDEN: Role '${user.role}' lacks permission to download error reports.` },
        { status: 403 }
      );
    }

    const { id: batchId } = await params;

    const batch = await prisma.importBatch.findUnique({
      where: { id: batchId },
      include: {
        errors: {
          orderBy: { rowNumber: "asc" },
        },
      },
    });

    if (!batch) {
      return NextResponse.json({ error: "Import batch not found." }, { status: 404 });
    }

    // Build CSV with formula injection defense and RFC-4180 escaping
    const headers = ["Row Number", "Failed Field", "Error Reason", "Raw Row Data Summary"];
    let csvContent = formatCsvRow(headers);

    for (const err of batch.errors) {
      const rowNum = Number(err.rowNumber);
      const field = err.field || "general";
      const reason = err.errorMessage;
      const rawSummary = err.rawRowData ? JSON.stringify(err.rawRowData) : "";

      csvContent += formatCsvRow([rowNum, field, reason, rawSummary]);
    }

    return new NextResponse(csvContent, {
      status: 200,
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="import_errors_${batchId.substring(0, 8)}.csv"`,
      },
    });
  } catch (error: any) {
    console.error("Download import errors error:", error);
    return NextResponse.json(
      { error: error.message || "Failed to download error report." },
      { status: 500 }
    );
  }
}
