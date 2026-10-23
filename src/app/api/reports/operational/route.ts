import { NextRequest, NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth";
import { generateOperationalReportSafe } from "@/lib/reports/operationalService";

export async function GET(req: NextRequest) {
  try {
    const user = await requireAuth();
    const { searchParams } = new URL(req.url);

    const report = await generateOperationalReportSafe(user, {
      startDate: searchParams.get("startDate"),
      endDate: searchParams.get("endDate"),
      projectId: searchParams.get("projectId"),
      staffId: searchParams.get("staffId"),
    });

    return NextResponse.json(report);
  } catch (error: any) {
    if (error.message === "UNAUTHORIZED") {
      return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 });
    }
    if (error.message?.startsWith("FORBIDDEN")) {
      return NextResponse.json({ error: error.message }, { status: 403 });
    }
    return NextResponse.json(
      { error: error.message || "Failed to generate operational report" },
      { status: 500 }
    );
  }
}
