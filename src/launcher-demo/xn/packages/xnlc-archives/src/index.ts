export { ArchiveError, isArchiveAbort, throwIfAborted, type ArchiveErrorCode } from "./errors"
export { assertSafeEntryName, isDirectoryEntry, normalizeEntryName, resolveEntryPath } from "./paths"
export {
  listArchiveEntries,
  withArchiveEntries,
  readArchiveEntries,
  readArchiveEntriesText,
  readArchiveEntry,
  readArchiveEntryText,
  type ArchiveReadOptions,
  type ArchiveTextOptions,
} from "./read"
export {
  extractArchive,
  type ArchiveExtractOptions,
  type ArchiveExtractProgress,
  type ArchiveExtractResult,
} from "./extract"
export {
  collectDirectorySources,
  packArchive,
  packArchiveBuffer,
  packArchiveSync,
  packDirectory,
  type ArchivePackOptions,
  type ArchivePackProgress,
  type ArchivePackSource,
  type ArchiveFileSource,
  type ArchiveDataSource,
  type ArchiveEntrySource,
  type CollectDirectoryOptions,
} from "./pack"
export type { ArchiveEntryInfo, ArchiveInput } from "./zip"
export { openArchiveReader, readZipDirectory, readEntryChunks, type ArchiveReader } from "./zip"
// Minecraft-анализ архивов живёт здесь же: единый механизм для лаунчера,
// воркеров и серверных проверок. @xnlc/parser оставляет только совместимые
// реэкспорты и координацию сканирования.
export * from "./minecraft/index"
