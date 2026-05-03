import { type ReactNode } from "react";
import { Link, useRoute } from "wouter";
import { useTranslation } from "react-i18next";
import {
  LayoutDashboard,
  Users,
  Fish,
  ClipboardList,
  Truck,
  FileText,
  LogOut,
} from "lucide-react";
import LanguageSwitcher from "./LanguageSwitcher";
import { useLang } from "@/i18n/useLang";
import { useAuth } from "@/auth/AuthContext";

const NAV_ITEMS = [
  { key: "dashboard", to: "", icon: LayoutDashboard },
  { key: "customers", to: "customers", icon: Users },
  { key: "products", to: "products", icon: Fish },
  { key: "orders", to: "orders", icon: ClipboardList },
  { key: "deliveries", to: "deliveries", icon: Truck },
  { key: "invoices", to: "invoices", icon: FileText },
] as const;

function NavLink({
  to,
  label,
  icon: Icon,
}: {
  to: string;
  label: string;
  icon: typeof LayoutDashboard;
}) {
  const lang = useLang();
  const target = to ? `/${lang}/${to}` : `/${lang}`;
  const [matchExact] = useRoute(target);
  const [matchPrefix] = useRoute(`${target}/:rest*`);
  const isActive = matchExact || (to !== "" && matchPrefix);
  return (
    <Link
      href={target}
      className={`group flex items-center gap-2.5 rounded-md px-3 py-2 text-sm font-medium transition-colors ${
        isActive
          ? "bg-primary text-primary-foreground"
          : "text-muted-foreground hover:bg-muted hover:text-foreground"
      }`}
    >
      <Icon className="h-4 w-4" />
      <span>{label}</span>
    </Link>
  );
}

export default function AppShell({ children }: { children: ReactNode }) {
  const { t } = useTranslation();
  const lang = useLang();
  const { logout } = useAuth();

  return (
    <div className="min-h-screen flex flex-col bg-background text-foreground">
      <header className="app-shell-header border-b border-border bg-card">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <div className="flex items-center justify-between gap-4 py-3">
            <Link
              href={`/${lang}`}
              className="flex items-center gap-2.5 font-semibold"
            >
              <div className="flex h-9 w-9 items-center justify-center rounded-md bg-primary text-primary-foreground">
                <Fish className="h-5 w-5" />
              </div>
              <div className="leading-tight">
                <div className="text-sm font-semibold">{t("brand.name")}</div>
                <div className="text-xs text-muted-foreground">
                  {t("brand.tagline")}
                </div>
              </div>
            </Link>
            <div className="flex items-center gap-3">
              <span className="hidden sm:inline-flex items-center rounded-full border border-border bg-muted px-2.5 py-1 text-xs font-medium text-muted-foreground">
                {t("phase.label")}
              </span>
              <LanguageSwitcher />
              <button
                onClick={logout}
                title={t("auth.logout")}
                className="flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-medium text-muted-foreground hover:bg-muted hover:text-foreground transition-colors"
              >
                <LogOut className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">{t("auth.logout")}</span>
              </button>
            </div>
          </div>
          <nav className="flex flex-wrap items-center gap-1 pb-3">
            {NAV_ITEMS.map((item) => (
              <NavLink
                key={item.key}
                to={item.to}
                label={t(`nav.${item.key}`)}
                icon={item.icon}
              />
            ))}
          </nav>
        </div>
      </header>

      <main className="flex-1">
        <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 sm:py-8">
          {children}
        </div>
      </main>

      <footer className="app-shell-footer border-t border-border">
        <div className="mx-auto max-w-7xl px-4 py-4 sm:px-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 text-xs text-muted-foreground">
          <span>{t("footer.antwerp")}</span>
          <span>{t("footer.version")}</span>
        </div>
      </footer>
    </div>
  );
}
