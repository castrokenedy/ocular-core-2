import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { resolveImaging, type Eye, type RegionDef, type TimelineStudy } from "@/pages/vision-explorer/lib/anatomy";
import type { ProbePoint } from "@/pages/vision-explorer/lib/retinaScene";

interface ImagingPreviewProps {
  eye: Eye;
  study: TimelineStudy;
  region: RegionDef | null;
  probe: ProbePoint | null;
}

function clampPct(v: number): number {
  return Math.max(8, Math.min(92, v));
}

function ImagingFrame({
  url,
  label,
  badge,
  empty,
  marker,
  markerLabel,
}: {
  url: string | null;
  label: string;
  badge: string;
  empty: string;
  marker?: { x: number; y: number } | null;
  markerLabel?: string;
}) {
  const [failed, setFailed] = useState(false);
  const show = url && !failed;

  return (
    <div className="overflow-hidden rounded-md border border-[#42d2e1]/12 bg-[#05090f]">
      <div className="relative aspect-[4/3] w-full">
        {show ? (
          <img
            src={url}
            alt={label}
            title={label}
            draggable={false}
            onError={() => setFailed(true)}
            className="h-full w-full object-cover object-top"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center px-3 text-center text-[10px] leading-snug text-[#607985]">
            {empty}
          </div>
        )}
        <span className="absolute left-1.5 top-1.5 rounded bg-[#020a0f]/85 px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wider text-[#c3d4db]">
          {label}
        </span>

        {/* Linked region marker (demonstrative) */}
        {show && marker && (
          <div
            className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2"
            style={{ left: `${clampPct(50 + marker.x * 34)}%`, top: `${clampPct(50 - marker.y * 34)}%` }}
            aria-hidden="true"
          >
            <span className="relative block h-4 w-4">
              <span className="absolute inset-0 rounded-full border border-[#13d8e8]/90" />
              <span className="absolute left-1/2 top-1/2 h-3.5 w-px -translate-x-1/2 -translate-y-1/2 bg-[#13d8e8]/80" />
              <span className="absolute left-1/2 top-1/2 h-px w-3.5 -translate-x-1/2 -translate-y-1/2 bg-[#13d8e8]/80" />
              <span className="absolute inset-0 animate-ping rounded-full border border-[#13d8e8]/50" />
            </span>
          </div>
        )}
      </div>
      <div className="flex items-center justify-between border-t border-[#42d2e1]/12 px-2 py-1">
        <span className="truncate text-[10px] font-semibold text-[#c3d4db]">{marker ? markerLabel ?? badge : badge}</span>
        <i className="ri-link-m text-[10px] text-[#13d8e8]" aria-hidden="true" />
      </div>
    </div>
  );
}

export default function ImagingPreview({ eye, study, region, probe }: ImagingPreviewProps) {
  const { t } = useTranslation();
  const imaging = useMemo(() => resolveImaging(eye, study), [eye, study]);
  const marker = probe ? { x: probe.x, y: probe.y } : null;

  return (
    <div>
      <div className="mb-2 flex items-center justify-between">
        <p className="text-[11px] font-semibold uppercase tracking-wider text-[#8faab5]">
          {t("vision.imaging.title")}
        </p>
        <span className="flex items-center gap-1 rounded-full bg-[#13d8e8]/15 px-2 py-0.5 text-[10px] font-medium text-[#7fe9f4]">
          <i className="ri-map-pin-2-line text-[10px]" aria-hidden="true" />
          {t("vision.inspector.spatialLink")}
        </span>
      </div>

      <div className="grid grid-cols-2 gap-2">
        <ImagingFrame
          url={imaging.fundus}
          label={t("vision.imaging.fundus")}
          badge={t("vision.imaging.syntheticFundus")}
          empty={t("vision.imaging.syntheticFundus")}
          marker={marker}
          markerLabel={t("vision.imaging.linkedRegion")}
        />
        <ImagingFrame
          url={imaging.oct}
          label={t("vision.imaging.oct")}
          badge={t("vision.imaging.syntheticOct")}
          empty={t("vision.imaging.syntheticOct")}
          marker={marker}
          markerLabel={t("vision.imaging.linkedBscan")}
        />
      </div>

      <p className="mt-2 flex items-start gap-1.5 text-[10px] leading-snug text-[#607985]">
        <i className="ri-information-line mt-0.5 shrink-0" aria-hidden="true" />
        {probe
          ? `${t("vision.imaging.linkedLocation")} · ${t("vision.probe.demoCoords")}`
          : region
            ? t("vision.imaging.note")
            : t("vision.inspector.empty")}
      </p>
    </div>
  );
}