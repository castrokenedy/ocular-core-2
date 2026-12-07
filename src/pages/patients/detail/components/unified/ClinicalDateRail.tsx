import { useTranslation } from "react-i18next";
import { modalityMeta } from "@/lib/imagingModalities";
import { formatDate } from "@/lib/i18nFormat";
import type { ClinicalModality } from "@/types/imaging";

export interface DateRailGroup {
  date: string;
  modalities: ClinicalModality[];
}

interface Props {
  groups: DateRailGroup[];
  onNavigate: (date: string) => void;
  /** "rail" (coluna vertical em telas grandes) ou "strip" (faixa horizontal). */
  layout: "rail" | "strip";
  className?: string;
}

function Dot() {
  return <span className="h-1.5 w-1.5 rounded-full bg-primary-400" aria-hidden="true" />;
}

/**
 * ClinicalDateRail — navegação rápida por datas (conceito inspirado no FORUM,
 * visual OCULAR). Em telas grandes vira uma coluna vertical compacta; em telas
 * menores, uma faixa horizontal. Cada entrada mostra a data e as modalidades
 * presentes naquele dia; clicar leva ao grupo correspondente.
 */
export default function ClinicalDateRail({ groups, onNavigate, layout, className = "" }: Props) {
  const { t } = useTranslation();
  if (groups.length === 0) return null;

  const dateLabel = (date: string) =>
    date === "unknown" ? t("patient.unified.matrix.dateColumn") : formatDate(`${date}T00:00:00.000Z`);

  if (layout === "strip") {
    return (
      <div className={`flex items-center gap-2 overflow-x-auto pb-1 ${className}`}>
        <span className="shrink-0 text-[11px] font-semibold uppercase tracking-wider text-foreground-400">
          {t("patient.unified.dateNav.title")}
        </span>
        {groups.map((g) => (
          <button
            key={g.date}
            type="button"
            onClick={() => onNavigate(g.date)}
            className="flex shrink-0 items-center gap-2 whitespace-nowrap rounded-full border border-background-200 bg-background-50 px-3 py-1.5 text-xs text-foreground-700 transition-colors hover:border-primary-300 hover:bg-background-100"
          >
            <span className="font-semibold">{dateLabel(g.date)}</span>
            {g.modalities.slice(0, 3).map((m) => (
              <span key={m} className="flex items-center gap-1 text-[10px] font-medium text-foreground-500">
                {modalityMeta(m).short}
                <Dot />
              </span>
            ))}
          </button>
        ))}
      </div>
    );
  }

  return (
    <nav className={className} aria-label={t("patient.unified.dateNav.title")}>
      <div className="lg:sticky lg:top-4">
        <p className="mb-2 px-1 text-[11px] font-semibold uppercase tracking-wider text-foreground-400">
          {t("patient.unified.dateNav.title")}
        </p>
        <div className="max-h-[70vh] space-y-1 overflow-y-auto pr-1">
          {groups.map((g) => (
            <button
              key={g.date}
              type="button"
              onClick={() => onNavigate(g.date)}
              title={t("patient.unified.dateNav.jump")}
              className="flex w-full flex-col gap-1 rounded-md border border-transparent px-2.5 py-2 text-left transition-colors hover:border-background-200 hover:bg-background-100"
            >
              <span className="text-xs font-semibold text-foreground-800">{dateLabel(g.date)}</span>
              {g.modalities.length > 0 && (
                <span className="flex flex-wrap items-center gap-2">
                  {g.modalities.map((m) => (
                    <span key={m} className="flex items-center gap-1 text-[10px] font-medium text-foreground-500">
                      {modalityMeta(m).short}
                      <Dot />
                    </span>
                  ))}
                </span>
              )}
            </button>
          ))}
        </div>
      </div>
    </nav>
  );
}