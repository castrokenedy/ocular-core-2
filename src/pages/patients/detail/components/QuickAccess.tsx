import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";

export default function QuickAccess() {
  const { t } = useTranslation();

  const cards = [
    {
      to: "/retisync",
      icon: "ri-time-line",
      tone: "primary",
      titleKey: "patient.quick.retisync.title",
      descKey: "patient.quick.retisync.desc",
    },
    {
      to: "/ocular-ai",
      icon: "ri-brain-line",
      tone: "accent",
      titleKey: "patient.quick.ai.title",
      descKey: "patient.quick.ai.desc",
    },
  ] as const;

  const toneBubble: Record<string, string> = {
    primary: "bg-primary-100 text-primary-700",
    accent: "bg-accent-100 text-accent-700",
  };
  const toneHover: Record<string, string> = {
    primary: "hover:border-primary-300",
    accent: "hover:border-accent-300",
  };

  return (
    <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
      {cards.map((c) => (
        <Link
          key={c.to}
          to={c.to}
          className={`group relative overflow-hidden rounded-xl border border-background-200 bg-background-50 p-5 transition-colors ${toneHover[c.tone]}`}
        >
          <div className="flex items-start justify-between">
            <span className={`flex h-11 w-11 items-center justify-center rounded-lg ${toneBubble[c.tone]}`}>
              <i className={`${c.icon} text-xl`} aria-hidden="true" />
            </span>
            <span className="rounded-full bg-background-100 px-2.5 py-1 text-[11px] font-semibold text-foreground-500">
              {t("patient.quick.module")}
            </span>
          </div>
          <h3 className="mt-4 text-sm font-semibold text-foreground-950">{t(c.titleKey)}</h3>
          <p className="mt-1 text-xs leading-relaxed text-foreground-500">{t(c.descKey)}</p>
          <div className="mt-3 flex items-center justify-end">
            <span className="flex items-center gap-1 text-xs font-semibold text-foreground-500 transition-colors group-hover:text-primary-600">
              {t("patient.quick.open")} <i className="ri-arrow-right-line" aria-hidden="true" />
            </span>
          </div>
        </Link>
      ))}
    </div>
  );
}