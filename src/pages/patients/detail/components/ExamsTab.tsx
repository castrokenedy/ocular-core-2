import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import Card from "@/components/base/Card";
import Badge from "@/components/base/Badge";
import SyntheticScan from "@/components/feature/SyntheticScan";
import { ExamStatusTag, ReportTag } from "@/pages/exams/components/ExamBadges";
import { createReportForExam } from "@/services/reports.service";
import { toUserMessage } from "@/lib/errors";
import { DEMO_MODE } from "@/config/demo";
import { formatDate } from "@/lib/i18nFormat";
import type { Exam, ExamImage, Report } from "@/types/clinical";
import type { ExamUiStatus, ReportUiStatus } from "@/types/examRecord";
import { normalizeModality } from "@/lib/imagingModalities";

interface ExamsTabProps {
  patientId: string;
  patientName: string;
  physicianName: string;
  exams: Exam[];
  images: ExamImage[];
  reports: Report[];
  loading: boolean;
  error: string | null;
  onReload: () => void;
  onUploadImages: (examId: string) => void;
  onNewExam: () => void;
}

function examUiStatus(status: string): ExamUiStatus {
  switch (status) {
    case "signed":
      return "signed";
    case "ready":
    case "reported":
      return "completed";
    case "processing":
    case "received":
      return "processing";
    case "scheduled":
      return "pending";
    case "error":
    case "cancelled":
      return "attention";
    default:
      return "completed";
  }
}

function reportUiStatus(status: string | null | undefined): ReportUiStatus {
  switch (status) {
    case "signed":
      return "signed";
    case "review":
      return "review";
    case "draft":
      return "draft";
    default:
      return "pending";
  }
}

function groupBySession(exams: Exam[]) {
  const groups = new Map<string, Exam[]>();
  for (const e of exams) {
    const key = e.session_id || e.performed_at || e.id;
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key)!.push(e);
  }
  return Array.from(groups.entries()).map(([key, items]) => ({
    key,
    label: items[0].performed_at || items[0].date || "",
    exams: items,
  }));
}

export default function ExamsTab({
  patientId,
  patientName,
  physicianName,
  exams,
  images,
  reports,
  loading,
  error,
  onReload,
  onUploadImages,
  onNewExam,
}: ExamsTabProps) {
  const navigate = useNavigate();
  const { t } = useTranslation();
  const [busyExam, setBusyExam] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  if (loading) {
    return (
      <div className="space-y-4">
        {Array.from({ length: 2 }).map((_, i) => (
          <div key={i} className="h-28 animate-pulse rounded-lg bg-background-100" />
        ))}
      </div>
    );
  }

  if (error) {
    return (
      <Card className="flex flex-col items-center justify-center px-5 py-16 text-center">
        <i className="ri-error-warning-line mb-3 text-3xl text-foreground-400" aria-hidden="true" />
        <p className="text-sm text-foreground-600">{t("error.description")}</p>
        <button
          type="button"
          onClick={onReload}
          className="mt-4 whitespace-nowrap rounded-md bg-primary-500 px-4 py-2 text-sm font-semibold text-background-50 hover:bg-primary-600"
        >
          {t("patient.examsTab.retry")}
        </button>
      </Card>
    );
  }

  if (exams.length === 0) {
    return (
      <Card className="flex flex-col items-center justify-center px-5 py-16 text-center">
        <i className="ri-scan-2-line mb-3 text-3xl text-foreground-300" aria-hidden="true" />
        <p className="text-sm text-foreground-600">{t("patient.examsTab.noExams")}</p>
        <button
          type="button"
          onClick={onNewExam}
          className="mt-4 whitespace-nowrap rounded-md bg-primary-500 px-4 py-2 text-sm font-semibold text-background-50 hover:bg-primary-600"
        >
          <i className="ri-add-line mr-1.5" aria-hidden="true" /> {t("patient.examsTab.addFirst")}
        </button>
      </Card>
    );
  }

  async function openExam(exam: Exam) {
    if (DEMO_MODE) {
      navigate(`/exams/${exam.id}`);
      return;
    }
    navigate(`/viewer?patientId=${patientId}&examId=${exam.id}`);
  }

  async function openOrCreateReport(exam: Exam) {
    if (DEMO_MODE) {
      navigate(`/exams/${exam.id}`);
      return;
    }
    const existing = reports.find((r) => r.exam_id === exam.id);
    if (existing) {
      navigate(`/reports/${existing.id}`);
      return;
    }
    setBusyExam(exam.id);
    setMessage(null);
    try {
      const report = await createReportForExam(exam.id, patientId, physicianName);
      navigate(`/reports/${report.id}`);
    } catch (err) {
      setMessage(toUserMessage(err, t("patient.examsTab.reportError")));
    } finally {
      setBusyExam(null);
    }
  }

  function handleImages(exam: Exam) {
    if (DEMO_MODE) {
      navigate(`/exams/${exam.id}`);
      return;
    }
    onUploadImages(exam.id);
  }

  const sessions = groupBySession(exams);
  const seedFromId = (id: string) => {
    let h = 0;
    for (let i = 0; i < id.length; i += 1) h = (h * 31 + id.charCodeAt(i)) % 100000;
    return h;
  };
  const scanKindFor = (modality: string | null) => {
    const m = normalizeModality(modality);
    if (m === "VISUAL_FIELD") return "visual_field" as const;
    if (m === "TOPOGRAPHY") return "topography" as const;
    if (m === "FUNDUS") return "fundus" as const;
    if (m === "DOCUMENT") return "anterior" as const;
    return "oct" as const;
  };

  return (
    <div className="space-y-5">
      {message && <div className="rounded-md bg-rose-100 px-4 py-2.5 text-sm text-rose-700">{message}</div>}
      {sessions.map((session) => (
        <Card key={session.key}>
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-background-200 bg-background-50 px-5 py-3">
            <div className="flex items-center gap-2">
              <i className="ri-calendar-event-line text-foreground-400" aria-hidden="true" />
              <h3 className="text-sm font-semibold text-foreground-950">
                {session.label ? formatDate(session.label) : t("patient.examsTab.session")}
              </h3>
              <span className="rounded-full bg-background-100 px-2 py-0.5 text-[11px] font-semibold text-foreground-500">
                {t("patient.examsTab.exams", { count: session.exams.length })}
              </span>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onNewExam}
                className="whitespace-nowrap rounded-md border border-background-200 px-3 py-1.5 text-xs font-medium text-foreground-600 hover:bg-background-100"
              >
                <i className="ri-add-line mr-1" aria-hidden="true" /> {t("patient.examsTab.newExam")}
              </button>
              <button
                type="button"
                onClick={() => void openExam(session.exams[0])}
                className="whitespace-nowrap rounded-md border border-background-200 px-3 py-1.5 text-xs font-medium text-foreground-600 hover:bg-background-100 hover:text-primary-600"
              >
                <i className="ri-focus-3-line mr-1" aria-hidden="true" /> {t("patient.examsTab.viewer")}
              </button>
            </div>
          </div>

          <ul className="divide-y divide-background-100">
            {session.exams.map((exam) => {
              const imgCount = images.filter((i) => i.exam_id === exam.id).length;
              const report = reports.find((r) => r.exam_id === exam.id);
              return (
                <li key={exam.id} className="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center">
                  <button
                    type="button"
                    onClick={() => void openExam(exam)}
                    className="h-16 w-16 shrink-0 overflow-hidden rounded-md border border-background-200"
                    aria-label={t("patient.examsTab.view")}
                  >
                    <SyntheticScan kind={scanKindFor(exam.modality)} seed={seedFromId(exam.id)} />
                  </button>

                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="text-sm font-semibold text-foreground-900">{exam.type}</p>
                      {exam.eye && exam.eye !== "NA" && (
                        <span className="rounded bg-background-100 px-1.5 py-0.5 text-[10px] font-semibold text-foreground-500">
                          {t(`eye.${exam.eye}`)}
                        </span>
                      )}
                      {exam.modality && <Badge tone="secondary">{exam.modality}</Badge>}
                    </div>
                    <p className="mt-1 text-xs text-foreground-500">
                      {exam.performed_at ? formatDate(exam.performed_at) : "—"}
                      {exam.device ? ` · ${exam.device}` : ""}
                    </p>
                    <p className="mt-0.5 text-xs text-foreground-400">
                      <i className="ri-image-2-line mr-0.5" aria-hidden="true" />
                      {imgCount > 0 ? t("patient.examsTab.imagesCount", { count: imgCount }) : t("patient.examsTab.viewer")}
                      {exam.accession_number && <span className="ml-2">· {exam.accession_number}</span>}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-3">
                    <div className="text-right">
                      <p className="text-[11px] text-foreground-400">{t("patient.examsTab.exam")}</p>
                      <ExamStatusTag status={examUiStatus(exam.status)} />
                    </div>
                    <div className="text-right">
                      <p className="text-[11px] text-foreground-400">{t("patient.examsTab.report")}</p>
                      <ReportTag status={reportUiStatus(report?.status ?? exam.report_status)} />
                    </div>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => void openExam(exam)}
                        className="whitespace-nowrap rounded-md border border-background-200 px-3 py-1.5 text-xs font-medium text-foreground-700 hover:bg-background-100 hover:text-primary-600"
                      >
                        <i className="ri-focus-3-line mr-1" aria-hidden="true" /> {t("patient.examsTab.view")}
                      </button>
                      <button
                        type="button"
                        onClick={() => void openOrCreateReport(exam)}
                        disabled={busyExam === exam.id}
                        className="whitespace-nowrap rounded-md border border-background-200 px-3 py-1.5 text-xs font-medium text-foreground-700 hover:bg-background-100 hover:text-primary-600 disabled:opacity-50"
                      >
                        <i className="ri-file-text-line mr-1" aria-hidden="true" />
                        {busyExam === exam.id ? "…" : report ? t("patient.examsTab.openReport") : t("patient.examsTab.createReport")}
                      </button>
                      <button
                        type="button"
                        onClick={() => handleImages(exam)}
                        className="whitespace-nowrap rounded-md border border-background-200 px-3 py-1.5 text-xs font-medium text-foreground-700 hover:bg-background-100 hover:text-primary-600"
                      >
                        <i className="ri-image-add-line mr-1" aria-hidden="true" /> {t("patient.examsTab.images")}
                      </button>
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        </Card>
      ))}
    </div>
  );
}