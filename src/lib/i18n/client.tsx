"use client";

import { createContext, useContext } from "react";
import { dicts, type Locale } from "./dict";

const Ctx = createContext<Locale>("en");

export function I18nProvider({ locale, children }: { locale: Locale; children: React.ReactNode }) {
  return <Ctx value={locale}>{children}</Ctx>;
}

export function useLocale() {
  return useContext(Ctx);
}

export function useT() {
  return dicts[useContext(Ctx)];
}
