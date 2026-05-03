import type { Product } from "@workspace/api-client-react";
import type { SupportedLanguage } from "@/i18n";

export function productName(p: Pick<Product, "nameNl" | "nameFr" | "nameEn">, lang: SupportedLanguage): string {
  if (lang === "fr") return p.nameFr;
  if (lang === "en") return p.nameEn;
  return p.nameNl;
}

export function formatPrice(value: string | number, lang: SupportedLanguage): string {
  const num = typeof value === "string" ? Number.parseFloat(value) : value;
  if (Number.isNaN(num)) return String(value);
  return new Intl.NumberFormat(localeFor(lang), {
    style: "currency",
    currency: "EUR",
    minimumFractionDigits: 2,
  }).format(num);
}

export function formatNumber(value: string | number | null | undefined, lang: SupportedLanguage, fractionDigits = 2): string {
  if (value === null || value === undefined || value === "") return "—";
  const num = typeof value === "string" ? Number.parseFloat(value) : value;
  if (Number.isNaN(num)) return "—";
  return new Intl.NumberFormat(localeFor(lang), {
    minimumFractionDigits: fractionDigits,
    maximumFractionDigits: fractionDigits,
  }).format(num);
}

export function formatDate(value: string | Date, lang: SupportedLanguage): string {
  const date = typeof value === "string" ? new Date(value) : value;
  return new Intl.DateTimeFormat(localeFor(lang), {
    year: "numeric",
    month: "short",
    day: "2-digit",
  }).format(date);
}

function localeFor(lang: SupportedLanguage): string {
  if (lang === "fr") return "fr-BE";
  if (lang === "en") return "en-BE";
  return "nl-BE";
}
