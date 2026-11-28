import { useCallback, useEffect, useState } from "react"
import { I18nextProvider } from "react-i18next"
import { ThemeRegistryProvider } from "@xn/components/launcher/settings/theme-store"
import { ActivityCenterProvider } from "./ActivityCenterContext"
import { Launcher } from '@xn/components/launcher/launcher'
import type { TabId } from '@xn/components/launcher/sidebar'
import { LaunchLogsProvider } from "./LaunchLogsContext"
import { AccountsProvider } from './AccountsContext'
import { TitleBar } from './TitleBar'
import i18n, { initI18n } from './i18n'
import { ShareEntryHandler } from '@xn/components/launcher/instance/shared/share-entry-handler'
import { ShareInstallProgress } from '@xn/components/launcher/instance/shared/share-install-progress'

export function App({ initialTab = "home", hideTitleBar = false, hideSidebar = false }: { initialTab?: TabId; hideTitleBar?: boolean; hideSidebar?: boolean }) {
  const notifyReady = useCallback(() => window.dispatchEvent(new Event('app:hydrated')), [])
  const [modulesReady, setModulesReady] = useState(false)

  useEffect(() => {
    let cancelled = false
    void initI18n()
      .catch((error) => {
        // Не оставляем UI навсегда в состоянии загрузки: i18n не критичен для старта.
        console.error("[i18n] init failed, falling back to raw keys:", error)
      })
      .then(() => {
        if (!cancelled) setModulesReady(true)
      })
    return () => {
      cancelled = true
    }
  }, [])

  return (
    <I18nextProvider i18n={i18n}>
      <ThemeRegistryProvider>
        <ActivityCenterProvider>
          <AccountsProvider>
            <LaunchLogsProvider>
              <div data-ui="app-div-1" className="flex h-full flex-col overflow-hidden bg-background text-foreground">
                {!hideTitleBar && <TitleBar />}
                <div data-ui="app-div-2" className="flex-1 overflow-hidden">
                  {modulesReady && <Launcher initialTab={initialTab} hideSidebar={hideSidebar} onReady={notifyReady} />}
                  <ShareEntryHandler />
                  <ShareInstallProgress />
                </div>
              </div>
            </LaunchLogsProvider>
          </AccountsProvider>
        </ActivityCenterProvider>
      </ThemeRegistryProvider>
    </I18nextProvider>
  )
}
