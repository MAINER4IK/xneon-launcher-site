#!/usr/bin/env node
/** Prepare an immutable upstream snapshot and a change report without changing the live demo. */
import { execFileSync } from "node:child_process"
import { mkdir, writeFile, rm } from "node:fs/promises"
import path from "node:path"
import { readFileSync } from "node:fs"

const root = process.cwd()
const config = JSON.parse(readFileSync(path.join(root, ".github/launcher-sync.json"), "utf8"))
const value = (flag, fallback) => { const i = process.argv.indexOf(flag); return i < 0 ? fallback : process.argv[i + 1] }
const source = path.resolve(value("--source", ".launcher-upstream"))
const target = value("--target", "HEAD")
if (!target || target.startsWith("-")) throw new Error("Invalid target ref")
const git = (...args) => execFileSync("git", ["-C", source, ...args], { encoding: "utf8", maxBuffer: 30 * 1024 * 1024 }).trim()
const baseline = git("rev-parse", "--verify", `${config.baselineCommit}^{commit}`)
const resolved = git("rev-parse", "--verify", `${target}^{commit}`)
const output = path.join(root, ".launcher-sync")
const stage = path.join(output, "stage")
await mkdir(output, { recursive: true })
await mkdir(stage) // Refuse to overwrite an existing snapshot.
const changelogs = git("ls-tree", "--name-only", resolved).split("\n").filter(name => /^CHANGELOG(?:-[A-Za-z0-9.-]+)?\.md$/i.test(name))
const paths = ["components", "packages", "src", "lib", "assets", "public", "docs", "electron/preload.ts", "electron/main", "package.json", "pnpm-lock.yaml", ...changelogs].filter(p => {
  try { return !!git("ls-tree", resolved, "--", p) } catch { return false }
})
// Materialize the archive before extraction: avoid races between child-process
// close events and stream completion, and surface the actual command error.
const archivePath = path.join(output, "upstream.tar")
try {
  execFileSync("git", ["-C", source, "archive", "--format=tar", `--output=${archivePath}`, resolved, ...paths], { stdio: "inherit" })
  execFileSync("tar", ["-xf", archivePath, "-C", stage], { stdio: "inherit" })
} finally { await rm(archivePath, { force: true }) }
const lines = git("diff", "--name-status", "--no-renames", baseline, resolved).split("\n").filter(Boolean)
const changes = lines.map(line => { const [status, ...name] = line.split("\t"); return { status, path: name.join("\t") } })
const groups = { renderer: 0, packages: 0, ipc: 0, docs: 0, other: 0 }
for (const { path: file } of changes) {
  if (file.startsWith("packages/")) groups.packages++
  else if (file.startsWith("components/") || file.startsWith("src/") || file.startsWith("lib/")) groups.renderer++
  else if (file.startsWith("electron/")) groups.ipc++
  else if (file.startsWith("docs/") || /CHANGELOG|README/.test(file)) groups.docs++
  else groups.other++
}
const pkg = JSON.parse(git("show", `${resolved}:package.json`))
const report = { upstream: config.upstream, baselineTag: config.baselineTag, baselineCommit: baseline, targetRef: target, targetCommit: resolved, targetVersion: pkg.version, changes, groups, warning: config.baselineNote }
await writeFile(path.join(output, "report.json"), JSON.stringify(report, null, 2) + "\n")
console.log(`Prepared ${target} (${resolved}): ${changes.length} changed files. Live demo was not overwritten.`)
console.log(JSON.stringify(groups))
