// ============================================================
// @xnlc/servers — Entry Point
// Minecraft Server management library
// ============================================================

// Server process management
export { ServerManager, serverManager } from "./server-manager"
export type { ProcessMetricsReader, ProcessMetricsSample } from "./server-manager"

// Детект готовности сервера по маркеру в консоли (startup-детект)
export {
  STARTUP_DONE_PATTERNS,
  STOPPING_PATTERNS,
  EULA_PROMPT_PATTERN,
  isStartupDoneLine,
  isStoppingLine,
} from "./startup-detection"

// JAR downloading & installation
export {
  ensureServerJar,
  getPaperVersions,
  getPaperBuilds,
  getPurpurVersions,
  getPurpurBuilds,
  getFoliaVersions,
  getFoliaBuilds,
  getVelocityVersions,
  getVelocityBuilds,
  getWaterfallVersions,
  getWaterfallBuilds,
  getSpongeSupportedVersions,
  getSpongeBuilds,
} from "./jar-downloader"
export type { DownloadProgress, LoaderVersionEntry, McVersionEntry, SpongeType } from "./jar-downloader"

// JAR analysis
export { analyzeServerJar } from "./jar-analyzer"
export type { JarAnalysisResult } from "./jar-analyzer"

// Server status (SLP ping)
export { pingServer, parseHost } from "./status"
export type { ServerStatusResult } from "./status"
