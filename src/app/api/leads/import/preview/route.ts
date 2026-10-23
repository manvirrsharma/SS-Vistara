import { NextRequest, NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth";
import { hasPermission } from "@/lib/permissions";
import { parseSpreadsheet, suggestColumnMappings, IMPORT_LIMITS } from "@/lib/leadImport/parser";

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

    const formData = await req.formData();
    const file = formData.get("file") as File | null;

    if (!file) {
      return NextResponse.json({ error: "No file uploaded." }, { status: 400 });
    }

    // 1. File Size Verification
    if (file.size > IMPORT_LIMITS.MAX_FILE_SIZE_BYTES) {
      return NextResponse.json(
        {
          error: `File size exceeds the 10MB limit (received ${(file.size / (1024 * 1024)).toFixed(1)}MB).`,
        },
        { status: 400 }
      );
    }

    // 2. Extension & MIME Verification
    const fileName = file.name;
    const ext = fileName.toLowerCase().slice(fileName.lastIndexOf("."));
    if (!IMPORT_LIMITS.SUPPORTED_EXTENSIONS.includes(ext)) {
      return NextResponse.json(
        {
          error: `Invalid file extension '${ext}'. Supported extensions: .csv, .xlsx, .xls`,
        },
        { status: 400 }
      );
    }

    const bytes = await file.arrayBuffer();
    const buffer = Buffer.from(bytes);

    // 3. Parse and sample spreadsheet
    const { headers, sampleRows, totalRows, allRows } = parseSpreadsheet(buffer, fileName);

    // 4. Suggest column mappings
    const suggestedMapping = suggestColumnMappings(headers);

    return NextResponse.json({
      success: true,
      fileName,
      fileSize: file.size,
      totalRows,
      headers,
      sampleRows,
      suggestedMapping,
      allRows,
    });
  } catch (error: any) {
    console.error("Lead import preview error:", error);
    return NextResponse.json(
      { error: error.message || "Failed to parse uploaded spreadsheet." },
      { status: 400 }
    );
  }
}
