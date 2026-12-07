import { useState } from "react";
import { useTranslation } from "react-i18next";
import Card from "@/components/base/Card";
import Badge from "@/components/base/Badge";
import {
  completeIngestionSession,
  createIngestionSession,
  getIngestionSession,
  identifyConnector,
  sendHeartbeat,
} from "@/services/gatewayApi.service";
import { gatewayErrorMessage, isGatewayError } from "@/lib/gateway";
import { formatDateTimePtBr } from "@/lib/clinicalIds";
import { ingestionStatusMeta } from "@/lib/connectorStatus";
import type { ConnectorIdentity } from "@/types/gateway";
import type { IngestionSession } from "@/types/connector";

const inputClass =
  "w-full rounded-md border border-background-200 bg-background-50 px-3 py-2 text-sm text-foreground-900 placeholder:text-foreground-400 focus:border-primary-400 focus:outline-none";

type Tone = "ok" | "dup" | "err";

interface Feedback {
  tone: Tone;
  title: string;
  detail?: string;
}

function newIdempotencyKey(): string {
  const rand =
    typeof crypto !== "undefined" && "randomUUID" in crypto
      ? crypto.randomUUID().slice(0, 8)
      : Math.random().toString(36).slice(2, 10);
  return `ing-${Date.now().toString(36)}-${rand}`;
}

export default function SimulatorPanel() {
  const { t } = useTranslation();
  const [token, setToken] = useState("");
  const [showToken, setShowToken] = useState(false);
  const [identity, setIdentity] = useState<ConnectorIdentity | null>(null);

  const [version, setVersion] = useState("0.1.0");
  const [queueDepth, setQueueDepth] = useState("3");
  const [diskUsage, setDiskUsage] = useState("42.5");
  const [devicesDetected, setDevicesDetected] = useState("2");

  const [idempotencyKey, setIdempotencyKey] = useState(newIdempotencyKey());
  const [studyUid, setStudyUid] = useState("1.2.826.0.1.3680043.8.498.0000000001");
  const [expected, setExpected] = useState("128");
  const [source, setSource] = useState("dicom");

  const [session, setSession] = useState<IngestionSession | null>(null);
  const [sessionIdInput, setSessionIdInput] = useState("");

  const [busy, setBusy] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<Feedback | null>(null);
  const [raw, setRaw] = useState<string | null>(null);
  const [trace, setTrace] = useState<{ requestId?: string; correlationId?: string } | null>(null);

  function hasToken(): boolean {
    if (!token.trim()) {
      setFeedback({ tone: "err", title: t("connectors.sim.tokenRequired") });
      return false;
    }
    return true;
  }

  async function run(op: string, fn: () => Promise<unknown>) {
    setBusy(op);
    setFeedback(null);
    setRaw(null);
    setTrace(null);
    try {
      const result = await fn();
      setRaw(JSON.stringify(result, null, 2));
      setFeedback({ tone: "ok", title: "OK" });
      return result;
    } catch (err) {
      if (isGatewayError(err)) {
        setTrace({ requestId: err.requestId, correlationId: err.correlationId });
        setRaw(JSON.stringify({ error: { code: err.code, message: err.message } }, null, 2));
      }
      setFeedback({ tone: "err", title: gatewayErrorMessage(err) });
      return null;
    } finally {
      setBusy(null);
    }
  }

  async function handleIdentify() {
    if (!hasToken()) return;
    const result = (await run("identify", () => identifyConnector(token.trim()))) as
      | ConnectorIdentity
      | null;
    if (result) {
      setIdentity(result);
      setFeedback({
        tone: "ok",
        title: t("connectors.sim.credAccepted"),
        detail: t("connectors.sim.credAcceptedDetail", {
          connector: result.connectorName,
          org: result.organizationId,
        }),
      });
    } else {
      setIdentity(null);
    }
  }

  async function handleHeartbeat() {
    if (!hasToken()) return;
    const result = await run("heartbeat", () =>
      sendHeartbeat(token.trim(), {
        version: version.trim() || undefined,
        queueDepth: queueDepth ? Number(queueDepth) : undefined,
        diskUsagePercent: diskUsage ? Number(diskUsage) : undefined,
        devicesDetected: devicesDetected ? Number(devicesDetected) : undefined,
        status: "online",
      })
    );
    if (result) {
      setFeedback({
        tone: "ok",
        title: t("connectors.sim.heartbeatOk"),
        detail: t("connectors.sim.heartbeatOkDetail"),
      });
    }
  }

  async function handleCreateSession() {
    if (!hasToken()) return;
    if (!idempotencyKey.trim()) {
      setFeedback({ tone: "err", title: t("connectors.sim.idempotencyRequired") });
      return;
    }
    setBusy("create");
    setFeedback(null);
    setRaw(null);
    setTrace(null);
    try {
      const res = await createIngestionSession(token.trim(), idempotencyKey.trim(), {
        studyInstanceUID: studyUid.trim() || undefined,
        expectedInstances: expected ? Number(expected) : undefined,
        source,
      });
      setSession(res.session);
      setSessionIdInput(res.session.id);
      setRaw(JSON.stringify(res, null, 2));
      setFeedback(
        res.duplicated
          ? {
              tone: "dup",
              title: t("connectors.sim.dupTitle"),
              detail: t("connectors.sim.dupDetail", { id: res.session.id }),
            }
          : {
              tone: "ok",
              title: t("connectors.sim.createdTitle"),
              detail: t("connectors.sim.createdDetail", { id: res.session.id }),
            }
      );
    } catch (err) {
      if (isGatewayError(err)) setTrace({ requestId: err.requestId, correlationId: err.correlationId });
      setFeedback({ tone: "err", title: gatewayErrorMessage(err) });
    } finally {
      setBusy(null);
    }
  }

  async function handleGetSession() {
    if (!hasToken()) return;
    if (!sessionIdInput.trim()) {
      setFeedback({ tone: "err", title: t("connectors.sim.sessionIdRequired") });
      return;
    }
    const result = (await run("get", () => getIngestionSession(token.trim(), sessionIdInput.trim()))) as
      | { session: IngestionSession }
      | null;
    if (result?.session) {
      setSession(result.session);
      setFeedback({
        tone: "ok",
        title: t("connectors.sim.sessionLoaded"),
        detail: t("connectors.sim.sessionLoadedDetail", { status: result.session.status }),
      });
    }
  }

  async function handleCompleteSession() {
    if (!hasToken()) return;
    if (!sessionIdInput.trim()) {
      setFeedback({ tone: "err", title: t("connectors.sim.sessionIdRequired") });
      return;
    }
    const result = await run("complete", () =>
      completeIngestionSession(token.trim(), sessionIdInput.trim())
    );
    if (result) {
      setFeedback({
        tone: "ok",
        title: t("connectors.sim.completedTitle"),
        detail: t("connectors.sim.completedDetail"),
      });
      const again = (await getIngestionSession(token.trim(), sessionIdInput.trim()).catch(() => null)) as
        | { session: IngestionSession }
        | null;
      if (again?.session) setSession(again.session);
    }
  }

  const identified = Boolean(identity);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-foreground-500">{t("connectors.sim.desc")}</p>
        {identified && identity && (
          <Badge tone="success" dot>
            {t("connectors.sim.authenticated")}
          </Badge>
        )}
      </div>

      {feedback && (
        <div
          className={`rounded-md px-4 py-2.5 text-sm ${
            feedback.tone === "ok"
              ? "bg-emerald-50 text-emerald-700"
              : feedback.tone === "dup"
              ? "bg-secondary-100 text-secondary-800"
              : "bg-rose-100 text-rose-700"
          }`}
        >
          <p className="font-semibold">{feedback.title}</p>
          {feedback.detail && <p className="mt-0.5 text-xs opacity-80">{feedback.detail}</p>}
        </div>
      )}

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {/* Credencial */}
        <Card>
          <div className="space-y-4 p-5">
            <div className="flex items-center gap-2">
              <i className="ri-key-2-line text-foreground-500" />
              <h3 className="text-sm font-semibold text-foreground-900">{t("connectors.sim.credential")}</h3>
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-foreground-600">
                {t("connectors.sim.tokenLabel")}
              </label>
              <div className="flex items-center gap-2">
                <input
                  type={showToken ? "text" : "password"}
                  value={token}
                  onChange={(e) => setToken(e.target.value)}
                  placeholder="oc_live_…"
                  className={`${inputClass} font-mono`}
                  autoComplete="off"
                />
                <button
                  type="button"
                  onClick={() => setShowToken((v) => !v)}
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md border border-background-200 text-foreground-500 hover:bg-background-100"
                  aria-label={t("connectors.sim.toggleToken")}
                >
                  <i className={showToken ? "ri-eye-off-line" : "ri-eye-line"} />
                </button>
              </div>
            </div>
            <button
              type="button"
              onClick={handleIdentify}
              disabled={busy === "identify"}
              className="whitespace-nowrap rounded-md bg-primary-500 px-4 py-2 text-sm font-semibold text-background-50 hover:bg-primary-600 disabled:opacity-60"
            >
              {busy === "identify" ? t("connectors.sim.validating") : t("connectors.sim.identify")}
            </button>

            {identity && (
              <dl className="grid grid-cols-1 gap-2 rounded-md bg-background-100 p-3 text-xs sm:grid-cols-2">
                <div>
                  <dt className="text-foreground-400">{t("connectors.sim.connectorId")}</dt>
                  <dd className="truncate font-mono text-foreground-700">{identity.connectorId}</dd>
                </div>
                <div>
                  <dt className="text-foreground-400">{t("connectors.sim.organization")}</dt>
                  <dd className="truncate font-mono text-foreground-700">{identity.organizationId}</dd>
                </div>
              </dl>
            )}
          </div>
        </Card>

        {/* Heartbeat */}
        <Card>
          <div className="space-y-4 p-5">
            <div className="flex items-center gap-2">
              <i className="ri-heart-pulse-line text-foreground-500" />
              <h3 className="text-sm font-semibold text-foreground-900">{t("connectors.sim.heartbeat")}</h3>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-xs font-medium text-foreground-600">
                  {t("connectors.sim.version")}
                </label>
                <input value={version} onChange={(e) => setVersion(e.target.value)} className={inputClass} />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-foreground-600">
                  {t("connectors.sim.queue")}
                </label>
                <input
                  type="number"
                  value={queueDepth}
                  onChange={(e) => setQueueDepth(e.target.value)}
                  className={inputClass}
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-foreground-600">
                  {t("connectors.sim.disk")}
                </label>
                <input
                  type="number"
                  value={diskUsage}
                  onChange={(e) => setDiskUsage(e.target.value)}
                  className={inputClass}
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-foreground-600">
                  {t("connectors.sim.devices")}
                </label>
                <input
                  type="number"
                  value={devicesDetected}
                  onChange={(e) => setDevicesDetected(e.target.value)}
                  className={inputClass}
                />
              </div>
            </div>
            <button
              type="button"
              onClick={handleHeartbeat}
              disabled={busy === "heartbeat"}
              className="whitespace-nowrap rounded-md bg-primary-500 px-4 py-2 text-sm font-semibold text-background-50 hover:bg-primary-600 disabled:opacity-60"
            >
              {busy === "heartbeat" ? t("connectors.sim.sending") : t("connectors.sim.sendHeartbeat")}
            </button>
          </div>
        </Card>

        {/* Ingestão */}
        <Card>
          <div className="space-y-4 p-5">
            <div className="flex items-center gap-2">
              <i className="ri-download-cloud-2-line text-foreground-500" />
              <h3 className="text-sm font-semibold text-foreground-900">{t("connectors.sim.createTitle")}</h3>
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-foreground-600">
                {t("connectors.sim.idempotencyKey")}
              </label>
              <div className="flex items-center gap-2">
                <input
                  value={idempotencyKey}
                  onChange={(e) => setIdempotencyKey(e.target.value)}
                  className={`${inputClass} font-mono`}
                />
                <button
                  type="button"
                  onClick={() => setIdempotencyKey(newIdempotencyKey())}
                  className="whitespace-nowrap rounded-md border border-background-200 px-3 py-2 text-xs font-medium text-foreground-600 hover:bg-background-100"
                >
                  {t("connectors.sim.generate")}
                </button>
              </div>
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-medium text-foreground-600">
                  {t("connectors.sim.studyUid")}
                </label>
                <input
                  value={studyUid}
                  onChange={(e) => setStudyUid(e.target.value)}
                  className={inputClass}
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-foreground-600">
                  {t("connectors.sim.expected")}
                </label>
                <input
                  type="number"
                  value={expected}
                  onChange={(e) => setExpected(e.target.value)}
                  className={inputClass}
                />
              </div>
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-foreground-600">
                {t("connectors.sim.source")}
              </label>
              <select value={source} onChange={(e) => setSource(e.target.value)} className={inputClass}>
                <option value="dicom">dicom</option>
                <option value="upload">upload</option>
                <option value="manual">manual</option>
                <option value="api">api</option>
              </select>
            </div>
            <button
              type="button"
              onClick={handleCreateSession}
              disabled={busy === "create"}
              className="whitespace-nowrap rounded-md bg-primary-500 px-4 py-2 text-sm font-semibold text-background-50 hover:bg-primary-600 disabled:opacity-60"
            >
              {busy === "create" ? t("connectors.sim.creating") : t("connectors.sim.createBtn")}
            </button>
          </div>
        </Card>

        {/* Sessão */}
        <Card>
          <div className="space-y-4 p-5">
            <div className="flex items-center gap-2">
              <i className="ri-play-list-2-line text-foreground-500" />
              <h3 className="text-sm font-semibold text-foreground-900">{t("connectors.sim.queryTitle")}</h3>
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-foreground-600">
                {t("connectors.sim.sessionId")}
              </label>
              <input
                value={sessionIdInput}
                onChange={(e) => setSessionIdInput(e.target.value)}
                placeholder={t("connectors.sim.sessionIdPlaceholder")}
                className={`${inputClass} font-mono`}
              />
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={handleGetSession}
                disabled={busy === "get"}
                className="whitespace-nowrap rounded-md border border-background-200 px-3 py-2 text-xs font-medium text-foreground-700 hover:bg-background-100 disabled:opacity-60"
              >
                {busy === "get" ? t("connectors.sim.querying") : t("connectors.sim.query")}
              </button>
              <button
                type="button"
                onClick={handleCompleteSession}
                disabled={busy === "complete"}
                className="whitespace-nowrap rounded-md bg-primary-500 px-3 py-2 text-xs font-semibold text-background-50 hover:bg-primary-600 disabled:opacity-60"
              >
                {busy === "complete" ? t("connectors.sim.completing") : t("connectors.sim.complete")}
              </button>
            </div>

            {session && (
              <div className="rounded-md border border-background-200 p-3 text-xs">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge tone={ingestionStatusMeta(session.status).tone} dot>
                    {ingestionStatusMeta(session.status).label}
                  </Badge>
                  <span className="text-foreground-500">
                    {t("connectors.sim.instances", {
                      received: session.received_instances,
                      expected: session.expected_instances ?? "—",
                    })}
                  </span>
                </div>
                <p className="mt-1.5 text-[11px] text-foreground-400">
                  {t("connectors.sim.startedAt", { date: formatDateTimePtBr(session.started_at) })}
                </p>
              </div>
            )}
          </div>
        </Card>
      </div>

      {raw && (
        <Card>
          <div className="p-5">
            <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-semibold text-foreground-900">{t("connectors.sim.lastResponse")}</h3>
              {trace?.correlationId && (
                <span className="font-mono text-[11px] text-foreground-400">
                  {t("connectors.sim.correlation")} {trace.correlationId.slice(0, 18)}…
                </span>
              )}
            </div>
            <pre className="max-h-72 overflow-auto rounded-md bg-background-100 px-3 py-2 font-mono text-[11px] text-foreground-700">
              {raw}
            </pre>
          </div>
        </Card>
      )}
    </div>
  );
}