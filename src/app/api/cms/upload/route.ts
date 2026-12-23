import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { isAdminAuthenticated } from "@/lib/adminAuth";
import { ensureCmsTables, getSql, isDatabaseConfigured } from "@/lib/db";

const ALLOWED_TYPES = new Set(["image/webp", "image/jpeg", "image/png", "image/avif"]);
const MAX_BYTES = 3 * 1024 * 1024; // 3MB

export async function POST(request: Request) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }
  if (!isDatabaseConfigured()) {
    return NextResponse.json({ error: "DATABASE_URL (Neon Postgres) belum dikonfigurasi." }, { status: 503 });
  }

  let formData: FormData;
  try {
    formData = await request.formData();
  } catch {
    return NextResponse.json({ error: "Upload harus berupa multipart/form-data." }, { status: 400 });
  }

  const file = formData.get("file");
  if (!(file instanceof File)) {
    return NextResponse.json({ error: "File gambar tidak ditemukan." }, { status: 400 });
  }

  if (!ALLOWED_TYPES.has(file.type)) {
    return NextResponse.json({ error: "Format gambar harus WebP, JPG, PNG, atau AVIF." }, { status: 400 });
  }

  if (file.size > MAX_BYTES) {
    return NextResponse.json({ error: "Ukuran file maksimal 3MB." }, { status: 400 });
  }

  await ensureCmsTables();
  const buffer = Buffer.from(await file.arrayBuffer());
  const base64 = buffer.toString("base64");
  const id = crypto.randomUUID();

  const sql = getSql();
  await sql`
    INSERT INTO cms_media (id, mime_type, data_base64, size_bytes)
    VALUES (${id}, ${file.type}, ${base64}, ${buffer.length})
  `;

  return NextResponse.json({ url: `/api/media/${id}`, size: buffer.length }, { status: 201 });
}
