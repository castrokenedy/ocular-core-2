import { useState } from "react";
import { useTranslation } from "react-i18next";
import Modal from "./Modal";
import Badge from "@/components/base/Badge";
import { useConnectorCredentials } from "@/hooks/useConnectors";
import { issueCredential, revokeCredential } from "@/services/connectors.service";
import { credentialStatusMeta } from "@/lib/connectorStatus";
import { formatDateTimePtBr } from "@/lib/clinicalIds";
import { toUserMessage } from "@/lib/errors";
import type { Connector } from "@/types/connector";

interface CredentialsModalProps {
  connector: Connector | null;
  onClose: () => void;
  onChanged: () => void;
}

export default function CredentialsModal({ connector, onClose, onChanged }: CredentialsModalProps) {
  const { t } = useTranslation();
  const { data, loading, error, reload } = useConnectorCredentials(connector?.id ?? null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [newToken, setNewToken] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  const credentials = data ?? [];

  async function handleIssue() {
    if (!connector) return;
    setBusyId("new");
    setMessage(null);
    try {
      const issued = await issueCredential(connector.id);
      setNewToken(issued.token);
      reload();
      onChanged();
    } catch (err) {
      setMessage(toUserMessage(err, t("connectors.cred.issueError")));
    } finally {
      setBusyId(null);
    }
  }

  async function handleRevoke(id: string) {
    setBusyId(id);
    setMessage(null);
    try {
      await revokeCredential(id);
      reload();
      onChanged();
    } catch (err) {
      setMessage(toUserMessage(err, t("connectors.cred.revokeError")));
    } finally {
      setBusyId(null);
    }
  }

  return (
    <Modal
      open={Boolean(connector)}
      onClose={onClose}
      title={t("connectors.cred.title", { name: connector?.name ?? "" })}
      subtitle={t("connectors.cred.subtitle")}
      maxWidth="max-w-xl"
    >
      <div className="space-y-4">
        {newToken && (
          <div className="rounded-md border border-accent-200 bg-accent-50 p-3">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-accent-700">
              {t("connectors.cred.newToken")}
            </p>
            <code className="mt-1 block truncate font-mono text-xs text-accent-900">{newToken}</code>
          </div>
        )}

        {message && <p className="text-sm text-rose-600">{message}</p>}

        {loading ? (
          <div className="space-y-2">
            {Array.from({ length: 2 }).map((_, i) => (
              <div key={i} className="h-14 animate-pulse rounded-md bg-background-100" />
            ))}
          </div>
        ) : error ? (
          <div className="flex items-center justify-between rounded-md border border-background-200 px-4 py-3">
            <p className="text-sm text-foreground-600">{error}</p>
            <button
              type="button"
              onClick={reload}
              className="whitespace-nowrap rounded-md bg-primary-500 px-3 py-1.5 text-xs font-semibold text-background-50 hover:bg-primary-600"
            >
              {t("common.tryAgain")}
            </button>
          </div>
        ) : credentials.length === 0 ? (
          <p className="rounded-md border border-dashed border-background-300 px-4 py-6 text-center text-sm text-foreground-500">
            {t("connectors.cred.empty")}
          </p>
        ) : (
          <ul className="divide-y divide-background-200 rounded-md border border-background-200">
            {credentials.map((c) => {
              const meta = credentialStatusMeta(c.status);
              return (
                <li key={c.id} className="flex flex-wrap items-center gap-3 px-4 py-3">
                  <span className="flex h-9 w-9 items-center justify-center rounded-md bg-background-100 text-foreground-500">
                    <i className="ri-key-2-line" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <code className="font-mono text-xs text-foreground-800">
                        {c.token_prefix ?? "oct_"}…
                      </code>
                      <Badge tone={meta.tone} dot>
                        {meta.label}
                      </Badge>
                      {c.scope && <Badge tone="secondary">{c.scope}</Badge>}
                    </div>
                    <p className="mt-0.5 text-[11px] text-foreground-400">
                      {t("connectors.cred.issued", { date: formatDateTimePtBr(c.created_at) })}
                      {c.revoked_at
                        ? ` · ${t("connectors.cred.revokedAt", { date: formatDateTimePtBr(c.revoked_at) })}`
                        : ""}
                    </p>
                  </div>
                  {c.status === "active" && (
                    <button
                      type="button"
                      onClick={() => handleRevoke(c.id)}
                      disabled={busyId === c.id}
                      className="whitespace-nowrap rounded-md border border-background-200 px-3 py-1.5 text-xs font-semibold text-rose-600 hover:bg-rose-50 disabled:opacity-60"
                    >
                      {busyId === c.id ? t("connectors.cred.revoking") : t("connectors.action.revoke")}
                    </button>
                  )}
                </li>
              );
            })}
          </ul>
        )}

        <div className="flex justify-between gap-2">
          <button
            type="button"
            onClick={handleIssue}
            disabled={busyId === "new" || !connector}
            className="whitespace-nowrap rounded-md bg-primary-500 px-4 py-2 text-sm font-semibold text-background-50 hover:bg-primary-600 disabled:opacity-60"
          >
            <i className="ri-add-line mr-1.5" />
            {busyId === "new" ? t("connectors.cred.issuing") : t("connectors.cred.issue")}
          </button>
          <button
            type="button"
            onClick={onClose}
            className="whitespace-nowrap rounded-md border border-background-200 bg-background-50 px-4 py-2 text-sm font-medium text-foreground-700 hover:bg-background-100"
          >
            {t("common.close")}
          </button>
        </div>
      </div>
    </Modal>
  );
}