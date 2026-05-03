import { useEffect, useState, type FormEvent } from "react";
import { useTranslation } from "react-i18next";
import { Link, useLocation, useRoute } from "wouter";
import { ChevronLeft, Loader2 } from "lucide-react";
import {
  useCreateProduct,
  useGetProduct,
  useUpdateProduct,
  type ProductInput,
  getGetProductQueryKey,
  getListProductsQueryKey,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import PageHeader from "@/components/PageHeader";
import { useLang } from "@/i18n/useLang";

const CATEGORIES = ["fish", "shellfish", "crustacean", "cephalopod", "smoked", "other"] as const;
const UNITS = ["kg", "piece", "box", "crate"] as const;

type FormState = {
  sku: string;
  nameNl: string;
  nameFr: string;
  nameEn: string;
  latinName: string;
  category: string;
  unitType: "kg" | "piece" | "box" | "crate";
  pricePerKg: string;
  standardBoxWeightKg: string;
  origin: string;
  faoArea: string;
  certifications: string;
  vatRate: string;
  available: boolean;
  internalNotes: string;
};

const INITIAL: FormState = {
  sku: "",
  nameNl: "",
  nameFr: "",
  nameEn: "",
  latinName: "",
  category: "fish",
  unitType: "kg",
  pricePerKg: "0.00",
  standardBoxWeightKg: "",
  origin: "",
  faoArea: "",
  certifications: "",
  vatRate: "6.00",
  available: true,
  internalNotes: "",
};

export default function ProductFormPage() {
  const { t } = useTranslation();
  const lang = useLang();
  const [, setLocation] = useLocation();
  const [, params] = useRoute<{ lang: string; id: string }>("/:lang/products/:id/edit");
  const id = params?.id ? Number.parseInt(params.id, 10) : null;
  const isEdit = id !== null && Number.isFinite(id);
  const queryClient = useQueryClient();

  const productIdForQuery = isEdit && id != null ? id : 0;
  const { data: existing } = useGetProduct(productIdForQuery, {
    query: {
      queryKey: getGetProductQueryKey(productIdForQuery),
      enabled: isEdit,
    },
  });

  const [form, setForm] = useState<FormState>(INITIAL);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (existing && isEdit) {
      setForm({
        sku: existing.sku,
        nameNl: existing.nameNl,
        nameFr: existing.nameFr,
        nameEn: existing.nameEn,
        latinName: existing.latinName ?? "",
        category: existing.category ?? "",
        unitType: existing.unitType as FormState["unitType"],
        pricePerKg: existing.pricePerKg,
        standardBoxWeightKg: existing.standardBoxWeightKg ?? "",
        origin: existing.origin ?? "",
        faoArea: existing.faoArea ?? "",
        certifications: existing.certifications?.join(", ") ?? "",
        vatRate: existing.vatRate,
        available: existing.available,
        internalNotes: existing.internalNotes ?? "",
      });
    }
  }, [existing, isEdit]);

  const create = useCreateProduct();
  const update = useUpdateProduct();
  const isPending = create.isPending || update.isPending;

  function buildPayload(): ProductInput {
    const certs = form.certifications
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
    return {
      sku: form.sku.trim(),
      nameNl: form.nameNl.trim(),
      nameFr: form.nameFr.trim(),
      nameEn: form.nameEn.trim(),
      latinName: form.latinName.trim() || null,
      category: (form.category || null) as ProductInput["category"],
      unitType: form.unitType,
      pricePerKg: form.pricePerKg.trim(),
      standardBoxWeightKg: form.standardBoxWeightKg.trim() || null,
      origin: form.origin.trim() || null,
      faoArea: form.faoArea.trim() || null,
      certifications: certs.length ? certs : null,
      vatRate: form.vatRate.trim(),
      available: form.available,
      internalNotes: form.internalNotes.trim() || null,
    };
  }

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    try {
      if (isEdit && id != null) {
        await update.mutateAsync({ id, data: buildPayload() });
        await queryClient.invalidateQueries({ queryKey: getGetProductQueryKey(id) });
        await queryClient.invalidateQueries({ queryKey: getListProductsQueryKey() });
        setLocation(`/${lang}/products/${id}`);
      } else {
        const created = await create.mutateAsync({ data: buildPayload() });
        await queryClient.invalidateQueries({ queryKey: getListProductsQueryKey() });
        setLocation(`/${lang}/products/${created.id}`);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : t("common.errorBody"));
    }
  }

  return (
    <>
      <div className="mb-2">
        <Link
          href={isEdit && id != null ? `/${lang}/products/${id}` : `/${lang}/products`}
          className="inline-flex items-center text-sm text-muted-foreground hover:text-foreground"
        >
          <ChevronLeft className="h-4 w-4 mr-1" />
          {t("common.back")}
        </Link>
      </div>
      <PageHeader title={isEdit ? t("products.edit") : t("products.new")} />

      <form onSubmit={onSubmit} className="max-w-3xl space-y-6">
        <div className="rounded-lg border border-border bg-card p-5 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="sm:col-span-1">
              <Label>{t("products.fields.sku")} *</Label>
              <Input
                required
                value={form.sku}
                onChange={(e) => setForm({ ...form, sku: e.target.value })}
                data-testid="input-sku"
              />
            </div>
            <div className="sm:col-span-1">
              <Label>{t("products.fields.category")}</Label>
              <Select
                value={form.category}
                onValueChange={(v) => setForm({ ...form, category: v })}
              >
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {CATEGORIES.map((c) => (
                    <SelectItem key={c} value={c}>
                      {t(`products.categories.${c}`)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="sm:col-span-1">
              <Label>{t("products.fields.unitType")} *</Label>
              <Select
                value={form.unitType}
                onValueChange={(v) => setForm({ ...form, unitType: v as FormState["unitType"] })}
              >
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {UNITS.map((u) => (
                    <SelectItem key={u} value={u}>
                      {t(`products.units.${u}`)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <Label>{t("products.fields.nameNl")} *</Label>
              <Input
                required
                value={form.nameNl}
                onChange={(e) => setForm({ ...form, nameNl: e.target.value })}
              />
            </div>
            <div>
              <Label>{t("products.fields.nameFr")} *</Label>
              <Input
                required
                value={form.nameFr}
                onChange={(e) => setForm({ ...form, nameFr: e.target.value })}
              />
            </div>
            <div>
              <Label>{t("products.fields.nameEn")} *</Label>
              <Input
                required
                value={form.nameEn}
                onChange={(e) => setForm({ ...form, nameEn: e.target.value })}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <Label>{t("products.fields.latinName")}</Label>
              <Input
                value={form.latinName}
                onChange={(e) => setForm({ ...form, latinName: e.target.value })}
              />
            </div>
            <div>
              <Label>{t("products.fields.origin")}</Label>
              <Input
                value={form.origin}
                onChange={(e) => setForm({ ...form, origin: e.target.value })}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <Label>{t("products.fields.pricePerKg")} *</Label>
              <Input
                required
                inputMode="decimal"
                value={form.pricePerKg}
                onChange={(e) => setForm({ ...form, pricePerKg: e.target.value })}
              />
            </div>
            <div>
              <Label>{t("products.fields.standardBoxWeightKg")}</Label>
              <Input
                inputMode="decimal"
                placeholder="—"
                value={form.standardBoxWeightKg}
                onChange={(e) => setForm({ ...form, standardBoxWeightKg: e.target.value })}
              />
            </div>
            <div>
              <Label>{t("products.fields.vatRate")} *</Label>
              <Input
                required
                inputMode="decimal"
                value={form.vatRate}
                onChange={(e) => setForm({ ...form, vatRate: e.target.value })}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <Label>{t("products.fields.faoArea")}</Label>
              <Input
                placeholder="FAO 27"
                value={form.faoArea}
                onChange={(e) => setForm({ ...form, faoArea: e.target.value })}
              />
            </div>
            <div>
              <Label>{t("products.fields.certifications")}</Label>
              <Input
                placeholder={t("products.certificationsHelp")}
                value={form.certifications}
                onChange={(e) => setForm({ ...form, certifications: e.target.value })}
              />
            </div>
          </div>

          <div>
            <Label>{t("products.fields.internalNotes")}</Label>
            <Textarea
              rows={3}
              value={form.internalNotes}
              onChange={(e) => setForm({ ...form, internalNotes: e.target.value })}
            />
          </div>

          <div className="flex items-center justify-between rounded-md border border-border p-3">
            <Label>{t("products.fields.available")}</Label>
            <Switch
              checked={form.available}
              onCheckedChange={(v) => setForm({ ...form, available: v })}
              data-testid="switch-available"
            />
          </div>
        </div>

        {error && <div className="text-sm text-destructive">{error}</div>}

        <div className="flex items-center gap-2">
          <Button type="submit" disabled={isPending} data-testid="button-save-product">
            {isPending && <Loader2 className="h-4 w-4 mr-1.5 animate-spin" />}
            {isPending ? t("common.saving") : t("common.save")}
          </Button>
          <Link
            href={isEdit && id != null ? `/${lang}/products/${id}` : `/${lang}/products`}
          >
            <Button type="button" variant="outline">{t("common.cancel")}</Button>
          </Link>
        </div>
      </form>
    </>
  );
}
