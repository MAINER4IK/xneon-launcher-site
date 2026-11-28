#!/usr/bin/env node
import { execFileSync } from "node:child_process"
import { readFileSync } from "node:fs"
const patch = process.argv[2]
if (!patch) throw new Error("Expected patch file")
// git apply --numstat reports only the destination of a rename. Reject them
// explicitly; the producer emits ordinary additions/deletions with --no-renames.
const patchText = readFileSync(patch, "utf8")
if (/^(?:rename|copy) (?:from|to) /m.test(patchText)) throw new Error("Renames and copies are unsupported; regenerate patch with --no-renames")
const text = execFileSync("git", ["apply", "--numstat", "-z", patch], { encoding: "utf8", maxBuffer: 20 * 1024 * 1024 })
// With -z, Git represents renames/copies as an empty path followed by both
// old and new names. Validate both, not just the destination.
const entries = text.split("\0")
const paths = []
for (let i = 0; i < entries.length; i++) {
  const row = entries[i]
  if (!row) continue
  const first = row.indexOf("\t"), second = row.indexOf("\t", first + 1)
  if (first < 0 || second < 0) throw new Error("Malformed patch numstat")
  const name = row.slice(second + 1)
  if (name) paths.push(name)
  else {
    const oldName = entries[++i], newName = entries[++i]
    if (!oldName || !newName) throw new Error("Malformed rename in patch numstat")
    paths.push(oldName, newName)
  }
}
const allowed = p => p === ".github/launcher-sync.json" || p === "package.json" || p === "package-lock.json" || p === "tsconfig.json" || p.startsWith("src/") || p.startsWith("public/")
if (!paths.length || paths.some(p => !p || p.includes("\\") || p.split("/").includes("..") || !allowed(p))) throw new Error(`Patch includes disallowed paths: ${paths.filter(p => !allowed(p)).join(", ")}`)
if (!paths.includes(".github/launcher-sync.json")) throw new Error("Patch does not update reviewed upstream version")
execFileSync("git", ["apply", "--check", patch], { stdio: "inherit" })
execFileSync("git", ["apply", patch], { stdio: "inherit" })
const config = JSON.parse(readFileSync(".github/launcher-sync.json", "utf8"))
const target = process.env.UPSTREAM_COMMIT
const tag = process.env.UPSTREAM_TAG
if (!target || !tag || config.baselineCommit !== target || config.baselineTag !== tag) throw new Error("Patch baseline must match the checked upstream release")
console.log(`Validated patch for ${tag} (${target}): ${paths.length} files`)
