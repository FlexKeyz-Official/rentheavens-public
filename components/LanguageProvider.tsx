"use client";

import React, { createContext, useContext, useEffect, useState } from "react";

type Translations = Record<string, string>;

type LangContextValue = {
  lang: string;
  setLang: (l: string) => void;
  t: (key: string, fallback?: string) => string;
  ready: boolean;
};

const LangContext = createContext<LangContextValue>({
  lang: "en",
  setLang: () => {},
  t: (k) => k,
  ready: false,
});

export function useTranslations() {
  return useContext(LangContext);
}

export default function LanguageProvider({ children }: { children: React.ReactNode }) {
  const [lang, setLangState] = useState<string>(() => {
    try {
      return typeof window !== "undefined" ? localStorage.getItem("rh_language") || "en" : "en";
    } catch (e) {
      return "en";
    }
  });
  const [translations, setTranslations] = useState<Translations>({});
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let mounted = true;
    async function load() {
      setReady(false);
      try {
        const url = `/i18n/${lang}.json`;
        const res = await fetch(url, { cache: "no-store" });
        if (!res.ok) throw new Error("no translations");
        const json = await res.json();
        if (mounted) setTranslations(json || {});
      } catch (err) {
        if (mounted) setTranslations({});
      } finally {
        if (mounted) setReady(true);
      }
    }
    load();
    return () => {
      mounted = false;
    };
  }, [lang]);

  const setLang = (l: string) => {
    try {
      localStorage.setItem("rh_language", l);
    } catch (e) {}
    setLangState(l);
  };

  const t = (key: string, fallback?: string) => {
    return translations[key] ?? fallback ?? key;
  };

  return (
    <LangContext.Provider value={{ lang, setLang, t, ready }}>{children}</LangContext.Provider>
  );
}
