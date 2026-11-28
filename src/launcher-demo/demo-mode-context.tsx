"use client"

import { createContext, useContext } from "react"

/**
 * Узкое превью демо (главная страница): подписи главных кнопок скрываются,
 * а «Подключить сервер» переезжает в шапку рядом с «+».
 */
export const DemoCompactContext = createContext(false)

export function useDemoCompact() {
  return useContext(DemoCompactContext)
}
