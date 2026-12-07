import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { useTranslation } from "react-i18next";
import Badge from "@/components/base/Badge";
import { examStatusMeta, reportStatusMeta } from "@/lib/clinicalStatus";
import { usePatient } from "@/hooks/usePatient";
import { usePatientExams } from "@/hooks/usePatientExams";
import { usePatientImaging } from "@/hooks/useImaging";
import { DEMO_MODE } from "@/config/demo";
import { formatDate } from "@/lib/i18nFormat";
import ImageCanvas from "./components/ImageCanvas";
import ThumbnailStrip from "./components/ThumbnailStrip";
import type { ViewerImage } from "@/types/imaging";

type ViewMode = "all" | "lens" | "side" | "odos";

export default function ClinicalViewer() {
  const { t } = useTranslation();
  const location = useLocation();
  const params = new URLSearchParams(location.search);
  const patientId = params.get("patientId") ?? undefined;
  const urlExamId = params.get("examId") ?? undefined;
  const urlImageId = params.get("imageId") ?? undefined;
  const urlSeriesId = params.get("seriesId") ?? undefined;

  const patientState = usePatient(patientId);
  const examsState = usePatientExams(patientId);
  const imagingState = usePatientImaging(patientId);

  const exams = examsState.data ?? [];
  const studyGroups = imagingState.data?.studies ?? [];
  const legacy = imagingState.data?.legacy ?? [];

  const [selectedId, setSelectedId] = useState<string>(urlExamId ?? "");
  const [activeSeriesId, setActiveSeriesId] = useState<string>(urlSeriesId ?? "");
  const [selectedImageId, setSelectedImageId] = useState<string>(urlImageId ?? "");
  const [compareId, setCompareId] = useState<string>("");
  const [viewMode, setViewMode] = useState<ViewMode>("all");
  const [zoom, setZoom] = useState(1);
  const [resetKey, setResetKey] = useState(0);
  const [activeTools, setActiveTools] = useState<string[]>(["pan"]);
  const [showStrip, setShowStrip] = useState(true);
  const [panelsHidden, setPanelsHidden] = useState(false);
  const viewerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!selectedId && exams.length > 0) setSelectedId(exams[0].id);
  }, [exams, selectedId]);

  const selected = useMemo(
    () => exams.find((e) => e.id === selectedId) ?? exams[0],
    [exams, selectedId]
  );

  // Estudos e séries do exame selecionado.
  const examStudies = useMemo(
    () => studyGroups.filter((g) => g.study.exam_id === selected?.id),
    [studyGroups, selected]
  );
  const examSeries = useMemo(() => examStudies.flatMap((g) => g.series), [examStudies]);

  // Seleciona estudo/série padrão quando os dados chegam.
  useEffect(() => {
    if (examSeries.length === 0) return;
    const hasActive = examSeries.some((s) => s.series.id === activeSeriesId);
    if (!hasActive) setActiveSeriesId(examSeries[0].series.id);
  }, [examSeries, activeSeriesId]);

  const activeSeries = useMemo(
    () => examSeries.find((s) => s.series.id === activeSeriesId) ?? examSeries[0],
    [examSeries, activeSeriesId]
  );

  // Imagens exibidas: instâncias da série ativa; fallback para imagens legadas.
  const imagesForExam = useMemo<ViewerImage[]>(() => {
    if (activeSeries) return activeSeries.instances;
    return legacy.filter((i) => i.examId === selected?.id);
  }, [activeSeries, legacy, selected]);

  const selectedImage = useMemo(
    () => imagesForExam.find((i) => i.id === selectedImageId) ?? imagesForExam[0],
    [imagesForExam, selectedImageId]
  );

  useEffect(() => {
    setSelectedImageId("");
    setZoom(1);
    setResetKey((k) => k + 1);
  }, [selectedId, activeSeriesId]);

  function firstImageForExam(examId: string): ViewerImage | undefined {
    const group = studyGroups.find((g) => g.study.exam_id === examId);
    const inst = group?.series.flatMap((s) => s.instances)[0];
    if (inst) return inst;
    return legacy.find((i) => i.examId === examId);
  }

  const thumbByExam = useMemo(() => {
    const map = new Map<string, string>();
    studyGroups.forEach((g) => {
      if (!g.study.exam_id) return;
      const img = g.series.flatMap((s) => s.instances)[0];
      if (img?.previewUrl && !map.has(g.study.exam_id)) map.set(g.study.exam_id, img.previewUrl);
    });
    legacy.forEach((i) => {
      if (i.examId && i.previewUrl && !map.has(i.examId)) map.set(i.examId, i.previewUrl);
    });
    return map;
  }, [studyGroups, legacy]);

  const displayUrl = selectedImage?.previewUrl ?? selected?.full_image ?? "";

  const compare = useMemo(
    () => exams.find((e) => e.id === compareId) ?? exams.find((e) => e.id !== selected?.id) ?? selected,
    [exams, compareId, selected]
  );
  const compareUrl = compare ? firstImageForExam(compare.id)?.previewUrl ?? compare.full_image ?? "" : "";

  const odosPair = useMemo(() => {
    if (!selected?.eye) return undefined;
    const opposite = selected.eye === "OD" ? "OS" : selected.eye === "OS" ? "OD" : null;
    if (!opposite) return undefined;
    return exams.find((e) => e.id !== selected.id && e.type === selected.type && e.eye === opposite);
  }, [selected, exams]);

  function toggleTool(key: string) {
    setActiveTools((prev) => (prev.includes(key) ? prev.filter((tk) => tk !== key) : [...prev, key]));
  }

  function resetView() {
    setZoom(1);
    setResetKey((k) => k + 1);
  }

  function toggleFullscreen() {
    const el = viewerRef.current;
    if (!el) return;
    if (document.fullscreenElement) document.exitFullscreen();
    else el.requestFullscreen?.();
  }

  if (!patientId) {
    return (
      <div className="flex h-[calc(100vh-4rem)] flex-col items-center justify-center gap-3 text-center">
        <i className="ri-focus-3-line text-4xl text-foreground-300" aria-hidden="true" />
        <p className="text-sm text-foreground-600">{t("viewer.selectExams")}</p>
        <Link
          to="/patients"
          className="whitespace-nowrap rounded-md bg-primary-500 px-4 py-2 text-sm font-semibold text-background-50 hover:bg-primary-600"
        >
          {t("viewer.goToPatients")}
        </Link>
      </div>
    );
  }

  if (patientState.loading || examsState.loading || imagingState.loading) {
    return (
      <div className="flex h-[calc(100vh-4rem)] items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-primary-300 border-t-primary-600" />
      </div>
    );
  }

  if (!selected) {
    return (
      <div className="flex h-[calc(100vh-4rem)] flex-col items-center justify-center gap-3 text-center">
        <i className="ri-scan-2-line text-4xl text-foreground-300" aria-hidden="true" />
        <p className="text-sm text-foreground-600">{t("viewer.noExams")}</p>
        <Link
          to={`/patients/${patientId}`}
          className="whitespace-nowrap rounded-md bg-primary-500 px-4 py-2 text-sm font-semibold text-background-50 hover:bg-primary-600"
        >
          {t("viewer.backToRecord")}
        </Link>
      </div>
    );
  }

  return (
    <div className="flex h-[calc(100vh-4rem)] flex-col">
      {/* Header */}
      <div className="flex flex-wrap items-center gap-3 border-b border-background-200 bg-background-50 px-4 py-3">
        <Link
          to={`/patients/${patientId}`}
          className="flex h-8 w-8 items-center justify-center rounded-md text-foreground-500 hover:bg-background-100"
          aria-label={t("viewer.backToRecord")}
        >
          <i className="ri-arrow-left-line text-lg" aria-hidden="true" />
        </Link>
        <div className="min-w-0">
          <nav className="mb-0.5 flex flex-wrap items-center gap-1 text-[11px] text-foreground-400" aria-label="Breadcrumb">
            <Link to={`/patients/${patientId}`} className="hover:text-primary-600">{t("viewer.breadcrumb.patient")}</Link>
            <i className="ri-arrow-right-s-line" aria-hidden="true" />
            <Link to="/exams" className="hover:text-primary-600">{t("viewer.breadcrumb.exams")}</Link>
            <i className="ri-arrow-right-s-line" aria-hidden="true" />
            <Link to={`/exams/${selected.id}`} className="hover:text-primary-600">{selected.type}</Link>
            <i className="ri-arrow-right-s-line" aria-hidden="true" />
            <span className="font-medium text-foreground-600">{t("viewer.context")}</span>
          </nav>
          <h1 className="truncate text-base font-bold text-foreground-950">
            {selected.type} — {selected.eye ?? "—"}
          </h1>
          <p className="flex flex-wrap items-center gap-x-2 text-xs text-foreground-500">
            <span>{patientState.data?.name ?? t("viewer.breadcrumb.patient")}</span>
            {patientState.data?.medical_record_number && (
              <span className="font-mono text-[11px]">{patientState.data.medical_record_number}</span>
            )}
            <span>· {selected.date ?? formatDate(selected.performed_at)}</span>
            {selected.device && <span>· {selected.device}</span>}
            {DEMO_MODE && (
              <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-amber-700">
                {t("viewer.syntheticData")}
              </span>
            )}
          </p>
        </div>
        <div className="ml-auto flex flex-wrap items-center gap-2">
          <Link
            to={`/exams/${selected.id}?tab=compare`}
            className="whitespace-nowrap rounded-md border border-background-300 bg-background-50 px-3 py-1.5 text-xs font-semibold text-foreground-700 hover:bg-background-100"
          >
            <i className="ri-layout-grid-line mr-1" aria-hidden="true" /> {t("viewer.compare")}
          </Link>
          <Link
            to={`/exams/${selected.id}?tab=retisync`}
            className="whitespace-nowrap rounded-md border border-background-300 bg-background-50 px-3 py-1.5 text-xs font-semibold text-foreground-700 hover:bg-background-100"
          >
            <i className="ri-time-line mr-1" aria-hidden="true" /> RetiSync
          </Link>
          <Link
            to={`/exams/${selected.id}?tab=ai`}
            className="whitespace-nowrap rounded-md border border-background-300 bg-background-50 px-3 py-1.5 text-xs font-semibold text-foreground-700 hover:bg-background-100"
          >
            <i className="ri-brain-line mr-1" aria-hidden="true" /> Ocular AI
          </Link>
        </div>
      </div>

      <div className="flex flex-1 overflow-hidden">
        {/* Exam list sidebar */}
        {!panelsHidden && (
        <aside className="hidden w-56 shrink-0 overflow-y-auto border-r border-background-200 bg-background-50 md:block">
          <p className="px-4 py-3 text-[11px] font-semibold uppercase tracking-wider text-foreground-400">
            {t("viewer.exams")}
          </p>
          <ul className="space-y-1 px-2 pb-4">
            {exams.map((e) => (
              <li key={e.id}>
                <button
                  type="button"
                  onClick={() => setSelectedId(e.id)}
                  className={`flex w-full items-center gap-2 rounded-md p-2 text-left transition-colors ${
                    selectedId === e.id ? "bg-primary-50 text-primary-700" : "hover:bg-background-100"
                  }`}
                >
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded border border-background-200 bg-background-100">
                    {thumbByExam.get(e.id) ? (
                      <img src={thumbByExam.get(e.id)} alt="" className="h-full w-full object-cover" />
                    ) : (
                      <i className="ri-image-line text-foreground-300" aria-hidden="true" />
                    )}
                  </span>
                  <span className="min-w-0">
                    <span className="block truncate text-xs font-medium text-foreground-900">{e.type}</span>
                    <span className="block text-[11px] text-foreground-500">
                      {formatDate(e.performed_at)} · {e.eye ?? "—"}
                    </span>
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </aside>
        )}

        {/* Study / Series navigator */}
        {!panelsHidden && examSeries.length > 0 && (
          <aside className="hidden w-60 shrink-0 overflow-y-auto border-r border-background-200 bg-background-50 xl:block">
            <p className="px-4 py-3 text-[11px] font-semibold uppercase tracking-wider text-foreground-400">
              {t("viewer.studies")}
            </p>
            <div className="space-y-4 px-3 pb-4">
              {examStudies.map((group) => (
                <div key={group.study.id}>
                  <div className="mb-1.5 flex items-center gap-1.5">
                    <i className="ri-folder-2-line text-sm text-foreground-400" aria-hidden="true" />
                    <p className="truncate text-xs font-semibold text-foreground-800">
                      {group.study.study_description ?? group.study.modality ?? "—"}
                    </p>
                  </div>
                  <p className="mb-2 pl-5 text-[10px] text-foreground-400">
                    {group.study.study_date ? formatDate(group.study.study_date) : "—"}
                  </p>
                  <ul className="space-y-1">
                    {group.series.map((s) => (
                      <li key={s.series.id}>
                        <button
                          type="button"
                          onClick={() => setActiveSeriesId(s.series.id)}
                          className={`flex w-full items-center justify-between gap-2 rounded-md px-2.5 py-2 text-left text-xs transition-colors ${
                            activeSeriesId === s.series.id
                              ? "bg-accent-50 text-accent-700"
                              : "text-foreground-600 hover:bg-background-100"
                          }`}
                        >
                          <span className="min-w-0">
                            <span className="block truncate font-medium">
                              {s.series.series_description ?? s.series.modality ?? "—"}
                            </span>
                            <span className="block truncate text-[10px] text-foreground-400">
                              {t("viewer.seriesImages", { count: s.instances.length })}
                            </span>
                          </span>
                          <span className="shrink-0 rounded-full bg-background-100 px-1.5 py-0.5 text-[10px] font-semibold text-foreground-500">
                            {s.instances.length}
                          </span>
                        </button>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </aside>
        )}

        {/* Canvas */}
        <div ref={viewerRef} className="flex flex-1 flex-col bg-foreground-950">
          {/* Toolbar */}
          <div className="flex flex-wrap items-center gap-1 border-b border-foreground-900/60 px-3 py-2">
            <div className="flex items-center gap-0.5">
              <button
                type="button"
                onClick={() => setZoom((z) => Math.max(0.5, +(z - 0.25).toFixed(2)))}
                className="flex h-8 w-8 items-center justify-center rounded-md text-foreground-200 hover:bg-foreground-800/60"
                aria-label={t("viewer.zoomOut")}
              >
                <i className="ri-zoom-out-line" aria-hidden="true" />
              </button>
              <span className="w-10 text-center text-xs font-medium text-foreground-300">
                {Math.round(zoom * 100)}%
              </span>
              <button
                type="button"
                onClick={() => setZoom((z) => Math.min(4, +(z + 0.25).toFixed(2)))}
                className="flex h-8 w-8 items-center justify-center rounded-md text-foreground-200 hover:bg-foreground-800/60"
                aria-label={t("viewer.zoomIn")}
              >
                <i className="ri-zoom-in-line" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={resetView}
                className="flex h-8 w-8 items-center justify-center rounded-md text-foreground-200 hover:bg-foreground-800/60"
                aria-label={t("viewer.reset")}
              >
                <i className="ri-arrow-go-back-line" aria-hidden="true" />
              </button>
            </div>

            <span className="mx-2 h-5 w-px bg-foreground-800/60" />

            <div className="flex items-center gap-0.5">
              {([
                { key: "all" as ViewMode, icon: "ri-image-line", label: t("viewer.viewMode.all") },
                { key: "lens" as ViewMode, icon: "ri-focus-3-line", label: t("viewer.viewMode.lens") },
                { key: "side" as ViewMode, icon: "ri-layout-column-line", label: t("viewer.viewMode.side") },
                { key: "odos" as ViewMode, icon: "ri-eye-line", label: t("viewer.viewMode.odos") },
              ]).map((m) => (
                <button
                  key={m.key}
                  type="button"
                  onClick={() => {
                    setViewMode(m.key);
                    setShowStrip(m.key === "all");
                  }}
                  className={`flex h-8 items-center gap-1 rounded-md px-2 transition-colors ${
                    viewMode === m.key ? "bg-accent-500 text-background-50" : "text-foreground-200 hover:bg-foreground-800/60"
                  }`}
                >
                  <i className={m.icon} aria-hidden="true" />
                  <span className="text-[10px] font-medium">{m.label}</span>
                </button>
              ))}
            </div>

            <span className="mx-2 h-5 w-px bg-foreground-800/60" />

            <button
              type="button"
              onClick={() => toggleTool("pan")}
              title="Pan"
              className={`flex h-8 w-8 items-center justify-center rounded-md transition-colors ${
                activeTools.includes("pan") ? "bg-accent-500 text-background-50" : "text-foreground-200 hover:bg-foreground-800/60"
              }`}
            >
              <i className="ri-drag-move-line" aria-hidden="true" />
            </button>

            <span className="mx-2 h-5 w-px bg-foreground-800/60" />

            <button
              type="button"
              onClick={() => setPanelsHidden((v) => !v)}
              className="flex h-8 items-center gap-1 rounded-md px-2 text-xs font-medium text-foreground-200 hover:bg-foreground-800/60"
              title={panelsHidden ? t("viewer.showPanels") : t("viewer.focusMode")}
            >
              <i className="ri-layout-left-line" aria-hidden="true" />
              {panelsHidden ? t("viewer.showPanels") : t("viewer.focusMode")}
            </button>

            <button
              type="button"
              onClick={toggleFullscreen}
              className="flex h-8 items-center gap-1 rounded-md px-2 text-xs font-medium text-foreground-200 hover:bg-foreground-800/60"
              title={t("viewer.fullscreen")}
            >
              <i className="ri-fullscreen-line" aria-hidden="true" /> {t("viewer.fullscreen")}
            </button>
          </div>

          {/* Image area */}
          <div className="relative flex flex-1 items-center justify-center overflow-hidden p-3">
            {!displayUrl ? (
              <div className="flex flex-col items-center justify-center gap-2 text-foreground-400">
                <i className="ri-image-line text-4xl" aria-hidden="true" />
                <p className="text-sm font-medium">{t("viewer.noImage")}</p>
                <p className="text-xs">{t("viewer.noImageBody")}</p>
                <Link
                  to={`/patients/${patientId}`}
                  className="rounded-md bg-primary-500 px-3 py-1.5 text-xs font-semibold text-background-50 hover:bg-primary-600"
                >
                  {t("viewer.addImages")}
                </Link>
              </div>
            ) : viewMode === "side" ? (
              <div className="grid h-full w-full max-w-6xl grid-cols-2 gap-3">
                <div className="flex h-full min-h-0 items-center justify-center overflow-hidden rounded-md bg-foreground-900">
                  <ImageCanvas key={`a-${selectedImage?.id ?? selected.id}-${resetKey}`} src={displayUrl} alt={selected.type} zoom={zoom} activeTools={activeTools} loadingLabel={t("viewer.loadingImage")} />
                </div>
                <div className="flex h-full min-h-0 flex-col gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      const idx = exams.findIndex((e) => e.id === compare?.id);
                      const next = exams[(idx + 1) % exams.length];
                      if (next) setCompareId(next.id);
                    }}
                    className="w-fit rounded-md px-2 py-0.5 text-[10px] font-medium text-foreground-300 hover:bg-foreground-800/60"
                  >
                    <i className="ri-arrow-right-s-line" aria-hidden="true" /> {t("viewer.swapComparison")}
                  </button>
                  <div className="flex h-full min-h-0 items-center justify-center overflow-hidden rounded-md bg-foreground-900">
                    {compareUrl ? (
                      <ImageCanvas key={`b-${compare?.id}-${resetKey}`} src={compareUrl} alt={compare?.type ?? ""} zoom={zoom} activeTools={activeTools} loadingLabel={t("viewer.loadingImage")} />
                    ) : (
                      <p className="text-xs text-foreground-400">{t("viewer.noCompareImage")}</p>
                    )}
                  </div>
                </div>
              </div>
            ) : viewMode === "odos" ? (
              <div className="grid h-full w-full max-w-6xl grid-cols-2 gap-3">
                <div className="flex h-full items-center justify-center overflow-hidden rounded-md bg-foreground-900">
                  <ImageCanvas key={`od-${selectedImage?.id ?? selected.id}-${resetKey}`} src={displayUrl} alt={selected.type} zoom={zoom} activeTools={activeTools} loadingLabel={t("viewer.loadingImage")} />
                </div>
                {odosPair && firstImageForExam(odosPair.id)?.previewUrl ? (
                  <div className="flex h-full items-center justify-center overflow-hidden rounded-md bg-foreground-900">
                    <ImageCanvas
                      key={`os-${odosPair.id}-${resetKey}`}
                      src={firstImageForExam(odosPair.id)?.previewUrl as string}
                      alt={odosPair.type}
                      zoom={zoom}
                      activeTools={activeTools}
                      loadingLabel={t("viewer.loadingImage")}
                    />
                  </div>
                ) : (
                  <div className="flex flex-col items-center justify-center gap-2 text-foreground-400">
                    <i className="ri-eye-off-line text-3xl" aria-hidden="true" />
                    <p className="text-xs">{t("viewer.noOdOsPair")}</p>
                  </div>
                )}
              </div>
            ) : (
              <div className="flex h-full w-full items-center justify-center">
                <ImageCanvas
                  key={`${selectedImage?.id ?? selected.id}-${resetKey}`}
                  src={displayUrl}
                  alt={`${selected.type} ${selected.eye ?? ""}`}
                  zoom={zoom}
                  activeTools={activeTools}
                  loadingLabel={t("viewer.loadingImage")}
                  eyeLabel={selectedImage?.eye ?? selected.eye ?? undefined}
                />
                {viewMode === "lens" && (
                  <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
                    <div className="h-px w-24 bg-accent-500/70" />
                    <div className="absolute h-24 w-px bg-accent-500/70" />
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Thumbnail strip */}
          {showStrip && imagesForExam.length > 1 && (
            <ThumbnailStrip
              exams={imagesForExam.map((i) => ({
                id: i.id,
                thumbnail: i.thumbnailUrl ?? "",
                type: activeSeries?.series.series_description ?? selected.type,
                eye: i.eye ?? selected.eye ?? "—",
              }))}
              selectedId={selectedImage?.id ?? ""}
              onSelect={(id) => {
                setSelectedImageId(id);
                setResetKey((k) => k + 1);
              }}
            />
          )}
        </div>

        {/* Metadata panel */}
        <aside className="hidden w-72 shrink-0 overflow-y-auto border-l border-background-200 bg-background-50 lg:block">
          <div className="p-4">
            <p className="mb-3 text-[11px] font-semibold uppercase tracking-wider text-foreground-400">
              {activeSeries ? t("viewer.metadataStudy") : t("viewer.metadataExam")}
            </p>
            <dl className="space-y-2 text-sm">
              {(activeSeries
                ? [
                    [t("viewer.studyUid"), `${activeSeries.series.study_id.slice(0, 12)}…`],
                    [t("viewer.seriesNumber"), `${activeSeries.series.series_number ?? "—"}`],
                    [t("viewer.seriesDescription"), activeSeries.series.series_description ?? "—"],
                    [t("viewer.modality"), activeSeries.series.modality ?? selected.modality ?? "—"],
                    [t("viewer.laterality"), activeSeries.series.laterality ?? selected.eye ?? "—"],
                    [t("viewer.instances"), String(activeSeries.instances.length)],
                    [t("viewer.frames"), String(selectedImage?.numberOfFrames ?? 1)],
                    [t("viewer.instanceNumber"), String(selectedImage?.instanceNumber ?? "—")],
                  ]
                : [
                    [t("viewer.examId"), selected.id],
                    [t("viewer.modality"), selected.modality ?? "—"],
                    [t("viewer.eye"), selected.eye ?? "—"],
                    [t("viewer.device"), selected.device ?? "—"],
                    [t("viewer.acquired"), selected.date ?? formatDate(selected.performed_at)],
                    [t("viewer.source"), selected.source ?? "manual"],
                    [t("viewer.images"), String(imagesForExam.length)],
                  ]
              ).map(([k, v]) => (
                <div key={k} className="flex justify-between gap-2">
                  <dt className="text-foreground-500">{k}</dt>
                  <dd className="truncate font-medium text-foreground-900">{v}</dd>
                </div>
              ))}
            </dl>
          </div>

          <div className="border-t border-background-200 p-4">
            <p className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-foreground-400">
              {t("viewer.status")}
            </p>
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs text-foreground-500">{t("viewer.exam")}</span>
                <Badge tone={examStatusMeta(selected.status).tone} dot>
                  {t(`status.${selected.status}`, { defaultValue: examStatusMeta(selected.status).label })}
                </Badge>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-xs text-foreground-500">{t("viewer.report")}</span>
                <Badge tone={reportStatusMeta(selected.report_status).tone}>
                  {t(`reportStatus.${selected.report_status}`, { defaultValue: reportStatusMeta(selected.report_status).label })}
                </Badge>
              </div>
            </div>
            <Link
              to={`/patients/${patientId}`}
              className="mt-3 flex w-full items-center justify-center whitespace-nowrap rounded-md bg-primary-500 px-3 py-2 text-xs font-semibold text-background-50 hover:bg-primary-600"
            >
              <i className="ri-file-text-line mr-1" aria-hidden="true" /> {t("viewer.goRecord")}
            </Link>
          </div>
        </aside>
      </div>
    </div>
  );
}