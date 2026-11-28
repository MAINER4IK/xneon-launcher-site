"use client"

import { useEffect, useState } from "react"
import LauncherDemo from "@/launcher-demo/launcher-demo"

export default function Preview() {
  const [isMaximized, setIsMaximized] = useState(false)

  useEffect(() => {
    const handleToggle = () => setIsMaximized((prev) => !prev)
    const handleClose = () => setIsMaximized(false)

    window.addEventListener("launcher:toggle-maximize", handleToggle)
    window.addEventListener("launcher:close", handleClose)
    window.addEventListener("launcher:minimize", handleClose)

    return () => {
      window.removeEventListener("launcher:toggle-maximize", handleToggle)
      window.removeEventListener("launcher:close", handleClose)
      window.removeEventListener("launcher:minimize", handleClose)
    }
  }, [])

  useEffect(() => {
    if (!isMaximized) return
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setIsMaximized(false)
    }
    window.addEventListener("keydown", handleKeyDown)
    return () => window.removeEventListener("keydown", handleKeyDown)
  }, [isMaximized])

  return (
    <section id="preview" className="relative mx-auto max-w-[1380px] 2xl:max-w-[1460px] px-4 sm:px-6 lg:px-8 py-24">
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(color-mix(in_srgb,var(--primary)_8%,transparent)_1px,transparent_1px)] bg-[size:64px_64px] [mask-image:radial-gradient(ellipse_50%_50%_at_50%_50%,black_40%,transparent_70%)]" />

      <div className="mx-auto mb-12 max-w-2xl text-center">
        <span className="mb-4 inline-block rounded-full border border-primary/20 bg-primary/5 px-3 py-1 text-[11px] font-medium text-primary">
          Интерактивное демо
        </span>
        <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">
          Интерфейс Xneon Launcher
        </h2>
        <p className="mt-3 text-sm text-muted-foreground">
          Опробуйте все 9 разделов лаунчера вживую: переключайте вкладки, темы, создавайте серверы и настраивайте параметры прямо в браузере
        </p>
      </div>

      {isMaximized && (
        <div
          className="fixed inset-0 z-[90] bg-black/70 backdrop-blur-sm transition-opacity"
          onClick={() => setIsMaximized(false)}
        />
      )}

      <div
        className={
          isMaximized
            ? "fixed inset-2 md:inset-5 z-[100] h-[calc(100vh-1rem)] md:h-[calc(100vh-2.5rem)] rounded-2xl border border-border bg-gradient-to-b from-card/95 to-card/90 p-1 shadow-[0_0_60px_rgba(0,0,0,0.85)] transition-all duration-300"
            : "relative h-[580px] sm:h-[700px] md:h-[820px] lg:h-[900px] xl:h-[920px] w-full rounded-2xl border border-border bg-gradient-to-b from-card/50 to-card/20 p-1 shadow-2xl transition-all duration-300"
        }
      >
        <div className="h-full overflow-hidden rounded-xl bg-background">
          <LauncherDemo />
        </div>
      </div>

      <p className="mt-4 text-center text-xs text-muted-foreground">
        * Полноценный интерфейс Xneon Launcher прямо в браузере с живым mock runtime
      </p>
    </section>
  )
}
