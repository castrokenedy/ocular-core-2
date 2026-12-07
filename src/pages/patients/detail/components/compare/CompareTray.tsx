import { useTranslation } from "react-i18next";
import { modalityMeta } from "@/lib/imagingModalities";
import { examTypeLabel } from "@/lib/examTypeLabels";
import { formatDate } from "@/lib/i18nFormat";
import type { CompareRole, ComparisonEntry } from "./comparisonModel";

interface Props {
  baseline: ComparisonEntry | null;
  followUp: ComparisonEntry | null;
  incompatible: boolean;
  intervalDays: number | null;
  onClearSlot: (role: CompareRole) => void;
  onLaunch: () => void;
  canLaunch: boolean;
}

interface SlotMeta {
  number: string;
  icon: string;
  labelKey: string;
  border: string;
  surface: string;
  badge: string;
  accentText: string;
}

/** Baseline e Follow-up se diferenciam por número, ícone e rótulo — não só cor. */
const SLOT_META: Record<CompareRole, SlotMeta> = {
  baseline: {
    number: "1",
    icon: "ri-flag-2-line",
    labelKey: "patient.compare.baseline",
    border: "border-accent-400",
    surface: "bg-accent-50",
    badge: "bg-accent-500 text-background-50 dark:text-foreground-950",
    accentText: "text-accent-900",
  },
  followUp: {
    number: "2",
    icon: "ri-arrow-right-circle-line",
    labelKey: "patient.compare.followUp",
    border: "border-secondary-400",
    surface: "bg-secondary-50",
    badge: "bg-secondary-500 text-background-50 dark:text-foreground-950",
    accentText: "text-secondary-900",
  },
};

function CompareSlot({
  role,
  entry,
  onClear,
}: {
  role: CompareRole;
  entry: ComparisonEntry | null;
  onClear: () => void;
}) {
  const { t } = useTranslation();
  const meta = SLOT_META[role];

  return (
    <div
      className={`flex min-w-0 flex-1 items-center gap-3 rounded-lg border-2 p-2.5 ${
        entry ? `${meta.border} ${meta.surface}` : "border-dashed border-background-300 bg-background-50"
      }`}
    >
      <div className="flex shrink-0 items-center gap-2">
        <span
          className={`flex h-7 w-7 items-center justify-center rounded-full text-xs font-bold ${
            entry ? meta.badge : "bg-background-200 text-foreground-500"
          }`}
        >
          {meta.number}
        </span>
        <span className={`flex h-8 w-8 items-center justify-center rounded-md ${entry ? meta.surface : "bg-background-100"}`}>
          <i className={`${meta.icon} text-lg ${entry ? meta.accentText : "text-foreground-400"}`} aria-hidden="true" />
        </span>
      </div>

      <div className="min-w-0 flex-1">
        <p className={`text-[10px] font-bold uppercase tracking-wider ${entry ? meta.accentText : "text-foreground-400"}`}>
          {t(meta.labelKey)}
        </p>
        {entry ? (
          <>
            <p className="truncate text-sm font-semibold text-foreground-900">
              {entry.type ? examTypeLabel(entry.type) : t("common.na")}
            </p>
            <p className="flex flex-wrap items-center gap-x-2 text-[11px] text-foreground-600">
              <span className="font-medium">{formatDate(entry.date)}</span>
              <span className="text-foreground-300">·</span>
              <span>{modalityMeta(entry.modality).short}</span>
              <span className="text-foreground-300">·</span>
              <span>{entry.laterality ? t(`eye.${entry.laterality}`) : t("common.na")}</span>
            </p>
          </>
        ) : (
          <p className="text-xs text-foreground-400">{t("patient.compare.slot.empty")}</p>
        )}
      </div>

      {entry && (
        <button
          type="button"
          onClick={onClear}
          title={t("patient.compare.slot.clear")}
          className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-foreground-500 hover:bg-background-100 hover:text-foreground-900"
        >
          <i className="ri-close-line" aria-hidden="true" />
        </button>
      )}
    </div>
  );
}

/**
 * Compare Tray — resumo do par selecionado (modalidade, lateralidade, datas e
 * intervalo) e ação de lançamento. Sempre deixa claro o que falta e por que um
 * estudo não pode ser comparado.
 */
export default function CompareTray({
  baseline,
  followUp,
  incompatible,
  intervalDays,
  onClearSlot,
  onLaunch,
  canLaunch,
}: Props) {
  const { t } = useTranslation();

  const modality = baseline ?? followUp;
  const laterality = baseline?.laterality ?? followUp?.laterality ?? null;

  return (
    <div className="mb-4 rounded-lg border border-background-200 bg-background-50 p-3">
      <div className="mb-2.5 flex items-center gap-2">
        <span className="flex h-7 w-7 items-center justify-center rounded-md bg-primary-100 text-primary-700">
          <i className="ri-layout-column-line text-base" aria-hidden="true" />
        </span>
        <h3 className="font-heading text-sm font-bold text-foreground-950">{t("patient.compare.tray.title")}</h3>
        {canLaunch && (
          <span className="ml-auto inline-flex items-center gap-1.5 whitespace-nowrap rounded-full bg-secondary-100 px-2.5 py-0.5 text-[11px] font-semibold text-secondary-900">
            <i className="ri-checkbox-circle-line" aria-hidden="true" />
            {t("patient.compare.summaryReady")}
          </span>
        )}
      </div>

      <div className="flex flex-col gap-2 lg:flex-row">
        <CompareSlot role="baseline" entry={baseline} onClear={() => onClearSlot("baseline")} />
        <CompareSlot role="followUp" entry={followUp} onClear={() => onClearSlot("followUp")} />
      </div>

      {/* Resumo do par */}
      {canLaunch && baseline && followUp && (
        <div className="mt-2.5 flex flex-wrap items-center gap-x-3 gap-y-1 rounded-md bg-background-100 px-3 py-2 text-xs text-foreground-700">
          <span className="flex items-center gap-1.5">
            <i className="ri-layout-column-line text-primary-600" aria-hidden="true" />
            {modalityMeta(modality?.modality ?? null).short}
          </span>
          <span className="text-foreground-300">·</span>
          <span>{laterality ? t(`eye.${laterality}`) : t("common.na")}</span>
          <span className="text-foreground-300">·</span>
          <span className="font-medium">
            {formatDate(baseline.date)} → {formatDate(followUp.date)}
          </span>
          {intervalDays !== null && (
            <>
              <span className="text-foreground-300">·</span>
              <span className="flex items-center gap-1">
                <i className="ri-time-line text-foreground-500" aria-hidden="true" />
                {t("patient.compare.interval", { count: intervalDays })}
              </span>
            </>
          )}
        </div>
      )}

      {/* Erro de compatibilidade */}
      {incompatible && (
        <div className="mt-2.5 flex items-start gap-2 rounded-md border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
          <i className="ri-error-warning-line mt-0.5 text-base text-red-600" aria-hidden="true" />
          <span>{t("patient.compare.invalid")}</span>
        </div>
      )}

      <div className="mt-3 flex flex-wrap items-center justify-end gap-2">
        <span className="mr-auto hidden items-center gap-1.5 text-[11px] text-foreground-500 sm:flex">
          <i className="ri-information-line" aria-hidden="true" />
          {t("patient.compare.launchNote")}
        </span>
        <button
          type="button"
          onClick={onLaunch}
          disabled={!canLaunch}
          title={canLaunch ? t("patient.compare.launch") : t("patient.compare.launchDisabled")}
          className="flex cursor-pointer items-center gap-2 whitespace-nowrap rounded-md bg-primary-500 px-4 py-2 text-sm font-semibold text-background-50 transition-colors hover:bg-primary-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-400 disabled:cursor-not-allowed disabled:opacity-50 dark:text-foreground-950"
        >
          <i className="ri-external-link-line" aria-hidden="true" />
          {t("patient.compare.launch")}
        </button>
      </div>
    </div>
  );
}