import { useLocation } from "wouter";
import { useTranslation } from "react-i18next";
import {
  SUPPORTED_LANGUAGES,
  isSupportedLanguage,
  type SupportedLanguage,
} from "@/i18n";
import { useLang } from "@/i18n/useLang";

export default function LanguageSwitcher() {
  const { i18n, t } = useTranslation();
  const [location, setLocation] = useLocation();
  const currentLang = useLang();

  const switchTo = (next: SupportedLanguage) => {
    if (next === currentLang) return;
    void i18n.changeLanguage(next);
    const segments = location.split("/").filter(Boolean);
    if (segments.length > 0 && isSupportedLanguage(segments[0])) {
      segments[0] = next;
    } else {
      segments.unshift(next);
    }
    setLocation("/" + segments.join("/"));
  };

  return (
    <div
      className="inline-flex items-center rounded-md border border-border bg-card p-0.5"
      role="group"
      aria-label={t("lang.label")}
    >
      {SUPPORTED_LANGUAGES.map((code) => {
        const active = code === currentLang;
        return (
          <button
            key={code}
            type="button"
            onClick={() => switchTo(code)}
            aria-pressed={active}
            className={`px-2.5 py-1 text-xs font-medium rounded-sm transition-colors ${
              active
                ? "bg-primary text-primary-foreground"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            {t(`lang.short.${code}`)}
          </button>
        );
      })}
    </div>
  );
}
