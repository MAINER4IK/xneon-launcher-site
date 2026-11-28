/**
 * Относительное время в стиле Mojang newsTile ("3 days ago" -> "3 дня назад").
 */
export function timeAgoRu(iso: string | null | undefined): string {
  if (!iso) return "";
  const then = new Date(iso).getTime();
  if (Number.isNaN(then)) return "";
  const sec = Math.max(0, Math.floor((Date.now() - then) / 1000));
  const min = Math.floor(sec / 60);
  const hour = Math.floor(min / 60);
  const day = Math.floor(hour / 24);
  const month = Math.floor(day / 30);
  const year = Math.floor(day / 365);
  const plural = (n: number, one: string, few: string, many: string): string => {
    const m10 = n % 10;
    const m100 = n % 100;
    if (m10 === 1 && m100 !== 11) return one;
    if (m10 >= 2 && m10 <= 4 && (m100 < 12 || m100 > 14)) return few;
    return many;
  };
  if (sec < 60) return "только что";
  if (min < 60) return `${min} ${plural(min, "минуту", "минуты", "минут")} назад`;
  if (hour < 24) return `${hour} ${plural(hour, "час", "часа", "часов")} назад`;
  if (day < 30) return `${day} ${plural(day, "день", "дня", "дней")} назад`;
  if (month < 12) return `${month} ${plural(month, "месяц", "месяца", "месяцев")} назад`;
  return `${year} ${plural(year, "год", "года", "лет")} назад`;
}
