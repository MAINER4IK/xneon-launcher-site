#!/usr/bin/env node
import { readdirSync, readFileSync } from 'node:fs'
import path from 'node:path'
import { pathToFileURL } from 'node:url'
import ts from 'typescript'

export function bodyPortalLines(source, filename='file.tsx') {
  const file=ts.createSourceFile(filename,source,ts.ScriptTarget.Latest,true,filename.endsWith('.tsx')?ts.ScriptKind.TSX:ts.ScriptKind.TS)
  const lines=[]
  const visit=node=>{
    if(ts.isCallExpression(node) && node.arguments.length>=2) {
      const fn=node.expression
      const isPortal=(ts.isIdentifier(fn)&&fn.text==='createPortal')||(ts.isPropertyAccessExpression(fn)&&fn.name.text==='createPortal')
      let target=node.arguments[1]
      while(ts.isParenthesizedExpression(target)||ts.isAsExpression(target)||ts.isNonNullExpression(target)) target=target.expression
      if(isPortal&&ts.isPropertyAccessExpression(target)&&ts.isIdentifier(target.expression)&&target.expression.text==='document'&&target.name.text==='body') lines.push(file.getLineAndCharacterOfPosition(node.getStart(file)).line+1)
    }
    ts.forEachChild(node,visit)
  }
  visit(file);return lines
}
export function desktopProtocolLines(source, filename='file.tsx') {
  const file=ts.createSourceFile(filename,source,ts.ScriptTarget.Latest,true,filename.endsWith('.tsx')?ts.ScriptKind.TSX:ts.ScriptKind.TS)
  const lines=[]
  const visit=node=>{
    if ((ts.isStringLiteral(node)||ts.isNoSubstitutionTemplateLiteral(node)||ts.isTemplateHead(node)) && /^(?:avatar|skin|cape):\/\//i.test(node.text)) lines.push(file.getLineAndCharacterOfPosition(node.getStart(file)).line+1)
    ts.forEachChild(node,visit)
  }
  visit(file);return lines
}
export function hasDemoAppEntry(source) {
  const file=ts.createSourceFile('launcher-demo.tsx',source,ts.ScriptTarget.Latest,true,ts.ScriptKind.TSX)
  let appName, providerName, rendered=false
  const visit=node=>{
    if(ts.isImportDeclaration(node) && ts.isStringLiteral(node.moduleSpecifier) && node.moduleSpecifier.text==='./xn/src/App') {
      const bindings=node.importClause?.namedBindings
      if(bindings && ts.isNamedImports(bindings)) appName=bindings.elements.find(e=>(e.propertyName?.text||e.name.text)==='App')?.name.text
    }
    if(ts.isImportDeclaration(node) && ts.isStringLiteral(node.moduleSpecifier) && node.moduleSpecifier.text==='./portal-context') {
      const bindings=node.importClause?.namedBindings
      if(bindings && ts.isNamedImports(bindings)) providerName=bindings.elements.find(e=>(e.propertyName?.text||e.name.text)==='LauncherPortalProvider')?.name.text
    }
    ts.forEachChild(node,visit)
  }
  visit(file)
  const findRender=node=>{
    if((ts.isJsxOpeningElement(node)||ts.isJsxSelfClosingElement(node)) && ts.isIdentifier(node.tagName) && node.tagName.text===appName) {
      let parent=node.parent
      while(parent) {
        if(ts.isJsxElement(parent) && ts.isIdentifier(parent.openingElement.tagName) && parent.openingElement.tagName.text===providerName) rendered=true
        parent=parent.parent
      }
    }
    ts.forEachChild(node,findRender)
  }
  findRender(file)
  return Boolean(appName && providerName && rendered)
}
export function scanDemoPortals(root) {
  const findings=[]
  function walk(dir) {
    for(const entry of readdirSync(dir,{withFileTypes:true})) {
      if(entry.isSymbolicLink()) continue
      const file=path.join(dir,entry.name)
      if(entry.isDirectory()) walk(file)
      else if(/\.(?:ts|tsx)$/.test(entry.name)) {
        const source=readFileSync(file,'utf8'), name=path.relative(root,file).replaceAll('\\','/')
        for(const line of bodyPortalLines(source,file)) findings.push({file:name,line,reason:'portal targets document.body instead of its demo window'})
        for(const line of desktopProtocolLines(source,file)) findings.push({file:name,line,reason:'desktop-only image protocol cannot load in a browser'})
      }
    }
  }
  walk(root);return findings
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href) {
  const dir=process.argv[2]||'src/launcher-demo/xn/components'
  const found=scanDemoPortals(dir)
  if(!process.argv[2] && !hasDemoAppEntry(readFileSync('src/launcher-demo/launcher-demo.tsx','utf8'))) found.push({file:'src/launcher-demo/launcher-demo.tsx',line:1,reason:'demo must render App inside LauncherPortalProvider to mount contexts and keep dialogs inside the demo'})
  if(found.length){for(const item of found)console.error(`${item.file}:${item.line}: ${item.reason}`);process.exitCode=1}
  else console.log('No direct document.body portals or desktop-only image protocols in launcher demo components')
}
