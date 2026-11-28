"use client"

import { useEffect, useState } from "react"
import { common, copy, useSiteLanguage } from "@/components/SiteLanguage"
import { SlideIn } from "@/components/use-in-view"
import { LauncherPortalProvider } from "@/launcher-demo/portal-context"
import { installDemoElectrobunAPI } from "@/launcher-demo/xn-mock/electron-api"
import { InstanceCreateDialog } from "@/launcher-demo/xn/components/launcher/instance/instance-create-dialog"
import { applyTheme, presetThemes } from "@/launcher-demo/xn/components/launcher/settings/data"
import { initI18n } from "@/launcher-demo/xn/src/i18n"

export default function Import() {
  const language = useSiteLanguage()
  const c = copy[language]
  const text = common[language]
  const [ready, setReady] = useState(false)
  const [notice, setNotice] = useState("")
  useEffect(() => {
    installDemoElectrobunAPI()
    let active = true
    void initI18n().finally(() => {
      if (!active) return
      setReady(true)
      requestAnimationFrame(() => {
        const id = localStorage.getItem("theme") || "orange"
        applyTheme(presetThemes.find(theme => theme.id === id) ?? presetThemes[0])
      })
    })
    return () => { active = false }
  }, [])

  return (
    <section id="import" className="px-6 py-20 sm:py-28">
      <SlideIn direction="up" className="mx-auto mb-10 max-w-3xl text-center">
        <span className="rounded-full border border-primary/20 bg-primary/10 px-3 py-1 text-xs font-semibold text-primary">{c.nav[2]}</span>
        <h2 className="mt-5 text-3xl font-bold tracking-tight sm:text-4xl">{c.importTitle}</h2>
        <p className="mt-4 text-muted-foreground">{c.importDesc}</p>
      </SlideIn>
      <SlideIn direction="up" className="mx-auto max-w-2xl">
        <div data-xnl-theme-root className="dark relative overflow-hidden rounded-2xl bg-background text-foreground">
          <LauncherPortalProvider>
            {ready && <InstanceCreateDialog embedded open setOpen={() => {}} onCreate={async () => { setNotice(text.demoNotice) }} onImported={async () => { setNotice(text.demoNotice) }} onImportFile={async () => { setNotice(text.demoNotice) }} />}
          </LauncherPortalProvider>
          {notice && <p role="status" className="px-5 pb-4 text-sm text-muted-foreground">{notice}</p>}
        </div>
      </SlideIn>
    </section>
  )
}
