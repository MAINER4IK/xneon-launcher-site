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
export { MetaClient } from "./core/meta-client";
export { VersionResolver } from "./core/version-resolver";
export { Downloader } from "./core/downloader";
export { LibrariesManager } from "./core/libraries-manager";
export { AssetsManager } from "./core/assets-manager";
export { NativesExtractor } from "./core/natives-extractor";
export { LaunchBuilder } from "./core/launch-builder";
export { JavaRunner } from "./core/java-runner";
export { JavaManager } from "./core/java-manager";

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
export { XnlcVersionService } from "./services/version-service";
export { XnlcLoaderService } from "./services/loader-service";
export { XnlcLaunchPipeline } from "./services/launch-pipeline";

// Core - Singleton
export { getLoaderMetaClient } from "./core/loader-meta-client-singleton";
export { LoaderMetaClient } from "./core/loader-meta-client";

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
} from "./launch-utils";
export type {
  AuthorizationAccount,
  LaunchRequestOptions,
  MinecraftRootOptions,
  MinecraftRootEnvOptions,
  ResolvedLaunchRequest,
  XnlcHandlerLike,
} from "./launch-utils";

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
export { XnlcHandler, createDefaultHandler } from "./handler";
export type { DefaultHandlerOptions, HandlerOptions, LaunchOptions, VersionInfo, ModLoaderInfo } from "./handler";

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
export { withRetry, fetchWithRetry, isRetryableError } from "./retry";
export type { RetryOptions } from "./retry";
