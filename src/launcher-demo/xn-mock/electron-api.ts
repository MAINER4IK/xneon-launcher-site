/**
 * Заглушка `window.electrobunAPI` для демонстрации лаунчера на сайте.
 *
 * В приложении все данные приходят из main-процесса через preload-мост. Здесь
 * тот же самый контракт реализован в браузере: состояние живёт в памяти,
 * события рассылаются подписчикам, а каталоги модов и скинов ходят в реальные
 * API через прокси сайта (`/api/modrinth`, `/api/cf`, `/api/ftb`, `/api/laby`).
 *
 * UI при этом не меняется вообще: рендерятся настоящие компоненты лаунчера.
 */
import type {
  ModContentType,
  ModCategory,
  ModDetails,
  ModEnvironment,
  ModLoaderFilter,
  ModSearchResponse,
  ModSearchResult,
  ModSort,
  ModVersion,
  MinecraftNewsEntry,
} from "@xnlc/types"

import { LabyCatalog } from "@xn/packages/xnlc-skins/src/laby/catalog"
import { LabyClient } from "@xn/packages/xnlc-skins/src/laby/client"
import { DEMO_SKIN_BASE64 } from "./demo-skins"
import { chooseThemeFile, parseThemeBundle, hydrateThemeAssets, portableThemesJson } from "./theme-import"

import {
  DEMO_ACCOUNTS,
  DEMO_BUILDS,
  DEMO_DEVICE_CODE,
  DEMO_FILE_PATH,
  DEMO_IMPORTABLE_INSTANCES,
  DEMO_JAVA_INSTALLATIONS,
  DEMO_LABY_TAGS,
  DEMO_LOADER_VERSIONS,
  DEMO_LWJGL_VERSIONS,
  DEMO_MC_VERSIONS,
  DEMO_NEWS,
  DEMO_SCREENSHOTS,
  DEMO_SERVER_FILES,
  DEMO_SERVER_LOGS,
  DEMO_SERVER_PLAYERS,
  DEMO_SERVER_PROPERTIES,
  DEMO_SERVERS,
  DEMO_STORAGE_SCAN,
  DEMO_WORLDS,
  DEMO_XN_CONNECT_USAGE,
  demoStats,
} from "./data"
import MR_CATEGORIES_RAW from "./categories-modrinth.json" with { type: "json" }
import CF_CATEGORIES_RAW from "./categories-curseforge.json" with { type: "json" }

const CF_CLASSID_TO_PROJECTTYPE: Record<number, ModContentType> = {
  6: "mod",
  12: "resourcepack",
  17: "world",
  6552: "shader",
  4471: "modpack",
  6945: "datapack",
  5: "plugin" as unknown as ModContentType,
}

let cachedModrinthCategories: ModCategory[] | null = null
async function getModrinthCategories(): Promise<ModCategory[]> {
  if (cachedModrinthCategories) return cachedModrinthCategories
  try {
    const raw = await json<Array<{ name: string; icon?: string; header: string; project_type: string }>>("https://api.modrinth.com/v2/tag/category")
    const list = raw && Array.isArray(raw) && raw.length > 0 ? raw : MR_CATEGORIES_RAW
    const validTypes = new Set(["mod", "modpack", "resourcepack", "shader", "datapack"])
    cachedModrinthCategories = list
      .filter((c) => validTypes.has(c.project_type))
      .map((c) => ({
        name: c.name,
        icon: c.icon ?? "",
        header: c.header,
        projectType: c.project_type as ModContentType,
      }))
    return cachedModrinthCategories
  } catch {
    const validTypes = new Set(["mod", "modpack", "resourcepack", "shader", "datapack"])
    cachedModrinthCategories = (MR_CATEGORIES_RAW as Array<{ name: string; icon?: string; header: string; project_type: string }>)
      .filter((c) => validTypes.has(c.project_type))
      .map((c) => ({
        name: c.name,
        icon: c.icon ?? "",
        header: c.header,
        projectType: c.project_type as ModContentType,
      }))
    return cachedModrinthCategories
  }
}

let cachedCurseforgeCategories: ModCategory[] | null = null
async function getCurseforgeCategories(): Promise<ModCategory[]> {
  if (cachedCurseforgeCategories) return cachedCurseforgeCategories
  try {
    const raw = CF_CATEGORIES_RAW as unknown as Array<{ id: number; name: string; slug: string; classId?: number; parentCategoryId?: number; iconUrl?: string }>
    const filtered = raw.filter((c) => c.classId !== undefined && c.classId !== 0)
    const nameMap = new Map(filtered.map((c) => [String(c.id), c.name]))
    cachedCurseforgeCategories = filtered
      .filter((c) => c.classId !== undefined && CF_CLASSID_TO_PROJECTTYPE[c.classId] != null)
      .map((c) => ({
        name: c.name,
        icon: c.iconUrl ?? "",
        header: (c.parentCategoryId ? nameMap.get(String(c.parentCategoryId)) : undefined) ?? "categories",
        projectType: CF_CLASSID_TO_PROJECTTYPE[c.classId!],
        cfCategoryId: c.id,
        slug: c.slug,
      }))
    return cachedCurseforgeCategories
  } catch {
    return []
  }
}

type Handler = (...args: unknown[]) => void

const CHANNELS = new Map<string, Set<Handler>>()

function emit(channel: string, ...args: unknown[]) {
  CHANNELS.get(channel)?.forEach((handler) => {
    try {
      handler(...args)
    } catch (error) {
      console.warn(`[demo] обработчик ${channel} упал:`, error)
    }
  })
}

/** Подписка в стиле preload: возвращает функцию отписки. */
function on(channel: string) {
  return (callback: Handler) => {
    if (typeof callback !== "function") return () => {}
    let set = CHANNELS.get(channel)
    if (!set) {
      set = new Set()
      CHANNELS.set(channel, set)
    }
    set.add(callback)
    return () => {
      set?.delete(callback)
    }
  }
}

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))

const json = async <T>(url: string): Promise<T | null> => {
  try {
    const response = await fetch(url, { headers: { Accept: "application/json" } })
    if (!response.ok) return null
    return (await response.json()) as T
  } catch {
    return null
  }
}

// ── Состояние «базы» ─────────────────────────────────────────

const state = {
  accounts: DEMO_ACCOUNTS.map((account) => ({ ...account })),
  builds: DEMO_BUILDS.map((build) => ({ ...build })),
  servers: DEMO_SERVERS.map((server) => ({ ...server })),
  serverStates: new Map<string, { status: string; startTime?: number; pid?: number }>([
    ["srv-1", { status: "running", startTime: Date.now() - 5_400_000, pid: 16224 }],
    ["srv-2", { status: "stopped" }],
    ["srv-3", { status: "stopped" }],
    ["srv-4", { status: "stopped" }],
  ]),
  settings: new Map<string, unknown>([
    ["language", "ru"],
    ["minecraftVersion", "1.21.4"],
    ["modLoader", "fabric"],
    ["loaderVersion", "0.16.10"],
    ["memoryMin", "512M"],
    ["memoryMax", "4G"],
    ["javaPath", "C:/Program Files/Eclipse Adoptium/jdk-21.0.7+6/bin/java.exe"],
    ["javaArgs", "-XX:+UseG1GC -XX:+UnlockExperimentalVMOptions"],
    ["theme", "orange"],
    ["closeLauncherOnGameStart", false],
    ["fullscreen", false],
    ["resolution", "1280x720"],
    ["autoUpdate", true],
    ["aiProvider", "xneon"],
    ["aiModel", "xneon-1"],
    ["aiApiKey", ""],
    ["instancesRoot", ""],
    ["xnConnectEnabled", true],
    ["onboardingCompleted", "true"],
  ]),
  serverFiles: new Map<string, import("@xnlc/types").McFsEntry[]>(),
  serverProjects: new Map<string, { name: string; sha1: string; projectId?: string; versionId?: string }[]>(),
  serverLogs: new Map<string, string[]>(),
  buildFiles: new Map<string, Array<{ id: string; slug: string; name: string; description: string; version: string; source: "modrinth"; enabled: boolean; author?: string; projectId?: string; icon_url?: string }>>(),
  logs: [] as string[],
  launchTimer: null as ReturnType<typeof setInterval> | null,
  metricsTimer: null as ReturnType<typeof setInterval> | null,
  cloudConnected: new Set<string>(["yandex-disk"]),
  skinLibrary: [
    { id: "skin-1", accountId: "acc-main", name: "Neon Knight", filePath: "skins/neon-knight.png", variant: "classic", capeId: null, createdAt: new Date(Date.now() - 6 * 86_400_000).toISOString(), sourceId: "laby:demo-1" },
    { id: "skin-2", accountId: "acc-main", name: "Зимний страж", filePath: "skins/winter-guard.png", variant: "slim", capeId: null, createdAt: new Date(Date.now() - 13 * 86_400_000).toISOString(), sourceId: null },
    { id: "skin-3", accountId: "acc-main", name: "Cyber Runner", filePath: "skins/cyber-runner.png", variant: "classic", capeId: null, createdAt: new Date(Date.now() - 21 * 86_400_000).toISOString(), sourceId: "laby:demo-3" },
  ] as import("@xnlc/types").LibrarySkin[],
  skinFiles: new Map<string, string>(),
  accountSkins: new Map<string, string>(),
  trashBuilds: [] as Array<{
    trashName: string
    originalName: string
    trashedAt: number
    icon?: string
    modLoader?: string
    build?: Record<string, unknown>
  }>,
}

const DEFAULT_PROFILE: import("@xnlc/types").McProfile = {
  id: "8f2b1d6c-4a11-4c2e-9f0d-1a2b3c4d5e6f",
  name: "MAINER4IK",
  skins: [
    { id: "skin-active", state: "ACTIVE", url: `data:image/png;base64,${DEMO_SKIN_BASE64.mainer}`, variant: "CLASSIC" },
  ],
  capes: [
    { id: "cape-1", state: "ACTIVE", url: "/demo/cape.png", alias: "Демо-плащ" },
  ],
}

// ── Каталог Laby ─────────────────────────────────────────────
// Доменный класс из @xnlc/skins работает как в приложении; подменяется только
// транспорт: браузер не может ходить в laby.net напрямую (нет CORS-заголовков).

class ProxiedLabyClient extends LabyClient {
  override async json<T>(url: string, signal?: AbortSignal): Promise<T> {
    const target = url.replace("https://laby.net/api/v3", "/api/laby")
    const response = await fetch(target, { headers: { Accept: "application/json" }, signal })
    if (!response.ok) {
      const error = new Error(`Laby ${response.status}`) as Error & { api: unknown; name: string }
      // Повторяем форму ошибки LabyClient, чтобы UI показал своё состояние ошибки
      error.name = "LabyRequestError"
      error.api = {
        code: response.status === 403 ? "forbidden" : `http_${response.status}`,
        message: `Laby ответил кодом ${response.status}`,
        retryable: response.status >= 500,
      }
      throw error
    }
    return (await response.json()) as T
  }
}

let labyCatalog: LabyCatalog | null = null
const getLabyCatalog = () => {
  if (!labyCatalog) labyCatalog = new LabyCatalog({ client: new ProxiedLabyClient(), locale: "ru" })
  return labyCatalog
}

// ── Каталоги модов ───────────────────────────────────────────

const MODRINTH_FACET_TYPE: Record<string, string> = {
  mod: "mod",
  modpack: "modpack",
  resourcepack: "resourcepack",
  shader: "shader",
  datapack: "datapack",
  plugin: "plugin",
  world: "world",
}

const MODRINTH_SORT: Record<string, string> = {
  relevance: "relevance",
  downloads: "downloads",
  follows: "follows",
  newest: "newest",
  updated: "updated",
  featured: "relevance",
  rating: "follows",
}

type ModrinthHit = {
  project_id: string
  slug: string
  title: string
  description: string
  icon_url: string | null
  downloads: number
  categories: string[]
  author: string
  project_type: string
  versions: string[]
  display_categories?: string[]
  date_created: string
  date_modified: string
}

const demoProjects = new Map<string, ModSearchResult>()
const demoDownloads = new Map<string, { projectId: string; versionId: string }>()

function mapModrinthHit(hit: ModrinthHit): ModSearchResult {
  const project: ModSearchResult = {
    id: hit.project_id,
    slug: hit.slug,
    name: hit.title,
    summary: hit.description,
    iconUrl: hit.icon_url ?? "",
    downloadCount: hit.downloads,
    categories: [...(hit.display_categories ?? []), ...(hit.categories ?? [])],
    source: "modrinth",
    author: hit.author,
    projectId: hit.project_id,
    gameVersions: hit.versions,
    dateCreated: hit.date_created,
    dateModified: hit.date_modified,
  }
  demoProjects.set(hit.project_id, project)
  demoProjects.set(hit.slug, project)
  return project
}

async function searchModrinth(
  query: string,
  contentType: ModContentType = "modpack",
  gameVersion?: string,
  modLoader?: ModLoaderFilter,
  sortBy: ModSort = "relevance",
  page = 0,
  categories?: string[],
  environment?: ModEnvironment,
): Promise<ModSearchResponse> {
  const facets: string[][] = [[`project_type:${MODRINTH_FACET_TYPE[contentType] ?? "modpack"}`]]
  if (gameVersion) facets.push([`versions:${gameVersion}`])
  if (modLoader && modLoader !== "vanilla") facets.push([`categories:${modLoader}`])
  if (categories?.length) facets.push(categories.map((category) => `categories:${category}`))
  if (environment) facets.push([`client_side:${environment}`, `server_side:${environment}`])

  const params = new URLSearchParams({
    query: query ?? "",
    limit: "20",
    offset: String(page * 20),
    index: MODRINTH_SORT[sortBy] ?? "relevance",
    facets: JSON.stringify(facets),
  })

  const data = await json<{ hits: ModrinthHit[]; total_hits: number }>(`https://api.modrinth.com/v2/search?${params}`)
  if (!data) return { results: [], totalCount: 0 }
  return { results: (data.hits ?? []).map(mapModrinthHit), totalCount: data.total_hits ?? 0 }
}

async function modrinthVersions(slug: string): Promise<ModVersion[]> {
  const data = await json<
    Array<{
      id: string
      name: string
      version_number: string
      game_versions: string[]
      downloads: number
      files: Array<{ url: string; filename: string; size: number; hashes?: { sha1?: string; sha512?: string }; primary?: boolean }>
      loaders: string[]
      version_type: "release" | "beta" | "alpha"
      changelog?: string
      date_published: string
      dependencies?: Array<{ project_id?: string; version_id?: string; file_name?: string; dependency_type: string }>
    }>
  >(`https://api.modrinth.com/v2/project/${encodeURIComponent(slug)}/version`)

  if (!data) return []
  for (const version of data) for (const file of version.files ?? []) demoDownloads.set(file.url, { projectId: slug, versionId: version.id })
  return data.map((version) => ({
    id: version.id,
    name: version.name,
    versionNumber: version.version_number,
    gameVersion: version.game_versions?.[0] ?? "",
    downloadCount: version.downloads,
    fileName: version.files?.[0]?.filename ?? "",
    fileSize: version.files?.[0]?.size ?? 0,
    downloadUrl: version.files?.[0]?.url,
    versionType: version.version_type,
    loaders: version.loaders,
    changelog: version.changelog,
    datePublished: version.date_published,
    files: (version.files ?? []).map((file) => ({ url: file.url, size: file.size, filename: file.filename, hashes: file.hashes })),
    dependencies: (version.dependencies ?? []).map((dependency) => ({
      projectId: dependency.project_id ?? "",
      versionId: dependency.version_id ?? null,
      fileName: dependency.file_name ?? null,
      dependencyType: (dependency.dependency_type === "required"
        ? "required"
        : dependency.dependency_type === "optional"
          ? "optional"
          : dependency.dependency_type === "incompatible"
            ? "incompatible"
            : "embedded") as "required" | "optional" | "incompatible" | "embedded",
    })),
  }))
}

async function modrinthDetails(slug: string): Promise<ModDetails | null> {
  const project = await json<{
    id: string
    slug: string
    title: string
    description: string
    body: string
    icon_url: string | null
    downloads: number
    categories: string[]
    gallery: Array<{ url: string; title?: string }>
    source_url?: string
    issues_url?: string
    wiki_url?: string
    discord_url?: string
  }>(`https://api.modrinth.com/v2/project/${encodeURIComponent(slug)}`)
  if (!project) return null
  return {
    id: project.id,
    slug: project.slug,
    name: project.title,
    summary: project.description,
    description: project.body ?? project.description,
    body: project.body,
    iconUrl: project.icon_url ?? "",
    downloadCount: project.downloads,
    categories: project.categories ?? [],
    versions: await modrinthVersions(slug),
    gallery: project.gallery ?? [],
    source: "modrinth",
    projectId: project.id,
    links: { websiteUrl: project.source_url, issuesUrl: project.issues_url, wikiUrl: project.wiki_url, discordUrl: project.discord_url },
  }
}

// CurseForge и FTB отдают данные только с сервера — ходим через прокси сайта.

type CfMod = {
  id: number
  name: string
  slug: string
  summary: string
  downloadCount: number
  logo?: { url?: string; thumbnailUrl?: string } | null
  categories?: Array<{ name: string }>
  authors?: Array<{ name: string }>
  dateCreated?: string
  dateModified?: string
  latestFiles?: Array<{ id: number; fileName: string; fileLength: number; downloadUrl?: string | null; gameVersions?: string[]; displayName?: string }>
  links?: { websiteUrl?: string }
}

const CF_CLASS: Record<string, number> = { mod: 6, modpack: 4471, resourcepack: 12, shader: 6552, world: 17, datapack: 6945 }

function mapCfMod(mod: CfMod): ModSearchResult {
  const latest = mod.latestFiles?.[0]
  return {
    id: String(mod.id),
    slug: mod.slug,
    name: mod.name,
    summary: mod.summary,
    iconUrl: mod.logo?.thumbnailUrl ?? mod.logo?.url ?? "",
    downloadCount: mod.downloadCount,
    categories: (mod.categories ?? []).map((category) => category.name),
    source: "curseforge",
    author: mod.authors?.[0]?.name,
    modId: mod.id,
    primaryFileId: latest?.id,
    primaryFileName: latest?.fileName,
    fileSize: latest?.fileLength,
    dateCreated: mod.dateCreated,
    dateModified: mod.dateModified,
  }
}

async function searchCurseforge(
  query: string,
  contentType: ModContentType = "modpack",
  gameVersion?: string,
  modLoader?: string,
  sortBy: ModSort = "relevance",
  page = 0,
  categories?: string[],
): Promise<ModSearchResponse> {
  const classId = CF_CLASS[contentType] ?? 4471
  const params = new URLSearchParams({
    gameId: "432",
    classId: String(classId),
    index: String(page * 20),
    pageSize: "20",
    sortField: sortBy === "downloads" ? "6" : sortBy === "newest" ? "11" : sortBy === "updated" ? "3" : "2",
    sortOrder: "desc",
  })
  if (query) params.set("searchFilter", query)
  if (gameVersion) params.set("gameVersion", gameVersion)
  if (modLoader && modLoader !== "vanilla") params.set("modLoaderType", ({ forge: "1", fabric: "4", quilt: "5", neoforge: "6" } as Record<string, string>)[modLoader] ?? "")
  if (categories?.length) params.set("categoryId", categories.join(","))

  const data = await json<{ data: CfMod[]; pagination?: { totalCount: number } }>(`/api/cf/v1/mods/search?${params}`)
  if (!data) return { results: [], totalCount: 0 }
  return {
    results: (data.data ?? []).map(mapCfMod),
    totalCount: data.pagination?.totalCount ?? data.data?.length ?? 0,
  }
}

async function curseforgeDetails(modId: number): Promise<ModDetails | null> {
  const data = await json<{ data: CfMod }>(`/api/cf/v1/mods/${modId}`)
  if (!data?.data) return null
  const mod = data.data
  const files = await json<{ data: CfMod["latestFiles"] }>(`/api/cf/v1/mods/${modId}/files?pageSize=50`)
  return {
    id: String(mod.id),
    slug: mod.slug,
    name: mod.name,
    summary: mod.summary,
    description: mod.summary,
    body: mod.summary,
    iconUrl: mod.logo?.url ?? "",
    downloadCount: mod.downloadCount,
    categories: (mod.categories ?? []).map((category) => category.name),
    versions: (files?.data ?? mod.latestFiles ?? []).map((file) => ({
      id: String(file.id),
      name: file.displayName ?? file.fileName,
      versionNumber: file.displayName ?? file.fileName,
      gameVersion: file.gameVersions?.[0] ?? "",
      downloadCount: 0,
      fileName: file.fileName,
      fileSize: file.fileLength,
      downloadUrl: file.downloadUrl ?? undefined,
      files: file.downloadUrl ? [{ url: file.downloadUrl, size: file.fileLength, filename: file.fileName }] : [],
    })),
    gallery: [],
    source: "curseforge",
    modId: mod.id,
    projectId: String(mod.id),
    links: { websiteUrl: mod.links?.websiteUrl },
  }
}

const FTB_CATEGORY_HINTS = ["Adventure", "Tech", "Magic", "Questing", "Skyblock", "Expert", "Kitchen Sink", "Sci-Fi"]

type FtbPack = {
  id: number
  name: string
  synopsis: string
  art?: Array<{ url: string; type: string }>
  plays?: number
  tags?: Array<{ name: string }>
  versions?: Array<{ targets?: Array<{ version: string }> }>
}

async function searchFtb(query: string, page = 0): Promise<ModSearchResponse> {
  // Пустой поиск FTB отвергает («Search term too short»), поэтому стартовый
  // каталог — популярные паки, как и в лаунчере. Списки отдают только id,
  // а карточкам нужны манифесты: тянем их параллельно.
  const trimmed = (query ?? "").trim()
  const limit = 20
  const offset = page * limit
  const listing = trimmed
    ? await json<{ packs?: Array<{ id?: string | number }> }>(`/api/ftb/public/modpack/search/${limit}/${offset}?term=${encodeURIComponent(trimmed)}`)
    : await json<{ packs?: Array<string | number> }>(`/api/ftb/public/modpack/popular/installs/${limit}/${offset}`)
  const ids = (listing?.packs ?? [])
    .map((pack) => (typeof pack === "object" && pack !== null ? pack.id : pack))
    .filter((id): id is string | number => id !== undefined && id !== null)
  if (ids.length === 0) return { results: [], totalCount: 0 }

  const manifests = await Promise.all(ids.map((id) => json<FtbPack>(`/api/ftb/public/modpack/${id}`)))
  const packs = manifests.filter((pack): pack is FtbPack => !!pack && typeof pack.id === "number")
  return {
    results: packs.map((pack) => ({
      id: String(pack.id),
      slug: String(pack.id),
      name: pack.name,
      summary: pack.synopsis,
      iconUrl: pack.art?.find((art) => art.type === "square")?.url ?? pack.art?.[0]?.url ?? "",
      downloadCount: pack.plays ?? 0,
      categories: (pack.tags ?? []).map((tag) => tag.name),
      source: "ftb" as const,
      modId: pack.id,
      projectId: String(pack.id),
      gameVersions: pack.versions?.[0]?.targets?.map((target) => target.version) ?? [],
    })),
    totalCount: packs.length,
  }
}

async function ftbDetails(id: number): Promise<ModDetails | null> {
  const pack = await json<{ id: number; name: string; synopsis: string; description?: string; art?: Array<{ url: string; type: string }>; plays?: number; tags?: Array<{ name: string }>; versions?: Array<{ id: number; name: string; targets?: Array<{ version: string; name: string }>; updated?: number }> }>(
    `/api/ftb/public/modpack/${id}`,
  )
  if (!pack) return null
  return {
    id: String(pack.id),
    slug: String(pack.id),
    name: pack.name,
    summary: pack.synopsis,
    description: pack.description ?? pack.synopsis,
    body: pack.description ?? pack.synopsis,
    iconUrl: pack.art?.find((art) => art.type === "square")?.url ?? pack.art?.[0]?.url ?? "",
    downloadCount: pack.plays ?? 0,
    categories: (pack.tags ?? []).map((tag) => tag.name),
    versions: (pack.versions ?? []).map((version) => ({
      id: String(version.id),
      name: version.name,
      versionNumber: version.name,
      gameVersion: version.targets?.[0]?.version ?? "",
      downloadCount: 0,
      fileName: `${pack.name}-${version.name}.zip`,
      fileSize: 0,
    })),
    gallery: (pack.art ?? []).map((art) => ({ url: art.url })),
    source: "ftb",
    modId: pack.id,
    projectId: String(pack.id),
  }
}

// ── Залоги и запуск игры ─────────────────────────────────────

const LAUNCH_LOG_LINES = [
  "[19:40:02] [main/INFO]: Loading Minecraft 1.21.4 with Fabric Loader 0.16.10",
  "[19:40:02] [main/INFO]: Loading 356 mods:",
  "[19:40:02] [main/INFO]:   - Fabric API 0.119.2+1.21.4",
  "[19:40:02] [main/INFO]:   - Sodium 0.6.5+mc1.21.4",
  "[19:40:02] [main/INFO]:   - Iris 1.8.1+mc1.21.4",
  "[19:40:03] [main/INFO]:   - Create 6.0.4+mc1.21.4",
  "[19:40:04] [main/WARN]: Mod 'distanthorizons' suggests Fabric API 0.115.0, found 0.119.2",
  "[19:40:05] [main/INFO]: SpongePowered MIXIN 0.15.2 initialized",
  "[19:40:06] [Worker-1/INFO]: Environment: Production, Auth: 1",
  "[19:40:07] [main/INFO]: XNLC instance created and java runner configured to pipe output",
  "[19:40:08] [main/INFO]: Backend library: LWJGL version 3.3.3+5",
  "[19:40:09] [Render thread/INFO]: OpenGL Vendor: NVIDIA Corporation",
  "[19:40:09] [Render thread/INFO]: OpenGL Renderer: NVIDIA GeForce RTX 4060/PCIe/SSE2",
  "[19:40:09] [Render thread/INFO]: OpenGL Version: 4.6.0 NVIDIA 566.36",
  "[19:40:11] [Render thread/INFO]: Reloading ResourceManager: vanilla, fabric",
  "[19:40:14] [Render thread/WARN]: Missing translation key: item.xneon_core.glow_stone",
  "[19:40:16] [Render thread/INFO]: Sound engine started",
  "[19:40:18] [Render thread/INFO]: Created: 1024x512x4 minecraft:textures/atlas/blocks.png",
  "[19:40:21] [Render thread/INFO]: Narrator library for x64 successfully loaded",
  "[19:40:24] [Render thread/INFO]: Connecting to play.xneon.org, 25565",
  "[19:40:27] [Netty Client IO #0/INFO]: XN Connect: туннель активен, ping 42 ms",
  "[19:40:29] [Render thread/INFO]: Setting user: MAINER4IK",
  "[19:40:31] [Render thread/INFO]: Time elapsed: 12841 ms",
  "[19:40:31] [Render thread/INFO]: Game ready — подключение установлено",
]

function pushLogs(lines: string[], onLine?: (line: string) => void) {
  for (const line of lines) {
    state.logs.push(line)
    emit("minecraft:data", line)
    onLine?.(line)
  }
}

/** Демонстрирует «прошлый сеанс»: логи вкладки «Логи» заполняются сразу. */
function seedPreviousSession() {
  if (state.logs.length > 0) return
  let index = 0
  const timer = setInterval(() => {
    const batch = LAUNCH_LOG_LINES.slice(index, index + 2)
    if (batch.length === 0) {
      clearInterval(timer)
      emit("minecraft:close", { code: 0, crashed: false, stoppedByLauncher: true })
      return
    }
    pushLogs(batch)
    index += 2
  }, 180)
}

function simulateLaunch() {
  state.logs = []
  emit("minecraft:download-status", { type: "version", percent: 12, fileName: "1.21.4.jar", totalFiles: 42, currentFile: 5 })
  let percent = 12
  const downloadTimer = setInterval(() => {
    percent += 9
    if (percent >= 100) {
      clearInterval(downloadTimer)
      emit("minecraft:download-status", { type: "libraries", percent: 100, totalFiles: 42, currentFile: 42 })
      void runGame()
      return
    }
    emit("minecraft:download-status", {
      type: "libraries",
      percent,
      fileName: `libraries/${percent}.jar`,
      downloadedBytes: percent * 1_240_000,
      total: 124_000_000,
      totalFiles: 42,
      currentFile: Math.round((percent / 100) * 42),
    })
  }, 220)
}

async function runGame() {
  emit("minecraft:debug", "Запуск Minecraft 1.21.4 (Fabric 0.16.10)")
  for (let index = 0; index < LAUNCH_LOG_LINES.length; index += 2) {
    await sleep(170)
    const batch = LAUNCH_LOG_LINES.slice(index, index + 2)
    pushLogs(batch)
    const ready = batch.find((line) => line.includes("Game ready"))
    if (ready) {
      emit("minecraft:debug", "Игра запущена")
      break
    }
  }
}

// ── AI диагностика ──────────────────────────────────────────

function generateAiCrashAnalysis(logContent: string): string {
  const lower = logContent.toLowerCase()
  if (lower.includes("outofmemory") || lower.includes("java heap space")) {
    return `### ❌ Обнаружена ошибка: Нехватка памяти (OutOfMemoryError)

**Корень проблемы:** Выделенного объема RAM недостаточно для загрузки текущего набора модов и текстур.

#### 💡 Рекомендации по устранению:
1. Перейдите в **«Настройки сборки»** в Xneon Launcher.
2. В параметрах Java увеличьте объём выделенной памяти до **4–6 ГБ** (параметр \`-Xmx6G\`).
3. При необходимости закройте фоновые ресурсоёмкие приложения.`
  }

  if (lower.includes("classnotfoundexception") || lower.includes("mixin") || lower.includes("incompatible")) {
    return `### ⚠️ Конфликт модификаций (Mixin / Incompatible Class)

**Корень проблемы:** Несовместимость модификаций рендеринга либо отсутствие вспомогательной библиотеки в загрузчике.

#### 💡 Рекомендации по устранению:
1. Убедитесь, что версия **Fabric API** соответствует версии установленного Minecraft.
2. Проверьте совместимость шейдеров и модов оптимизации (Sodium / Iris / Distant Horizons).
3. Попробуйте временно отключить последний добавленный мод для локализации сбоя.`
  }

  return `### 🔍 Диагностический анализ журнала запуска

**Статус:** Сессия активна, критических ошибок и аварийных сбоев (Crash) не обнаружено.

#### ⚠️ Предупреждения в журнале:
- **Мод Distant Horizons:** запрашивает \`Fabric API 0.115.0\`, однако загружена версия \`0.119.2\`. В текущей конфигурации конфликт рендера не зафиксирован, игра работает стабильно.
- **Локализация:** ключ \`item.xneon_core.glow_stone\` отсутствует в языковом пакете (косметическое предупреждение).

#### 💡 Итог и рекомендации:
- Сетевой туннель **XN Connect Relay** работает штатно (пинг 42 ms).
- Выделенная память и графический стек NVIDIA RTX 4060 сконфигурированы корректно. Никаких дополнительных действий не требуется!`
}

function simulateAiStreaming(requestId: string, fullText: string) {
  const tokens = fullText.split(/(\s+)/)
  let index = 0

  const interval = setInterval(() => {
    if (index >= tokens.length) {
      clearInterval(interval)
      emit("ai:stream-done", { requestId, fullText })
      return
    }

    const chunk = tokens.slice(index, index + 2).join("")
    index += 2
    emit("ai:stream-chunk", { requestId, content: chunk })
  }, 25)
}

// ── Сам API ──────────────────────────────────────────────────

// Данные только для браузерного демо: не читают файлы пользователя.
function demoBuildContent(buildId: string) {
  const build = state.builds.find(item => item.id === buildId)
  const make = (names: string[], count: number, type: string) => names.slice(0, Math.min(count, names.length)).map((name, index) => ({
    id: `${type}-${buildId}-${index}`, slug: `${type}-${index + 1}.${type === "mod" ? "jar" : "zip"}`,
    name, description: "Демонстрационный элемент", version: "1.0.0", source: "local" as const, enabled: true,
  }))
  return {
    mods: [...make(["Sodium", "Iris Shaders", "Fabric API", "Create", "JEI", "AppleSkin", "Mod Menu", "Lithium", "FerriteCore", "Enhanced Block Entities", "Distant Horizons", "EMI", "Jade", "Xaero's Minimap"], build?.modsCount ?? 0, "mod"), ...(state.buildFiles.get(buildId) ?? [])],
    resourcepacks: make(["Демо-ресурспак", "Дополнительные текстуры"], build?.resourcepacksCount ?? 0, "resourcepack"),
    shaders: make(["Демо-шейдер", "Дополнительный шейдер"], build?.shadersCount ?? 0, "shader"),
    installedMods: {} as Record<string, string>,
  }
}

function demoServerLogs(id: string): string[] {
  const server = state.servers.find(item => item.id === id)
  if (!server) return []
  const lines = DEMO_SERVER_LOGS.map(line => line.replace("1.21.4", server.gameVersion).replace("*:25565", `*:${server.port}`))
    .filter(line => !line.includes("XN Connect:") || server.relayEnabled)
  if (["paper", "purpur", "spigot"].includes(server.modloader)) {
    const ready = lines.findIndex(line => line.includes("Preparing level"))
    lines.splice(ready, 0, `[19:41:05] [Server thread/INFO]: This server is running ${server.modloader} version ${server.modloaderVersion || server.gameVersion}`)
    for (const file of state.serverFiles.get(`${id}:plugins`) ?? []) lines.splice(ready + 1, 0, `[19:41:06] [Server thread/INFO]: Loading server plugin ${file.name}`)
  }
  return lines
}

function createApi(): Record<string, unknown> {
  const now = Date.now()
  const versionsToEntries = (list: string[]) =>
    list.map((version) => ({
      id: version,
      version,
      stable: version.includes(".") && /^\d+\.\d+(\.\d+)?$/.test(version),
      type: version.includes(".") && /^\d+\.\d+(\.\d+)?$/.test(version) ? "release" : "snapshot",
      releaseTime: new Date(now - 86_400_000).toISOString(),
    }))

  const api: Record<string, unknown> = {
    // ── Окно ──
    minimize: async () => {
      if (typeof window !== "undefined") window.dispatchEvent(new CustomEvent("launcher:minimize"))
    },
    maximize: async () => {
      if (typeof window !== "undefined") window.dispatchEvent(new CustomEvent("launcher:toggle-maximize"))
    },
    close: async () => {
      if (typeof window !== "undefined") window.dispatchEvent(new CustomEvent("launcher:close"))
    },
    openExternal: async (url: string) => {
      window.open(url, "_blank", "noopener,noreferrer")
    },
    openPath: async () => {},
    openLauncherFolder: async () => {},
    getFilePath: async () => DEMO_FILE_PATH,
    getGameDir: async () => `${DEMO_FILE_PATH}/intents/Better MC [Fabric] BMC4`,
    pickFolder: async () => DEMO_FILE_PATH,
    pickJavaFile: async () => DEMO_JAVA_INSTALLATIONS[0].path,
    // В браузере нет системного диалога выбора файла: подставляем путь демо-агента.
    pickAgentJar: async () => `${DEMO_FILE_PATH}/javaagents/agent.jar`,
    setInstancesRoot: async () => true,
    getTotalMemory: async () => 16 * 1024 * 1024 * 1024,
    dbIsFallbackStorage: async () => false,

    // ── Настройки ──
    getSettings: async (keys: string[]) => {
      const values: Record<string, string | undefined> = {}
      for (const key of keys) {
        values[key] = await (api.getSetting as (key: string) => Promise<string | undefined>)(key)
      }
      return values
    },
    getSetting: async (key: string) => {
      if (key === "language" && typeof window !== "undefined") return localStorage.getItem("language") || "ru"
      if (key === "theme" && typeof window !== "undefined") {
        const local = localStorage.getItem("theme")
        if (local) return local
      }
      if (key === "customThemes") {
        const stored = localStorage.getItem("demo-customThemes")
        if (!stored) return undefined
        try {
          const themes = JSON.parse(stored) as any[]
          return JSON.stringify(await Promise.all(themes.map(theme => hydrateThemeAssets(theme).catch(() => theme))))
        } catch { return stored }
      }
      return state.settings.get(key) ?? undefined
    },
    setSetting: async (key: string, value: unknown) => {
      state.settings.set(key, value)
      if (key === "customThemes" && typeof value === "string") {
        try { localStorage.setItem("demo-customThemes", portableThemesJson(JSON.parse(value))) }
        catch { localStorage.setItem("demo-customThemes", value) }
      }
      emit("settings:updated", { key, value })
      if (key === "theme" && typeof window !== "undefined" && typeof value === "string") {
        localStorage.setItem("theme", value)
      }
      return true
    },

    // ── Аккаунты ──
    getAuth: async () => ({ session: DEMO_ACCOUNTS[0], activeAccount: DEMO_ACCOUNTS[0] }),
    setOfflineAuth: async (username: string) => {
      const acc = { id: `acc-offline-${Date.now()}`, type: "offline" as const, username, isActive: true }
      state.accounts.push(acc as any)
      return { session: acc, activeAccount: acc }
    },
    loadAccounts: async () => state.accounts,
    saveAccount: async (account: { id: string }) => {
      const index = state.accounts.findIndex((item) => item.id === account.id)
      if (index >= 0) state.accounts[index] = { ...state.accounts[index], ...account }
      else state.accounts.push({ id: account.id, type: "offline", username: "Player", isActive: true, ...(account as Record<string, unknown>) } as typeof state.accounts[0])
      return true
    },
    removeAccount: async (id: string) => {
      state.accounts = state.accounts.filter((account) => account.id !== id)
      return true
    },
    reorderAccounts: async (ids: string[]) => {
      state.accounts = ids
        .map((id, index) => {
          const account = state.accounts.find((item) => item.id === id)
          return account ? { ...account, sortOrder: index } : null
        })
        .filter(Boolean) as typeof state.accounts
      return true
    },
    startMicrosoftDeviceCode: async () => DEMO_DEVICE_CODE,
    startElyByDeviceCode: async () => ({ ...DEMO_DEVICE_CODE, verificationUri: "https://ely.by/devices", verificationUriComplete: "https://ely.by/devices?code=XN7K-4P2M" }),
    startXnSkinsDeviceCode: async () => ({ ...DEMO_DEVICE_CODE, verificationUri: "https://xnskins.org/device", verificationUriComplete: "https://xnskins.org/device?code=XN7K-4P2M" }),
    pollMicrosoftDeviceCode: async () => ({ status: "pending" as const }),
    pollElyByDeviceCode: async () => ({ status: "pending" as const }),
    pollXnSkinsDeviceCode: async () => ({ status: "pending" as const }),
    loginMicrosoft: async () => DEMO_ACCOUNTS[0],
    loginElyBy: async () => ({ ...DEMO_ACCOUNTS[1] }),
    loginXnSkins: async () => ({ ...DEMO_ACCOUNTS[2] }),
    avatarGetHead: async (options: { username: string; size?: number; type?: string; uuid?: string }) => {
      const account = state.accounts.find(item => item.username.toLowerCase() === options.username.toLowerCase() && (!options.type || item.type === options.type))
      const texture = account && state.accountSkins.get(account.id)
      if (!texture) return { success: false }
      try {
        const image = new Image()
        if (!texture.startsWith("data:")) image.crossOrigin = "anonymous"
        image.src = texture
        await image.decode()
        if (image.width < 48 || image.height < 16) throw new Error("Invalid skin")
        const canvas = document.createElement("canvas")
        canvas.width = canvas.height = Math.max(8, Math.min(options.size ?? 64, 512))
        const ctx = canvas.getContext("2d")
        if (!ctx) throw new Error("Canvas unavailable")
        ctx.imageSmoothingEnabled = false
        ctx.drawImage(image, 8, 8, 8, 8, 0, 0, canvas.width, canvas.height)
        ctx.drawImage(image, 40, 8, 8, 8, 0, 0, canvas.width, canvas.height)
        return { success: true, dataUrl: canvas.toDataURL("image/png") }
      } catch { return { success: false } }
    },
    avatarInvalidateCache: async () => ({ success: true }),

    // ── Сборки ──
    loadBuildsLight: async () => state.builds,
    fetchMissingBuildMods: async () => ({ success: true, downloaded: 0, failed: 0, missing: 0 }),
    getInstancesRoot: async () => `${DEMO_FILE_PATH}/instances`,
    loadBuildContent: async (buildId: string) => demoBuildContent(buildId),
    saveBuilds: async () => true,
    insertBuild: async () => true,
    updateBuildFields: async (buildId: string, fields: Record<string, unknown>) => {
      state.builds = state.builds.map((build) => (build.id === buildId ? { ...build, ...fields } : build)) as typeof state.builds
      return true
    },
    renameBuildIntent: async () => true,
    copyBuild: async () => true,
    deleteBuildIntent: async (buildName: string) => {
      const idx = state.builds.findIndex((b) => b.name === buildName || b.id === buildName)
      if (idx !== -1) {
        const [build] = state.builds.splice(idx, 1)
        const trashName = `${build.name}_${Date.now()}`
        state.trashBuilds.push({
          trashName,
          originalName: build.name,
          trashedAt: Date.now(),
          icon: build.icon,
          modLoader: build.modLoader,
          build: build as unknown as Record<string, unknown>,
        })
      }
      return true
    },
    moveBuildIntentToTrash: async (dirName: string, metadata?: Record<string, unknown>) => {
      const trashName = `${dirName}_${Date.now()}`
      const build = (metadata as any) ?? state.builds.find((b) => b.name === dirName || b.id === dirName)
      state.trashBuilds.push({
        trashName,
        originalName: dirName,
        trashedAt: Date.now(),
        icon: build?.icon,
        modLoader: build?.modLoader,
        build,
      })
      state.builds = state.builds.filter((b) => b.name !== dirName && b.id !== build?.id)
      return { success: true, trashName }
    },
    restoreBuildIntentFromTrash: async (dirName: string, trashName: string) => {
      const itemIndex = state.trashBuilds.findIndex((t) => t.trashName === trashName)
      let restoredBuild: Record<string, unknown> | undefined
      if (itemIndex !== -1) {
        const [item] = state.trashBuilds.splice(itemIndex, 1)
        restoredBuild = item.build
        if (restoredBuild) {
          state.builds.push(restoredBuild as any)
        }
      }
      return { success: true, build: restoredBuild }
    },
    deleteTrashItem: async (trashName: string) => {
      state.trashBuilds = state.trashBuilds.filter((t) => t.trashName !== trashName)
      return { success: true }
    },
    purgeBuildTrash: async () => {
      state.trashBuilds = []
      return { success: true }
    },
    listTrashBuilds: async () => state.trashBuilds,
    getBuildIntentPath: async (name: string) => `${DEMO_FILE_PATH}/intents/${name}`,
    setBuildIntentPath: async () => true,
    scanBuildIntentContent: async (buildName: string) => {
      const build = state.builds.find(item => item.name === buildName)
      if (!build) throw new Error("Демо-сборка не найдена")
      return demoBuildContent(build.id)
    },
    getContentUpdatesCounts: async () => ({}) as Record<string, number>,
    getContentUpdatesCache: async () => [],
    checkBuildContentUpdates: async (buildId: string) => ({ buildId, channel: "release" as const, checkedAt: Date.now(), updates: [] }),
    dismissContentUpdate: async () => true,
    exportBuildZip: async () => ({ success: true, path: `${DEMO_FILE_PATH}/exports/build.zip` }),
    exportBuildModlist: async () => ({ success: true, path: `${DEMO_FILE_PATH}/exports/modlist.html` }),
    pruneLoaderProfiles: async () => ({ removed: 0 }),
    checkBuildLoaderRequirements: async () => ({ ok: true, issues: [] }),

    // ── Контент сборки ──
    setContentEnabled: async () => true,
    deleteContentFromIntent: async () => true,
    saveContentToIntent: async () => DEMO_FILE_PATH,
    saveModToIntent: async (buildName: string, url: string, fileName: string) => {
      const build = state.builds.find(item => item.name === buildName || item.id === buildName)
      const download = demoDownloads.get(url)
      const project = download && demoProjects.get(download.projectId)
      if (build && project) {
        const files = state.buildFiles.get(build.id) ?? []
        state.buildFiles.set(build.id, [...files.filter(item => item.slug !== fileName), { id: project.id, slug: fileName, name: project.name, description: project.summary, version: "latest", source: "modrinth", enabled: true, author: project.author, projectId: project.projectId, icon_url: project.iconUrl }])
      }
      return { success: true, path: `${DEMO_FILE_PATH}/${fileName}` }
    },
    saveLocalModToIntent: async () => ({ success: true, path: DEMO_FILE_PATH }),
    saveLocalContentToIntent: async () => ({ success: true, path: DEMO_FILE_PATH }),
    readLocalContentMetadata: async () => null,
    // Системный диалог выбора JAR в браузере недоступен: возвращаем демо-файл,
    // чтобы панель «Свой client.jar и jar-моды» была видна в работе.
    pickBuildJar: async (_buildId: string, kind: "client" | "mod") => {
      if (kind === "client") return { success: true, files: [{ file: "client.jar", name: "client.jar" }] }
      const name = `example-jarmod-${Date.now().toString(36)}.jar`
      return { success: true, files: [{ file: `jarmods/${name}`, name }] }
    },
    deleteBuildJarFile: async () => true,
    readLocalFile: async (filePath: string) => {
      // Если файл был сохранён динамически (из Laby или локального файла)
      if (state.skinFiles.has(filePath)) {
        return state.skinFiles.get(filePath) ?? null
      }
      for (const [key, val] of state.skinFiles.entries()) {
        if (filePath.endsWith(key) || key.endsWith(filePath)) return val
      }
      if (filePath.includes("neon-knight") || filePath.includes("skin-1")) return DEMO_SKIN_BASE64.mainer
      if (filePath.includes("winter-guard") || filePath.includes("skin-2")) return DEMO_SKIN_BASE64.steve
      if (filePath.includes("cyber-runner") || filePath.includes("skin-3")) return DEMO_SKIN_BASE64.alex
      return DEMO_SKIN_BASE64.mainer
    },
    classifyDropPaths: async (paths: string[]) => ({ accepted: paths.map((path) => ({ path, name: path.split(/[\\/]/).pop() ?? path, isDirectory: false })), rejected: [] }),
    openAndImportModpack: async () => null,
    modsInspectJarDependencies: async (url: string) => ({ modId: null, dependencies: [], declared: [] }),
    modsResolveDependencies: async () => [],

    // ── Версии игры и загрузчики ──
    getMinecraftVersions: async () => {
      const data = await getLiveVersions()
      if (data?.minecraftVersions?.length) {
        return data.minecraftVersions
      }
      return versionsToEntries(DEMO_MC_VERSIONS)
    },
    getLatestRelease: async () => {
      const data = await getLiveVersions()
      return data?.latestRelease || DEMO_MC_VERSIONS[0]
    },
    // Подмена LWJGL 3: каталог компонента `org.lwjgl3` через прокси сайта.
    getLwjgl3Versions: async (mcVersion: string) => {
      try {
        const res = await fetch(`/api/mc/loaders?loader=lwjgl&mcVersion=${encodeURIComponent(mcVersion)}`)
        if (res.ok) {
          const data = await res.json() as { versions?: Array<{ version: string; stable?: boolean }>; recommended?: string | null }
          if (data.versions?.length) {
            return data.versions.map(v => ({ version: v.version, type: v.stable ? "release" : "snapshot", recommended: v.version === data.recommended }))
          }
        }
      } catch (e) {
        console.warn("Failed to fetch LWJGL versions, using fallback", e)
      }
      return DEMO_LWJGL_VERSIONS
    },
    getFabricVersions: async (mcVersion: string) => {
      const live = await getLiveLoaders("fabric", mcVersion)
      if (live?.versions?.length) return live.versions
      return DEMO_LOADER_VERSIONS.fabric.map(v => ({ version: v, stable: true }))
    },
    getFabricSupported: async () => {
      const data = await getLiveVersions()
      if (data?.loaders?.fabric?.length) return data.loaders.fabric
      return DEMO_MC_VERSIONS
    },
    getForgeVersions: async (mcVersion: string) => {
      const live = await getLiveLoaders("forge", mcVersion)
      if (live?.versions?.length) return live.versions
      return DEMO_LOADER_VERSIONS.forge.map(v => ({ version: v, stable: true }))
    },
    getForgeSupported: async () => {
      const data = await getLiveVersions()
      if (data?.loaders?.forge?.length) return data.loaders.forge
      return DEMO_MC_VERSIONS
    },
    getForgeRecommended: async (mcVersion: string) => {
      const live = await getLiveLoaders("forge", mcVersion)
      return live?.recommended || DEMO_LOADER_VERSIONS.forge[0]
    },
    getNeoForgeVersions: async (mcVersion: string) => {
      const live = await getLiveLoaders("neoforge", mcVersion)
      if (live?.versions?.length) return live.versions
      return DEMO_LOADER_VERSIONS.neoforge.map(v => ({ version: v, stable: true }))
    },
    getNeoForgeSupported: async () => {
      const data = await getLiveVersions()
      if (data?.loaders?.neoforge?.length) return data.loaders.neoforge
      return DEMO_MC_VERSIONS
    },
    getNeoForgeRecommended: async (mcVersion: string) => {
      const live = await getLiveLoaders("neoforge", mcVersion)
      return live?.recommended || DEMO_LOADER_VERSIONS.neoforge[0]
    },
    getQuiltVersions: async (mcVersion: string) => {
      const live = await getLiveLoaders("quilt", mcVersion)
      if (live?.versions?.length) return live.versions
      return DEMO_LOADER_VERSIONS.quilt.map(v => ({ version: v, stable: true }))
    },
    getQuiltSupported: async () => {
      const data = await getLiveVersions()
      if (data?.loaders?.quilt?.length) return data.loaders.quilt
      return DEMO_MC_VERSIONS
    },
    getLiteLoaderVersions: async (mcVersion: string) => {
      const live = await getLiveLoaders("liteloader", mcVersion)
      if (live?.versions?.length) return live.versions
      return [{ version: "1.12.2-SNAPSHOT", stable: true }]
    },
    getLiteLoaderSupported: async () => {
      const data = await getLiveVersions()
      if (data?.loaders?.liteloader?.length) return data.loaders.liteloader
      return ["1.12.2", "1.12.1", "1.12", "1.11.2", "1.11", "1.10.2", "1.10", "1.9.4", "1.9", "1.8.9", "1.8", "1.7.10", "1.7.2", "1.6.4", "1.6.2"]
    },
    getLiteLoaderRecommended: async (mcVersion: string) => {
      const live = await getLiveLoaders("liteloader", mcVersion)
      return live?.recommended || "1.12.2-SNAPSHOT"
    },
    getCustomVersions: async () => [],
    getOptifineVersions: async () => [{ filename: "HD U I6", isPreview: false }, { filename: "HD U I5", isPreview: false }],
    getOptifineSupported: async () => DEMO_MC_VERSIONS,
    getOptifineRecommended: async () => "HD U I6",
    getPaperVersions: async () => [
      { value: "1.21.4-232", label: "1.21.4 #232", stable: true, recommended: true },
      { value: "1.21.1-133", label: "1.21.1 #133", stable: true, recommended: false },
    ],
    getPaperSupported: async () => {
      const data = await getLiveVersions()
      if (data?.loaders?.paper?.length) return data.loaders.paper
      return DEMO_MC_VERSIONS
    },
    getPurpurVersions: async () => [
      { value: "1.20.6-2215", label: "1.20.6 #2215", stable: true, recommended: true },
      { value: "1.20.4-2123", label: "1.20.4 #2123", stable: true, recommended: false },
    ],
    getPurpurSupported: async () => {
      const data = await getLiveVersions()
      if (data?.loaders?.purpur?.length) return data.loaders.purpur
      return DEMO_MC_VERSIONS
    },
    getSpongeVersions: async () => [
      { value: "1.21.4-15.0.0", label: "1.21.4-15.0.0", stable: true, recommended: true },
    ],
    getSpongeSupported: async () => DEMO_MC_VERSIONS,
    getFoliaVersions: async () => [
      { value: "1.21.4-14", label: "1.21.4 #14", stable: true, recommended: true },
    ],
    getFoliaSupported: async () => DEMO_MC_VERSIONS,
    getVelocityVersions: async () => [
      { value: "3.4.0-SNAPSHOT-457", label: "3.4.0-SNAPSHOT #457", stable: true, recommended: true },
    ],
    getVelocitySupported: async () => ["3.4.0-SNAPSHOT-457"],
    getWaterfallVersions: async () => [
      { value: "1.21-542", label: "1.21 #542", stable: true, recommended: true },
    ],
    getWaterfallSupported: async () => ["1.21-542"],

    // ── Новости ──
    fetchMinecraftNews: async () => {
      const data = await json<{ entries: MinecraftNewsEntry[] }>("/api/news")
      return data?.entries?.length ? data.entries : DEMO_NEWS
    },

    // ── Миры и скриншоты ──
    listWorlds: async () => DEMO_WORLDS,
    renameWorld: async () => true,
    deleteWorld: async () => true,
    copyWorld: async () => true,
    resetWorldIcon: async () => true,
    setWorldIcon: async () => true,
    listWorldDatapacks: async (_buildName: string, folder: string) => {
      const world = DEMO_WORLDS.find(item => item.folder === folder)
      if (!world?.datapackCount) return []
      return [{ name: "demo-datapack.zip", sizeBytes: 24576, lastModified: world.lastModified, path: `saves/${folder}/datapacks/demo-datapack.zip` }]
    },
    deleteWorldDatapack: async () => true,
    installDatapackLocal: async () => true,
    installDatapackRemote: async () => true,
    importWorldRemote: async () => true,
    importWorldZip: async () => true,
    listScreenshots: async () => DEMO_SCREENSHOTS,
    getScreenshot: async () => null,
    renameScreenshot: async () => true,
    deleteScreenshot: async () => true,
    quickPlayList: async () => [
      { type: "multiplayer" as const, label: "play.xneon.org", address: "play.xneon.org", lastPlayed: Date.now() - 3_600_000 },
      { type: "singleplayer" as const, label: "Новый мир", address: "saves/Новый мир", lastPlayed: Date.now() - 7_200_000 },
      { type: "multiplayer" as const, label: "mc.hypixel.net", address: "mc.hypixel.net", lastPlayed: Date.now() - 172_800_000 },
    ],

    // ── Запуск игры ──
    launchMinecraft: async () => {
      simulateLaunch()
      return { success: true }
    },
    stopMinecraft: async () => {
      emit("minecraft:close", { code: 0, crashed: false, stoppedByLauncher: true })
      return true
    },
    isMinecraftRunning: async () => false,
    restore: async () => {},
    writeServersDat: async () => true,
    listServers: async () => [
      { name: "Hypixel Network", ip: "mc.hypixel.net" },
      { name: "Xneon Network", ip: "play.xneon.org" },
      { name: "Local Friend Server", ip: "192.168.1.42:25565" },
    ],
    pingServer: async (address: string) => {
      const lower = address.toLowerCase()
      if (lower.includes("hypixel.net")) {
        return {
          online: true,
          ip: "mc.hypixel.net",
          port: 25565,
          players_online: 38412,
          players_max: 100000,
          version: "Requires 1.8 - 1.21.x",
          motd_clean: "                HYPIXEL NETWORK [1.8-1.21]\n      SUMMER SALE - UP TO 85% OFF - HYPIXEL.NET",
          motd_raw: "§a               §b§lHYPIXEL NETWORK §7[1.8-1.21]\n      §e§lSUMMER SALE §6- §eUP TO 85% OFF §6- §b§nHYPIXEL.NET§r",
          latency_ms: 32,
          icon: "/servers/hypixel.jpg",
        }
      }
      if (lower.includes("xneon.org")) {
        return {
          online: true,
          ip: "play.xneon.org",
          port: 25565,
          players_online: 142,
          players_max: 500,
          version: "Paper 1.21.4",
          motd_clean: "                ✦ XNEON OFFICIAL SERVER ✦\n      Vanilla Survival • No Dupe • XN Connect Tunnel",
          motd_raw: "§6                ✦ §e§lXNEON OFFICIAL SERVER §6✦\n      §aVanilla Survival §7• §bNo Dupe §7• §dXN Connect Tunnel",
          latency_ms: 18,
          icon: "/servers/xneon.png",
        }
      }
      return {
        online: true,
        ip: address,
        port: 25565,
        players_online: 4,
        players_max: 20,
        version: "1.21.4",
        motd_clean: `Xneon Server [${address}]`,
        motd_raw: `§aXneon Server §7[${address}]`,
        latency_ms: 24,
      }
    },
    quickPlayClear: async () => {},
    quickPlayRemove: async () => {},

    // ── Статистика ──
    getStatsOverview: async (range: { from: number; to: number }) => demoStats(range ?? { from: Date.now() - 30 * 86_400_000, to: Date.now() }),

    // ── Хранилище ──
    scanStorage: async () => ({ ...DEMO_STORAGE_SCAN, scannedAt: Date.now() }),
    cleanStorage: async () => ({ success: true, freedBytes: 428_000_000 }),
    detectJavaInstallations: async () => DEMO_JAVA_INSTALLATIONS,

    // ── Серверы Minecraft ──
    mcServerList: async () => state.servers,
    mcServerListTrash: async () => [],
    mcServerGet: async (id: string) => state.servers.find((server) => server.id === id) ?? null,
    mcServerStatus: async (id: string) => state.serverStates.get(id) ?? { status: "stopped" as const },
    mcServerCreate: async (data: Record<string, unknown>) => {
      const server = {
        id: `srv-${state.servers.length + 1}`,
        name: String(data.name ?? "Новый сервер"),
        gameVersion: String(data.gameVersion ?? DEMO_MC_VERSIONS[0]),
        modloader: String(data.modloader ?? "paper"),
        modloaderVersion: String(data.modloaderVersion ?? ""),
        port: Number(data.port ?? 25565),
        xmx: Number(data.xmx ?? 4096),
        xms: Number(data.xms ?? 1024),
        extraJavaArgs: "",
        autoRestart: false,
        icon: String(data.icon ?? "./launcher-icons/xneon_logo_04.svg"),
        relayEnabled: Boolean(data.relayEnabled ?? false),
        onlineMode: Boolean(data.onlineMode ?? false),
        maxPlayers: Number(data.maxPlayers ?? 10),
        createdAt: new Date().toISOString(),
        source: "local" as const,
      }
      state.servers.unshift(server)
      state.serverStates.set(server.id, { status: "stopped" })
      return server
    },
    mcServerUpdate: async (id: string, update: Record<string, unknown>) => {
      state.servers = state.servers.map((server) => (server.id === id ? { ...server, ...update } : server)) as typeof state.servers
      return true
    },
    mcServerDelete: async (id: string) => {
      state.servers = state.servers.filter((server) => server.id !== id)
      return true
    },
    mcServerRestore: async () => true,
    mcServerDuplicate: async (id: string) => state.servers.find((server) => server.id === id) ?? null,
    mcServerPermanentDelete: async () => true,
    mcServerPurgeTrash: async () => true,
    mcServerExportZip: async () => ({ success: true, path: `${DEMO_FILE_PATH}/exports/server.zip` }),
    mcServerOpenFolder: async () => {},
    mcServerKill: async (id: string) => {
      state.serverStates.set(id, { status: "stopped" })
      emit("mc-server:state", { id, state: { status: "stopped" } })
      return true
    },
    mcServerStart: async (id: string) => {
      state.serverStates.set(id, { status: "starting", startTime: Date.now() })
      emit("mc-server:state", { id, state: { status: "starting", startTime: Date.now() } })
      setTimeout(() => {
        state.serverStates.set(id, { status: "running", startTime: Date.now(), pid: 16224 })
        emit("mc-server:state", { id, state: { status: "running", startTime: Date.now(), pid: 16224 } })
        const lines = demoServerLogs(id)
        state.serverLogs.set(id, lines)
        lines.forEach((line, index) => setTimeout(() => emit("mc-server:log", { id, line }), index * 120))
      }, 1_200)
      return true
    },
    mcServerStop: async (id: string) => {
      state.serverStates.set(id, { status: "stopping" })
      emit("mc-server:state", { id, state: { status: "stopping" } })
      setTimeout(() => {
        state.serverStates.set(id, { status: "stopped" })
        emit("mc-server:state", { id, state: { status: "stopped" } })
      }, 900)
      return true
    },
    mcServerMetricsSubscribe: async (id: string) => {
      if (state.metricsTimer) clearInterval(state.metricsTimer)
      let tick = 0
      state.metricsTimer = setInterval(() => {
        tick += 1
        emit("mc-server:metrics", {
          id,
          metrics: {
            cpuPercent: Math.round(18 + Math.abs(Math.sin(tick / 3)) * 34),
            memoryMb: Math.round(2_048 + Math.abs(Math.cos(tick / 4)) * 1_280),
            uptimeSeconds: 5_400 + tick * 2,
          },
        })
      }, 1_000)
      return true
    },
    mcServerMetricsUnsubscribe: async () => {
      if (state.metricsTimer) clearInterval(state.metricsTimer)
      state.metricsTimer = null
      return true
    },
    mcServerLogs: async (id: string) => [...(state.serverLogs.get(id) ?? demoServerLogs(id))],
    mcServerSendCommand: async (id: string, command: string) => {
      const value = command.trim().replace(/^\//, "")
      const now = new Date().toTimeString().slice(0, 8)
      const response = value === "list" ? "There are 0 of a max of 10 players online:" : value === "help" ? "For a list of commands, type help <page>" : `Unknown or incomplete command: ${value}`
      const line = `[${now}] [Server thread/INFO]: ${response}`
      state.serverLogs.set(id, [...(state.serverLogs.get(id) ?? demoServerLogs(id)), line])
      emit("mc-server:log", { id, line })
      return true
    },
    mcServerReadProperties: async () => DEMO_SERVER_PROPERTIES,
    mcServerWriteProperties: async () => true,
    mcServerCheckEula: async () => true,
    mcServerAcceptEula: async () => true,
    mcServerInstallState: async () => ({ installing: false }),
    mcServerInstallPack: async () => true,
    mcServerResolveInstalled: async (id: string, dir: string) => state.serverProjects.get(`${id}:${dir}`) ?? [],
    mcServerAnalyzeJar: async () => ({ type: "paper", version: "1.21.4" }),
    mcServerGetAddresses: async (id: string) => {
      const server = state.servers.find((s) => s.id === id)
      const port = server?.port ?? 25565
      const ipPresets: Record<string, string> = {
        "srv-1": "57.131.153.86",
        "srv-2": "178.62.204.19",
        "srv-3": "95.217.163.42",
        "srv-4": "185.193.127.64",
      }
      let publicIp = ipPresets[id]
      if (!publicIp) {
        let hash = 0
        for (let i = 0; i < (id || "default").length; i++) hash = ((hash << 5) - hash) + (id || "default").charCodeAt(i)
        hash = Math.abs(hash)
        const prefixes = [57, 178, 95, 185, 134, 151, 45, 194, 212, 89]
        const o1 = prefixes[hash % prefixes.length]
        const o2 = 100 + (Math.floor(hash / 10) % 150)
        const o3 = 10 + (Math.floor(hash / 100) % 240)
        const o4 = 10 + (Math.floor(hash / 1000) % 240)
        publicIp = `${o1}.${o2}.${o3}.${o4}`
      }
      return {
        local: `192.168.1.42:${port}`,
        public: `${publicIp}:${port}`,
        custom: `connect.xneon.org:${port}`,
        relay: `connect.xneon.org:${port}`,
      }
    },
    mcServerFsList: async (id: string, dir: string) => !dir || dir === "." || dir === "/" ? DEMO_SERVER_FILES : state.serverFiles.get(`${id}:${dir.replace(/\\/g, "/").replace(/^\/+|\/+$/g, "")}`) ?? [],
    mcServerFsRead: async () => DEMO_SERVER_PROPERTIES,
    mcServerFsWrite: async () => true,
    mcServerFsDelete: async (id: string, path: string) => {
      const normalized = path.replace(/\\/g, "/")
      const split = normalized.lastIndexOf("/")
      const key = `${id}:${normalized.slice(0, split)}`
      const name = normalized.slice(split + 1)
      state.serverFiles.set(key, (state.serverFiles.get(key) ?? []).filter(file => file.name !== name))
      state.serverProjects.set(key, (state.serverProjects.get(key) ?? []).filter(file => file.name !== name))
    },
    mcServerFsMkdir: async () => true,
    mcServerFsRename: async () => true,
    mcServerFsDownload: async (id: string, dir: string, url: string, fileName: string) => {
      const key = `${id}:${dir.replace(/\\/g, "/").replace(/^\/+|\/+$/g, "")}`
      const entries = state.serverFiles.get(key) ?? []
      state.serverFiles.set(key, [...entries.filter(file => file.name !== fileName), { name: fileName, isDir: false, size: 0, lastModified: Date.now() }])
      const download = demoDownloads.get(url)
      if (download) {
        const project = demoProjects.get(download.projectId)
        const resolved = state.serverProjects.get(key) ?? []
        state.serverProjects.set(key, [...resolved.filter(file => file.name !== fileName), { name: fileName, sha1: "", projectId: project?.projectId ?? download.projectId, versionId: download.versionId }])
      }
      return { success: true, filePath: `${dir}/${fileName}` }
    },
    mcServerGetWhitelist: async () => [
      { uuid: "8f2b1d6c-4a11-4c2e-9f0d-1a2b3c4d5e6f", name: "MAINER4IK" },
    ],
    mcServerAddWhitelist: async () => {},
    mcServerRemoveWhitelist: async () => {},
    mcServerGetOps: async () => [
      { uuid: "8f2b1d6c-4a11-4c2e-9f0d-1a2b3c4d5e6f", name: "MAINER4IK", level: 4, bypassesPlayerLimit: true },
    ],
    mcServerAddOp: async () => {},
    mcServerRemoveOp: async () => {},
    mcServerGetBanned: async () => [],
    mcServerBanPlayer: async () => {},
    mcServerUnbanPlayer: async () => {},
    mcServerGetBannedIps: async () => [],
    mcServerBanIp: async () => {},
    mcServerUnbanIp: async () => {},

    // ── XN Connect ──
    xnConnectStatus: async () => ({ status: "stopped" as const }),
    xnConnectStart: async () => ({ status: "running" as const, publicAddress: "connect.xneon.org:25565", tunnelId: "tunnel-demo" }),
    xnConnectStop: async () => ({ status: "stopped" as const }),
    xnConnectAuthorize: async () => ({ status: "auth_required" as const, authUrl: "https://xneon.org/connect/authorize" }),
    xnConnectUsage: async () => DEMO_XN_CONNECT_USAGE,

    // ── Облачные хранилища ──
    cloudListProviders: async () => [
      { id: "yandex-disk", name: "Яндекс.Диск" },
      { id: "google-drive", name: "Google Drive" },
      { id: "dropbox", name: "Dropbox" },
      { id: "onedrive", name: "OneDrive" },
      { id: "webdav", name: "WebDAV" },
      { id: "s3", name: "Amazon S3" },
    ],
    cloudIsConnected: async (providerId: string) => state.cloudConnected.has(providerId),
    cloudConnect: async (providerId: string) => {
      state.cloudConnected.add(providerId)
      return { success: true }
    },
    cloudDisconnect: async (providerId: string) => {
      state.cloudConnected.delete(providerId)
      return { success: true }
    },
    cloudGetQuota: async () => ({
      used: 14_850_000_000,
      total: 50_000_000_000,
      usedFormatted: "14.85 ГБ",
      totalFormatted: "50.0 ГБ",
      percentage: 29.7,
    }),
    cloudListFiles: async (_providerId: string, path?: string) => {
      if (!path || path === "") {
        return {
          success: true,
          files: [
            { id: "f-builds", name: "builds", path: "builds", size: 0, isDir: true, modifiedAt: new Date(Date.now() - 3600_000).toISOString() },
            { id: "f-servers", name: "servers", path: "servers", size: 0, isDir: true, modifiedAt: new Date(Date.now() - 7200_000).toISOString() },
            { id: "f-accounts", name: "accounts", path: "accounts", size: 0, isDir: true, modifiedAt: new Date(Date.now() - 86400_000).toISOString() },
          ],
        }
      }
      if (path === "builds" || path.startsWith("builds")) {
        return {
          success: true,
          files: [
            { id: "f-b1", name: "Better MC [Fabric] BMC4.zip", path: "builds/Better MC [Fabric] BMC4.zip", size: 486_539_264, isDir: false, category: "builds", modifiedAt: new Date(Date.now() - 3600_000).toISOString() },
            { id: "f-b2", name: "Create: Above and Beyond.zip", path: "builds/Create: Above and Beyond.zip", size: 284_200_000, isDir: false, category: "builds", modifiedAt: new Date(Date.now() - 86400_000).toISOString() },
            { id: "f-b3", name: "All the Mods 10.zip", path: "builds/All the Mods 10.zip", size: 512_000_000, isDir: false, category: "builds", modifiedAt: new Date(Date.now() - 172800_000).toISOString() },
          ],
        }
      }
      if (path === "servers" || path.startsWith("servers")) {
        return {
          success: true,
          files: [
            { id: "f-s1", name: "Друзья — выживание.zip", path: "servers/Друзья — выживание.zip", size: 312_000_000, isDir: false, category: "servers", modifiedAt: new Date(Date.now() - 7200_000).toISOString() },
            { id: "f-s2", name: "Fabric SMP.zip", path: "servers/Fabric SMP.zip", size: 220_000_000, isDir: false, category: "servers", modifiedAt: new Date(Date.now() - 90000_000).toISOString() },
          ],
        }
      }
      if (path === "accounts" || path.startsWith("accounts")) {
        return {
          success: true,
          files: [
            { id: "f-a1", name: "MAINER4IK.json", path: "accounts/MAINER4IK.json", size: 1024, isDir: false, category: "accounts", modifiedAt: new Date(Date.now() - 86400_000).toISOString() },
          ],
        }
      }
      return { success: true, files: [] }
    },
    cloudDownloadAndImport: async (_providerId: string, _path: string, type: string) => {
      if (type === "account") {
        return { success: true, account: DEMO_ACCOUNTS[0] }
      }
      return { success: true }
    },
    cloudUploadBuild: async () => ({ success: true }),
    cloudUploadServer: async () => ({ success: true }),
    cloudUploadAccount: async () => ({ success: true, id: "acc-main", name: "MAINER4IK" }),
    cloudDownloadFile: async () => ({ success: true, localPath: `${DEMO_FILE_PATH}/cloud-download.zip` }),
    cloudDeleteFile: async () => ({ success: true }),

    // ── Импорт сборок ──
    discoverImportableInstances: async () => DEMO_IMPORTABLE_INSTANCES.filter(item => item.source !== "astralrinth"),
    discoverFromPath: async () => DEMO_IMPORTABLE_INSTANCES,
    importGdLauncherInstances: async (ids: string[]) => ({ success: true, imported: ids.length }),
    importLauncherInstances: async (ids: string[]) => ({ imported: ids.length, failed: 0 }),
    importModrinthModpack: async () => ({ success: true }),
    importCurseforgeModpack: async () => ({ success: true }),
    importFtbModpack: async () => ({ success: true }),
    cancelImportModpack: async () => true,

    // ── Каталоги модов ──
    modsModrinthSearch: searchModrinth,
    modsModrinthDetails: modrinthDetails,
    modsModrinthVersions: modrinthVersions,
    modsModrinthCategories: getModrinthCategories,
    modsCurseforgeSearch: searchCurseforge,
    modsCurseforgeDetails: curseforgeDetails,
    modsCurseforgeCategories: getCurseforgeCategories,
    modsCurseforgeChangelog: async () => "",
    modsCurseforgeDownloadUrl: async () => null,
    modsFtbSearch: searchFtb,
    modsFtbDetails: ftbDetails,
    modsFtbChangelog: async () => "",
    modsFtbCatalogFacets: async () => ({
      categories: FTB_CATEGORY_HINTS,
      gameVersions: DEMO_MC_VERSIONS,
      loaders: ["forge", "fabric", "neoforge"],
    }),

    // ── Скины ──
    labyCatalog: async (page: number, size?: number, order?: never, tags?: string[] | null, query?: string | null) =>
      getLabyCatalog().page({ page, size, order, tags, query }),
    labyTags: async (locale?: string) => {
      try {
        const res = await getLabyCatalog().tags(locale)
        return Array.isArray(res) && res.length > 0 ? res : DEMO_LABY_TAGS
      } catch {
        return DEMO_LABY_TAGS
      }
    },
    labySimilar: async (hash: string, tags?: string[], slim?: boolean) => {
      try {
        return await getLabyCatalog().similar({ hash, tags: tags ?? [], slim: Boolean(slim) })
      } catch {
        return []
      }
    },
    labyPlayer: async (username: string) => {
      try {
        return await getLabyCatalog().player(username)
      } catch {
        return null
      }
    },
    labyApply: async (hash: string, accountId?: string, name?: string, slim?: boolean) => {
      const id = `skin-laby-${hash.slice(0, 8)}`
      const filePath = `skins/${id}.png`
      try {
        const resp = await fetch(`https://texture.laby.net/${hash}.png`)
        if (resp.ok) {
          const buf = await resp.arrayBuffer()
          const b64 = Buffer.from(buf).toString("base64")
          state.skinFiles.set(filePath, b64)
          state.skinFiles.set(id, b64)
        }
      } catch (e) {
        console.warn("[Mock] Failed to fetch laby texture for apply:", e)
      }
      const skinData = state.skinFiles.get(filePath)
      if (skinData) state.accountSkins.set(accountId ?? "acc-main", `data:image/png;base64,${skinData}`)
      const existing = state.skinLibrary.find(s => s.sourceId === `laby:${hash}`)
      if (existing) {
        DEFAULT_PROFILE.skins = [{ id: "skin-active", state: "ACTIVE", url: `https://texture.laby.net/${hash}.png`, variant: slim ? "SLIM" : "CLASSIC" }]
        return { saved: true, librarySkinId: existing.id, applied: true }
      }
      state.skinLibrary.unshift({
        id,
        accountId: accountId ?? "acc-main",
        name: name || `Laby #${hash.slice(0, 6)}`,
        filePath,
        variant: slim ? "slim" : "classic",
        capeId: null,
        createdAt: new Date().toISOString(),
        sourceId: `laby:${hash}`,
      })
      DEFAULT_PROFILE.skins = [{ id: "skin-active", state: "ACTIVE", url: `https://texture.laby.net/${hash}.png`, variant: slim ? "SLIM" : "CLASSIC" }]
      return { saved: true, librarySkinId: id, applied: true }
    },
    labySaveToLibrary: async (hash: string, accountId?: string, name?: string, slim?: boolean) => {
      const id = `skin-laby-${hash.slice(0, 8)}`
      const filePath = `skins/${id}.png`
      try {
        const resp = await fetch(`https://texture.laby.net/${hash}.png`)
        if (resp.ok) {
          const buf = await resp.arrayBuffer()
          const b64 = Buffer.from(buf).toString("base64")
          state.skinFiles.set(filePath, b64)
          state.skinFiles.set(id, b64)
        }
      } catch (e) {
        console.warn("[Mock] Failed to fetch laby texture for save:", e)
      }
      const existing = state.skinLibrary.find(s => s.sourceId === `laby:${hash}`)
      if (existing) {
        return { saved: true, librarySkinId: existing.id, applied: false }
      }
      state.skinLibrary.unshift({
        id,
        accountId: accountId ?? "acc-main",
        name: name || `Laby #${hash.slice(0, 6)}`,
        filePath,
        variant: slim ? "slim" : "classic",
        capeId: null,
        createdAt: new Date().toISOString(),
        sourceId: `laby:${hash}`,
      })
      return { saved: true, librarySkinId: id, applied: false }
    },
    skinsListLibrary: async () => state.skinLibrary,
    skinsSaveToLibrary: async (filePath: string, name: string, variant: "classic" | "slim", accountId: string, capeId?: string | null) => {
      const id = `skin-${Date.now()}`
      const newSkin = {
        id,
        accountId: accountId || "acc-main",
        name: name || "Custom Skin",
        filePath: filePath || `skins/${id}.png`,
        variant,
        capeId: capeId || null,
        createdAt: new Date().toISOString(),
        sourceId: null,
      }
      state.skinLibrary.unshift(newSkin)
      return newSkin
    },
    skinsDeleteFromLibrary: async (id: string) => {
      state.skinLibrary = state.skinLibrary.filter((skin) => skin.id !== id)
      return true
    },
    skinsDeleteSkin: async () => true,
    skinsApplyLibrarySkin: async (skinId: string, accountId: string) => {
      const found = state.skinLibrary.find(s => s.id === skinId)
      if (found) {
        const demoSkin = found.filePath.includes("winter-guard") ? DEMO_SKIN_BASE64.steve : found.filePath.includes("cyber-runner") ? DEMO_SKIN_BASE64.alex : DEMO_SKIN_BASE64.mainer
        let url = `data:image/png;base64,${demoSkin}`
        if (found.sourceId?.startsWith("laby:") && state.skinFiles.has(found.filePath)) {
          const hash = found.sourceId.replace("laby:", "")
          url = `https://texture.laby.net/${hash}.png`
        } else if (state.skinFiles.has(found.filePath)) {
          url = `data:image/png;base64,${state.skinFiles.get(found.filePath)}`
        }
        const localSkin = state.skinFiles.get(found.filePath)
        state.accountSkins.set(accountId, localSkin ? `data:image/png;base64,${localSkin}` : url)
        DEFAULT_PROFILE.skins = [{ id: "skin-active", state: "ACTIVE", url, variant: found.variant === "slim" ? "SLIM" : "CLASSIC" }]
      }
      return true
    },
    skinsSetCape: async (capeId: string | null) => {
      DEFAULT_PROFILE.capes = capeId ? [{ id: capeId, state: "ACTIVE", url: "/demo/cape.png", alias: "Демо-плащ" }] : []
      return true
    },
    skinsUpdateVariant: async (skinId: string, variant: "classic" | "slim", capeId: string | null) => {
      const found = state.skinLibrary.find(s => s.id === skinId)
      if (found) {
        found.variant = variant
        found.capeId = capeId
      }
      return true
    },
    skinsGetProfile: async () => DEFAULT_PROFILE,

    // ── AI диагностика ──
    listAiModels: async () => ({ success: true, models: ["gpt-4o", "claude-3-5-sonnet", "deepseek-r1", "deepseek-v3"] }),
    getAiConfig: async () => ({ apiKey: "", endpoint: "http://localhost", model: "Демо-ответы", protocol: "ollama" as const }),
    saveAiConfig: async () => {},
    analyzeCrash: async (logContent: string) => ({
      success: true,
      analysis: generateAiCrashAnalysis(logContent),
    }),
    analyzeCrashStream: async (requestId: string, logContent: string) => {
      const fullText = generateAiCrashAnalysis(logContent)
      simulateAiStreaming(requestId, fullText)
      return { success: true, analysis: fullText }
    },

    // ── Обновления лаунчера ──
    updateCheck: async () => ({ available: false, currentVersion: "1.0.9-pre1", latestVersion: "1.0.9-pre1" }),
    updateDownload: async () => true,
    updateInstall: async () => true,
  }

  // Подписки на события
  for (const channel of [
    "minecraft:data",
    "minecraft:debug",
    "minecraft:close",
    "minecraft:download-status",
    "minecraft:java-progress",
    "stats:updated",
    "mc-server:state",
    "mc-server:state-change",
    "mc-server:log",
    "mc-server:metrics",
    "mc-server:download-progress",
    "content:download-progress",
    "build-export:progress",
    "import:progress",
    "xn-connect:state",
    "xn-connect:log",
    "xn-connect:auth",
    "xn-connect:auth-state",
    "xn-connect:usage",
    "cloud:upload-progress",
    "cloud:import-progress",
    "cli:launch-build",
    "ai:stream-chunk",
    "ai:stream-done",
    "ai:stream-error",
    "update:status",
    "update:progress",
  ]) {
    api[channel.replace(/[-:]([a-z])/g, (_match, letter: string) => letter.toUpperCase()).replace(/^([a-z])/, (_match, letter: string) => `on${letter.toUpperCase()}`)] = on(channel)
  }


  const chats = new Map<string, any>()
  const localThemes = new Map<string, any>()
  Object.assign(api, {
    onSettingsUpdated: on("settings:updated"),
    agentListChats: async () => Array.from(chats.values()).map(({ id, title, updatedAt, archived }) => ({ id, title, updatedAt, archived })),
    agentGetChat: async (id: string) => structuredClone(chats.get(id) ?? null),
    agentSaveChat: async (chat: any) => { chats.set(chat.id, structuredClone(chat)) },
    agentDeleteChat: async (id: string) => { chats.delete(id) },
    agentSetArchived: async (id: string, archived: boolean) => { const chat = chats.get(id); if (chat) chat.archived = archived },
    agentComplete: async (request: any) => {
      const question = [...request.messages].reverse().find(message => message.role === "user")?.content?.toLowerCase() ?? ""
      let text: string
      if (/краш|вылет|ошиб|crash|exception|ошибк|лог/.test(question)) {
        text = "Для начала откройте журнал последнего запуска и найдите первую строку с `ERROR`, `Exception` или `Caused by`. Проверьте совместимость версии Minecraft, загрузчика и модов; затем временно отключите мод, указанный в ошибке. Если ошибка повторится, пришлите её фрагмент вместе с версией игры и загрузчика."
      } else if (/мод|modrinth|curseforge|fabric|forge|сборк|modpack/.test(question)) {
        text = "Откройте раздел «Сборки», создайте профиль с нужной версией Minecraft и загрузчиком, затем найдите мод в каталоге. Перед установкой проверьте версию игры и загрузчика и добавьте обязательные зависимости. Для переноса готовой сборки выберите «Импорт» в окне создания."
      } else if (/сервер|server|друг|connect|мультиплеер/.test(question)) {
        text = "В разделе «Серверы» можно создать локальный сервер и настроить его версию и загрузчик. Для игры с друзьями запустите сервер и настройте XN Connect; проверьте, что у всех игроков совместимые версии игры и модов."
      } else if (/скин|skin|плащ|cape/.test(question)) {
        text = "Откройте раздел «Скины»: там можно выбрать образ из каталога или библиотеки и применить его к поддерживаемому аккаунту. Проверьте, что выбран правильный аккаунт и модель скина — классическая или Slim."
      } else {
        text = "Я могу подсказать по сборкам, модам, серверам, скинам и ошибкам запуска. Напишите, что хотите сделать, и укажите версию Minecraft и загрузчик, если они важны для вопроса."
      }
      return { text: `**Демонстрационный ответ**\n\n${text}`, calls: [] }
    },
    agentBuildFile: async (request: any) => {
      if (!state.builds.some(build => build.id === request.buildId)) throw new Error("Демо-сборка не найдена")
      if (request.operation === "list") {
        if (request.path === "logs") return { success: true, entries: ["latest.log"] }
        if (request.path === "crash-reports") return { success: true, entries: ["crash-demo.txt"] }
      }
      if (request.operation === "read" && request.path === "logs/latest.log") return { success: true, content: LAUNCH_LOG_LINES.join("\n") }
      if (request.operation === "read" && request.path === "crash-reports/crash-demo.txt") return { success: true, content: "Демонстрационный отчёт: игра завершилась с ошибкой. Проверьте совместимость версий модов и загрузчика." }
      throw new Error("ENOENT: файл отсутствует в демо")
    },
    agentCancel: async () => {},
    importLocalTheme: async () => {
      const file = await chooseThemeFile()
      if (!file) return null
      return { kind: "bundle" as const, theme: await parseThemeBundle(file) }
    },
    listLocalThemes: async () => ({ revision: Date.now(), files: Array.from(localThemes.values()), errors: [] }),
    saveLocalTheme: async (theme: any, css: string) => { const file = { fileName: theme.id + ".css", name: theme.name, css, theme }; localThemes.set(file.fileName, file); return file },
    deleteLocalTheme: async (fileName: string) => { localThemes.delete(fileName) },
  })
  return api
}

/** Ставит заглушку на `window.electrobunAPI`. Идемпотентно. */
let liveVersionsCache: any = null
let liveVersionsPromise: Promise<any> | null = null

async function getLiveVersions() {
  if (liveVersionsCache) return liveVersionsCache
  if (liveVersionsPromise) return liveVersionsPromise
  liveVersionsPromise = (async () => {
    try {
      const res = await fetch("/api/mc/versions")
      if (res.ok) {
        liveVersionsCache = await res.json()
        return liveVersionsCache
      }
    } catch (e) {
      console.warn("Failed to fetch /api/mc/versions, using fallback", e)
    }
    return null
  })()
  return liveVersionsPromise
}

async function getLiveLoaders(loader: string, mcVersion: string) {
  try {
    const res = await fetch(`/api/mc/loaders?loader=${encodeURIComponent(loader)}&mcVersion=${encodeURIComponent(mcVersion)}`)
    if (res.ok) {
      return await res.json()
    }
  } catch (e) {
    console.warn(`Failed to fetch loader versions for ${loader} ${mcVersion}`, e)
  }
  return null
}

export function installDemoElectrobunAPI(): void {
  if (typeof window === "undefined") return
  const existing = window.electrobunAPI as unknown as Record<string, unknown> | undefined
  if (existing && (existing as { __demo?: boolean }).__demo) return

  const api = createApi()
  api.__demo = true

  // Для методов, которых нет в заглушке, отдаём безопасные значения: UI
  // вызывает их через `?.()` и ждёт промис.
  const proxy = new Proxy(api, {
    get(target, property: string) {
      if (property in target) return target[property]
      if (property.startsWith("on")) return () => () => {}
      return async () => null
    },
  })

  window.electrobunAPI = proxy as unknown as NonNullable<Window["electrobunAPI"]>

  // Логи прошлого запуска — чтобы вкладка «Логи» не была пустой до первого Play.
  setTimeout(seedPreviousSession, 900)
}
