"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { IconLayoutDashboard, IconNews, IconUsers } from "@tabler/icons-react";
import { LogoutButton } from "./LogoutButton";

/**
 * Иконочный рельс как sidebar лаунчера (C:\xnlauncher\components\launcher\sidebar.tsx):
 * кнопка 12×12 rounded-xl, hover bg-primary/10, актив — bg-primary/20 + glow,
 * слева индикатор w-1 h-6 rounded-r-full, подсказка выплывает справа.
 */

interface NavItem {
  href: string;
  label: string;
  icon: React.ReactNode;
  exact?: boolean;
  ownerOnly?: boolean;
}

function isActive(pathname: string, item: NavItem): boolean {
  if (item.exact) return pathname === item.href;
  return pathname === item.href || pathname.startsWith(`${item.href}/`);
}

export function AdminNav({ role }: { role: string }) {
  const pathname = usePathname();

  const items: NavItem[] = [
    { href: "/admin", label: "Дашборд", icon: <IconLayoutDashboard className="h-5 w-5" strokeWidth={1.75} />, exact: true },
    { href: "/admin/articles", label: "Новости", icon: <IconNews className="h-5 w-5" strokeWidth={1.75} /> },
    { href: "/admin/users", label: "Пользователи", icon: <IconUsers className="h-5 w-5" strokeWidth={1.75} />, ownerOnly: true },
  ];

  const renderItem = (item: NavItem) => {
    const active = isActive(pathname, item);
    return (
      <div key={item.href} className="group relative">
        <Link
          href={item.href}
          aria-current={active ? "page" : undefined}
          className={`relative mx-auto flex h-12 w-12 items-center justify-center rounded-xl transition-all duration-300 ${
            active
              ? "bg-primary/20 text-primary shadow-[0_0_15px_var(--glow-primary)]"
              : "text-muted-foreground hover:bg-primary/10 hover:text-primary"
          }`}
        >
          <span
            className={`absolute left-0 h-6 w-1 rounded-r-full bg-primary transition-all duration-300 ${
              active ? "opacity-100" : "opacity-0"
            }`}
          />
          {item.icon}
        </Link>
        <div className="pointer-events-none absolute left-full top-1/2 z-50 ml-3 -translate-y-1/2 scale-95 whitespace-nowrap rounded-lg border border-border bg-popover px-3 py-1.5 text-sm font-medium text-popover-foreground opacity-0 shadow-lg transition-all duration-150 group-hover:scale-100 group-hover:opacity-100">
          {item.label}
        </div>
      </div>
    );
  };

  const logoutItem = (
    <div className="group relative">
      <div className="mx-auto flex h-12 w-12 items-center justify-center">
        <LogoutButton iconOnly />
      </div>
      <div className="pointer-events-none absolute left-full top-1/2 z-50 ml-3 -translate-y-1/2 scale-95 whitespace-nowrap rounded-lg border border-border bg-popover px-3 py-1.5 text-sm font-medium text-popover-foreground opacity-0 shadow-lg transition-all duration-150 group-hover:scale-100 group-hover:opacity-100">
        Выйти
      </div>
    </div>
  );

  return (
    <aside className="sticky top-0 z-40 flex h-screen w-16 flex-col border-r border-sidebar-border bg-sidebar/95 py-6 sm:w-[72px]">
      <Link
        href="/admin"
        className="mx-auto mb-4 flex h-11 w-11 shrink-0 items-center justify-center rounded-xl transition-all hover:shadow-[0_0_16px_var(--glow-primary)]"
        aria-label="Xneon CMS"
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/icons/icon.svg" alt="" className="h-8 w-8" />
      </Link>
      <nav className="flex flex-1 flex-col gap-1 px-2">
        {items.filter((i) => !i.ownerOnly || role === "owner").map(renderItem)}
      </nav>
      <div className="border-t border-sidebar-border/40 pt-2">{logoutItem}</div>
    </aside>
  );
}
