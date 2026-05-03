import { useTranslation } from "react-i18next";
import { Link } from "wouter";
import {
  ClipboardList,
  Truck,
  FileText,
  Plus,
  ArrowRight,
  PackageCheck,
  AlertCircle,
  Loader2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import PageHeader from "@/components/PageHeader";
import { useLang } from "@/i18n/useLang";
import {
  useListOrders,
  useListInvoices,
} from "@workspace/api-client-react";
import { formatDate } from "@/lib/format";

function todayIso() {
  return new Date().toISOString().slice(0, 10);
}

function KpiCard({
  label,
  value,
  icon: Icon,
  href,
  accent,
}: {
  label: string;
  value: string | number | undefined;
  icon: typeof ClipboardList;
  href: string;
  accent?: boolean;
}) {
  return (
    <Link href={href}>
      <div
        className={`rounded-lg border p-4 hover:shadow-md transition-shadow cursor-pointer ${
          accent
            ? "border-primary/30 bg-primary/5"
            : "border-border bg-card"
        }`}
      >
        <div className="flex items-center justify-between mb-2">
          <Icon
            className={`h-4 w-4 ${accent ? "text-primary" : "text-muted-foreground"}`}
          />
          <ArrowRight className="h-3.5 w-3.5 text-muted-foreground" />
        </div>
        <div
          className={`text-2xl font-bold tabular-nums ${accent ? "text-primary" : ""}`}
        >
          {value === undefined ? (
            <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
          ) : (
            value
          )}
        </div>
        <div className="text-xs text-muted-foreground mt-1">{label}</div>
      </div>
    </Link>
  );
}

export default function DashboardPage() {
  const { t } = useTranslation();
  const lang = useLang();
  const today = todayIso();

  const { data: allOrders } = useListOrders({});
  const { data: allInvoices } = useListInvoices({});

  const activeOrders = allOrders?.filter(
    (o) => !["delivered", "invoiced", "cancelled"].includes(o.status)
  );
  const todayDeliveries = allOrders?.filter(
    (o) => o.requestedDeliveryDate === today &&
      !["invoiced", "cancelled"].includes(o.status)
  );
  const draftInvoices = allInvoices?.filter((i) => i.status === "draft");
  const sentInvoices = allInvoices?.filter((i) => i.status === "sent");
  const pendingPayment = (draftInvoices?.length ?? 0) + (sentInvoices?.length ?? 0);

  const recentOrders = [...(allOrders ?? [])]
    .sort((a, b) => (b.id ?? 0) - (a.id ?? 0))
    .slice(0, 6);

  const STATUS_COLOR: Record<string, string> = {
    confirmed: "bg-blue-100 text-blue-700",
    preparing: "bg-yellow-100 text-yellow-700",
    packed: "bg-orange-100 text-orange-700",
    out_for_delivery: "bg-purple-100 text-purple-700",
    delivered: "bg-green-100 text-green-700",
    invoiced: "bg-teal-100 text-teal-700",
    cancelled: "bg-red-100 text-red-700",
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold">{t("dashboard.title")}</h1>
          <p className="text-sm text-muted-foreground mt-0.5">{t("dashboard.subtitle")}</p>
        </div>
        <Link href={`/${lang}/orders/new`}>
          <Button size="lg" className="w-full sm:w-auto gap-2 text-base font-semibold shadow-md">
            <Plus className="h-5 w-5" />
            {t("orders.new")}
          </Button>
        </Link>
      </div>

      {/* KPI strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <KpiCard
          label={t("dashboard.kpis.awaitingConfirmation")}
          value={activeOrders?.length}
          icon={ClipboardList}
          href={`/${lang}/orders`}
          accent={!!(activeOrders?.length)}
        />
        <KpiCard
          label={t("dashboard.kpis.todaysDeliveries")}
          value={todayDeliveries?.length}
          icon={Truck}
          href={`/${lang}/deliveries`}
          accent={!!(todayDeliveries?.length)}
        />
        <KpiCard
          label={t("dashboard.kpis.invoicesPending")}
          value={pendingPayment}
          icon={FileText}
          href={`/${lang}/invoices`}
          accent={pendingPayment > 0}
        />
        <KpiCard
          label={t("dashboard.kpis.delayed")}
          value={
            allOrders?.filter(
              (o) =>
                o.requestedDeliveryDate < today &&
                !["delivered", "invoiced", "cancelled"].includes(o.status)
            ).length
          }
          icon={AlertCircle}
          href={`/${lang}/orders`}
        />
      </div>

      {/* Quick actions row */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <Link href={`/${lang}/orders/new`} className="block">
          <div className="rounded-lg border-2 border-dashed border-primary/30 bg-primary/5 hover:bg-primary/10 hover:border-primary/50 transition-colors p-4 flex items-center gap-3 group">
            <div className="h-9 w-9 rounded-full bg-primary/10 flex items-center justify-center flex-shrink-0 group-hover:bg-primary/20">
              <Plus className="h-5 w-5 text-primary" />
            </div>
            <div>
              <div className="text-sm font-semibold">{t("orders.new")}</div>
              <div className="text-xs text-muted-foreground">{t("dashboard.quickActions.newOrder")}</div>
            </div>
          </div>
        </Link>

        <Link href={`/${lang}/deliveries`} className="block">
          <div className="rounded-lg border border-border bg-card hover:shadow-md transition-shadow p-4 flex items-center gap-3 group">
            <div className="h-9 w-9 rounded-full bg-muted flex items-center justify-center flex-shrink-0">
              <Truck className="h-5 w-5 text-muted-foreground" />
            </div>
            <div>
              <div className="text-sm font-semibold">{t("nav.deliveries")}</div>
              <div className="text-xs text-muted-foreground">
                {todayDeliveries?.length
                  ? `${todayDeliveries.length} ${t("dashboard.quickActions.deliveriesToday")}`
                  : t("dashboard.quickActions.checkDeliveries")}
              </div>
            </div>
          </div>
        </Link>

        <Link href={`/${lang}/invoices`} className="block">
          <div className="rounded-lg border border-border bg-card hover:shadow-md transition-shadow p-4 flex items-center gap-3 group">
            <div className="h-9 w-9 rounded-full bg-muted flex items-center justify-center flex-shrink-0">
              <PackageCheck className="h-5 w-5 text-muted-foreground" />
            </div>
            <div>
              <div className="text-sm font-semibold">{t("nav.invoices")}</div>
              <div className="text-xs text-muted-foreground">
                {pendingPayment > 0
                  ? `${pendingPayment} ${t("dashboard.quickActions.awaitingPayment")}`
                  : t("dashboard.quickActions.allPaid")}
              </div>
            </div>
          </div>
        </Link>
      </div>

      {/* Recent orders */}
      <div className="rounded-lg border border-border bg-card">
        <div className="flex items-center justify-between px-5 py-3 border-b border-border">
          <h2 className="text-sm font-semibold">{t("dashboard.recent")}</h2>
          <Link
            href={`/${lang}/orders`}
            className="text-xs text-muted-foreground hover:text-primary flex items-center gap-1"
          >
            {t("common.viewAll")}
            <ArrowRight className="h-3 w-3" />
          </Link>
        </div>

        {recentOrders.length === 0 ? (
          <div className="px-5 py-10 text-center text-sm text-muted-foreground">
            {t("dashboard.empty")}
          </div>
        ) : (
          <ul className="divide-y divide-border">
            {recentOrders.map((order) => (
              <li key={order.id}>
                <Link
                  href={`/${lang}/orders/${order.id}`}
                  className="flex items-center justify-between px-5 py-3 hover:bg-muted/40 transition-colors"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="font-mono text-xs text-muted-foreground shrink-0">
                      {order.orderNumber}
                    </span>
                    <span className="text-sm truncate">{order.customerName}</span>
                  </div>
                  <div className="flex items-center gap-3 shrink-0">
                    <span className="text-xs text-muted-foreground hidden sm:block">
                      {formatDate(order.requestedDeliveryDate ?? "", lang)}
                    </span>
                    <span
                      className={`inline-flex rounded-full px-2 py-0.5 text-xs font-medium ${
                        STATUS_COLOR[order.status] ?? "bg-muted text-muted-foreground"
                      }`}
                    >
                      {t(`orders.status.${order.status}`)}
                    </span>
                    <ArrowRight className="h-3.5 w-3.5 text-muted-foreground" />
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
