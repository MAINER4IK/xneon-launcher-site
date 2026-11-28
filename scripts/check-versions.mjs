import { chromium } from "playwright"

async function main() {
  const browser = await chromium.launch()
  const page = await browser.newPage()
  
  page.on("console", (msg) => {
    if (msg.type() === "error" || msg.text().includes("key")) {
      console.log("[CONSOLE]", msg.text())
    }
  })

  await page.goto("http://localhost:3000", { waitUntil: "domcontentloaded" })
  await page.waitForTimeout(2000)

  const versionsInfo = await page.evaluate(async () => {
    const api = window.electronAPI
    const res = await api?.getMinecraftVersions()
    return {
      versions: res,
    }
  })
  console.log("electronAPI versions count:", versionsInfo.versions?.length)
  console.log("Sample versions:", versionsInfo.versions?.slice(0, 5))

  await browser.close()
}

main().catch(console.error)
