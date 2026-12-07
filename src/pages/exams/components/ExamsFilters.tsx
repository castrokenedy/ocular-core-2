import { useTranslation } from "react-i18next";
import { CLINICAL_MODALITY_ORDER } from "@/lib/imagingModalities";
import type { ExamListParams } from "@/types/examRecord";

interface FiltersProps {
  params: ExamListParams;
  devices: string[];
  physicians: string[];
  activeCount: number;
  onChange: (patch: Partial<ExamListParams>) => void;
  onClear: () => void;
}

const selectClass =
  "w-full rounded-md border border-background-200 bg-background-50 px-2.5 py-1.5 text-xs font-medium text-foreground-700 focus:border-primary-400 focus:outline-none";

const EXAM_STATUSES = ["completed", "signed", "processing", "pending", "draft", "attention"];
const AI_STATUSES = ["analyzed", "processing", "available", "none"];
const REPORT_STATUSES = ["signed", "draft", "review", "pending"];
const EYES = ["OD", "OS", "OU"];

export default function ExamsFilters({ params, devices, physicians, activeCount, onChange, onClear }: FiltersProps) {
  const { t } = useTranslation();

  const labelFor = (group: string, value: string) => t(`${group}.${value}`);

  return (
    <div className="mb-4 rounded-lg border border-background-200 bg-background-50 p-3.5">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
        <div className="relative flex-1 lg:max-w-sm">
          <i className="ri-search-line absolute left-3 top-1/2 -translate-y-1/2 text-sm text-foreground-400" aria-hidden="true" />
          <input
            type="text"
            value={params.search ?? ""}
            onChange={(e) => onChange({ search: e.target.value })}
            placeholder={t("exams.searchPlaceholder")}
            className="w-full rounded-md border border-background-200 bg-background-50 py-2 pl-9 pr-3 text-sm text-foreground-900 placeholder:text-foreground-400 focus:border-primary-400 focus:outline-none"
          />
        </div>
        {activeCount > 0 && (
          <button
            type="button"
            onClick={onClear}
            className="flex items-center gap-1.5 whitespace-nowrap rounded-md border border-background-200 px-3 py-2 text-xs font-semibold text-foreground-600 hover:bg-background-100"
          >
            <i className="ri-filter-off-line" aria-hidden="true" /> {t("exams.filter.clear")} ({activeCount})
          </button>
        )}
      </div>

      <div className="mt-3 grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-8">
        {/* Date range */}
        <div className="col-span-2 flex items-center gap-1.5">
          <input
            type="date"
            aria-label={t("exams.filter.from")}
            value={params.dateFrom ?? ""}
            onChange={(e) => onChange({ dateFrom: e.target.value || null })}
            className={selectClass}
          />
          <span className="text-xs text-foreground-400">–</span>
          <input
            type="date"
            aria-label={t("exams.filter.to")}
            value={params.dateTo ?? ""}
            onChange={(e) => onChange({ dateTo: e.target.value || null })}
            className={selectClass}
          />
        </div>

        <select
          aria-label={t("exams.filter.modality")}
          value={params.modality ?? ""}
          onChange={(e) => onChange({ modality: e.target.value || null })}
          className={selectClass}
        >
          <option value="">{t("exams.filter.modality")}: {t("exams.filter.all")}</option>
          {CLINICAL_MODALITY_ORDER.filter((m) => m !== "UNKNOWN").map((m) => (
            <option key={m} value={m}>{t(`modality.${m}`)}</option>
          ))}
        </select>

        <select
          aria-label={t("exams.filter.eye")}
          value={params.eye ?? ""}
          onChange={(e) => onChange({ eye: e.target.value || null })}
          className={selectClass}
        >
          <option value="">{t("exams.filter.eye")}: {t("exams.filter.all")}</option>
          {EYES.map((e) => (
            <option key={e} value={e}>{t(`eye.${e}`)}</option>
          ))}
        </select>

        <select
          aria-label={t("exams.filter.device")}
          value={params.device ?? ""}
          onChange={(e) => onChange({ device: e.target.value || null })}
          className={selectClass}
        >
          <option value="">{t("exams.filter.device")}: {t("exams.filter.all")}</option>
          {devices.map((d) => (
            <option key={d} value={d}>{d}</option>
          ))}
        </select>

        <select
          aria-label={t("exams.filter.physician")}
          value={params.physician ?? ""}
          onChange={(e) => onChange({ physician: e.target.value || null })}
          className={selectClass}
        >
          <option value="">{t("exams.filter.physician")}: {t("exams.filter.all")}</option>
          {physicians.map((p) => (
            <option key={p} value={p}>{p}</option>
          ))}
        </select>

        <select
          aria-label={t("exams.filter.status")}
          value={params.status ?? ""}
          onChange={(e) => onChange({ status: e.target.value || null })}
          className={selectClass}
        >
          <option value="">{t("exams.filter.status")}: {t("exams.filter.all")}</option>
          {EXAM_STATUSES.map((s) => (
            <option key={s} value={s}>{t(`status.${s}`)}</option>
          ))}
        </select>

        <select
          aria-label={t("exams.filter.aiStatus")}
          value={params.aiStatus ?? ""}
          onChange={(e) => onChange({ aiStatus: e.target.value || null })}
          className={selectClass}
        >
          <option value="">{t("exams.filter.aiStatus")}: {t("exams.filter.all")}</option>
          {AI_STATUSES.map((s) => (
            <option key={s} value={s}>{labelFor("aiStatus", s)}</option>
          ))}
        </select>

        <select
          aria-label={t("exams.filter.reportStatus")}
          value={params.reportStatus ?? ""}
          onChange={(e) => onChange({ reportStatus: e.target.value || null })}
          className={selectClass}
        >
          <option value="">{t("exams.filter.reportStatus")}: {t("exams.filter.all")}</option>
          {REPORT_STATUSES.map((s) => (
            <option key={s} value={s}>{labelFor("reportStatus", s)}</option>
          ))}
        </select>
      </div>
    </div>
  );
}