import { useEffect, useRef, useState, type MouseEvent as ReactMouseEvent, type PointerEvent as ReactPointerEvent } from "react";
import { useTranslation } from "react-i18next";
import SyntheticScan from "@/components/feature/SyntheticScan";
import { modalityMeta } from "@/lib/imagingModalities";
import type { CompareRole } from "@/pages/patients/detail/components/compare/comparisonModel";
import type { ClinicalMediaObject } from "./clinicalMediaModel";
import type { UnifiedExamVm } from "./examWorkspaceModel";

interface Props {
  object: ClinicalMediaObject;
  vm: UnifiedExamVm;
  selected: boolean;
  onToggleSelect: () => void;
  onOpen: () => void;
  onOpenReport: () => void;
  onStartDrag: (e: ReactPointerEvent, vm: UnifiedExamVm) => void;
  /** true quando o exame é a origem do drag em andamento (dim discreto). */
  isDragSource: boolean;
  /** Modo de seleção longitudinal (comparação). */
  compareMode?: boolean;
  compareRole?: CompareRole | null;
}

/** Distância acima da qual um clique é tratado como drag (não seleciona). */
const CLICK_DRAG_TOLERANCE = 6;
/** Atraso para distinguir clique simples de duplo-clique. */
const SINGLE_CLICK_DELAY = 220;

/** Representação elegante de documento quando não há preview visual real. */
function DocumentThumb() {
  return (
    <div className="relative flex h-full w-full items-center justify-center bg-background-100">
      <div className="w-1/2 rounded-md border border-background-300 bg-background-50 px-2.5 py-3">
        <div className="mb-2 flex items-center gap-1.5">
          <i className="ri-file-text-line text-primary-600" aria-hidden="true" />
          <span className="h-1.5 w-8 rounded-full bg-background-200" />
        </div>
        <div className="space-y-1.5">
          <span className="block h-1 w-full rounded-full bg-background-200" />
          <span className="block h-1 w-5/6 rounded-full bg-background-200" />
          <span className="block h-1 w-4/6 rounded-full bg-background-200" />
          <span className="block h-1 w-full rounded-full bg-background-200" />
          <span className="block h-1 w-3/6 rounded-full bg-background-200" />
        </div>
      </div>
    </div>
  );
}

function Checkbox({ checked, onChange, label }: { checked: boolean; onChange: () => void; label: string }) {
  return (
    <button
      type="button"
      onClick={(e) => {
        e.stopPropagation();
        onChange();
      }}
      onPointerDown={(e) => e.stopPropagation()}
      aria-label={label}
      aria-checked={checked}
      role="checkbox"
      className="flex h-6 w-6 items-center justify-center rounded-md bg-background-50/85 backdrop-blur-sm"
    >
      <i
        className={`${checked ? "ri-checkbox-fill text-primary-600" : "ri-checkbox-blank-line text-foreground-400"} text-lg`}
        aria-hidden="true"
      />
    </button>
  );
}

export default function ClinicalMediaCard({
  object,
  vm,
  selected,
  onToggleSelect,
  onOpen,
  onOpenReport,
  onStartDrag,
  isDragSource,
  compareMode = false,
  compareRole = null,
}: Props) {
  const { t } = useTranslation();
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const downRef = useRef<{ x: number; y: number } | null>(null);
  const clickTimer = useRef<number | null>(null);

  const label = t(object.labelKey);
  const modality = modalityMeta(object.clinicalModality);
  const openPrimary = object.isReport ? onOpenReport : onOpen;

  useEffect(() => {
    function onClick(e: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) setMenuOpen(false);
    }
    document.addEventListener("mousedown", onClick);
    return () => document.removeEventListener("mousedown", onClick);
  }, []);

  useEffect(
    () => () => {
      if (clickTimer.current !== null) window.clearTimeout(clickTimer.current);
    },
    []
  );

  // Clique simples → selecionar. Duplo-clique → abrir. Se houve drag, nada.
  const handleClick = (e: ReactMouseEvent) => {
    const d = downRef.current;
    if (d) {
      const dist = Math.hypot(e.clientX - d.x, e.clientY - d.y);
      if (dist > CLICK_DRAG_TOLERANCE) return;
    }
    if (clickTimer.current !== null) {
      window.clearTimeout(clickTimer.current);
      clickTimer.current = null;
      return;
    }
    clickTimer.current = window.setTimeout(() => {
      clickTimer.current = null;
      onToggleSelect();
    }, SINGLE_CLICK_DELAY);
  };

  const handleDoubleClick = () => {
    if (clickTimer.current !== null) {
      window.clearTimeout(clickTimer.current);
      clickTimer.current = null;
    }
    openPrimary();
  };

  const menu = [
    { icon: object.isReport ? "ri-file-text-line" : "ri-focus-3-line", label: object.isReport ? t("patient.unified.report.open") : t("patient.unified.menu.open"), run: openPrimary },
    { icon: "ri-checkbox-multiple-line", label: t("patient.unified.menu.select"), run: onToggleSelect },
    { icon: "ri-information-line", label: t("patient.unified.menu.details"), run: onOpen },
  ];

  return (
    <div
      data-clinical-item={object.id}
      data-clinical-media={object.id}
      onPointerDown={
        compareMode
          ? undefined
          : (e) => {
              downRef.current = { x: e.clientX, y: e.clientY };
              onStartDrag(e, vm);
            }
      }
      onClick={handleClick}
      onDoubleClick={handleDoubleClick}
      className={`group overflow-hidden rounded-lg border bg-background-50 transition-[opacity,border-color] ${
        compareMode ? "cursor-pointer" : "cursor-grab active:cursor-grabbing"
      } ${isDragSource ? "opacity-65" : ""} ${
        compareMode && compareRole === "baseline"
          ? "border-accent-400 ring-1 ring-accent-200"
          : compareMode && compareRole === "followUp"
            ? "border-secondary-400 ring-1 ring-secondary-200"
            : selected
              ? "border-primary-400 ring-1 ring-primary-200"
              : "border-background-200 hover:border-primary-300"
      }`}
    >
      {/* Thumbnail (protagonista ~70% do card) */}
      <div className="relative aspect-[4/3] w-full overflow-hidden bg-background-100">
        {object.isReport || object.kind === "document" ? (
          <DocumentThumb />
        ) : object.thumbnailUrl ? (
          <img
            src={object.thumbnailUrl}
            alt={label}
            title={`${label} ${object.laterality ?? ""}`}
            loading="lazy"
            decoding="async"
            className="h-full w-full object-cover"
          />
        ) : (
          <SyntheticScan kind={object.scanKind} seed={object.scanSeed} variant={object.mediaVariant} />
        )}

        {/* Seleção no canto superior esquerdo: clínica (checkbox) ou compare (papel) */}
        <div className="absolute left-1.5 top-1.5 z-10">
          {compareMode ? (
            compareRole ? (
              <span
                className={`flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wide ${
                  compareRole === "baseline" ? "bg-accent-500 text-background-50" : "bg-secondary-500 text-background-50"
                }`}
              >
                <span className="font-mono">{compareRole === "baseline" ? "1" : "2"}</span>
                {compareRole === "baseline" ? t("patient.compare.baselineShort") : t("patient.compare.followUpShort")}
              </span>
            ) : (
              <span className="flex h-6 w-6 items-center justify-center rounded-md bg-background-50/85 text-foreground-500 backdrop-blur-sm">
                <i className="ri-add-circle-line text-lg" aria-hidden="true" />
              </span>
            )
          ) : (
            <Checkbox checked={selected} onChange={onToggleSelect} label={label} />
          )}
        </div>

        {/* Lateralidade — compacta, sem competir com a imagem */}
        {object.laterality && (
          <span className="absolute right-1.5 top-1.5 rounded bg-foreground-950/70 px-1.5 py-0.5 text-[10px] font-bold tracking-wide text-background-50">
            {object.laterality}
          </span>
        )}

        {/* Ações rápidas no hover (sempre visíveis em telas touch) */}
        <div className="clinical-card-actions absolute inset-x-1.5 bottom-1.5 flex items-center justify-between gap-1 opacity-0 transition-opacity group-hover:opacity-100 group-focus-within:opacity-100">
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                openPrimary();
              }}
              onPointerDown={(e) => e.stopPropagation()}
              className="flex items-center gap-1 whitespace-nowrap rounded-md bg-primary-500 px-2 py-1 text-[11px] font-semibold text-background-50 hover:bg-primary-600"
            >
              <i className={object.isReport ? "ri-file-text-line" : "ri-focus-3-line"} aria-hidden="true" />
              {object.isReport ? t("patient.unified.report.open") : t("patient.unified.action.open")}
            </button>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onToggleSelect();
              }}
              onPointerDown={(e) => e.stopPropagation()}
              className="flex items-center gap-1 whitespace-nowrap rounded-md bg-background-50/90 px-2 py-1 text-[11px] font-semibold text-foreground-700 backdrop-blur-sm hover:bg-background-50"
            >
              <i className={compareMode ? "ri-layout-column-line" : "ri-checkbox-multiple-line"} aria-hidden="true" />
              {compareMode ? t("patient.unified.action.compare") : t("patient.unified.menu.select")}
            </button>
          </div>
          <div className="relative" ref={menuRef}>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setMenuOpen((v) => !v);
              }}
              onPointerDown={(e) => e.stopPropagation()}
              aria-label={t("patient.unified.action.more")}
              className="flex h-7 w-7 items-center justify-center rounded-md bg-background-50/90 text-foreground-700 backdrop-blur-sm hover:bg-background-50"
            >
              <i className="ri-more-2-line" aria-hidden="true" />
            </button>
            {menuOpen && (
              <div className="absolute bottom-full right-0 z-30 mb-1 w-48 overflow-hidden rounded-lg border border-background-200 bg-background-50 shadow-lg">
                {menu.map((m) => (
                  <button
                    key={m.label}
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setMenuOpen(false);
                      m.run();
                    }}
                    className="flex w-full items-center gap-2.5 whitespace-nowrap px-3.5 py-2.5 text-left text-sm text-foreground-700 transition-colors hover:bg-background-100"
                  >
                    <i className={`${m.icon} text-base text-foreground-400`} aria-hidden="true" />
                    {m.label}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Metadata compacta abaixo da imagem */}
      <div className="px-2.5 py-2">
        <div className="flex items-center gap-1.5">
          <span className="truncate text-xs font-semibold text-foreground-900">{label}</span>
          {object.sourceType !== "REPORT" && object.sourceType !== "DOCUMENT" && (
            <span className="shrink-0 rounded bg-secondary-100 px-1 py-0.5 text-[9px] font-bold text-secondary-800">
              {modality.short}
            </span>
          )}
        </div>
        <p className="mt-0.5 truncate text-[11px] text-foreground-500">{object.device ?? modality.label}</p>
      </div>
    </div>
  );
}