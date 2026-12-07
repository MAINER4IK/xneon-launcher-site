/**
 * Демо-данные для интерактивного показа лаунчера на сайте.
 *
 * Сам UI — это настоящие компоненты Xneon Launcher (см. `src/launcher-demo/xn`),
 * а здесь лежит только то, что в приложении приходит из main-процесса: сборки,
 * серверы, миры, статистика, хранилища. Значения подобраны так, чтобы все
 * разделы выглядели как у реального пользователя.
 */
import type {
  BuildStorageEntry,
  DbBuildLight,
  DeviceCodeStart,
  JavaDetectResult,
  LabyTag,
  McFsEntry,
  McPlayerEntry,
  McServerInfo,
  MinecraftNewsEntry,
  ServerStorageEntry,
  StatsOverview,
  StorageScanResult,
  WorldInfo,
} from "@xnlc/types"

import type { Account } from "@xn/src/AccountsContext"

export const DEMO_ACCOUNTS: Account[] = [
  { id: "acc-main", type: "microsoft", username: "MAINER4IK", uuid: "8f2b1d6c-4a11-4c2e-9f0d-1a2b3c4d5e6f", isActive: true, sortOrder: 0 },
  { id: "acc-ely", type: "elyby", username: "MainerEly", uuid: "5c1a9b73-2d84-4f10-8e77-9c0a1b2c3d4e", isActive: false, sortOrder: 1 },
  { id: "acc-xn", type: "xnskins", username: "XneonPlayer", uuid: "1d4e7a90-6b23-4c85-9a11-2f3e4d5c6b7a", isActive: false, sortOrder: 2 },
  { id: "acc-off", type: "offline", username: "Steve", isActive: false, sortOrder: 3 },
]

const logo = (n: number) => `./launcher-icons/xneon_logo_${String(n).padStart(2, "0")}.svg`

const daysAgo = (days: number) => new Date(Date.now() - days * 86_400_000).toISOString()

export const DEMO_BUILDS: DbBuildLight[] = [
  {
    id: "build-1", name: "Better MC [Fabric] BMC4", description: "Крупный модпак на 350+ модов: новые биомы, измерения, боссы и квесты.",
    version: "1.21.1", modLoader: "fabric", loaderVersion: "0.16.10", icon: logo(3),
    createdAt: daysAgo(42), source: "modrinth", projectSlug: "better-mc-bmc4", modpackVersion: "1.2.4",
    playtime: 187_200, modsCount: 356, resourcepacksCount: 12, shadersCount: 4, group: "Модпаки",
  },
  {
    id: "build-2", name: "Create: Above and Beyond", description: "Инженерная сборка на Create с полностью переработанной прогрессией.",
    version: "1.20.1", modLoader: "forge", loaderVersion: "47.3.0", icon: logo(7),
    createdAt: daysAgo(31), source: "curseforge", modpackVersion: "1.4.2",
    playtime: 96_480, modsCount: 214, resourcepacksCount: 6, shadersCount: 3, group: "Модпаки",
  },
  {
    id: "build-3", name: "All the Mods 10", description: "Классика ATM: технологии, магия, квесты и сотни модов на NeoForge.",
    version: "1.21.1", modLoader: "neoforge", loaderVersion: "21.1.72", icon: logo(1),
    createdAt: daysAgo(27), source: "curseforge", modpackVersion: "3.8",
    playtime: 61_740, modsCount: 402, resourcepacksCount: 9, shadersCount: 5, group: "Модпаки",
  },
  {
    id: "build-4", name: "SkyFactory 5", description: "Небесный остров в пустоте: начни с одного дерева и построй мир заново.",
    version: "1.20.1", modLoader: "forge", loaderVersion: "47.2.20", icon: logo(9),
    createdAt: daysAgo(19), source: "local",
    playtime: 34_620, modsCount: 178, resourcepacksCount: 3, shadersCount: 2, group: "Модпаки",
  },
  {
    id: "build-5", name: "Vanilla 1.21.4 + Sodium", description: "Чистая игра с оптимизацией: Sodium, Lithium и Iris для шейдеров.",
    version: "1.21.4", modLoader: "fabric", loaderVersion: "0.16.10", icon: logo(8),
    createdAt: daysAgo(12), source: "local",
    playtime: 122_400, modsCount: 18, resourcepacksCount: 4, shadersCount: 6, group: "Ванилла",
  },
  {
    id: "build-6", name: "RLCraft", description: "Хардкорный выживач: жажда, температура, драконы и очень злые мобы.",
    version: "1.12.2", modLoader: "forge", loaderVersion: "14.23.5.2860", icon: logo(10),
    createdAt: daysAgo(64), source: "curseforge", modpackVersion: "2.9.3",
    playtime: 45_900, modsCount: 186, resourcepacksCount: 2, shadersCount: 1, group: "Модпаки",
  },
  {
    id: "build-7", name: "Pixelmon Generations", description: "Покемоны в Minecraft: ловля, тренировки, дуэли и целые регионы.",
    version: "1.16.5", modLoader: "forge", loaderVersion: "36.2.39", icon: logo(6),
    createdAt: daysAgo(88), source: "local",
    playtime: 27_300, modsCount: 96, resourcepacksCount: 5, shadersCount: 2,
  },
  {
    id: "build-8", name: "Тестовый инстанс", description: "Песочница для проверки модов и шейдеров перед установкой в сборку.",
    version: "1.21.4", modLoader: "quilt", loaderVersion: "0.27.1", icon: logo(5),
    createdAt: daysAgo(5), source: "local",
    playtime: 6_480, modsCount: 7, resourcepacksCount: 1, shadersCount: 0,
  },
  {
    id: "build-9", name: "Prominence II RPG", description: "RPG-модпак с озвученными квестами, классами и уникальным оружием.",
    version: "1.21.1", modLoader: "fabric", loaderVersion: "0.16.9", icon: logo(4),
    createdAt: daysAgo(23), source: "modrinth", projectSlug: "prominence-2-rpg", modpackVersion: "2.9.1",
    playtime: 52_380, modsCount: 268, resourcepacksCount: 8, shadersCount: 4, group: "Модпаки",
  },
  {
    id: "build-10", name: "FTB Academy 1.19", description: "Обучающий модпак для тех, кто впервые пробует крупные сборки.",
    version: "1.19.2", modLoader: "forge", loaderVersion: "43.4.0", icon: logo(2),
    createdAt: daysAgo(76), source: "modrinth", projectSlug: "ftb-academy", modpackVersion: "1.7.0",
    playtime: 14_760, modsCount: 143, resourcepacksCount: 3, shadersCount: 1,
  },
]

export const DEMO_SERVERS: McServerInfo[] = [
  {
    id: "srv-1", name: "Друзья — выживание", gameVersion: "1.21.4", modloader: "paper", modloaderVersion: "1.21.4-232",
    port: 25565, xmx: 4096, xms: 1024, extraJavaArgs: "-XX:+UseG1GC", autoRestart: true,
    icon: logo(1), relayEnabled: true, onlineMode: false, maxPlayers: 12,
    createdAt: daysAgo(24), source: "local", group: "С друзьями",
  },
  {
    id: "srv-2", name: "Fabric SMP", gameVersion: "1.21.1", modloader: "fabric", modloaderVersion: "0.16.10",
    port: 25566, xmx: 6144, xms: 2048, extraJavaArgs: "-XX:+UseG1GC -XX:MaxGCPauseMillis=200", autoRestart: false,
    icon: logo(4), relayEnabled: true, onlineMode: true, maxPlayers: 20,
    createdAt: daysAgo(15), source: "modrinth", group: "С друзьями",
  },
  {
    id: "srv-3", name: "Тестовый Purpur", gameVersion: "1.20.6", modloader: "purpur", modloaderVersion: "1.20.6-2215",
    port: 25567, xmx: 2048, xms: 1024, extraJavaArgs: "", autoRestart: false,
    icon: logo(6), relayEnabled: false, onlineMode: false, maxPlayers: 8,
    createdAt: daysAgo(9), source: "local",
  },
  {
    id: "srv-4", name: "Сборка Create", gameVersion: "1.20.1", modloader: "forge", modloaderVersion: "47.3.0",
    port: 25568, xmx: 8192, xms: 2048, extraJavaArgs: "-XX:+UseZGC", autoRestart: true,
    icon: logo(9), relayEnabled: true, onlineMode: true, maxPlayers: 16,
    createdAt: daysAgo(6), source: "curseforge",
  },
]

export const DEMO_SERVER_LOGS = [
  "[19:41:02] [Server thread/INFO]: Starting minecraft server version 1.21.4",
  "[19:41:02] [Server thread/INFO]: Loading properties",
  "[19:41:02] [Server thread/INFO]: Default game type: SURVIVAL",
  "[19:41:03] [Server thread/INFO]: Generating keypair",
  "[19:41:04] [Server thread/INFO]: Starting Minecraft server on *:25565",
  "[19:41:04] [Server thread/INFO]: Using epoll channel type",
  "[19:41:07] [Server thread/INFO]: Preparing level \"world\"",
  "[19:41:12] [Server thread/INFO]: Preparing start region for dimension minecraft:overworld",
  "[19:41:14] [Worker-Main-3/INFO]: Preparing spawn area: 42%",
  "[19:41:16] [Server thread/INFO]: Time elapsed: 4211 ms",
  "[19:41:16] [Server thread/INFO]: Done (12.418s)! For help, type \"help\"",
  "[19:41:16] [Server thread/INFO]: XN Connect: туннель поднят, публичный адрес получен",
  "[19:42:31] [Server thread/INFO]: MAINER4IK joined the game",
  "[19:42:31] [Server thread/INFO]: MAINER4IK[/91.214.11.7:51422] logged in with entity id 142 at (128.5, 64.0, -32.5)",
  "[19:47:55] [Server thread/INFO]: Steve left the game",
].join("\n").split("\n")

export const DEMO_SERVER_PROPERTIES = [
  "#Minecraft server properties",
  "#Wed Oct 01 19:40:58 MSK 2025",
  "enable-command-block=true",
  "gamemode=survival",
  "difficulty=normal",
  "level-name=world",
  "level-seed=-4127688217",
  "max-players=12",
  "motd=\\u00A76Xneon \\u00A7f| \\u00A77сервер для друзей",
  "online-mode=false",
  "pvp=true",
  "server-port=25565",
  "simulation-distance=10",
  "spawn-protection=0",
  "view-distance=10",
  "white-list=false",
].join("\n")

export const DEMO_SERVER_FILES: McFsEntry[] = [
  { name: "plugins", isDir: true, size: 0, lastModified: Date.now() - 900_000 },
  { name: "world", isDir: true, size: 0, lastModified: Date.now() - 120_000 },
  { name: "world_nether", isDir: true, size: 0, lastModified: Date.now() - 300_000 },
  { name: "world_the_end", isDir: true, size: 0, lastModified: Date.now() - 600_000 },
  { name: "logs", isDir: true, size: 0, lastModified: Date.now() - 60_000 },
  { name: "server.jar", isDir: false, size: 48_912_384, lastModified: Date.now() - 86_400_000 },
  { name: "server.properties", isDir: false, size: 1_284, lastModified: Date.now() - 120_000 },
  { name: "eula.txt", isDir: false, size: 168, lastModified: Date.now() - 86_400_000 },
  { name: "banned-ips.json", isDir: false, size: 42, lastModified: Date.now() - 86_400_000 },
  { name: "ops.json", isDir: false, size: 218, lastModified: Date.now() - 400_000 },
]

export const DEMO_SERVER_PLAYERS: McPlayerEntry[] = [
  { name: "MAINER4IK", uuid: "8f2b1d6c-4a11-4c2e-9f0d-1a2b3c4d5e6f" },
  { name: "MainerEly", uuid: "5c1a9b73-2d84-4f10-8e77-9c0a1b2c3d4e" },
  { name: "Kirill_Play", uuid: "1d4e7a90-6b23-4c85-9a11-2f3e4d5c6b7a" },
  { name: "Notch", uuid: "069a79f4-44e9-4726-a5be-fca90e38aaf5" },
]

export const DEMO_WORLDS: WorldInfo[] = [
  {
    folder: "Новый мир", name: "Новый мир", seed: "-4127688217", gameMode: "survival", hardcore: false,
    lastPlayed: Date.now() - 3_600_000, playedTime: 92_400, mcVersion: "1.21.4", iconDataUrl: "",
    sizeBytes: 486_539_264, lastModified: Date.now() - 3_600_000, path: "saves/Новый мир", datapackCount: 3, hasLevelData: true,
  },
  {
    folder: "Творческий", name: "Творческий", seed: "1042", gameMode: "creative", hardcore: false,
    lastPlayed: Date.now() - 172_800_000, playedTime: 28_800, mcVersion: "1.21.4", iconDataUrl: "",
    sizeBytes: 91_226_112, lastModified: Date.now() - 172_800_000, path: "saves/Творческий", datapackCount: 0, hasLevelData: true,
  },
  {
    folder: "Хардкор #7", name: "Хардкор #7", seed: "777", gameMode: "survival", hardcore: true,
    lastPlayed: Date.now() - 1_209_600_000, playedTime: 7_200, mcVersion: "1.20.6", iconDataUrl: "",
    sizeBytes: 18_874_368, lastModified: Date.now() - 1_209_600_000, path: "saves/Хардкор #7", datapackCount: 1, hasLevelData: true,
  },
]

export const DEMO_SCREENSHOTS = Array.from({ length: 8 }, (_, index) => ({
  name: `2025-10-0${index + 1}_19.4${index}.png`,
  sizeBytes: 1_842_000 + index * 24_000,
  lastModified: Date.now() - index * 86_400_000,
  thumbDataUrl: "",
  path: `screenshots/2025-10-0${index + 1}_19.4${index}.png`,
}))

function buildStorage(): BuildStorageEntry[] {
  return DEMO_BUILDS.map((build, index) => {
    const mods = build.modsCount * 1_650_000
    const resourcepacks = build.resourcepacksCount * 4_200_000
    const shaderpacks = build.shadersCount * 2_800_000
    const saves = (index + 1) * 38_000_000
    const config = 320_000
    const logs = 1_800_000 + index * 240_000
    const crashReports = index % 3 === 0 ? 480_000 : 0
    const cache = 12_400_000 + index * 900_000
    const other = 6_400_000
    return {
      buildId: build.id, name: build.name, path: `intents/${build.name}`, icon: build.icon,
      version: build.version, modLoader: build.modLoader,
      total: mods + resourcepacks + shaderpacks + saves + config + logs + crashReports + cache + other,
      mods, resourcepacks, shaderpacks, saves, config, logs, crashReports, cache, other,
    }
  })
}

function serverStorage(): ServerStorageEntry[] {
  return DEMO_SERVERS.map((server, index) => {
    const mods = (index + 2) * 22_000_000
    const config = 280_000
    const logs = 2_400_000 + index * 300_000
    const world = (index + 1) * 184_000_000
    const plugins = 18_600_000
    const cache = 9_200_000
    const other = 3_100_000
    return {
      serverId: server.id, name: server.name, path: `servers/${server.name}`, icon: server.icon ?? "",
      gameVersion: server.gameVersion, modLoader: server.modloader,
      total: mods + config + logs + world + plugins + cache + other,
      mods, config, logs, world, plugins, cache, other,
    }
  })
}

export const DEMO_STORAGE_SCAN: StorageScanResult = {
  builds: buildStorage(),
  servers: serverStorage(),
  trash: { path: "trash", size: 428_000_000 },
  javaRuntimes: {
    path: "java",
    size: 1_284_000_000,
    entries: [
      { path: "java/jdk-21.0.7+6", component: "java-runtime-delta", size: 486_000_000, label: "Java 21", versionLabel: "21.0.7" },
      { path: "java/jdk-17.0.12+7", component: "java-runtime-gamma", size: 412_000_000, label: "Java 17", versionLabel: "17.0.12" },
      { path: "java/jre-legacy", component: "jre-legacy", size: 386_000_000, label: "Java 8", versionLabel: "1.8.0_422" },
    ],
  },
  gameDir: { path: ".minecraft", size: 3_842_000_000 },
  scannedAt: Date.now(),
}

export const DEMO_JAVA_INSTALLATIONS: JavaDetectResult[] = [
  { path: "C:/Program Files/Eclipse Adoptium/jdk-21.0.7+6/bin/java.exe", version: "21.0.7", label: "Java 21 (Eclipse Adoptium)", fullVersion: "21.0.7+6", vendor: "Eclipse Adoptium" },
  { path: "C:/Program Files/Java/jdk-17/bin/java.exe", version: "17.0.12", label: "Java 17 (Oracle)", fullVersion: "17.0.12+7", vendor: "Oracle" },
  { path: "C:/Program Files/Microsoft/jdk-21.0.4.7-hotspot/bin/java.exe", version: "21.0.4", label: "Java 21 (Microsoft)", fullVersion: "21.0.4+7-LTS", vendor: "Microsoft" },
]

export const DEMO_MC_VERSIONS = [
  "1.21.4", "1.21.3", "1.21.1", "1.21", "1.20.6", "1.20.4", "1.20.1",
  "1.19.4", "1.19.2", "1.18.2", "1.17.1", "1.16.5", "1.12.2", "1.8.9",
]

export const DEMO_LOADER_VERSIONS: Record<string, string[]> = {
  fabric: ["0.16.10", "0.16.9", "0.16.5", "0.15.11"],
  forge: ["47.3.0", "47.2.20", "43.4.0", "14.23.5.2860"],
  neoforge: ["21.1.72", "21.1.66", "20.4.237"],
  quilt: ["0.27.1", "0.26.3"],
  vanilla: [],
  instance: [],
}

/** Каталог компонента `org.lwjgl3` (реальные версии) — запасной список, когда каталог недоступен. */
export const DEMO_LWJGL_VERSIONS = [
  { version: "3.4.3-mojang", type: "release", recommended: false },
  { version: "3.4.3", type: "release", recommended: false },
  { version: "3.4.2", type: "release", recommended: false },
  { version: "3.3.6", type: "release", recommended: false },
  { version: "3.3.3", type: "release", recommended: true },
  { version: "3.3.2", type: "release", recommended: false },
  { version: "3.3.1", type: "release", recommended: false },
]

export const DEMO_NEWS: MinecraftNewsEntry[] = [
  {
    id: "news-1", title: "Minecraft 1.21.4 — обновление «Garden Awakens»", tag: "Обновление",
    date: new Date(Date.now() - 86_400_000).toISOString(), text: "Новый биом, декоративные растения, обновлённая система звуков и исправления ошибок.",
    readMoreLink: "https://www.minecraft.net/ru-ru/article/minecraft-java-edition-1-21-4",
    playPageImage: { url: "https://launchercontent.mojang.com/v2/images/gardenAwakens.jpg" },
    newsType: ["Java"],
  },
  {
    id: "news-2", title: "Голосование за мобов 2025", tag: "Событие",
    date: new Date(Date.now() - 3 * 86_400_000).toISOString(), text: "Три новых моба — выбирайте, кто попадёт в игру в следующем обновлении.",
    readMoreLink: "https://www.minecraft.net/ru-ru",
    playPageImage: { url: "https://launchercontent.mojang.com/v2/images/mobVote.jpg" },
    newsType: ["Java"],
  },
  {
    id: "news-3", title: "Minecraft Live: итоги", tag: "Новости",
    date: new Date(Date.now() - 6 * 86_400_000).toISOString(), text: "Анонсы 2026 года: новые измерения, обновление лодок и многое другое.",
    readMoreLink: "https://www.minecraft.net/ru-ru",
    playPageImage: { url: "https://launchercontent.mojang.com/v2/images/minecraftLive.jpg" },
    newsType: ["Java"],
  },
  {
    id: "news-4", title: "Snapshots недели: 25w42a", tag: "Снапшот",
    date: new Date(Date.now() - 9 * 86_400_000).toISOString(), text: "Технические изменения, новые теги и правки редстоуна в свежем снапшоте.",
    readMoreLink: "https://www.minecraft.net/ru-ru",
    playPageImage: { url: "https://launchercontent.mojang.com/v2/images/snapshot.jpg" },
    newsType: ["Java"],
  },
]

export function demoStats(range: { from: number; to: number }): StatsOverview {
  const days = Math.max(7, Math.round((range.to - range.from) / 86_400_000))
  const dailyPlaytime = Array.from({ length: days }, (_, index) => {
    const date = new Date(range.from + index * 86_400_000)
    const weekend = date.getDay() === 0 || date.getDay() === 6
    const base = weekend ? 9_400 : 4_200
    const wobble = Math.abs(Math.sin(index * 1.7)) * 5_600
    const seconds = Math.round(base + wobble)
    return { date: date.toISOString().slice(0, 10), seconds: index === days - 1 ? 2_460 : seconds }
  })

  const totalPlaytime = dailyPlaytime.reduce((sum, day) => sum + day.seconds, 0)
  const totalSessions = Math.max(1, Math.round(totalPlaytime / 6_800))

  return {
    totalPlaytime,
    totalSessions,
    averageSession: Math.round(totalPlaytime / totalSessions),
    lastSession: {
      id: "session-last", buildId: "build-1", buildName: "Better MC [Fabric] BMC4",
      startedAt: Date.now() - 3 * 3_600_000, endedAt: Date.now() - 2 * 3_600_000, duration: 3_540,
    },
    rangeFrom: range.from,
    rangeTo: range.to,
    dailyPlaytime,
    topBuilds: [
      { buildId: "build-1", name: "Better MC [Fabric] BMC4", icon: logo(3), seconds: Math.round(totalPlaytime * 0.34), sessions: 28 },
      { buildId: "build-5", name: "Vanilla 1.21.4 + Sodium", icon: logo(8), seconds: Math.round(totalPlaytime * 0.24), sessions: 41 },
      { buildId: "build-2", name: "Create: Above and Beyond", icon: logo(7), seconds: Math.round(totalPlaytime * 0.18), sessions: 16 },
      { buildId: "build-3", name: "All the Mods 10", icon: logo(1), seconds: Math.round(totalPlaytime * 0.12), sessions: 11 },
      { buildId: "build-9", name: "Prominence II RPG", icon: logo(4), seconds: Math.round(totalPlaytime * 0.07), sessions: 9 },
    ],
    serverTotalUptime: Math.round(totalPlaytime * 1.8),
    serverTotalSessions: 34,
    serverAverageSession: 5_120,
    serverLastSession: {
      id: "srv-session-last", serverId: "srv-1", serverName: "Друзья — выживание",
      startedAt: Date.now() - 5 * 3_600_000, endedAt: Date.now() - 4 * 3_600_000, duration: 3_600,
    },
    dailyServerUptime: dailyPlaytime.map((day, index) => ({ date: day.date, seconds: Math.round(day.seconds * (1.2 + (index % 3) * 0.2)) })),
    topServers: [
      { serverId: "srv-1", name: "Друзья — выживание", icon: logo(1), seconds: Math.round(totalPlaytime * 0.9), sessions: 12 },
      { serverId: "srv-2", name: "Fabric SMP", icon: logo(4), seconds: Math.round(totalPlaytime * 0.5), sessions: 8 },
      { serverId: "srv-4", name: "Сборка Create", icon: logo(9), seconds: Math.round(totalPlaytime * 0.3), sessions: 6 },
    ],
    gameActiveStartedAt: null,
    activeServerSessions: 1,
  }
}

export const DEMO_DEVICE_CODE: DeviceCodeStart = {
  deviceCode: "demo-device-code",
  userCode: "XN7K-4P2M",
  verificationUri: "https://microsoft.com/link",
  verificationUriComplete: "https://microsoft.com/link?otc=XN7K-4P2M",
  expiresIn: 900,
  interval: 5,
}

export const DEMO_XN_CONNECT_USAGE = { used: 3, max: 10, plan: "Free" }

export const DEMO_IMPORTABLE_INSTANCES = [
  { id: "imp-1", name: "Prism — Create Chronicles", version: "1.20.1", modLoader: "forge", loaderVersion: "47.3.0", icon: logo(7), path: "C:/Users/MAINER4IK/AppData/Roaming/PrismLauncher/instances/Create", source: "prism" as const, modCount: 214, resourcepackCount: 6, shaderCount: 3 },
  { id: "imp-2", name: "MultiMC — Vanilla 1.21.4", version: "1.21.4", modLoader: "fabric", loaderVersion: "0.16.10", icon: logo(2), path: "C:/Users/MAINER4IK/AppData/Roaming/MultiMC/instances/Vanilla", source: "multimc" as const, modCount: 48, resourcepackCount: 4, shaderCount: 2 },
  { id: "imp-3", name: "Modrinth App — ATM10", version: "1.21.1", modLoader: "neoforge", loaderVersion: "21.1.72", icon: logo(1), path: "C:/Users/MAINER4IK/AppData/Roaming/com.modrinth.theseus/profiles/ATM10", source: "modrinthapp" as const, modCount: 402, resourcepackCount: 9, shaderCount: 5 },
  { id: "imp-4", name: "AstralRinth — Cobblemon", version: "1.20.1", modLoader: "fabric", loaderVersion: "0.15.11", icon: logo(5), path: "C:/Users/MAINER4IK/AppData/Roaming/astralrinth/instances/Cobblemon", source: "astralrinth" as const, modCount: 165, resourcepackCount: 7, shaderCount: 2 },
  { id: "imp-5", name: "GDLauncher — Better MC", version: "1.21.1", modLoader: "fabric", loaderVersion: "0.16.10", icon: logo(3), path: "C:/Users/MAINER4IK/AppData/Roaming/gdlauncher_next/instances/bmc4", source: "gdlauncher" as const, modCount: 356, resourcepackCount: 12, shaderCount: 4 },
  { id: "imp-6", name: "XMCL — Fabric Performance", version: "1.21.4", modLoader: "fabric", loaderVersion: "0.16.10", icon: logo(4), path: "C:/Users/MAINER4IK/AppData/Roaming/xmcl/instances/FabricPerf", source: "xlauncher" as const, modCount: 32, resourcepackCount: 3, shaderCount: 1 },
]

export const DEMO_FILE_PATH = "C:/Users/MAINER4IK/AppData/Roaming/xneonlauncher"

export const DEMO_LABY_TAGS: LabyTag[] = [
  { id: 1, name: "Girl", label: "Девушки", useCount: 15420, color: "#ec4899", preview: [] },
  { id: 2, name: "Boy", label: "Парни", useCount: 12380, color: "#3b82f6", preview: [] },
  { id: 3, name: "Anime", label: "Аниме", useCount: 9810, color: "#8b5cf6", preview: [] },
  { id: 4, name: "Cute", label: "Милые", useCount: 8430, color: "#f43f5e", preview: [] },
  { id: 5, name: "Aesthetic", label: "Эстетика", useCount: 7120, color: "#06b6d4", preview: [] },
  { id: 6, name: "Gamer", label: "Геймер", useCount: 6540, color: "#10b981", preview: [] },
  { id: 7, name: "Fantasy", label: "Фэнтези", useCount: 4210, color: "#eab308", preview: [] },
  { id: 8, name: "PvP", label: "PvP", useCount: 3950, color: "#ef4444", preview: [] },
]
