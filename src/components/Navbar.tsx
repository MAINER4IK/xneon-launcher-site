"use client"

import Link from "next/link"
import { IconDownload, IconNews } from "@tabler/icons-react"
import { reachMetrikaGoal } from "@/lib/yandex-metrika"
import ThemeSwitcher from "@/components/ThemeSwitcher"
import { LanguageSwitcher, copy, useSiteLanguage } from "@/components/SiteLanguage"

export default function Navbar() {
  const c = copy[useSiteLanguage()]
  return (
    <header className="fixed top-0 left-0 right-0 z-50 border-b border-border/40 bg-background/80 backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-2 px-3 sm:px-6">
        <a href="/" className="flex items-center gap-2.5">
          <svg className="h-6 w-6 text-primary" viewBox="0 0 192 192" fill="currentColor">
            <path d="M 121.270 53.270 L 93 81.539 93 86.387 C 93 90.685, 93.440 91.676, 96.882 95.118 C 100.594 98.829, 102.357 99.451, 108 99.039 C 109.813 98.907, 117.168 92.210, 134.750 74.686 L 159 50.515 159 88.493 L 159 126.471 146.236 113.736 L 133.472 101 126.244 101 L 119.016 101 111.008 108.754 L 103 116.508 103 126.876 C 103 138.904, 103.732 138.905, 92.871 126.857 L 85.778 118.988 89.363 115.019 C 93.760 110.153, 94.655 106.955, 92.869 102.487 C 92.037 100.404, 80.782 88.072, 64.162 71.030 L 36.823 43 19.709 43 L 2.595 43 16.024 56.750 C 35.123 76.307, 55.993 97.939, 59.465 101.779 L 62.430 105.058 33.215 134.285 C 17.147 150.360, 4 163.847, 4 164.256 C 4 164.665, 11.982 165, 21.739 165 L 39.477 165 55.296 149.250 L 71.114 133.500 86.307 149.285 L 101.500 165.071 109.827 165.035 C 117.581 165.002, 118.346 164.808, 120.939 162.215 C 123.315 159.838, 123.831 158.300, 124.445 151.746 C 124.841 147.520, 124.845 139.549, 124.454 134.031 C 124.062 128.514, 123.997 124, 124.308 124 C 124.619 124, 133.974 133.225, 145.097 144.500 L 165.320 165 171.144 165 C 176.166 165, 177.418 164.598, 180.234 162.083 L 183.500 159.165 183.774 103.301 L 184.048 47.437 172.678 36.218 L 161.307 25 155.423 25 L 149.539 25 121.270 53.270" />
          </svg>
          <span className="hidden min-[420px]:inline text-base font-bold bg-gradient-to-r from-white to-white/60 bg-clip-text text-transparent">Xneon Launcher</span>
        </a>

        <nav className="hidden items-center gap-8 sm:flex">
          <a href="/#screenshot" className="text-sm text-muted-foreground transition-colors hover:text-foreground">{c.nav[0]}</a>
          <a href="/#features" className="text-sm text-muted-foreground transition-colors hover:text-foreground">{c.nav[1]}</a>
          <a href="/#import" className="text-sm text-muted-foreground transition-colors hover:text-foreground">{c.nav[2]}</a>
          <Link href="/articles" className="text-sm text-muted-foreground transition-colors hover:text-foreground">{c.nav[3]}</Link>
        </nav>

        <div className="flex items-center gap-2 sm:gap-3">
          <Link
            href="/articles"
            aria-label={c.nav[3]}
            className="inline-flex h-9 w-9 items-center justify-center rounded-xl text-muted-foreground transition-colors hover:bg-muted/40 hover:text-foreground sm:hidden"
          >
            <IconNews size={18} strokeWidth={1.75} />
          </Link>
          <LanguageSwitcher />
          <ThemeSwitcher />
          <a href="/#download" onClick={() => reachMetrikaGoal("download_click")} className="inline-flex items-center gap-2 rounded-xl bg-primary px-5 py-2.5 text-sm font-bold text-primary-foreground transition-all hover:bg-primary/90 hover:shadow-[0_0_20px_var(--site-glow-primary)]">
            <IconDownload size={16} strokeWidth={2.5} />
            <span className="hidden sm:inline">{c.nav[4]}</span>
          </a>
        </div>
      </div>
    </header>
  )
}
