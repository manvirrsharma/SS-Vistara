import { NextRequest, NextResponse } from "next/server";
import fs from "fs";
import path from "path";

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ fileName: string }> }
) {
  try {
    const { fileName } = await params;
    // Basic sanitization
    const safeName = path.basename(fileName);
    const filePath = path.join(process.cwd(), "storage", "uploads", "recordings", safeName);

    if (!fs.existsSync(filePath)) {
      return NextResponse.json({ error: "Recording file not found" }, { status: 404 });
    }

    const fileBuffer = fs.readFileSync(filePath);
    return new NextResponse(fileBuffer, {
      status: 200,
      headers: {
        "Content-Type": "audio/webm",
        "Content-Disposition": `inline; filename="${safeName}"`,
      },
    });
  } catch (err: any) {
    return NextResponse.json({ error: "Failed to stream recording" }, { status: 500 });
  }
}

