import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useLocation } from "wouter";
import {
  useListOrders,
  useUpdateOrderStatus,
  getListOrdersQueryKey,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import PageHeader from "@/components/PageHeader";
import { useLang } from "@/i18n/useLang";
import { formatDate } from "@/lib/format";
import { StatusBadge } from "@/pages/OrdersPage";

type ViewMode = "today" | "period" | "all";

function todayStr() {
  return new Date().toISOString().split("T")[0]!;
}

const STATUS_ORDER = [
  "confirmed",
  "preparing",
  "packed",
  "out_for_delivery",
  "delivered",
  "invoiced",
  "cancelled",
];

export default function DeliveriesPage() {
  const { t } = useTranslation();
  const lang = useLang();
  const [, setLocation] = useLocation();
  const [mode, setMode] = useState<ViewMode>("today");
  const [fromDate, setFromDate] = useState(todayStr());
  const [toDate, setToDate] = useState(todayStr());
  const qc = useQueryClient();

  const { data: allOrders, isLoading } = useListOrders({});
  const updateStatus = useUpdateOrderStatus();

  async function markDelivered(id: number) {
    await updateStatus.mutateAsync({ id, data: { status: "delivered" } });
    await qc.invalidateQueries({ queryKey: getListOrdersQueryKey() });
  }

  const filtered = (() => {
    if (!allOrders) return [];
    const today = todayStr();
    let result = [...allOrders];

    if (mode === "today") {
      result = result.filter(
        (o) =>
          o.requestedDeliveryDate === today &&
          !["cancelled"].includes(o.status),
      );
    } else if (mode === "period") {
      const from = fromDate || today;
      const to = toDate || today;
      result = result.filter(
        (o) =>
          (o.requestedDeliveryDate ?? "") >= from &&
          (o.requestedDeliveryDate ?? "") <= to,
      );
    }
    // "all" → no filter

    return result.sort((a, b) => {
      const dateDiff =
        (a.requestedDeliveryDate ?? "").localeCompare(
          b.requestedDeliveryDate ?? "",
        );
      if (dateDiff !== 0) return dateDiff;
      return (
        STATUS_ORDER.indexOf(a.status) - STATUS_ORDER.indexOf(b.status)
      );
    });
  })();

  const modeBtn = (m: ViewMode, label: string) => (
    <button
      type="button"
      onClick={() => setMode(m)}
      className={`px-3 py-1.5 text-sm font-medium rounded-md transition-colors ${
        mode === m
          ? "bg-primary text-primary-foreground"
          : "text-muted-foreground hover:bg-muted hover:text-foreground"
      }`}
    >
      {label}
    </button>
  );

  return (
    <>
      <PageHeader
        title={t("deliveries.title")}
        subtitle={t("deliveries.subtitle")}
      />

      {/* View-mode toolbar */}
      <div className="flex flex-wrap items-center gap-2 mb-4">
        <div className="flex items-center gap-1 rounded-lg border border-border bg-card p-1">
          {modeBtn("today", t("deliveries.today"))}
          {modeBtn("period", t("deliveries.period"))}
          {modeBtn("all", t("deliveries.all"))}
        </div>

        {mode === "today" && (
          <span className="text-sm text-muted-foreground">
            {formatDate(todayStr(), lang)}
          </span>
        )}

        {mode === "period" && (
          <div className="flex items-center gap-2">
            <span className="text-sm text-muted-foreground">
              {t("deliveries.from")}
            </span>
            <Input
              type="date"
              className="w-36"
              value={fromDate}
              onChange={(e) => setFromDate(e.target.value)}
            />
            <span className="text-sm text-muted-foreground">
              {t("deliveries.to")}
            </span>
            <Input
              type="date"
              className="w-36"
              value={toDate}
              onChange={(e) => setToDate(e.target.value)}
            />
          </div>
        )}

        {mode === "all" && (
          <span className="text-sm text-muted-foreground">
            {t("deliveries.showingAll")} ({filtered.length})
          </span>
        )}
      </div>

      {isLoading ? (
        <div className="py-10 text-center text-sm text-muted-foreground">
          {t("common.loading")}
        </div>
      ) : filtered.length === 0 ? (
        <div className="py-10 text-center text-sm text-muted-foreground">
          {t("deliveries.noDeliveries")}
        </div>
      ) : (
        <div className="rounded-lg border border-border overflow-hidden">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border bg-muted/50">
                <th className="text-left px-4 py-2.5 font-medium">
                  {t("orders.fields.orderNumber")}
                </th>
                <th className="text-left px-4 py-2.5 font-medium">
                  {t("orders.fields.customer")}
                </th>
                {mode !== "today" && (
                  <th className="text-left px-4 py-2.5 font-medium">
                    {t("orders.fields.deliveryDate")}
                  </th>
                )}
                <th className="text-right px-4 py-2.5 font-medium">
                  {t("orders.fields.total")}
                </th>
                <th className="text-left px-4 py-2.5 font-medium">
                  {t("orders.filters.status")}
                </th>
                <th />
              </tr>
            </thead>
            <tbody>
              {filtered.map((o) => (
                <tr
                  key={o.id}
                  className="border-b border-border last:border-0 hover:bg-muted/20"
                >
                  <td
                    className="px-4 py-3 font-mono text-xs font-medium cursor-pointer"
                    onClick={() => setLocation(`/${lang}/orders/${o.id}`)}
                  >
                    {o.orderNumber}
                  </td>
                  <td
                    className="px-4 py-3 cursor-pointer"
                    onClick={() => setLocation(`/${lang}/orders/${o.id}`)}
                  >
                    <div className="font-medium">{o.customerName}</div>
                    {o.deliveryCity && (
                      <div className="text-xs text-muted-foreground">
                        {o.deliveryCity}
                      </div>
                    )}
                  </td>
                  {mode !== "today" && (
                    <td className="px-4 py-3 text-sm tabular-nums">
                      {formatDate(o.requestedDeliveryDate ?? "", lang)}
                    </td>
                  )}
                  <td className="px-4 py-3 text-right tabular-nums">
                    €{Number(o.estimatedTotalExclVat).toFixed(2)}
                  </td>
                  <td className="px-4 py-3">
                    <StatusBadge
                      status={o.status}
                      label={t(`orders.status.${o.status}`)}
                    />
                  </td>
                  <td className="px-4 py-3 text-right">
                    {o.status !== "delivered" &&
                      !["invoiced", "cancelled"].includes(o.status) && (
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => markDelivered(o.id)}
                          disabled={updateStatus.isPending}
                        >
                          {t("orders.actions.markDelivered")}
                        </Button>
                      )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
