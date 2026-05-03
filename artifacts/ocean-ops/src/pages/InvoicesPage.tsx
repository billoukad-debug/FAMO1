import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useLocation } from "wouter";
import { useListInvoices, type ListInvoicesParams } from "@workspace/api-client-react";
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

const INVOICE_STATUS_CLASSES: Record<string, string> = {
  draft: "bg-gray-100 text-gray-700",
  sent: "bg-blue-100 text-blue-700",
  paid: "bg-green-100 text-green-700",
};

function InvoiceStatusBadge({ status, label }: { status: string; label: string }) {
  const cls = INVOICE_STATUS_CLASSES[status] ?? "bg-gray-100 text-gray-700";
  return (
    <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ${cls}`}>
      {label}
    </span>
  );
}

export default function InvoicesPage() {
  const { t } = useTranslation();
  const lang = useLang();
  const [, setLocation] = useLocation();
  const [statusFilter, setStatusFilter] = useState("");

  const params: ListInvoicesParams = {};
  if (statusFilter) params.status = statusFilter;

  const { data: invoices, isLoading } = useListInvoices(params);

  return (
    <>
      <PageHeader
        title={t("invoices.title")}
        subtitle={t("invoices.subtitle")}
      />

      <div className="flex gap-3 mb-4">
        <Select
          value={statusFilter || "__all__"}
          onValueChange={(v) => setStatusFilter(v === "__all__" ? "" : v)}
        >
          <SelectTrigger className="w-44">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="__all__">{t("invoices.filters.allStatuses")}</SelectItem>
            <SelectItem value="draft">{t("invoices.status.draft")}</SelectItem>
            <SelectItem value="sent">{t("invoices.status.sent")}</SelectItem>
            <SelectItem value="paid">{t("invoices.status.paid")}</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {isLoading ? (
        <div className="py-10 text-center text-sm text-muted-foreground">{t("common.loading")}</div>
      ) : !invoices?.length ? (
        <div className="py-10 text-center text-sm text-muted-foreground">{t("invoices.noInvoices")}</div>
      ) : (
        <div className="rounded-lg border border-border overflow-hidden">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border bg-muted/50">
                <th className="text-left px-4 py-2.5 font-medium">{t("invoices.fields.invoiceNumber")}</th>
                <th className="text-left px-4 py-2.5 font-medium">{t("invoices.fields.customer")}</th>
                <th className="text-left px-4 py-2.5 font-medium">{t("invoices.fields.issueDate")}</th>
                <th className="text-right px-4 py-2.5 font-medium">{t("invoices.fields.total")}</th>
                <th className="text-left px-4 py-2.5 font-medium">{t("invoices.filters.status")}</th>
              </tr>
            </thead>
            <tbody>
              {invoices.map((inv) => (
                <tr
                  key={inv.id}
                  className="border-b border-border last:border-0 hover:bg-muted/30 cursor-pointer"
                  onClick={() => setLocation(`/${lang}/invoices/${inv.id}`)}
                >
                  <td className="px-4 py-3 font-mono text-xs font-medium">{inv.invoiceNumber}</td>
                  <td className="px-4 py-3">
                    <div className="font-medium">{inv.customerName}</div>
                    <div className="text-xs text-muted-foreground">{inv.orderNumber}</div>
                  </td>
                  <td className="px-4 py-3">{formatDate(inv.issueDate, lang)}</td>
                  <td className="px-4 py-3 text-right tabular-nums">
                    €{Number(inv.totalInclVat).toFixed(2)}
                    <div className="text-xs text-muted-foreground">
                      excl. €{Number(inv.subtotalExclVat).toFixed(2)}
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <InvoiceStatusBadge status={inv.status} label={t(`invoices.status.${inv.status}`)} />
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
