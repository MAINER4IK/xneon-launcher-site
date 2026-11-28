import { redirect } from "next/navigation";
import Link from "next/link";
import { getSession } from "@/lib/admin-auth";
import { AdminNav } from "@/components/admin/AdminNav";

/**
 * Shell в языке лаунчера: слева иконочный рельс (AdminNav), сверу —
 * тонкий стеклянный топбар, контент — панелями rounded-2xl как в лаунчере.
 */
export async function AdminShell({ children }: { children: React.ReactNode }) {
  const session = await getSession();
  if (!session) redirect("/admin/login?next=/admin");

  return (
    <div className="adm-font flex min-h-screen bg-background text-foreground">
      <AdminNav role={session.role} />
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 border-b border-border/40 bg-background/85 backdrop-blur-xl">
          <div className="flex h-14 items-center justify-between gap-3 px-4 sm:px-6">
            <Link href="/admin" className="text-sm font-extrabold tracking-tight">
              Xneon <span className="text-primary">CMS</span>
            </Link>
            <div className="flex items-center gap-2 text-xs">
              <span className="rounded-full border border-border bg-muted/40 px-3 py-1 font-semibold text-muted-foreground">
                {session.login} · <span className="text-primary">{session.role}</span>
              </span>
              <Link
                href="/articles"
                target="_blank"
                className="rounded-xl border border-border px-3 py-1.5 font-semibold text-muted-foreground transition-colors hover:border-primary/40 hover:text-foreground"
              >
                Сайт ↗
              </Link>
            </div>
          </div>
        </header>
        <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-6">{children}</main>
      </div>
    </div>
  );
}
