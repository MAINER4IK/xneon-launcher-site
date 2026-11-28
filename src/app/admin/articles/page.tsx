import { AdminShell } from "@/components/admin/AdminShell";
import { ArticlesTable } from "@/components/admin/ArticlesTable";

export default async function AdminArticlesPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string }>;
}) {
  const sp = await searchParams;
  return (
    <AdminShell>
      <h1 className="mb-5 text-xl font-extrabold tracking-tight">Новости</h1>
      <ArticlesTable initialStatus={sp.status ?? ""} />
    </AdminShell>
  );
}
