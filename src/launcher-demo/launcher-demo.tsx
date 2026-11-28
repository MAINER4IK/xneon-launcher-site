"use client"

import { useEffect, useState } from "react"
import { installDemoElectrobunAPI } from "./xn-mock/electron-api"
import { App } from "./xn/src/App"
import { LauncherPortalProvider } from "./portal-context"
import { DemoCompactContext } from "./demo-mode-context"
import type { TabId } from "./xn/components/launcher/sidebar"

// Инициализируем мок electrobunAPI до рендеринга на клиенте
if (typeof window !== "undefined") {
  installDemoElectrobunAPI()
}

export interface LauncherDemoProps {
  initialTab?: TabId
  hideTitleBar?: boolean
  hideSidebar?: boolean
  /** Узкое превью: подписи главных кнопок скрываются, остаются иконки. */
  compact?: boolean
  className?: string
}

export default function LauncherDemo({
  initialTab = "home",
  hideTitleBar = false,
  hideSidebar = false,
  compact = false,
  className,
}: LauncherDemoProps) {
  const [mounted, setMounted] = useState(false)

  useEffect(() => {
    installDemoElectrobunAPI()
    setMounted(true)
  }, [])

  if (!mounted) {
    return (
      <div className="flex h-full w-full items-center justify-center bg-background text-muted-foreground">
        <div className="h-6 w-6 animate-spin rounded-full border-2 border-primary border-t-transparent" />
      </div>
    )
  }

  return (
    <div
      data-xnl-theme-root
      data-xnl-no-titlebar={hideTitleBar ? "true" : undefined}
      data-xnl-compact={compact ? "true" : undefined}
      style={hideTitleBar ? { "--launcher-titlebar-height": "0px" } as React.CSSProperties : undefined}
      className={`relative isolate dark h-full w-full overflow-hidden bg-background text-foreground ${className ?? ""}`}
    >
      <LauncherPortalProvider>
        <DemoCompactContext.Provider value={compact}>
          <App
            initialTab={initialTab}
            hideTitleBar={hideTitleBar}
            hideSidebar={hideSidebar}
          />
        </DemoCompactContext.Provider>
      </LauncherPortalProvider>
    </div>
  )
}
