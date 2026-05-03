import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Link, useLocation, useRoute } from "wouter";
import { ChevronLeft, Copy, Check, Printer, Loader2, Trash2 } from "lucide-react";
import {
  useGetOrder,
  useUpdateOrderStatus,
  useDeleteOrder,
  useCreateInvoice,
  getGetOrderQueryKey,
  getListOrdersQueryKey,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import PageHeader from "@/components/PageHeader";
import { useLang } from "@/i18n/useLang";
import { formatDate } from "@/lib/format";
import { StatusBadge } from "@/pages/OrdersPage";

const NEXT_STATUSES: Record<string, string[]> = {
  draft: ["confirmed", "cancelled"],
  confirmed: ["preparing", "cancelled"],
  preparing: ["packed", "cancelled"],
  packed: ["out_for_delivery", "cancelled"],
  out_for_delivery: ["delivered", "cancelled"],
  delivered: ["invoiced"],
  invoiced: [],
  cancelled: [],
};

export default function OrderDetailPage() {
  const { t, i18n } = useTranslation();
  const lang = useLang();
  const [, setLocation] = useLocation();
  const [, params] = useRoute<{ lang: string; id: string }>("/:lang/orders/:id");
  const id = params?.id ? Number.parseInt(params.id, 10) : null;
  const qc = useQueryClient();

  const { data: order, isLoading } = useGetOrder(id ?? 0, {
    query: { queryKey: getGetOrderQueryKey(id ?? 0), enabled: id != null },
  });

  const updateStatus = useUpdateOrderStatus();
  const deleteOrder = useDeleteOrder();
  const createInvoice = useCreateInvoice();

  const [copied, setCopied] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [creatingInvoice, setCreatingInvoice] = useState(false);

  if (isLoading) {
    return (
      <div className="py-10 text-center text-muted-foreground">
        <Loader2 className="h-4 w-4 inline-block animate-spin mr-2" />
        {t("common.loading")}
      </div>
    );
  }

  if (!order) {
    return (
      <>
        <PageHeader title={t("common.noResults")} />
        <Link href={`/${lang}/orders`}>
          <Button variant="outline">{t("common.back")}</Button>
        </Link>
      </>
    );
  }

  const trackingUrl = `${window.location.origin}${import.meta.env.BASE_URL.replace(/\/$/, "")}/t/${order.trackingToken}`;
  const nextStatuses = NEXT_STATUSES[order.status] ?? [];

  async function handleStatusChange(newStatus: string) {
    if (!id) return;
    await updateStatus.mutateAsync({ id, data: { status: newStatus } });
    await qc.invalidateQueries({ queryKey: getGetOrderQueryKey(id) });
    await qc.invalidateQueries({ queryKey: getListOrdersQueryKey() });
  }

  async function handleDelete() {
    if (!id) return;
    await deleteOrder.mutateAsync({ id });
    await qc.invalidateQueries({ queryKey: getListOrdersQueryKey() });
    setLocation(`/${lang}/orders`);
  }

  async function handleGenerateInvoice() {
    if (!id) return;
    setCreatingInvoice(true);
    try {
      const today = new Date().toISOString().split("T")[0]!;
      const inv = await createInvoice.mutateAsync({
        data: { orderId: id, issueDate: today, dueDate: null, notes: null },
      });
      await qc.invalidateQueries({ queryKey: getGetOrderQueryKey(id) });
      setLocation(`/${lang}/invoices/${inv.id}`);
    } finally {
      setCreatingInvoice(false);
    }
  }

  function copyTracking() {
    navigator.clipboard.writeText(trackingUrl).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  }

  const langKey = i18n.language.startsWith("fr") ? "nameFr" : i18n.language.startsWith("en") ? "nameEn" : "nameNl";
  function itemName(item: { productNameSnapshot: string }) { return item.productNameSnapshot; }

  return (
    <>
      <div className="mb-2">
        <Link
          href={`/${lang}/orders`}
          className="inline-flex items-center text-sm text-muted-foreground hover:text-foreground"
        >
          <ChevronLeft className="h-4 w-4 mr-1" />
          {t("orders.title")}
        </Link>
      </div>

      <PageHeader
        title={order.orderNumber}
        subtitle={order.customerName}
        right={
          <div className="flex items-center gap-2 flex-wrap">
            <StatusBadge status={order.status} label={t(`orders.status.${order.status}`)} />
            {nextStatuses.length > 0 && (
              <Select
                value=""
                onValueChange={handleStatusChange}
              >
                <SelectTrigger className="w-48 h-8 text-sm">
                  <SelectValue placeholder={t("orders.filters.status") + " →"} />
                </SelectTrigger>
                <SelectContent>
                  {nextStatuses.map((s) => (
                    <SelectItem key={s} value={s}>{t(`orders.status.${s}`)}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
            {order.status === "delivered" && (
              <Button
                size="sm"
                onClick={handleGenerateInvoice}
                disabled={creatingInvoice}
              >
                {creatingInvoice ? <Loader2 className="h-4 w-4 animate-spin" /> : t("orders.actions.generateInvoice")}
              </Button>
            )}
            {["draft", "confirmed"].includes(order.status) && (
              <Button
                size="sm"
                variant="ghost"
                className="text-destructive"
                onClick={() => setConfirmDelete(true)}
              >
                <Trash2 className="h-4 w-4" />
              </Button>
            )}
          </div>
        }
      />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="lg:col-span-2 space-y-4">
          <div className="rounded-lg border border-border bg-card p-5">
            <h2 className="text-sm font-semibold mb-3">{t("common.details")}</h2>
            <dl className="grid grid-cols-2 gap-x-6 gap-y-3 text-sm">
              <div>
                <dt className="text-xs uppercase tracking-wide text-muted-foreground">{t("orders.fields.customer")}</dt>
                <dd className="mt-0.5 font-medium">{order.customerName}</dd>
              </div>
              <div>
                <dt className="text-xs uppercase tracking-wide text-muted-foreground">{t("orders.fields.deliveryDate")}</dt>
                <dd className="mt-0.5">{formatDate(order.requestedDeliveryDate, lang)}</dd>
              </div>
              <div>
                <dt className="text-xs uppercase tracking-wide text-muted-foreground">{t("orders.fields.total")}</dt>
                <dd className="mt-0.5 tabular-nums font-semibold">€{Number(order.estimatedTotalExclVat).toFixed(2)}</dd>
              </div>
              <div>
                <dt className="text-xs uppercase tracking-wide text-muted-foreground">{t("orders.fields.totalIncl")}</dt>
                <dd className="mt-0.5 tabular-nums">€{Number(order.estimatedTotalInclVat).toFixed(2)}</dd>
              </div>
              {order.deliveryCity && (
                <div>
                  <dt className="text-xs uppercase tracking-wide text-muted-foreground">{t("orders.fields.deliveryAddress")}</dt>
                  <dd className="mt-0.5">{order.deliveryCity}</dd>
                </div>
              )}
              {order.orderNotes && (
                <div className="col-span-2">
                  <dt className="text-xs uppercase tracking-wide text-muted-foreground">{t("orders.fields.notes")}</dt>
                  <dd className="mt-0.5 whitespace-pre-wrap">{order.orderNotes}</dd>
                </div>
              )}
            </dl>
          </div>

          <div className="rounded-lg border border-border bg-card p-5">
            <h2 className="text-sm font-semibold mb-3">{t("orders.items")}</h2>
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border">
                  <th className="text-left py-2 font-medium">{t("orders.items")}</th>
                  <th className="text-right py-2 font-medium">{t("orders.quantity")}</th>
                  <th className="text-right py-2 font-medium">{t("orders.price")}</th>
                  <th className="text-right py-2 font-medium">BTW</th>
                  <th className="text-right py-2 font-medium">{t("orders.lineTotal")}</th>
                </tr>
              </thead>
              <tbody>
                {order.items?.map((item) => (
                  <tr key={item.id} className="border-b border-border last:border-0">
                    <td className="py-2">{itemName(item)}</td>
                    <td className="py-2 text-right tabular-nums">
                      {item.actualWeightKg ? (
                        <>{Number(item.actualWeightKg).toFixed(3)} kg</>
                      ) : (
                        <>{Number(item.orderedQuantity).toFixed(3)} kg</>
                      )}
                    </td>
                    <td className="py-2 text-right tabular-nums">€{Number(item.pricePerKg).toFixed(2)}</td>
                    <td className="py-2 text-right tabular-nums">{item.vatRate}%</td>
                    <td className="py-2 text-right tabular-nums font-medium">
                      €{Number(item.actualLineTotalExclVat ?? item.estimatedLineTotalExclVat).toFixed(2)}
                    </td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr>
                  <td colSpan={4} className="pt-3 text-right text-sm">{t("orders.fields.total")}</td>
                  <td className="pt-3 text-right font-semibold tabular-nums">
                    €{Number(order.actualTotalExclVat ?? order.estimatedTotalExclVat).toFixed(2)}
                  </td>
                </tr>
              </tfoot>
            </table>
          </div>
        </div>

        <div className="space-y-4">
          <div className="rounded-lg border border-border bg-card p-5">
            <h2 className="text-sm font-semibold mb-3">{t("orders.trackingLink")}</h2>
            <p className="text-xs text-muted-foreground break-all mb-3">{trackingUrl}</p>
            <Button size="sm" variant="outline" onClick={copyTracking} className="w-full">
              {copied ? (
                <><Check className="h-4 w-4 mr-1.5 text-green-600" />{t("orders.linkCopied")}</>
              ) : (
                <><Copy className="h-4 w-4 mr-1.5" />{t("orders.copyLink")}</>
              )}
            </Button>
          </div>
        </div>
      </div>

      <AlertDialog open={confirmDelete} onOpenChange={setConfirmDelete}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t("orders.confirmDelete")}</AlertDialogTitle>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t("common.cancel")}</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-destructive-foreground"
              onClick={handleDelete}
            >
              {t("common.delete")}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
