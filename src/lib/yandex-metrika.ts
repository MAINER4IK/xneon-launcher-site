export const YANDEX_METRIKA_ID = 114239926;

type MetrikaWindow = Window & {
  ym?: (...args: unknown[]) => void;
  dataLayer?: unknown[];
};

export function reachMetrikaGoal(goal: "download_click" | "discord_click" | "telegram_click") {
  if (typeof window === "undefined") return;
  const metrikaWindow = window as MetrikaWindow;
  if (typeof metrikaWindow.ym === "function") {
    metrikaWindow.ym(YANDEX_METRIKA_ID, "reachGoal", goal);
  }
}
