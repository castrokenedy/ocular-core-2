import { useEffect, useMemo, useRef, useState } from "react";
import { useParams, Link, useLocation, useNavigate, useSearchParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import Card from "@/components/base/Card";
import EmptyState from "@/components/base/EmptyState";
import { Skeleton } from "@/components/base/Skeleton";
import { useAuth } from "@/hooks/useAuth";
import { usePatient } from "@/hooks/usePatient";
import { usePatientExams } from "@/hooks/usePatientExams";
import { usePatientImages } from "@/hooks/useExamImages";
import { usePatientTimeline } from "@/hooks/usePatientTimeline";
import { useReports } from "@/hooks/useReports";
import PatientHeader from "./components/PatientHeader";
import OverviewTab from "./components/OverviewTab";
import ExamsTab from "./components/ExamsTab";
import ImagesTab from "./components/ImagesTab";
import StudiesTab from "./components/StudiesTab";
import UnifiedExamsImagesWorkspace from "./components/unified/UnifiedExamsImagesWorkspace";
import ClinicalTimeline from "./components/timeline/ClinicalTimeline";
import OphthalmicEhrTab from "./components/ehr/OphthalmicEhrTab";
import ClinicalDocumentsTab from "./components/documents/ClinicalDocumentsTab";
import { useLongitudinalComparison } from "./components/compare/useLongitudinalComparison";
import NewExamModal from "./components/NewExamModal";
import UploadImagesModal from "./components/UploadImagesModal";
import { isoDia } from "@/lib/agendaEngine";
import {
  finishConsultation,
  startConsultation,
  useClinicalWorkspaceStore,
} from "@/mocks/synthetic/clinicalWorkspaceStore";
import type { ClinicalSelectionItem } from "@/types/clinicalSelection";

type Tab = "overview" | "ehr" | "examsImages" | "timeline" | "documents" | "exams" | "images" | "studies";

interface PatientLocationState {
  tab?: Tab;
  restoreSelection?: ClinicalSelectionItem[];
  /** Study a destacar/posicionar no Clinical Media Browser. */
  focusExamId?: string;
}

export default function PatientWorkspace() {
  const { id } = useParams<{ id: string }>();
  const { profile } = useAuth();
  const { t } = useTranslation();
  const location = useLocation();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const navState = (location.state ?? null) as PatientLocationState | null;
  const store = useClinicalWorkspaceStore();

  const patientState = usePatient(id);
  const examsState = usePatientExams(id);
  const imagesState = usePatientImages(id);
  const timelineState = usePatientTimeline(id);
  const reportsState = useReports({ patientId: id, pageSize: 100 });

  const initialTabFromQuery = searchParams.get("tab") as Tab | null;
  const [tab, setTab] = useState<Tab>(
    initialTabFromQuery && ["overview", "ehr", "examsImages", "timeline", "documents", "exams", "images", "studies"].includes(initialTabFromQuery)
      ? initialTabFromQuery
      : navState?.tab ?? "overview"
  );

  useEffect(() => {
    const qTab = searchParams.get("tab") as Tab | null;
    if (qTab && ["overview", "ehr", "examsImages", "timeline", "documents", "exams", "images", "studies"].includes(qTab)) {
      setTab(qTab);
    }
  }, [searchParams]);

  const hoje = isoDia(new Date());
  const agParamId = searchParams.get("ag");
  const activeAppointment = useMemo(() => {
    if (!id) return null;
    if (agParamId) {
      const found = store.agendamentos.find((a) => a.id === agParamId && a.pacienteId === id);
      if (found) return found;
    }
    return (
      store.agendamentos.find(
        (a) =>
          a.pacienteId === id &&
          a.data === hoje &&
          (a.status === "em_atendimento" || a.status === "aguardando")
      ) ?? null
    );
  }, [store.agendamentos, id, agParamId, hoje]);
  const [focusExamId, setFocusExamId] = useState<string | null>(navState?.focusExamId ?? null);
  // Store COMPARTILHADA entre o Clinical Media Browser e a Linha do Tempo.
  const comparison = useLongitudinalComparison();
  const [showNewExam, setShowNewExam] = useState(false);
  const [uploadExamId, setUploadExamId] = useState<string | null>(null);
  const [moreOpen, setMoreOpen] = useState(false);
  const moreRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function onClick(e: MouseEvent) {
      if (moreRef.current && !moreRef.current.contains(e.target as Node)) setMoreOpen(false);
    }
    document.addEventListener("mousedown", onClick);
    return () => document.removeEventListener("mousedown", onClick);
  }, []);

  const patient = patientState.data;

  const refreshAll = () => {
    patientState.reload();
    examsState.reload();
    imagesState.reload();
    timelineState.reload();
    reportsState.reload();
  };

  // Navegação principal: Visão Geral + Prontuário Oftalmológico + Exames/Imagens + Linha do Tempo + Documentos.
  const primaryTabs: { key: Tab; label: string; icon: string }[] = [
    { key: "overview", label: t("patient.tabs.overview"), icon: "ri-layout-4-line" },
    { key: "ehr", label: "Prontuário", icon: "ri-file-edit-line" },
    { key: "examsImages", label: t("patient.tabs.examsImages"), icon: "ri-scan-2-line" },
    { key: "timeline", label: t("patient.tabs.timeline"), icon: "ri-time-line" },
    { key: "documents", label: "Documentos & Receitas", icon: "ri-file-text-line" },
  ];
  // Abas legadas mantidas acessíveis (sem regressão) via menu "Mais".
  const legacyTabs: { key: Tab; labelKey: string; icon: string }[] = [
    { key: "exams", labelKey: "patient.tabs.exams", icon: "ri-list-check-2" },
    { key: "images", labelKey: "patient.tabs.images", icon: "ri-image-2-line" },
    { key: "studies", labelKey: "patient.tabs.studies", icon: "ri-folder-2-line" },
  ];
  const isLegacyActive = legacyTabs.some((tb) => tb.key === tab);

  const breadcrumb = (
    <nav
      aria-label={t("patient.breadcrumb.clinical")}
      className="mb-2 flex flex-wrap items-center gap-1 text-xs text-foreground-400"
    >
      <span>{t("patient.breadcrumb.clinical")}</span>
      <i className="ri-arrow-right-s-line" aria-hidden="true" />
      <Link to="/patients" className="text-foreground-500 transition-colors hover:text-primary-600">
        {t("nav.patients")}
      </Link>
      <i className="ri-arrow-right-s-line" aria-hidden="true" />
      <span className="text-foreground-600">{patient?.name ?? "…"}</span>
    </nav>
  );

  if (patientState.loading) {
    return (
      <div className="mx-auto max-w-[1600px]">
        <Skeleton className="mb-2 h-4 w-48" />
        <Skeleton className="mb-4 h-24 w-full rounded-lg" />
        <Skeleton className="mb-5 h-11 w-full rounded-lg" />
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-20 rounded-lg" />
          ))}
        </div>
      </div>
    );
  }

  if (!patient) {
    return (
      <div className="mx-auto max-w-[1600px]">
        {breadcrumb}
        <Card>
          <EmptyState
            icon="ri-user-unfollow-line"
            title={t("patient.notFound.title")}
            description={t("patient.notFound.body")}
            action={
              <Link
                to="/patients"
                className="inline-flex items-center whitespace-nowrap rounded-md bg-primary-500 px-4 py-2 text-sm font-semibold text-background-50 transition-colors hover:bg-primary-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-400 focus-visible:ring-offset-2 focus-visible:ring-offset-background-50 dark:text-foreground-950"
              >
                <i className="ri-arrow-left-line mr-1.5" aria-hidden="true" /> {t("patient.backToList")}
              </Link>
            }
          />
        </Card>
      </div>
    );
  }

  const physicianName = profile?.full_name || t("patient.summary.primaryPhysician");

  return (
    <div className="mx-auto max-w-[1600px]">
      {breadcrumb}

      <PatientHeader patient={patient} onNewExam={() => setShowNewExam(true)} onRefresh={refreshAll} />

      {activeAppointment && (
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-accent-300 bg-accent-50 px-4 py-2.5 text-xs">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-accent-500 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white">
              {activeAppointment.status === "em_atendimento" ? "Consulta em andamento" : "Paciente aguardando"}
            </span>
            <span className="font-semibold text-foreground-900">
              {activeAppointment.hora} · {activeAppointment.procedimento}
            </span>
            <span className="text-foreground-500">
              ({activeAppointment.salaNome} · {activeAppointment.convenio})
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {activeAppointment.status !== "em_atendimento" && activeAppointment.status !== "atendido" && (
              <button
                type="button"
                onClick={() => {
                  startConsultation(activeAppointment.id);
                  setTab("ehr");
                }}
                className="rounded-md bg-primary-500 px-3 py-1.5 font-semibold text-white hover:bg-primary-600"
              >
                Iniciar Consulta no Prontuário
              </button>
            )}
            <button
              type="button"
              onClick={() => setTab("ehr")}
              className="rounded-md border border-background-200 bg-background-50 px-3 py-1.5 font-semibold text-foreground-700 hover:bg-background-100"
            >
              Prontuário
            </button>
            <button
              type="button"
              onClick={() => setTab("documents")}
              className="rounded-md border border-background-200 bg-background-50 px-3 py-1.5 font-semibold text-foreground-700 hover:bg-background-100"
            >
              Receitas / Docs
            </button>
            {activeAppointment.status === "em_atendimento" && (
              <button
                type="button"
                onClick={() => {
                  finishConsultation(activeAppointment.id);
                  navigate("/medico");
                }}
                className="rounded-md bg-emerald-600 px-3 py-1.5 font-semibold text-white hover:bg-emerald-700"
              >
                <i className="ri-check-double-line mr-1" /> Concluir & Próximo Paciente
              </button>
            )}
          </div>
        </div>
      )}

      <div className="mb-4 flex items-center gap-1 overflow-x-auto border-b border-background-200">
        {primaryTabs.map((tb) => (
          <button
            key={tb.key}
            type="button"
            onClick={() => setTab(tb.key)}
            aria-current={tab === tb.key ? "page" : undefined}
            className={`relative -mb-px flex cursor-pointer items-center gap-2 whitespace-nowrap rounded-t-md px-4 py-3 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-400 ${
              tab === tb.key ? "border-b-2 border-primary-500 text-primary-700" : "text-foreground-500 hover:text-foreground-900"
            }`}
          >
            <i className={`${tb.icon} text-base`} aria-hidden="true" />
            {tb.label}
          </button>
        ))}

        <div className="relative" ref={moreRef}>
          <button
            type="button"
            onClick={() => setMoreOpen((v) => !v)}
            aria-haspopup="menu"
            aria-expanded={moreOpen}
            className={`relative -mb-px flex cursor-pointer items-center gap-2 whitespace-nowrap rounded-t-md px-3 py-3 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-400 ${
              isLegacyActive ? "border-b-2 border-primary-500 text-primary-700" : "text-foreground-500 hover:text-foreground-900"
            }`}
          >
            <i className="ri-more-line text-base" aria-hidden="true" />
            {t("patient.tabs.more")}
          </button>
          {moreOpen && (
            <div className="absolute left-0 z-30 mt-1 w-60 overflow-hidden rounded-lg border border-background-200 bg-background-50 shadow-lg">
              {legacyTabs.map((tb) => (
                <button
                  key={tb.key}
                  type="button"
                  onClick={() => {
                    setTab(tb.key);
                    setMoreOpen(false);
                  }}
                  className={`flex w-full cursor-pointer items-center gap-2.5 whitespace-nowrap px-3.5 py-2.5 text-left text-sm transition-colors hover:bg-background-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary-400 ${
                    tab === tb.key ? "bg-primary-50 text-primary-700" : "text-foreground-700"
                  }`}
                >
                  <i className={`${tb.icon} text-base text-foreground-400`} aria-hidden="true" />
                  {t(tb.labelKey)}
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="ml-auto hidden items-center gap-2 md:flex">
          <Link
            to={`/second-opinion/request/${patient.id}`}
            className="inline-flex items-center whitespace-nowrap rounded-md border border-background-200 px-3 py-1.5 text-xs font-medium text-foreground-700 transition-colors hover:bg-background-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-400"
          >
            <i className="ri-user-shared-line mr-1" aria-hidden="true" /> {t("patient.action.secondOpinion")}
          </Link>
          <Link
            to={`/patients/${patient.id}/imaging`}
            className="inline-flex items-center whitespace-nowrap rounded-md bg-primary-500 px-3 py-1.5 text-xs font-semibold text-background-50 transition-colors hover:bg-primary-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-400 focus-visible:ring-offset-2 focus-visible:ring-offset-background-50 dark:text-foreground-950"
          >
            <i className="ri-focus-3-line mr-1" aria-hidden="true" /> {t("patient.action.imagingWorkspace")}
          </Link>
          {examsState.data && examsState.data.length > 0 && (
            <Link
              to={`/viewer?patientId=${patient.id}`}
              className="inline-flex items-center whitespace-nowrap rounded-md border border-background-200 px-3 py-1.5 text-xs font-medium text-foreground-700 transition-colors hover:bg-background-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-400"
            >
              <i className="ri-image-2-line mr-1" aria-hidden="true" /> {t("patient.action.openViewer")}
            </Link>
          )}
        </div>
      </div>

      {tab === "overview" && (
        <OverviewTab
          patient={patient}
          events={timelineState.data ?? []}
          eventsLoading={timelineState.loading}
          eventsError={timelineState.error}
          examsCount={examsState.data?.length ?? 0}
          exams={examsState.data ?? []}
          onOpenEhr={() => setTab("ehr")}
          onOpenDocuments={() => setTab("documents")}
          onOpenExamsImages={() => setTab("examsImages")}
        />
      )}
      {tab === "ehr" && (
        <OphthalmicEhrTab
          patientId={patient.id}
          patientName={patient.name}
          onOpenDocuments={() => setTab("documents")}
        />
      )}
      {tab === "documents" && <ClinicalDocumentsTab patient={patient} />}
      {tab === "examsImages" && (
        <UnifiedExamsImagesWorkspace
          patientId={patient.id}
          patientName={patient.name}
          exams={examsState.data ?? []}
          images={imagesState.data ?? []}
          reports={reportsState.data?.items ?? []}
          loading={examsState.loading}
          error={examsState.error}
          onReload={refreshAll}
          initialSelection={navState?.restoreSelection}
          focusExamId={focusExamId}
          comparison={comparison}
        />
      )}
      {tab === "timeline" && (
        <ClinicalTimeline
          patientId={patient.id}
          exams={examsState.data ?? []}
          images={imagesState.data ?? []}
          reports={reportsState.data?.items ?? []}
          loading={examsState.loading || reportsState.loading}
          error={examsState.error}
          onReload={refreshAll}
          onOpenStudy={(examId) => {
            setFocusExamId(examId);
            setTab("examsImages");
          }}
          comparison={comparison}
        />
      )}
      {tab === "exams" && (
        <ExamsTab
          patientId={patient.id}
          patientName={patient.name}
          physicianName={physicianName}
          exams={examsState.data ?? []}
          images={imagesState.data ?? []}
          reports={reportsState.data?.items ?? []}
          loading={examsState.loading}
          error={examsState.error}
          onReload={refreshAll}
          onUploadImages={(examId) => setUploadExamId(examId)}
          onNewExam={() => setShowNewExam(true)}
        />
      )}
      {tab === "images" && (
        <ImagesTab
          patientId={patient.id}
          images={imagesState.data ?? []}
          exams={examsState.data ?? []}
          loading={imagesState.loading}
          error={imagesState.error}
          onUpload={() => setUploadExamId(examsState.data?.[0]?.id ?? "")}
        />
      )}
      {tab === "studies" && <StudiesTab patientId={patient.id} exams={examsState.data ?? []} onReload={refreshAll} />}

      <NewExamModal
        open={showNewExam}
        patientId={patient.id}
        patientName={patient.name}
        onClose={() => setShowNewExam(false)}
        onCreated={refreshAll}
      />

      {uploadExamId !== null && (
        <UploadImagesModal
          open
          patientId={patient.id}
          exams={examsState.data ?? []}
          defaultExamId={uploadExamId || undefined}
          onClose={() => setUploadExamId(null)}
          onUploaded={refreshAll}
        />
      )}
    </div>
  );
}