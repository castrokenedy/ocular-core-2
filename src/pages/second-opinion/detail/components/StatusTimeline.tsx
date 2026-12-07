import { useTranslation } from "react-i18next";
import type { SecondOpinionStep, SecondOpinionStepKey } from "@/mocks/secondOpinions";

const STEP_ICON: Record<SecondOpinionStepKey, string> = {
  created: "ri-file-add-line",
  consent: "ri-shield-check-line",
  sentToSpecialist: "ri-send-plane-line",
  inReview: "ri-search-eye-line",
  opinionIssued: "ri-award-line",
  completed: "ri-checkbox-circle-line",
};

interface Props {
  steps: SecondOpinionStep[];
}

/** Timeline de acompanhamento da solicitação (horizontal em telas largas). */
export default function StatusTimeline({ steps }: Props) {
  const { t } = useTranslation();

  return (
    <section className="rounded-lg border border-background-200 bg-background-50 p-4">
      <h2 className="mb-4 text-xs font-bold uppercase tracking-wide text-foreground-700">
        {t("secondOpinion.detail.timelineTitle")}
      </h2>

      {/* Horizontal (md+) */}
      <ol className="hidden md:flex md:items-start">
        {steps.map((step, i) => {
          const done = step.state === "done";
          const current = step.state === "current";
          return (
            <li key={step.key} className="flex flex-1 flex-col items-center">
              <div className="flex w-full items-center">
                <span
                  className={`h-0.5 flex-1 ${i === 0 ? "bg-transparent" : done || current ? "bg-primary-400" : "bg-background-200"}`}
                />
                <span
                  className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-base ${
                    done
                      ? "bg-primary-500 text-background-50"
                      : current
                        ? "bg-accent-500 text-background-50 ring-4 ring-accent-100"
                        : "bg-background-100 text-foreground-400 ring-1 ring-background-200"
                  }`}
                >
                  <i className={STEP_ICON[step.key]} aria-hidden="true" />
                </span>
                <span
                  className={`h-0.5 flex-1 ${i === steps.length - 1 ? "bg-transparent" : done ? "bg-primary-400" : "bg-background-200"}`}
                />
              </div>
              <span
                className={`mt-2 max-w-[120px] text-center text-[11px] font-semibold ${
                  current ? "text-accent-700" : done ? "text-foreground-800" : "text-foreground-400"
                }`}
              >
                {t(`secondOpinion.detail.step.${step.key}`)}
              </span>
            </li>
          );
        })}
      </ol>

      {/* Vertical (mobile) */}
      <ol className="md:hidden">
        {steps.map((step, i) => {
          const done = step.state === "done";
          const current = step.state === "current";
          return (
            <li key={step.key} className="flex gap-3">
              <div className="flex flex-col items-center">
                <span
                  className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-sm ${
                    done
                      ? "bg-primary-500 text-background-50"
                      : current
                        ? "bg-accent-500 text-background-50 ring-4 ring-accent-100"
                        : "bg-background-100 text-foreground-400 ring-1 ring-background-200"
                  }`}
                >
                  <i className={STEP_ICON[step.key]} aria-hidden="true" />
                </span>
                {i < steps.length - 1 && (
                  <span className={`my-1 w-0.5 flex-1 ${done ? "bg-primary-400" : "bg-background-200"}`} />
                )}
              </div>
              <span
                className={`pb-4 pt-1.5 text-sm font-semibold ${
                  current ? "text-accent-700" : done ? "text-foreground-800" : "text-foreground-400"
                }`}
              >
                {t(`secondOpinion.detail.step.${step.key}`)}
              </span>
            </li>
          );
        })}
      </ol>
    </section>
  );
}