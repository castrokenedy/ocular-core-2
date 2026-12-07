import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import SyntheticScan from "@/components/feature/SyntheticScan";
import { formatDate, formatTime } from "@/lib/i18nFormat";
import type { ExamRecord } from "@/types/examRecord";
import { AiTag, ExamStatusTag, ReportTag } from "./ExamBadges";

interface ExamsTableProps {
  items: ExamRecord[];
  sortBy: string;
  sortDir: "asc" | "desc";
  onSort: (key: "performedAt" | "patientName" | "status") => void;
  demo: boolean;
}

function SortHeader({
  label,
  active,
  dir,
  onClick,
  className = "",
}: {
  label: string;
  active: boolean;
  dir: "asc" | "desc";
  onClick: () => void;
  className?: string;
}) {
  return (
    <th className={`px-3 py-3 ${className}`}>
      <button
        type="button"
        onClick={onClick}
        className={`inline-flex items-center gap-1 whitespace-nowrap text-xs font-semibold uppercase tracking-wider transition-colors ${
          active ? "text-primary-600" : "text-foreground-400 hover:text-foreground-700"
        }`}
      >
        {label}
        <i
          className={`text-[13px] ${
            active ? (dir === "asc" ? "ri-arrow-up-line" : "ri-arrow-down-line") : "ri-arrow-up-down-line"
          }`}
          aria-hidden="true"
        />
      </button>
    </th>
  );
}

export default function ExamsTable({ items, sortBy, sortDir, onSort, demo }: ExamsTableProps) {
  const { t } = useTranslation();

  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[1180px] text-sm">
        <thead>
          <tr className="border-b border-background-200 text-left">
            <SortHeader
              label={t("exams.table.patient")}
              active={sortBy === "patientName"}
              dir={sortDir}
              onClick={() => onSort("patientName")}
            />
            <th className="px-3 py-3 text-xs font-semibold uppercase tracking-wider text-foreground-400">
              {t("exams.table.exam")}
            </th>
            <th className="px-3 py-3 text-xs font-semibold uppercase tracking-wider text-foreground-400">
              {t("exams.table.eye")}
            </th>
            <th className="px-3 py-3 text-xs font-semibold uppercase tracking-wider text-foreground-400">
              {t("exams.table.device")}
            </th>
            <th className="px-3 py-3 text-xs font-semibold uppercase tracking-wider text-foreground-400">
              {t("exams.table.physician")}
            </th>
            <SortHeader
              label={t("exams.table.date")}
              active={sortBy === "performedAt"}
              dir={sortDir}
              onClick={() => onSort("performedAt")}
            />
            <th className="px-3 py-3 text-xs font-semibold uppercase tracking-wider text-foreground-400">
              {t("exams.table.ai")}
            </th>
            <th className="px-3 py-3 text-xs font-semibold uppercase tracking-wider text-foreground-400">
              {t("exams.table.report")}
            </th>
            <SortHeader
              label={t("exams.table.status")}
              active={sortBy === "status"}
              dir={sortDir}
              onClick={() => onSort("status")}
            />
            <th className="px-3 py-3 text-right text-xs font-semibold uppercase tracking-wider text-foreground-400">
              {t("exams.table.actions")}
            </th>
          </tr>
        </thead>
        <tbody className="divide-y divide-background-100">
          {items.map((exam) => (
            <tr key={exam.id} className="group transition-colors hover:bg-background-50">
              <td className="px-3 py-3">
                <Link to={`/patients/${exam.patientId}`} className="flex items-center gap-2.5">
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary-100 text-[11px] font-bold text-primary-700">
                    {exam.patientName.split(" ").map((n) => n[0]).slice(0, 2).join("")}
                  </span>
                  <span className="min-w-0">
                    <span className="block truncate text-sm font-semibold text-foreground-900">{exam.patientName}</span>
                    <span className="block font-mono text-[11px] text-foreground-400">{exam.mrn}</span>
                  </span>
                </Link>
              </td>
              <td className="px-3 py-3">
                <Link to={`/exams/${exam.id}`} className="flex items-center gap-2.5">
                  <span className="h-10 w-14 shrink-0 overflow-hidden rounded border border-background-200">
                    <SyntheticScan kind={exam.scanKind} seed={exam.scanSeed} />
                  </span>
                  <span className="min-w-0">
                    <span className="block truncate text-sm font-medium text-foreground-900 group-hover:text-primary-700">
                      {exam.examType}
                    </span>
                    <span className="mt-0.5 block text-[11px] text-foreground-400">{exam.imageCount} imgs · {exam.seriesCount} series</span>
                  </span>
                </Link>
              </td>
              <td className="px-3 py-3">
                <span className="rounded bg-background-100 px-2 py-0.5 text-[11px] font-semibold text-foreground-600">
                  {t(`eye.${exam.eye}`)}
                </span>
              </td>
              <td className="px-3 py-3 text-xs text-foreground-600">{exam.device}</td>
              <td className="px-3 py-3 text-xs text-foreground-600">{exam.physician}</td>
              <td className="px-3 py-3">
                <span className="block text-xs font-medium text-foreground-800">{formatDate(exam.performedAt)}</span>
                <span className="block text-[11px] text-foreground-400">{formatTime(exam.performedAt)}</span>
              </td>
              <td className="px-3 py-3"><AiTag status={exam.aiStatus} /></td>
              <td className="px-3 py-3"><ReportTag status={exam.reportStatus} /></td>
              <td className="px-3 py-3"><ExamStatusTag status={exam.status} /></td>
              <td className="px-3 py-3">
                <div className="flex items-center justify-end gap-1">
                  <Link
                    to={`/exams/${exam.id}`}
                    className="flex h-8 w-8 items-center justify-center rounded-md text-foreground-500 hover:bg-background-100 hover:text-primary-600"
                    aria-label={t("exams.open")}
                    title={t("exams.open")}
                  >
                    <i className="ri-arrow-right-s-line text-lg" aria-hidden="true" />
                  </Link>
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      {demo && (
        <p className="border-t border-background-100 px-3 py-2 text-[11px] text-foreground-400">
          <i className="ri-information-line mr-1 align-middle" aria-hidden="true" />
          {t("demo.tooltip")}
        </p>
      )}
    </div>
  );
}