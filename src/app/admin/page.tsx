import { AdminShell } from "@/components/admin/AdminShell";
import { Dashboard } from "@/components/admin/Dashboard";

export default function AdminHome() {
  return (
    <AdminShell>
      <h1 className="mb-5 text-xl font-extrabold tracking-tight">Дашборд</h1>
      <Dashboard />
    </AdminShell>
  );
}
