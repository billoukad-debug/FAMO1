import { useLocation } from "wouter";
import { useTranslation } from "react-i18next";
import i18n from "./index";
import {
  DEFAULT_LANGUAGE,
  isSupportedLanguage,
  type SupportedLanguage,
} from "./index";

function langFromPath(path: string): SupportedLanguage {
  const seg = path.split("/").filter(Boolean)[0] ?? "";
  return isSupportedLanguage(seg) ? seg : DEFAULT_LANGUAGE;
}

if (typeof window !== "undefined") {
  const initial = langFromPath(window.location.pathname);
  if (i18n.language !== initial) {
    void i18n.changeLanguage(initial);
  }
}

export function useLang(): SupportedLanguage {
  useTranslation();
  const [path] = useLocation();
  const lang = langFromPath(path);
  if (i18n.language !== lang) {
    void i18n.changeLanguage(lang);
  }
  return lang;
}
