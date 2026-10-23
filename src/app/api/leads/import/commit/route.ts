import { NextRequest, NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth";
import { hasPermission } from "@/lib/permissions";
import { commitLeadImport, DuplicateResolutionStrategy } from "@/lib/leadImport/commitImport";
import { AssignmentMode } from "@/lib/leadImport/assignment";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  try {
    const user = await requireAuth();

    // Verify permission to import leads
    if (!hasPermission(user.role, "import", "create")) {
      return NextResponse.json(
        { error: `FORBIDDEN: Role '${user.role}' lacks permission to import leads.` },
        { status: 403 }
      );
    }

    const body = await req.json();
    const {
      batchName,
      fileSize,
      rows,
      mapping,
      validRows,
      invalidRows,
      duplicateStrategy,
      assignmentMode,
      singleAssigneeId,
      distributionStaffIds,
      selectedProjectInterestId,
    } = body;

    if (!batchName || (!validRows && !rows)) {
      return NextResponse.json(
        { error: "Missing required import commit parameters." },
        { status: 400 }
      );
    }

    const validStrategies: DuplicateResolutionStrategy[] = ["SKIP", "UPDATE", "FLAG_REVIEW"];
    if (!validStrategies.includes(duplicateStrategy)) {
      return NextResponse.json(
        { error: `Invalid duplicate strategy '${duplicateStrategy}'.` },
        { status: 400 }
      );
    }

    const validModes: AssignmentMode[] = ["MANUAL", "EVEN_DISTRIBUTION", "SINGLE_USER"];
    if (!validModes.includes(assignmentMode)) {
      return NextResponse.json(
        { error: `Invalid assignment mode '${assignmentMode}'.` },
        { status: 400 }
      );
    }

    // Execute server-revalidated transactional import commit
    // Never trust client-supplied duplicate determinations or assignment plans
    const result = await commitLeadImport({
      batchName,
      fileSize: fileSize || 0,
      importedById: user.id,
      userRole: user.role,
      rows,
      mapping,
      validRows,
      invalidRows,
      duplicateStrategy,
      assignmentMode,
      singleAssigneeId,
      distributionStaffIds,
      selectedProjectInterestId,
    });

    return NextResponse.json({
      success: true,
      result,
    });
  } catch (error: any) {
    console.error("Lead import commit error:", error);
    const statusCode = error.message?.startsWith("FORBIDDEN")
      ? 403
      : error.message?.includes("required") || error.message?.includes("ineligible")
      ? 400
      : 500;
    return NextResponse.json(
      { error: error.message || "Failed to commit lead import." },
      { status: statusCode }
    );
  }
}
