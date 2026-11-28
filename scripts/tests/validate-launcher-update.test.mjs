import { test } from 'node:test'
import assert from 'node:assert/strict'
import { execFileSync, spawnSync } from 'node:child_process'
import { mkdtempSync, mkdirSync, writeFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const validator = fileURLToPath(new URL('../validate-launcher-update.mjs', import.meta.url))
function git(cwd, ...args) { return execFileSync('git', args, {cwd, encoding:'utf8'}) }
function scenario(source, detectRenames) {
  const work=mkdtempSync(path.join(tmpdir(),'xneon-validator-'))
  try {
    const repo=path.join(work,'source'), target=path.join(work,'target')
    mkdirSync(repo); mkdirSync(target); git(repo,'init','-q'); git(repo,'config','user.name','Fixture'); git(repo,'config','user.email','fixture@example.test')
    mkdirSync(path.join(repo,'.github'),{recursive:true}); mkdirSync(path.join(repo,'src'),{recursive:true})
    writeFileSync(path.join(repo,'.github/launcher-sync.json'),JSON.stringify({baselineTag:'old',baselineCommit:'old'}))
    writeFileSync(path.join(repo,source),'stable content\n'.repeat(40))
    git(repo,'add','.'); git(repo,'commit','-qm','baseline')
    const archive=path.join(work,'baseline.tar'); git(repo,'archive',`--output=${archive}`,'HEAD');execFileSync('tar',['-xf',archive,'-C',target])
    git(repo,'mv',source,'src/renamed.ts')
    writeFileSync(path.join(repo,'.github/launcher-sync.json'),JSON.stringify({baselineTag:'v1.0.7',baselineCommit:'fixture-sha'}))
    git(repo,'add','-A'); const patch=git(repo,'diff','--cached','--binary',detectRenames?'--find-renames':'--no-renames')
    assert.equal(patch.includes('rename from'),detectRenames)
    const patchPath=path.join(work,'update.patch');writeFileSync(patchPath,patch)
    git(target,'init','-q')
    return spawnSync(process.execPath,[validator,patchPath],{cwd:target,encoding:'utf8',env:{...process.env,UPSTREAM_TAG:'v1.0.7',UPSTREAM_COMMIT:'fixture-sha'}})
  } finally { rmSync(work,{recursive:true,force:true,maxRetries:3,retryDelay:50}) }
}
test('accepts allowed changes emitted without rename detection',()=>assert.equal(scenario('src/original.ts',false).status,0))
test('rejects rename from a disallowed path',()=>assert.notEqual(scenario('.github/private.txt',true).status,0))
test('rejects even allowed rename patches until regenerated without renames',()=>assert.notEqual(scenario('src/original.ts',true).status,0))
