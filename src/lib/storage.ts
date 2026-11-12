import fs from "fs/promises";
import path from "path";
import crypto from "crypto";

const UPLOAD_BASE = process.env.UPLOAD_DIR || "./storage/uploads";

export async function ensureUploadDir() {
  const absolutePath = path.resolve(process.cwd(), UPLOAD_BASE);
  await fs.mkdir(absolutePath, { recursive: true });
  return absolutePath;
}

export async function saveFile(
  buffer: Buffer,
  originalFilename: string,
  mimeType: string
): Promise<{ storageKey: string; fileSize: number }> {
  const uploadDir = await ensureUploadDir();
  const fileExt = path.extname(originalFilename).toLowerCase();
  
  // Validate allowed extensions (including videos)
  const allowedExtensions = [
    ".pdf",
    ".jpg",
    ".jpeg",
    ".png",
    ".webp",
    ".mp4",
    ".mov",
    ".webm",
    ".avi",
    ".mkv",
  ];
  if (!allowedExtensions.includes(fileExt)) {
    throw new Error(
      "Invalid file type. Only PDF, JPG, PNG, WebP and video files (.mp4, .mov, .webm, .avi, .mkv) are allowed."
    );
  }

  const uniqueId = crypto.randomUUID();
  const storageKey = `${uniqueId}${fileExt}`;
  const filePath = path.join(uploadDir, storageKey);

  // Security check: ensure path traversal is prevented
  const safePath = path.resolve(filePath);
  if (!safePath.startsWith(uploadDir)) {
    throw new Error("Illegal file path");
  }

  await fs.writeFile(safePath, buffer);
  return {
    storageKey,
    fileSize: buffer.length,
  };
}

export async function getFilePath(storageKey: string): Promise<string> {
  const uploadDir = await ensureUploadDir();
  // Prevent path traversal
  const sanitized = path.basename(storageKey);
  const resolved = path.resolve(uploadDir, sanitized);
  if (!resolved.startsWith(uploadDir)) {
    throw new Error("Invalid file storage key");
  }
  return resolved;
}

export async function deleteFile(storageKey: string): Promise<void> {
  try {
    const filePath = await getFilePath(storageKey);
    await fs.unlink(filePath);
  } catch (err) {
    console.error("Error deleting file:", err);
  }
}
