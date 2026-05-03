import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Link, useLocation, useRoute } from "wouter";
import { ChevronLeft, Pencil, Trash2, Loader2 } from "lucide-react";
import {
  useGetProduct,
  useDeleteProduct,
  getListProductsQueryKey,
  getGetProductQueryKey,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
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
import { formatPrice, formatNumber, formatDate, productName } from "@/lib/format";

export default function ProductDetailPage() {
  const { t } = useTranslation();
  const lang = useLang();
  const [, setLocation] = useLocation();
  const [, params] = useRoute<{ lang: string; id: string }>("/:lang/products/:id");
  const id = params?.id ? Number.parseInt(params.id, 10) : null;
  const queryClient = useQueryClient();
  const queryId = id ?? 0;
  const { data: product, isLoading } = useGetProduct(queryId, {
    query: {
      queryKey: getGetProductQueryKey(queryId),
      enabled: id !== null,
    },
  });
  const del = useDeleteProduct();
  const [confirm, setConfirm] = useState(false);

  if (id === null || (!isLoading && !product)) {
    return (
      <>
        <PageHeader title={t("common.noResults")} />
        <Link href={`/${lang}/products`}>
          <Button variant="outline">{t("common.back")}</Button>
        </Link>
      </>
    );
  }
  if (!product) {
    return (
      <div className="py-10 text-center text-muted-foreground">
        <Loader2 className="h-4 w-4 inline-block animate-spin mr-2" />
        {t("common.loading")}
      </div>
    );
  }

  async function handleDelete() {
    if (id == null) return;
    await del.mutateAsync({ id });
    await queryClient.invalidateQueries({ queryKey: getListProductsQueryKey() });
    setLocation(`/${lang}/products`);
  }

  return (
    <>
      <div className="mb-2">
        <Link
          href={`/${lang}/products`}
          className="inline-flex items-center text-sm text-muted-foreground hover:text-foreground"
        >
          <ChevronLeft className="h-4 w-4 mr-1" />
          {t("nav.products")}
        </Link>
      </div>
      <PageHeader
        title={productName(product, lang)}
        subtitle={product.latinName ?? undefined}
        right={
          <>
            <Link href={`/${lang}/products/${product.id}/edit`}>
              <Button variant="outline" data-testid="button-edit-product">
                <Pencil className="h-4 w-4 mr-1.5" />
                {t("common.edit")}
              </Button>
            </Link>
            <Button
              variant="ghost"
              className="text-destructive"
              onClick={() => setConfirm(true)}
              data-testid="button-delete-product"
            >
              <Trash2 className="h-4 w-4 mr-1.5" />
              {t("common.delete")}
            </Button>
          </>
        }
      />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="lg:col-span-2 space-y-4">
          <div className="rounded-lg border border-border bg-card p-5">
            <h2 className="text-sm font-semibold mb-3">{t("common.details")}</h2>
            <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-3 text-sm">
              <Field label={t("products.fields.sku")}>
                <span className="font-mono">{product.sku}</span>
              </Field>
              <Field label={t("products.fields.available")}>
                {product.available ? (
                  <Badge>{t("products.available_yes")}</Badge>
                ) : (
                  <Badge variant="secondary">{t("products.available_no")}</Badge>
                )}
              </Field>
              <Field label={t("products.fields.category")}>
                {product.category ? t(`products.categories.${product.category}`) : "—"}
              </Field>
              <Field label={t("products.fields.unitType")}>
                {t(`products.units.${product.unitType}`, product.unitType)}
              </Field>
              <Field label={t("products.fields.pricePerKg")}>
                {formatPrice(product.pricePerKg, lang)}
              </Field>
              <Field label={t("products.fields.vatRate")}>
                {formatNumber(product.vatRate, lang, 2)}%
              </Field>
              <Field label={t("products.fields.standardBoxWeightKg")}>
                {product.standardBoxWeightKg
                  ? `${formatNumber(product.standardBoxWeightKg, lang, 3)} kg`
                  : t("products.noBoxWeight")}
              </Field>
              <Field label={t("products.fields.origin")} value={product.origin} />
              <Field label={t("products.fields.faoArea")} value={product.faoArea} />
              <Field label={t("products.fields.certifications")}>
                {product.certifications?.length ? (
                  <div className="flex gap-1 flex-wrap">
                    {product.certifications.map((c) => (
                      <Badge key={c} variant="outline" className="text-xs">{c}</Badge>
                    ))}
                  </div>
                ) : (
                  "—"
                )}
              </Field>
              <Field label={t("common.createdAt")} value={formatDate(product.createdAt, lang)} />
              <Field label={t("common.updatedAt")} value={formatDate(product.updatedAt, lang)} />
            </dl>
          </div>

          <div className="rounded-lg border border-border bg-card p-5">
            <h2 className="text-sm font-semibold mb-3">{t("products.title")} — NL · FR · EN</h2>
            <dl className="grid grid-cols-1 sm:grid-cols-3 gap-x-6 gap-y-3 text-sm">
              <Field label="NL" value={product.nameNl} />
              <Field label="FR" value={product.nameFr} />
              <Field label="EN" value={product.nameEn} />
            </dl>
          </div>

          {product.internalNotes && (
            <div className="rounded-lg border border-border bg-card p-5">
              <h2 className="text-sm font-semibold mb-2">{t("products.fields.internalNotes")}</h2>
              <div className="text-sm whitespace-pre-wrap">{product.internalNotes}</div>
            </div>
          )}
        </div>
      </div>

      <AlertDialog open={confirm} onOpenChange={setConfirm}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t("common.deleteConfirm")}</AlertDialogTitle>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t("common.cancel")}</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDelete}
              className="bg-destructive text-destructive-foreground"
            >
              {t("common.delete")}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}

function Field({
  label,
  value,
  children,
}: {
  label: string;
  value?: string | null;
  children?: React.ReactNode;
}) {
  return (
    <div>
      <dt className="text-xs uppercase tracking-wide text-muted-foreground">{label}</dt>
      <dd className="mt-0.5">{children ?? (value ? value : "—")}</dd>
    </div>
  );
}
