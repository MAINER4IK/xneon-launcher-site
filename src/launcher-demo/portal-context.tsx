import React, { createContext, useContext, useRef, useState, useEffect } from "react"

const LauncherPortalContext = createContext<HTMLElement | null>(null)

export function useLauncherPortalContainer() {
  return useContext(LauncherPortalContext)
}

/**
 * Подводит окно демо в видимую область, когда открывается модалка.
 * В демо окно встроено в страницу и выше экрана: диалог, центрированный
 * по окну, иначе оказывается ниже видимой части и выглядит «неоткрывшимся».
 */
export function useRevealLauncherWindow() {
  const container = useLauncherPortalContainer()

  useEffect(() => {
    if (!container) return
    // Развёрнутое демо закреплено на экране — прокручивать страницу не нужно.
    if (isViewportPinned(container)) return
    const rect = container.getBoundingClientRect()
    const viewport = window.innerHeight
    // Скрытый экземпляр демо не трогаем.
    if (rect.height === 0 || rect.width === 0) return
    const headerBottom = fixedHeaderBottom()
    if (rect.top >= headerBottom && rect.bottom <= viewport) return
    // Высокое окно подводим под шапку сайта, низкое — центрируем.
    const targetTop = Math.max(headerBottom + 8, (viewport - rect.height) / 2)
    const delta = rect.top - targetTop
    if (Math.abs(delta) < 2) return
    const reduceMotion = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false
    window.scrollBy({ top: delta, behavior: reduceMotion ? "auto" : "smooth" })
  }, [container])
}

/** Элемент или его предок закреплён на экране (например, развёрнутое демо). */
function isViewportPinned(element: HTMLElement) {
  for (let node: HTMLElement | null = element; node; node = node.parentElement) {
    if (window.getComputedStyle(node).position === "fixed") return true
  }
  return false
}

/** Нижняя граница закреплённых сверху шапок сайта. */
function fixedHeaderBottom() {
  let bottom = 0
  document.querySelectorAll("header").forEach(header => {
    const style = window.getComputedStyle(header)
    if (style.position !== "fixed" && style.position !== "sticky") return
    const rect = header.getBoundingClientRect()
    if (rect.top <= 0 && rect.height > 0) bottom = Math.max(bottom, rect.bottom)
  })
  return bottom
}

export function LauncherPortalProvider({ children }: { children: React.ReactNode }) {
  const containerRef = useRef<HTMLDivElement>(null)
  const [containerEl, setContainerEl] = useState<HTMLElement | null>(null)

  useEffect(() => {
    if (containerRef.current) {
      setContainerEl(containerRef.current)
    }
  }, [])

  return (
    <div ref={containerRef} className="relative h-full w-full overflow-hidden">
      <LauncherPortalContext.Provider value={containerEl}>
        {children}
      </LauncherPortalContext.Provider>
    </div>
  )
}
