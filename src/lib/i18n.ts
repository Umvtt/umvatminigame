import { useSyncExternalStore } from "react";

/**
 * Two languages: Turkish (the default) and English.
 * Write text as tx("English", "Türkçe"). The whole page re-renders when the language changes.
 */
export type Lang = "tr" | "en";
const KEY = "doodad:lang";

function initial(): Lang {
  try {
    const v = localStorage.getItem(KEY);
    if (v === "en" || v === "tr") return v;
  } catch { /* storage blocked */ }
  return "tr";
}

let lang: Lang = initial();
const subs = new Set<() => void>();
if (typeof document !== "undefined") document.documentElement.lang = lang;

export const getLang = () => lang;

/** Pick the string (or list) for the current language. */
export function tx<T>(en: T, tr: T): T {
  return lang === "en" ? en : tr;
}

export function setLang(next: Lang) {
  if (next === lang) return;
  lang = next;
  try { localStorage.setItem(KEY, next); } catch { /* ignore */ }
  document.documentElement.lang = next;
  subs.forEach((f) => f());
}

export function useLang() {
  return useSyncExternalStore(
    (cb) => { subs.add(cb); return () => { subs.delete(cb); }; },
    () => lang,
    () => lang,
  );
}

const EN_ONES = ["No", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "Ten", "Eleven", "Twelve", "Thirteen", "Fourteen", "Fifteen", "Sixteen", "Seventeen", "Eighteen", "Nineteen"];
const EN_TENS = ["", "", "Twenty", "Thirty", "Forty", "Fifty", "Sixty", "Seventy", "Eighty", "Ninety"];
const TR_ONES = ["Hiç", "Bir", "İki", "Üç", "Dört", "Beş", "Altı", "Yedi", "Sekiz", "Dokuz"];
const TR_TENS = ["", "On", "Yirmi", "Otuz", "Kırk", "Elli", "Altmış", "Yetmiş", "Seksen", "Doksan"];

/** 9 -> "Nine" / "Dokuz", 29 -> "Twenty-nine" / "Yirmi dokuz" */
export function numberWord(n: number): string {
  if (n < 0 || n > 99 || !Number.isInteger(n)) return String(n);
  if (lang === "en") {
    if (n < 20) return EN_ONES[n];
    const o = n % 10;
    return EN_TENS[Math.floor(n / 10)] + (o ? `-${EN_ONES[o].toLowerCase()}` : "");
  }
  if (n < 10) return TR_ONES[n];
  const o = n % 10;
  return TR_TENS[Math.floor(n / 10)] + (o ? ` ${TR_ONES[o].toLocaleLowerCase("tr")}` : "");
}
