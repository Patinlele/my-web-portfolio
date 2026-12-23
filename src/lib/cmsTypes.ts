import { dictionary } from "@/data/i18n";
import { gallery, projects } from "@/data/portfolio";

export type WorkKind = "case_study" | "playground";
export type CardColor = "indigo" | "rose" | "cyan" | "amber" | "emerald" | "violet";

export type CmsWork = {
  id: number;
  kind: WorkKind;
  title_en: string;
  title_id: string;
  caption_en: string;
  caption_id: string;
  category_en: string;
  category_id: string;
  color: CardColor;
  image_url: string;
  link_url: string;
  tags: string[];
  sort_order: number;
};

export type CmsExperience = {
  id: number;
  role_en: string;
  role_id: string;
  organization_en: string;
  organization_id: string;
  period_en: string;
  period_id: string;
  description_en: string;
  description_id: string;
  type_en: string;
  type_id: string;
  sort_order: number;
};

export type CmsContent = {
  works: CmsWork[];
  playground: CmsWork[];
  experiences: CmsExperience[];
  source: "neon" | "fallback";
};

const baseWorkMeta = [
  ...projects.map((p) => ({
    image: "",
    color: p.color as CardColor,
    linkUrl: p.demoUrl,
    tags: p.tags,
  })),
  ...gallery.slice(0, 4).map((g) => ({
    image: g.image,
    color: g.color as CardColor,
    linkUrl: g.linkUrl,
    tags: [] as string[],
  })),
];

export const DEFAULT_WORKS: CmsWork[] = dictionary.en.gallery.items.map((enItem, i) => {
  const idItem = dictionary.id.gallery.items[i] ?? enItem;
  const meta = baseWorkMeta[i] ?? { image: "", color: "indigo" as CardColor, linkUrl: "", tags: [] };
  return {
    id: i + 1,
    kind: "case_study",
    title_en: enItem.title,
    title_id: idItem.title,
    caption_en: enItem.caption,
    caption_id: idItem.caption,
    category_en: enItem.category,
    category_id: idItem.category,
    color: meta.color,
    image_url: meta.image,
    link_url: meta.linkUrl,
    tags: meta.tags,
    sort_order: i,
  };
});

export const DEFAULT_PLAYGROUND: CmsWork[] = dictionary.en.playground.tiles.map((enTile, i) => {
  const idTile = dictionary.id.playground.tiles[i] ?? enTile;
  const g = gallery[i];
  return {
    id: 100 + i + 1,
    kind: "playground",
    title_en: enTile.title,
    title_id: idTile.title,
    caption_en: enTile.caption,
    caption_id: idTile.caption,
    category_en: enTile.category,
    category_id: idTile.category,
    color: (g?.color as CardColor) ?? "indigo",
    image_url: g?.image ?? "",
    link_url: g?.linkUrl ?? "",
    tags: [],
    sort_order: i,
  };
});

export const DEFAULT_EXPERIENCES: CmsExperience[] = dictionary.en.experience.roles.map((enRole, i) => {
  const idRole = dictionary.id.experience.roles[i] ?? enRole;
  return {
    id: i + 1,
    role_en: enRole.role,
    role_id: idRole.role,
    organization_en: enRole.organization,
    organization_id: idRole.organization,
    period_en: enRole.period,
    period_id: idRole.period,
    description_en: enRole.description,
    description_id: idRole.description,
    type_en: enRole.type,
    type_id: idRole.type,
    sort_order: i,
  };
});

export const DEFAULT_CMS_CONTENT: CmsContent = {
  works: DEFAULT_WORKS,
  playground: DEFAULT_PLAYGROUND,
  experiences: DEFAULT_EXPERIENCES,
  source: "fallback",
};
