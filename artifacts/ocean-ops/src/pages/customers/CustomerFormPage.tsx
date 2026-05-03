import { useEffect, useState, type FormEvent } from "react";
import { useTranslation } from "react-i18next";
import { Link, useLocation, useRoute } from "wouter";
import { ChevronLeft, Loader2 } from "lucide-react";
import {
  useCreateCustomer,
  useGetCustomer,
  useUpdateCustomer,
  type CustomerInput,
  getListCustomersQueryKey,
  getGetCustomerQueryKey,
} from "@workspace/api-client-react";
// queryKey explicit for orval-generated UseQueryOptions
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

const DAYS = ["mon", "tue", "wed", "thu", "fri", "sat", "sun"] as const;

type FormState = {
  companyName: string;
  vatNumber: string;
  email: string;
  phone: string;
  preferredLanguage: "nl" | "fr" | "en";
  paymentTerms: string;
  internalNotes: string;
  defaultDeliveryDays: string[];
  active: boolean;
};

const INITIAL: FormState = {
  companyName: "",
  vatNumber: "",
  email: "",
  phone: "",
  preferredLanguage: "nl",
  paymentTerms: "",
  internalNotes: "",
  defaultDeliveryDays: [],
  active: true,
};

export default function CustomerFormPage() {
  const { t } = useTranslation();
  const lang = useLang();
  const [, setLocation] = useLocation();
  const [, params] = useRoute<{ lang: string; id: string }>("/:lang/customers/:id/edit");
  const id = params?.id ? Number.parseInt(params.id, 10) : null;
  const isEdit = id !== null && Number.isFinite(id);
  const queryClient = useQueryClient();

  const customerIdForQuery = isEdit && id != null ? id : 0;
  const { data: existing } = useGetCustomer(customerIdForQuery, {
    query: {
      queryKey: getGetCustomerQueryKey(customerIdForQuery),
      enabled: isEdit,
    },
  });

  const [form, setForm] = useState<FormState>(INITIAL);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (existing && isEdit) {
      setForm({
        companyName: existing.companyName,
        vatNumber: existing.vatNumber ?? "",
        email: existing.email ?? "",
        phone: existing.phone ?? "",
        preferredLanguage: existing.preferredLanguage as FormState["preferredLanguage"],
        paymentTerms: existing.paymentTerms ?? "",
        internalNotes: existing.internalNotes ?? "",
        defaultDeliveryDays: existing.defaultDeliveryDays ?? [],
        active: existing.active,
      });
    }
  }, [existing, isEdit]);

  const createMutation = useCreateCustomer();
  const updateMutation = useUpdateCustomer();
  const isPending = createMutation.isPending || updateMutation.isPending;

  function buildPayload(): CustomerInput {
    return {
      companyName: form.companyName.trim(),
      vatNumber: form.vatNumber.trim() || null,
      email: form.email.trim() || null,
      phone: form.phone.trim() || null,
      preferredLanguage: form.preferredLanguage,
      paymentTerms: form.paymentTerms.trim() || null,
      internalNotes: form.internalNotes.trim() || null,
      defaultDeliveryDays: form.defaultDeliveryDays.length
        ? (form.defaultDeliveryDays as CustomerInput["defaultDeliveryDays"])
        : null,
      active: form.active,
    };
  }

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    try {
      if (isEdit && id != null) {
        await updateMutation.mutateAsync({ id, data: buildPayload() });
        await queryClient.invalidateQueries({ queryKey: getGetCustomerQueryKey(id) });
        await queryClient.invalidateQueries({ queryKey: getListCustomersQueryKey() });
        setLocation(`/${lang}/customers/${id}`);
      } else {
        const created = await createMutation.mutateAsync({ data: buildPayload() });
        await queryClient.invalidateQueries({ queryKey: getListCustomersQueryKey() });
        setLocation(`/${lang}/customers/${created.id}`);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : t("common.errorBody"));
    }
  }

  function toggleDay(day: string) {
    setForm((f) => ({
      ...f,
      defaultDeliveryDays: f.defaultDeliveryDays.includes(day)
        ? f.defaultDeliveryDays.filter((d) => d !== day)
        : [...f.defaultDeliveryDays, day],
    }));
  }

  return (
    <>
      <div className="mb-2">
        <Link
          href={isEdit && id != null ? `/${lang}/customers/${id}` : `/${lang}/customers`}
          className="inline-flex items-center text-sm text-muted-foreground hover:text-foreground"
        >
          <ChevronLeft className="h-4 w-4 mr-1" />
          {t("common.back")}
        </Link>
      </div>
      <PageHeader title={isEdit ? t("customers.edit") : t("customers.new")} />

      <form onSubmit={onSubmit} className="max-w-3xl space-y-6">
        <div className="rounded-lg border border-border bg-card p-5 space-y-4">
          <div>
            <Label htmlFor="companyName">{t("customers.fields.companyName")} *</Label>
            <Input
              id="companyName"
              required
              value={form.companyName}
              onChange={(e) => setForm({ ...form, companyName: e.target.value })}
              data-testid="input-company-name"
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <Label htmlFor="vat">{t("customers.fields.vatNumber")}</Label>
              <Input
                id="vat"
                value={form.vatNumber}
                onChange={(e) => setForm({ ...form, vatNumber: e.target.value })}
                placeholder="BE0123.456.789"
              />
            </div>
            <div>
              <Label htmlFor="lang">{t("customers.fields.preferredLanguage")} *</Label>
              <Select
                value={form.preferredLanguage}
                onValueChange={(v) => setForm({ ...form, preferredLanguage: v as FormState["preferredLanguage"] })}
              >
                <SelectTrigger id="lang" data-testid="select-preferred-language">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="nl">{t("lang.nl")}</SelectItem>
                  <SelectItem value="fr">{t("lang.fr")}</SelectItem>
                  <SelectItem value="en">{t("lang.en")}</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <Label htmlFor="email">{t("customers.fields.email")}</Label>
              <Input
                id="email"
                type="email"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
              />
            </div>
            <div>
              <Label htmlFor="phone">{t("customers.fields.phone")}</Label>
              <Input
                id="phone"
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
              />
            </div>
          </div>
          <div>
            <Label htmlFor="terms">{t("customers.fields.paymentTerms")}</Label>
            <Select
              value={form.paymentTerms}
              onValueChange={(v) => setForm({ ...form, paymentTerms: v })}
            >
              <SelectTrigger id="terms">
                <SelectValue placeholder={t("customers.fields.paymentTermsPlaceholder")} />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="direct">{t("customers.paymentOptions.direct")}</SelectItem>
                <SelectItem value="15">{t("customers.paymentOptions.days15")}</SelectItem>
                <SelectItem value="30">{t("customers.paymentOptions.days30")}</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div>
            <Label>{t("customers.fields.defaultDeliveryDays")}</Label>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {DAYS.map((d) => {
                const active = form.defaultDeliveryDays.includes(d);
                return (
                  <button
                    key={d}
                    type="button"
                    onClick={() => toggleDay(d)}
                    className={`px-3 py-1.5 text-xs font-medium rounded-md border ${
                      active
                        ? "border-primary bg-primary text-primary-foreground"
                        : "border-border bg-background text-muted-foreground hover:text-foreground"
                    }`}
                    data-testid={`toggle-day-${d}`}
                  >
                    {t(`customers.deliveryDays.${d}`)}
                  </button>
                );
              })}
            </div>
          </div>
          <div>
            <Label htmlFor="notes">{t("customers.fields.internalNotes")}</Label>
            <Textarea
              id="notes"
              rows={3}
              value={form.internalNotes}
              onChange={(e) => setForm({ ...form, internalNotes: e.target.value })}
            />
          </div>
          <div className="flex items-center justify-between rounded-md border border-border p-3">
            <div>
              <Label htmlFor="active" className="text-sm">{t("customers.fields.active")}</Label>
            </div>
            <Switch
              id="active"
              checked={form.active}
              onCheckedChange={(v) => setForm({ ...form, active: v })}
              data-testid="switch-active"
            />
          </div>
        </div>

        {error && (
          <div className="text-sm text-destructive">{error}</div>
        )}

        <div className="flex items-center gap-2">
          <Button type="submit" disabled={isPending} data-testid="button-save-customer">
            {isPending && <Loader2 className="h-4 w-4 mr-1.5 animate-spin" />}
            {isPending ? t("common.saving") : t("common.save")}
          </Button>
          <Link
            href={isEdit && id != null ? `/${lang}/customers/${id}` : `/${lang}/customers`}
          >
            <Button type="button" variant="outline">{t("common.cancel")}</Button>
          </Link>
        </div>
      </form>
    </>
  );
}
