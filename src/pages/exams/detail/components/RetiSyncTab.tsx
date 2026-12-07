import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import Card, { CardHeader } from "@/components/base/Card";
import ExamVisual from "@/components/feature/ExamVisual";
import { usePatientExamSiblings } from "@/hooks/useExams";
import { examYear, getDemoAssets, pairFundusExams } from "@/mocks/synthetic/demoImaging";
import { formatDate } from "@/lib/i18nFormat";
import type { ExamRecord } from "@/types/examRecord";

type Eye = "OD" | "OS";
type Mode = "side" | "overlay";

interface RetiSyncTabProps {
  exam: ExamRecord;
  previous: ExamRecord | null;
  onGoToCompare: () => void;
}

function FundusVisual({
  exam,
  eye,
  url,
}: {
  exam: ExamRecord;
  eye: Eye;
  url: string | null;
}) {
  const [failed, setFailed] = useState(false);
  if (url && !failed) {
    return (
      <img
        src={url}
        alt={`${exam.examType} ${eye}`}
        title={`${exam.examType} · ${exam.device}`}
        draggable={false}
        onError={() => setFailed(true)}
        className="h-full w-full object-contain"
      />
    );
  }
  return <ExamVisual exam={exam} eye={eye} fit="contain" />;
}

function CapabilityRow({
  icon,
  label,
  state,
}: {
  icon: string;
  label: string;
  state: "functional" | "demo";
}) {
  const { t } = useTranslation();
  return (
    <li className="flex items-center justify-between gap-2 rounded-md border border-background-200 bg-background-50 px-3 py-2">
      <span className="flex min-w-0 items-center gap-2">
        <i className={`${icon} text-base text-foreground-400`} aria-hidden="true" />
        <span className="truncate text-xs font-medium text-foreground-800">{label}</span>
      </span>
      {state === "functional" ? (
        <span className="flex items-center gap-1 whitespace-nowrap rounded-full bg-primary-100 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-primary-700">
          <i className="ri-check-line" aria-hidden="true" /> {t("status.available")}
        </span>
      ) : (
        <span className="whitespace-nowrap rounded-full bg-secondary-100 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-secondary-700">
          {t("exam.retisync.demoCapability")}
        </span>
      )}
    </li>
  );
}

export default function RetiSyncTab({ exam, previous, onGoToCompare }: RetiSyncTabProps) {
  const { t } = useTranslation();
  const siblings = usePatientExamSiblings(exam.patientId);
  const [eye, setEye] = useState<Eye>("OD");
  const [mode, setMode] = useState<Mode>("side");
  const [blend, setBlend] = useState(50);

  const fundusPair = useMemo(() => pairFundusExams(siblings), [siblings]);

  const current = fundusPair?.current ?? (exam.scanKind === "fundus" ? exam : null);
  const prev =
    fundusPair?.previous ?? (previous && previous.scanKind === "fundus" ? previous : null);
  const available = Boolean(current && prev);

  const currentImg =
    current ? getDemoAssets(current.patientId, current.modalityCode, eye, examYear(current))?.[0] ?? null : null;
  const prevImg = prev ? getDemoAssets(prev.patientId, prev.modalityCode, eye, examYear(prev))?.[0] ?? null : null;
  const canOverlay = mode === "overlay" && Boolean(currentImg && prevImg);

  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
      <Card className="lg:col-span-2">
        <CardHeader
          title={t("exam.retisync.title")}
          subtitle={t("exam.retisync.subtitle")}
          action={
            <div className="flex items-center gap-1 rounded-full border border-background-200 p-1">
              {[
                { key: "side" as Mode, label: t("exam.retisync.compare"), icon: "ri-layout-column-line" },
                { key: "overlay" as Mode, label: t("exam.retisync.overlay"), icon: "ri-stack-line" },
              ].map((m) => (
                <button
                  key={m.key}
                  type="button"
                  onClick={() => setMode(m.key)}
                  className={`flex items-center gap-1 whitespace-nowrap rounded-full px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                    mode === m.key ? "bg-primary-500 text-background-50" : "text-foreground-600 hover:bg-background-100"
                  }`}
                >
                  <i className={m.icon} aria-hidden="true" /> {m.label}
                </button>
              ))}
            </div>
          }
        />

        <div className="p-4">
          {available && current && prev ? (
            <>
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-xs">
                  <span className="flex items-center gap-2 rounded-md border border-background-200 bg-background-50 px-2.5 py-1.5">
                    <span className="font-semibold text-foreground-800">{t("exam.retisync.patient")}:</span>
                    <span className="text-foreground-600">{exam.patientName}</span>
                  </span>
                  <span className="flex items-center gap-1.5 rounded-md border border-background-200 bg-background-50 px-2.5 py-1.5 text-foreground-600">
                    <span className="font-semibold text-foreground-800">{t("exam.retisync.comparison")}:</span>
                    {formatDate(prev.performedAt)}
                    <i className="ri-arrow-left-right-line text-foreground-400" aria-hidden="true" />
                    {formatDate(current.performedAt)}
                  </span>
                </div>
                <div className="flex items-center gap-1 rounded-full border border-background-200 p-1">
                  {(["OD", "OS"] as Eye[]).map((e) => (
                    <button
                      key={e}
                      type="button"
                      onClick={() => setEye(e)}
                      className={`min-w-[46px] whitespace-nowrap rounded-full px-3 py-1 text-xs font-semibold transition-colors ${
                        eye === e ? "bg-accent-500 text-background-50" : "text-foreground-600 hover:bg-background-100"
                      }`}
                    >
                      {e}
                    </button>
                  ))}
                </div>
              </div>

              {canOverlay ? (
                <div>
                  <div className="relative aspect-[4/3] w-full overflow-hidden rounded-lg border border-background-200 bg-foreground-950">
                    <div className="absolute inset-0">
                      <FundusVisual exam={prev} eye={eye} url={prevImg} />
                    </div>
                    <div className="absolute inset-0" style={{ clipPath: `inset(0 0 0 ${blend}%)` }}>
                      <FundusVisual exam={current} eye={eye} url={currentImg} />
                    </div>
                    <span className="absolute left-2 top-2 rounded bg-foreground-950/70 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-background-50">
                      {t("exam.retisync.previousFundus")}
                    </span>
                    <span className="absolute right-2 top-2 rounded bg-primary-500 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-background-50">
                      {t("exam.retisync.currentFundus")}
                    </span>
                    <div className="absolute inset-y-0 w-px bg-background-50/90" style={{ left: `${blend}%` }} />
                  </div>
                  <label className="mt-3 flex items-center gap-3 text-xs text-foreground-500">
                    <span className="whitespace-nowrap font-medium">{t("exam.retisync.blend")}</span>
                    <input
                      type="range"
                      min={0}
                      max={100}
                      value={blend}
                      onChange={(e) => setBlend(Number(e.target.value))}
                      className="h-1.5 flex-1 cursor-pointer accent-primary-500"
                      aria-label={t("exam.retisync.overlayHint")}
                    />
                    <span className="w-10 text-right font-mono text-foreground-400">{blend}%</span>
                  </label>
                </div>
              ) : (
                <div className="flex flex-col gap-3 sm:flex-row">
                  <div className="flex-1">
                    <p className="mb-1.5 flex items-center justify-between text-[11px] font-bold uppercase tracking-wider text-secondary-700">
                      {t("exam.retisync.previousFundus")}
                      <span className="flex items-center gap-1.5">
                        <span className="rounded bg-background-100 px-1.5 py-0.5 font-bold text-foreground-600">{t(`eye.${eye}`)}</span>
                        <span className="font-medium text-foreground-400">{formatDate(prev.performedAt)}</span>
                      </span>
                    </p>
                    <div className="aspect-[4/3] overflow-hidden rounded-md border border-background-200 bg-foreground-950">
                      <FundusVisual exam={prev} eye={eye} url={prevImg} />
                    </div>
                  </div>
                  <div className="flex-1">
                    <p className="mb-1.5 flex items-center justify-between text-[11px] font-bold uppercase tracking-wider text-primary-700">
                      {t("exam.retisync.currentFundus")}
                      <span className="flex items-center gap-1.5">
                        <span className="rounded bg-background-100 px-1.5 py-0.5 font-bold text-foreground-600">{t(`eye.${eye}`)}</span>
                        <span className="font-medium text-foreground-400">{formatDate(current.performedAt)}</span>
                      </span>
                    </p>
                    <div className="aspect-[4/3] overflow-hidden rounded-md border border-background-200 bg-foreground-950">
                      <FundusVisual exam={current} eye={eye} url={currentImg} />
                    </div>
                  </div>
                </div>
              )}
            </>
          ) : (
            <p className="py-10 text-center text-sm text-foreground-500">{t("exam.retisync.unavailable")}</p>
          )}

          <p className="mt-3 flex items-center gap-1.5 text-[11px] text-foreground-400">
            <i className="ri-information-line" aria-hidden="true" />
            {t("exam.retisync.note")}
          </p>
        </div>
      </Card>

      <Card>
        <CardHeader title={t("exam.retisync.controls")} subtitle={t("exam.retisync.availableLater")} />
        <ul className="space-y-2 p-4">
          <CapabilityRow icon="ri-stack-line" label={t("exam.retisync.overlay")} state="functional" />
          <CapabilityRow icon="ri-time-line" label={t("exam.retisync.synchronizedView")} state="functional" />
          <CapabilityRow icon="ri-magic-line" label={t("exam.retisync.smartAlignment")} state="demo" />
          <CapabilityRow icon="ri-focus-2-line" label={t("exam.retisync.roi")} state="demo" />
          <CapabilityRow icon="ri-contrast-line" label={t("exam.retisync.difference")} state="demo" />

          <button
            type="button"
            onClick={onGoToCompare}
            disabled={!available}
            className="flex w-full items-center justify-center gap-1.5 whitespace-nowrap rounded-md border border-background-200 px-3.5 py-2 text-xs font-medium text-foreground-700 hover:bg-background-100 disabled:opacity-40"
          >
            <i className="ri-layout-grid-line" aria-hidden="true" /> {t("exam.retisync.compare")}
          </button>
        </ul>
      </Card>
    </div>
  );
}