"use client"

import { useEffect, useRef, useState, type ReactNode } from "react"

export function SlideIn({ children, direction = "left", className = "", style }: { children: ReactNode; direction?: "left" | "right" | "up"; className?: string; style?: React.CSSProperties }) {
  const ref = useRef<HTMLDivElement>(null)
  const [visible, setVisible] = useState(false)

  useEffect(() => {
    const el = ref.current
    if (!el) return
    const observer = new IntersectionObserver(
      ([entry]) => { if (entry.isIntersecting) { setVisible(true); observer.disconnect() } },
      { threshold: 0.1 }
    )
    observer.observe(el)
    return () => observer.disconnect()
  }, [])

  const offset = direction === "left" ? "-translate-x-12" : direction === "right" ? "translate-x-12" : "translate-y-12"

  return (
    <div
      ref={ref}
      className={`transition-all duration-700 ease-out ${visible ? "opacity-100 translate-none" : `opacity-0 ${offset}`} ${className}`}
      style={style}
    >
      {children}
    </div>
  )
}
