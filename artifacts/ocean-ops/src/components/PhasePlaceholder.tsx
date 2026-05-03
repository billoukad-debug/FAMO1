import { useTranslation } from "react-i18next";
import { type ReactNode } from "react";

export default function PhasePlaceholder({
  children,
  phase,
}: {
  children?: ReactNode;
  phase?: string;
}) {
  const { t } = useTranslation();
  return (
    <div className="rounded-lg border border-dashed border-border bg-card/40 p-10 text-center">
      <div className="inline-flex items-center rounded-full border border-border bg-background px-2.5 py-1 text-xs font-medium text-muted-foreground">
        {phase ?? t("phase.comingSoon")}
      </div>
      {children ? (
        <div className="mt-4 text-sm text-muted-foreground">{children}</div>
      ) : null}
    </div>
  );
}
