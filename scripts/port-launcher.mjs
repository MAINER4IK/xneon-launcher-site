// Переносит исходники Xneon Launcher в сайт как вендорную копию для интерактивного демо.
// Копирование и перезапись импортов идут через Node (UTF-8 без перекодировок).
import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from "node:fs"
import { dirname, join, relative } from "node:path"

const SRC = process.env.LAUNCHER_SOURCE || "C:/xnlauncher"
const SITE = "C:/Users/MAINER4IK/Downloads/sitexnl"
const DST = join(SITE, "src/launcher-demo/xn")

const TREES = [
  ["components", "components"],
  ["src", "src"],
  ["lib", "lib"],
  ["packages/xnlc-types/src", "packages/xnlc-types/src"],
  ["packages/xnlc-skins/src", "packages/xnlc-skins/src"],
  ["packages/xnlc-agent/src", "packages/xnlc-agent/src"],
]

const CODE = /\.(ts|tsx|mts|cts)$/

function walk(dir, out = []) {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name)
    if (entry.isDirectory()) {
      if (entry.name === "node_modules" || entry.name === "__tests__") continue
      walk(full, out)
    } else if (CODE.test(entry.name)) {
      out.push(full)
    }
  }
  return out
}

rmSync(DST, { recursive: true, force: true })
mkdirSync(DST, { recursive: true })

for (const [from, to] of TREES) {
  const source = join(SRC, from)
  if (!existsSync(source)) {
    console.warn(`[skip] нет каталога: ${from}`)
    continue
  }
  cpSync(source, join(DST, to), { recursive: true, filter: (p) => !p.includes("node_modules") && !p.includes("__tests__") })
}

// Из xnlc-core нужен только чистый модуль retry.ts
mkdirSync(join(DST, "packages/xnlc-core/src"), { recursive: true })
for (const file of ["retry.ts", "game-features.ts", "game-readiness.ts"]) {
  cpSync(join(SRC, "packages/xnlc-core/src", file), join(DST, "packages/xnlc-core/src", file))
}

let rewritten = 0
const leftovers = []
for (const file of walk(DST)) {
  let text = readFileSync(file, "utf8")
  let changed = false

  // "@/..." -> "@xn/..." только в спецификаторах импортов и динамических import()/require()
  if (/(["'`])@\//.test(text)) {
    text = text.replace(/(["'`])@\//g, "$1@xn/")
    changed = true
  }

  // avatar://head/ -> /api/avatar/
  if (text.includes("avatar://head/")) {
    text = text.replace(/avatar:\/\/head\//g, "/api/avatar/")
    changed = true
  }

  // Снятие .js расширений в относительных импортах TypeScript (для Turbopack)
  if (/(from|import)\s+["']\.[^"']+\.js["']/.test(text)) {
    text = text.replace(/((?:from|import)\s+["']\.[^"']+)\.js(["'])/g, "$1$2")
    changed = true
  }

  // Исправление опечатки в FTB SVG логотипе (пропущен 'c' перед -82.81)
  if (text.includes("40.621-82.81.152")) {
    text = text.replace(/40\.621-82\.81\.152/g, "40.621c-82.81.152")
    changed = true
  }

  // Смещение скоупа для тем оформления
  if (file.endsWith("settings/data.ts") || file.endsWith("settings\\data.ts")) {
    if (text.includes("const root = document.documentElement")) {
      text = text.replace(
        "const root = document.documentElement",
        'const root = (document.querySelector("[data-xnl-theme-root]") as HTMLElement | null) ?? document.documentElement'
      )
      changed = true
    }
  }

  // Исправление отсутствующей переменной api в ImportDialog (cloud-file-browser.tsx)
  if (file.endsWith("cloud/cloud-file-browser.tsx") || file.endsWith("cloud\\cloud-file-browser.tsx")) {
    if (text.includes("await api?.cloudDownloadAndImport")) {
      text = text.replace(
        "await api?.cloudDownloadAndImport",
        "await window.electronAPI?.cloudDownloadAndImport"
      )
      changed = true
    }
  }

  // Поддержка initialTab и hideSidebar в Launcher
  if (file.endsWith("launcher/launcher.tsx") || file.endsWith("launcher\\launcher.tsx")) {
    if (!text.includes("initialTab?: TabId")) {
      text = text.replace(
        /interface LauncherProps\s*\{[\s\S]*?onReady\?:[\s\S]*?\}/,
        "interface LauncherProps {\n  onReady?: () => void\n  initialTab?: TabId\n  hideSidebar?: boolean\n}"
      ).replace(
        /export function Launcher\(\{\s*onReady\s*\}\s*:\s*LauncherProps\)\s*\{[\s\S]*?const \[activeTab,\s*setActiveTab\]\s*=\s*useState<TabId>\("home"\)/,
        "export function Launcher({ onReady, initialTab = \"home\", hideSidebar = false }: LauncherProps) {\n  const { t } = useTranslation()\n  const registry = useThemeRegistry()\n  const [activeTab, setActiveTab] = useState<TabId>(initialTab)\n\n  useEffect(() => {\n    if (initialTab) {\n      setActiveTab(initialTab)\n    }\n  }, [initialTab])"
      ).replace(
        "<Sidebar activeTab={activeTab} onTabChange={handleTabChange} />",
        "{!hideSidebar && <Sidebar activeTab={activeTab} onTabChange={handleTabChange} />}"
      )
      changed = true
    }
  }

  // Дедупликация версий и безопасные ключи в HomeControls
  if (file.endsWith("launcher/home/controls.tsx") || file.endsWith("launcher\\home\\controls.tsx")) {
    if (text.includes("versions.map(v => <SelectItem key={v}")) {
      text = text.replace(
        "versions.map(v => <SelectItem key={v} value={v}>",
        "Array.from(new Set(versions.filter(Boolean))).map((v, idx) => <SelectItem key={`${v}-${idx}`} value={v}>"
      )
      changed = true
    }
  }

  // Поддержка AppProps в App.tsx
  if (file.endsWith("src/App.tsx") || file.endsWith("src\\App.tsx")) {
    if (!text.includes("export interface AppProps")) {
      text = text.replace(
        "export function App() {",
        "import type { TabId } from '@xn/components/launcher/sidebar'\n\nexport interface AppProps {\n  initialTab?: TabId\n  hideTitleBar?: boolean\n  hideSidebar?: boolean\n  className?: string\n}\n\nexport function App({ initialTab, hideTitleBar = false, hideSidebar = false, className }: AppProps = {}) {"
      ).replace(
        /<div className="flex h-screen flex-col overflow-hidden bg-background text-foreground">[\s\S]*?<TitleBar \/>[\s\S]*?<div className="flex-1 overflow-hidden">[\s\S]*?\{modulesReady && <Launcher onReady=\{\(\) => \{\}\} \/>\}/,
        'if (!modulesReady) return <div className="flex h-full w-full items-center justify-center bg-background text-muted-foreground"><div className="h-6 w-6 animate-spin rounded-full border-2 border-primary border-t-transparent" /></div>\n  return (\n    <ActivityCenterProvider>\n      <AccountsProvider>\n        <LaunchLogsProvider>\n          <div className={className ?? "flex h-full flex-col overflow-hidden bg-background text-foreground"}>\n            {!hideTitleBar && <TitleBar />}\n            <div className="flex-1 overflow-hidden">\n              <Launcher onReady={() => {}} initialTab={initialTab} hideSidebar={hideSidebar} />'
      )
      changed = true
    }
  }

  if (changed) {
    writeFileSync(file, text, "utf8")
    rewritten++
  }
  if (/(["'`])@\//.test(text)) leftovers.push(relative(DST, file))
  if (text.includes("\uFFFD")) console.warn(`[warn] повреждённая кодировка: ${relative(DST, file)}`)
}

// Версия лаунчера нужна модулю "@/package.json" (lib/app-meta.ts)
const pkg = JSON.parse(readFileSync(join(SRC, "package.json"), "utf8"))
writeFileSync(join(DST, "package.json"), JSON.stringify({ name: pkg.name, version: pkg.version, homepage: pkg.homepage, build: { productName: "Xneon Launcher" } }, null, 2) + "\n", "utf8")

console.log(`Скопировано файлов: ${walk(DST).length}, переписано импортов: ${rewritten}`)
if (leftovers.length) console.log("Не переписаны:", leftovers.join(", "))
const stray = readdirSync(DST)
console.log("Верхний уровень:", stray.join(", "))

