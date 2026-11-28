"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { IconLogout } from "@tabler/icons-react";

export function LogoutButton({ iconOnly = false }: { iconOnly?: boolean }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  async function logout() {
    setBusy(true);
    try {
      await fetch("/api/admin/logout", { method: "POST" });
    } finally {
      router.push("/admin/login");
      router.refresh();
    }
  }

  if (iconOnly) {
    return (
      <button
        type="button"
        disabled={busy}
        onClick={logout}
        aria-label="Выйти"
        className="flex h-11 w-11 items-center justify-center rounded-xl text-muted-foreground transition-all duration-300 hover:bg-primary/10 hover:text-primary disabled:opacity-50"
      >
        <IconLogout className="h-5 w-5" strokeWidth={1.75} />
      </button>
    );
  }

  return (
    <button
      type="button"
      disabled={busy}
      onClick={logout}
      className="rounded-xl border border-border px-3 py-1.5 text-xs font-semibold text-muted-foreground transition-colors hover:border-primary/40 hover:text-foreground disabled:opacity-50"
    >
      Выйти
    </button>
  );
}
