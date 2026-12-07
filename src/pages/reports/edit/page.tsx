import { useEffect, useRef, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import PageHeader from "@/components/feature/PageHeader";
import Card, { CardHeader } from "@/components/base/Card";
import Badge from "@/components/base/Badge";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/hooks/useAuth";
import { getReport, updateReport, signReport } from "@/services/reports.service";
import { toUserMessage } from "@/lib/errors";
import { reportStatusMeta, examStatusMeta } from "@/lib/clinicalStatus";
import { formatDateTimePtBr } from "@/lib/clinicalIds";
import type { Exam, Report, ReportStatus } from "@/types/clinical";
import SignatureModal from "./components/SignatureModal";

interface TemplateRow {
  id: string;
  diagnosis: string | null;
  findings: string | null;
  impression: string | null;
  conduct: string | null;
}

const statusSteps: ReportStatus[] = ["draft", "review", "signed"];

function TextField({
  label,
  value,
  onChange,
  placeholder,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
}) {
  const { t } = useTranslation();
  return (
    <div>
      <label className="mb-1 block text-sm font-semibold text-foreground-700">{label}</label>
      <textarea
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        rows={5}
        className="w-full resize-none rounded-md border border-background-200 bg-background-50 p-3 text-sm leading-relaxed text-foreground-900 focus:border-primary-400 focus:outline-none"
      />
      <p className="mt-1 text-right text-[11px] text-foreground-400">
        {t("reports.editor.characters", { count: value.length })}
      </p>
    </div>
  );
}

export default function ReportEditor() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { t } = useTranslation();
  const { user, profile } = useAuth();

  const [report, setReport] = useState<Report | null>(null);
  const [exam, setExam] = useState<Exam | null>(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);

  const [findings, setFindings] = useState("");
  const [impression, setImpression] = useState("");
  const [conduct, setConduct] = useState("");

  const [saveState, setSaveState] = useState<"idle" | "saving" | "saved" | "error">("idle");
  const [templates, setTemplates] = useState<TemplateRow[]>([]);
  const [selectedTemplate, setSelectedTemplate] = useState("");
  const [modalOpen, setModalOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const lastSaved = useRef({ findings: "", impression: "", conduct: "" });

  // Carrega o laudo real.
  useEffect(() => {
    let mounted = true;
    setLoading(true);
    setNotFound(false);
    if (!id) return;
    getReport(id)
      .then((r) => {
        if (!mounted) return;
        if (!r) {
          setNotFound(true);
          return;
        }
        setReport(r);
        const f = r.findings ?? "";
        const i = r.impression ?? "";
        const c = r.conduct ?? "";
        setFindings(f);
        setImpression(i);
        setConduct(c);
        lastSaved.current = { findings: f, impression: i, conduct: c };
        if (r.exam_id) {
          supabase
            .from("exams")
            .select("*")
            .eq("id", r.exam_id)
            .maybeSingle()
            .then(({ data }) => {
              if (mounted) setExam((data as Exam) ?? null);
            });
        }
      })
      .catch(() => {
        if (mounted) setNotFound(true);
      })
      .finally(() => {
        if (mounted) setLoading(false);
      });
    return () => {
      mounted = false;
    };
  }, [id]);

  // Carrega modelos de laudo reais.
  useEffect(() => {
    supabase
      .from("report_templates")
      .select("id, diagnosis, findings, impression, conduct")
      .then(({ data }) => setTemplates((data as TemplateRow[]) ?? []));
  }, []);

  // Autosave com debounce.
  useEffect(() => {
    if (!report || report.status === "signed") return;
    if (
      lastSaved.current.findings === findings &&
      lastSaved.current.impression === impression &&
      lastSaved.current.conduct === conduct
    ) {
      return;
    }
    const t = setTimeout(async () => {
      setSaveState("saving");
      try {
        await updateReport(report.id, { findings, impression, conduct });
        lastSaved.current = { findings, impression, conduct };
        setSaveState("saved");
      } catch {
        setSaveState("error");
      }
    }, 1200);
    return () => clearTimeout(t);
  }, [findings, impression, conduct, report]);

  function flash(msg: string) {
    setToast(msg);
    setTimeout(() => setToast(null), 3000);
  }

  function applyTemplate(diag: string) {
    setSelectedTemplate(diag);
    const tp = templates.find((x) => x.diagnosis === diag);
    if (tp) {
      setFindings(tp.findings ?? "");
      setImpression(tp.impression ?? "");
      setConduct(tp.conduct ?? "");
    }
  }

  async function saveNow() {
    if (!report) return;
    setSaveState("saving");
    try {
      await updateReport(report.id, { findings, impression, conduct });
      lastSaved.current = { findings, impression, conduct };
      setSaveState("saved");
      flash(t("reports.editor.toast.saved"));
    } catch (err) {
      setSaveState("error");
      flash(toUserMessage(err, t("reports.editor.error.save")));
    }
  }

  async function sendForReview() {
    if (!report) return;
    try {
      await updateReport(report.id, { findings, impression, conduct, status: "review" });
      setReport({ ...report, status: "review" });
      flash(t("reports.editor.toast.review"));
    } catch (err) {
      flash(toUserMessage(err, t("reports.editor.error.review")));
    }
  }

  function handleSign() {
    setModalOpen(true);
  }

  async function confirmSignature() {
    if (!report) return;
    setModalOpen(false);
    try {
      await signReport(report.id, user?.id ?? null, profile?.full_name ?? null);
      setReport({ ...report, status: "signed", signed_at: new Date().toISOString() });
      flash(t("reports.editor.toast.signed"));
    } catch (err) {
      flash(toUserMessage(err, t("reports.editor.error.sign")));
    }
  }

  if (loading) {
    return (
      <div className="mx-auto max-w-[1400px]">
        <PageHeader
          crumbs={[{ label: t("nav.section.clinical"), to: "/reports" }, { label: t("common.loading") }]}
          title={t("reports.editor.loading")}
        />
        <div className="h-64 animate-pulse rounded-lg bg-background-100" />
      </div>
    );
  }

  if (notFound || !report) {
    return (
      <div className="mx-auto max-w-[1400px]">
        <PageHeader
          crumbs={[{ label: t("nav.section.clinical"), to: "/reports" }, { label: t("reports.editor.notFound.crumb") }]}
          title={t("reports.editor.notFound.title")}
        />
        <Card className="flex flex-col items-center justify-center px-5 py-16 text-center">
          <i className="ri-file-warning-line mb-3 text-3xl text-foreground-300" />
          <p className="text-sm text-foreground-600">{t("reports.editor.notFound.body")}</p>
          <Link to="/reports" className="mt-4 whitespace-nowrap rounded-md bg-primary-500 px-4 py-2 text-sm font-semibold text-background-50 hover:bg-primary-600">
            {t("reports.editor.backToReports")}
          </Link>
        </Card>
      </div>
    );
  }

  const meta = reportStatusMeta(report.status);
  const currentStep = statusSteps.indexOf(report.status);
  const canSign = report.status !== "signed";

  return (
    <div className="mx-auto max-w-[1400px]">
      <PageHeader
        crumbs={[
          { label: t("nav.section.clinical"), to: "/reports" },
          { label: t("reports.title"), to: "/reports" },
          { label: report.id },
        ]}
        title={`${t("reports.editor.title")} — ${report.type || t("reports.title")}`}
        subtitle={`${report.patient ?? t("reports.editor.fallback.patient")} · ${report.exam ?? t("reports.editor.fallback.exam")}${exam?.date ? ` · ${exam.date}` : ""}`}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => navigate("/reports")}
              className="whitespace-nowrap rounded-md border border-background-200 px-4 py-2 text-sm font-medium text-foreground-700 hover:bg-background-100"
            >
              <i className="ri-arrow-left-line mr-1.5" /> {t("common.back")}
            </button>
            <button
              type="button"
              onClick={() => void saveNow()}
              disabled={report.status === "signed"}
              className="whitespace-nowrap rounded-md border border-background-200 px-4 py-2 text-sm font-medium text-foreground-700 hover:bg-background-100 disabled:opacity-50"
            >
              <i className="ri-save-line mr-1.5" /> {t("common.save")}
            </button>
            <button
              type="button"
              onClick={() => void sendForReview()}
              disabled={report.status !== "draft"}
              className="whitespace-nowrap rounded-md border border-background-200 px-4 py-2 text-sm font-medium text-foreground-700 hover:bg-background-100 disabled:opacity-50"
            >
              <i className="ri-send-plane-line mr-1.5" /> {t("reports.editor.sendReview")}
            </button>
            <button
              type="button"
              onClick={handleSign}
              disabled={!canSign}
              className="whitespace-nowrap rounded-md bg-primary-500 px-4 py-2 text-sm font-semibold text-background-50 hover:bg-primary-600 disabled:opacity-50"
            >
              <i className="ri-pen-nib-line mr-1.5" /> {t("reports.editor.sign")}
            </button>
          </div>
        }
      />

      {toast && (
        <div className="mb-4 flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
          <i className="ri-checkbox-circle-line text-lg" />
          {toast}
          <button type="button" onClick={() => setToast(null)} className="ml-auto text-emerald-600 hover:text-emerald-800">
            <i className="ri-close-line" />
          </button>
        </div>
      )}

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
        <div className="space-y-5 lg:col-span-2">
          <Card>
            <CardHeader title={t("reports.editor.section.examData")} subtitle={t("reports.editor.section.examDataHint")} />
            <div className="grid grid-cols-2 gap-x-4 gap-y-4 p-5 sm:grid-cols-3">
              {[
                { label: t("reports.editor.field.patient"), value: report.patient ?? "—" },
                { label: t("reports.editor.field.originExam"), value: report.exam ?? "—" },
                { label: t("reports.editor.field.modality"), value: exam?.modality ?? "—" },
                { label: t("reports.editor.field.eye"), value: exam?.eye ?? "—" },
                { label: t("reports.editor.field.examDate"), value: exam?.date ?? "—" },
                { label: t("reports.editor.field.physician"), value: report.physician ?? profile?.full_name ?? "—" },
              ].map((f) => (
                <div key={f.label}>
                  <p className="text-xs text-foreground-500">{f.label}</p>
                  <p className="mt-0.5 text-sm font-medium text-foreground-900">{f.value}</p>
                </div>
              ))}
            </div>
          </Card>

          <Card>
            <CardHeader title={t("reports.editor.section.template")} subtitle={t("reports.editor.section.templateHint")} />
            <div className="p-5">
              <select
                value={selectedTemplate}
                onChange={(e) => applyTemplate(e.target.value)}
                className="w-full rounded-md border border-background-200 bg-background-50 px-3 py-2 text-sm text-foreground-900 focus:border-primary-400 focus:outline-none"
              >
                <option value="">{t("reports.editor.template.placeholder")}</option>
                {templates.map((tp) => (
                  <option key={tp.id} value={tp.diagnosis ?? ""}>
                    {tp.diagnosis}
                  </option>
                ))}
              </select>
              <p className="mt-2 text-[11px] text-foreground-400">{t("reports.editor.template.hint")}</p>
            </div>
          </Card>

          <Card>
            <CardHeader
              title={t("reports.editor.section.content")}
              subtitle={t("reports.editor.section.contentHint")}
              action={
                <span className="flex items-center gap-1.5 whitespace-nowrap text-xs text-foreground-400">
                  {saveState === "saving" && (<><i className="ri-loader-4-line animate-spin" /> {t("reports.editor.save.saving")}</>)}
                  {saveState === "saved" && (<><i className="ri-check-line text-emerald-600" /> {t("reports.editor.save.saved")}</>)}
                  {saveState === "error" && (<><i className="ri-error-warning-line text-rose-600" /> {t("reports.editor.save.error")}</>)}
                </span>
              }
            />
            <div className="space-y-5 p-5">
              <TextField
                label={t("reports.editor.field.findings")}
                value={findings}
                onChange={setFindings}
                placeholder={t("reports.editor.field.findingsPlaceholder")}
              />
              <TextField
                label={t("reports.editor.field.impression")}
                value={impression}
                onChange={setImpression}
                placeholder={t("reports.editor.field.impressionPlaceholder")}
              />
              <TextField
                label={t("reports.editor.field.conduct")}
                value={conduct}
                onChange={setConduct}
                placeholder={t("reports.editor.field.conductPlaceholder")}
              />
            </div>
          </Card>
        </div>

        <div className="space-y-5">
          <Card>
            <CardHeader title={t("reports.editor.section.status")} />
            <div className="p-5">
              <div className="mb-4 flex items-center justify-between">
                <Badge tone={meta.tone} dot>{meta.label}</Badge>
                <span className="text-xs text-foreground-400">
                  {report.updated_at ? formatDateTimePtBr(report.updated_at) : "—"}
                </span>
              </div>
              <ol className="space-y-2">
                {statusSteps.map((step, i) => {
                  const done = i <= currentStep;
                  const isCurrent = i === currentStep;
                  const sMeta = reportStatusMeta(step);
                  return (
                    <li key={step} className="flex items-center gap-2.5">
                      <span
                        className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[10px] ${
                          done ? "bg-primary-500 text-background-50" : "bg-background-200 text-foreground-400"
                        }`}
                      >
                        {done ? <i className="ri-check-line" /> : i + 1}
                      </span>
                      <span className={`text-sm ${isCurrent ? "font-semibold text-foreground-950" : done ? "text-foreground-600" : "text-foreground-400"}`}>
                        {sMeta.label}
                      </span>
                    </li>
                  );
                })}
              </ol>
              {report.status === "signed" && (
                <p className="mt-4 rounded-md bg-emerald-50 p-3 text-xs text-emerald-700">
                  <i className="ri-check-double-line mr-1" /> {t("reports.editor.signed.note")}
                  {report.signed_at && ` ${t("reports.editor.signed.at", { date: formatDateTimePtBr(report.signed_at) })}`}
                </p>
              )}
            </div>
          </Card>

          <Card>
            <CardHeader title={t("reports.editor.section.signature")} subtitle={t("reports.editor.section.signatureHint")} />
            <div className="space-y-4 p-5">
              {report.status === "signed" ? (
                <div className="rounded-md border border-emerald-200 bg-emerald-50 p-4">
                  <div className="flex items-center gap-2 text-emerald-800">
                    <i className="ri-shield-check-line text-xl" />
                    <span className="text-sm font-semibold">{t("reports.editor.signed.title")}</span>
                  </div>
                  <div className="mt-3 space-y-1 text-xs text-emerald-700">
                    <p>{t("reports.editor.signed.physician", { name: report.physician ?? profile?.full_name ?? "—" })}</p>
                    <p>{report.signed_at ? t("reports.editor.signed.at", { date: formatDateTimePtBr(report.signed_at) }) : "—"}</p>
                  </div>
                </div>
              ) : (
                <p className="text-sm text-foreground-600">{t("reports.editor.sign.explanation")}</p>
              )}
              {exam && (
                <div className="flex items-center justify-between rounded-md border border-background-200 bg-background-50 px-3 py-2">
                  <span className="text-xs text-foreground-500">{t("reports.editor.examStatus")}</span>
                  <Badge tone={examStatusMeta(exam.status).tone} dot>
                    {examStatusMeta(exam.status).label}
                  </Badge>
                </div>
              )}
            </div>
          </Card>
        </div>
      </div>

      {modalOpen && (
        <SignatureModal
          patient={report.patient ?? t("reports.editor.fallback.patient")}
          reportId={report.id}
          physician={report.physician ?? profile?.full_name ?? t("reports.editor.fallback.physician")}
          crm={profile?.crm ?? "—"}
          onCancel={() => setModalOpen(false)}
          onConfirm={() => void confirmSignature()}
        />
      )}
    </div>
  );
}