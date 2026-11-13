import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import fs from "fs";
import path from "path";

export async function POST(req: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const formData = await req.formData();
    const audioFile = formData.get("audio") as Blob | null;
    const leadId = (formData.get("leadId") as string) || "";
    const customerName = (formData.get("customerName") as string) || "Customer";
    const duration = Number(formData.get("duration") || 0);
    const mode = (formData.get("mode") as string) || "INTERNET";

    if (!audioFile) {
      return NextResponse.json({ error: "No audio file provided" }, { status: 400 });
    }

    const buffer = Buffer.from(await audioFile.arrayBuffer());
    const uploadDir = path.join(process.cwd(), "storage", "uploads", "recordings");

    if (!fs.existsSync(uploadDir)) {
      fs.mkdirSync(uploadDir, { recursive: true });
    }

    const fileName = `rec_${Date.now()}_${leadId ? leadId.slice(0, 8) : "direct"}.webm`;
    const filePath = path.join(uploadDir, fileName);
    fs.writeFileSync(filePath, buffer);

    const recordingUrl = `/api/calling/recordings/${fileName}`;

    // If linked to a lead, log a call record with this recording
    if (leadId) {
      try {
        await prisma.callLog.create({
          data: {
            leadId,
            staffId: user.id,
            outcome: "ANSWERED",
            notes: `Audio Recording saved (${Math.floor(duration / 60)}m ${duration % 60}s) [${mode} CALL] - URL: ${recordingUrl}`,
          },
        });
      } catch (logErr) {
        console.warn("Could not auto-create CallLog:", logErr);
      }
    }

    return NextResponse.json({
      success: true,
      fileName,
      recordingUrl,
      duration,
    });
  } catch (err: any) {
    console.error("Recording upload error:", err);
    return NextResponse.json({ error: err.message || "Failed to save recording" }, { status: 500 });
  }
}

