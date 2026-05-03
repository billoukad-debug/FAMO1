import { useState, useMemo } from "react";
import { useTranslation } from "react-i18next";
import { Link, useLocation } from "wouter";
import { ChevronLeft, Plus, Trash2, Lock } from "lucide-react";
import {
  useListCustomers,
  useGetCustomer,
  useListProducts,
  useGetCustomerPrices,
  useCreateOrder,
  getListOrdersQueryKey,
  getGetCustomerQueryKey,
  getGetCustomerPricesQueryKey,
  type Address,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import PageHeader from "@/components/PageHeader";
import { useLang } from "@/i18n/useLang";

interface LineItem {
  productId: number;
  productName: string;
  unitType: string;
  orderedQuantity: string;
  pricePerKg: string;
  vatRate: string;
}

const DELIVERY_SLOTS = [
  "06:00 – 09:00",
  "09:00 – 12:00",
  "12:00 – 15:00",
  "15:00 – 18:00",
  "18:00 – 21:00",
];

function lineTotal(item: LineItem) {
  const qty = parseFloat(item.orderedQuantity) || 0;
  const price = parseFloat(item.pricePerKg) || 0;
  return qty * price;
}

export default function OrderFormPage() {
  const { t, i18n } = useTranslation();
  const lang = useLang();
  const [, setLocation] = useLocation();
  const qc = useQueryClient();

  const [customerId, setCustomerId] = useState<number | null>(null);
  const [deliveryAddressId, setDeliveryAddressId] = useState<number | null>(null);
  const [deliveryDate, setDeliveryDate] = useState("");
  const [deliverySlot, setDeliverySlot] = useState<string>("09:00 – 12:00");
  const [customTime, setCustomTime] = useState("");
  const [useCustomTime, setUseCustomTime] = useState(false);
  const [orderNotes, setOrderNotes] = useState("");
  const [items, setItems] = useState<LineItem[]>([]);

  const [selProductId, setSelProductId] = useState<number | null>(null);
  const [selQty, setSelQty] = useState("1");

  const { data: customers } = useListCustomers();
  const { data: customer } = useGetCustomer(customerId ?? 0, {
    query: { queryKey: getGetCustomerQueryKey(customerId ?? 0), enabled: !!customerId },
  });
  const { data: products } = useListProducts();
  const { data: customerPrices } = useGetCustomerPrices(customerId ?? 0, {
    query: { queryKey: getGetCustomerPricesQueryKey(customerId ?? 0), enabled: !!customerId },
  });

  const createOrder = useCreateOrder();

  const deliveryAddresses: Address[] = useMemo(
    () => customer?.addresses.filter((a) => a.kind === "delivery" || a.kind === "both") ?? [],
    [customer],
  );

  const langKey = i18n.language.startsWith("fr")
    ? "nameFr"
    : i18n.language.startsWith("en")
    ? "nameEn"
    : "nameNl";

  function getProductName(p: { nameNl: string; nameFr: string; nameEn: string }) {
    if (langKey === "nameFr") return p.nameFr || p.nameNl;
    if (langKey === "nameEn") return p.nameEn || p.nameNl;
    return p.nameNl;
  }

  function priceForProduct(productId: number): string {
    const cp = customerPrices?.find((p) => p.productId === productId);
    if (cp) return cp.pricePerKg;
    const prod = products?.find((p) => p.id === productId);
    return prod?.pricePerKg ?? "";
  }

  const selectedProductPrice = selProductId ? priceForProduct(selProductId) : "";
  const selectedProduct = products?.find((p) => p.id === selProductId);

  function handleProductChange(productId: number) {
    setSelProductId(productId);
  }

  function addItem() {
    if (!selProductId || !selQty || !selectedProductPrice) return;
    const prod = products?.find((p) => p.id === selProductId);
    if (!prod) return;
    setItems((prev) => [
      ...prev,
      {
        productId: selProductId,
        productName: getProductName(prod),
        unitType: prod.unitType,
        orderedQuantity: selQty,
        pricePerKg: selectedProductPrice,
        vatRate: prod.vatRate,
      },
    ]);
    setSelProductId(null);
    setSelQty("1");
  }

  function removeItem(idx: number) {
    setItems((prev) => prev.filter((_, i) => i !== idx));
  }

  const subtotal = items.reduce((sum, i) => sum + lineTotal(i), 0);
  const vatTotal = items.reduce((sum, i) => {
    const vat = parseFloat(i.vatRate) || 0;
    return sum + lineTotal(i) * (vat / 100);
  }, 0);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!customerId || !deliveryAddressId || !deliveryDate || items.length === 0) return;

    // Build time annotation for notes
    const timeLabel = useCustomTime && customTime
      ? customTime
      : deliverySlot;
    const slotPrefix = deliveryDate ? `[${timeLabel}] ` : "";
    const combinedNotes = orderNotes
      ? `${slotPrefix}${orderNotes}`
      : slotPrefix.trim() || null;

    const order = await createOrder.mutateAsync({
      data: {
        customerId,
        deliveryAddressId,
        requestedDeliveryDate: deliveryDate,
        orderNotes: combinedNotes || null,
        items: items.map((i) => ({
          productId: i.productId,
          orderedQuantity: i.orderedQuantity,
          pricePerKg: i.pricePerKg,
          itemNotes: null,
        })),
      },
    });
    await qc.invalidateQueries({ queryKey: getListOrdersQueryKey() });
    setLocation(`/${lang}/orders/${order.id}`);
  }

  const isSubmitting = createOrder.isPending;
  const canAdd = !!selProductId && !!selQty && Number(selQty) > 0 && !!selectedProductPrice;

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
      <PageHeader title={t("orders.new")} />

      <form onSubmit={handleSubmit} className="space-y-6 max-w-3xl">
        {/* ── Customer & delivery info ── */}
        <div className="rounded-lg border border-border bg-card p-5 space-y-4">
          <h2 className="text-sm font-semibold">{t("orders.fields.customer")}</h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <Label>{t("orders.fields.customer")} *</Label>
              <Select
                value={customerId ? String(customerId) : ""}
                onValueChange={(v) => {
                  setCustomerId(Number(v));
                  setDeliveryAddressId(null);
                }}
              >
                <SelectTrigger>
                  <SelectValue placeholder={t("orders.selectCustomer")} />
                </SelectTrigger>
                <SelectContent>
                  {customers?.map((c) => (
                    <SelectItem key={c.id} value={String(c.id)}>
                      {c.companyName}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label>{t("orders.fields.deliveryAddress")} *</Label>
              <Select
                value={deliveryAddressId ? String(deliveryAddressId) : ""}
                onValueChange={(v) => setDeliveryAddressId(Number(v))}
                disabled={!customerId || deliveryAddresses.length === 0}
              >
                <SelectTrigger>
                  <SelectValue placeholder={t("orders.selectAddress")} />
                </SelectTrigger>
                <SelectContent>
                  {deliveryAddresses.map((a) => (
                    <SelectItem key={a.id} value={String(a.id)}>
                      {a.label ? `${a.label} — ` : ""}{a.city}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          {/* Delivery date + time slot */}
          <div className="space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <Label>{t("orders.fields.deliveryDate")} *</Label>
                <Input
                  type="date"
                  required
                  value={deliveryDate}
                  onChange={(e) => setDeliveryDate(e.target.value)}
                />
              </div>

              <div>
                <Label>{t("orders.fields.deliverySlot")}</Label>
                {!useCustomTime ? (
                  <Select
                    value={deliverySlot}
                    onValueChange={setDeliverySlot}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {DELIVERY_SLOTS.map((s) => (
                        <SelectItem key={s} value={s}>{s}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                ) : (
                  <Input
                    type="time"
                    value={customTime}
                    onChange={(e) => setCustomTime(e.target.value)}
                    placeholder="07:30"
                  />
                )}
              </div>
            </div>

            <button
              type="button"
              className="text-xs text-primary underline underline-offset-2"
              onClick={() => {
                setUseCustomTime((v) => !v);
                setCustomTime("");
              }}
            >
              {useCustomTime
                ? t("orders.switchToSlot")
                : t("orders.switchToExactTime")}
            </button>
          </div>

          <div>
            <Label>{t("orders.fields.notes")}</Label>
            <Textarea
              rows={2}
              value={orderNotes}
              onChange={(e) => setOrderNotes(e.target.value)}
            />
          </div>
        </div>

        {/* ── Products ── */}
        <div className="rounded-lg border border-border bg-card p-5 space-y-4">
          <h2 className="text-sm font-semibold">{t("orders.items")}</h2>

          <div className="flex flex-wrap gap-3 items-end">
            <div className="flex-1 min-w-[180px]">
              <Label>{t("orders.selectProduct")}</Label>
              <Select
                value={selProductId ? String(selProductId) : ""}
                onValueChange={(v) => handleProductChange(Number(v))}
              >
                <SelectTrigger>
                  <SelectValue placeholder={t("orders.selectProduct")} />
                </SelectTrigger>
                <SelectContent>
                  {products?.filter((p) => p.available).map((p) => (
                    <SelectItem key={p.id} value={String(p.id)}>
                      {getProductName(p)} ({p.sku})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* Quantity — starts at 0, step 1, user can type decimals */}
            <div className="w-28">
              <Label>{t("orders.quantity")} (kg) *</Label>
              <Input
                type="number"
                step="1"
                min="0"
                placeholder="0"
                value={selQty}
                onChange={(e) => setSelQty(e.target.value)}
              />
            </div>

            {/* Price — read-only, from customer/catalog */}
            <div className="w-32">
              <Label className="flex items-center gap-1">
                {t("orders.price")}
                <Lock className="h-3 w-3 text-muted-foreground" />
              </Label>
              <div className="flex items-center h-9 px-3 rounded-md border border-border bg-muted/50 text-sm tabular-nums text-muted-foreground select-none">
                {selectedProductPrice
                  ? `€ ${Number(selectedProductPrice).toFixed(2)}`
                  : "—"}
              </div>
            </div>

            {selProductId && selectedProduct && (
              <div className="text-xs text-muted-foreground pb-2">
                {selectedProduct.unitType} · BTW {selectedProduct.vatRate}%
                {customerPrices?.find((p) => p.productId === selProductId) && (
                  <span className="ml-1 text-primary">★ {t("orders.customerPrice")}</span>
                )}
              </div>
            )}

            <Button
              type="button"
              variant="outline"
              onClick={addItem}
              disabled={!canAdd}
            >
              <Plus className="h-4 w-4 mr-1" />
              {t("orders.addItem")}
            </Button>
          </div>

          {/* Price locked notice */}
          {!customerId && (
            <p className="text-xs text-muted-foreground">
              {t("orders.priceNote")}
            </p>
          )}
          {customerId && (
            <p className="text-xs text-muted-foreground">
              {t("orders.priceReadOnly")}
            </p>
          )}

          {items.length === 0 ? (
            <p className="text-sm text-muted-foreground py-2">{t("orders.noItems")}</p>
          ) : (
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border">
                  <th className="text-left py-2 font-medium">{t("orders.items")}</th>
                  <th className="text-right py-2 font-medium">{t("orders.quantity")}</th>
                  <th className="text-right py-2 font-medium">{t("orders.price")}</th>
                  <th className="text-right py-2 font-medium">{t("orders.lineTotal")}</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {items.map((item, idx) => (
                  <tr key={idx} className="border-b border-border last:border-0">
                    <td className="py-2">{item.productName}</td>
                    <td className="py-2 text-right tabular-nums">{item.orderedQuantity} kg</td>
                    <td className="py-2 text-right tabular-nums">€{Number(item.pricePerKg).toFixed(2)}</td>
                    <td className="py-2 text-right tabular-nums">€{lineTotal(item).toFixed(2)}</td>
                    <td className="py-2 text-right">
                      <Button
                        type="button"
                        size="icon"
                        variant="ghost"
                        className="text-destructive h-7 w-7"
                        onClick={() => removeItem(idx)}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr>
                  <td colSpan={3} className="pt-3 text-right text-sm font-medium">
                    {t("orders.fields.total")}
                  </td>
                  <td className="pt-3 text-right tabular-nums font-semibold">
                    €{subtotal.toFixed(2)}
                  </td>
                  <td />
                </tr>
                <tr>
                  <td colSpan={3} className="text-right text-xs text-muted-foreground">BTW</td>
                  <td className="text-right tabular-nums text-xs text-muted-foreground">
                    €{vatTotal.toFixed(2)}
                  </td>
                  <td />
                </tr>
                <tr>
                  <td colSpan={3} className="text-right text-sm font-medium">
                    {t("orders.fields.totalIncl")}
                  </td>
                  <td className="text-right tabular-nums font-semibold">
                    €{(subtotal + vatTotal).toFixed(2)}
                  </td>
                  <td />
                </tr>
              </tfoot>
            </table>
          )}
        </div>

        <div className="flex gap-3">
          <Button
            type="submit"
            disabled={
              isSubmitting ||
              !customerId ||
              !deliveryAddressId ||
              !deliveryDate ||
              items.length === 0
            }
          >
            {isSubmitting ? t("common.saving") : t("common.save")}
          </Button>
          <Link href={`/${lang}/orders`}>
            <Button type="button" variant="outline">{t("common.cancel")}</Button>
          </Link>
        </div>
      </form>
    </>
  );
}
