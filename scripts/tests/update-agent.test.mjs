import { test } from 'node:test'
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
const agent=fileURLToPath(new URL('../omniroute-update-agent.mjs',import.meta.url))

test('agent checks types after its final edit and does not expose its API key to the compiler',()=>{
  const root=mkdtempSync(path.join(tmpdir(),'xneon-agent-'))
  try {
    for(const dir of ['.launcher-sync','.github/skills/xneon-demo-update','src','node_modules/typescript/bin','scripts']) mkdirSync(path.join(root,dir),{recursive:true})
    writeFileSync(path.join(root,'AGENTS.md'),'Fixture rules')
    writeFileSync(path.join(root,'.github/skills/xneon-demo-update/SKILL.md'),'Fixture skill')
    writeFileSync(path.join(root,'.launcher-sync/report.json'),JSON.stringify({baselineTag:'v1.0.6',targetRef:'v1.0.7',baselineCommit:'0'.repeat(40),targetCommit:'1'.repeat(40),changes:[]}))
    writeFileSync(path.join(root,'.launcher-sync/merge-report.json'),JSON.stringify({automatic:[],conflicts:[]}))
    writeFileSync(path.join(root,'.launcher-sync/portal-before.txt'),'fixture portal diagnostics')
    writeFileSync(path.join(root,'.launcher-sync/typecheck-before.txt'),'src/example.ts(1,1): error TS0000: fixture')
    writeFileSync(path.join(root,'src/example.ts'),'const marker = "old";')
    writeFileSync(path.join(root,'node_modules/typescript/bin/tsc'),'if (process.env.OMNIROUTE_API_KEY) process.exit(2)')
    writeFileSync(path.join(root,'scripts/check-demo-portals.mjs'),'if (process.env.OMNIROUTE_API_KEY) process.exit(2)')
    writeFileSync(path.join(root,'scripts/check-hero-cards.mjs'),'if (process.env.OMNIROUTE_API_KEY) process.exit(2)')
    const preload=`let n=0; const tool=(id,name,args)=>({id,type:'function',function:{name,arguments:JSON.stringify(args)}});
      globalThis.fetch=async (_url,opts)=>{const q=JSON.parse(opts.body);n++;let calls;
      if(n===1) calls=[tool('a','check_types',{}),tool('b','finish',{report:'early',complete:true}),tool('c','edit_file',{path:'src/example.ts',old_text:'old',new_text:'new'})];
      else if(n===2){if(!q.messages.some(m=>m.role==='tool'&&m.content.includes('finish must be the last'))) throw Error('early finish accepted');calls=[tool('d','finish',{report:'stale',complete:true})]}
      else if(n===3){if(!q.messages.at(-1).content.includes('Run check_types')) throw Error('stale check accepted');calls=[tool('e','check_types',{}),tool('portal','check_portals',{})]}
      else calls=[tool('f','finish',{report:'verified',complete:true})];
      return new Response(JSON.stringify({choices:[{message:{role:'assistant',content:null,tool_calls:calls}}]}),{status:200})};`
    const preloadPath=path.join(root,'preload.mjs');writeFileSync(preloadPath,preload)
    const result=spawnSync(process.execPath,['--import',pathToFileURL(preloadPath).href,agent],{cwd:root,encoding:'utf8',env:{...process.env,OMNIROUTE_API_KEY:'fixture-secret'},timeout:30000})
    assert.equal(result.status,0,result.stderr);assert.match(result.stdout,/Type|check_types/)
    assert.equal(readFileSync(path.join(root,'.launcher-sync/result.md'),'utf8'),'verified',result.stdout+'\n'+result.stderr)
    assert.match(readFileSync(path.join(root,'src/example.ts'),'utf8'),/new/)
  } finally { rmSync(root,{recursive:true,force:true,maxRetries:3,retryDelay:50}) }
})

test('agent cannot report success when type checking fails',()=>{
  const root=mkdtempSync(path.join(tmpdir(),'xneon-agent-failure-'))
  try {
    for(const dir of ['.launcher-sync','.github/skills/xneon-demo-update','node_modules/typescript/bin']) mkdirSync(path.join(root,dir),{recursive:true})
    writeFileSync(path.join(root,'AGENTS.md'),'Fixture rules')
    writeFileSync(path.join(root,'.github/skills/xneon-demo-update/SKILL.md'),'Fixture skill')
    writeFileSync(path.join(root,'.launcher-sync/report.json'),JSON.stringify({baselineTag:'v1.0.6',targetRef:'v1.0.7',baselineCommit:'0'.repeat(40),targetCommit:'1'.repeat(40),changes:[]}))
    writeFileSync(path.join(root,'.launcher-sync/merge-report.json'),JSON.stringify({automatic:[],conflicts:[]}))
    writeFileSync(path.join(root,'.launcher-sync/portal-before.txt'),'fixture portal diagnostics')
    writeFileSync(path.join(root,'.launcher-sync/typecheck-before.txt'),'fixture diagnostics')
    writeFileSync(path.join(root,'node_modules/typescript/bin/tsc'),'console.error("fixture TS1005"); process.exit(1)')
    const preload=`let n=0;globalThis.fetch=async (_url,opts)=>{const q=JSON.parse(opts.body);n++;let name,args;if(n===1){name='check_types';args={}}else if(n===2){if(!q.messages.at(-1).content.includes('TS1005'))throw Error('diagnostic missing');name='finish';args={report:'incorrect',complete:true}}else{if(!q.messages.at(-1).content.includes('Run check_types'))throw Error('failed check was accepted');name='finish';args={report:'unfinished fixture',complete:false}}return new Response(JSON.stringify({choices:[{message:{role:'assistant',content:null,tool_calls:[{id:'call'+n,type:'function',function:{name,arguments:JSON.stringify(args)}}]}}]}),{status:200})}`
    const preloadPath=path.join(root,'preload.mjs');writeFileSync(preloadPath,preload)
    const result=spawnSync(process.execPath,['--import',pathToFileURL(preloadPath).href,agent],{cwd:root,encoding:'utf8',env:{...process.env,OMNIROUTE_API_KEY:'fixture-secret'},timeout:30000})
    assert.notEqual(result.status,0);assert.match(result.stderr,/Agent reported incomplete/)
    assert.equal(readFileSync(path.join(root,'.launcher-sync/result.md'),'utf8'),'unfinished fixture')
  } finally { rmSync(root,{recursive:true,force:true,maxRetries:3,retryDelay:50}) }
})

test('agent cannot report success while demo portals target the page body',()=>{
  const root=mkdtempSync(path.join(tmpdir(),'xneon-agent-portal-'))
  try {
    for(const dir of ['.launcher-sync','.github/skills/xneon-demo-update','node_modules/typescript/bin','scripts']) mkdirSync(path.join(root,dir),{recursive:true})
    writeFileSync(path.join(root,'AGENTS.md'),'Fixture rules')
    writeFileSync(path.join(root,'.github/skills/xneon-demo-update/SKILL.md'),'Fixture skill')
    writeFileSync(path.join(root,'.launcher-sync/report.json'),JSON.stringify({baselineTag:'v1.0.6',targetRef:'v1.0.7',baselineCommit:'0'.repeat(40),targetCommit:'1'.repeat(40),changes:[]}))
    writeFileSync(path.join(root,'.launcher-sync/merge-report.json'),JSON.stringify({automatic:[],conflicts:[]}))
    writeFileSync(path.join(root,'.launcher-sync/typecheck-before.txt'),'')
    writeFileSync(path.join(root,'.launcher-sync/portal-before.txt'),'launcher/example.tsx:1: portal targets document.body')
    writeFileSync(path.join(root,'node_modules/typescript/bin/tsc'),'process.exit(0)')
    writeFileSync(path.join(root,'scripts/check-demo-portals.mjs'),'console.error("portal targets document.body"); process.exit(1)')
    const preload=`let n=0;globalThis.fetch=async (_url,opts)=>{const q=JSON.parse(opts.body);n++;let name,args;if(n===1){name='check_types';args={}}else if(n===2){name='check_portals';args={}}else if(n===3){if(!q.messages.at(-1).content.includes('portal targets'))throw Error('portal diagnostic missing');name='finish';args={report:'incorrect',complete:true}}else{if(!q.messages.at(-1).content.includes('check_portals'))throw Error('failed portal check accepted');name='finish';args={report:'portal fixture incomplete',complete:false}}return new Response(JSON.stringify({choices:[{message:{role:'assistant',content:null,tool_calls:[{id:'call'+n,type:'function',function:{name,arguments:JSON.stringify(args)}}]}}]}),{status:200})}`
    const preloadPath=path.join(root,'preload.mjs');writeFileSync(preloadPath,preload)
    const result=spawnSync(process.execPath,['--import',pathToFileURL(preloadPath).href,agent],{cwd:root,encoding:'utf8',env:{...process.env,OMNIROUTE_API_KEY:'fixture-secret'},timeout:30000})
    assert.notEqual(result.status,0);assert.match(result.stderr,/Agent reported incomplete/)
    assert.equal(readFileSync(path.join(root,'.launcher-sync/result.md'),'utf8'),'portal fixture incomplete')
  } finally { rmSync(root,{recursive:true,force:true,maxRetries:3,retryDelay:50}) }
})

test('agent receives hero card failures and cannot claim success',()=>{
  const root=mkdtempSync(path.join(tmpdir(),'xneon-agent-hero-'))
  try {
    for(const dir of ['.launcher-sync','.github/skills/xneon-demo-update','node_modules/typescript/bin','scripts']) mkdirSync(path.join(root,dir),{recursive:true})
    writeFileSync(path.join(root,'AGENTS.md'),'Fixture rules')
    writeFileSync(path.join(root,'.github/skills/xneon-demo-update/SKILL.md'),'Fixture skill')
    writeFileSync(path.join(root,'.launcher-sync/report.json'),JSON.stringify({baselineTag:'v1.0.6',targetRef:'v1.0.7',baselineCommit:'0'.repeat(40),targetCommit:'1'.repeat(40),changes:[]}))
    writeFileSync(path.join(root,'.launcher-sync/merge-report.json'),JSON.stringify({automatic:[],conflicts:[]}))
    writeFileSync(path.join(root,'.launcher-sync/typecheck-before.txt'),'')
    writeFileSync(path.join(root,'.launcher-sync/portal-before.txt'),'')
    writeFileSync(path.join(root,'node_modules/typescript/bin/tsc'),'process.exit(0)')
    writeFileSync(path.join(root,'scripts/check-demo-portals.mjs'),'process.exit(0)')
    writeFileSync(path.join(root,'scripts/check-hero-cards.mjs'),'console.error("Hero cards changed"); process.exit(1)')
    const preload=`let n=0;globalThis.fetch=async (_url,opts)=>{const q=JSON.parse(opts.body);n++;let name,args;if(n===1){name='check_types';args={}}else if(n===2){name='check_portals';args={}}else if(n===3){if(!q.messages.at(-1).content.includes('Hero cards changed'))throw Error('hero diagnostic missing');name='finish';args={report:'incorrect',complete:true}}else{if(!q.messages.at(-1).content.includes('check_portals'))throw Error('failed hero check accepted');name='finish';args={report:'hero fixture incomplete',complete:false}}return new Response(JSON.stringify({choices:[{message:{role:'assistant',content:null,tool_calls:[{id:'call'+n,type:'function',function:{name,arguments:JSON.stringify(args)}}]}}]}),{status:200})}`
    const preloadPath=path.join(root,'preload.mjs');writeFileSync(preloadPath,preload)
    const result=spawnSync(process.execPath,['--import',pathToFileURL(preloadPath).href,agent],{cwd:root,encoding:'utf8',env:{...process.env,OMNIROUTE_API_KEY:'fixture-secret'},timeout:30000})
    assert.notEqual(result.status,0);assert.match(result.stderr,/Agent reported incomplete/)
    assert.equal(readFileSync(path.join(root,'.launcher-sync/result.md'),'utf8'),'hero fixture incomplete')
  } finally { rmSync(root,{recursive:true,force:true,maxRetries:3,retryDelay:50}) }
})
