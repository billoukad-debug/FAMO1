import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Link, useRoute } from "wouter";
import { ChevronLeft, Printer, Download, Mail, Loader2 } from "lucide-react";
import {
  useGetInvoice,
  useUpdateInvoiceStatus,
  getGetInvoiceQueryKey,
  getListInvoicesQueryKey,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import PageHeader from "@/components/PageHeader";
import { useLang } from "@/i18n/useLang";
import { formatDate } from "@/lib/format";

export default function InvoiceDetailPage() {
  const { t } = useTranslation();
  const lang = useLang();
  const [, params] = useRoute<{ lang: string; id: string }>("/:lang/invoices/:id");
  const id = params?.id ? Number.parseInt(params.id, 10) : null;
  const qc = useQueryClient();
  const [pdfLoading, setPdfLoading] = useState(false);

  const { data: invoice, isLoading } = useGetInvoice(id ?? 0, {
    query: { queryKey: getGetInvoiceQueryKey(id ?? 0), enabled: id != null },
  });

  const updateStatus = useUpdateInvoiceStatus();

  async function handleStatus(status: string) {
    if (!id) return;
    await updateStatus.mutateAsync({ id, data: { status } });
    await qc.invalidateQueries({ queryKey: getGetInvoiceQueryKey(id) });
    await qc.invalidateQueries({ queryKey: getListInvoicesQueryKey() });
  }

  async function handleDownloadPDF() {
    const el = document.getElementById("invoice-document");
    if (!el || !invoice) return;
    setPdfLoading(true);
    try {
      const { default: html2canvas } = await import("html2canvas");
      const { default: jsPDF } = await import("jspdf");
      const canvas = await html2canvas(el, {
        scale: 2,
        useCORS: true,
        backgroundColor: "#ffffff",
        logging: false,
      });
      const imgData = canvas.toDataURL("image/png");
      const pdf = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" });
      const pageW = pdf.internal.pageSize.getWidth();
      const pageH = pdf.internal.pageSize.getHeight();
      const imgH = (canvas.height * pageW) / canvas.width;
      // If content taller than one page, scale to fit
      if (imgH <= pageH) {
        pdf.addImage(imgData, "PNG", 0, 0, pageW, imgH);
      } else {
        pdf.addImage(imgData, "PNG", 0, 0, pageW, pageH);
      }
      pdf.save(`${invoice.invoiceNumber}.pdf`);
    } finally {
      setPdfLoading(false);
    }
  }

  function handleEmail() {
    if (!invoice) return;
    const subject = encodeURIComponent(
      `Factuur ${invoice.invoiceNumber} – FAMO Seafood`,
    );
    const dueStr = invoice.dueDate
      ? formatDate(invoice.dueDate, lang)
      : formatDate(invoice.issueDate, lang);
    const body = encodeURIComponent(
      `Geachte ${invoice.customerName},\n\n` +
        `In bijlage vindt u factuur ${invoice.invoiceNumber} voor een totaalbedrag van ` +
        `€${Number(invoice.totalInclVat).toFixed(2)} (incl. BTW).\n\n` +
        `Gelieve te betalen vóór ${dueStr}.\n\n` +
        `Met vriendelijke groeten,\n` +
        `Mohsen\n` +
        `FAMO Seafood\n` +
        `Jezusstraat 33, 2000 Antwerpen\n` +
        `BTW: BE0123.456.789`,
    );
    window.open(`mailto:?subject=${subject}&body=${body}`, "_blank");
  }

  if (isLoading) {
    return (
      <div className="py-10 text-center text-muted-foreground">
        <Loader2 className="h-4 w-4 inline-block animate-spin mr-2" />
        {t("common.loading")}
      </div>
    );
  }

  if (!invoice) {
    return (
      <>
        <PageHeader title={t("common.noResults")} />
        <Link href={`/${lang}/invoices`}>
          <Button variant="outline">{t("common.back")}</Button>
        </Link>
      </>
    );
  }

  return (
    <>
      {/* Screen-only: nav + action bar */}
      <div className="no-print mb-2">
        <Link
          href={`/${lang}/invoices`}
          className="inline-flex items-center text-sm text-muted-foreground hover:text-foreground"
        >
          <ChevronLeft className="h-4 w-4 mr-1" />
          {t("invoices.title")}
        </Link>
      </div>

      <div className="no-print">
        <PageHeader
          title={invoice.invoiceNumber}
          subtitle={invoice.customerName}
          right={
            <div className="flex gap-2 flex-wrap">
              {invoice.status === "draft" && (
                <Button size="sm" variant="outline" onClick={() => handleStatus("sent")}>
                  {t("invoices.actions.markSent")}
                </Button>
              )}
              {invoice.status === "sent" && (
                <Button size="sm" onClick={() => handleStatus("paid")}>
                  {t("invoices.actions.markPaid")}
                </Button>
              )}

              {/* Email: opens mail app with pre-filled message */}
              <Button size="sm" variant="outline" onClick={handleEmail}>
                <Mail className="h-4 w-4 mr-1.5" />
                {t("invoices.actions.email")}
              </Button>

              {/* Download PDF — works on mobile (no print dialog needed) */}
              <Button
                size="sm"
                variant="outline"
                onClick={handleDownloadPDF}
                disabled={pdfLoading}
              >
                {pdfLoading ? (
                  <Loader2 className="h-4 w-4 mr-1.5 animate-spin" />
                ) : (
                  <Download className="h-4 w-4 mr-1.5" />
                )}
                {t("invoices.actions.downloadPdf")}
              </Button>

              {/* Print: for desktop / browser printing */}
              <Button size="sm" variant="outline" onClick={() => window.print()}>
                <Printer className="h-4 w-4 mr-1.5" />
                {t("invoices.actions.print")}
              </Button>
            </div>
          }
        />
      </div>

      {/* Invoice document */}
      <div
        id="invoice-document"
        className="invoice-print-wrap rounded-lg border border-border bg-card p-5 sm:p-8 max-w-3xl"
      >
        {/* Header: FAMO branding + invoice meta */}
        <div className="flex flex-col sm:flex-row sm:justify-between sm:items-start gap-4 mb-6 sm:mb-8">
          <div>
            <div className="text-2xl font-bold text-primary">FAMO Seafood</div>
            <div className="text-sm text-muted-foreground mt-1">Jezusstraat 33, 2000 Antwerpen</div>
          </div>
          <div className="sm:text-right">
            <div className="text-xl font-semibold">{t("invoices.title")}</div>
            <div className="font-mono text-sm mt-1">{invoice.invoiceNumber}</div>
            <div className="text-sm text-muted-foreground mt-1">
              {t("invoices.fields.issueDate")}: {formatDate(invoice.issueDate, lang)}
            </div>
            {invoice.dueDate && (
              <div className="text-sm text-muted-foreground">
                {t("invoices.fields.dueDate")}: {formatDate(invoice.dueDate, lang)}
              </div>
            )}
          </div>
        </div>

        {/* Party info */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-8 mb-6 sm:mb-8">
          <div className="rounded-md bg-muted/40 px-4 py-3 sm:bg-transparent sm:p-0">
            <div className="text-xs uppercase tracking-wide text-muted-foreground mb-1">FAMO Seafood</div>
            <div className="text-sm">Jezusstraat 33</div>
            <div className="text-sm">2000 Antwerpen, BE</div>
            <div className="text-sm">BTW: BE0123.456.789</div>
          </div>
          <div className="rounded-md bg-muted/40 px-4 py-3 sm:bg-transparent sm:p-0">
            <div className="text-xs uppercase tracking-wide text-muted-foreground mb-1">
              {t("invoices.billingAddress")}
            </div>
            <div className="text-sm font-medium">{invoice.customerCompanyNameSnapshot}</div>
            {invoice.customerVatNumberSnapshot && (
              <div className="text-sm text-muted-foreground">
                {t("invoices.vatNumber")}: {invoice.customerVatNumberSnapshot}
              </div>
            )}
            <div className="text-sm whitespace-pre-line">{invoice.customerAddressSnapshot}</div>
          </div>
        </div>

        {/* From order */}
        <div className="mb-3 text-xs text-muted-foreground">
          {t("invoices.fromOrder")}: {invoice.orderNumber}
        </div>

        {/* ── Desktop / print: table ── */}
        <table className="invoice-table hidden sm:table w-full text-sm mb-6">
          <thead>
            <tr className="border-b-2 border-border">
              <th className="text-left py-2 font-medium pr-3">{t("invoices.columns.description")}</th>
              <th className="text-right py-2 font-medium px-2">Kg</th>
              <th className="text-right py-2 font-medium px-2">€/kg</th>
              <th className="text-right py-2 font-medium px-2">BTW%</th>
              <th className="text-right py-2 font-medium px-2">Excl. BTW</th>
              <th className="text-right py-2 font-medium px-2">BTW</th>
              <th className="text-right py-2 font-medium pl-2">Incl. BTW</th>
            </tr>
          </thead>
          <tbody>
            {invoice.items?.map((item) => (
              <tr key={item.id} className="border-b border-border last:border-0">
                <td className="py-2 pr-3">{item.description}</td>
                <td className="py-2 text-right tabular-nums px-2">{Number(item.quantityKg).toFixed(3)}</td>
                <td className="py-2 text-right tabular-nums px-2">€{Number(item.pricePerKg).toFixed(2)}</td>
                <td className="py-2 text-right tabular-nums px-2">{item.vatRate}%</td>
                <td className="py-2 text-right tabular-nums px-2">€{Number(item.lineExclVat).toFixed(2)}</td>
                <td className="py-2 text-right tabular-nums px-2">€{Number(item.lineVat).toFixed(2)}</td>
                <td className="py-2 text-right tabular-nums pl-2 font-medium">€{Number(item.lineInclVat).toFixed(2)}</td>
              </tr>
            ))}
          </tbody>
        </table>

        {/* ── Mobile: card per line item ── */}
        <div className="invoice-mobile-items sm:hidden space-y-3 mb-6">
          {invoice.items?.map((item) => (
            <div key={item.id} className="rounded-md border border-border bg-muted/30 p-3">
              <div className="font-medium text-sm mb-2">{item.description}</div>
              <div className="grid grid-cols-2 gap-x-4 gap-y-1 text-xs">
                <div className="text-muted-foreground">Kg</div>
                <div className="text-right tabular-nums">{Number(item.quantityKg).toFixed(3)}</div>
                <div className="text-muted-foreground">€/kg</div>
                <div className="text-right tabular-nums">€{Number(item.pricePerKg).toFixed(2)}</div>
                <div className="text-muted-foreground">BTW%</div>
                <div className="text-right tabular-nums">{item.vatRate}%</div>
                <div className="text-muted-foreground">Excl. BTW</div>
                <div className="text-right tabular-nums">€{Number(item.lineExclVat).toFixed(2)}</div>
                <div className="text-muted-foreground">BTW</div>
                <div className="text-right tabular-nums">€{Number(item.lineVat).toFixed(2)}</div>
              </div>
              <div className="mt-2 pt-2 border-t border-border flex justify-between text-sm font-semibold">
                <span>Incl. BTW</span>
                <span className="tabular-nums">€{Number(item.lineInclVat).toFixed(2)}</span>
              </div>
            </div>
          ))}
        </div>

        {/* Totals */}
        <div className="border-t border-border pt-4 flex justify-end">
          <dl className="space-y-1 text-sm w-full sm:w-64">
            <div className="flex justify-between">
              <dt className="text-muted-foreground">{t("invoices.fields.subtotal")}</dt>
              <dd className="tabular-nums">€{Number(invoice.subtotalExclVat).toFixed(2)}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-muted-foreground">{t("invoices.fields.vat")}</dt>
              <dd className="tabular-nums">€{Number(invoice.vatTotal).toFixed(2)}</dd>
            </div>
            <div className="flex justify-between font-semibold border-t border-border pt-2 mt-1 text-base">
              <dt>{t("invoices.fields.total")}</dt>
              <dd className="tabular-nums">€{Number(invoice.totalInclVat).toFixed(2)}</dd>
            </div>
          </dl>
        </div>

        {invoice.notes && (
          <div className="mt-6 pt-4 border-t border-border">
            <div className="text-xs uppercase tracking-wide text-muted-foreground mb-1">
              {t("orders.fields.notes")}
            </div>
            <p className="text-sm whitespace-pre-wrap">{invoice.notes}</p>
          </div>
        )}
      </div>
    </>
  );
}
