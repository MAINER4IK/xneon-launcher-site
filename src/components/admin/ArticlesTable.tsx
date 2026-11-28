"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { IconExternalLink, IconNews, IconPencil, IconPlus, IconTrash } from "@tabler/icons-react";
import { adminFetch, readError } from "@/lib/admin-client";

interface Row {
  id: string;
  slug: string;
  title: string;
  category: string;
  status: "draft" | "published";
  published_at: string | null;
  updated_at: string;
  admin_users?: { login?: string } | null;
}

const controlCls =
  "h-[42px] rounded-xl border border-border bg-muted/50 px-3 text-xs font-semibold text-foreground transition-colors hover:border-primary/40 focus:border-primary focus:outline-none";

export function ArticlesTable({ initialStatus }: { initialStatus: string }) {
  const [items, setItems] = useState<Row[]>([]);
  const [status, setStatus] = useState(initialStatus);
  const [q, setQ] = useState("");
  const [category, setCategory] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [role, setRole] = useState<string>("");

  function currentParams(): URLSearchParams {
    const params = new URLSearchParams({ limit: "200" });
    if (status === "draft" || status === "published") params.set("status", status);
    if (q.trim()) params.set("q", q.trim());
    if (category.trim()) params.set("category", category.trim());
    return params;
  }

  function load(): Promise<void> {
    return fetchItems(currentParams());
  }

  async function fetchItems(params: URLSearchParams): Promise<void> {
    setError("");
    const res = await adminFetch(`/api/admin/articles?${params}`);
    if (!res.ok) {
      setError(await readError(res));
      return;
    }
    const data = await res.json();
    setItems(data.items ?? []);
  }

  useEffect(() => {
    let cancelled = false;
    adminFetch(`/api/admin/articles?${currentParams()}`).then(async (res) => {
      if (cancelled) return;
      if (!res.ok) {
        setError(await readError(res));
        return;
      }
      const data = await res.json();
      if (!cancelled) setItems(data.items ?? []);
    });
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [status, q, category]);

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

  const canDelete = role === "owner" || role === "moderator";
  const canEdit = role === "owner" || role === "editor";

  async function remove(id: string, title: string) {
    if (!window.confirm(`Удалить новость «${title}»? Это действие необратимо.`)) return;
    setNotice("");
    const res = await adminFetch(`/api/admin/articles/${id}`, { method: "DELETE" });
    if (!res.ok) {
      setError(await readError(res));
      return;
    }
    setNotice("Новость удалена.");
    load();
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <select
          value={status}
          onChange={(e) => setStatus(e.target.value)}
          className={controlCls}
          aria-label="Фильтр статуса"
        >
          <option value="">Все статусы</option>
          <option value="published">Опубликованные</option>
          <option value="draft">Черновики</option>
        </select>
        <input
          value={category}
          onChange={(e) => setCategory(e.target.value)}
          placeholder="Категория"
          className={`${controlCls} w-40`}
        />
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Поиск по заголовку…"
          className={`${controlCls} w-52`}
        />
        <span className="ml-auto" />
        {canEdit ? (
          <Link
            href="/admin/articles/new"
            className="inline-flex h-[42px] items-center gap-1.5 rounded-xl bg-primary px-4 text-xs font-bold text-primary-foreground shadow-[0_0_15px_var(--glow-primary)] transition-all hover:bg-primary/90 active:scale-[0.98]"
          >
            <IconPlus className="h-4 w-4" strokeWidth={2} />
            Новая статья
          </Link>
        ) : null}
      </div>

      {error ? (
        <p role="alert" className="rounded-xl border border-destructive/40 bg-destructive/10 px-4 py-2.5 text-xs">
          {error}
        </p>
      ) : null}
      {notice ? (
        <p className="rounded-xl border border-primary/30 bg-primary/10 px-4 py-2.5 text-xs">{notice}</p>
      ) : null}

      <div className="overflow-x-auto rounded-2xl border border-border bg-card">
        <table className="w-full min-w-[720px] text-left text-xs">
          <thead>
            <tr className="border-b border-border bg-muted/30 text-muted-foreground">
              <th className="px-4 py-3 text-[11px] font-bold uppercase tracking-wider">Заголовок</th>
              <th className="px-4 py-3 text-[11px] font-bold uppercase tracking-wider">Категория</th>
              <th className="px-4 py-3 text-[11px] font-bold uppercase tracking-wider">Статус</th>
              <th className="px-4 py-3 text-[11px] font-bold uppercase tracking-wider">Обновлена</th>
              <th className="px-4 py-3 text-[11px] font-bold uppercase tracking-wider">Действия</th>
            </tr>
          </thead>
          <tbody>
            {items.map((a) => (
              <tr key={a.id} className="border-b border-border/50 transition-colors last:border-0 hover:bg-muted/30">
                <td className="px-4 py-3">
                  <p className="font-bold text-foreground">{a.title}</p>
                  <p className="font-mono text-[11px] text-muted-foreground">/{a.slug}</p>
                </td>
                <td className="px-4 py-3 text-muted-foreground">{a.category}</td>
                <td className="px-4 py-3">
                  <span
                    className={
                      a.status === "published"
                        ? "rounded-md bg-primary/15 px-2 py-0.5 text-[11px] font-bold uppercase tracking-wide text-primary"
                        : "rounded-md bg-muted px-2 py-0.5 text-[11px] font-bold uppercase tracking-wide text-muted-foreground"
                    }
                  >
                    {a.status === "published" ? "Опубликована" : "Черновик"}
                  </span>
                </td>
                <td className="px-4 py-3 text-muted-foreground">
                  {new Date(a.updated_at).toLocaleString("ru-RU")}
                </td>
                <td className="px-4 py-3">
                  <div className="flex flex-wrap gap-1.5">
                    {a.status === "published" ? (
                      <Link
                        href={`/articles/${a.slug}`}
                        target="_blank"
                        className="inline-flex items-center gap-1 rounded-lg border border-border px-2.5 py-1 font-semibold transition-colors hover:border-primary/40"
                      >
                        <IconExternalLink className="h-3.5 w-3.5" strokeWidth={1.75} />
                        Открыть
                      </Link>
                    ) : null}
                    {canEdit ? (
                      <Link
                        href={`/admin/articles/${a.id}`}
                        className="inline-flex items-center gap-1 rounded-lg border border-border px-2.5 py-1 font-semibold transition-colors hover:border-primary/40"
                      >
                        <IconPencil className="h-3.5 w-3.5" strokeWidth={1.75} />
                        Редактировать
                      </Link>
                    ) : null}
                    {canDelete ? (
                      <button
                        type="button"
                        onClick={() => remove(a.id, a.title)}
                        className="inline-flex items-center gap-1 rounded-lg border border-destructive/40 px-2.5 py-1 font-semibold text-destructive transition-colors hover:bg-destructive/10"
                      >
                        <IconTrash className="h-3.5 w-3.5" strokeWidth={1.75} />
                        Удалить
                      </button>
                    ) : null}
                  </div>
                </td>
              </tr>
            ))}
            {items.length === 0 ? (
              <tr>
                <td colSpan={5} className="px-4 py-12 text-center">
                  <div className="flex flex-col items-center gap-2 text-muted-foreground">
                    <IconNews className="h-10 w-10 opacity-40" strokeWidth={1.5} />
                    <p className="text-xs font-semibold">Новостей нет. {canEdit ? "Создайте первую!" : ""}</p>
                  </div>
                </td>
              </tr>
            ) : null}
          </tbody>
        </table>
      </div>
    </div>
  );
}
