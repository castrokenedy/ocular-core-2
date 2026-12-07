import { useState } from "react";
import { useTranslation } from "react-i18next";
import ImagingPreview from "@/pages/vision-explorer/components/ImagingPreview";
import {
  isAnatomyLayer,
  regionById,
  type Eye,
  type NavLevel,
  type RegionId,
  type StructureId,
  type TimelineStudy,
} from "@/pages/vision-explorer/lib/anatomy";

interface RegionInspectorProps {
  structure: StructureId | null;
  /** Hierarchical context — drives the whole Explorer experience. */
  contextLevel: NavLevel;
  /** Selected demonstrative retinal point (Exploration level). */
  retinalPoint: RegionId | null;
  eye: Eye;
  study: TimelineStudy;
  aiOn: boolean;
  linkedCount: number;
}

type TabId = "overview" | "function" | "pathologies";

const IMAGING_REGIONS = new Set<StructureId>(["retina", "peripheral", "macula", "fovea", "opticDisc"]);

function InfoTile({ icon, label, value }: { icon: string; label: string; value: string }) {
  return (
    <div className="rounded-md border border-[#42d2e1]/12 bg-[#0a1b23] p-2">
      <p className="mb-1 flex items-center gap-1.5 text-[10px] uppercase tracking-wider text-[#607985]">
        <i className={`${icon} text-[11px]`} aria-hidden="true" />
        {label}
      </p>
      <p className="text-xs font-semibold text-[#f3f8fa]">{value}</p>
    </div>
  );
}

export default function RegionInspector({
  structure,
  contextLevel,
  retinalPoint,
  eye,
  study,
  aiOn,
  linkedCount,
}: RegionInspectorProps) {
  const { t } = useTranslation();
  const [tab, setTab] = useState<TabId>("overview");

  const isExploration = contextLevel === "exploration";
  const pointRegion = retinalPoint ? regionById(retinalPoint) : null;

  const nameKey = structure
    ? isAnatomyLayer(structure)
      ? `vision.layer.${structure}`
      : `vision.region.${structure}`
    : "";
  const descKey = structure
    ? isAnatomyLayer(structure)
      ? `vision.layerDesc.${structure}`
      : `vision.regionDesc.${structure}`
    : "";
  const region = structure && !isAnatomyLayer(structure) ? regionById(structure as RegionId) : null;

  const tabs: TabId[] = ["overview", "function", "pathologies"];

  return (
    <div className="flex h-full min-h-0 flex-col gap-3 overflow-y-auto rounded-lg border border-[#42d2e1]/12 bg-[#07151c] p-3">
      <p className="text-[11px] font-bold uppercase tracking-[0.25em] text-[#0aa7b8]">{t("vision.inspector.panelTitle")}</p>

      {isExploration ? (
        <div className="flex min-h-0 flex-1 flex-col gap-3">
          <div className="flex items-start gap-3">
            <span
              className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#13d8e8]/12 text-[#13d8e8]"
              aria-hidden="true"
            >
              <i className="ri-crosshair-2-line text-lg" />
            </span>
            <div className="min-w-0">
              <h2 className="font-heading text-lg font-bold leading-tight text-[#f3f8fa]">
                {t("vision.inspector.explorationTitle")}
              </h2>
              <p className="text-xs text-[#8faab5]">{t("vision.inspector.explorationDesc")}</p>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <InfoTile
              icon="ri-focus-3-line"
              label={t("vision.inspector.explorationRegion")}
              value={pointRegion ? t(`vision.region.${pointRegion.id}`) : t("vision.inspector.selectedLocation")}
            />
            <InfoTile
              icon="ri-ruler-2-line"
              label={t("vision.inspector.normalizedPosition")}
              value="X +0.06 · Y +0.04"
            />
          </div>

          <div className="flex items-center justify-between border-t border-[#42d2e1]/10 pt-2 text-[11px]">
            <span className="text-[#607985]">{t("vision.inspector.laterality")}</span>
            <span className="rounded bg-white/10 px-1.5 py-0.5 font-mono text-[11px] text-[#c3d4db]">{eye}</span>
          </div>

          <p className="text-[11px] leading-snug text-[#607985]">{t("vision.inspector.explorationCoords")}</p>

          <ImagingPreview eye={eye} study={study} region={pointRegion} probe={null} />

          <div className="flex items-center justify-between border-t border-[#42d2e1]/10 pt-2 text-[11px]">
            <span className="text-[#607985]">{t("vision.inspector.linkedExams")}</span>
            <span className="font-semibold text-[#c3d4db]">{linkedCount}</span>
          </div>
        </div>
      ) : !structure ? (
        <div className="flex flex-1 flex-col items-center justify-center gap-2 py-8 text-center">
          <span className="flex h-11 w-11 items-center justify-center rounded-full border border-[#42d2e1]/20 text-[#607985]">
            <i className="ri-cursor-line text-lg" aria-hidden="true" />
          </span>
          <p className="text-xs text-[#8faab5]">{t("vision.inspector.empty")}</p>
          <p className="max-w-[220px] text-[11px] leading-snug text-[#607985]">{t("vision.inspector.emptyHint")}</p>
        </div>
      ) : (
        <>
          <div className="flex items-start gap-3">
            <span
              className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#13d8e8]/12 text-[#13d8e8]"
              aria-hidden="true"
            >
              <i className={isAnatomyLayer(structure) ? "ri-contrast-drop-2-line text-lg" : "ri-focus-3-line text-lg"} />
            </span>
            <div className="min-w-0">
              <h2 className="font-heading text-lg font-bold leading-tight text-[#f3f8fa]">{t(nameKey)}</h2>
              <p className="text-xs text-[#8faab5]">{t(descKey)}</p>
            </div>
          </div>

          {/* Tabs */}
          <div className="grid grid-cols-3 gap-1 rounded-full border border-[#42d2e1]/15 bg-[#020a0f]/60 p-1">
            {tabs.map((id) => (
              <button
                key={id}
                type="button"
                onClick={() => setTab(id)}
                className={`cursor-pointer whitespace-nowrap rounded-full px-2 py-1 text-[11px] font-semibold transition-colors ${
                  tab === id ? "bg-[#13d8e8] text-[#020a0f]" : "text-[#8faab5] hover:bg-white/5"
                }`}
              >
                {t(`vision.inspector.tab.${id}`)}
              </button>
            ))}
          </div>

          {tab === "overview" && (
            <div className="space-y-2">
              <p className="text-xs leading-relaxed text-[#c3d4db]">{t(`vision.info.overview.${structure}`)}</p>
              <div className="grid grid-cols-2 gap-2">
                <InfoTile icon="ri-ruler-2-line" label={t("vision.inspector.thickness")} value={t(`vision.info.thickness.${structure}`)} />
                <InfoTile icon="ri-expand-diagonal-line" label={t("vision.inspector.size")} value={t(`vision.info.size.${structure}`)} />
              </div>
              <div className="flex items-center justify-between border-t border-[#42d2e1]/10 pt-2 text-[11px]">
                <span className="text-[#607985]">{t("vision.inspector.laterality")}</span>
                <span className="rounded bg-white/10 px-1.5 py-0.5 font-mono text-[11px] text-[#c3d4db]">{eye}</span>
              </div>
            </div>
          )}

          {tab === "function" && (
            <div className="space-y-2">
              <InfoTile
                icon="ri-heart-pulse-line"
                label={t("vision.inspector.functionLabel")}
                value={t(`vision.info.function.${structure}`)}
              />
              <p className="text-[11px] leading-snug text-[#607985]">{t("vision.inspector.demoNote")}</p>
            </div>
          )}

          {tab === "pathologies" && (
            <div className="space-y-2">
              <InfoTile
                icon="ri-alert-line"
                label={t("vision.inspector.pathologiesLabel")}
                value={t(`vision.info.pathologies.${structure}`)}
              />
              <p className="text-[11px] leading-snug text-[#607985]">{t("vision.inspector.demoNote")}</p>
            </div>
          )}

          {/* Ocular AI — secondary, demonstrative */}
          {aiOn && (
            <div className="rounded-md border border-[#13d8e8]/25 bg-[#13d8e8]/5 p-3">
              <div className="mb-2 flex items-center justify-between gap-2">
                <span className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#7fe9f4]">
                  <i className="ri-brain-line" aria-hidden="true" /> {t("vision.ai.title")}
                </span>
                <span className="rounded-full bg-white/10 px-2 py-0.5 text-[9px] font-medium text-[#8faab5]">
                  {t("vision.ai.illustrative")}
                </span>
              </div>
              <p className="text-[11px] leading-snug text-[#8faab5]">{t("vision.ai.outputNote")}</p>
            </div>
          )}

          {/* Imaging preview for retinal structures */}
          {IMAGING_REGIONS.has(structure) && (
            <ImagingPreview eye={eye} study={study} region={region} probe={null} />
          )}

          <div className="flex items-center justify-between border-t border-[#42d2e1]/10 pt-2 text-[11px]">
            <span className="text-[#607985]">{t("vision.inspector.linkedExams")}</span>
            <span className="font-semibold text-[#c3d4db]">{linkedCount}</span>
          </div>
        </>
      )}

      <p className="mt-auto flex items-start gap-1.5 rounded-md border border-[#e6b84a]/20 bg-[#e6b84a]/5 px-3 py-2 text-[10px] leading-snug text-[#e6b84a]/90">
        <i className="ri-flask-line mt-0.5 shrink-0" aria-hidden="true" />
        {t("vision.disclaimer")}
      </p>
    </div>
  );
}