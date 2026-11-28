#!/usr/bin/env node
import { chromium } from 'playwright'

const url=process.env.SMOKE_URL || 'http://127.0.0.1:3000/'
const browser=await chromium.launch({headless:true,...(process.env.SMOKE_BROWSER_CHANNEL?{channel:process.env.SMOKE_BROWSER_CHANNEL}:{})})
try {
  const page=await browser.newPage({viewport:{width:1440,height:900}})
  const errors=[]
  page.on('pageerror',error=>errors.push(error.message))
  page.on('console',message=>{if(message.type()==='error' && /ErrorBoundary|must be used inside .*Provider/.test(message.text())) errors.push(message.text())})
  await page.goto(url,{waitUntil:'domcontentloaded',timeout:60000})
  await page.locator('#screenshot').scrollIntoViewIfNeeded()
  const demo=page.locator('#screenshot [data-xnl-theme-root]').first()
  await demo.waitFor({state:'visible',timeout:30000})
  await page.waitForFunction(()=>{const root=document.querySelector('#screenshot [data-xnl-theme-root]');return root && root.innerText.length>100},{timeout:30000})
  await page.waitForTimeout(2000)
  if(errors.length) throw new Error(`Launcher demo runtime errors:\n${errors.join('\n')}`)
  await demo.getByRole('button',{name:/MAINER4IK/i}).first().click()
  const dialog=demo.locator('[role="dialog"]').first()
  await dialog.waitFor({state:'visible',timeout:10000})
  const demoBox=await demo.boundingBox(), dialogBox=await dialog.boundingBox()
  if(!demoBox || !dialogBox || dialogBox.x < demoBox.x-1 || dialogBox.y < demoBox.y-1 || dialogBox.x+dialogBox.width > demoBox.x+demoBox.width+1 || dialogBox.y+dialogBox.height > demoBox.y+demoBox.height+1) throw new Error('Account dialog extends outside the demo window')
  await page.setViewportSize({width:390,height:844})
  await page.reload({waitUntil:'domcontentloaded'})
  await page.locator('#screenshot').scrollIntoViewIfNeeded()
  const mobileImage=page.locator('#screenshot img:visible').first()
  await mobileImage.waitFor({state:'visible',timeout:30000})
  await mobileImage.evaluate(image=>image.decode())
  if(errors.length) throw new Error(`Launcher demo runtime errors:\n${errors.join('\n')}`)
  console.log('Desktop demo mounted without provider errors; mobile preview image loaded')
} finally {await browser.close()}
