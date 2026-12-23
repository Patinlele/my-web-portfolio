import { connection, NextResponse } from "next/server";
import { fetchCmsContent } from "@/lib/db";

export async function GET() {
  await connection();
  const content = await fetchCmsContent();
  return NextResponse.json(content, {
    headers: { "Cache-Control": "no-store" },
  });
}
