"use client"

import { useEffect, useState, type ReactNode } from "react"
import { common, copy, useSiteLanguage } from "@/components/SiteLanguage"
import { SlideIn } from "@/components/use-in-view"
import { IconBrandUbuntu, IconDownload, IconX } from "@tabler/icons-react"
import { reachMetrikaGoal } from "@/lib/yandex-metrika"

const ZipIcon = ({ className }: { className?: string }) => (
  <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <rect x="3" y="3" width="18" height="18" rx="2"/>
    <path d="M10 6v1M14 6v1M10 9v1M14 9v1M10 12v1M14 12v1M10 15v1M14 15v1M10 18v1M14 18v1"/>
  </svg>
)

const WindowsLogo = ({ className }: { className?: string }) => (
  <svg viewBox="0 0 128 128" className={className} fill="currentColor" aria-hidden="true">
    <path d="M67.328 67.331h60.669V128H67.328zm-67.325 0h60.669V128H.003zM67.328 0h60.669v60.669H67.328zM.003 0h60.669v60.669H.003z"/>
  </svg>
)

const AppleLogo = ({ className }: { className?: string }) => (
  <svg viewBox="0 0 128 128" className={className} fill="currentColor" aria-hidden="true">
    <path d="M97.905 67.885c.174 18.8 16.494 25.057 16.674 25.137-.138.44-2.607 8.916-8.597 17.669-5.178 7.568-10.553 15.108-19.018 15.266-8.318.152-10.993-4.934-20.504-4.934-9.508 0-12.479 4.776-20.354 5.086-8.172.31-14.395-8.185-19.616-15.724C15.822 94.961 7.669 66.8 18.616 47.791c5.438-9.44 15.158-15.417 25.707-15.571 8.024-.153 15.598 5.398 20.503 5.398 4.902 0 14.106-6.676 23.782-5.696 4.051.169 15.421 1.636 22.722 12.324-.587.365-13.566 7.921-13.425 23.639M82.272 21.719c4.338-5.251 7.258-12.563 6.462-19.836-6.254.251-13.816 4.167-18.301 9.416-4.02 4.647-7.54 12.087-6.591 19.216 6.971.54 14.091-3.542 18.43-8.796"/>
  </svg>
)

const TuxLogo = ({ className }: { className?: string }) => (
  <svg viewBox="0 0 24 24" className={className} fill="currentColor" aria-hidden="true">
    <path d="M12.504 0c-.155 0-.315.008-.48.021-4.226.333-3.105 4.807-3.17 6.298-.076 1.092-.3 1.953-1.05 3.02-.885 1.051-2.127 2.75-2.716 4.521-.278.832-.41 1.684-.287 2.489a.424.424 0 00-.11.135c-.26.268-.45.6-.663.839-.199.199-.485.267-.797.4-.313.136-.658.269-.864.68-.09.189-.136.394-.132.602 0 .199.027.4.055.536.058.399.116.728.04.97-.249.68-.28 1.145-.106 1.484.174.334.535.47.94.601.81.2 1.91.135 2.774.6.926.466 1.866.67 2.616.47.526-.116.97-.464 1.208-.946.587-.003 1.23-.269 2.26-.334.699-.058 1.574.267 2.577.2.025.134.063.198.114.333l.003.003c.391.778 1.113 1.132 1.884 1.071.771-.06 1.592-.536 2.257-1.306.631-.765 1.683-1.084 2.378-1.503.348-.199.629-.469.649-.853.023-.4-.2-.811-.714-1.376v-.097l-.003-.003c-.17-.2-.25-.535-.338-.926-.085-.401-.182-.786-.492-1.046h-.003c-.059-.054-.123-.067-.188-.135a.357.357 0 00-.19-.064c.431-1.278.264-2.55-.173-3.694-.533-1.41-1.465-2.638-2.175-3.483-.796-1.005-1.576-1.957-1.56-3.368.026-2.152.236-6.133-3.544-6.139zm.529 3.405h.013c.213 0 .396.062.584.198.19.135.33.332.438.533.105.259.158.459.166.724 0-.02.006-.04.006-.06v.105a.086.086 0 01-.004-.021l-.004-.024a1.807 1.807 0 01-.15.706.953.953 0 01-.213.335.71.71 0 00-.088-.042c-.104-.045-.198-.064-.284-.133a1.312 1.312 0 00-.22-.066c.05-.06.146-.133.183-.198.053-.128.082-.264.088-.402v-.02a1.21 1.21 0 00-.061-.4c-.045-.134-.101-.2-.183-.333-.084-.066-.167-.132-.267-.132h-.016c-.093 0-.176.03-.262.132a.8.8 0 00-.205.334 1.18 1.18 0 00-.09.4v.019c.002.089.008.179.02.267-.193-.067-.438-.135-.607-.202a1.635 1.635 0 01-.018-.2v-.02a1.772 1.772 0 01.15-.768c.082-.22.232-.406.43-.533a.985.985 0 01.594-.2zm-2.962.059h.036c.142 0 .27.048.399.135.146.129.264.288.344.465.09.199.14.4.153.667v.004c.007.134.006.2-.002.266v.08c-.03.007-.056.018-.083.024-.152.055-.274.135-.393.2.012-.09.013-.18.003-.267v-.015c-.012-.133-.04-.2-.082-.333a.613.613 0 00-.166-.267.248.248 0 00-.183-.064h-.021c-.071.006-.13.04-.186.132a.552.552 0 00-.12.27.944.944 0 00-.023.33v.015c.012.135.037.2.08.334.046.134.098.2.166.268.01.009.02.018.034.024-.07.057-.117.07-.176.136a.304.304 0 01-.131.068 2.62 2.62 0 01-.275-.402 1.772 1.772 0 01-.155-.667 1.759 1.759 0 01.08-.668 1.43 1.43 0 01.283-.535c.128-.133.26-.2.418-.2zm1.37 1.706c.332 0 .733.065 1.216.399.293.2.523.269 1.052.468h.003c.255.136.405.266.478.399v-.131a.571.571 0 01.016.47c-.123.31-.516.643-1.063.842v.002c-.268.135-.501.333-.775.465-.276.135-.588.292-1.012.267a1.139 1.139 0 01-.448-.067 3.566 3.566 0 01-.322-.198c-.195-.135-.363-.332-.612-.465v-.005h-.005c-.4-.246-.616-.512-.686-.71-.07-.268-.005-.47.193-.6.224-.135.38-.271.483-.336.104-.074.143-.102.176-.131h.002v-.003c.169-.202.436-.47.839-.601.139-.036.294-.065.466-.065zm2.8 2.142c.358 1.417 1.196 3.475 1.735 4.473.286.534.855 1.659 1.102 3.024.156-.005.33.018.513.064.646-1.671-.546-3.467-1.089-3.966-.22-.2-.232-.335-.123-.335.59.534 1.365 1.572 1.646 2.757.13.535.16 1.104.021 1.67.067.028.135.06.205.067 1.032.534 1.413.938 1.23 1.537v-.043c-.06-.003-.12 0-.18 0h-.016c.151-.467-.182-.825-1.065-1.224-.915-.4-1.646-.336-1.77.465-.008.043-.013.066-.018.135-.068.023-.139.053-.209.064-.43.268-.662.669-.793 1.187-.13.533-.17 1.156-.205 1.869v.003c-.02.334-.17.838-.319 1.35-1.5 1.072-3.58 1.538-5.348.334a2.645 2.645 0 00-.402-.533 1.45 1.45 0 00-.275-.333c.182 0 .338-.03.465-.067a.615.615 0 00.314-.334c.108-.267 0-.697-.345-1.163-.345-.467-.931-.995-1.788-1.521-.63-.4-.986-.87-1.15-1.396-.165-.534-.143-1.085-.015-1.645.245-1.07.873-2.11 1.274-2.763.107-.065.037.135-.408.974-.396.751-1.14 2.497-.122 3.854a8.123 8.123 0 01.647-2.876c.564-1.278 1.743-3.504 1.836-5.268.048.036.217.135.289.202.218.133.38.333.59.465.21.201.477.335.876.335.039.003.075.006.11.006.412 0 .73-.134.997-.268.29-.134.52-.334.74-.4h.005c.467-.135.835-.402 1.044-.7zm2.185 8.958c.037.6.343 1.245.882 1.377.588.134 1.434-.333 1.791-.765l.211-.01c.315-.007.577.01.847.268l.003.003c.208.199.305.53.391.876.085.4.154.78.409 1.066.486.527.645.906.636 1.14l.003-.007v.018l-.003-.012c-.015.262-.185.396-.498.595-.63.401-1.746.712-2.457 1.57-.618.737-1.37 1.14-2.036 1.191-.664.053-1.237-.2-1.574-.898l-.005-.003c-.21-.4-.12-1.025.056-1.69.176-.668.428-1.344.463-1.897.037-.714.076-1.335.195-1.814.12-.465.308-.797.641-.984l.045-.022zm-10.814.049h.01c.053 0 .105.005.157.014.376.055.706.333 1.023.752l.91 1.664.003.003c.243.533.754 1.064 1.189 1.637.434.598.77 1.131.729 1.57v.006c-.057.744-.48 1.148-1.125 1.294-.645.135-1.52.002-2.395-.464-.968-.536-2.118-.469-2.857-.602-.369-.066-.61-.2-.723-.4-.11-.2-.113-.602.123-1.23v-.004l.002-.003c.117-.334.03-.752-.027-1.118-.055-.401-.083-.71.043-.94.16-.334.396-.4.69-.533.294-.135.64-.202.915-.47h.002v-.002c.256-.268.445-.601.668-.838.19-.201.38-.336.663-.336zm7.159-9.074c-.435.201-.945.535-1.488.535-.542 0-.97-.267-1.28-.466-.154-.134-.28-.268-.373-.335-.164-.134-.144-.333-.074-.333.109.016.129.134.199.2.096.066.215.2.36.333.292.2.68.467 1.167.467.485 0 1.053-.267 1.398-.466.195-.135.445-.334.648-.467.156-.136.149-.267.279-.267.128.016.034.134-.147.332a8.097 8.097 0 01-.69.468zm-1.082-1.583V5.64c-.006-.02.013-.042.029-.05.074-.043.18-.027.26.004.063 0 .16.067.15.135-.006.049-.085.066-.135.066-.055 0-.092-.043-.141-.068-.052-.018-.146-.008-.163-.065zm-.551 0c-.02.058-.113.049-.166.066-.047.025-.086.068-.14.068-.05 0-.13-.02-.136-.068-.01-.066.088-.133.15-.133.08-.031.184-.047.259-.005.019.009.036.03.03.05v.02h.003z"/>
  </svg>
)

const ArchLogo = ({ className }: { className?: string }) => (
  <svg viewBox="0 0 24 24" className={className} fill="currentColor" aria-hidden="true">
    <path d="M11.39.605C10.376 3.092 9.764 4.72 8.635 7.132c.693.734 1.543 1.589 2.923 2.554-1.484-.61-2.496-1.224-3.252-1.86C6.86 10.842 4.596 15.138 0 23.395c3.612-2.085 6.412-3.37 9.021-3.862a6.61 6.61 0 01-.171-1.547l.003-.115c.058-2.315 1.261-4.095 2.687-3.973 1.426.12 2.534 2.096 2.478 4.409a6.52 6.52 0 01-.146 1.243c2.58.505 5.352 1.787 8.914 3.844-.702-1.293-1.33-2.459-1.929-3.57-.943-.73-1.926-1.682-3.933-2.713 1.38.359 2.367.772 3.137 1.234-6.09-11.334-6.582-12.84-8.67-17.74zM22.898 21.36v-.623h-.234v-.084h.562v.084h-.234v.623h.331v-.707h.142l.167.5.034.107a2.26 2.26 0 01.038-.114l.17-.493H24v.707h-.091v-.593l-.206.593h-.084l-.205-.602v.602h-.091"/>
  </svg>
)

const FedoraLogo = ({ className }: { className?: string }) => (
  <svg viewBox="0 0 24 24" className={className} fill="currentColor" aria-hidden="true">
    <path d="M12.001 0C5.376 0 .008 5.369.004 11.992H.002v9.287h.002A2.726 2.726 0 0 0 2.73 24h9.275c6.626-.004 11.993-5.372 11.993-11.997C23.998 5.375 18.628 0 12 0zm2.431 4.94c2.015 0 3.917 1.543 3.917 3.671 0 .197.001.395-.03.619a1.002 1.002 0 0 1-1.137.893 1.002 1.002 0 0 1-.842-1.175 2.61 2.61 0 0 0 .013-.337c0-1.207-.987-1.672-1.92-1.672-.934 0-1.775.784-1.777 1.672.016 1.027 0 2.046 0 3.07l1.732-.012c1.352-.028 1.368 2.009.016 1.998l-1.748.013c-.004.826.006.677.002 1.093 0 0 .015 1.01-.016 1.776-.209 2.25-2.124 4.046-4.424 4.046-2.438 0-4.448-1.993-4.448-4.437.073-2.515 2.078-4.492 4.603-4.469l1.409-.01v1.996l-1.409.013h-.007c-1.388.04-2.577.984-2.6 2.47a2.438 2.438 0 0 0 2.452 2.439c1.356 0 2.441-.987 2.441-2.437l-.001-7.557c0-.14.005-.252.02-.407.23-1.848 1.883-3.256 3.754-3.256z"/>
  </svg>
)

const AppImageLogo = ({ className }: { className?: string }) => (
  <svg viewBox="0 0 24 24" className={className} fill="currentColor" aria-hidden="true">
    <path d="M1.64 0C.735 0 0 .736 0 1.64v20.72C0 23.265.736 24 1.64 24h20.72c.904 0 1.64-.736 1.64-1.64V1.64C24 .735 23.264 0 22.36 0Zm8.56 2.42h3.6v3.6h1.912L12 10.22l-3.713-4.2H10.2Zm1.331 8.4h1.313c.103 0 .169.177.169.394v1.368c.417.096.81.266 1.162.488l.975-.975c.153-.153.32-.223.394-.15l.918.919c.074.073.004.24-.15.393l-.975.975c.223.352.393.745.488 1.163h1.369c.217 0 .394.065.394.169v1.312c0 .104-.177.169-.394.169h-1.369a3.74 3.74 0 01-.487 1.162l.974.975c.154.154.224.32.15.394l-.918.919c-.074.073-.24.003-.394-.15l-.975-.975a3.74 3.74 0 01-1.163.487v1.37c0 .216-.065.393-.168.393H11.53c-.103 0-.169-.177-.169-.394v-1.369a3.74 3.74 0 01-1.162-.487l-.975.975c-.153.153-.32.223-.394.15l-.918-.919c-.074-.073-.004-.24.15-.394l.974-.975a3.74 3.74 0 01-.487-1.162H7.181c-.217 0-.393-.065-.393-.169v-1.312c0-.104.176-.17.393-.17H8.55a3.74 3.74 0 01.487-1.162l-.974-.975c-.154-.153-.224-.32-.15-.393l.918-.92c.074-.072.24-.002.394.15l.975.976a3.74 3.74 0 011.163-.488v-1.368c0-.217.065-.394.168-.394zm.656 3.731c-.917 0-1.668.752-1.668 1.669s.751 1.669 1.669 1.669c.917 0 1.668-.752 1.668-1.67 0-.916-.751-1.668-1.669-1.668z"/>
  </svg>
)

type Asset = { name: string; size: number; url: string; label: string; icon: ReactNode }

const platforms = [
  { id: "windows", name: "Windows", Logo: WindowsLogo },
  { id: "macos", name: "macOS", Logo: AppleLogo },
  { id: "linux", name: "Linux", Logo: TuxLogo },
]

const PLATFORM_RE: { id: string; re: RegExp }[] = [
  { id: "windows", re: /\bwin\b|windows|setup/i },
  { id: "macos", re: /mac|darwin|\.dmg|arm64/i },
  { id: "linux", re: /linux|AppImage|\.deb|\.rpm|\.pacman|\.tar\.xz|amd64|x86_64|i386|\bx64\b/i },
]

function platformOf(name: string): string | null {
  for (const { id, re } of PLATFORM_RE) {
    if (re.test(name)) return id
  }
  return null
}

const META_RE = /latest.*\.yml|builder-debug|\.blockmap/i

// Electrobun publishes `-setup.zip` (Windows) и `-setup.tar.gz` (Linux) рядом с
// обычными файлами: это служебные SDK/update-архивы, а не загрузки для пользователей.
const SETUP_ARCHIVE_RE = /-setup\.(?:zip|tar\.gz)$/i

function isInstaller(name: string): boolean {
  if (SETUP_ARCHIVE_RE.test(name)) return false
  return /\.(exe|zip|dmg|deb|rpm|AppImage|pacman|tar\.xz)$/i.test(name) && !META_RE.test(name)
}

function assetInfo(name: string): { label: string; icon: ReactNode } {
  if (/\.exe$/i.test(name)) return { label: "Установщик (.exe)", icon: <WindowsLogo className="h-5 w-5" /> }
  if (/\.dmg$/i.test(name)) return { label: "Установщик (.dmg)", icon: <AppleLogo className="h-5 w-5" /> }
  if (/-portable\.zip$/i.test(name)) return { label: "Портативная версия (.zip)", icon: <ZipIcon className="h-5 w-5" /> }
  if (/\.zip$/i.test(name)) return { label: "Архив (.zip)", icon: <ZipIcon className="h-5 w-5" /> }
  if (/\.deb$/i.test(name)) return { label: "Debian / Ubuntu (.deb)", icon: <IconBrandUbuntu className="h-5 w-5" /> }
  if (/\.rpm$/i.test(name)) return { label: "Fedora / RHEL (.rpm)", icon: <FedoraLogo className="h-5 w-5" /> }
  if (/\.pacman$/i.test(name)) return { label: "Arch Linux (.pacman)", icon: <ArchLogo className="h-5 w-5" /> }
  if (/\.AppImage$/i.test(name)) return { label: "AppImage", icon: <AppImageLogo className="h-5 w-5" /> }
  if (/\.tar\.xz$/i.test(name)) return { label: "Универсальный (.tar.xz)", icon: <TuxLogo className="h-5 w-5" /> }
  return { label: name, icon: <IconDownload className="h-5 w-5" /> }
}

function formatSize(bytes: number): string {
  if (bytes >= 1e9) return `${(bytes / 1e9).toFixed(2)} GB`
  if (bytes >= 1e6) return `${(bytes / 1e6).toFixed(1)} MB`
  return `${Math.max(1, Math.round(bytes / 1024))} KB`
}

const emptyGroups: Record<string, Asset[]> = { windows: [], macos: [], linux: [] }

export default function Download() {
  const language = useSiteLanguage()
  const c = copy[language]
  const text = common[language]
  const [groups, setGroups] = useState<Record<string, Asset[]>>(emptyGroups)
  const [version, setVersion] = useState("")
  const [error, setError] = useState(false)
  const [loading, setLoading] = useState(true)
  const [open, setOpen] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false
    fetch("/api/releases/latest")
      .then(r => (r.ok ? r.json() : Promise.reject(new Error(`GitHub API error: ${r.status}`))))
      .then(data => {
        if (cancelled) return
        setVersion(data.tag_name || "")
        const next: Record<string, Asset[]> = { windows: [], macos: [], linux: [] }
        for (const a of data.assets || []) {
          if (!isInstaller(a.name)) continue
          const p = platformOf(a.name)
          if (!p) continue
          const info = assetInfo(a.name)
          next[p].push({ name: a.name, size: a.size, url: a.browser_download_url, label: info.label, icon: info.icon })
        }
        setGroups(next)
      })
      .catch(() => {
        if (!cancelled) setError(true)
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [])

  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(null)
    }
    window.addEventListener("keydown", onKey)
    document.body.style.overflow = "hidden"
    return () => {
      window.removeEventListener("keydown", onKey)
      document.body.style.overflow = ""
    }
  }, [open])

  const releasesUrl = version
    ? `https://github.com/XneonTeam/Xneon-Launcher/releases/tag/${encodeURIComponent(version)}`
    : "https://github.com/XneonTeam/Xneon-Launcher/releases"

  const openPlatform = platforms.find(p => p.id === open) || null
  const openAssets = open ? groups[open] : []

  return (
    <section id="download" className="relative mx-auto max-w-6xl px-6 py-28">
      

      <SlideIn direction="up" className="mx-auto mb-14 max-w-2xl text-center">
        <span className="mb-4 inline-block rounded-full border border-primary/20 bg-primary/5 px-3 py-1 text-[11px] font-medium text-primary">
          {c.nav[4]}
        </span>
        <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">{c.platformTitle}</h2>
        <p className="mt-3 text-sm text-muted-foreground">
          {c.platformDesc}
        </p>
        {version && (
          <p className="mt-4 inline-block rounded-full border border-primary/20 bg-primary/5 px-3 py-1 text-xs font-medium text-primary">
            {text.release}: {version}
          </p>
        )}
      </SlideIn>

      <div className="relative flex items-center justify-center gap-5 flex-wrap">
        {platforms.map(({ id, name, Logo }, i) => (
          <SlideIn key={id} direction="up" className="w-[240px]" style={{ transitionDelay: `${i * 150}ms` }}>
            <button
              type="button"
              onClick={() => {
                reachMetrikaGoal("download_click")
                setOpen(id)
              }}
              className="group relative flex aspect-square w-full cursor-pointer flex-col items-center justify-center rounded-2xl border border-border bg-card p-6 text-center transition-all hover:-translate-y-1 hover:border-primary/40 hover:shadow-[0_0_30px_var(--site-glow-primary)]"
            >
              <div className="mb-3 flex justify-center">
                <div className="flex h-20 w-20 items-center justify-center rounded-2xl bg-primary/10 text-primary/70 transition-all group-hover:bg-primary/20 group-hover:text-primary">
                  <Logo className="h-12 w-12" />
                </div>
              </div>
              <h3 className="mb-1 text-base font-semibold">{name}</h3>
              <p className="text-xs text-muted-foreground">{c.choose}</p>
              <span className="mt-3 inline-flex items-center gap-1.5 rounded-lg bg-primary px-5 py-2 text-xs font-bold text-primary-foreground transition-all group-hover:shadow-[0_0_20px_var(--site-glow-primary)]">
                <IconDownload size={13} />
                {c.nav[4]}
              </span>
            </button>
          </SlideIn>
        ))}
      </div>

      <p className="relative z-10 mt-8 text-center text-xs text-muted-foreground">
        {error ? text.loadError : text.noSystem}
        <a href={releasesUrl} onClick={() => reachMetrikaGoal("download_click")} target="_blank" rel="noopener noreferrer" className="text-primary hover:underline cursor-pointer">
          {text.allFiles}
        </a>
      </p>

      {openPlatform && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm"
          onClick={() => setOpen(null)}
          role="dialog"
          aria-modal="true"
        >
          <div
            className="relative w-full max-w-md rounded-2xl border border-border bg-card p-6 shadow-2xl"
            onClick={e => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setOpen(null)}
              className="absolute right-4 top-4 flex h-8 w-8 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
              aria-label={text.close}
            >
              <IconX size={18} />
            </button>

            <div className="mb-5 flex items-center gap-3">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                <openPlatform.Logo className="h-7 w-7" />
              </div>
              <div>
                <h3 className="text-lg font-bold">{openPlatform.name}</h3>
                <p className="text-xs text-muted-foreground">{text.system}</p>
              </div>
            </div>

            {loading ? (
              <p className="py-6 text-center text-sm text-muted-foreground">{text.loading}</p>
            ) : openAssets.length > 0 ? (
              <ul className="max-h-[60vh] space-y-2 overflow-y-auto pr-1">
                {openAssets.map(a => (
                  <li key={a.name}>
                    <a
                      href={a.url}
                      onClick={() => reachMetrikaGoal("download_click")}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center gap-3 rounded-xl border border-border bg-muted/30 px-3 py-2.5 transition-colors hover:border-primary/40 hover:bg-primary/5"
                    >
                      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                        {a.icon}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-medium text-foreground">{a.label}</span>
                        <span className="block text-[11px] text-muted-foreground">{formatSize(a.size)}</span>
                      </span>
                      <IconDownload size={16} className="shrink-0 text-primary" />
                    </a>
                  </li>
                ))}
              </ul>
            ) : (
              <a
                href={releasesUrl}
                onClick={() => reachMetrikaGoal("download_click")}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center justify-center gap-1.5 rounded-xl bg-primary px-5 py-2.5 text-sm font-bold text-primary-foreground transition-all hover:shadow-[0_0_20px_var(--site-glow-primary)]"
              >
                <IconDownload size={15} />
                Открыть релизы
              </a>
            )}
          </div>
        </div>
      )}
    </section>
  )
}
