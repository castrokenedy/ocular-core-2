import { useState } from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import PageHeader from "@/components/feature/PageHeader";
import Card from "@/components/base/Card";
import ErrorState from "@/components/base/ErrorState";
import { useExam } from "@/hooks/useExams";
import ExamWorkspaceHeader from "./components/ExamWorkspaceHeader";
import OverviewTab from "./components/OverviewTab";
import ImagesTab from "./components/ImagesTab";
import CompareTab from "./components/CompareTab";
import RetiSyncTab from "./components/RetiSyncTab";
import AiAnalysisTab from "./components/AiAnalysisTab";
import ReportTab from "./components/ReportTab";
import MetadataTab from "./components/MetadataTab";

type Tab = "overview" | "images" | "compare" | "retisync" | "ai" | "report" | "metadata";

const TAB_META: { key: Tab; labelKey: string; icon: string }[] = [
  { key: "overview", labelKey: "exam.tabs.overview", icon: "ri-layout-4-line" },
  { key: "images", labelKey: "exam.tabs.images", icon: "ri-image-2-line" },
  { key: "compare", labelKey: "exam.tabs.compare", icon: "ri-layout-grid-line" },
  { key: "retisync", labelKey: "exam.tabs.retisync", icon: "ri-time-line" },
  { key: "ai", labelKey: "exam.tabs.ai", icon: "ri-brain-line" },
  { key: "report", labelKey: "exam.tabs.report", icon: "ri-file-text-line" },
  { key: "metadata", labelKey: "exam.tabs.metadata", icon: "ri-database-2-line" },
];

export default function ExamWorkspace() {
  const { id } = useParams<{ id: string }>();
  const { t } = useTranslation();
  const [searchParams] = useSearchParams();
  const { exam, series, previous, loading, error, reload } = useExam(id);
  const [tab, setTab] = useState<Tab>((searchParams.get("tab") as Tab) || "overview");

  if (loading) {
    return (
      <div className="mx-auto max-w-[1400px]">
        <div className="mb-6 h-28 animate-pulse rounded-xl bg-background-100" />
        <div className="mb-5 h-10 w-full animate-pulse rounded bg-background-100" />
        <div className="h-64 animate-pulse rounded-lg bg-background-100" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="mx-auto max-w-[1400px]">
        <Card>
          <ErrorState onRetry={reload} />
        </Card>
      </div>
    );
  }

  if (!exam) {
    return (
      <div className="mx-auto max-w-[1400px]">
        <PageHeader
          crumbs={[{ label: t("exams.breadcrumb.exams"), to: "/exams" }, { label: t("exam.notFound") }]}
          title={t("exam.notFound")}
        />
        <Card className="flex flex-col items-center justify-center px-5 py-16 text-center">
          <i className="ri-scan-2-line mb-3 text-4xl text-foreground-300" aria-hidden="true" />
          <p className="text-sm text-foreground-600">{t("exam.notFound.body")}</p>
          <Link
            to="/exams"
            className="mt-5 whitespace-nowrap rounded-md bg-primary-500 px-4 py-2 text-sm font-semibold text-background-50 hover:bg-primary-600"
          >
            <i className="ri-arrow-left-line mr-1.5" aria-hidden="true" /> {t("exams.title")}
          </Link>
        </Card>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-[1400px]">
      <PageHeader
        crumbs={[
          { label: t("exams.breadcrumb.clinical") },
          { label: t("exams.breadcrumb.exams"), to: "/exams" },
          { label: exam.examType },
        ]}
        title={exam.examType}
        subtitle={t("exam.workspace")}
        actions={
          <Link
            to={`/patients/${exam.patientId}`}
            className="flex items-center gap-1.5 whitespace-nowrap rounded-md border border-background-200 bg-background-50 px-4 py-2 text-sm font-medium text-foreground-700 hover:bg-background-100"
          >
            <i className="ri-user-3-line" aria-hidden="true" /> {exam.patientName}
          </Link>
        }
      />

      <ExamWorkspaceHeader exam={exam} />

      <div className="mb-5 flex items-center gap-1 overflow-x-auto border-b border-background-200">
        {TAB_META.map((tb) => (
          <button
            key={tb.key}
            type="button"
            onClick={() => setTab(tb.key)}
            className={`relative -mb-px flex items-center gap-2 whitespace-nowrap px-4 py-3 text-sm font-medium transition-colors ${
              tab === tb.key
                ? "border-b-2 border-primary-500 text-primary-700"
                : "text-foreground-500 hover:text-foreground-900"
            }`}
          >
            <i className={`${tb.icon} text-base`} aria-hidden="true" />
            {t(tb.labelKey)}
          </button>
        ))}
      </div>

      {tab === "overview" && <OverviewTab exam={exam} />}
      {tab === "images" && <ImagesTab exam={exam} series={series} />}
      {tab === "compare" && (
        <CompareTab exam={exam} previous={previous} onGoToRetisync={() => setTab("retisync")} />
      )}
      {tab === "retisync" && (
        <RetiSyncTab exam={exam} previous={previous} onGoToCompare={() => setTab("compare")} />
      )}
      {tab === "ai" && <AiAnalysisTab exam={exam} />}
      {tab === "report" && <ReportTab exam={exam} />}
      {tab === "metadata" && <MetadataTab exam={exam} />}
    </div>
  );
}