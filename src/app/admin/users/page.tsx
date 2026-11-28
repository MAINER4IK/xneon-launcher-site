import { redirect } from "next/navigation";
import { AdminShell } from "@/components/admin/AdminShell";
import { UsersManager } from "@/components/admin/UsersManager";
import { canManageUsers, getSession } from "@/lib/admin-auth";

export default async function AdminUsersPage() {
  const session = await getSession();
  if (!session) redirect("/admin/login?next=/admin/users");
  if (!canManageUsers(session.role)) redirect("/admin");

  return (
    <AdminShell>
      <h1 className="mb-5 text-xl font-extrabold tracking-tight">Пользователи</h1>
      <UsersManager me={session.id} />
    </AdminShell>
  );
}
