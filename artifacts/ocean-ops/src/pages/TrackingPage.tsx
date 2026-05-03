import { useRoute } from "wouter";
import { useGetTracking, getGetTrackingQueryKey } from "@workspace/api-client-react";
import { Loader2, Package, Truck, CheckCircle2, Clock } from "lucide-react";

const STATUS_ICONS: Record<string, React.ElementType> = {
  draft: Clock,
  confirmed: Clock,
  preparing: Package,
  packed: Package,
  out_for_delivery: Truck,
  delivered: CheckCircle2,
  invoiced: CheckCircle2,
  cancelled: Clock,
};

const STATUS_LABELS: Record<string, Record<string, string>> = {
  nl: {
    draft: "Concept",
    confirmed: "Bevestigd",
    preparing: "In voorbereiding",
    packed: "Verpakt",
    out_for_delivery: "Onderweg",
    delivered: "Geleverd",
    invoiced: "Gefactureerd",
    cancelled: "Geannuleerd",
  },
  fr: {
    draft: "Brouillon",
    confirmed: "Confirmée",
    preparing: "En préparation",
    packed: "Emballée",
    out_for_delivery: "En livraison",
    delivered: "Livrée",
    invoiced: "Facturée",
    cancelled: "Annulée",
  },
  en: {
    draft: "Draft",
    confirmed: "Confirmed",
    preparing: "Preparing",
    packed: "Packed",
    out_for_delivery: "Out for delivery",
    delivered: "Delivered",
    invoiced: "Invoiced",
    cancelled: "Cancelled",
  },
};

function formatDeliveryDate(dateStr: string) {
  try {
    return new Date(dateStr + "T00:00:00").toLocaleDateString("nl-BE", {
      weekday: "long",
      year: "numeric",
      month: "long",
      day: "numeric",
    });
  } catch {
    return dateStr;
  }
}

export default function TrackingPage() {
  const [, params] = useRoute<{ token: string }>("/t/:token");
  const token = params?.token ?? "";

  const { data: tracking, isLoading, isError } = useGetTracking(token, {
    query: { queryKey: getGetTrackingQueryKey(token), enabled: !!token },
  });

  const lang = "nl";
  const labels = STATUS_LABELS[lang] ?? STATUS_LABELS.nl!;

  const StatusIcon = tracking ? (STATUS_ICONS[tracking.status] ?? Clock) : Clock;
  const isDelivered = tracking?.status === "delivered" || tracking?.status === "invoiced";

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-slate-100 flex flex-col items-center justify-start py-12 px-4">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <div className="text-2xl font-bold text-blue-900">FAMO Seafood</div>
          <div className="text-sm text-slate-500 mt-1">Jezusstraat 33 · Antwerpen</div>
        </div>

        {isLoading && (
          <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-8 text-center">
            <Loader2 className="h-8 w-8 animate-spin text-blue-600 mx-auto mb-3" />
            <p className="text-slate-500 text-sm">Bestelling ophalen…</p>
          </div>
        )}

        {isError && (
          <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-8 text-center">
            <p className="text-slate-700 font-medium">Bestelling niet gevonden.</p>
            <p className="text-slate-400 text-sm mt-1">Controleer de link en probeer opnieuw.</p>
          </div>
        )}

        {tracking && (
          <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
            <div className={`p-6 ${isDelivered ? "bg-green-50" : "bg-blue-50"}`}>
              <div className="flex items-center gap-3">
                <div className={`p-2 rounded-full ${isDelivered ? "bg-green-100" : "bg-blue-100"}`}>
                  <StatusIcon className={`h-6 w-6 ${isDelivered ? "text-green-700" : "text-blue-700"}`} />
                </div>
                <div>
                  <div className="font-semibold text-slate-900">
                    {labels[tracking.status] ?? tracking.status}
                  </div>
                  <div className="text-sm text-slate-500 font-mono">{tracking.orderNumber}</div>
                </div>
              </div>
            </div>

            <div className="p-6 space-y-4">
              <div>
                <div className="text-xs uppercase tracking-wide text-slate-400 mb-0.5">Klant</div>
                <div className="text-sm font-medium">{tracking.customerName}</div>
              </div>

              <div>
                <div className="text-xs uppercase tracking-wide text-slate-400 mb-0.5">Leveringsdatum</div>
                <div className="text-sm font-medium">{formatDeliveryDate(tracking.requestedDeliveryDate)}</div>
                {tracking.deliveryCity && (
                  <div className="text-xs text-slate-500">{tracking.deliveryCity}</div>
                )}
              </div>

              {tracking.items && tracking.items.length > 0 && (
                <div>
                  <div className="text-xs uppercase tracking-wide text-slate-400 mb-2">Producten</div>
                  <ul className="space-y-1">
                    {tracking.items.map((item, i) => (
                      <li key={i} className="flex justify-between text-sm">
                        <span className="text-slate-700">{item.name}</span>
                        <span className="text-slate-500 tabular-nums">{item.quantity} {item.unitType}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          </div>
        )}

        <div className="text-center mt-6 text-xs text-slate-400">
          Powered by FAMO Seafood · Antwerpen
        </div>
      </div>
    </div>
  );
}
