import { useTranslation } from "react-i18next";
import Card from "@/components/base/Card";
import Badge from "@/components/base/Badge";
import { useIngestionSessions } from "@/hooks/useConnectors";
import { ingestionStatusMeta, INGESTION_PIPELINE } from "@/lib/connectorStatus";
import { formatDateTimePtBr } from "@/lib/clinicalIds";

interface IngestionPanelProps {
  onOpenSimulator: () => void;
}

export default function IngestionPanel({ onOpenSimulator }: IngestionPanelProps) {
  const { t } = useTranslation();
  const state = useIngestionSessions();
  const sessions = state.data ?? [];

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5 text-xs text-foreground-500">
          <span className="font-medium text-foreground-600">{t("connectors.ing.pipeline")}</span>
          {INGESTION_PIPELINE.map((p, i) => (
            <span key={p.key} className="flex items-center gap-1.5">
              {i > 0 && <i className="ri-arrow-right-s-line text-foreground-300" />}
              <span className="rounded-full bg-background-100 px-2 py-0.5">{t(p.labelKey)}</span>
            </span>
          ))}
        </div>
        <button
          type="button"
          onClick={onOpenSimulator}
          className="whitespace-nowrap rounded-md bg-primary-500 px-4 py-2 text-sm font-semibold text-background-50 hover:bg-primary-600"
        >
          <i className="ri-terminal-box-line mr-1.5" /> {t("connectors.ing.openSimulator")}
        </button>
      </div>

      <div className="flex items-start gap-2.5 rounded-md border border-background-200 bg-background-100 px-4 py-3 text-xs text-foreground-600">
        <i className="ri-information-line mt-0.5 text-foreground-400" />
        <p>{t("connectors.ing.note")}</p>
      </div>

      <Card>
        {state.loading ? (
          <div className="space-y-2 p-5">
            {Array.from({ length: 3 }).map((_, i) => (
              <div key={i} className="h-12 animate-pulse rounded-md bg-background-100" />
            ))}
          </div>
        ) : state.error ? (
          <div className="flex flex-col items-center px-5 py-14 text-center">
            <p className="text-sm text-foreground-600">{state.error}</p>
            <button
              type="button"
              onClick={state.reload}
              className="mt-3 whitespace-nowrap rounded-md bg-primary-500 px-4 py-2 text-sm font-semibold text-background-50 hover:bg-primary-600"
            >
              {t("common.tryAgain")}
            </button>
          </div>
        ) : sessions.length === 0 ? (
          <div className="flex flex-col items-center px-5 py-14 text-center">
            <i className="ri-download-cloud-2-line mb-3 text-3xl text-foreground-300" />
            <p className="text-sm text-foreground-600">{t("connectors.ing.empty.title")}</p>
            <button
              type="button"
              onClick={onOpenSimulator}
              className="mt-4 whitespace-nowrap rounded-md bg-primary-500 px-4 py-2 text-sm font-semibold text-background-50 hover:bg-primary-600"
            >
              <i className="ri-terminal-box-line mr-1.5" /> {t("connectors.ing.simulate")}
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[820px] text-left text-sm">
              <thead>
                <tr className="border-b border-background-200 text-xs uppercase tracking-wide text-foreground-400">
                  <th className="px-5 py-3 font-semibold">{t("connectors.ing.table.status")}</th>
                  <th className="px-5 py-3 font-semibold">{t("connectors.ing.table.studyUid")}</th>
                  <th className="px-5 py-3 font-semibold">{t("connectors.ing.table.idempotency")}</th>
                  <th className="px-5 py-3 font-semibold">{t("connectors.ing.table.instances")}</th>
                  <th className="px-5 py-3 font-semibold">{t("connectors.ing.table.activity")}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-background-100">
                {sessions.map((s) => {
                  const meta = ingestionStatusMeta(s.status);
                  return (
                    <tr key={s.id} className="hover:bg-background-50">
                      <td className="px-5 py-3">
                        <Badge tone={meta.tone} dot>
                          {meta.label}
                        </Badge>
                      </td>
                      <td className="px-5 py-3">
                        <span className="font-mono text-xs text-foreground-700">
                          {s.study_instance_uid ? `${s.study_instance_uid.slice(0, 24)}…` : "—"}
                        </span>
                      </td>
                      <td className="px-5 py-3">
                        <span className="font-mono text-xs text-foreground-600">
                          {s.idempotency_key ?? "—"}
                        </span>
                      </td>
                      <td className="px-5 py-3 text-foreground-700">
                        {s.received_instances}/{s.expected_instances ?? "—"}
                      </td>
                      <td className="px-5 py-3 text-xs text-foreground-500">
                        {formatDateTimePtBr(s.last_activity_at ?? s.started_at)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  );
}