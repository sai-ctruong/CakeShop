import fs from "fs/promises";
import path from "path";
import { NextResponse } from "next/server";

const SAFE_FILENAME = /^[0-9]+-[a-f0-9]+\.(jpg|png|webp)$/;

export async function GET(
  _request: Request,
  context: { params: Promise<{ filename: string }> }
) {
  const { filename } = await context.params;
  if (!SAFE_FILENAME.test(filename)) {
    return NextResponse.json({ error: "Invalid filename" }, { status: 400 });
  }

  const filePath = path.resolve(process.cwd(), "public", "uploads", filename);
  try {
    const data = await fs.readFile(filePath);
    const ext = filename.split(".").pop();
    const mime =
      ext === "png" ? "image/png" : ext === "webp" ? "image/webp" : "image/jpeg";

    return new NextResponse(data, {
      status: 200,
      headers: {
        "Content-Type": mime,
        "Cache-Control": "public, max-age=31536000, immutable",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch {
    return NextResponse.json({ error: "File not found" }, { status: 404 });
  }
}
