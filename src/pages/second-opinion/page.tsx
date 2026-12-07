import { useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import PageHeader from "@/components/feature/PageHeader";
import Card from "@/components/base/Card";
import Badge from "@/components/base/Badge";
import { examTypeLabel } from "@/lib/examTypeLabels";
import { formatDate } from "@/lib/i18nFormat";
import {
  secondOpinions,
  CURRENT_SPECIALIST,
  type SecondOpinionStatus,
} from "@/mocks/secondOpinions";

const statusTone: Record<SecondOpinionStatus, "warning" | "accent" | "secondary" | "success" | "neutral"> = {
  "Aguardando Consentimento": "warning",
  "Aguardando Especialista": "accent",
  "Em Análise": "secondary",
  "Parecer Emitido": "success",
  "Concluído": "neutral",
};

const statusKey: Record<SecondOpinionStatus, string> = {
  "Aguardando Consentimento": "secondOpinion.status.awaitingConsent",
  "Aguardando Especialista": "secondOpinion.status.awaitingSpecialist",
  "Em Análise": "secondOpinion.status.inReview",
  "Parecer Emitido": "secondOpinion.status.opinionIssued",
  "Concluído": "secondOpinion.status.completed",
};

export default function SecondOpinion() {
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const [tab, setTab] = useState<"enviadas" | "recebidas">("enviadas");

  const currencyLocale = i18n.language.startsWith("pt") ? "pt-BR" : "en-US";
  const formatCurrency = (v: number) =>
    v.toLocaleString(currencyLocale, { style: "currency", currency: "BRL" });

  const received = useMemo(
    () => secondOpinions.filter((s) => s.specialist === CURRENT_SPECIALIST),
    []
  );

  const list = tab === "enviadas" ? secondOpinions : received;

  const firstStudyLabel = (studies: { examType: string; eye: string }[]) =>
    studies.map((s) => `${examTypeLabel(s.examType)} — ${s.eye}`);

  return (
    <div className="mx-auto max-w-[1400px]">
      <PageHeader
        crumbs={[{ label: t("nav.section.clinical") }, { label: t("nav.secondOpinion") }]}
        title={t("nav.secondOpinion")}
        subtitle={t("secondOpinion.subtitle")}
        actions={
          <Link
            to="/second-opinion/request/SYN-000001"
            className="whitespace-nowrap rounded-md bg-primary-500 px-4 py-2 text-sm font-semibold text-background-50 hover:bg-primary-600"
          >
            <i className="ri-add-line mr-1.5" /> {t("secondOpinion.newRequest")}
          </Link>
        }
      />

      {/* Abas */}
      <div className="mb-4 flex items-center gap-1 rounded-full border border-background-200 bg-background-50 p-1">
        {([
          ["enviadas", t("secondOpinion.tab.sent")],
          ["recebidas", t("secondOpinion.tab.received")],
        ] as const).map(([key, label]) => (
          <button
            key={key}
            type="button"
            onClick={() => setTab(key)}
            className={`whitespace-nowrap rounded-full px-4 py-1.5 text-sm font-medium ${
              tab === key ? "bg-primary-500 text-background-50" : "text-foreground-600 hover:bg-background-100"
            }`}
          >
            {label}
            {key === "recebidas" && (
              <span className={`ml-1.5 rounded-full px-1.5 text-[11px] font-semibold ${tab === key ? "bg-background-50/25" : "bg-background-100 text-foreground-500"}`}>
                {received.length}
              </span>
            )}
          </button>
        ))}
      </div>

      <Card>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[1000px] text-sm">
            <thead>
              <tr className="border-b border-background-200 text-left text-xs font-semibold uppercase tracking-wider text-foreground-400">
                <th className="px-5 py-3">{t("secondOpinion.table.patient")}</th>
                <th className="px-5 py-3">{t("secondOpinion.table.exams")}</th>
                <th className="px-5 py-3">{t("secondOpinion.table.requesting")}</th>
                <th className="px-5 py-3">{t("secondOpinion.table.specialist")}</th>
                <th className="px-5 py-3">{t("secondOpinion.table.status")}</th>
                <th className="px-5 py-3">{t("secondOpinion.table.value")}</th>
                <th className="px-5 py-3">{t("secondOpinion.table.date")}</th>
                <th className="px-5 py-3 text-right">{t("secondOpinion.table.actions")}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-background-100">
              {list.map((s) => {
                const labels = firstStudyLabel(s.sentStudies);
                return (
                  <tr
                    key={s.id}
                    onClick={() => navigate(`/second-opinion/${s.id}`)}
                    className="cursor-pointer transition-colors hover:bg-background-50"
                  >
                    <td className="px-5 py-3.5 font-medium text-foreground-900">{s.patient}</td>
                    <td className="px-5 py-3.5">
                      <span className="text-foreground-600">{labels[0]}</span>
                      {labels.length > 1 && (
                        <span className="text-xs text-foreground-400"> +{labels.length - 1}</span>
                      )}
                    </td>
                    <td className="px-5 py-3.5 text-foreground-600">{s.requestingPhysician}</td>
                    <td className="px-5 py-3.5 text-foreground-600">{s.specialist}</td>
                    <td className="px-5 py-3.5">
                      <Badge tone={statusTone[s.status]} dot>{t(statusKey[s.status])}</Badge>
                    </td>
                    <td className="px-5 py-3.5 font-semibold text-foreground-900">{formatCurrency(s.value)}</td>
                    <td className="px-5 py-3.5 text-foreground-600">{formatDate(s.createdAt)}</td>
                    <td className="px-5 py-3.5">
                      <div className="flex items-center justify-end gap-1">
                        <Link
                          to={`/second-opinion/${s.id}`}
                          onClick={(e) => e.stopPropagation()}
                          className="flex h-8 w-8 items-center justify-center rounded-md text-foreground-500 hover:bg-background-100 hover:text-primary-600"
                          aria-label={t("secondOpinion.viewDetails")}
                        >
                          <i className="ri-eye-line text-lg" />
                        </Link>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        {list.length === 0 && (
          <div className="py-12 text-center text-sm text-foreground-500">{t("secondOpinion.empty")}</div>
        )}
      </Card>
    </div>
  );
}