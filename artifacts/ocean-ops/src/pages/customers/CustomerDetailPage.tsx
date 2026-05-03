import { useState, type FormEvent } from "react";
import { useTranslation } from "react-i18next";
import { Link, useLocation, useRoute } from "wouter";
import {
  ChevronLeft,
  Pencil,
  Plus,
  Trash2,
  Loader2,
  MapPin,
  User,
} from "lucide-react";
import {
  useGetCustomer,
  useDeleteCustomer,
  useCreateCustomerAddress,
  useUpdateAddress,
  useDeleteAddress,
  useCreateCustomerContact,
  useUpdateContact,
  useDeleteContact,
  getGetCustomerQueryKey,
  getListCustomersQueryKey,
  type Address,
  type Contact,
  type AddressInput,
  type ContactInput,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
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

const DAYS = ["mon", "tue", "wed", "thu", "fri", "sat", "sun"] as const;

export default function CustomerDetailPage() {
  const { t } = useTranslation();
  const lang = useLang();
  const [, setLocation] = useLocation();
  const [, params] = useRoute<{ lang: string; id: string }>("/:lang/customers/:id");
  const id = params?.id ? Number.parseInt(params.id, 10) : null;
  const queryClient = useQueryClient();
  const queryId = id ?? 0;
  const { data: customer, isLoading } = useGetCustomer(queryId, {
    query: {
      queryKey: getGetCustomerQueryKey(queryId),
      enabled: id !== null,
    },
  });
  const deleteMutation = useDeleteCustomer();
  const [confirmDelete, setConfirmDelete] = useState(false);

  if (id === null || (!isLoading && !customer)) {
    return (
      <>
        <PageHeader title={t("common.noResults")} />
        <Link href={`/${lang}/customers`}>
          <Button variant="outline">{t("common.back")}</Button>
        </Link>
      </>
    );
  }

  if (!customer) {
    return (
      <div className="py-10 text-center text-muted-foreground">
        <Loader2 className="h-4 w-4 inline-block animate-spin mr-2" />
        {t("common.loading")}
      </div>
    );
  }

  const billing = customer.addresses.filter((a) => a.kind === "billing");
  const delivery = customer.addresses.filter((a) => a.kind === "delivery");

  async function handleDelete() {
    if (id == null) return;
    await deleteMutation.mutateAsync({ id });
    await queryClient.invalidateQueries({ queryKey: getListCustomersQueryKey() });
    setLocation(`/${lang}/customers`);
  }

  return (
    <>
      <div className="mb-2">
        <Link
          href={`/${lang}/customers`}
          className="inline-flex items-center text-sm text-muted-foreground hover:text-foreground"
        >
          <ChevronLeft className="h-4 w-4 mr-1" />
          {t("nav.customers")}
        </Link>
      </div>
      <PageHeader
        title={customer.companyName}
        subtitle={customer.email ?? undefined}
        right={
          <>
            <Link href={`/${lang}/customers/${customer.id}/edit`}>
              <Button variant="outline" data-testid="button-edit-customer">
                <Pencil className="h-4 w-4 mr-1.5" />
                {t("common.edit")}
              </Button>
            </Link>
            <Button
              variant="ghost"
              className="text-destructive"
              onClick={() => setConfirmDelete(true)}
              data-testid="button-delete-customer"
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
              <Field label={t("customers.fields.preferredLanguage")}>
                <Badge variant="outline" className="uppercase">
                  {customer.preferredLanguage}
                </Badge>
              </Field>
              <Field label={t("customers.table.status")}>
                {customer.active ? (
                  <Badge>{t("common.active")}</Badge>
                ) : (
                  <Badge variant="secondary">{t("common.inactive")}</Badge>
                )}
              </Field>
              <Field label={t("customers.fields.vatNumber")} value={customer.vatNumber} />
              <Field label={t("customers.fields.phone")} value={customer.phone} />
              <Field label={t("customers.fields.paymentTerms")} value={customer.paymentTerms} />
              <Field label={t("customers.fields.defaultDeliveryDays")}>
                {customer.defaultDeliveryDays?.length
                  ? customer.defaultDeliveryDays
                      .filter((d): d is (typeof DAYS)[number] => (DAYS as readonly string[]).includes(d))
                      .map((d) => t(`customers.deliveryDays.${d}`))
                      .join(" · ")
                  : "—"}
              </Field>
              <Field label={t("common.createdAt")} value={formatDate(customer.createdAt, lang)} />
              <Field label={t("common.updatedAt")} value={formatDate(customer.updatedAt, lang)} />
            </dl>
            {customer.internalNotes && (
              <div className="mt-4 pt-4 border-t border-border">
                <div className="text-xs uppercase tracking-wide text-muted-foreground">
                  {t("customers.fields.internalNotes")}
                </div>
                <div className="mt-1 text-sm whitespace-pre-wrap">{customer.internalNotes}</div>
              </div>
            )}
          </div>

          <AddressesSection
            customerId={customer.id}
            kind="billing"
            title={t("customers.addresses.billing")}
            addAction={t("customers.addresses.addBilling")}
            emptyText={t("customers.addresses.noBilling")}
            items={billing}
          />

          <AddressesSection
            customerId={customer.id}
            kind="delivery"
            title={t("customers.addresses.delivery")}
            addAction={t("customers.addresses.addDelivery")}
            emptyText={t("customers.addresses.noDelivery")}
            items={delivery}
          />

          <ContactsSection customerId={customer.id} contacts={customer.contacts} />
        </div>

        <div className="space-y-4">
          <div className="rounded-lg border border-border bg-card p-5">
            <h2 className="text-sm font-semibold">{t("customers.orderHistory.title")}</h2>
            <p className="mt-2 text-sm text-muted-foreground">
              {t("customers.orderHistory.placeholder")}
            </p>
          </div>
        </div>
      </div>

      <AlertDialog open={confirmDelete} onOpenChange={setConfirmDelete}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t("common.deleteConfirm")}</AlertDialogTitle>
            <AlertDialogDescription>{customer.companyName}</AlertDialogDescription>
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

function AddressesSection({
  customerId,
  kind,
  title,
  addAction,
  emptyText,
  items,
}: {
  customerId: number;
  kind: "billing" | "delivery";
  title: string;
  addAction: string;
  emptyText: string;
  items: Address[];
}) {
  const { t } = useTranslation();
  const [openNew, setOpenNew] = useState(false);
  const [editing, setEditing] = useState<Address | null>(null);

  return (
    <div className="rounded-lg border border-border bg-card p-5">
      <div className="flex items-center justify-between mb-3">
        <h2 className="text-sm font-semibold flex items-center gap-2">
          <MapPin className="h-4 w-4 text-muted-foreground" />
          {title}
        </h2>
        <Button
          size="sm"
          variant="outline"
          onClick={() => setOpenNew(true)}
          data-testid={`button-add-address-${kind}`}
        >
          <Plus className="h-4 w-4 mr-1" />
          {addAction}
        </Button>
      </div>
      {items.length === 0 ? (
        <p className="text-sm text-muted-foreground py-4">{emptyText}</p>
      ) : (
        <ul className="divide-y divide-border">
          {items.map((a) => (
            <li key={a.id} className="py-3 flex items-start justify-between gap-3">
              <div className="text-sm">
                {a.label && (
                  <div className="font-medium">
                    {a.label}
                    {a.isDefault && (
                      <Badge variant="outline" className="ml-2 text-[10px]">
                        {t("customers.addresses.isDefault")}
                      </Badge>
                    )}
                  </div>
                )}
                <div>{a.line1}</div>
                {a.line2 && <div>{a.line2}</div>}
                <div className="text-muted-foreground">
                  {a.postalCode} {a.city} · {a.country}
                </div>
              </div>
              <div className="flex items-center gap-1 shrink-0">
                <Button
                  size="icon"
                  variant="ghost"
                  onClick={() => setEditing(a)}
                  aria-label={t("common.edit")}
                >
                  <Pencil className="h-4 w-4" />
                </Button>
                <DeleteAddressButton id={a.id} customerId={customerId} />
              </div>
            </li>
          ))}
        </ul>
      )}

      {openNew && (
        <AddressDialog
          mode="create"
          customerId={customerId}
          kind={kind}
          onClose={() => setOpenNew(false)}
        />
      )}
      {editing && (
        <AddressDialog
          mode="edit"
          customerId={customerId}
          address={editing}
          onClose={() => setEditing(null)}
        />
      )}
    </div>
  );
}

function AddressDialog({
  mode,
  customerId,
  kind,
  address,
  onClose,
}: {
  mode: "create" | "edit";
  customerId: number;
  kind?: "billing" | "delivery";
  address?: Address;
  onClose: () => void;
}) {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const create = useCreateCustomerAddress();
  const update = useUpdateAddress();
  const [form, setForm] = useState<AddressInput>({
    label: address?.label ?? null,
    kind: (address?.kind ?? kind ?? "delivery") as AddressInput["kind"],
    line1: address?.line1 ?? "",
    line2: address?.line2 ?? null,
    postalCode: address?.postalCode ?? "",
    city: address?.city ?? "",
    country: address?.country ?? "BE",
    isDefault: address?.isDefault ?? false,
  });

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    if (mode === "create") {
      await create.mutateAsync({ id: customerId, data: form });
    } else if (address) {
      await update.mutateAsync({ id: address.id, data: form });
    }
    await queryClient.invalidateQueries({ queryKey: getGetCustomerQueryKey(customerId) });
    onClose();
  }

  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>
            {mode === "create" ? t("customers.addresses.title") : t("common.edit")}
          </DialogTitle>
          <DialogDescription className="sr-only">
            {t("customers.addresses.title")}
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={onSubmit} className="space-y-3">
          <div>
            <Label>{t("customers.addresses.kind")}</Label>
            <Select
              value={form.kind}
              onValueChange={(v) => setForm({ ...form, kind: v as AddressInput["kind"] })}
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="delivery">
                  {t("customers.addresses.kindDelivery")}
                </SelectItem>
                <SelectItem value="billing">
                  {t("customers.addresses.kindBilling")}
                </SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div>
            <Label>{t("customers.addresses.label")}</Label>
            <Input
              value={form.label ?? ""}
              onChange={(e) => setForm({ ...form, label: e.target.value || null })}
            />
          </div>
          <div>
            <Label>{t("customers.addresses.line1")} *</Label>
            <Input
              required
              value={form.line1}
              onChange={(e) => setForm({ ...form, line1: e.target.value })}
            />
          </div>
          <div>
            <Label>{t("customers.addresses.line2")}</Label>
            <Input
              value={form.line2 ?? ""}
              onChange={(e) => setForm({ ...form, line2: e.target.value || null })}
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label>{t("customers.addresses.postalCode")} *</Label>
              <Input
                required
                value={form.postalCode}
                onChange={(e) => setForm({ ...form, postalCode: e.target.value })}
              />
            </div>
            <div>
              <Label>{t("customers.addresses.city")} *</Label>
              <Input
                required
                value={form.city}
                onChange={(e) => setForm({ ...form, city: e.target.value })}
              />
            </div>
          </div>
          <div>
            <Label>{t("customers.addresses.country")}</Label>
            <Input
              value={form.country ?? "BE"}
              onChange={(e) => setForm({ ...form, country: e.target.value || "BE" })}
            />
          </div>
          <div className="flex items-center justify-between rounded-md border border-border p-3">
            <Label>{t("customers.addresses.isDefault")}</Label>
            <Switch
              checked={form.isDefault ?? false}
              onCheckedChange={(v) => setForm({ ...form, isDefault: v })}
            />
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose}>
              {t("common.cancel")}
            </Button>
            <Button type="submit" disabled={create.isPending || update.isPending}>
              {t("common.save")}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function DeleteAddressButton({ id, customerId }: { id: number; customerId: number }) {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const del = useDeleteAddress();
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button
        size="icon"
        variant="ghost"
        className="text-destructive"
        onClick={() => setOpen(true)}
        aria-label={t("common.delete")}
      >
        <Trash2 className="h-4 w-4" />
      </Button>
      <AlertDialog open={open} onOpenChange={setOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t("common.deleteConfirm")}</AlertDialogTitle>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t("common.cancel")}</AlertDialogCancel>
            <AlertDialogAction
              onClick={async () => {
                await del.mutateAsync({ id });
                await queryClient.invalidateQueries({ queryKey: getGetCustomerQueryKey(customerId) });
                setOpen(false);
              }}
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

function ContactsSection({ customerId, contacts }: { customerId: number; contacts: Contact[] }) {
  const { t } = useTranslation();
  const [openNew, setOpenNew] = useState(false);
  const [editing, setEditing] = useState<Contact | null>(null);

  return (
    <div className="rounded-lg border border-border bg-card p-5">
      <div className="flex items-center justify-between mb-3">
        <h2 className="text-sm font-semibold flex items-center gap-2">
          <User className="h-4 w-4 text-muted-foreground" />
          {t("customers.contacts.title")}
        </h2>
        <Button
          size="sm"
          variant="outline"
          onClick={() => setOpenNew(true)}
          data-testid="button-add-contact"
        >
          <Plus className="h-4 w-4 mr-1" />
          {t("customers.contacts.add")}
        </Button>
      </div>
      {contacts.length === 0 ? (
        <p className="text-sm text-muted-foreground py-4">{t("customers.contacts.none")}</p>
      ) : (
        <ul className="divide-y divide-border">
          {contacts.map((c) => (
            <li key={c.id} className="py-3 flex items-start justify-between gap-3">
              <div className="text-sm">
                <div className="font-medium">
                  {c.name}
                  {c.isMain && (
                    <Badge variant="outline" className="ml-2 text-[10px]">
                      {t("customers.contacts.isMain")}
                    </Badge>
                  )}
                </div>
                {c.role && <div className="text-muted-foreground">{c.role}</div>}
                <div className="text-muted-foreground">
                  {[c.email, c.phone].filter(Boolean).join(" · ")}
                </div>
              </div>
              <div className="flex items-center gap-1 shrink-0">
                <Button
                  size="icon"
                  variant="ghost"
                  onClick={() => setEditing(c)}
                  aria-label={t("common.edit")}
                >
                  <Pencil className="h-4 w-4" />
                </Button>
                <DeleteContactButton id={c.id} customerId={customerId} />
              </div>
            </li>
          ))}
        </ul>
      )}
      {openNew && (
        <ContactDialog mode="create" customerId={customerId} onClose={() => setOpenNew(false)} />
      )}
      {editing && (
        <ContactDialog
          mode="edit"
          customerId={customerId}
          contact={editing}
          onClose={() => setEditing(null)}
        />
      )}
    </div>
  );
}

function ContactDialog({
  mode,
  customerId,
  contact,
  onClose,
}: {
  mode: "create" | "edit";
  customerId: number;
  contact?: Contact;
  onClose: () => void;
}) {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const create = useCreateCustomerContact();
  const update = useUpdateContact();
  const [form, setForm] = useState<ContactInput>({
    name: contact?.name ?? "",
    role: contact?.role ?? null,
    email: contact?.email ?? null,
    phone: contact?.phone ?? null,
    isMain: contact?.isMain ?? false,
  });
  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    if (mode === "create") {
      await create.mutateAsync({ id: customerId, data: form });
    } else if (contact) {
      await update.mutateAsync({ id: contact.id, data: form });
    }
    await queryClient.invalidateQueries({ queryKey: getGetCustomerQueryKey(customerId) });
    onClose();
  }
  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>
            {mode === "create" ? t("customers.contacts.add") : t("common.edit")}
          </DialogTitle>
          <DialogDescription className="sr-only">
            {t("customers.contacts.title")}
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={onSubmit} className="space-y-3">
          <div>
            <Label>{t("customers.contacts.name")} *</Label>
            <Input
              required
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
            />
          </div>
          <div>
            <Label>{t("customers.contacts.role")}</Label>
            <Input
              value={form.role ?? ""}
              onChange={(e) => setForm({ ...form, role: e.target.value || null })}
            />
          </div>
          <div>
            <Label>{t("customers.contacts.email")}</Label>
            <Input
              type="email"
              value={form.email ?? ""}
              onChange={(e) => setForm({ ...form, email: e.target.value || null })}
            />
          </div>
          <div>
            <Label>{t("customers.contacts.phone")}</Label>
            <Input
              value={form.phone ?? ""}
              onChange={(e) => setForm({ ...form, phone: e.target.value || null })}
            />
          </div>
          <div className="flex items-center justify-between rounded-md border border-border p-3">
            <Label>{t("customers.contacts.isMain")}</Label>
            <Switch
              checked={form.isMain ?? false}
              onCheckedChange={(v) => setForm({ ...form, isMain: v })}
            />
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose}>
              {t("common.cancel")}
            </Button>
            <Button type="submit" disabled={create.isPending || update.isPending}>
              {t("common.save")}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function DeleteContactButton({ id, customerId }: { id: number; customerId: number }) {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const del = useDeleteContact();
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button
        size="icon"
        variant="ghost"
        className="text-destructive"
        onClick={() => setOpen(true)}
        aria-label={t("common.delete")}
      >
        <Trash2 className="h-4 w-4" />
      </Button>
      <AlertDialog open={open} onOpenChange={setOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t("common.deleteConfirm")}</AlertDialogTitle>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t("common.cancel")}</AlertDialogCancel>
            <AlertDialogAction
              onClick={async () => {
                await del.mutateAsync({ id });
                await queryClient.invalidateQueries({ queryKey: getGetCustomerQueryKey(customerId) });
                setOpen(false);
              }}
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
