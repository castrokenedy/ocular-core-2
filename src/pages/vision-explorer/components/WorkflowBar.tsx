import { Fragment } from "react";
import { useTranslation } from "react-i18next";
import { stepIndexForLevel, WORKFLOW_STEPS, type NavLevel } from "@/pages/vision-explorer/lib/anatomy";

interface WorkflowBarProps {
  level: NavLevel;
  onLevel: (level: NavLevel) => void;
}

/** Compact horizontal stepper — nav + current-level indicator in one slim bar. */
export default function WorkflowBar({ level, onLevel }: WorkflowBarProps) {
  const { t } = useTranslation();
  const activeIndex = stepIndexForLevel(level);

  return (
    <div className="flex shrink-0 items-center gap-2 overflow-x-auto rounded-lg border border-[#42d2e1]/12 bg-[#07151c] px-2.5 py-1.5">
      <span className="hidden shrink-0 pl-1 text-[10px] font-bold uppercase tracking-[0.22em] text-[#607985] md:block">
        {t("vision.workflow.title")}
      </span>
      <div className="flex flex-1 items-center gap-1.5">
        {WORKFLOW_STEPS.map((step, index) => {
          const active = index === activeIndex;
          const done = index < activeIndex;
          return (
            <Fragment key={step.id}>
              {index > 0 && (
                <i className="ri-arrow-right-s-line hidden shrink-0 text-[#42d2e1]/30 sm:block" aria-hidden="true" />
              )}
              <button
                type="button"
                onClick={() => onLevel(step.level)}
                aria-current={active ? "step" : undefined}
                className={`flex flex-1 cursor-pointer items-center justify-center gap-1.5 whitespace-nowrap rounded-md border px-2 py-1.5 text-[11px] font-semibold transition-colors sm:justify-start ${
                  active
                    ? "border-[#27dceb]/55 bg-[#13d8e8]/10 text-[#f3f8fa]"
                    : "border-[#42d2e1]/10 bg-[#020a0f]/40 text-[#c3d4db] hover:border-[#42d2e1]/25 hover:bg-white/[0.03]"
                }`}
              >
                <span
                  className={`flex h-4 w-4 shrink-0 items-center justify-center rounded-full text-[9px] font-bold ${
                    active
                      ? "bg-[#13d8e8] text-[#020a0f]"
                      : done
                        ? "bg-[#0aa7b8]/30 text-[#7fe9f4]"
                        : "bg-white/10 text-[#607985]"
                  }`}
                >
                  {index + 1}
                </span>
                <i className={`${step.icon} text-[13px] ${active ? "text-[#13d8e8]" : "text-[#8faab5]"}`} aria-hidden="true" />
                <span className="truncate">{t(`vision.workflow.${step.id}`)}</span>
              </button>
            </Fragment>
          );
        })}
      </div>
    </div>
  );
}