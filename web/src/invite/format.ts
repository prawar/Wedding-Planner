import type { Lang } from "./schema";

const locale = (lang: Lang) => (lang === "hi" ? "hi-IN" : "en-IN");
const tz = "Asia/Kolkata";

export const formatDay = (iso: string, lang: Lang) =>
  new Intl.DateTimeFormat(locale(lang), { weekday: "long", day: "numeric", month: "long", year: "numeric", timeZone: tz }).format(new Date(iso));

export const formatShortDay = (iso: string, lang: Lang) =>
  new Intl.DateTimeFormat(locale(lang), { day: "numeric", month: "long", year: "numeric", timeZone: tz }).format(new Date(iso));

export const formatTime = (iso: string, lang: Lang) =>
  new Intl.DateTimeFormat(locale(lang), { hour: "numeric", minute: "2-digit", hour12: true, timeZone: tz }).format(new Date(iso));
