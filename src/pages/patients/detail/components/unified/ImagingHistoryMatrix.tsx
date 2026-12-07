import { useState } from "react";
import { useTranslation } from "react-i18next";
import { modalityMeta } from "@/lib/imagingModalities";
import { formatDate } from "@/lib/i18nFormat";
import type { ClinicalModality } from "@/types/imaging";
import type { HistoryMatrix } from "./clinicalMediaModel";

interface Props {
  matrix: HistoryMatrix;
  /** Data filtrada atualmente (YYYY-MM-DD) ou null. */
  selectedDate: string | null;
  /** Modalidade filtrada atualmente ou null. */
  selectedModality: string | null;
  /** Clique em uma data → filtra/focaliza todos os objetos daquele dia. */
  onSelectDate: (date: string) => void;
  /** Clique em uma célula (data + modalidade). */
  onSelectCell: (date: string, modality: ClinicalModality) => void;
  onClear: () => void;
}

/**
 * ImagingHistoryMatrix — painel longitudinal compacto DATA × MODALIDADE.
 *
 * Inspirado conceitualmente na organização do ZEISS FORUM, mas com identidade
 * OCULAR (cyan/teal para disponível/selecionado, cinza discreto para ausente).
 * Recolhível por padrão para preservar espaço para os thumbnails. Clique na DATA
 * filtra o dia; clique no ponto filtra data + modalidade; novo clique limpa.
 */
export default function ImagingHistoryMatrix({
  matrix,
  selectedDate,
  selectedModality,
  onSelectDate,
  onSelectCell,
  onClear,
}: Props) {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const hasFilter = Boolean(selectedDate || selectedModality);

  if (matrix.rows.length === 0 || matrix.columns.length === 0) return null;

  return (
    <div className="mb-4 rounded-lg border border-background-200 bg-background-50">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        className="flex w-full items-center gap-2 px-4 py-2.5 text-left"
      >
        <i className="ri-table-line text-base text-primary-600" aria-hidden="true" />
        <span className="text-sm font-semibold text-foreground-800">{t("patient.unified.matrix.title")}</span>
        {hasFilter && (
          <span className="rounded-full bg-primary-100 px-2 py-0.5 text-[10px] font-semibold text-primary-700">
            {t("patient.unified.filter.active")}
          </span>
        )}
        <span className="ml-auto flex items-center gap-2">
          {hasFilter && (
            <span
              role="button"
              tabIndex={0}
              onClick={(e) => {
                e.stopPropagation();
                onClear();
              }}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.stopPropagation();
                  onClear();
                }
              }}
              className="cursor-pointer whitespace-nowrap rounded-md px-2 py-0.5 text-xs font-medium text-foreground-500 hover:text-foreground-900"
            >
              {t("patient.unified.matrix.clear")}
            </span>
          )}
          <i className={`${open ? "ri-arrow-up-s-line" : "ri-arrow-down-s-line"} text-lg text-foreground-500`} aria-hidden="true" />
        </span>
      </button>

      {open && (
        <div className="overflow-x-auto border-t border-background-200 px-4 py-3">
          <table className="w-full border-collapse text-xs">
            <thead>
              <tr>
                <th className="whitespace-nowrap px-2 py-1.5 text-left text-[11px] font-semibold uppercase tracking-wider text-foreground-400">
                  {t("patient.unified.matrix.dateColumn")}
                </th>
                {matrix.columns.map((m) => (
                  <th
                    key={m}
                    className="px-2 py-1.5 text-center text-[11px] font-semibold uppercase tracking-wider text-foreground-400"
                  >
                    {modalityMeta(m).short}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {matrix.rows.map((row) => {
                const dateSelected = selectedDate === row.date && !selectedModality;
                return (
                  <tr key={row.date} className="border-t border-background-100">
                    <td className="whitespace-nowrap px-2 py-1.5">
                      <button
                        type="button"
                        onClick={() => onSelectDate(row.date)}
                        className={`rounded-md px-1.5 py-0.5 text-left text-xs font-medium transition-colors ${
                          dateSelected ? "bg-primary-100 text-primary-800" : "text-foreground-700 hover:bg-background-100"
                        }`}
                      >
                        {formatDate(`${row.date}T00:00:00.000Z`)}
                      </button>
                    </td>
                    {matrix.columns.map((m) => {
                      const present = Boolean(row.cells[m]);
                      const cellSelected = present && selectedDate === row.date && selectedModality === m;
                      return (
                        <td key={m} className="px-2 py-1.5 text-center">
                          {present ? (
                            <button
                              type="button"
                              onClick={() => onSelectCell(row.date, m)}
                              aria-label={`${modalityMeta(m).label} ${row.date}`}
                              className={`mx-auto flex h-5 w-5 items-center justify-center rounded-full transition-colors ${
                                cellSelected ? "bg-primary-600" : "bg-primary-400 hover:bg-primary-500"
                              }`}
                            >
                              {cellSelected && <i className="ri-check-line text-[11px] text-background-50" aria-hidden="true" />}
                            </button>
                          ) : (
                            <span className="mx-auto block h-1.5 w-1.5 rounded-full bg-background-300" aria-hidden="true" />
                          )}
                        </td>
                      );
                    })}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}