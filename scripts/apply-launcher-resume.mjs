#!/usr/bin/env node
import { execFileSync } from 'node:child_process'
import { readFileSync, writeFileSync, existsSync } from 'node:fs'
import path from 'node:path'

const dir=process.argv[2] || '.launcher-sync/resume'
const current=JSON.parse(readFileSync('.launcher-sync/report.json','utf8'))
const previous=JSON.parse(readFileSync(path.join(dir,'report.json'),'utf8'))
for(const key of ['upstream','baselineTag','baselineCommit','targetRef','targetCommit']) {
  if (!current[key] || current[key]!==previous[key]) throw new Error(`Resume report mismatch: ${key}`)
}
const merge=JSON.parse(readFileSync(path.join(dir,'merge-report.json'),'utf8'))
if(!Array.isArray(merge.automatic)||!Array.isArray(merge.conflicts)||!Array.isArray(merge.ignored)) throw new Error('Invalid resume merge report')
const proposal=existsSync(path.join(dir,'update.patch'))
const patch=path.join(dir,proposal?'update.patch':'unfinished.patch')
const content=readFileSync(patch,'utf8')
if(/^(?:rename|copy) (?:from|to) /m.test(content)) throw new Error('Resume patch must not contain renames or copies')
const stat=execFileSync('git',['apply','--numstat','-z',patch],{encoding:'utf8',maxBuffer:20*1024*1024})
const allowed=p=>(proposal && p==='.github/launcher-sync.json')||p==='package.json'||p==='package-lock.json'||p==='tsconfig.json'||p.startsWith('src/')||p.startsWith('public/')
const files=stat.split('\0').filter(Boolean).map(row=>{const a=row.indexOf('\t'),b=row.indexOf('\t',a+1);if(a<0||b<0)throw new Error('Malformed patch stat');return row.slice(b+1)})
if(!files.length||files.some(p=>!p||p.includes('\\')||p.split('/').includes('..')||!allowed(p))) throw new Error('Resume patch includes paths outside the site scope')
const excludes=proposal?['--exclude=.github/launcher-sync.json']:[]
execFileSync('git',['apply','--check',...excludes,patch],{stdio:'inherit'})
execFileSync('git',['apply',...excludes,patch],{stdio:'inherit'})
writeFileSync('.launcher-sync/merge-report.json',JSON.stringify(merge,null,2)+'\n')
console.log(`Resumed ${current.baselineTag} → ${current.targetRef}: ${files.length} changed files`)
