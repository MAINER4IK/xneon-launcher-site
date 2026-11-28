"use client";

import { useEffect, useRef, useState } from "react";
import { IconKeyOff, IconPhoto, IconUserPlus, IconUsers, IconX } from "@tabler/icons-react";
import { adminFetch, readError } from "@/lib/admin-client";

interface User {
  id: string;
  login: string;
  role: "owner" | "editor" | "moderator";
  is_active: boolean;
  created_at: string;
  avatar_url?: string | null;
}

const ROLES = ["owner", "editor", "moderator"] as const;

const inputCls =
  "h-[42px] rounded-xl border border-border bg-input px-3.5 text-xs font-semibold text-foreground transition-colors placeholder:text-muted-foreground focus:border-primary focus:ring-1 focus:ring-primary focus:outline-none";

export function UsersManager({ me }: { me: string }) {
  const [users, setUsers] = useState<User[]>([]);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [login, setLogin] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState<(typeof ROLES)[number]>("editor");
  const [uploadingId, setUploadingId] = useState<string | null>(null);
  const avatarFileRef = useRef<HTMLInputElement>(null);
  const avatarTargetRef = useRef<string | null>(null);

  async function load() {
    const res = await adminFetch("/api/admin/users");
    if (!res.ok) {
      setError(await readError(res));
      return;
    }
    setUsers((await res.json()).items ?? []);
  }

  useEffect(() => {
    let cancelled = false;
    adminFetch("/api/admin/users").then(async (res) => {
      if (cancelled) return;
      if (!res.ok) {
        setError(await readError(res));
        return;
      }
      const data = await res.json();
      if (!cancelled) setUsers(data.items ?? []);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  async function create(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setNotice("");
    const res = await adminFetch("/api/admin/users", {
      method: "POST",
      body: JSON.stringify({ login, password, role }),
    });
    if (!res.ok) {
      setError(await readError(res));
      return;
    }
    setNotice(`Пользователь ${login} создан.`);
    setLogin("");
    setPassword("");
    load();
  }

  async function patch(id: string, body: Record<string, unknown>, confirmText?: string) {
    if (confirmText && !window.confirm(confirmText)) return;
    setError("");
    setNotice("");
    const res = await adminFetch(`/api/admin/users/${id}`, { method: "PATCH", body: JSON.stringify(body) });
    if (!res.ok) {
      setError(await readError(res));
      return;
    }
    setNotice("Обновлено.");
    load();
  }

  async function remove(id: string, userLogin: string) {
    if (!window.confirm(`Удалить пользователя ${userLogin}?`)) return;
    setError("");
    setNotice("");
    const res = await adminFetch(`/api/admin/users/${id}`, { method: "DELETE" });
    if (!res.ok) {
      setError(await readError(res));
      return;
    }
    setNotice(`Пользователь ${userLogin} удалён.`);
    load();
  }

  async function uploadAvatar(userId: string, file: File) {
    setUploadingId(userId);
    setError("");
    setNotice("");
    try {
      const fd = new FormData();
      fd.append("file", file);
      fd.append("kind", "avatar");
      const res = await adminFetch("/api/admin/upload", { method: "POST", body: fd });
      if (!res.ok) throw new Error(await readError(res));
      const data = await res.json();
      const patchRes = await adminFetch(`/api/admin/users/${userId}`, {
        method: "PATCH",
        body: JSON.stringify({ avatar_url: data.url }),
      });
      if (!patchRes.ok) throw new Error(await readError(patchRes));
      setNotice("Аватар обновлён.");
      load();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Загрузка не удалась");
    } finally {
      setUploadingId(null);
    }
  }

  function clearAvatar(userId: string) {
    patch(userId, { avatar_url: "" }, "Убрать аватар?");
  }

  return (
    <div className="space-y-5">
      <input
        ref={avatarFileRef}
        type="file"
        accept="image/png,image/jpeg,image/webp,image/gif"
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0];
          const target = avatarTargetRef.current;
          if (f && target) uploadAvatar(target, f);
          e.target.value = "";
        }}
      />
      {error ? (
        <p role="alert" className="rounded-xl border border-destructive/40 bg-destructive/10 px-4 py-2.5 text-xs">
          {error}
        </p>
      ) : null}
      {notice ? (
        <p className="rounded-xl border border-primary/30 bg-primary/10 px-4 py-2.5 text-xs">{notice}</p>
      ) : null}

      <form onSubmit={create} className="flex flex-wrap items-end gap-2 rounded-2xl border border-border bg-card p-4">
        <div className="space-y-1.5">
          <label className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">Логин</label>
          <input
            value={login}
            onChange={(e) => setLogin(e.target.value)}
            required
            minLength={3}
            className={`${inputCls} w-44`}
            placeholder="nickname"
          />
        </div>
        <div className="space-y-1.5">
          <label className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
            Пароль (мин. 8)
          </label>
          <input
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            minLength={8}
            type="password"
            className={`${inputCls} w-44`}
            placeholder="••••••••"
          />
        </div>
        <div className="space-y-1.5">
          <label className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">Группа</label>
          <select
            value={role}
            onChange={(e) => setRole(e.target.value as typeof role)}
            className={`${inputCls} w-36 cursor-pointer`}
          >
            {ROLES.map((r) => (
              <option key={r} value={r}>
                {r}
              </option>
            ))}
          </select>
        </div>
        <button
          type="submit"
          className="inline-flex h-[42px] items-center gap-1.5 rounded-xl bg-primary px-4 text-xs font-bold text-primary-foreground shadow-[0_0_15px_var(--glow-primary)] transition-all hover:bg-primary/90 active:scale-[0.98]"
        >
          <IconUserPlus className="h-4 w-4" strokeWidth={2} />
          Создать
        </button>
      </form>

      <div className="overflow-x-auto rounded-2xl border border-border bg-card">
        <table className="w-full min-w-[680px] text-left text-xs">
          <thead>
            <tr className="border-b border-border bg-muted/30 text-muted-foreground">
              <th className="px-4 py-3 text-[11px] font-bold uppercase tracking-wider">Логин</th>
              <th className="px-4 py-3 text-[11px] font-bold uppercase tracking-wider">Аватар</th>
              <th className="px-4 py-3 text-[11px] font-bold uppercase tracking-wider">Группа</th>
              <th className="px-4 py-3 text-[11px] font-bold uppercase tracking-wider">Активен</th>
              <th className="px-4 py-3 text-[11px] font-bold uppercase tracking-wider">Действия</th>
            </tr>
          </thead>
          <tbody>
            {users.map((u) => (
              <tr key={u.id} className="border-b border-border/50 transition-colors last:border-0 hover:bg-muted/30">
                <td className="px-4 py-3 font-bold">
                  {u.login} {u.id === me ? <span className="font-medium text-muted-foreground">(это вы)</span> : null}
                </td>
                <td className="px-4 py-3">
                  <div className="flex items-center gap-2">
                    {u.avatar_url ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={u.avatar_url}
                        alt=""
                        className="h-9 w-9 rounded-xl border border-border object-cover"
                      />
                    ) : (
                      <span className="flex h-9 w-9 items-center justify-center rounded-xl border border-dashed border-border bg-muted/20 text-muted-foreground">
                        <IconPhoto className="h-4 w-4" strokeWidth={1.75} />
                      </span>
                    )}
                    <button
                      type="button"
                      disabled={uploadingId !== null}
                      onClick={() => {
                        avatarTargetRef.current = u.id;
                        avatarFileRef.current?.click();
                      }}
                      className="rounded-lg border border-border px-2.5 py-1 font-semibold transition-colors hover:border-primary/40 disabled:opacity-50"
                    >
                      {uploadingId === u.id ? "Загрузка…" : u.avatar_url ? "Заменить" : "Загрузить"}
                    </button>
                    {u.avatar_url ? (
                      <button
                        type="button"
                        onClick={() => clearAvatar(u.id)}
                        aria-label="Убрать аватар"
                        className="flex h-7 w-7 items-center justify-center rounded-lg border border-border text-muted-foreground transition-colors hover:border-destructive/40 hover:text-destructive"
                      >
                        <IconX className="h-3.5 w-3.5" strokeWidth={1.75} />
                      </button>
                    ) : null}
                  </div>
                </td>
                <td className="px-4 py-3">
                  <select
                    value={u.role}
                    disabled={u.id === me}
                    onChange={(e) => patch(u.id, { role: e.target.value }, `Сменить группу ${u.login} на ${e.target.value}?`)}
                    className={`${inputCls} w-32 cursor-pointer disabled:opacity-50`}
                  >
                    {ROLES.map((r) => (
                      <option key={r} value={r}>
                        {r}
                      </option>
                    ))}
                  </select>
                </td>
                <td className="px-4 py-3">
                  <button
                    type="button"
                    disabled={u.id === me}
                    onClick={() =>
                      patch(u.id, { is_active: !u.is_active }, `${u.is_active ? "Деактивировать" : "Активировать"} ${u.login}?`)
                    }
                    className="rounded-lg border border-border px-2.5 py-1 font-semibold transition-colors hover:border-primary/40 disabled:opacity-40"
                  >
                    {u.is_active ? "Да" : "Нет"}
                  </button>
                </td>
                <td className="px-4 py-3">
                  <div className="flex flex-wrap gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        const p = window.prompt(`Новый пароль для ${u.login} (мин. 8 символов):`);
                        if (p) patch(u.id, { password: p });
                      }}
                      className="inline-flex items-center gap-1 rounded-lg border border-border px-2.5 py-1 font-semibold transition-colors hover:border-primary/40"
                    >
                      <IconKeyOff className="h-3.5 w-3.5" strokeWidth={1.75} />
                      Сбросить пароль
                    </button>
                    <button
                      type="button"
                      disabled={u.id === me}
                      onClick={() => remove(u.id, u.login)}
                      className="rounded-lg border border-destructive/40 px-2.5 py-1 font-semibold text-destructive transition-colors hover:bg-destructive/10 disabled:opacity-40"
                    >
                      Удалить
                    </button>
                  </div>
                </td>
              </tr>
            ))}
            {users.length === 0 ? (
              <tr>
                <td colSpan={5} className="px-4 py-12 text-center">
                  <div className="flex flex-col items-center gap-2 text-muted-foreground">
                    <IconUsers className="h-10 w-10 opacity-40" strokeWidth={1.5} />
                    <p className="text-xs font-semibold">Пользователей нет.</p>
                  </div>
                </td>
              </tr>
            ) : null}
          </tbody>
        </table>
      </div>

      <div className="rounded-2xl border border-border bg-card p-4 text-[11px] leading-relaxed text-muted-foreground">
        <p className="font-bold text-foreground">Матрица прав</p>
        <p>
          owner — всё, включая управление пользователями. editor — создание, редактирование и публикация, загрузка
          картинок (без удаления). moderator — просмотр и удаление (без создания и редактирования).
        </p>
      </div>
    </div>
  );
}
