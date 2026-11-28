"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";

function LoginForm() {
  const router = useRouter();
  const params = useSearchParams();
  const [login, setLogin] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      const res = await fetch("/api/admin/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ login, password }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(typeof data?.error === "string" ? data.error : "Неверный логин или пароль");
        return;
      }
      if (typeof data?.csrf === "string") {
        document.cookie = `xneon_csrf=${encodeURIComponent(data.csrf)}; path=/; max-age=43200; samesite=lax`;
      }
      router.push(params.get("next") || "/admin");
      router.refresh();
    } catch {
      setError("Сеть недоступна. Попробуйте позже.");
    } finally {
      setBusy(false);
    }
  }

  const inputCls =
    "w-full rounded-xl border border-border bg-input px-4 py-3 text-sm text-foreground placeholder:text-muted-foreground transition-colors focus:border-primary focus:ring-1 focus:ring-primary focus:outline-none";

  return (
    <form
      onSubmit={submit}
      className="w-full max-w-sm space-y-4 rounded-2xl border border-border bg-card p-6 shadow-[0_0_40px_rgba(0,0,0,0.35)] sm:p-8"
    >
      <div className="flex flex-col items-center gap-3 text-center">
        <div className="flex h-12 w-12 items-center justify-center">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/icons/icon.svg" alt="" className="h-9 w-9" />
        </div>
        <div>
          <h1 className="text-xl font-extrabold tracking-tight">Вход в Xneon CMS</h1>
          <p className="mt-1 text-xs text-muted-foreground">Только для администраторов. Регистрации нет.</p>
        </div>
      </div>
      <div className="space-y-1.5">
        <label htmlFor="login" className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
          Логин
        </label>
        <input
          id="login"
          autoComplete="username"
          value={login}
          onChange={(e) => setLogin(e.target.value)}
          className={inputCls}
          placeholder="nickname"
        />
      </div>
      <div className="space-y-1.5">
        <label htmlFor="password" className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
          Пароль
        </label>
        <input
          id="password"
          type="password"
          autoComplete="current-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          className={inputCls}
          placeholder="••••••••"
        />
      </div>
      {error ? (
        <p
          role="alert"
          className="rounded-xl border border-destructive/40 bg-destructive/10 px-4 py-2.5 text-xs font-medium"
        >
          {error}
        </p>
      ) : null}
      <button
        type="submit"
        disabled={busy}
        className="w-full rounded-xl bg-primary px-5 py-3 text-sm font-bold text-primary-foreground shadow-[0_0_15px_var(--glow-primary)] transition-all hover:bg-primary/90 active:scale-[0.98] disabled:opacity-50 disabled:shadow-none"
      >
        {busy ? "Входим…" : "Войти"}
      </button>
    </form>
  );
}

export default function AdminLoginPage() {
  return (
    <div className="adm-font flex min-h-screen items-center justify-center bg-background px-4 text-foreground">
      <Suspense>
        <LoginForm />
      </Suspense>
    </div>
  );
}
