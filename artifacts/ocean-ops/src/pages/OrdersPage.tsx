import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Link, useLocation } from "wouter";
import { Plus, Search } from "lucide-react";
import { useListOrders, type ListOrdersParams } from "@workspace/api-client-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import PageHeader from "@/components/PageHeader";
import { useLang } from "@/i18n/useLang";
import { formatDate } from "@/lib/format";

const STATUS_CLASSES: Record<string, string> = {
  draft: "bg-gray-100 text-gray-700",
  confirmed: "bg-blue-100 text-blue-700",
  preparing: "bg-amber-100 text-amber-700",
  packed: "bg-yellow-100 text-yellow-700",
  out_for_delivery: "bg-purple-100 text-purple-700",
  delivered: "bg-green-100 text-green-700",
  invoiced: "bg-teal-100 text-teal-700",
  cancelled: "bg-red-100 text-red-700",
};

export function StatusBadge({ status, label }: { status: string; label: string }) {
  const cls = STATUS_CLASSES[status] ?? "bg-gray-100 text-gray-700";
  return (
    <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ${cls}`}>
      {label}
    </span>
  );
}

const ORDER_STATUSES = [
  "draft", "confirmed", "preparing", "packed",
  "out_for_delivery", "delivered", "invoiced", "cancelled",
];

export default function OrdersPage() {
  const { t } = useTranslation();
  const lang = useLang();
  const [, setLocation] = useLocation();
  const [statusFilter, setStatusFilter] = useState("");
  const [dateFilter, setDateFilter] = useState("");
  const [search, setSearch] = useState("");

  const params: ListOrdersParams = {};
  if (statusFilter) params.status = statusFilter;
  if (dateFilter) params.deliveryDate = dateFilter;
  if (search) params.q = search;

  const { data: orders, isLoading } = useListOrders(params);

  const hasFilter = !!(statusFilter || dateFilter || search);

  return (
    <>
      <PageHeader
        title={t("orders.title")}
        subtitle={t("orders.subtitle")}
        right={
          <Link href={`/${lang}/orders/new`}>
            <Button>
              <Plus className="h-4 w-4 mr-1.5" />
              {t("orders.new")}
            </Button>
          </Link>
        }
      />

      <div className="flex flex-wrap gap-3 mb-4">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            className="pl-9"
            placeholder={t("orders.filters.searchPlaceholder")}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <Select
          value={statusFilter || "__all__"}
          onValueChange={(v) => setStatusFilter(v === "__all__" ? "" : v)}
        >
          <SelectTrigger className="w-48">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="__all__">{t("orders.filters.allStatuses")}</SelectItem>
            {ORDER_STATUSES.map((s) => (
              <SelectItem key={s} value={s}>{t(`orders.status.${s}`)}</SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Input
          type="date"
          className="w-44"
          value={dateFilter}
          onChange={(e) => setDateFilter(e.target.value)}
        />
        {hasFilter && (
          <Button
            variant="ghost"
            onClick={() => { setStatusFilter(""); setDateFilter(""); setSearch(""); }}
          >
            ✕
          </Button>
        )}
      </div>

      {isLoading ? (
        <div className="py-10 text-center text-sm text-muted-foreground">{t("common.loading")}</div>
      ) : !orders?.length ? (
        <div className="py-10 text-center text-sm text-muted-foreground">{t("orders.noOrders")}</div>
      ) : (
        <div className="rounded-lg border border-border overflow-hidden">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border bg-muted/50">
                <th className="text-left px-4 py-2.5 font-medium">{t("orders.fields.orderNumber")}</th>
                <th className="text-left px-4 py-2.5 font-medium">{t("orders.fields.customer")}</th>
                <th className="text-left px-4 py-2.5 font-medium">{t("orders.fields.deliveryDate")}</th>
                <th className="text-right px-4 py-2.5 font-medium">{t("orders.fields.total")}</th>
                <th className="text-left px-4 py-2.5 font-medium">{t("orders.filters.status")}</th>
              </tr>
            </thead>
            <tbody>
              {orders.map((o) => (
                <tr
                  key={o.id}
                  className="border-b border-border last:border-0 hover:bg-muted/30 cursor-pointer"
                  onClick={() => setLocation(`/${lang}/orders/${o.id}`)}
                >
                  <td className="px-4 py-3 font-mono text-xs font-medium">{o.orderNumber}</td>
                  <td className="px-4 py-3">
                    <div className="font-medium">{o.customerName}</div>
                    {o.deliveryCity && (
                      <div className="text-xs text-muted-foreground">{o.deliveryCity}</div>
                    )}
                  </td>
                  <td className="px-4 py-3">{formatDate(o.requestedDeliveryDate, lang)}</td>
                  <td className="px-4 py-3 text-right tabular-nums">
                    €{Number(o.estimatedTotalExclVat).toFixed(2)}
                    <div className="text-xs text-muted-foreground">
                      incl. €{Number(o.estimatedTotalInclVat).toFixed(2)}
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <StatusBadge status={o.status} label={t(`orders.status.${o.status}`)} />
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
