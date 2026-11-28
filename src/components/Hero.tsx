"use client"

import { copy, useSiteLanguage } from "@/components/SiteLanguage"
import { SlideIn } from "@/components/use-in-view"
import { IconDownload, IconLicense, IconCloud, IconBrain, IconSparkles, IconBrandGithub } from "@tabler/icons-react"
import { reachMetrikaGoal } from "@/lib/yandex-metrika"

function XneonIcon({ className }: { className?: string; strokeWidth?: number }) {
  return (
    <svg className={className} viewBox="0 0 192 192" fill="currentColor" fillRule="evenodd" aria-hidden="true">
      <path d="M 121.270 53.270 L 93 81.539 93 86.387 C 93 90.685, 93.440 91.676, 96.882 95.118 C 100.594 98.829, 102.357 99.451, 108 99.039 C 109.813 98.907, 117.168 92.210, 134.750 74.686 L 159 50.515 159 88.493 L 159 126.471 146.236 113.736 L 133.472 101 126.244 101 L 119.016 101 111.008 108.754 L 103 116.508 103 126.876 C 103 138.904, 103.732 138.905, 92.871 126.857 L 85.778 118.988 89.363 115.019 C 93.760 110.153, 94.655 106.955, 92.869 102.487 C 92.037 100.404, 80.782 88.072, 64.162 71.030 L 36.823 43 19.709 43 L 2.595 43 16.024 56.750 C 35.123 76.307, 55.993 97.939, 59.465 101.779 L 62.430 105.058 33.215 134.285 C 17.147 150.360, 4 163.847, 4 164.256 C 4 164.665, 11.982 165, 21.739 165 L 39.477 165 55.296 149.250 L 71.114 133.500 86.307 149.285 L 101.500 165.071 109.827 165.035 C 117.581 165.002, 118.346 164.808, 120.939 162.215 C 123.315 159.838, 123.831 158.300, 124.445 151.746 C 124.841 147.520, 124.845 139.549, 124.454 134.031 C 124.062 128.514, 123.997 124, 124.308 124 C 124.619 124, 133.974 133.225, 145.097 144.500 L 165.320 165 171.144 165 C 176.166 165, 177.418 164.598, 180.234 162.083 L 183.500 159.165 183.774 103.301 L 184.048 47.437 172.678 36.218 L 161.307 25 155.423 25 L 149.539 25 121.270 53.270" />
    </svg>
  )
}

export default function Hero() {
  const language = useSiteLanguage()
  const c = copy[language]
  const highlights = {ru:["Игра с друзьями без настройки портов", "Анализ ошибок запуска", "Синхронизация миров", "100% Открытый код"],en:["Play with friends", "Diagnose game crashes", "Sync worlds", "Open source"],uk:["Гра з друзями", "Аналіз помилок запуску", "Синхронізація світів", "Відкритий код"],de:["Mit Freunden spielen", "Abstürze analysieren", "Welten synchronisieren", "Open Source"],es:["Juega con amigos", "Diagnóstico de errores", "Sincroniza mundos", "Código abierto"],pl:["Graj ze znajomymi", "Pomoc w Minecraft", "Synchronizacja światów", "Otwarty kod"]}[language]
  return (
    <section className="relative flex min-h-[90vh] items-center justify-center overflow-hidden px-6 pt-16">
      <div className="pointer-events-none absolute inset-0">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,var(--site-glow-primary),transparent_60%)]" />
        <div className="absolute inset-0 bg-[linear-gradient(color-mix(in_srgb,var(--primary)_3%,transparent)_1px,transparent_1px),linear-gradient(90deg,color-mix(in_srgb,var(--primary)_3%,transparent)_1px,transparent_1px)] bg-[size:64px_64px]" />
        <div className="absolute bottom-0 left-1/2 -translate-x-1/2 w-full h-px bg-gradient-to-r from-transparent via-primary/20 to-transparent" />
      </div>

      <div className="relative mx-auto flex w-full max-w-6xl flex-col items-center text-center pt-20 sm:pt-28">
        <SlideIn direction="up">
          <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-primary/20 bg-primary/10 px-3.5 py-1 text-xs font-semibold text-primary">
            <IconSparkles className="h-3.5 w-3.5" />
            <span>{c.news}</span>
          </div>
        </SlideIn>

        <SlideIn direction="up" style={{ transitionDelay: "100ms" }}>
          <h1
            className="text-5xl font-bold leading-[1.1] tracking-tight sm:text-6xl md:text-7xl lg:text-8xl bg-clip-text text-transparent animate-gradient-shift"
            style={{
              backgroundImage: "linear-gradient(135deg, #fff 0%, #fff 20%, var(--primary) 40%, #fff 60%, #fff 80%, var(--primary) 100%)",
              backgroundSize: "300% 300%",
              backgroundPosition: "0% 50%",
            }}
          >
            XNEON
          </h1>
        </SlideIn>

        <SlideIn direction="up" style={{ transitionDelay: "200ms" }}>
          <p className="mt-4 text-lg sm:text-xl text-white font-medium">
            {c.tagline}
          </p>
        </SlideIn>

        <SlideIn direction="up" style={{ transitionDelay: "300ms" }}>
          <p className="mx-auto mt-6 max-w-2xl text-base leading-relaxed text-white/90">
            {c.intro}
          </p>
        </SlideIn>

        <SlideIn direction="up" style={{ transitionDelay: "450ms" }}>
          <div className="mt-10 flex flex-wrap items-center justify-center gap-3">
            <a
              href="#download"
              onClick={() => reachMetrikaGoal("download_click")}
              className="inline-flex items-center gap-2.5 rounded-2xl bg-primary px-8 py-3.5 text-base font-bold text-primary-foreground transition-all hover:bg-primary/90 hover:shadow-[0_0_30px_var(--site-glow-primary)] active:scale-[0.97]"
            >
              <IconDownload className="w-5 h-5" strokeWidth={2.5} />
              {c.download}
            </a>
            <a
              href="https://github.com/XneonTeam/Xneon-Launcher"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2.5 rounded-2xl border border-border bg-muted/20 px-8 py-3.5 text-base font-medium text-foreground transition-all hover:border-primary/40 hover:bg-primary/5 active:scale-[0.97]"
            >
              <IconBrandGithub className="w-5 h-5" strokeWidth={1.75} />
              {c.source}
            </a>
          </div>
        </SlideIn>

        <SlideIn direction="up" style={{ transitionDelay: "600ms" }}>
          <div className="mt-16 mb-24 grid grid-cols-2 sm:grid-cols-4 gap-3 w-full max-w-3xl">
            {[
              {
                icon: XneonIcon,
                label: "XN Connect",
                desc: highlights[0],
                href: "#feature-servers",
              },
              {
                icon: IconBrain,
                label: language === "ru" ? "AI-диагностика" : language === "uk" ? "AI-діагностика" : language === "de" ? "KI-Diagnose" : language === "es" ? "Diagnóstico IA" : "AI diagnostics",
                desc: highlights[1],
                href: "#feature-ai-logs",
              },
              {
                icon: IconCloud,
                label: language === "ru" ? "Облако & S3" : "Cloud & S3",
                desc: highlights[2],
                href: "#feature-cloud",
              },
              {
                icon: IconLicense,
                label: "GPL-3.0",
                desc: highlights[3],
                href: "https://github.com/XneonTeam/Xneon-Launcher/blob/main/LICENSE",
                external: true,
              },
            ].map(({ icon: Icon, label, desc, href, external }) => (
              <a
                key={label}
                href={href}
                {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
                className="group flex flex-col items-center gap-1.5 p-3.5 rounded-2xl border border-border/50 bg-muted/10 backdrop-blur-sm transition-all duration-200 hover:border-primary/40 hover:bg-primary/5 hover:-translate-y-0.5 hover:shadow-[0_4px_20px_var(--site-glow-primary)] cursor-pointer"
              >
                <Icon className="w-5 h-5 text-primary transition-transform duration-200 group-hover:scale-110" strokeWidth={1.75} />
                <span className="text-xs font-semibold text-foreground transition-colors group-hover:text-primary">{label}</span>
                <span className="text-[11px] text-muted-foreground">{desc}</span>
              </a>
            ))}
          </div>
        </SlideIn>
      </div>
    </section>
  )
}
