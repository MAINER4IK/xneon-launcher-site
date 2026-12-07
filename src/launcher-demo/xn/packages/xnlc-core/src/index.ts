// ============================================================
// XNLC — Library Entry Point
// Author: MAINER4IK
// ============================================================

export { Xnlc } from "./xnlc";

// Types
export type {
  OSType,
  ArchType,
  OSInfo,
  VersionType,
  MojangVersionEntry,
  MojangVersionManifest,
  VersionJson,
  VersionJsonLibrary,
  VersionJsonDownload,
  VersionJsonDownloads,
  VersionJsonAssetIndex,
  VersionJsonJavaVersion,
  VersionJsonRule,
  VersionJsonArguments,
  VersionJsonLogging,
  ResolvedLibrary,
  AssetIndex,
  AssetIndexEntry,
  AuthMode,
  AuthSession,
  OfflineAuth,
  LoaderType,
  LoaderVersion,
  LoaderInstallResult,
  LaunchConfig,
  LaunchResult,
  DownloadProgress,
  DownloadProgressCallback,
  XnlcOptions,
  VersionSelection,
  FabricGameVersion,
  FabricLoaderVersion,
  FabricProfileJson,
  QuiltGameVersion,
  QuiltLoaderVersion,
  QuiltLoaderMetadata,
} from "./types/index";

// Core
export { MetaClient } from "./meta/meta-client";
export { VersionResolver } from "./meta/version-resolver";
export { Downloader } from "./install/downloader";
export { LibrariesManager } from "./install/libraries-manager";
export { AssetsManager } from "./install/assets-manager";
export { NativesExtractor } from "./install/natives-extractor";
export { LaunchBuilder } from "./launch/launch-builder";
export { JavaRunner } from "./java/java-runner";
export { JavaManager } from "./java/java-manager";

// Loaders
export { ForgeHandler } from "./loaders/forge-handler";
export { NeoForgeHandler } from "./loaders/neoforge-handler";
export { FabricHandler } from "./loaders/fabric-handler";
export { FabricLegacyHandler } from "./loaders/fabric-legacy-handler";
export { LiteLoaderHandler } from "./loaders/liteloader-handler";
export { QuiltHandler } from "./loaders/quilt-handler";
export { OptifineHandler } from "./loaders/optifine-handler";
export type { OptifineVersion } from "./loaders/optifine-handler";
export { CustomVersionHandler } from "./loaders/custom-version-handler";
export { LoaderResolver } from "./loaders/loader-resolver";
export type { ILoaderHandler } from "./loaders/types";

// Services
export { XnlcVersionService } from "./meta/version-service";
export { XnlcLoaderService } from "./install/loader-service";
export { XnlcLaunchPipeline } from "./launch/launch-pipeline";

// Core - Singleton
export { getLoaderMetaClient } from "./meta/loader-meta-client-singleton";
export { LoaderMetaClient } from "./meta/loader-meta-client";

// Auth
export { AuthManager } from "./auth/auth-manager";
export {
  collectSupportedVersions,
  createLaunchAuth,
  ensureAuthlibInjector,
  ensureRetroAuthInjector,
  getDefaultMinecraftRoot,
  getDefaultMinecraftRootFromEnv,
  resolveLaunchRequest,
} from "./launch/launch-utils";
export type {
  AuthorizationAccount,
  LaunchRequestOptions,
  MinecraftRootOptions,
  MinecraftRootEnvOptions,
  ResolvedLaunchRequest,
  XnlcHandlerLike,
} from "./launch/launch-utils";

// Utils
export {
  getOSInfo,
  getNativesClassifier,
  getNativesClassifierOld,
  getOSRuleName,
  getArchRule,
  libraryNameToPath,
  libraryNameToParts,
  sha1Hash,
  sha1HashSync,
  generateOfflineUUID,
  cleanEnvForGame,
  ensureDirSync,
  getGameDirStructure,
  getVersionDir,
  getLibraryDir,
  getNativesDir,
  getAssetsDir,
  getAssetIndexDir,
  getAssetObjectsDir,
  getLogsDir,
  getRuntimeDir,
  getModsDir,
  getConfigDir,
  getResourcepacksDir,
  getSavesDir,
  getScreenshotsDir,
  getShaderpacksDir,
  getCrashReportsDir,
  parseMavenCoordinate,
  mavenCoordinateToPath,
  checkRules,
  formatBytes,
  isLegacyVersion,
  isLegacyFabric,
  normalizeJavaPath,
} from "./utils/index";

// Handler - Simple API
export { XnlcHandler, createDefaultHandler } from "./cli/handler";
export type { DefaultHandlerOptions, HandlerOptions, LaunchOptions, VersionInfo, ModLoaderInfo } from "./cli/handler";

// Utils - Version JSON
export { getRequiredJavaVersion } from "./utils/version-json";

// Utils - Output Relay
export { OutputRelay } from "./utils/output-relay";
export type { OutputRelayCallback } from "./utils/output-relay";

// Config - BMCLAPI
export { applyBmclapiEnv } from "./config";

// Errors
export { LaunchError } from "./errors/launch-error";

// Retry / Backoff
export { withRetry, fetchWithRetry, isRetryableError } from "./net/retry";
export type { RetryOptions } from "./net/retry";
