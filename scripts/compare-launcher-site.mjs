#!/usr/bin/env node
// Compare two extracted site revisions without copying either into the other.
import { createHash } from 'node:crypto'
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs'
import path from 'node:path'

const [reference, candidate]=process.argv.slice(2)
if(!reference || !candidate) throw new Error('Usage: node scripts/compare-launcher-site.mjs <reference> <candidate>')
const areas=['src','public','package.json','package-lock.json','next.config.ts','tsconfig.json']
function snapshot(root) {
  const files=new Map()
  function walk(relative) {
    const absolute=path.join(root,relative)
    if(!existsSync(absolute)) return
    const stat=statSync(absolute)
    if(stat.isDirectory()) {
      for(const entry of readdirSync(absolute,{withFileTypes:true})) if(!entry.isSymbolicLink()) walk(path.join(relative,entry.name))
    } else if(stat.isFile()) files.set(relative.replaceAll('\\','/'),createHash('sha256').update(readFileSync(absolute)).digest('hex'))
  }
  for(const area of areas) walk(area)
  if(!files.size) throw new Error(`No site files found in ${root}`)
  return files
}
const before=snapshot(reference), after=snapshot(candidate)
const missing=[...before.keys()].filter(file=>!after.has(file)).sort()
const extra=[...after.keys()].filter(file=>!before.has(file)).sort()
const different=[...before.keys()].filter(file=>after.has(file)&&before.get(file)!==after.get(file)).sort()
console.log(JSON.stringify({counts:{missing:missing.length,extra:extra.length,different:different.length},missing,extra,different},null,2))
if(missing.length||extra.length||different.length) process.exitCode=1
