import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import PageHeader from "@/components/feature/PageHeader";
import Card, { CardHeader } from "@/components/base/Card";
import Badge from "@/components/base/Badge";
import { supabase } from "@/lib/supabase";
import { formatDate } from "@/lib/i18nFormat";

const sharedTables = [
  { name: "patients", labelKey: "retisync.data.patients", descKey: "retisync.data.patientsDesc" },
  { name: "exams", labelKey: "retisync.data.exams", descKey: "retisync.data.examsDesc" },
  { name: "reports", labelKey: "retisync.data.reports", descKey: "retisync.data.reportsDesc" },
  { name: "daily_patients", labelKey: "retisync.data.dailyPatients", descKey: "retisync.data.dailyPatientsDesc" },
  { name: "daily_exams", labelKey: "retisync.data.dailyExams", descKey: "retisync.data.dailyExamsDesc" },
  { name: "profiles", labelKey: "retisync.data.profiles", descKey: "retisync.data.profilesDesc" },
];

const comparisons = [
  {
    id: "TS-001",
    patientId: "SYN-000001",
    patient: "Michael Thompson",
    exameKey: "octMacula",
    eye: "OD",
    baselineIso: "2025-11-22",
    followupIso: "2026-10-05",
    baselineExam: "EX-SYN-000003",
    followupExam: "EX-SYN-000006",
    modalityKey: "OCT",
    months: 10.5,
    aiReady: true,
  },
  {
    id: "TS-002",
    patientId: "SYN-000001",
    patient: "Michael Thompson",
    exameKey: "colorFundus",
    eye: "OD",
    baselineIso: "2025-11-22",
    followupIso: "2026-10-05",
    baselineExam: "EX-SYN-000004",
    followupExam: "EX-SYN-000007",
    modalityKey: "FUNDUS",
    months: 10.5,
    aiReady: true,
  },
  {
    id: "TS-003",
    patientId: "SYN-000003",
    patient: "Robert Miller",
    exameKey: "octRnfl",
    eye: "OU",
    baselineIso: "2025-06-01",
    followupIso: "2026-06-08",
    baselineExam: "EX-SYN-000015",
    followupExam: "EX-SYN-000019",
    modalityKey: "OCT",
    months: 12,
    aiReady: false,
  },
];

export default function RetiSync() {
  const { t } = useTranslation();
  const [dashboardUrl, setDashboardUrl] = useState("https://retisync.com/dashboard");
  const [displayMode, setDisplayMode] = useState<"iframe" | "new-tab">("iframe");
  const [integrationEnabled, setIntegrationEnabled] = useState(false);
  const [selectedComparison, setSelectedComparison] = useState<string | null>(null);
  const [iframeError, setIframeError] = useState(false);
  const [iframeLoaded, setIframeLoaded] = useState(false);
  const [backendConnected, setBackendConnected] = useState(false);

  useEffect(() => {
    let cancelled = false;
    supabase
      .from("patients")
      .select("id")
      .limit(1)
      .then(({ error }) => {
        if (!cancelled) setBackendConnected(!error);
      })
      .catch(() => {
        if (!cancelled) setBackendConnected(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const selected = comparisons.find((c) => c.id === selectedComparison);

  const buildRetiSyncUrl = (comparison?: (typeof comparisons)[number]) => {
    const base = dashboardUrl.replace(/\/$/, "");
    if (!comparison) return base;
    const params = new URLSearchParams();
    params.set("patientId", comparison.patientId);
    params.set("baselineExam", comparison.baselineExam);
    params.set("followupExam", comparison.followupExam);
    params.set("modality", comparison.modalityKey);
    params.set("eye", comparison.eye);
    params.set("source", "ocular");
    return `${base}?${params.toString()}`;
  };

  const handleOpenRetiSync = () => {
    if (!selected) return;
    const url = buildRetiSyncUrl(selected);
    if (displayMode === "new-tab") {
      window.open(url, "_blank", "noopener,noreferrer");
    } else {
      setIframeError(false);
      setIframeLoaded(false);
    }
  };

  return (
    <div className="mx-auto max-w-[1200px]">
      <PageHeader
        crumbs={[{ label: t("retisync.breadcrumb.imaging") }, { label: "RetiSync" }]}
        title="RetiSync"
        subtitle={t("retisync.subtitle")}
      />

      {/* Architecture */}
      <div className="mb-5 grid grid-cols-1 gap-4 md:grid-cols-3">
        <Card>
          <div className="p-5">
            <div className="flex items-center gap-3">
              <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary-100 text-primary-700">
                <i className="ri-hospital-line text-lg" aria-hidden="true" />
              </span>
              <div>
                <h3 className="text-sm font-semibold text-foreground-950">{t("retisync.arch.core.title")}</h3>
                <p className="text-xs text-foreground-500">{t("retisync.arch.core.desc")}</p>
              </div>
            </div>
            <div className="mt-3 flex items-center gap-2">
              <Badge tone="success" dot>{t("retisync.arch.core.active")}</Badge>
              <span className="text-xs text-foreground-400">{t("retisync.arch.core.stats")}</span>
            </div>
          </div>
        </Card>

        <Card>
          <div className="p-5">
            <div className="flex items-center gap-3">
              <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-secondary-100 text-secondary-700">
                <i className="ri-database-2-line text-lg" aria-hidden="true" />
              </span>
              <div>
                <h3 className="text-sm font-semibold text-foreground-950">{t("retisync.arch.db.title")}</h3>
                <p className="text-xs text-foreground-500">{t("retisync.arch.db.desc")}</p>
              </div>
            </div>
            <div className="mt-3 flex items-center gap-2">
              <Badge tone={backendConnected ? "success" : "warning"} dot>
                {backendConnected ? t("retisync.status.connected") : t("retisync.status.pending")}
              </Badge>
              <span className="text-xs text-foreground-400">
                {backendConnected ? t("retisync.status.synced") : t("retisync.status.requiresConnection")}
              </span>
            </div>
          </div>
        </Card>

        <Card>
          <div className="p-5">
            <div className="flex items-center gap-3">
              <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-accent-100 text-accent-700">
                <i className="ri-time-line text-lg" aria-hidden="true" />
              </span>
              <div>
                <h3 className="text-sm font-semibold text-foreground-950">RetiSync</h3>
                <p className="text-xs text-foreground-500">{t("retisync.arch.engine.desc")}</p>
              </div>
            </div>
            <div className="mt-3 flex items-center gap-2">
              <Badge tone={integrationEnabled ? "success" : "secondary"} dot>
                {integrationEnabled ? t("retisync.status.integrated") : t("retisync.status.notConfigured")}
              </Badge>
              <span className="text-xs text-foreground-400">
                {integrationEnabled ? t("retisync.status.dashboardLinked") : t("retisync.status.awaitingUrl")}
              </span>
            </div>
          </div>
        </Card>
      </div>

      {/* Backend CTA */}
      {!backendConnected && (
        <div className="mb-5 rounded-lg border border-warning-200 bg-warning-50/60 p-4">
          <div className="flex items-start gap-3">
            <i className="ri-alert-line mt-0.5 text-lg text-warning-600" aria-hidden="true" />
            <div className="flex-1">
              <p className="text-sm font-medium text-foreground-900">{t("retisync.backendOff.title")}</p>
              <p className="mt-1 text-sm text-foreground-600">{t("retisync.backendOff.body")}</p>
              <div className="mt-3 flex items-center gap-3">
                <span className="text-xs text-foreground-500">
                  <i className="ri-information-line mr-1" aria-hidden="true" />
                  {t("retisync.backendOff.note")}
                </span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Configuration */}
      <div className="mb-5 grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader title={t("retisync.config.title")} subtitle={t("retisync.config.subtitle")} />
          <div className="space-y-4 p-5">
            <div>
              <label className="mb-1.5 block text-sm font-medium text-foreground-800" htmlFor="retisync-url">
                {t("retisync.config.urlLabel")}
              </label>
              <input
                id="retisync-url"
                type="url"
                value={dashboardUrl}
                onChange={(e) => { setDashboardUrl(e.target.value); setIntegrationEnabled(false); }}
                className="w-full rounded-md border border-background-200 bg-background-50 px-3 py-2 text-sm text-foreground-700 focus:border-primary-400 focus:outline-none"
                placeholder="https://retisync.com/dashboard"
              />
              <p className="mt-1 text-xs text-foreground-500">{t("retisync.config.urlHint")}</p>
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-medium text-foreground-800">
                {t("retisync.config.modeLabel")}
              </label>
              <div className="flex flex-wrap gap-2">
                {([
                  { value: "iframe" as const, labelKey: "retisync.config.modeIframe", icon: "ri-window-line" },
                  { value: "new-tab" as const, labelKey: "retisync.config.modeNewTab", icon: "ri-external-link-line" },
                ]).map((opt) => (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => setDisplayMode(opt.value)}
                    className={`flex items-center gap-2 whitespace-nowrap rounded-md px-3 py-2 text-sm font-medium ${
                      displayMode === opt.value
                        ? "bg-primary-500 text-background-50"
                        : "border border-background-200 text-foreground-700 hover:bg-background-100"
                    }`}
                  >
                    <i className={opt.icon} aria-hidden="true" />
                    {t(opt.labelKey)}
                  </button>
                ))}
              </div>
              <p className="mt-1.5 text-xs text-foreground-500">
                {displayMode === "iframe" ? t("retisync.config.iframeHint") : t("retisync.config.newTabHint")}
              </p>
            </div>

            <div className="flex items-center gap-3 rounded-md bg-background-100 p-3">
              <label className="flex cursor-pointer items-center gap-2">
                <input
                  type="checkbox"
                  checked={integrationEnabled}
                  onChange={(e) => setIntegrationEnabled(e.target.checked)}
                  className="h-4 w-4 accent-primary-500"
                />
                <span className="text-sm font-medium text-foreground-800">{t("retisync.config.enable")}</span>
              </label>
            </div>

            {integrationEnabled && (
              <div className="rounded-md bg-success-50/60 p-3 text-sm text-success-800">
                <i className="ri-checkbox-circle-line mr-1.5" aria-hidden="true" />
                {t("retisync.config.enabled")}
              </div>
            )}
          </div>
        </Card>

        <Card>
          <CardHeader title={t("retisync.data.title")} subtitle={t("retisync.data.subtitle")} />
          <div className="p-5">
            <div className="space-y-2">
              {sharedTables.map((tb) => (
                <div key={tb.name} className="flex items-center justify-between rounded-md bg-background-100 px-3 py-2">
                  <div className="flex items-center gap-2">
                    <i className="ri-table-line text-xs text-foreground-400" aria-hidden="true" />
                    <div>
                      <span className="text-sm font-medium text-foreground-800">{t(tb.labelKey)}</span>
                      <span className="ml-2 text-xs text-foreground-500">{t(tb.descKey)}</span>
                    </div>
                  </div>
                  <i className="ri-check-line text-xs text-success-600" aria-hidden="true" />
                </div>
              ))}
            </div>
            <div className="mt-3 rounded-md bg-secondary-50/60 p-2.5 text-xs text-secondary-800">
              <i className="ri-shield-check-line mr-1" aria-hidden="true" />
              {t("retisync.data.rls")}
            </div>
          </div>
        </Card>
      </div>

      {/* Comparisons */}
      <Card className="mb-5">
        <CardHeader
          title={t("retisync.comparisons.title")}
          subtitle={t("retisync.comparisons.subtitle")}
          actions={
            <div className="flex items-center gap-2">
              <select className="rounded-md border border-background-200 bg-background-50 px-2 py-1 text-xs text-foreground-700 focus:outline-none">
                <option>{t("retisync.comparisons.allPatients")}</option>
                <option>Michael Thompson</option>
                <option>Robert Miller</option>
              </select>
              <select className="rounded-md border border-background-200 bg-background-50 px-2 py-1 text-xs text-foreground-700 focus:outline-none">
                <option>{t("retisync.comparisons.allModalities")}</option>
                <option>{t("modality.OCT")}</option>
                <option>{t("modality.FUNDUS")}</option>
              </select>
            </div>
          }
        />
        <div className="overflow-x-auto">
          <table className="w-full min-w-[720px] text-sm">
            <thead>
              <tr className="border-b border-background-200 text-left text-xs font-semibold uppercase tracking-wider text-foreground-400">
                <th className="px-5 py-3">{t("retisync.table.patient")}</th>
                <th className="px-5 py-3">{t("retisync.table.exam")}</th>
                <th className="px-5 py-3">{t("retisync.table.eye")}</th>
                <th className="px-5 py-3">{t("retisync.table.baseline")}</th>
                <th className="px-5 py-3">{t("retisync.table.followup")}</th>
                <th className="px-5 py-3">{t("retisync.table.interval")}</th>
                <th className="px-5 py-3">{t("retisync.table.ai")}</th>
                <th className="px-5 py-3">{t("retisync.table.action")}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-background-100">
              {comparisons.map((c) => (
                <tr
                  key={c.id}
                  className={`cursor-pointer transition-colors ${
                    selectedComparison === c.id ? "bg-primary-50/40" : "hover:bg-background-50"
                  }`}
                  onClick={() => setSelectedComparison(c.id)}
                >
                  <td className="px-5 py-3.5">
                    <div className="font-medium text-foreground-900">{c.patient}</div>
                    <div className="text-xs text-foreground-500">{c.patientId}</div>
                  </td>
                  <td className="px-5 py-3.5 font-medium text-foreground-800">{t(`retisync.exam.${c.exameKey}`)}</td>
                  <td className="px-5 py-3.5 text-foreground-600">{c.eye}</td>
                  <td className="px-5 py-3.5 text-foreground-600">{formatDate(c.baselineIso)}</td>
                  <td className="px-5 py-3.5 text-foreground-600">{formatDate(c.followupIso)}</td>
                  <td className="px-5 py-3.5 text-foreground-600">{t("retisync.table.months", { count: c.months })}</td>
                  <td className="px-5 py-3.5">
                    <Badge tone={c.aiReady ? "success" : "warning"} dot>
                      {c.aiReady ? t("retisync.ai.ready") : t("retisync.ai.processing")}
                    </Badge>
                  </td>
                  <td className="px-5 py-3.5">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setSelectedComparison(c.id);
                        handleOpenRetiSync();
                      }}
                      disabled={!integrationEnabled}
                      className={`whitespace-nowrap rounded-md px-3 py-1.5 text-xs font-semibold ${
                        integrationEnabled
                          ? "bg-primary-500 text-background-50 hover:bg-primary-600"
                          : "cursor-not-allowed border border-background-200 text-foreground-400"
                      }`}
                    >
                      <i className="ri-time-line mr-1" aria-hidden="true" />
                      {displayMode === "iframe" ? t("retisync.action.open") : t("retisync.action.openNewTab")}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      {/* Preview / iframe */}
      {selected && displayMode === "iframe" && integrationEnabled && (
        <Card className="mb-5">
          <CardHeader
            title={t("retisync.preview.title")}
            subtitle={`${selected.patient} · ${t(`retisync.exam.${selected.exameKey}`)} · ${selected.eye} · ${formatDate(selected.baselineIso)} → ${formatDate(selected.followupIso)}`}
            actions={
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setIframeError(false);
                    setIframeLoaded(false);
                  }}
                  className="whitespace-nowrap rounded-md border border-background-200 px-3 py-1.5 text-xs font-medium text-foreground-700 hover:bg-background-100"
                >
                  <i className="ri-refresh-line mr-1" aria-hidden="true" />
                  {t("retisync.preview.reload")}
                </button>
                <a
                  href={buildRetiSyncUrl(selected)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="whitespace-nowrap rounded-md border border-background-200 px-3 py-1.5 text-xs font-medium text-foreground-700 hover:bg-background-100"
                >
                  <i className="ri-external-link-line mr-1" aria-hidden="true" />
                  {t("retisync.preview.openExternal")}
                </a>
              </div>
            }
          />
          <div className="p-5">
            {!iframeLoaded && !iframeError && (
              <div className="flex h-[480px] items-center justify-center rounded-lg border border-background-200 bg-background-100">
                <div className="text-center">
                  <div className="mx-auto mb-3 h-8 w-8 animate-spin rounded-full border-2 border-primary-300 border-t-primary-600" />
                  <p className="text-sm font-medium text-foreground-700">{t("retisync.preview.loading")}</p>
                  <p className="mt-1 text-xs text-foreground-500">{buildRetiSyncUrl(selected)}</p>
                </div>
              </div>
            )}

            {iframeError && (
              <div className="flex h-[480px] flex-col items-center justify-center rounded-lg border border-background-200 bg-background-100 p-6 text-center">
                <i className="ri-forbid-line mb-3 text-3xl text-foreground-400" aria-hidden="true" />
                <p className="text-sm font-medium text-foreground-700">{t("retisync.preview.blocked.title")}</p>
                <p className="mt-1 max-w-md text-xs text-foreground-500">{t("retisync.preview.blocked.body")}</p>
                <button
                  type="button"
                  onClick={() => setDisplayMode("new-tab")}
                  className="mt-4 whitespace-nowrap rounded-md bg-primary-500 px-4 py-2 text-sm font-semibold text-background-50 hover:bg-primary-600"
                >
                  {t("retisync.preview.switchNewTab")}
                </button>
              </div>
            )}

            {!iframeError && (
              <iframe
                src={buildRetiSyncUrl(selected)}
                title="RetiSync Dashboard"
                className={`h-[480px] w-full rounded-lg border border-background-200 ${iframeLoaded ? "block" : "hidden"}`}
                sandbox="allow-scripts allow-same-origin allow-forms allow-popups"
                onLoad={() => setIframeLoaded(true)}
                onError={() => setIframeError(true)}
              />
            )}
          </div>
        </Card>
      )}

      {/* Deep link preview (new-tab mode) */}
      {selected && displayMode === "new-tab" && integrationEnabled && (
        <Card className="mb-5">
          <CardHeader title={t("retisync.link.title")} subtitle={t("retisync.link.subtitle")} />
          <div className="p-5">
            <div className="rounded-md bg-background-100 p-3">
              <code className="break-all text-xs text-foreground-700">{buildRetiSyncUrl(selected)}</code>
            </div>
            <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
              {[
                { label: "patientId", value: selected.patientId },
                { label: "baselineExam", value: selected.baselineExam },
                { label: "followupExam", value: selected.followupExam },
                { label: "modality", value: selected.modalityKey },
              ].map((p) => (
                <div key={p.label} className="rounded-md border border-background-200 p-2.5">
                  <div className="text-xs text-foreground-500">{p.label}</div>
                  <div className="text-sm font-medium text-foreground-800">{p.value}</div>
                </div>
              ))}
            </div>
            <p className="mt-3 text-xs text-foreground-500">
              <i className="ri-information-line mr-1" aria-hidden="true" />
              {t("retisync.link.note")}
            </p>
          </div>
        </Card>
      )}

      {/* Implementation guide */}
      <Card>
        <CardHeader title={t("retisync.guide.title")} subtitle={t("retisync.guide.subtitle")} />
        <div className="p-5">
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div>
              <h4 className="mb-2 text-sm font-semibold text-foreground-900">
                <i className="ri-hospital-line mr-1.5 text-primary-600" aria-hidden="true" />
                {t("retisync.guide.ocular")}
              </h4>
              <ul className="space-y-1.5 text-sm text-foreground-600">
                {["retisync.guide.ocular1", "retisync.guide.ocular2", "retisync.guide.ocular3", "retisync.guide.ocular4"].map((k) => (
                  <li key={k} className="flex items-start gap-2">
                    <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-primary-400" />
                    <span>{t(k)}</span>
                  </li>
                ))}
              </ul>
            </div>
            <div>
              <h4 className="mb-2 text-sm font-semibold text-foreground-900">
                <i className="ri-time-line mr-1.5 text-accent-600" aria-hidden="true" />
                {t("retisync.guide.retisync")}
              </h4>
              <ul className="space-y-1.5 text-sm text-foreground-600">
                {["retisync.guide.retisync1", "retisync.guide.retisync2", "retisync.guide.retisync3"].map((k) => (
                  <li key={k} className="flex items-start gap-2">
                    <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-accent-400" />
                    <span>{t(k)}</span>
                  </li>
                ))}
                <li className="flex items-start gap-2">
                  <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-accent-400" />
                  <span>
                    {displayMode === "iframe"
                      ? t("retisync.guide.retisync4Iframe")
                      : t("retisync.guide.retisync4NewTab")}
                  </span>
                </li>
              </ul>
            </div>
          </div>

          <div className="mt-4 rounded-md bg-background-100 p-3 text-xs text-foreground-600">
            <i className="ri-lightbulb-line mr-1 text-foreground-500" aria-hidden="true" />
            {t("retisync.guide.tip")}
          </div>
        </div>
      </Card>
    </div>
  );
}