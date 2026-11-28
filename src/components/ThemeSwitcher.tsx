"use client"

import { useEffect, useState, useRef } from "react"
import { common, useSiteLanguage } from "@/components/SiteLanguage"
import { IconPalette, IconCheck } from "@tabler/icons-react"
import { presetThemes, applyTheme } from "@/launcher-demo/xn/components/launcher/settings/data"
import type { Theme } from "@/launcher-demo/xn/components/launcher/settings/types"

export default function ThemeSwitcher() {
  const text = common[useSiteLanguage()]
  const [selectedThemeId, setSelectedThemeId] = useState<string>("orange")
  const [isOpen, setIsOpen] = useState(false)
  const menuRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const stored = typeof window !== "undefined" ? localStorage.getItem("theme") || "orange" : "orange"
    setSelectedThemeId(stored)
    const t = presetThemes.find((item) => item.id === stored)
    if (t) applyTheme(t)

    const onThemeChange = (e: Event) => {
      const custom = e as CustomEvent<{ themeId: string; theme?: Theme }>
      const newId = custom.detail?.themeId || localStorage.getItem("theme")
      if (newId) setSelectedThemeId(newId)
    }

    const onApplied = (event: Event) => {
      const theme = (event as CustomEvent<Theme>).detail
      if (theme?.id) setSelectedThemeId(theme.id)
    }
    window.addEventListener("theme:applied", onApplied)
    window.addEventListener("xnl-theme-changed", onThemeChange)
    window.addEventListener("storage", onThemeChange)
    return () => {
      window.removeEventListener("theme:applied", onApplied)
      window.removeEventListener("xnl-theme-changed", onThemeChange)
      window.removeEventListener("storage", onThemeChange)
    }
  }, [])

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setIsOpen(false)
      }
    }
    if (isOpen) {
      document.addEventListener("mousedown", handleClickOutside)
    }
    return () => document.removeEventListener("mousedown", handleClickOutside)
  }, [isOpen])

  const handleSelect = (theme: Theme) => {
    setSelectedThemeId(theme.id)
    localStorage.setItem("theme", theme.id)
    applyTheme(theme)
    window.dispatchEvent(new CustomEvent("xnl-theme-changed", { detail: { themeId: theme.id, theme } }))
    setIsOpen(false)
  }

  const currentTheme = presetThemes.find((t) => t.id === selectedThemeId) || presetThemes[0]

  return (
    <div className="relative" ref={menuRef}>
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        title={text.theme}
        className="flex items-center gap-2 rounded-xl border border-border bg-card/70 px-3 py-2 text-xs font-medium text-foreground transition-all hover:border-primary/40 hover:bg-muted/60 cursor-pointer shadow-sm backdrop-blur-sm"
      >
        <div
          className="h-3.5 w-3.5 rounded-full shadow-[0_0_8px_var(--site-glow-primary)] border border-white/20 shrink-0"
          style={{ backgroundColor: currentTheme.primary }}
        />
        <span className="hidden md:inline">{currentTheme.name}</span>
        <IconPalette size={14} className="text-muted-foreground" />
      </button>

      {isOpen && (
        <div className="absolute right-0 top-full mt-2 w-52 rounded-2xl border border-border bg-popover/95 p-2 shadow-2xl backdrop-blur-xl z-50 animate-in fade-in zoom-in-95 duration-150">
          <div className="px-2.5 py-1.5 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
            {text.themes}
          </div>
          <div className="mt-1 space-y-1">
            {presetThemes.map((theme) => {
              const isActive = theme.id === selectedThemeId
              return (
                <button
                  key={theme.id}
                  type="button"
                  onClick={() => handleSelect(theme)}
                  className={`flex w-full items-center justify-between rounded-xl px-2.5 py-2 text-xs font-medium transition-all cursor-pointer ${
                    isActive
                      ? "bg-primary/15 text-primary font-semibold"
                      : "text-foreground hover:bg-muted"
                  }`}
                >
                  <div className="flex items-center gap-2.5">
                    <div className="flex -space-x-1">
                      <div
                        className="h-4 w-4 rounded-full border border-black/40 shadow-sm"
                        style={{ backgroundColor: theme.primary }}
                      />
                      <div
                        className="h-4 w-4 rounded-full border border-black/40 shadow-sm"
                        style={{ backgroundColor: theme.accent }}
                      />
                    </div>
                    <span>{theme.name}</span>
                  </div>
                  {isActive && <IconCheck size={14} className="text-primary shrink-0" strokeWidth={2.5} />}
                </button>
              )
            })}
          </div>
        </div>
      )}
    </div>
  )
}
