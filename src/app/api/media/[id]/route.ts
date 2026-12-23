import { NextResponse } from "next/server";
import { ensureCmsTables, getSql, isDatabaseConfigured } from "@/lib/db";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  if (!isDatabaseConfigured()) {
    return NextResponse.json({ error: "Not configured" }, { status: 404 });
  }

  const { id } = await context.params;
  if (!/^[a-zA-Z0-9-]{8,64}$/.test(id)) {
    return NextResponse.json({ error: "Invalid media ID" }, { status: 400 });
  }

  await ensureCmsTables();
  const sql = getSql();
  const rows = await sql`
    SELECT mime_type, data_base64 FROM cms_media WHERE id = ${id} LIMIT 1
  `;

  if (!rows.length) {
    return NextResponse.json({ error: "Media not found" }, { status: 404 });
  }

  const mime = String(rows[0].mime_type);
  const buffer = Buffer.from(String(rows[0].data_base64), "base64");

  return new NextResponse(buffer, {
    status: 200,
    headers: {
      "Content-Type": mime,
      "Content-Length": String(buffer.length),
      "Cache-Control": "public, max-age=31536000, immutable",
    },
  });
}
