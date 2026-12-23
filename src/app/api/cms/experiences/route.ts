import { NextResponse } from "next/server";
import { isAdminAuthenticated } from "@/lib/adminAuth";
import { ensureCmsTables, getSql, isDatabaseConfigured } from "@/lib/db";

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

function sanitizeExpPayload(body: Record<string, unknown>) {
  const role_en = String(body.role_en ?? "").trim();
  const role_id = String(body.role_id ?? role_en).trim();
  const organization_en = String(body.organization_en ?? "").trim();
  const organization_id = String(body.organization_id ?? organization_en).trim();
  const period_en = String(body.period_en ?? "").trim();
  const period_id = String(body.period_id ?? period_en).trim();
  const description_en = String(body.description_en ?? "").trim();
  const description_id = String(body.description_id ?? description_en).trim();
  const type_en = String(body.type_en ?? "Work").trim();
  const type_id = String(body.type_id ?? type_en).trim();
  const sort_order = Number.isFinite(Number(body.sort_order)) ? Math.round(Number(body.sort_order)) : 0;

  return {
    role_en,
    role_id,
    organization_en,
    organization_id,
    period_en,
    period_id,
    description_en,
    description_id,
    type_en,
    type_id,
    sort_order,
  };
}

export async function POST(request: Request) {
  const denied = await guardAdmin();
  if (denied) return denied;

  const body = (await request.json()) as Record<string, unknown>;
  const data = sanitizeExpPayload(body);
  if (!data.role_en || !data.organization_en) {
    return NextResponse.json({ error: "Peran & Organisasi (EN) wajib diisi." }, { status: 400 });
  }

  const sql = getSql();
  const rows = await sql`
    INSERT INTO cms_experiences (
      role_en, role_id, organization_en, organization_id,
      period_en, period_id, description_en, description_id,
      type_en, type_id, sort_order
    ) VALUES (
      ${data.role_en}, ${data.role_id}, ${data.organization_en}, ${data.organization_id},
      ${data.period_en}, ${data.period_id}, ${data.description_en}, ${data.description_id},
      ${data.type_en}, ${data.type_id}, ${data.sort_order}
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

  const data = sanitizeExpPayload(body);
  if (!data.role_en || !data.organization_en) {
    return NextResponse.json({ error: "Peran & Organisasi (EN) wajib diisi." }, { status: 400 });
  }

  const sql = getSql();
  const rows = await sql`
    UPDATE cms_experiences SET
      role_en = ${data.role_en},
      role_id = ${data.role_id},
      organization_en = ${data.organization_en},
      organization_id = ${data.organization_id},
      period_en = ${data.period_en},
      period_id = ${data.period_id},
      description_en = ${data.description_en},
      description_id = ${data.description_id},
      type_en = ${data.type_en},
      type_id = ${data.type_id},
      sort_order = ${data.sort_order}
    WHERE id = ${id}
    RETURNING *
  `;
  if (!rows.length) {
    return NextResponse.json({ error: "Pengalaman tidak ditemukan." }, { status: 404 });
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
  await sql`DELETE FROM cms_experiences WHERE id = ${id}`;
  return NextResponse.json({ ok: true });
}
