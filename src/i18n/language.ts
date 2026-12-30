import { createContext, createElement, useCallback, useContext, useEffect, useState, type ReactNode } from "react";
import catalog from "./catalog.json";

export type Language = "en" | "hi";
const translations: Record<string, string> = catalog;
export const normalizeText = (text: string) => text.trim().replace(/\s+/g, " ");

const templates = Object.entries(translations)
  .filter(([source]) => /\{\{\d+\}\}/.test(source))
  .map(([source, target]) => {
    const slots: number[] = [];
    const pattern = source.split(/(\{\{\d+\}\})/).map((part) => {
      const slot = part.match(/^\{\{(\d+)\}\}$/);
      if (slot) { slots.push(Number(slot[1])); return "(.+?)"; }
      return part.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    }).join("");
    return { pattern: new RegExp(`^${pattern}$`), slots, target, size: source.length };
  })
  .sort((a, b) => b.size - a.size);

const lookupCache = new Map<string, string | undefined>();
function findTranslation(text: string): string | undefined {
  const normalized = normalizeText(text);
  const direct = translations[normalized];
  if (direct) return direct;
  if (normalized.length > 500 || normalized.length < 3) return undefined;
  if (lookupCache.has(normalized)) return lookupCache.get(normalized);
  for (const { pattern, slots, target } of templates) {
    const match = normalized.match(pattern);
    if (!match) continue;
    const values = new Map(slots.map((slot, index) => {
      const value = match[index + 1];
      return [slot, translations[normalizeText(value)] ?? value];
    }));
    const result = target.replace(/\{\{(\d+)\}\}/g, (_, slot: string) => values.get(Number(slot)) ?? "");
    if (lookupCache.size > 10000) lookupCache.clear();
    lookupCache.set(normalized, result);
    return result;
  }
  if (lookupCache.size > 10000) lookupCache.clear();
  lookupCache.set(normalized, undefined);
  return undefined;
}

export function hasTranslation(text: string): boolean {
  return Boolean(findTranslation(text));
}

export function translate(text: string, language: Language): string {
  if (language === "en") return text;
  const translated = findTranslation(text);
  if (!translated) return text;
  return (text.match(/^\s*/)?.[0] ?? "") + translated + (text.match(/\s*$/)?.[0] ?? "");
}

const LanguageContext = createContext<{
  language: Language;
  setLanguage: (language: Language) => void;
}>({ language: "en", setLanguage: () => {} });
const untranslated = { language: "en" as const, setLanguage: () => {} };

export function Untranslated({ children }: { children: ReactNode }) {
  return createElement(LanguageContext.Provider, { value: untranslated }, children);
}

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [language, updateLanguage] = useState<Language>(() => {
    try { return localStorage.getItem("dojo-ui-language") === "hi" ? "hi" : "en"; }
    catch { return "en"; }
  });
  const setLanguage = useCallback((next: Language) => {
    updateLanguage(next);
    try { localStorage.setItem("dojo-ui-language", next); } catch { /* storage unavailable */ }
  }, []);
  useEffect(() => { document.documentElement.lang = language === "hi" ? "hi-Latn" : "en"; }, [language]);
  return createElement(LanguageContext.Provider, { value: { language, setLanguage } }, children);
}

export function useLanguage() {
  return useContext(LanguageContext);
}

export function useTranslate() {
  const { language } = useLanguage();
  return useCallback((text: string) => translate(text, language), [language]);
}

export function LocalizedText({ text }: { text: string }) {
  const t = useTranslate();
  return t(text);
}
