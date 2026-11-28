#!/usr/bin/env node
import { readFileSync } from 'node:fs'
import { pathToFileURL } from 'node:url'

// Check server-rendered same-page anchors after Next.js has generated the home page.
export function missingHomepageAnchors(html) {
  const tags=html.match(/<[a-zA-Z][\w:-]*\b(?:"[^"]*"|'[^']*'|[^'">])*>/g)||[]
  const ids=new Set(), links=[]
  for(const tag of tags) {
    const id=tag.match(/(?:^|\s)(?:id|name)\s*=\s*["']([^"']+)["']/i)
    if(id) ids.add(id[1])
    if(!/^<a(?:\s|>)/i.test(tag)) continue
    const href=tag.match(/(?:^|\s)href\s*=\s*["']([^"']+)["']/i)?.[1]
    if (!href || !/^(?:\/)?#[^#]/.test(href)) continue
    try { links.push(decodeURIComponent(href.slice(href.indexOf('#')+1))) } catch { links.push(href.slice(href.indexOf('#')+1)) }
  }
  return [...new Set(links.filter(id=>!ids.has(id)))].sort()
}
if (process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href) {
  const file=process.argv[2] || '.next/server/app/index.html'
  const missing=missingHomepageAnchors(readFileSync(file,'utf8'))
  if(missing.length) { console.error(`Homepage links reference missing anchors: ${missing.map(x=>'#'+x).join(', ')}`); process.exitCode=1 }
  else console.log('Homepage same-page anchors resolve')
}
