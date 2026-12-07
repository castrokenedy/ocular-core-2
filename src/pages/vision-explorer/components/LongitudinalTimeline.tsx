import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { resolveImaging, TIMELINE, type Eye } from "@/pages/vision-explorer/lib/anatomy";

interface LongitudinalTimelineProps {
  eye: Eye;
  activeIndex: number;
  onSelect: (index: number) => void;
}

/** Slim longitudinal strip — keeps the study context without stealing height. */
export default function LongitudinalTimeline({ eye, activeIndex, onSelect }: LongitudinalTimelineProps) {
  const { t } = useTranslation();
  const frames = useMemo(() => TIMELINE.map((study) => resolveImaging(eye, study).fundus), [eye]);

  return (
    <div className="flex shrink-0 items-center gap-3 overflow-x-auto rounded-lg border border-[#42d2e1]/12 bg-[#07151c] px-3 py-2">
      <div className="flex shrink-0 items-center gap-2">
        <p className="whitespace-nowrap text-[10px] font-bold uppercase tracking-[0.22em] text-[#0aa7b8]">
          {t("vision.timeline.title")}
        </p>
        <span className="hidden items-center gap-1 rounded-full bg-[#13d8e8]/10 px-2 py-0.5 text-[9px] font-semibold text-[#7fe9f4] lg:flex">
          <i className="ri-links-line" aria-hidden="true" />
          {t("vision.timeline.linked")}
        </span>
      </div>

      <div className="flex flex-1 items-center gap-2">
        {TIMELINE.map((study, index) => {
          const active = index === activeIndex;
          return (
            <button
              key={study.id}
              type="button"
              onClick={() => onSelect(index)}
              className={`flex flex-1 cursor-pointer items-center gap-2 whitespace-nowrap rounded-md border px-2 py-1 text-left transition-colors ${
                active
                  ? "border-[#27dceb]/50 bg-[#13d8e8]/10"
                  : "border-[#42d2e1]/10 bg-[#020a0f]/40 hover:border-[#42d2e1]/25 hover:bg-white/[0.03]"
              }`}
            >
              <span
                className={`h-2 w-2 shrink-0 rounded-full ${active ? "bg-[#13d8e8]" : "bg-white/25"}`}
                aria-hidden="true"
              />
              <span className="relative h-8 w-11 shrink-0 overflow-hidden rounded border border-[#42d2e1]/12 bg-[#05090f]">
                {frames[index] && (
                  <img
                    src={frames[index] as string}
                    alt={study.label}
                    title={study.label}
                    draggable={false}
                    className="h-full w-full object-cover object-top opacity-85"
                  />
                )}
              </span>
              <span className="min-w-0">
                <span className={`block text-[11px] font-semibold ${active ? "text-[#7fe9f4]" : "text-[#c3d4db]"}`}>
                  {study.label}
                </span>
                <span className="block truncate text-[9px] text-[#607985]">
                  {eye} · {t("vision.inspector.synthetic")}
                </span>
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}