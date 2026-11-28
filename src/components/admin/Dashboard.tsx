"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { IconFileText, IconNews, IconPlus, IconRocket } from "@tabler/icons-react";

interface Stats {
  counts: { published: number; drafts: number; total: number };
  recent: { id: number; actor_login: string; action: string; target_type: string; target_id: string; created_at: string }[];
  unconfigured?: boolean;
}

export function Dashboard() {
  const [stats, setStats] = useState<Stats | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;
    fetch("/api/admin/stats")
      .then(async (r) => {
        if (cancelled) return;
        if (!r.ok) throw new Error(`HTTP ${r.status}`);
        const data = await r.json();
        if (!cancelled) setStats(data);
      })
      .catch(() => {
        if (!cancelled) setError("Не удалось загрузить статистику");
      });
    return () => {
      cancelled = true;
    };
  }, []);

  if (error) return <p className="text-sm text-destructive">{error}</p>;
  if (!stats) return <p className="text-sm text-muted-foreground">Загрузка…</p>;

  const cards = [
    { label: "Всего новостей", value: stats.counts.total, href: "/admin/articles", icon: IconNews },
    { label: "Опубликовано", value: stats.counts.published, href: "/admin/articles?status=published", icon: IconRocket },
    { label: "Черновики", value: stats.counts.drafts, href: "/admin/articles?status=draft", icon: IconFileText },
  ];

  return (
    <div className="space-y-5">
      {stats.unconfigured ? (
        <p className="rounded-xl border border-destructive/40 bg-destructive/10 px-4 py-3 text-xs">
          Supabase не настроен: задайте NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_ANON_KEY и
          SUPABASE_SERVICE_ROLE_KEY, затем выполните <code>supabase db push</code>.
        </p>
      ) : null}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        {cards.map((c) => {
          const Icon = c.icon;
          return (
            <Link
              key={c.label}
              href={c.href}
              className="group rounded-2xl border border-border bg-card p-5 transition-all hover:border-primary/40 hover:shadow-[0_0_20px_var(--glow-primary)]"
            >
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/15 text-primary">
                <Icon className="h-5 w-5" strokeWidth={1.75} />
              </div>
              <p className="mt-4 text-3xl font-extrabold tracking-tight">{c.value}</p>
              <p className="mt-1 text-xs font-semibold text-muted-foreground">{c.label}</p>
            </Link>
          );
        })}
      </div>
      <section className="rounded-2xl border border-border bg-card p-5">
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-sm font-extrabold">Последние действия</h2>
          <Link
            href="/admin/articles/new"
            className="inline-flex items-center gap-1.5 rounded-xl bg-primary px-4 py-2 text-xs font-bold text-primary-foreground shadow-[0_0_15px_var(--glow-primary)] transition-all hover:bg-primary/90 active:scale-[0.98]"
          >
            <IconPlus className="h-4 w-4" strokeWidth={2} />
            Новая статья
          </Link>
        </div>
        {stats.recent.length === 0 ? (
          <p className="mt-3 text-xs text-muted-foreground">Пока пусто.</p>
        ) : (
          <ul className="mt-3 divide-y divide-border/50 text-xs">
            {stats.recent.map((r) => (
              <li key={r.id} className="flex flex-wrap items-center gap-x-2 gap-y-0.5 py-2.5">
                <span className="font-bold">{r.actor_login || "—"}</span>
                <span className="rounded-md bg-primary/15 px-1.5 py-0.5 font-mono text-[11px] font-semibold text-primary">
                  {r.action}
                </span>
                <span className="text-muted-foreground">
                  {r.target_type} {r.target_id.slice(0, 8)}
                </span>
                <time className="ml-auto text-muted-foreground">
                  {new Date(r.created_at).toLocaleString("ru-RU")}
                </time>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
