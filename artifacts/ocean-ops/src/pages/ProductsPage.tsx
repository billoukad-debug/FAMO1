import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Link } from "wouter";
import { Plus, Search, Loader2, ChevronRight } from "lucide-react";
import { useListProducts, getListProductsQueryKey } from "@workspace/api-client-react";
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
import { productName, formatPrice, formatNumber } from "@/lib/format";

const CATEGORIES = ["fish", "shellfish", "crustacean", "cephalopod", "smoked", "other"] as const;

export default function ProductsPage() {
  const { t } = useTranslation();
  const lang = useLang();
  const [q, setQ] = useState("");
  const [category, setCategory] = useState<string>("all");
  const [availability, setAvailability] = useState<string>("all");

  const params = useMemo(() => {
    const p: Record<string, string | boolean> = {};
    if (q.trim()) p.q = q.trim();
    if (category !== "all") p.category = category;
    if (availability === "yes") p.available = true;
    if (availability === "no") p.available = false;
    return p;
  }, [q, category, availability]);

  const { data, isLoading } = useListProducts(params, {
    query: {
      queryKey: getListProductsQueryKey(params),
      placeholderData: (prev) => prev,
    },
  });

  return (
    <>
      <PageHeader
        title={t("products.title")}
        subtitle={t("products.subtitle")}
        right={
          <Link href={`/${lang}/products/new`}>
            <Button data-testid="button-new-product">
              <Plus className="h-4 w-4 mr-1.5" />
              {t("products.new")}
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
            placeholder={t("products.filters.searchPlaceholder")}
            className="pl-8"
            data-testid="input-search-products"
          />
        </div>
        <Select value={category} onValueChange={setCategory}>
          <SelectTrigger className="w-full sm:w-44" data-testid="select-category">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">
              {t("products.filters.category")} — {t("products.filters.all")}
            </SelectItem>
            {CATEGORIES.map((c) => (
              <SelectItem key={c} value={c}>
                {t(`products.categories.${c}`)}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select value={availability} onValueChange={setAvailability}>
          <SelectTrigger className="w-full sm:w-44" data-testid="select-availability">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">{t("products.filters.all")}</SelectItem>
            <SelectItem value="yes">{t("products.available_yes")}</SelectItem>
            <SelectItem value="no">{t("products.available_no")}</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <div className="rounded-lg border border-border bg-card">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-24">{t("products.table.sku")}</TableHead>
              <TableHead>{t("products.table.name")}</TableHead>
              <TableHead className="hidden md:table-cell">{t("products.table.category")}</TableHead>
              <TableHead className="hidden md:table-cell">{t("products.table.origin")}</TableHead>
              <TableHead className="hidden lg:table-cell">{t("products.table.unit")}</TableHead>
              <TableHead className="text-right">{t("products.table.price")}</TableHead>
              <TableHead className="text-right hidden md:table-cell">{t("products.table.vat")}</TableHead>
              <TableHead className="text-right">{t("products.table.available")}</TableHead>
              <TableHead className="w-8" aria-label={t("common.actions")} />
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading && !data && (
              <TableRow>
                <TableCell colSpan={9} className="text-center py-10">
                  <Loader2 className="h-4 w-4 animate-spin inline-block mr-2" />
                  {t("common.loading")}
                </TableCell>
              </TableRow>
            )}
            {data && data.length === 0 && (
              <TableRow>
                <TableCell colSpan={9} className="text-center py-10 text-muted-foreground">
                  {t("common.noResults")}
                </TableCell>
              </TableRow>
            )}
            {data?.map((p) => (
              <TableRow
                key={p.id}
                className="cursor-pointer hover:bg-muted/50"
                data-testid={`row-product-${p.id}`}
              >
                <TableCell className="font-mono text-xs">
                  <Link href={`/${lang}/products/${p.id}`} className="block">{p.sku}</Link>
                </TableCell>
                <TableCell className="font-medium">
                  <Link href={`/${lang}/products/${p.id}`} className="block">
                    {productName(p, lang)}
                    {p.latinName && (
                      <div className="text-xs text-muted-foreground italic font-normal">{p.latinName}</div>
                    )}
                  </Link>
                </TableCell>
                <TableCell className="hidden md:table-cell text-sm">
                  <Link href={`/${lang}/products/${p.id}`} className="block">
                    {p.category ? t(`products.categories.${p.category}`) : "—"}
                  </Link>
                </TableCell>
                <TableCell className="hidden md:table-cell text-sm">
                  <Link href={`/${lang}/products/${p.id}`} className="block">{p.origin ?? "—"}</Link>
                </TableCell>
                <TableCell className="hidden lg:table-cell text-sm">
                  <Link href={`/${lang}/products/${p.id}`} className="block">
                    {t(`products.units.${p.unitType}`, p.unitType)}
                  </Link>
                </TableCell>
                <TableCell className="text-right tabular-nums">
                  <Link href={`/${lang}/products/${p.id}`} className="block">{formatPrice(p.pricePerKg, lang)}</Link>
                </TableCell>
                <TableCell className="text-right tabular-nums hidden md:table-cell text-sm text-muted-foreground">
                  <Link href={`/${lang}/products/${p.id}`} className="block">{formatNumber(p.vatRate, lang, 0)}%</Link>
                </TableCell>
                <TableCell className="text-right">
                  <Link href={`/${lang}/products/${p.id}`} className="block">
                    {p.available ? (
                      <Badge>{t("products.available_yes")}</Badge>
                    ) : (
                      <Badge variant="secondary">{t("products.available_no")}</Badge>
                    )}
                  </Link>
                </TableCell>
                <TableCell className="text-right text-muted-foreground">
                  <Link href={`/${lang}/products/${p.id}`} className="block">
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
