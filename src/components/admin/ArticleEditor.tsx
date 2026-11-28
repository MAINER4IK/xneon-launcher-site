"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { ArticleMarkdown } from "@/components/Markdown";
import { adminFetch, readError } from "@/lib/admin-client";
import { slugify } from "@/lib/articles";

interface FormState {
  slug: string;
  title: string;
  subtitle: string;
  category: string;
  excerpt: string;
  cover_image_url: string;
  cover_preview_url: string;
  content: string;
  status: "draft" | "published";
}

const EMPTY: FormState = {
  slug: "",
  title: "",
  subtitle: "",
  category: "Обновления",
  excerpt: "",
  cover_image_url: "",
  cover_preview_url: "",
  content: "",
  status: "draft",
};

export function ArticleEditor({ articleId }: { articleId?: string }) {
  const router = useRouter();
  const [form, setForm] = useState<FormState>(EMPTY);
  const [loading, setLoading] = useState(Boolean(articleId));
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [preview, setPreview] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [role, setRole] = useState("");
  const [slugTouched, setSlugTouched] = useState(Boolean(articleId));
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    let cancelled = false;
    fetch("/api/admin/me").then(async (r) => {
      if (cancelled || !r.ok) return;
      setRole((await r.json())?.user?.role ?? "");
    });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!articleId) return;
    let cancelled = false;
    adminFetch(`/api/admin/articles/${articleId}`).then(async (r) => {
      if (cancelled) return;
      if (!r.ok) {
        setError(await readError(r));
        setLoading(false);
        return;
      }
      const { article } = await r.json();
      if (cancelled) return;
      setForm({
        slug: article.slug ?? "",
        title: article.title ?? "",
        subtitle: article.subtitle ?? "",
        category: article.category ?? "Обновления",
        excerpt: article.excerpt ?? "",
        cover_image_url: article.cover_image_url ?? "",
        cover_preview_url: article.cover_preview_url ?? "",
        content: article.content ?? "",
        status: article.status ?? "draft",
      });
      setLoading(false);
    });
    return () => {
      cancelled = true;
    };
  }, [articleId]);

  function set<K extends keyof FormState>(key: K, value: FormState[K]) {
    setForm((f) => ({ ...f, [key]: value }));
  }

  function onTitle(title: string) {
    setForm((f) => ({ ...f, title, slug: slugTouched ? f.slug : slugify(title) }));
  }

  async function upload(file: File) {
    setUploading(true);
    setError("");
    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await adminFetch("/api/admin/upload", { method: "POST", body: fd });
      if (!res.ok) throw new Error(await readError(res));
      const data = await res.json();
      setForm((f) => ({ ...f, cover_image_url: data.url, cover_preview_url: data.previewUrl ?? data.url }));
      setNotice("Обложка загружена в Storage.");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Загрузка не удалась");
    } finally {
      setUploading(false);
    }
  }

  async function save() {
    setSaving(true);
    setError("");
    setNotice("");
    try {
      const payload = { ...form };
      const res = await adminFetch(
        articleId ? `/api/admin/articles/${articleId}` : "/api/admin/articles",
        { method: articleId ? "PATCH" : "POST", body: JSON.stringify(payload) },
      );
      if (!res.ok) throw new Error(await readError(res));
      const data = await res.json();
      setNotice(articleId ? "Сохранено." : "Создано.");
      if (!articleId && data?.article?.id) {
        router.push(`/admin/articles/${data.article.id}`);
      } else {
        router.refresh();
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : "Не удалось сохранить");
    } finally {
      setSaving(false);
    }
  }

  async function remove() {
    if (!articleId) return;
    if (!window.confirm("Удалить новость? Это действие необратимо.")) return;
    const res = await adminFetch(`/api/admin/articles/${articleId}`, { method: "DELETE" });
    if (!res.ok) {
      setError(await readError(res));
      return;
    }
    router.push("/admin/articles");
  }

  const canDelete = role === "owner" || role === "moderator";
  const inputCls =
    "w-full rounded-xl border border-border bg-input px-4 py-3 text-sm text-foreground placeholder:text-muted-foreground transition-colors focus:border-primary focus:ring-1 focus:ring-primary focus:outline-none";

  if (loading) return <p className="text-sm text-muted-foreground">Загрузка…</p>;

  return (
    <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
      <div className="space-y-4">
        {error ? <p role="alert" className="rounded-xl border border-destructive/40 bg-destructive/10 px-4 py-2.5 text-xs">{error}</p> : null}
        {notice ? <p className="rounded-xl border border-primary/30 bg-primary/10 px-4 py-2.5 text-xs">{notice}</p> : null}

        <div className="space-y-1.5">
          <label className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground" htmlFor="title">Заголовок *</label>
          <input id="title" value={form.title} onChange={(e) => onTitle(e.target.value)} className={inputCls} maxLength={300} />
        </div>

        <div className="space-y-1.5">
          <label className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground" htmlFor="slug">Slug * (латиница, дефисы)</label>
          <input
            id="slug"
            value={form.slug}
            onChange={(e) => { setSlugTouched(true); set("slug", e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, "-")); }}
            className={`${inputCls} font-mono`}
            maxLength={120}
          />
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <label className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground" htmlFor="category">Категория *</label>
            <input id="category" value={form.category} onChange={(e) => set("category", e.target.value)} className={inputCls} list="cats" maxLength={64} />
            <datalist id="cats">
              <option value="Обновления" />
              <option value="Релизы" />
              <option value="Руководства" />
            </datalist>
          </div>
          <div className="space-y-1.5">
            <label className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground" htmlFor="status">Статус</label>
            <select id="status" value={form.status} onChange={(e) => set("status", e.target.value as FormState["status"])} className={inputCls}>
              <option value="draft">Черновик</option>
              <option value="published">Опубликована</option>
            </select>
          </div>
        </div>

        <div className="space-y-1.5">
          <label className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground" htmlFor="subtitle">Подзаголовок</label>
          <input id="subtitle" value={form.subtitle} onChange={(e) => set("subtitle", e.target.value)} className={inputCls} maxLength={500} />
        </div>

        <div className="space-y-1.5">
          <label className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground" htmlFor="excerpt">
            Краткое описание ({form.excerpt.length}/600)
          </label>
          <textarea id="excerpt" value={form.excerpt} onChange={(e) => set("excerpt", e.target.value)} rows={3} maxLength={600} className={inputCls} />
        </div>

        <div className="space-y-1.5">
          <span className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">Обложка</span>
          {form.cover_image_url ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={form.cover_image_url} alt="Превью обложки" className="aspect-video w-full rounded-xl border border-border object-cover" />
          ) : null}
          <div className="flex flex-wrap gap-2">
            <input
              ref={fileRef}
              type="file"
              accept="image/png,image/jpeg,image/webp,image/gif"
              className="hidden"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) upload(f);
                e.target.value = "";
              }}
            />
            <button
              type="button"
              disabled={uploading}
              onClick={() => fileRef.current?.click()}
              className="h-[42px] rounded-xl border border-dashed border-border bg-muted/20 px-4 text-xs font-bold text-muted-foreground transition-all hover:border-accent hover:bg-accent/5 hover:text-accent disabled:opacity-50"
            >
              {uploading ? "Загрузка…" : "Загрузить в Storage"}
            </button>
          </div>
          <input
            value={form.cover_image_url}
            onChange={(e) => set("cover_image_url", e.target.value)}
            placeholder="…или вставьте URL картинки"
            className={`${inputCls} font-mono text-xs`}
          />
          <p className="text-[11px] text-muted-foreground">png/jpg/webp/gif до 5 МБ. Хранится в bucket news-images.</p>
        </div>

        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <label className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground" htmlFor="content">Текст статьи (Markdown)</label>
            <button type="button" onClick={() => setPreview((p) => !p)} className="rounded-lg border border-border px-2.5 py-1 text-[11px] font-semibold transition-colors hover:border-primary/40">
              {preview ? "Скрыть превью" : "Живое превью"}
            </button>
          </div>
          <textarea
            id="content"
            value={form.content}
            onChange={(e) => set("content", e.target.value)}
            rows={16}
            className={`${inputCls} font-mono text-[13px] leading-relaxed`}
            placeholder={"## Заголовок\n\nТекст, **жирный**, списки, > цитаты, ```код```"}
          />
          <p className="text-[11px] text-muted-foreground">
            Поддерживается GitHub Flavored Markdown: заголовки, списки, цитаты, таблицы, код. HTML санитизируется.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            disabled={saving}
            onClick={save}
            className="rounded-xl bg-primary px-5 py-3 text-sm font-bold text-primary-foreground shadow-[0_0_15px_var(--glow-primary)] transition-all hover:bg-primary/90 active:scale-[0.98] disabled:opacity-50 disabled:shadow-none"
          >
            {saving ? "Сохраняем…" : articleId ? "Сохранить" : "Создать"}
          </button>
          {articleId && canDelete ? (
            <button
              type="button"
              onClick={remove}
              className="rounded-xl border border-destructive/40 px-5 py-3 text-sm font-semibold text-destructive transition-colors hover:bg-destructive/10"
            >
              Удалить
            </button>
          ) : null}
        </div>
      </div>

      <div className="lg:sticky lg:top-20 lg:self-start">
        <p className="mb-2 text-[11px] font-bold uppercase tracking-widest text-muted-foreground">
          {preview ? "Превью" : "Подсказка"}
        </p>
        <div className="rounded-2xl border border-border bg-card p-5">
          {preview ? (
            form.content ? (
              <ArticleMarkdown content={form.content} />
            ) : (
              <p className="text-xs text-muted-foreground">Начните писать — превью появится здесь.</p>
            )
          ) : (
            <ul className="list-disc space-y-1.5 pl-4 text-xs leading-relaxed text-muted-foreground">
              <li>Заголовок — короткий и конкретный, до 90 символов.</li>
              <li>Slug генерируется транслитерацией, но его можно править вручную.</li>
              <li>Обложка 16:9 выглядит лучше всего в сетке и в news.json.</li>
              <li>Статус «Опубликована» сразу показывает новость на /articles и в /news.json.</li>
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}
