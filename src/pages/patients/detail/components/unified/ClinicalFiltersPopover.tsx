import { useEffect, useRef, useState, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { modalityMeta } from "@/lib/imagingModalities";
import type { ClinicalModality } from "@/types/imaging";

/** Modalidades exibidas como opção principal; o restante cai em "Outros". */
export const MAIN_MODALITIES: ClinicalModality[] = [
  "OCT",
  "FUNDUS",
  "VISUAL_FIELD",
  "ANGIOGRAPHY",
  "BIOMETRY",
  "DOCUMENT",
];

/** Valor sintético para o grupo "Outros". */
export const OTHER_MODALITY = "OTHER";

export interface ClinicalFilterState {
  /** ClinicalModality | OTHER_MODALITY | null */
  modality: string | null;
  eye: string | null;
  /** today | 30 | 365 | custom | null */
  period: string | null;
  /** Datas do período personalizado (YYYY-MM-DD). */
  dateFrom: string | null;
  dateTo: string | null;
  device: string | null;
  hasReport: "yes" | "no" | null;
  /** draft | signed | none | null */
  reportStatus: string | null;
  /** Data específica (YYYY-MM-DD) vinda da matriz de histórico / timeline. */
  date: string | null;
}

export const EMPTY_FILTERS: ClinicalFilterState = {
  modality: null,
  eye: null,
  period: null,
  dateFrom: null,
  dateTo: null,
  device: null,
  hasReport: null,
  reportStatus: null,
  date: null,
};

export function isFilterActive(f: ClinicalFilterState): boolean {
  return Boolean(
    f.modality || f.eye || f.period || f.device || f.hasReport || f.reportStatus || f.date
  );
}

interface Props {
  value: ClinicalFilterState;
  onChange: (next: ClinicalFilterState) => void;
  onClear: () => void;
  modalityOptions: ClinicalModality[];
  deviceOptions: string[];
}

const EYES = ["OD", "OS", "OU"];
const PERIODS = ["today", "30", "365", "custom"];
const REPORT_STATUS = ["draft", "signed", "none"];

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div>
      <p className="mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-foreground-500">{label}</p>
      {children}
    </div>
  );
}

function Pill({ active, onClick, children }: { active: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`whitespace-nowrap rounded-full border px-2.5 py-1 text-xs font-medium transition-colors ${
        active
          ? "border-primary-400 bg-primary-100 text-primary-800"
          : "border-background-200 bg-background-50 text-foreground-600 hover:bg-background-100"
      }`}
    >
      {children}
    </button>
  );
}

/**
 * Filtros clínicos — popover compacto. Reutiliza o mesmo pipeline de filtragem
 * do workspace (período, modalidade, lateralidade, equipamento e laudo) e expõe
 * apenas as opções compatíveis com os dados disponíveis.
 */
export default function ClinicalFiltersPopover({ value, onChange, onClear, modalityOptions, deviceOptions }: Props) {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function onClick(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    }
    document.addEventListener("mousedown", onClick);
    return () => document.removeEventListener("mousedown", onClick);
  }, []);

  const active = isFilterActive(value);
  const set = (patch: Partial<ClinicalFilterState>) => onChange({ ...value, ...patch });

  const presentMain = MAIN_MODALITIES.filter((m) => modalityOptions.includes(m));
  const hasOther = modalityOptions.some((m) => !MAIN_MODALITIES.includes(m));

  return (
    <div className="relative" ref={ref}>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        className={`flex items-center gap-1.5 whitespace-nowrap rounded-md border px-3 py-2 text-sm font-medium transition-colors ${
          active
            ? "border-primary-400 bg-primary-50 text-primary-700"
            : "border-background-200 bg-background-50 text-foreground-700 hover:bg-background-100"
        }`}
      >
        <i className="ri-filter-3-line" aria-hidden="true" />
        {t("patient.unified.filters")}
        {active && <span className="h-1.5 w-1.5 rounded-full bg-primary-500" />}
      </button>

      {open && (
        <div className="absolute right-0 z-30 mt-2 max-h-[70vh] w-[24rem] overflow-y-auto rounded-lg border border-background-200 bg-background-50 p-4 shadow-lg">
          <div className="space-y-4">
            {/* Período */}
            <Field label={t("patient.unified.filter.periodLabel")}>
              <div className="flex flex-wrap gap-1.5">
                {PERIODS.map((p) => (
                  <Pill
                    key={p}
                    active={value.period === p}
                    onClick={() => set({ period: value.period === p ? null : p })}
                  >
                    {t(`patient.unified.filter.period.${p}`)}
                  </Pill>
                ))}
              </div>
              {value.period === "custom" && (
                <div className="mt-2 grid grid-cols-2 gap-2">
                  <label className="flex flex-col gap-1 text-[11px] text-foreground-500">
                    {t("patient.unified.filter.periodFrom")}
                    <input
                      type="date"
                      value={value.dateFrom ?? ""}
                      onChange={(e) => set({ dateFrom: e.target.value || null })}
                      className="rounded-md border border-background-200 bg-background-50 px-2 py-1.5 text-xs text-foreground-800 focus:border-primary-400 focus:outline-none"
                    />
                  </label>
                  <label className="flex flex-col gap-1 text-[11px] text-foreground-500">
                    {t("patient.unified.filter.periodTo")}
                    <input
                      type="date"
                      value={value.dateTo ?? ""}
                      onChange={(e) => set({ dateTo: e.target.value || null })}
                      className="rounded-md border border-background-200 bg-background-50 px-2 py-1.5 text-xs text-foreground-800 focus:border-primary-400 focus:outline-none"
                    />
                  </label>
                </div>
              )}
            </Field>

            {/* Modalidade */}
            <Field label={t("patient.unified.filter.modality")}>
              <div className="flex flex-wrap gap-1.5">
                {presentMain.map((m) => (
                  <Pill
                    key={m}
                    active={value.modality === m}
                    onClick={() => set({ modality: value.modality === m ? null : m })}
                  >
                    {modalityMeta(m).label}
                  </Pill>
                ))}
                {hasOther && (
                  <Pill
                    active={value.modality === OTHER_MODALITY}
                    onClick={() => set({ modality: value.modality === OTHER_MODALITY ? null : OTHER_MODALITY })}
                  >
                    {t("patient.unified.filter.otherModality")}
                  </Pill>
                )}
              </div>
            </Field>

            {/* Lateralidade */}
            <Field label={t("patient.unified.filter.laterality")}>
              <div className="flex flex-wrap gap-1.5">
                {EYES.map((e) => (
                  <Pill key={e} active={value.eye === e} onClick={() => set({ eye: value.eye === e ? null : e })}>
                    {t(`eye.${e}`)}
                  </Pill>
                ))}
              </div>
            </Field>

            {/* Equipamento */}
            {deviceOptions.length > 0 && (
              <Field label={t("patient.unified.filter.device")}>
                <select
                  value={value.device ?? ""}
                  onChange={(e) => set({ device: e.target.value || null })}
                  className="w-full rounded-md border border-background-200 bg-background-50 px-3 py-2 text-sm text-foreground-800 focus:border-primary-400 focus:outline-none"
                >
                  <option value="">{t("patient.unified.filter.all")}</option>
                  {deviceOptions.map((d) => (
                    <option key={d} value={d}>
                      {d}
                    </option>
                  ))}
                </select>
              </Field>
            )}

            {/* Possui laudo */}
            <Field label={t("patient.unified.filter.hasReport")}>
              <div className="flex flex-wrap gap-1.5">
                <Pill active={value.hasReport === "yes"} onClick={() => set({ hasReport: value.hasReport === "yes" ? null : "yes" })}>
                  {t("patient.unified.filter.yes")}
                </Pill>
                <Pill active={value.hasReport === "no"} onClick={() => set({ hasReport: value.hasReport === "no" ? null : "no" })}>
                  {t("patient.unified.filter.no")}
                </Pill>
              </div>
            </Field>

            {/* Status do laudo */}
            <Field label={t("patient.unified.filter.reportStatus")}>
              <div className="flex flex-wrap gap-1.5">
                {REPORT_STATUS.map((s) => (
                  <Pill
                    key={s}
                    active={value.reportStatus === s}
                    onClick={() => set({ reportStatus: value.reportStatus === s ? null : s })}
                  >
                    {t(`patient.unified.filter.reportStatus.${s}`)}
                  </Pill>
                ))}
              </div>
            </Field>
          </div>

          <div className="mt-4 flex items-center justify-between border-t border-background-200 pt-3">
            <button
              type="button"
              onClick={() => {
                onClear();
                setOpen(false);
              }}
              className="whitespace-nowrap rounded-md px-2 py-1.5 text-xs font-medium text-foreground-600 hover:text-foreground-900"
            >
              {t("patient.unified.filter.clear")}
            </button>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="whitespace-nowrap rounded-md bg-primary-500 px-3.5 py-1.5 text-xs font-semibold text-background-50 hover:bg-primary-600"
            >
              {t("patient.unified.filter.apply")}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}