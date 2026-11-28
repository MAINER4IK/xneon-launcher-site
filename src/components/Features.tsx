"use client"

import Image from "next/image"
import { getFeatureTranslations } from "@/components/FeatureTranslations"
import { copy, useSiteLanguage } from "@/components/SiteLanguage"
import { SlideIn } from "@/components/use-in-view"
import LauncherDemo from "@/launcher-demo/launcher-demo"
import type { TabId } from "@/launcher-demo/xn/components/launcher/sidebar"

interface FeatureItem {
  id: string
  tab: TabId
  screenshot: string
  badge: string
  title: string
  desc: string
  bullets: string[]
  btn: string
  reverse: boolean
}

const features: FeatureItem[] = [
  {
    id: "servers",
    tab: "servers",
    screenshot: "/screenshots/1.0.7/servers.png",
    badge: "XN Connect & Серверы",
    title: "Локальные серверы и игра с друзьями",
    desc: "Создавайте собственные серверы Paper, Purpur, Fabric или Forge в один клик. Встроенная технология XN Connect позволяет друзьям подключаться к вашему серверу через интернет без белого IP и сторонних программ.",
    bullets: [
      "XN Connect Relay — выделенный защищённый туннель для игры с друзьями",
      "Управление в один клик: консоль, права игроков, файлы и server.properties",
      "Удалённое управление сервером по коду-приглашению",
    ],
    btn: "Попробовать XN Connect",
    reverse: false,
  },
  {
    id: "builds",
    tab: "builds",
    screenshot: "/screenshots/1.0.7/builds.png",
    badge: "Моды и сборки",
    title: "Единый каталог Modrinth, CurseForge и FTB",
    desc: "Устанавливайте любые модпаки, моды, шейдеры и ресурспаки прямо из лаунчера. Автоматическая проверка обновлений позволит обновлять установленные моды в один клик.",
    bullets: [
      "Прямой поиск по Modrinth, CurseForge и FTB без открытия браузера",
      "Share: ветки, pull-запросы и совместная работа над сборками",
      "Отзывы ModDex и умное автообновление модов",
    ],
    btn: "Смотреть сборки",
    reverse: true,
  },
  {
    id: "skins",
    tab: "skins",
    screenshot: "/screenshots/1.0.7/skins.png",
    badge: "Скины & Laby",
    title: "HD скины, плащи и огромный каталог Laby.net",
    desc: "Поддержка аккаунтов Microsoft, Ely.by и XN Skins. Выбирайте понравившиеся скины из миллионной открытой базы Laby.net с фильтрацией по тегам и предпросмотром.",
    bullets: [
      "Каталог Laby.net: поиск по нику, тегам и популярности",
      "Поддержка тонких (Slim) и классических моделей, а также плащей",
      "Локальное «Избранное» для быстрого переключения образов",
    ],
    btn: "Выбрать скин",
    reverse: false,
  },
  {
    id: "ai-logs",
    tab: "logs",
    screenshot: "/screenshots/1.0.7/logs.png",
    badge: "AI-помощник",
    title: "AI-помощник и анализ логов Minecraft",
    desc: "Просматривайте логи игры и общайтесь с AI-помощником: он читает конфигурации, ищет в интернете и помогает разобраться в причинах сбоев.",
    bullets: [
      "Просмотр логов запуска Minecraft",
      "Поиск в интернете и чтение веб-страниц",
      "Подключение MCP-серверов и инструментов",
    ],
    btn: "Узнать подробнее",
    reverse: true,
  },
  {
    id: "stats",
    tab: "stats",
    screenshot: "/screenshots/1.0.7/stats.png",
    badge: "Игровая статистика",
    title: "Точная статистика игрового времени и активности",
    desc: "Наглядная аналитика ваших игровых сессий: сколько часов проведено на серверах, какие сборки запускались чаще всего и динамика активности по дням недели.",
    bullets: [
      "Графики активности за 7 дней, 30 дней и за всё время",
      "Рейтинг любимых сборок и мультиплеерных серверов",
      "Локальное приватное хранение без отправки на серверы",
    ],
    btn: "Смотреть статистику",
    reverse: false,
  },
  {
    id: "cloud",
    tab: "cloud",
    screenshot: "/screenshots/1.0.7/cloud.png",
    badge: "Cloud Sync",
    title: "Надёжное облачное хранилище сборок и миров",
    desc: "Подключайте ваши привычные облачные хранилища — WebDAV (Nextcloud), Amazon S3, Яндекс.Диск, Google Drive или OneDrive. Выгружайте и загружайте сборки, миры, сервера и аккаунты в любое время.",
    bullets: [
      "Выгрузка и скачивание сборок, серверов, сохранений и модов в личное облако",
      "Удобный перенос данных между несколькими компьютерами",
      "Хранение данных исключительно в вашем собственном облаке без сторонних серверов",
    ],
    btn: "Настроить облако",
    reverse: true,
  },
  {
    id: "settings",
    tab: "settings",
    screenshot: "/screenshots/1.0.7/settings-themes.png",
    badge: "Настройки & Оптимизация",
    title: "Тонкая настройка Java, выделение ОЗУ и персонализация",
    desc: "Полный контроль над параметрами запуска игры: удобный слайдер выделения оперативной памяти, автопоиск версий Java, выбор разрешений экрана, переключение тем и поддержка инжекторов авторизации.",
    bullets: [
      "Плавный слайдер выделения памяти с привязкой к объёму RAM системы",
      "Управление версиями Java (Java 8, 17, 21), кастомными аргументами JVM и GC",
      "Редактор тем, событийные темы и перенос в формате .xntheme",
    ],
    btn: "Открыть настройки",
    reverse: false,
  },
]

export default function Features() {
  const language = useSiteLanguage()
  const c = copy[language]
  const translated = getFeatureTranslations(language)
  return (
    <section id="features" className="relative overflow-hidden">
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(color-mix(in_srgb,var(--primary)_8%,transparent)_1px,transparent_1px)] bg-[size:64px_64px] [mask-image:radial-gradient(ellipse_50%_50%_at_50%_50%,black_40%,transparent_70%)]" />

      <div className="relative mx-auto max-w-[1380px] 2xl:max-w-[1460px] px-4 sm:px-6 lg:px-8 pt-24 pb-8 text-center">
        <span className="mb-4 inline-block rounded-full border border-primary/20 bg-primary/5 px-3 py-1 text-[11px] font-medium text-primary">
          {c.features}
        </span>
        <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">{c.featuresTitle}</h2>
        <p className="mt-3 text-sm text-muted-foreground max-w-2xl mx-auto">
          {c.featuresDesc}
        </p>
      </div>

      {features.map((feature, index) => ({ ...feature, ...translated?.[index] })).map(({ id, tab, screenshot, badge, title, desc, bullets, btn, reverse }) => (
        <div key={id} id={`feature-${id}`} className="relative border-t border-border scroll-mt-20">
          <div className={`mx-auto flex max-w-[1380px] 2xl:max-w-[1460px] flex-col items-center gap-10 lg:gap-10 px-4 sm:px-6 lg:px-8 py-20 lg:flex-row ${reverse ? "lg:flex-row-reverse" : ""}`}>
            <SlideIn direction={reverse ? "right" : "left"} className="w-full lg:w-[340px] xl:w-[360px] shrink-0 space-y-5">
              <span className="inline-block rounded-full border border-primary/20 bg-primary/10 px-3 py-0.5 text-[11px] font-semibold text-primary">
                {badge}
              </span>
              <div className="space-y-3">
                <h3 className="text-2xl font-bold leading-tight sm:text-3xl">{title}</h3>
                <p className="text-sm leading-relaxed text-muted-foreground">{desc}</p>
              </div>
              <ul className="space-y-3">
                {bullets.map((text) => (
                  <li key={text} className="flex items-start gap-3 text-sm text-muted-foreground">
                    <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-primary" />
                    {text}
                  </li>
                ))}
              </ul>
              <div className="flex flex-wrap gap-3 pt-2">
                <a
                  href="#download"
                  className="inline-flex items-center gap-2 rounded-xl bg-primary px-6 py-3 text-sm font-bold text-primary-foreground transition-all hover:bg-primary/90 hover:shadow-[0_0_20px_var(--site-glow-primary)]"
                >
                  {btn}
                </a>
                <a
                  href="#screenshot"
                  onClick={() => window.dispatchEvent(new CustomEvent("launcher:open-section", { detail: { section: tab } }))}
                  className="inline-flex items-center gap-2 rounded-xl border border-border px-6 py-3 text-sm font-medium text-foreground transition-all hover:border-primary/40 hover:bg-primary/5"
                >
                  {c.open}
                </a>
              </div>
            </SlideIn>
            <SlideIn direction={reverse ? "left" : "right"} className="relative w-full lg:flex-1 min-w-0 h-auto sm:h-[580px] md:h-[660px] lg:h-[720px] overflow-hidden rounded-2xl border border-border bg-card p-1">
              <div className="overflow-hidden rounded-xl bg-background sm:h-full">
                {/* Mobile screenshot placeholder */}
                <div className="block sm:hidden relative w-full aspect-video overflow-hidden">
                  <Image
                    src={screenshot}
                    alt={title}
                    fill
                    sizes="(max-width: 640px) 100vw, 640px"
                    className="object-cover object-top"
                  />
                </div>

                {/* Desktop/tablet interactive demo */}
                <div className="hidden sm:block h-full">
                  <LauncherDemo initialTab={tab} hideTitleBar hideSidebar compact />
                </div>
              </div>
            </SlideIn>
          </div>
        </div>
      ))}
    </section>
  )
}

