import { AdminShell } from "@/components/admin/AdminShell";
import { ArticleEditor } from "@/components/admin/ArticleEditor";

export default async function EditArticlePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return (
    <AdminShell>
      <h1 className="mb-5 text-xl font-extrabold tracking-tight">Редактировать статью</h1>
      <ArticleEditor articleId={id} />
    </AdminShell>
  );
}
