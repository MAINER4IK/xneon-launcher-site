import { test } from 'node:test'
import assert from 'node:assert/strict'
import { execFileSync,spawnSync } from 'node:child_process'
import { mkdtempSync,mkdirSync,writeFileSync,readFileSync,rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
const script=fileURLToPath(new URL('../apply-launcher-resume.mjs',import.meta.url))
function git(cwd,...args){return execFileSync('git',args,{cwd,encoding:'utf8'})}
function fixture({forbidden=false,mismatch=false}={}){
 const work=mkdtempSync(path.join(tmpdir(),'xneon-resume-'))
 try{
  const source=path.join(work,'source'),target=path.join(work,'target');mkdirSync(source);mkdirSync(target);git(source,'init','-q');git(source,'config','core.autocrlf','false');git(source,'config','user.name','Fixture');git(source,'config','user.email','fixture@example.test');mkdirSync(path.join(source,'src'));mkdirSync(path.join(source,'.github'));writeFileSync(path.join(source,'src/example.ts'),'before\n');writeFileSync(path.join(source,'.github/private.txt'),'before\n');git(source,'add','.');git(source,'commit','-qm','base');const archive=path.join(work,'base.tar');git(source,'archive',`--output=${archive}`,'HEAD');execFileSync('tar',['-xf',archive,'-C',target]);git(target,'init','-q');git(target,'config','core.autocrlf','false');writeFileSync(path.join(source,'src/example.ts'),'after\n');if(forbidden)writeFileSync(path.join(source,'.github/private.txt'),'after\n');git(source,'add','-A');const patch=git(source,'diff','--cached','--binary','--no-renames');const resume=path.join(target,'.launcher-sync/resume');mkdirSync(resume,{recursive:true});const report={upstream:'fixture/repo',baselineTag:'v1.0.6',baselineCommit:'a'.repeat(40),targetRef:'v1.0.7',targetCommit:'b'.repeat(40)};writeFileSync(path.join(resume,'report.json'),JSON.stringify(report));writeFileSync(path.join(resume,'merge-report.json'),JSON.stringify({automatic:[],conflicts:[],ignored:[]}));writeFileSync(path.join(resume,'unfinished.patch'),patch);writeFileSync(path.join(target,'.launcher-sync/report.json'),JSON.stringify({...report,targetCommit:mismatch?'c'.repeat(40):report.targetCommit}));const result=spawnSync(process.execPath,[script,'.launcher-sync/resume'],{cwd:target,encoding:'utf8',timeout:30000});return {status:result.status,stderr:result.stderr,content:readFileSync(path.join(target,'src/example.ts'),'utf8')}
 }finally{rmSync(work,{recursive:true,force:true,maxRetries:3,retryDelay:50})}
}
test('applies a matching unfinished patch',()=>{const r=fixture();assert.equal(r.status,0,r.stderr);assert.equal(r.content,'after\n')})
test('rejects mismatched release before applying anything',()=>{const r=fixture({mismatch:true});assert.notEqual(r.status,0);assert.match(r.stderr,/mismatch/);assert.equal(r.content,'before\n')})
test('rejects an out-of-scope file before applying anything',()=>{const r=fixture({forbidden:true});assert.notEqual(r.status,0);assert.match(r.stderr,/outside the site scope/);assert.equal(r.content,'before\n')})
