import { neon } from "@neondatabase/serverless";
import {
  DEFAULT_CMS_CONTENT,
  DEFAULT_EXPERIENCES,
  DEFAULT_PLAYGROUND,
  DEFAULT_WORKS,
  type CardColor,
  type CmsContent,
  type CmsExperience,
  type CmsWork,
  type WorkKind,
} from "./cmsTypes";

let schemaInitialized = false;

export function isDatabaseConfigured(): boolean {
  return Boolean(process.env.DATABASE_URL?.trim());
}

export function getSql() {
  const url = process.env.DATABASE_URL?.trim();
  if (!url) {
    throw new Error("DATABASE_URL belum diatur. Tambahkan connection string Neon Postgres di .env.local / Vercel.");
  }
  return neon(url);
}

export async function ensureCmsTables(): Promise<void> {
  if (schemaInitialized) return;
  const sql = getSql();

  await sql`
    CREATE TABLE IF NOT EXISTS cms_works (
      id SERIAL PRIMARY KEY,
      kind TEXT NOT NULL DEFAULT 'case_study',
      title_en TEXT NOT NULL,
      title_id TEXT NOT NULL,
      caption_en TEXT NOT NULL,
      caption_id TEXT NOT NULL,
      category_en TEXT NOT NULL,
      category_id TEXT NOT NULL,
      color TEXT NOT NULL DEFAULT 'indigo',
      image_url TEXT NOT NULL DEFAULT '',
      link_url TEXT NOT NULL DEFAULT '',
      tags TEXT[] NOT NULL DEFAULT '{}',
      sort_order INT NOT NULL DEFAULT 0,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `;

  await sql`
    CREATE TABLE IF NOT EXISTS cms_experiences (
      id SERIAL PRIMARY KEY,
      role_en TEXT NOT NULL,
      role_id TEXT NOT NULL,
      organization_en TEXT NOT NULL,
      organization_id TEXT NOT NULL,
      period_en TEXT NOT NULL,
      period_id TEXT NOT NULL,
      description_en TEXT NOT NULL,
      description_id TEXT NOT NULL,
      type_en TEXT NOT NULL DEFAULT 'Work',
      type_id TEXT NOT NULL DEFAULT 'Kerja',
      sort_order INT NOT NULL DEFAULT 0,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `;

  await sql`
    CREATE TABLE IF NOT EXISTS cms_media (
      id TEXT PRIMARY KEY,
      mime_type TEXT NOT NULL,
      data_base64 TEXT NOT NULL,
      size_bytes INT NOT NULL,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `;

  // Auto-seed initial portfolio items on first empty database run
  const workCountRows = await sql`SELECT COUNT(*)::int AS count FROM cms_works`;
  const workCount = Number(workCountRows[0]?.count ?? 0);
  if (workCount === 0) {
    for (const item of [...DEFAULT_WORKS, ...DEFAULT_PLAYGROUND]) {
      await sql`
        INSERT INTO cms_works (
          kind, title_en, title_id, caption_en, caption_id,
          category_en, category_id, color, image_url, link_url, tags, sort_order
        ) VALUES (
          ${item.kind}, ${item.title_en}, ${item.title_id}, ${item.caption_en}, ${item.caption_id},
          ${item.category_en}, ${item.category_id}, ${item.color}, ${item.image_url}, ${item.link_url},
          ${item.tags}, ${item.sort_order}
        )
      `;
    }
  }

  const expCountRows = await sql`SELECT COUNT(*)::int AS count FROM cms_experiences`;
  const expCount = Number(expCountRows[0]?.count ?? 0);
  if (expCount === 0) {
    for (const exp of DEFAULT_EXPERIENCES) {
      await sql`
        INSERT INTO cms_experiences (
          role_en, role_id, organization_en, organization_id,
          period_en, period_id, description_en, description_id,
          type_en, type_id, sort_order
        ) VALUES (
          ${exp.role_en}, ${exp.role_id}, ${exp.organization_en}, ${exp.organization_id},
          ${exp.period_en}, ${exp.period_id}, ${exp.description_en}, ${exp.description_id},
          ${exp.type_en}, ${exp.type_id}, ${exp.sort_order}
        )
      `;
    }
  }

  schemaInitialized = true;
}

function mapWorkRow(row: Record<string, unknown>): CmsWork {
  return {
    id: Number(row.id),
    kind: (row.kind === "playground" ? "playground" : "case_study") as WorkKind,
    title_en: String(row.title_en ?? ""),
    title_id: String(row.title_id ?? ""),
    caption_en: String(row.caption_en ?? ""),
    caption_id: String(row.caption_id ?? ""),
    category_en: String(row.category_en ?? ""),
    category_id: String(row.category_id ?? ""),
    color: (String(row.color ?? "indigo") as CardColor),
    image_url: String(row.image_url ?? ""),
    link_url: String(row.link_url ?? ""),
    tags: Array.isArray(row.tags) ? row.tags.map(String) : [],
    sort_order: Number(row.sort_order ?? 0),
  };
}

function mapExpRow(row: Record<string, unknown>): CmsExperience {
  return {
    id: Number(row.id),
    role_en: String(row.role_en ?? ""),
    role_id: String(row.role_id ?? ""),
    organization_en: String(row.organization_en ?? ""),
    organization_id: String(row.organization_id ?? ""),
    period_en: String(row.period_en ?? ""),
    period_id: String(row.period_id ?? ""),
    description_en: String(row.description_en ?? ""),
    description_id: String(row.description_id ?? ""),
    type_en: String(row.type_en ?? "Work"),
    type_id: String(row.type_id ?? "Kerja"),
    sort_order: Number(row.sort_order ?? 0),
  };
}

export async function fetchCmsContent(): Promise<CmsContent> {
  if (!isDatabaseConfigured()) {
    return DEFAULT_CMS_CONTENT;
  }

  try {
    await ensureCmsTables();
    const sql = getSql();
    const [workRows, expRows] = await Promise.all([
      sql`SELECT * FROM cms_works ORDER BY sort_order ASC, id ASC`,
      sql`SELECT * FROM cms_experiences ORDER BY sort_order ASC, id ASC`,
    ]);

    const allWorks = workRows.map((r) => mapWorkRow(r as Record<string, unknown>));
    const works = allWorks.filter((w) => w.kind === "case_study");
    const playground = allWorks.filter((w) => w.kind === "playground");
    const experiences = expRows.map((r) => mapExpRow(r as Record<string, unknown>));

    return {
      works: works.length > 0 ? works : DEFAULT_WORKS,
      playground: playground.length > 0 ? playground : DEFAULT_PLAYGROUND,
      experiences: experiences.length > 0 ? experiences : DEFAULT_EXPERIENCES,
      source: "neon",
    };
  } catch (err) {
    console.error("Neon CMS fetch fallback:", err);
    return DEFAULT_CMS_CONTENT;
  }
}
