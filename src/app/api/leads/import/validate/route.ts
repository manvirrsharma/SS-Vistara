import { NextRequest, NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth";
import { hasPermission } from "@/lib/permissions";
import { validateMappedRows } from "@/lib/leadImport/parser";
import { analyzeDuplicates } from "@/lib/leadImport/duplicateDetection";
import { getEligibleStaff, calculateEvenDistribution } from "@/lib/leadImport/assignment";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  try {
    const user = await requireAuth();

    if (!hasPermission(user.role, "import", "create")) {
      return NextResponse.json(
        { error: `FORBIDDEN: Role '${user.role}' lacks permission to import leads.` },
        { status: 403 }
      );
    }

    const body = await req.json();
    const { rows, mapping, filterStaffIds } = body;

    if (!rows || !Array.isArray(rows) || rows.length === 0) {
      return NextResponse.json({ error: "No rows provided for validation." }, { status: 400 });
    }

    if (!mapping || !mapping.name || !mapping.phone) {
      return NextResponse.json(
        { error: "Mapping must include at least 'name' and 'phone' columns." },
        { status: 400 }
      );
    }

    // 1. Validate rows against schema rules
    const { validRows, invalidRows } = validateMappedRows(rows, mapping);

    // 2. Perform duplicate and DNC analysis against file & database
    const { cleanRows, duplicates, dncRows } = await analyzeDuplicates(validRows);

    // 3. Fetch eligible staff for round-robin assignment planning
    const eligibleStaff = await getEligibleStaff(filterStaffIds);

    // 4. Calculate proposed round-robin distribution plan
    const distributionPlan =
      eligibleStaff.length > 0
        ? calculateEvenDistribution(validRows.length, eligibleStaff)
        : [];

    return NextResponse.json({
      success: true,
      summary: {
        totalRows: rows.length,
        validCount: validRows.length,
        invalidCount: invalidRows.length,
        cleanCount: cleanRows.length,
        duplicateCount: duplicates.length,
        dncCount: dncRows.length,
      },
      validRows,
      invalidRows,
      cleanRows,
      duplicates,
      dncRows,
      eligibleStaff,
      distributionPlan,
    });
  } catch (error: any) {
    console.error("Lead import validate error:", error);
    return NextResponse.json(
      { error: error.message || "Failed to validate mapped leads." },
      { status: 400 }
    );
  }
}
