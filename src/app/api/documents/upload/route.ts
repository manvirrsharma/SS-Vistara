import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/auth";
import { saveFile } from "@/lib/storage";
import { logActivity } from "@/lib/activity";

export async function POST(req: NextRequest) {
  try {
    const user = await requireAuth();
    const formData = await req.formData();
    const file = formData.get("file") as File | null;
    const title = (formData.get("title") as string) || file?.name || "Uploaded Document";

    const propertyId = formData.get("propertyId") as string | null;
    const contactId = formData.get("contactId") as string | null;
    const dealId = formData.get("dealId") as string | null;
    const rentalAgreementId = formData.get("rentalAgreementId") as string | null;
    const rentCollectionId = formData.get("rentCollectionId") as string | null;

    if (!file) {
      return NextResponse.json({ error: "No file provided" }, { status: 400 });
    }

    const bytes = await file.arrayBuffer();
    const buffer = Buffer.from(bytes);

    const { storageKey, fileSize } = await saveFile(buffer, file.name, file.type);

    const document = await prisma.document.create({
      data: {
        title,
        fileName: file.name,
        fileSize,
        mimeType: file.type || "application/octet-stream",
        storageKey,
        uploadedById: user.id,
        propertyId: propertyId || null,
        contactId: contactId || null,
        dealId: dealId || null,
        rentalAgreementId: rentalAgreementId || null,
        rentCollectionId: rentCollectionId || null,
      },
    });

    await logActivity({
      userId: user.id,
      action: "DOCUMENT_UPLOADED",
      entityType: "Document",
      entityId: document.id,
      description: `Uploaded document "${document.title}" (${file.name})`,
    });

    return NextResponse.json({ success: true, document });
  } catch (error: any) {
    console.error("Upload error:", error);
    return NextResponse.json({ error: error.message || "Failed to upload document" }, { status: 500 });
  }
}
