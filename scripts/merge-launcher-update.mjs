#!/usr/bin/env node
// Merge only upstream changes that map to the browser demo; leave conflicts untouched.
import { execFileSync, spawnSync } from 'node:child_process'
import { readFile, writeFile, mkdir, lstat, mkdtemp, rm, readdir } from 'node:fs/promises'
import path from 'node:path'
import { TextDecoder } from 'node:util'

const root = process.cwd()
const report = JSON.parse(await readFile('.launcher-sync/report.json', 'utf8'))
const upstream = path.resolve('.launcher-upstream')
if (!/^[a-f0-9]{40}$/.test(report.baselineCommit) || !/^[a-f0-9]{40}$/.test(report.targetCommit)) throw new Error('Invalid release commits')
const stage = path.resolve('.launcher-sync/stage')
const output = { automatic: [], conflicts: [], ignored: [] }
const textDecoder = new TextDecoder('utf-8', { fatal: true })
function destination(p) {
  if (!/^[\w.\-/]+$/.test(p) || p.split('/').some(x => !x || x === '.' || x === '..')) return null
  if (/^(components|lib|src|assets)\//.test(p)) return `src/launcher-demo/xn/${p}`
  if (/^packages\/xnlc-[a-z0-9-]+\/src\//.test(p)) return `src/launcher-demo/xn/${p}`
  if (p.startsWith(`docs/screenshots/${report.targetVersion}/`)) return `public/screenshots/${report.targetVersion}/${p.slice(`docs/screenshots/${report.targetVersion}/`.length)}`
  return null
}
async function noSymlinks(file, base) {
  const rel = path.relative(base, file)
  if (rel.startsWith('..') || path.isAbsolute(rel)) throw new Error('Path escapes allowed root')
  let current = base
  for (const part of rel.split(path.sep)) {
    current = path.join(current, part)
    try { if ((await lstat(current)).isSymbolicLink()) throw new Error('Symlink not allowed') }
    catch (e) { if (e.code === 'ENOENT') break; throw e }
  }
}
// Apply the browser demo's established source adaptations to both sides of
// the upstream comparison, so aliases alone do not create false conflicts.
function adaptSource(file, value) {
  if (!value || !/\.(?:ts|tsx|mts|cts)$/.test(file) || file.startsWith('docs/')) return value
  let text
  try { text = textDecoder.decode(value) } catch { return value }
  text = text.replace(/(["'`])@\//g, '$1@xn/')
    .replace(/avatar:\/\/head\//g, '/api/avatar/')
    .replace(/((?:from|import)\s+["']\.[^"']+)\.js(["'])/g, '$1$2')
  return Buffer.from(text, 'utf8')
}
async function maybeRead(file) { try { return await readFile(file) } catch (e) { if (e.code === 'ENOENT') return null; throw e } }
function blob(commit, file) { return execFileSync('git', ['-C', upstream, 'show', `${commit}:${file}`], {maxBuffer:20*1024*1024}) }
const temp = await mkdtemp(path.join(root, '.launcher-sync', 'merge-'))
try {
  for (const change of report.changes) {
    const target = destination(change.path)
    if (!target || !['A','M','D'].includes(change.status)) { output.ignored.push(change.path); continue }
    const localPath = path.resolve(root, target), stagedPath = path.resolve(stage, change.path)
    try {
      await noSymlinks(localPath, root)
      await noSymlinks(stagedPath, stage)
      const local = await maybeRead(localPath)
      const theirs = change.status === 'D' ? null : adaptSource(change.path, await maybeRead(stagedPath))
      if (change.status !== 'D' && !theirs) throw new Error('Missing upstream file')
      if (change.status === 'A') {
        if (local) { if (local.equals(theirs)) output.automatic.push({path:target,action:'already present'}); else output.conflicts.push({path:target,upstream:change.path,reason:'new upstream file already exists locally'}); continue }
        await mkdir(path.dirname(localPath), {recursive:true}); await writeFile(localPath, theirs)
        output.automatic.push({path:target,action:'added'}); continue
      }
      const base = adaptSource(change.path, blob(report.baselineCommit, change.path))
      if (!local) { output.conflicts.push({path:target,upstream:change.path,reason:'file absent from demo'}); continue }
      if (change.status === 'D') {
        if (local.equals(base)) { await rm(localPath); output.automatic.push({path:target,action:'deleted'}); }
        else output.conflicts.push({path:target,upstream:change.path,reason:'upstream deleted a locally adapted file'})
        continue
      }
      if (local.equals(theirs)) { output.automatic.push({path:target,action:'already current'}); continue }
      if (local.equals(base)) { await writeFile(localPath,theirs); output.automatic.push({path:target,action:'updated'}); continue }
      try { for (const value of [base, local, theirs]) { if (value.includes(0)) throw new Error('binary'); textDecoder.decode(value) } }
      catch { output.conflicts.push({path:target,upstream:change.path,reason:'locally adapted binary file'}); continue }
      const files = ['local','base','upstream'].map(x=>path.join(temp,x))
      const usesCRLF = local.includes(Buffer.from('\r\n'))
      await Promise.all([local,base,theirs].map((v,i)=>writeFile(files[i],textDecoder.decode(v).replace(/\r\n/g,'\n'),'utf8')))
      const merged = spawnSync('git',['merge-file','-p',...files],{maxBuffer:20*1024*1024})
      if (merged.status === 0) { const text = merged.stdout.toString('utf8'); await writeFile(localPath, usesCRLF ? text.replace(/\n/g,'\r\n') : text, 'utf8'); output.automatic.push({path:target,action:'merged'}); }
      else output.conflicts.push({path:target,upstream:change.path,reason:merged.status > 0 ? 'overlapping changes' : `merge failed: ${String(merged.stderr || merged.error?.message || '').slice(0,300)}`})
    } catch (e) { output.conflicts.push({path:target,upstream:change.path,reason:e.message}) }
  }
  // Assets can be unchanged upstream but absent from the older browser demo.
  // Copy only assets actually referenced by the transferred TypeScript files.
  const demo = path.join(root, 'src/launcher-demo/xn')
  const referenced = new Set()
  async function collectAssets(dir) {
    for (const entry of await readdir(dir, {withFileTypes:true})) {
      const file = path.join(dir, entry.name)
      if (entry.isSymbolicLink()) continue
      if (entry.isDirectory()) { await collectAssets(file); continue }
      if (!/\.(?:ts|tsx|mts|cts)$/.test(entry.name)) continue
      const text = await readFile(file, 'utf8')
      for (const match of text.matchAll(/["'`]@xn\/assets\/([^"'`?#]+)["'`]/g)) referenced.add(match[1])
    }
  }
  await collectAssets(demo)
  for (const ref of referenced) {
    if (!/^[\w.\-/]+$/.test(ref) || ref.split('/').some(part => !part || part === '.' || part === '..')) continue
    const target = path.join(demo, 'assets', ref), source = path.join(stage, 'assets', ref)
    try {
      await noSymlinks(target,root); await noSymlinks(source,stage)
      if (await maybeRead(target)) continue
      const asset = await maybeRead(source)
      if (!asset) { output.conflicts.push({path:path.relative(root,target),upstream:`assets/${ref}`,reason:'referenced asset missing from upstream snapshot'}); continue }
      await mkdir(path.dirname(target),{recursive:true}); await writeFile(target,asset)
      output.automatic.push({path:path.relative(root,target),action:'added referenced asset'})
    } catch(e) { output.conflicts.push({path:path.relative(root,target),upstream:`assets/${ref}`,reason:e.message}) }
  }
} finally { await rm(temp,{recursive:true,force:true}) }
await writeFile('.launcher-sync/merge-report.json',JSON.stringify(output,null,2)+'\n')
console.log(`Automatic: ${output.automatic.length}; conflicts requiring review: ${output.conflicts.length}; outside demo: ${output.ignored.length}`)
