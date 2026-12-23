"use client";

import { useCallback, useEffect, useState, type ChangeEvent, type FormEvent } from "react";
import Link from "next/link";
import type { CardColor, CmsContent, CmsExperience, CmsWork, WorkKind } from "@/lib/cmsTypes";
import { playClick, playSuccess } from "@/lib/sfx";

type AuthStatus = {
  loading: boolean;
  authenticated: boolean;
  dbConfigured: boolean;
  adminConfigured: boolean;
};

type ActiveTab = "case_study" | "playground" | "experiences";

const COLORS: { id: CardColor; label: string; swatch: string }[] = [
  { id: "indigo", label: "Indigo", swatch: "#2c3566" },
  { id: "rose", label: "Rose", swatch: "#5c2233" },
  { id: "cyan", label: "Cyan", swatch: "#174b61" },
  { id: "amber", label: "Amber", swatch: "#61431e" },
  { id: "emerald", label: "Emerald", swatch: "#1b543f" },
  { id: "violet", label: "Violet", swatch: "#432b70" },
];

const emptyWorkForm = (kind: WorkKind): Omit<CmsWork, "id"> & { id?: number; tagsText: string } => ({
  kind,
  title_en: "",
  title_id: "",
  caption_en: "",
  caption_id: "",
  category_en: kind === "playground" ? "Photo" : "Web",
  category_id: kind === "playground" ? "Foto" : "Web",
  color: "indigo",
  image_url: "",
  link_url: "",
  tags: [],
  tagsText: "",
  sort_order: 0,
});

const emptyExpForm = (): Omit<CmsExperience, "id"> & { id?: number } => ({
  role_en: "",
  role_id: "",
  organization_en: "",
  organization_id: "",
  period_en: "2025 — Present",
  period_id: "2025 — Sekarang",
  description_en: "",
  description_id: "",
  type_en: "Work",
  type_id: "Kerja",
  sort_order: 0,
});

// Client-side Canvas WebP compression (max 1400px, crisp ~80-150KB) before uploading to Neon
async function compressImageToWebp(file: File): Promise<File> {
  if (file.type === "image/webp" && file.size < 350 * 1024) return file;
  const bitmap = await createImageBitmap(file);
  const maxDim = 1400;
  const scale = Math.min(1, maxDim / Math.max(bitmap.width, bitmap.height));
  const w = Math.max(1, Math.round(bitmap.width * scale));
  const h = Math.max(1, Math.round(bitmap.height * scale));

  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d")!;
  ctx.drawImage(bitmap, 0, 0, w, h);
  bitmap.close();

  const blob = await new Promise<Blob | null>((resolve) =>
    canvas.toBlob((b) => resolve(b), "image/webp", 0.84)
  );
  if (!blob) return file;
  return new File([blob], "upload.webp", { type: "image/webp" });
}

export default function AdminDashboard() {
  const [auth, setAuth] = useState<AuthStatus>({
    loading: true,
    authenticated: false,
    dbConfigured: false,
    adminConfigured: false,
  });
  const [password, setPassword] = useState("");
  const [authError, setAuthError] = useState("");
  const [submittingAuth, setSubmittingAuth] = useState(false);

  const [tab, setTab] = useState<ActiveTab>("case_study");
  const [content, setContent] = useState<CmsContent | null>(null);
  const [busy, setBusy] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [notice, setNotice] = useState("");

  const [workForm, setWorkForm] = useState(emptyWorkForm("case_study"));
  const [expForm, setExpForm] = useState(emptyExpForm());
  const [editorOpen, setEditorOpen] = useState(false);

  const loadContent = useCallback(async () => {
    const res = await fetch("/api/cms/content", { cache: "no-store" });
    if (res.ok) {
      const data = (await res.json()) as CmsContent;
      setContent(data);
    }
  }, []);

  const checkAuth = useCallback(async () => {
    try {
      const res = await fetch("/api/admin/auth", { cache: "no-store" });
      const data = (await res.json()) as Omit<AuthStatus, "loading">;
      setAuth({ loading: false, ...data });
      if (data.authenticated) {
        await loadContent();
      }
    } catch {
      setAuth({ loading: false, authenticated: false, dbConfigured: false, adminConfigured: false });
    }
  }, [loadContent]);

  useEffect(() => {
    let active = true;
    fetch("/api/admin/auth", { cache: "no-store" })
      .then((res) => res.json() as Promise<Omit<AuthStatus, "loading">>)
      .then(async (data) => {
        if (!active) return;
        setAuth({ loading: false, ...data });
        if (data.authenticated) {
          const contentRes = await fetch("/api/cms/content", { cache: "no-store" });
          if (active && contentRes.ok) {
            setContent((await contentRes.json()) as CmsContent);
          }
        }
      })
      .catch(() => {
        if (active) {
          setAuth({ loading: false, authenticated: false, dbConfigured: false, adminConfigured: false });
        }
      });
    return () => {
      active = false;
    };
  }, []);

  async function onLogin(e: FormEvent) {
    e.preventDefault();
    setSubmittingAuth(true);
    setAuthError("");
    try {
      const res = await fetch("/api/admin/auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) throw new Error(data.error || "Login gagal.");
      setPassword("");
      playSuccess();
      await checkAuth();
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : "Login gagal.");
    } finally {
      setSubmittingAuth(false);
    }
  }

  async function onLogout() {
    await fetch("/api/admin/auth", { method: "DELETE" });
    setAuth((prev) => ({ ...prev, authenticated: false }));
    setContent(null);
  }

  async function onUploadFile(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    setNotice("");
    try {
      const optimized = await compressImageToWebp(file);
      const fd = new FormData();
      fd.append("file", optimized);
      const res = await fetch("/api/cms/upload", { method: "POST", body: fd });
      const data = (await res.json()) as { url?: string; error?: string; size?: number };
      if (!res.ok || !data.url) throw new Error(data.error || "Upload gagal.");
      setWorkForm((prev) => ({ ...prev, image_url: data.url! }));
      playSuccess();
      setNotice(`Gambar berhasil di-upload (${Math.round((data.size ?? 0) / 1024)} KB WebP).`);
    } catch (err) {
      setNotice(err instanceof Error ? err.message : "Gagal mengupload gambar.");
    } finally {
      setUploading(false);
      e.target.value = "";
    }
  }

  async function saveWork(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setNotice("");
    try {
      const isEdit = Boolean(workForm.id);
      const payload = {
        ...workForm,
        tags: workForm.tagsText
          .split(",")
          .map((t) => t.trim())
          .filter(Boolean),
      };
      const res = await fetch("/api/cms/works", {
        method: isEdit ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) throw new Error(data.error || "Gagal menyimpan item.");
      playSuccess();
      setEditorOpen(false);
      setNotice(isEdit ? "Perubahan tersimpan ke Neon Postgres." : "Item baru berhasil ditambahkan.");
      await loadContent();
    } catch (err) {
      setNotice(err instanceof Error ? err.message : "Gagal menyimpan.");
    } finally {
      setBusy(false);
    }
  }

  async function deleteWork(id: number) {
    if (!window.confirm("Hapus item ini dari database?")) return;
    setBusy(true);
    try {
      const res = await fetch(`/api/cms/works?id=${id}`, { method: "DELETE" });
      if (!res.ok) throw new Error("Gagal menghapus item.");
      playClick();
      setNotice("Item dihapus.");
      await loadContent();
    } catch (err) {
      setNotice(err instanceof Error ? err.message : "Gagal menghapus.");
    } finally {
      setBusy(false);
    }
  }

  async function saveExperience(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setNotice("");
    try {
      const isEdit = Boolean(expForm.id);
      const res = await fetch("/api/cms/experiences", {
        method: isEdit ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(expForm),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) throw new Error(data.error || "Gagal menyimpan pengalaman.");
      playSuccess();
      setEditorOpen(false);
      setNotice(isEdit ? "Pengalaman diperbarui." : "Pengalaman baru ditambahkan.");
      await loadContent();
    } catch (err) {
      setNotice(err instanceof Error ? err.message : "Gagal menyimpan.");
    } finally {
      setBusy(false);
    }
  }

  async function deleteExperience(id: number) {
    if (!window.confirm("Hapus pengalaman ini dari database?")) return;
    setBusy(true);
    try {
      const res = await fetch(`/api/cms/experiences?id=${id}`, { method: "DELETE" });
      if (!res.ok) throw new Error("Gagal menghapus.");
      playClick();
      setNotice("Pengalaman dihapus.");
      await loadContent();
    } catch (err) {
      setNotice(err instanceof Error ? err.message : "Gagal menghapus.");
    } finally {
      setBusy(false);
    }
  }

  function startNewItem() {
    if (tab === "experiences") {
      setExpForm({ ...emptyExpForm(), sort_order: content?.experiences.length ?? 0 });
    } else {
      const list = tab === "playground" ? content?.playground : content?.works;
      setWorkForm({ ...emptyWorkForm(tab), sort_order: list?.length ?? 0 });
    }
    setEditorOpen(true);
  }

  function startEditWork(item: CmsWork) {
    setWorkForm({ ...item, tagsText: item.tags.join(", ") });
    setEditorOpen(true);
  }

  function startEditExp(item: CmsExperience) {
    setExpForm({ ...item });
    setEditorOpen(true);
  }

  if (auth.loading) {
    return (
      <main className="site-container min-h-screen pb-20 pt-32">
        <p className="text-sm text-muted">Memuat panel CMS...</p>
      </main>
    );
  }

  if (!auth.authenticated) {
    return (
      <main className="site-container flex min-h-screen flex-col justify-center pb-20 pt-28">
        <div className="mx-auto w-full max-w-md rounded-[20px] border border-line bg-bg p-7 sm:p-9">
          <p className="text-xs font-medium uppercase tracking-[0.08em] text-label">Neon Postgres CMS</p>
          <h1 className="mt-2 text-3xl font-normal tracking-[-0.025em] text-fg">Admin Login</h1>
          <p className="mt-2 text-sm text-muted">
            Kelola karya, playground, dan pengalaman portfolio secara real-time.
          </p>

          {(!auth.dbConfigured || !auth.adminConfigured) && (
            <div className="mt-5 rounded-xl border border-line bg-surface p-4 text-xs leading-relaxed text-muted">
              <p className="font-medium text-fg">Setup Environment Variables diperlukan:</p>
              <ul className="mt-2 list-disc space-y-1 pl-4">
                {!auth.dbConfigured && (
                  <li>
                    Tambahkan <code className="text-fg">DATABASE_URL</code> dari Neon Postgres (Vercel Storage → Neon atau neon.tech).
                  </li>
                )}
                {!auth.adminConfigured && (
                  <li>
                    Tambahkan <code className="text-fg">ADMIN_PASSWORD</code> di <code className="text-fg">.env.local</code> &amp; Vercel.
                  </li>
                )}
              </ul>
            </div>
          )}

          <form onSubmit={onLogin} className="mt-6 space-y-4">
            <div>
              <label htmlFor="admin-password" className="block text-xs font-medium text-muted">
                Password Admin
              </label>
              <input
                id="admin-password"
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Masukkan ADMIN_PASSWORD"
                className="mt-2 h-12 w-full rounded-xl border border-line bg-surface px-4 text-sm text-fg outline-none focus:border-fg"
              />
            </div>

            {authError && <p className="text-xs text-[#b42318]">{authError}</p>}

            <button
              type="submit"
              disabled={submittingAuth || !auth.adminConfigured}
              className="pill-solid w-full disabled:cursor-not-allowed disabled:opacity-50"
            >
              {submittingAuth ? "Memverifikasi..." : "Masuk ke Dashboard"}
            </button>
          </form>

          <p className="mt-6 text-center text-xs text-muted">
            <Link href="/" className="underline underline-offset-4 hover:text-fg">
              ← Kembali ke portfolio
            </Link>
          </p>
        </div>
      </main>
    );
  }

  const activeWorks = tab === "playground" ? content?.playground ?? [] : content?.works ?? [];

  return (
    <main className="site-container min-h-screen pb-24 pt-28">
      {/* Top Bar */}
      <div className="flex flex-col gap-5 border-b border-line pb-8 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div className="flex items-center gap-2.5">
            <span
              className={`size-2 rounded-full ${
                content?.source === "neon" ? "bg-emerald-500" : "bg-amber-500"
              }`}
            />
            <span className="text-xs font-medium text-muted">
              {content?.source === "neon"
                ? "Terhubung ke Neon Postgres (Live)"
                : "DATABASE_URL belum diatur (Mode Fallback)"}
            </span>
          </div>
          <h1 className="mt-2 text-3xl font-normal tracking-[-0.025em] text-fg sm:text-4xl">
            Portfolio CMS
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button type="button" onClick={startNewItem} className="pill-solid">
            + Tambah {tab === "experiences" ? "Pengalaman" : tab === "playground" ? "Foto Playground" : "Karya"}
          </button>
          <Link
            href="/"
            className="btn-glow inline-flex h-[45px] items-center rounded-full border border-line px-5 text-sm font-medium text-fg"
          >
            Lihat Web ↗
          </Link>
          <button
            type="button"
            onClick={onLogout}
            className="btn-glow inline-flex h-[45px] cursor-pointer items-center rounded-full border border-line px-4 text-sm text-muted hover:text-fg"
          >
            Logout
          </button>
        </div>
      </div>

      {notice && (
        <p className="mt-5 rounded-xl border border-line bg-surface px-4 py-3 text-sm text-fg">
          {notice}
        </p>
      )}

      {/* Section Tabs */}
      <div className="mt-8 flex flex-wrap gap-2">
        {(
          [
            { id: "case_study", label: `Case Studies (${content?.works.length ?? 0})` },
            { id: "playground", label: `Playground (${content?.playground.length ?? 0})` },
            { id: "experiences", label: `Pengalaman (${content?.experiences.length ?? 0})` },
          ] as const
        ).map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => {
              setTab(item.id);
              setEditorOpen(false);
            }}
            className={`btn-glow cursor-pointer rounded-full border px-4 py-2 text-sm font-medium transition-colors ${
              tab === item.id
                ? "border-fg bg-solid-bg text-solid-fg"
                : "border-line text-muted hover:text-fg"
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {/* Inline Editor Panel */}
      {editorOpen && (
        <div className="mt-8 rounded-[20px] border border-line bg-surface p-6 sm:p-8">
          <div className="mb-6 flex items-center justify-between">
            <h2 className="text-xl font-medium text-fg">
              {tab === "experiences"
                ? expForm.id
                  ? "Edit Pengalaman"
                  : "Tambah Pengalaman"
                : workForm.id
                  ? "Edit Item"
                  : "Tambah Item Baru"}
            </h2>
            <button
              type="button"
              onClick={() => setEditorOpen(false)}
              className="shelf-btn"
              aria-label="Tutup editor"
            >
              ×
            </button>
          </div>

          {tab === "experiences" ? (
            <form onSubmit={saveExperience} className="grid gap-4 sm:grid-cols-2">
              <label className="text-xs text-muted">
                Role (EN) *
                <input
                  required
                  value={expForm.role_en}
                  onChange={(e) => setExpForm({ ...expForm, role_en: e.target.value })}
                  className="mt-1.5 h-11 w-full rounded-xl border border-line bg-bg px-3.5 text-sm text-fg outline-none focus:border-fg"
                />
              </label>
              <label className="text-xs text-muted">
                Peran (ID)
                <input
                  value={expForm.role_id}
                  onChange={(e) => setExpForm({ ...expForm, role_id: e.target.value })}
                  placeholder="Kosongkan untuk samakan dengan EN"
                  className="mt-1.5 h-11 w-full rounded-xl border border-line bg-bg px-3.5 text-sm text-fg outline-none focus:border-fg"
                />
              </label>

              <label className="text-xs text-muted">
                Organization (EN) *
                <input
                  required
                  value={expForm.organization_en}
                  onChange={(e) => setExpForm({ ...expForm, organization_en: e.target.value })}
                  className="mt-1.5 h-11 w-full rounded-xl border border-line bg-bg px-3.5 text-sm text-fg outline-none focus:border-fg"
                />
              </label>
              <label className="text-xs text-muted">
                Organisasi / Perusahaan (ID)
                <input
                  value={expForm.organization_id}
                  onChange={(e) => setExpForm({ ...expForm, organization_id: e.target.value })}
                  className="mt-1.5 h-11 w-full rounded-xl border border-line bg-bg px-3.5 text-sm text-fg outline-none focus:border-fg"
                />
              </label>

              <label className="text-xs text-muted">
                Period (EN)
                <input
                  value={expForm.period_en}
                  onChange={(e) => setExpForm({ ...expForm, period_en: e.target.value })}
                  className="mt-1.5 h-11 w-full rounded-xl border border-line bg-bg px-3.5 text-sm text-fg outline-none focus:border-fg"
                />
              </label>
              <label className="text-xs text-muted">
                Periode (ID)
                <input
                  value={expForm.period_id}
                  onChange={(e) => setExpForm({ ...expForm, period_id: e.target.value })}
                  className="mt-1.5 h-11 w-full rounded-xl border border-line bg-bg px-3.5 text-sm text-fg outline-none focus:border-fg"
                />
              </label>

              <label className="text-xs text-muted sm:col-span-2">
                Description (EN)
                <textarea
                  rows={2}
                  value={expForm.description_en}
                  onChange={(e) => setExpForm({ ...expForm, description_en: e.target.value })}
                  className="mt-1.5 w-full rounded-xl border border-line bg-bg p-3.5 text-sm text-fg outline-none focus:border-fg"
                />
              </label>
              <label className="text-xs text-muted sm:col-span-2">
                Deskripsi (ID)
                <textarea
                  rows={2}
                  value={expForm.description_id}
                  onChange={(e) => setExpForm({ ...expForm, description_id: e.target.value })}
                  className="mt-1.5 w-full rounded-xl border border-line bg-bg p-3.5 text-sm text-fg outline-none focus:border-fg"
                />
              </label>

              <label className="text-xs text-muted">
                Urutan (angka kecil di atas)
                <input
                  type="number"
                  value={expForm.sort_order}
                  onChange={(e) => setExpForm({ ...expForm, sort_order: Number(e.target.value) })}
                  className="mt-1.5 h-11 w-full rounded-xl border border-line bg-bg px-3.5 text-sm text-fg outline-none focus:border-fg"
                />
              </label>

              <div className="flex items-end justify-end gap-3">
                <button type="submit" disabled={busy} className="pill-solid">
                  {busy ? "Menyimpan..." : "Simpan Pengalaman"}
                </button>
              </div>
            </form>
          ) : (
            <form onSubmit={saveWork} className="grid gap-4 sm:grid-cols-2">
              <label className="text-xs text-muted">
                Title (EN) *
                <input
                  required
                  value={workForm.title_en}
                  onChange={(e) => setWorkForm({ ...workForm, title_en: e.target.value })}
                  className="mt-1.5 h-11 w-full rounded-xl border border-line bg-bg px-3.5 text-sm text-fg outline-none focus:border-fg"
                />
              </label>
              <label className="text-xs text-muted">
                Judul (ID)
                <input
                  value={workForm.title_id}
                  onChange={(e) => setWorkForm({ ...workForm, title_id: e.target.value })}
                  placeholder="Kosongkan untuk samakan dengan EN"
                  className="mt-1.5 h-11 w-full rounded-xl border border-line bg-bg px-3.5 text-sm text-fg outline-none focus:border-fg"
                />
              </label>

              <label className="text-xs text-muted">
                Category (EN)
                <input
                  value={workForm.category_en}
                  onChange={(e) => setWorkForm({ ...workForm, category_en: e.target.value })}
                  className="mt-1.5 h-11 w-full rounded-xl border border-line bg-bg px-3.5 text-sm text-fg outline-none focus:border-fg"
                />
              </label>
              <label className="text-xs text-muted">
                Kategori (ID)
                <input
                  value={workForm.category_id}
                  onChange={(e) => setWorkForm({ ...workForm, category_id: e.target.value })}
                  className="mt-1.5 h-11 w-full rounded-xl border border-line bg-bg px-3.5 text-sm text-fg outline-none focus:border-fg"
                />
              </label>

              <label className="text-xs text-muted sm:col-span-2">
                Caption / Description (EN)
                <textarea
                  rows={2}
                  value={workForm.caption_en}
                  onChange={(e) => setWorkForm({ ...workForm, caption_en: e.target.value })}
                  className="mt-1.5 w-full rounded-xl border border-line bg-bg p-3.5 text-sm text-fg outline-none focus:border-fg"
                />
              </label>
              <label className="text-xs text-muted sm:col-span-2">
                Deskripsi (ID)
                <textarea
                  rows={2}
                  value={workForm.caption_id}
                  onChange={(e) => setWorkForm({ ...workForm, caption_id: e.target.value })}
                  className="mt-1.5 w-full rounded-xl border border-line bg-bg p-3.5 text-sm text-fg outline-none focus:border-fg"
                />
              </label>

              {/* Image Upload to Neon Postgres (auto-compressed WebP) or direct URL */}
              <div className="sm:col-span-2">
                <span className="block text-xs text-muted">Foto / Gambar (Upload langsung ke Neon atau tempel URL)</span>
                <div className="mt-1.5 flex flex-col gap-3 sm:flex-row sm:items-center">
                  <input
                    value={workForm.image_url}
                    onChange={(e) => setWorkForm({ ...workForm, image_url: e.target.value })}
                    placeholder="/api/media/... atau https://..."
                    className="h-11 flex-1 rounded-xl border border-line bg-bg px-3.5 text-sm text-fg outline-none focus:border-fg"
                  />
                  <label className="btn-glow inline-flex h-11 cursor-pointer items-center justify-center rounded-xl border border-line bg-bg px-4 text-xs font-medium text-fg">
                    {uploading ? "Mengompres & Upload..." : "Upload Foto (WebP)"}
                    <input
                      type="file"
                      accept="image/png,image/jpeg,image/webp,image/avif"
                      onChange={onUploadFile}
                      disabled={uploading}
                      className="hidden"
                    />
                  </label>
                </div>
                {workForm.image_url && (
                  <div className="mt-3 flex items-center gap-3">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={workForm.image_url}
                      alt="Preview"
                      className="h-16 w-24 rounded-lg border border-line object-cover"
                    />
                    <button
                      type="button"
                      onClick={() => setWorkForm({ ...workForm, image_url: "" })}
                      className="text-xs text-muted underline hover:text-fg"
                    >
                      Hapus gambar
                    </button>
                  </div>
                )}
              </div>

              <label className="text-xs text-muted">
                Link Karya / Demo (opsional)
                <input
                  value={workForm.link_url}
                  onChange={(e) => setWorkForm({ ...workForm, link_url: e.target.value })}
                  placeholder="https://..."
                  className="mt-1.5 h-11 w-full rounded-xl border border-line bg-bg px-3.5 text-sm text-fg outline-none focus:border-fg"
                />
              </label>

              <label className="text-xs text-muted">
                Tags (pisahkan dengan koma)
                <input
                  value={workForm.tagsText}
                  onChange={(e) => setWorkForm({ ...workForm, tagsText: e.target.value })}
                  placeholder="Next.js, Premiere Pro, Drone"
                  className="mt-1.5 h-11 w-full rounded-xl border border-line bg-bg px-3.5 text-sm text-fg outline-none focus:border-fg"
                />
              </label>

              <div>
                <span className="block text-xs text-muted">Warna Latar Cadangan</span>
                <div className="mt-2 flex flex-wrap gap-2">
                  {COLORS.map((c) => (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => setWorkForm({ ...workForm, color: c.id })}
                      className={`flex cursor-pointer items-center gap-1.5 rounded-full border px-3 py-1 text-xs ${
                        workForm.color === c.id ? "border-fg text-fg" : "border-line text-muted"
                      }`}
                    >
                      <span className="size-2.5 rounded-full" style={{ background: c.swatch }} />
                      {c.label}
                    </button>
                  ))}
                </div>
              </div>

              <label className="text-xs text-muted">
                Urutan
                <input
                  type="number"
                  value={workForm.sort_order}
                  onChange={(e) => setWorkForm({ ...workForm, sort_order: Number(e.target.value) })}
                  className="mt-1.5 h-11 w-full rounded-xl border border-line bg-bg px-3.5 text-sm text-fg outline-none focus:border-fg"
                />
              </label>

              <div className="flex justify-end pt-2 sm:col-span-2">
                <button type="submit" disabled={busy || uploading} className="pill-solid">
                  {busy ? "Menyimpan..." : "Simpan ke Neon Postgres"}
                </button>
              </div>
            </form>
          )}
        </div>
      )}

      {/* Items List */}
      <div className="mt-8 divide-y divide-line border-t border-b border-line">
        {tab === "experiences"
          ? (content?.experiences ?? []).map((exp) => (
              <div
                key={exp.id}
                className="flex flex-col justify-between gap-4 py-5 sm:flex-row sm:items-center"
              >
                <div>
                  <p className="text-xs text-muted">
                    #{exp.sort_order} · {exp.period_en}
                  </p>
                  <h3 className="mt-1 text-lg font-medium text-fg">{exp.role_en}</h3>
                  <p className="text-sm text-muted">
                    {exp.organization_en} — {exp.description_en}
                  </p>
                </div>
                <div className="flex shrink-0 gap-2">
                  <button
                    type="button"
                    onClick={() => startEditExp(exp)}
                    className="btn-glow cursor-pointer rounded-full border border-line px-4 py-1.5 text-xs font-medium text-fg"
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => deleteExperience(exp.id)}
                    className="btn-glow cursor-pointer rounded-full border border-line px-4 py-1.5 text-xs text-muted hover:text-[#b42318]"
                  >
                    Hapus
                  </button>
                </div>
              </div>
            ))
          : activeWorks.map((item) => (
              <div
                key={item.id}
                className="flex flex-col justify-between gap-4 py-5 sm:flex-row sm:items-center"
              >
                <div className="flex items-center gap-4">
                  {item.image_url ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={item.image_url}
                      alt={item.title_en}
                      className="h-14 w-20 shrink-0 rounded-lg border border-line object-cover"
                    />
                  ) : (
                    <div
                      className="flex h-14 w-20 shrink-0 items-center justify-center rounded-lg border border-line text-[10px] font-medium uppercase text-white/80"
                      style={{
                        background: COLORS.find((c) => c.id === item.color)?.swatch ?? "#2c3566",
                      }}
                    >
                      {item.category_en}
                    </div>
                  )}
                  <div>
                    <p className="text-xs text-muted">
                      #{item.sort_order} · {item.category_en} / {item.category_id}
                    </p>
                    <h3 className="mt-0.5 text-lg font-medium text-fg">{item.title_en}</h3>
                    <p className="line-clamp-1 text-sm text-muted">{item.caption_en}</p>
                  </div>
                </div>
                <div className="flex shrink-0 gap-2">
                  <button
                    type="button"
                    onClick={() => startEditWork(item)}
                    className="btn-glow cursor-pointer rounded-full border border-line px-4 py-1.5 text-xs font-medium text-fg"
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => deleteWork(item.id)}
                    className="btn-glow cursor-pointer rounded-full border border-line px-4 py-1.5 text-xs text-muted hover:text-[#b42318]"
                  >
                    Hapus
                  </button>
                </div>
              </div>
            ))}
      </div>
    </main>
  );
}
