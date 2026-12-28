import fs from "fs/promises";
import path from "path";
import crypto from "crypto";
import { validateImageMagicBytes } from "./security";

const MAX_UPLOAD_BYTES = 5 * 1024 * 1024; // 5MB
const LOCAL_UPLOAD_DIR = path.resolve(process.cwd(), "public", "uploads");

export interface StoredFileResult {
  url: string;
  provider: "local" | "cloudinary" | "s3";
  filename: string;
  mime: string;
  sizeBytes: number;
}

export async function storeUploadedImage(file: File): Promise<StoredFileResult> {
  if (!file || file.size === 0) {
    throw new Error("File is empty.");
  }
  if (file.size > MAX_UPLOAD_BYTES) {
    throw new Error("Image exceeds maximum allowed size of 5MB.");
  }

  const arrayBuffer = await file.arrayBuffer();
  const buffer = Buffer.from(arrayBuffer);
  const magic = validateImageMagicBytes(buffer);

  if (!magic.valid || !magic.ext || !magic.mime) {
    throw new Error("Only valid JPEG, PNG, and WEBP images are permitted.");
  }

  const provider = (process.env.STORAGE_PROVIDER || "local").toLowerCase();

  // Cloudinary adapter when configured
  if (
    provider === "cloudinary" &&
    process.env.CLOUDINARY_CLOUD_NAME &&
    process.env.CLOUDINARY_API_KEY &&
    process.env.CLOUDINARY_API_SECRET
  ) {
    const timestamp = Math.floor(Date.now() / 1000);
    const folder = "maison-de-cake";
    const toSign = `folder=${folder}&timestamp=${timestamp}${process.env.CLOUDINARY_API_SECRET}`;
    const signature = crypto.createHash("sha1").update(toSign).digest("hex");

    const form = new FormData();
    form.append("file", new Blob([buffer], { type: magic.mime }));
    form.append("api_key", process.env.CLOUDINARY_API_KEY);
    form.append("timestamp", String(timestamp));
    form.append("folder", folder);
    form.append("signature", signature);

    const res = await fetch(
      `https://api.cloudinary.com/v1_1/${process.env.CLOUDINARY_CLOUD_NAME}/image/upload`,
      { method: "POST", body: form }
    );
    if (!res.ok) {
      throw new Error(`Cloudinary upload failed (${res.status})`);
    }
    const json = (await res.json()) as { secure_url: string; public_id: string };
    return {
      url: json.secure_url,
      provider: "cloudinary",
      filename: json.public_id,
      mime: magic.mime,
      sizeBytes: buffer.length,
    };
  }

  // Safe local disk storage with UUID filename
  await fs.mkdir(LOCAL_UPLOAD_DIR, { recursive: true });
  const filename = `${Date.now()}-${crypto.randomBytes(10).toString("hex")}.${magic.ext}`;
  const fullPath = path.join(LOCAL_UPLOAD_DIR, filename);
  await fs.writeFile(fullPath, buffer);

  return {
    url: `/api/uploads/${filename}`,
    provider: "local",
    filename,
    mime: magic.mime,
    sizeBytes: buffer.length,
  };
}
