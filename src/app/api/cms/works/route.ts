import { NextResponse } from "next/server";
import { isAdminAuthenticated } from "@/lib/adminAuth";
import { ensureCmsTables, getSql, isDatabaseConfigured } from "@/lib/db";

const VALID_COLORS = new Set(["indigo", "rose", "cyan", "amber", "emerald", "violet"]);

async function guardAdmin() {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized. Silakan login terlebih dahulu." }, { status: 401 });
  }
  if (!isDatabaseConfigured()) {
    return NextResponse.json({ error: "DATABASE_URL (Neon Postgres) belum dikonfigurasi." }, { status: 503 });
  }
  await ensureCmsTables();
  return null;
}

function sanitizeWorkPayload(body: Record<string, unknown>) {
  const kind = body.kind === "playground" ? "playground" : "case_study";
  const title_en = String(body.title_en ?? "").trim();
  const title_id = String(body.title_id ?? title_en).trim();
  const caption_en = String(body.caption_en ?? "").trim();
  const caption_id = String(body.caption_id ?? caption_en).trim();
  const category_en = String(body.category_en ?? "Work").trim();
  const category_id = String(body.category_id ?? category_en).trim();
  const colorRaw = String(body.color ?? "indigo").trim();
  const color = VALID_COLORS.has(colorRaw) ? colorRaw : "indigo";
  const image_url = String(body.image_url ?? "").trim();
  const link_url = String(body.link_url ?? "").trim();
  const sort_order = Number.isFinite(Number(body.sort_order)) ? Math.round(Number(body.sort_order)) : 0;
  const tags = Array.isArray(body.tags)
    ? body.tags.map((t) => String(t).trim()).filter(Boolean)
    : String(body.tags ?? "")
        .split(",")
        .map((t) => t.trim())
        .filter(Boolean);

  return {
    kind,
    title_en,
    title_id,
    caption_en,
    caption_id,
    category_en,
    category_id,
    color,
    image_url,
    link_url,
    tags,
    sort_order,
  };
}

export async function POST(request: Request) {
  const denied = await guardAdmin();
  if (denied) return denied;

  const body = (await request.json()) as Record<string, unknown>;
  const data = sanitizeWorkPayload(body);
  if (!data.title_en) {
    return NextResponse.json({ error: "Judul (EN) wajib diisi." }, { status: 400 });
  }

  const sql = getSql();
  const rows = await sql`
    INSERT INTO cms_works (
      kind, title_en, title_id, caption_en, caption_id,
      category_en, category_id, color, image_url, link_url, tags, sort_order
    ) VALUES (
      ${data.kind}, ${data.title_en}, ${data.title_id}, ${data.caption_en}, ${data.caption_id},
      ${data.category_en}, ${data.category_id}, ${data.color}, ${data.image_url}, ${data.link_url},
      ${data.tags}, ${data.sort_order}
    )
    RETURNING *
  `;
  return NextResponse.json({ item: rows[0] }, { status: 201 });
}

export async function PUT(request: Request) {
  const denied = await guardAdmin();
  if (denied) return denied;

  const body = (await request.json()) as Record<string, unknown>;
  const id = Number(body.id);
  if (!Number.isInteger(id) || id <= 0) {
    return NextResponse.json({ error: "ID tidak valid." }, { status: 400 });
  }

  const data = sanitizeWorkPayload(body);
  if (!data.title_en) {
    return NextResponse.json({ error: "Judul (EN) wajib diisi." }, { status: 400 });
  }

  const sql = getSql();
  const rows = await sql`
    UPDATE cms_works SET
      kind = ${data.kind},
      title_en = ${data.title_en},
      title_id = ${data.title_id},
      caption_en = ${data.caption_en},
      caption_id = ${data.caption_id},
      category_en = ${data.category_en},
      category_id = ${data.category_id},
      color = ${data.color},
      image_url = ${data.image_url},
      link_url = ${data.link_url},
      tags = ${data.tags},
      sort_order = ${data.sort_order}
    WHERE id = ${id}
    RETURNING *
  `;

  if (!rows.length) {
    return NextResponse.json({ error: "Item tidak ditemukan." }, { status: 404 });
  }
  return NextResponse.json({ item: rows[0] });
}

export async function DELETE(request: Request) {
  const denied = await guardAdmin();
  if (denied) return denied;

  const { searchParams } = new URL(request.url);
  const id = Number(searchParams.get("id"));
  if (!Number.isInteger(id) || id <= 0) {
    return NextResponse.json({ error: "ID tidak valid." }, { status: 400 });
  }

  const sql = getSql();
  await sql`DELETE FROM cms_works WHERE id = ${id}`;
  return NextResponse.json({ ok: true });
}
