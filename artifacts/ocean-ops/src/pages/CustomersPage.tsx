import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Link } from "wouter";
import { Plus, Search, Loader2, ChevronRight } from "lucide-react";
import { useListCustomers, getListCustomersQueryKey } from "@workspace/api-client-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import PageHeader from "@/components/PageHeader";
import { useLang } from "@/i18n/useLang";

const DAY_KEYS = ["mon", "tue", "wed", "thu", "fri", "sat", "sun"] as const;

export default function CustomersPage() {
  const { t } = useTranslation();
  const lang = useLang();
  const [q, setQ] = useState("");
  const [language, setLanguage] = useState<string>("all");
  const [status, setStatus] = useState<string>("all");

  const params = useMemo(() => {
    const p: Record<string, string | boolean> = {};
    if (q.trim()) p.q = q.trim();
    if (language !== "all") p.language = language;
    if (status === "active") p.active = true;
    if (status === "inactive") p.active = false;
    return p;
  }, [q, language, status]);

  const { data, isLoading } = useListCustomers(params, {
    query: {
      queryKey: getListCustomersQueryKey(params),
      placeholderData: (prev) => prev,
    },
  });

  return (
    <>
      <PageHeader
        title={t("customers.title")}
        subtitle={t("customers.subtitle")}
        right={
          <Link href={`/${lang}/customers/new`}>
            <Button data-testid="button-new-customer">
              <Plus className="h-4 w-4 mr-1.5" />
              {t("customers.new")}
            </Button>
          </Link>
        }
      />

      <div className="flex flex-col sm:flex-row gap-2 mb-4">
        <div className="relative flex-1">
          <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder={t("customers.filters.searchPlaceholder")}
            className="pl-8"
            data-testid="input-search-customers"
          />
        </div>
        <Select value={language} onValueChange={setLanguage}>
          <SelectTrigger className="w-full sm:w-44" data-testid="select-language">
            <SelectValue placeholder={t("customers.filters.language")} />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">
              {t("customers.filters.language")} — {t("common.all")}
            </SelectItem>
            <SelectItem value="nl">{t("lang.nl")}</SelectItem>
            <SelectItem value="fr">{t("lang.fr")}</SelectItem>
            <SelectItem value="en">{t("lang.en")}</SelectItem>
          </SelectContent>
        </Select>
        <Select value={status} onValueChange={setStatus}>
          <SelectTrigger className="w-full sm:w-40" data-testid="select-status">
            <SelectValue placeholder={t("customers.filters.status")} />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">{t("common.all")}</SelectItem>
            <SelectItem value="active">{t("common.active")}</SelectItem>
            <SelectItem value="inactive">{t("common.inactive")}</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <div className="rounded-lg border border-border bg-card">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>{t("customers.table.company")}</TableHead>
              <TableHead className="hidden md:table-cell">{t("customers.table.city")}</TableHead>
              <TableHead className="hidden md:table-cell">{t("customers.table.lang")}</TableHead>
              <TableHead className="hidden lg:table-cell">{t("customers.table.delivery")}</TableHead>
              <TableHead className="text-right">{t("customers.table.contacts")}</TableHead>
              <TableHead className="text-right">{t("customers.table.addresses")}</TableHead>
              <TableHead className="text-right">{t("customers.table.status")}</TableHead>
              <TableHead className="w-8" aria-label={t("common.actions")} />
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading && !data && (
              <TableRow>
                <TableCell colSpan={8} className="text-center py-10">
                  <Loader2 className="h-4 w-4 animate-spin inline-block mr-2" />
                  {t("common.loading")}
                </TableCell>
              </TableRow>
            )}
            {data && data.length === 0 && (
              <TableRow>
                <TableCell colSpan={8} className="text-center py-10 text-muted-foreground">
                  {t("common.noResults")}
                </TableCell>
              </TableRow>
            )}
            {data?.map((c) => (
              <TableRow
                key={c.id}
                className="cursor-pointer hover:bg-muted/50"
                data-testid={`row-customer-${c.id}`}
              >
                <TableCell className="font-medium">
                  <Link href={`/${lang}/customers/${c.id}`} className="block">
                    {c.companyName}
                    {c.email ? (
                      <div className="text-xs text-muted-foreground font-normal">
                        {c.email}
                      </div>
                    ) : null}
                  </Link>
                </TableCell>
                <TableCell className="hidden md:table-cell">
                  <Link href={`/${lang}/customers/${c.id}`} className="block">
                    {c.primaryCity ?? "—"}
                  </Link>
                </TableCell>
                <TableCell className="hidden md:table-cell">
                  <Link href={`/${lang}/customers/${c.id}`} className="block">
                    <Badge variant="outline" className="uppercase">
                      {c.preferredLanguage}
                    </Badge>
                  </Link>
                </TableCell>
                <TableCell className="hidden lg:table-cell text-xs">
                  <Link href={`/${lang}/customers/${c.id}`} className="block">
                    {c.defaultDeliveryDays?.length
                      ? c.defaultDeliveryDays
                          .filter((d): d is (typeof DAY_KEYS)[number] =>
                            (DAY_KEYS as readonly string[]).includes(d),
                          )
                          .map((d) => t(`customers.deliveryDays.${d}`))
                          .join(" · ")
                      : "—"}
                  </Link>
                </TableCell>
                <TableCell className="text-right tabular-nums">
                  <Link href={`/${lang}/customers/${c.id}`} className="block">
                    {c.contactCount}
                  </Link>
                </TableCell>
                <TableCell className="text-right tabular-nums">
                  <Link href={`/${lang}/customers/${c.id}`} className="block">
                    {c.addressCount}
                  </Link>
                </TableCell>
                <TableCell className="text-right">
                  <Link href={`/${lang}/customers/${c.id}`} className="block">
                    {c.active ? (
                      <Badge>{t("common.active")}</Badge>
                    ) : (
                      <Badge variant="secondary">{t("common.inactive")}</Badge>
                    )}
                  </Link>
                </TableCell>
                <TableCell className="text-right text-muted-foreground">
                  <Link href={`/${lang}/customers/${c.id}`} className="block">
                    <ChevronRight className="h-4 w-4 inline-block" />
                  </Link>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </>
  );
}
