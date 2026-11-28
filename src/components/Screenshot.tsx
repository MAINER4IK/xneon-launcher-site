"use client"

import { useEffect, useState } from "react"
import Image from "next/image"
import { copy, useSiteLanguage } from "@/components/SiteLanguage"
import { SlideIn } from "@/components/use-in-view"
import LauncherDemo from "@/launcher-demo/launcher-demo"

export default function Screenshot() {
  const c = copy[useSiteLanguage()]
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
    <section id="screenshot" className="relative mx-auto max-w-[1380px] 2xl:max-w-[1460px] px-4 sm:px-6 lg:px-8 py-16 sm:py-20">
      

      <SlideIn direction="up" className="mx-auto mb-12 max-w-2xl text-center">
        <span className="mb-4 inline-block rounded-full border border-primary/20 bg-primary/5 px-3 py-1 text-[11px] font-medium text-primary">
          {c.demo}
        </span>
        <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">
          {c.demoTitle}
        </h2>
        <p className="mt-3 text-sm text-muted-foreground">
          {c.demoDesc}
        </p>
      </SlideIn>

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
            : "relative h-auto sm:h-[700px] md:h-[820px] lg:h-[900px] xl:h-[920px] w-full rounded-2xl border border-border bg-card p-1 transition-all duration-300"
        }
      >
        <div className="overflow-hidden rounded-xl bg-background sm:h-full">
          {/* Mobile screenshot placeholder */}
          <div className="block sm:hidden relative w-full aspect-video overflow-hidden">
            <Image
              src="/screenshots/1.0.7/home.png"
              alt="Интерфейс Xneon Launcher"
              fill
              sizes="(max-width: 640px) 100vw, 640px"
              className="object-cover object-top"
              priority
            />
          </div>

          {/* Desktop/tablet interactive demo */}
          <div className="hidden sm:block h-full">
            <LauncherDemo />
          </div>
        </div>
      </div>
    </section>
  )
}
