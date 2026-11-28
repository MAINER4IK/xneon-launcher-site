import { chromium } from "playwright"

async function check() {
  const browser = await chromium.launch()
  const page = await browser.newPage()

  page.on("console", (msg) => {
    console.log(`[${msg.type()}]`, msg.text())
  })
  page.on("pageerror", (err) => {
    console.error("[PAGEERROR]", err)
  })

  await page.goto("http://localhost:3000", { waitUntil: "domcontentloaded" })
  await page.waitForTimeout(2500)

  const debugInfo = await page.evaluate(() => {
    const demo = document.querySelector("#launcher-demo-root")
    return {
      hasDemo: Boolean(demo),
    }
  })
  console.log("Debug info:", debugInfo)
  await browser.close()
}

check().catch(console.error)
