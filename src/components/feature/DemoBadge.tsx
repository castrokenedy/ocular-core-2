import { useTranslation } from "react-i18next";

/**
 * Discreet "DEMO ENVIRONMENT" pill for the header. Visible but never intrusive,
 * with a tooltip clarifying that the data is synthetic.
 */
export default function DemoBadge({ className = "" }: { className?: string }) {
  const { t } = useTranslation();
  return (
    <span
      className={`group relative hidden items-center gap-1.5 rounded-full border border-amber-300 bg-amber-50 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-amber-700 sm:inline-flex ${className}`}
      title={t("demo.tooltip")}
    >
      <span className="h-1.5 w-1.5 rounded-full bg-amber-500" aria-hidden="true" />
      {t("demo.banner")}
      <span
        role="tooltip"
        className="pointer-events-none absolute left-1/2 top-full z-40 mt-2 w-60 -translate-x-1/2 rounded-md bg-foreground-950 px-3 py-2 text-left text-[11px] font-medium normal-case leading-snug tracking-normal text-background-50 opacity-0 shadow-lg transition-opacity group-hover:opacity-100"
      >
        {t("demo.tooltip")}
      </span>
    </span>
  );
}