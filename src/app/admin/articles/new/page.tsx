import { AdminShell } from "@/components/admin/AdminShell";
import { ArticleEditor } from "@/components/admin/ArticleEditor";

export default function NewArticlePage() {
  return (
    <AdminShell>
      <h1 className="mb-5 text-xl font-extrabold tracking-tight">Новая статья</h1>
      <ArticleEditor />
    </AdminShell>
  );
}
