import { useEffect, useMemo, useRef } from "react";
import { useTranslation } from "react-i18next";
import MediaSurface from "@/pages/second-opinion/request/components/MediaSurface";
import { modalityMeta } from "@/lib/imagingModalities";
import { examTypeLabel } from "@/lib/examTypeLabels";
import { formatDate } from "@/lib/i18nFormat";
import type { ClinicalMediaObject } from "./clinicalMediaModel";
import type { UnifiedExamVm } from "./examWorkspaceModel";
import { resolveClinicalObjectRoute } from "./openRouter";

interface Props {
  patientName?: string;
  vm: UnifiedExamVm;
  /** Objetos do MESMO estudo (contexto de navegação Anterior/Próximo). */
  objects: ClinicalMediaObject[];
  index: number;
  onIndexChange: (index: number) => void;
  onClose: () => void;
  onOpenViewer: (object: ClinicalMediaObject) => void;
  onOpenReport: (object: ClinicalMediaObject) => void;
}

/**
 * Smart Clinical Viewer Launch — superfície de abertura de um Clinical Media Object.
 *
 * Não é um novo DICOM Viewer: reutiliza a superfície de mídia existente e as rotas
 * atuais do Visualizador / editor de laudos. Preserva o contexto (paciente, estudo,
 * data, lateralidade) e permite navegar pelos objetos do estudo (Anterior/Próximo,
 * teclado ← → Esc) sem voltar à galeria.
 *
 * Chrome fixo (escuro em ambos os temas) — como o Vision Explorer, é uma superfície
 * de visualização isolada, então não acompanha o tema claro/escuro global. Fecha as
 * bordas/contraste de forma consistente e evita inversão ilegível.
 */
export default function ClinicalObjectLauncher({
  patientName,
  vm,
  objects,
  index,
  onIndexChange,
  onClose,
  onOpenViewer,
  onOpenReport,
}: Props) {
  const { t } = useTranslation();
  const containerRef = useRef<HTMLDivElement>(null);

  const object = objects[index] ?? objects[0] ?? null;
  const route = useMemo(() => (object ? resolveClinicalObjectRoute(object) : null), [object]);

  const hasPrev = index > 0;
  const hasNext = index < objects.length - 1;

  // Foco inicial + trava de scroll do body enquanto o launcher está aberto.
  useEffect(() => {
    containerRef.current?.focus();
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, []);

  // Teclado: ← anterior · → próximo · Esc voltar.
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") {
        e.preventDefault();
        onClose();
      } else if (e.key === "ArrowLeft") {
        if (index > 0) {
          e.preventDefault();
          onIndexChange(index - 1);
        }
      } else if (e.key === "ArrowRight") {
        if (index < objects.length - 1) {
          e.preventDefault();
          onIndexChange(index + 1);
        }
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [index, objects.length, onClose, onIndexChange]);

  if (!object || !route) return null;

  const label = t(object.labelKey);
  const modality = modalityMeta(object.clinicalModality);
  const canOpenViewer = route.target === "viewer";
  const canOpenReport = route.target === "report";
  const isPreview = route.target === "preview";

  const routeBadge =
    route.target === "report"
      ? { label: t("patient.viewerLaunch.badge.report"), className: "bg-primary-500 text-white" }
      : route.supported
        ? { label: t("patient.viewerLaunch.badge.viewer"), className: "bg-accent-500 text-white" }
        : { label: t("patient.viewerLaunch.badge.preview"), className: "bg-secondary-500 text-white" };

  const metadata: [string, string][] = [
    [t("patient.viewerLaunch.context.patient"), patientName || "—"],
    [t("patient.viewerLaunch.context.study"), examTypeLabel(vm.type)],
    [t("patient.viewerLaunch.context.modality"), modality.label],
    [t("patient.viewerLaunch.context.date"), formatDate(object.acquisitionDate ?? vm.performedAt)],
    [t("patient.viewerLaunch.context.laterality"), object.laterality ? t(`eye.${object.laterality}`) : t("common.na")],
    [t("patient.viewerLaunch.context.device"), object.device ?? t("common.na")],
  ];

  const ghostBtn =
    "flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-md text-slate-200 transition-colors hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-400";
  const outlineBtn =
    "flex cursor-pointer items-center justify-center gap-1.5 whitespace-nowrap rounded-md border border-white/15 px-4 py-2.5 text-sm font-medium text-slate-200 transition-colors hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-400 disabled:cursor-not-allowed disabled:opacity-40";
  const primaryBtn =
    "flex w-full cursor-pointer items-center justify-center gap-1.5 whitespace-nowrap rounded-md bg-primary-500 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-primary-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-400";

  return (
    <div
      ref={containerRef}
      role="dialog"
      aria-modal="true"
      aria-label={t("patient.viewerLaunch.title")}
      tabIndex={-1}
      className="fixed inset-0 z-[9997] flex flex-col bg-slate-950/97 outline-none backdrop-blur-sm"
    >
      {/* Header — contexto preservado */}
      <header className="flex flex-wrap items-center gap-3 border-b border-white/10 px-4 py-3 md:px-6">
        <button type="button" onClick={onClose} aria-label={t("patient.viewerLaunch.close")} className={ghostBtn}>
          <i className="ri-arrow-left-line text-lg" aria-hidden="true" />
        </button>

        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="truncate text-sm font-bold text-white">{label}</h2>
            <span className={`rounded px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wide ${routeBadge.className}`}>
              {routeBadge.label}
            </span>
            <span className="rounded bg-white/10 px-1.5 py-0.5 text-[10px] font-bold text-slate-200">{modality.short}</span>
          </div>
          <p className="mt-0.5 truncate text-[11px] text-slate-400">
            {[patientName, examTypeLabel(vm.type), formatDate(object.acquisitionDate ?? vm.performedAt)]
              .filter(Boolean)
              .join(" · ")}
          </p>
        </div>

        <div className="ml-auto flex items-center gap-2">
          <span className="hidden text-[11px] font-medium text-slate-400 sm:inline">
            {t("patient.viewerLaunch.position", { current: index + 1, total: objects.length })}
          </span>
          <button type="button" onClick={onClose} aria-label={t("patient.viewerLaunch.close")} className={ghostBtn}>
            <i className="ri-close-line text-lg" aria-hidden="true" />
          </button>
        </div>
      </header>

      {/* Body */}
      <div className="flex min-h-0 flex-1 flex-col overflow-y-auto lg:flex-row lg:overflow-hidden">
        {/* Superfície de mídia (reutiliza o componente existente) */}
        <div className="flex flex-1 items-center justify-center overflow-hidden p-4 md:p-6">
          <div className="relative aspect-[4/3] w-full max-w-4xl overflow-hidden rounded-lg border border-white/10 bg-slate-900">
            <MediaSurface object={object} className="h-full w-full" />
            {object.laterality && (
              <span className="absolute right-2.5 top-2.5 rounded bg-slate-950/80 px-2 py-0.5 text-[11px] font-bold tracking-wide text-white">
                {object.laterality}
              </span>
            )}
            {!route.supported && (
              <span className="absolute left-2.5 top-2.5 flex items-center gap-1 rounded bg-slate-950/80 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-slate-200">
                <i className="ri-eye-line" aria-hidden="true" />
                {t("patient.viewerLaunch.readOnly")}
              </span>
            )}
          </div>
        </div>

        {/* Painel lateral — decisão de roteamento + metadados + ações */}
        <aside className="w-full shrink-0 space-y-4 overflow-y-auto border-t border-white/10 p-4 md:p-5 lg:w-80 lg:border-l lg:border-t-0">
          {/* Explicação da decisão */}
          <section className="rounded-lg border border-white/10 bg-white/5 p-3.5">
            <div className="flex items-center gap-2">
              <span className="flex h-7 w-7 items-center justify-center rounded-md bg-white/10 text-white">
                <i className={`${route.icon} text-base`} aria-hidden="true" />
              </span>
              <p className="text-xs font-semibold text-slate-100">
                {route.supported ? t("patient.viewerLaunch.badge.viewer") : t("patient.viewerLaunch.unsupported.title")}
              </p>
            </div>
            <p className="mt-2 text-[11px] leading-relaxed text-slate-300">{t(route.reasonKey)}</p>
            {isPreview && (
              <p className="mt-2 flex items-start gap-1.5 text-[11px] leading-relaxed text-slate-400">
                <i className="ri-information-line mt-0.5 shrink-0" aria-hidden="true" />
                {t("patient.viewerLaunch.unsupported.body")}
              </p>
            )}
          </section>

          {/* Metadados */}
          <section className="rounded-lg border border-white/10 bg-white/5 p-3.5">
            <h3 className="mb-2.5 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              {t("patient.viewerLaunch.metadata")}
            </h3>
            <dl className="space-y-2">
              {metadata.map(([k, v]) => (
                <div key={k} className="flex items-start justify-between gap-3">
                  <dt className="text-[11px] text-slate-400">{k}</dt>
                  <dd className="max-w-[60%] truncate text-right text-[11px] font-medium text-slate-100">{v}</dd>
                </div>
              ))}
            </dl>
          </section>

          {/* Ações */}
          <section className="space-y-2">
            {canOpenViewer && (
              <button type="button" onClick={() => onOpenViewer(object)} className={primaryBtn}>
                <i className="ri-focus-3-line" aria-hidden="true" />
                {t("patient.viewerLaunch.openViewer")}
              </button>
            )}
            {canOpenReport && (
              <button type="button" onClick={() => onOpenReport(object)} className={primaryBtn}>
                <i className="ri-file-text-line" aria-hidden="true" />
                {t("patient.viewerLaunch.openReport")}
              </button>
            )}
            {isPreview && route.exportable && (
              <>
                <button type="button" disabled title={t("patient.viewerLaunch.exportSoon")} className={outlineBtn + " w-full"}>
                  <i className="ri-download-2-line" aria-hidden="true" />
                  {t("patient.viewerLaunch.export")}
                </button>
                <p className="text-center text-[10px] text-slate-500">{t("patient.viewerLaunch.exportSoon")}</p>
              </>
            )}
            <button type="button" onClick={onClose} className={outlineBtn + " w-full"}>
              <i className="ri-arrow-left-line" aria-hidden="true" />
              {t("patient.viewerLaunch.close")}
            </button>
          </section>
        </aside>
      </div>

      {/* Footer — Anterior / Próximo no contexto do estudo */}
      <footer className="flex items-center justify-between gap-3 border-t border-white/10 px-4 py-3 md:px-6">
        <button
          type="button"
          onClick={() => onIndexChange(index - 1)}
          disabled={!hasPrev}
          className="flex cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-md border border-white/15 px-3 py-1.5 text-xs font-semibold text-slate-200 transition-colors hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-400 disabled:cursor-not-allowed disabled:opacity-40"
        >
          <i className="ri-arrow-left-s-line" aria-hidden="true" />
          {t("patient.viewerLaunch.previous")}
        </button>

        <span className="flex items-center gap-2 text-[11px] text-slate-400">
          <i className="ri-keyboard-line hidden sm:inline" aria-hidden="true" />
          <span className="hidden sm:inline">{t("patient.viewerLaunch.keyboard")}</span>
          <span className="sm:hidden">
            {t("patient.viewerLaunch.position", { current: index + 1, total: objects.length })}
          </span>
        </span>

        <button
          type="button"
          onClick={() => onIndexChange(index + 1)}
          disabled={!hasNext}
          className="flex cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-md border border-white/15 px-3 py-1.5 text-xs font-semibold text-slate-200 transition-colors hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-400 disabled:cursor-not-allowed disabled:opacity-40"
        >
          {t("patient.viewerLaunch.next")}
          <i className="ri-arrow-right-s-line" aria-hidden="true" />
        </button>
      </footer>
    </div>
  );
}