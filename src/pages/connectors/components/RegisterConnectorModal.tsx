import { useState, type FormEvent } from "react";
import { useTranslation } from "react-i18next";
import Modal from "./Modal";
import { registerConnector } from "@/services/connectors.service";
import { toUserMessage } from "@/lib/errors";

interface RegisterConnectorModalProps {
  open: boolean;
  onClose: () => void;
  onRegistered: () => void;
}

const inputClass =
  "w-full rounded-md border border-background-200 bg-background-50 px-3 py-2 text-sm text-foreground-900 placeholder:text-foreground-400 focus:border-primary-400 focus:outline-none";

export default function RegisterConnectorModal({
  open,
  onClose,
  onRegistered,
}: RegisterConnectorModalProps) {
  const { t } = useTranslation();
  const [name, setName] = useState("");
  const [siteId, setSiteId] = useState("");
  const [unitName, setUnitName] = useState("");
  const [version, setVersion] = useState("1.0.0");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  function reset() {
    setName("");
    setSiteId("");
    setUnitName("");
    setVersion("1.0.0");
    setError(null);
    setToken(null);
    setCopied(false);
  }

  function close() {
    reset();
    onClose();
  }

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (!name.trim()) {
      setError(t("connectors.reg.nameRequired"));
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const { issued } = await registerConnector({ name, siteId, unitName, version });
      setToken(issued.token);
      onRegistered();
    } catch (err) {
      setError(toUserMessage(err, t("connectors.reg.registerError")));
    } finally {
      setBusy(false);
    }
  }

  async function copyToken() {
    if (!token) return;
    try {
      await navigator.clipboard.writeText(token);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  }

  return (
    <Modal
      open={open}
      onClose={close}
      title={token ? t("connectors.reg.issuedTitle") : t("connectors.reg.formTitle")}
      subtitle={token ? t("connectors.reg.issuedSubtitle") : t("connectors.reg.formSubtitle")}
    >
      {token ? (
        <div className="space-y-4">
          <div className="rounded-md border border-background-200 bg-background-100 p-3">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-foreground-400">
              {t("connectors.reg.tokenLabel")}
            </p>
            <div className="mt-2 flex items-center gap-2">
              <code className="min-w-0 flex-1 truncate rounded bg-background-50 px-3 py-2 font-mono text-xs text-foreground-800">
                {token}
              </code>
              <button
                type="button"
                onClick={copyToken}
                className="whitespace-nowrap rounded-md border border-background-200 bg-background-50 px-3 py-2 text-xs font-semibold text-foreground-700 hover:bg-background-100"
              >
                {copied ? t("connectors.reg.copied") : t("connectors.reg.copy")}
              </button>
            </div>
          </div>
          <p className="text-xs leading-relaxed text-foreground-500">{t("connectors.reg.issuedNote")}</p>
          <div className="flex justify-end">
            <button
              type="button"
              onClick={close}
              className="whitespace-nowrap rounded-md bg-primary-500 px-4 py-2 text-sm font-semibold text-background-50 hover:bg-primary-600"
            >
              {t("connectors.reg.finish")}
            </button>
          </div>
        </div>
      ) : (
        <form onSubmit={submit} className="space-y-4">
          <div>
            <label className="mb-1 block text-xs font-medium text-foreground-600">
              {t("connectors.reg.name")}
            </label>
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder={t("connectors.reg.namePlaceholder")}
              className={inputClass}
            />
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-medium text-foreground-600">
                {t("connectors.reg.siteId")}
              </label>
              <input
                value={siteId}
                onChange={(e) => setSiteId(e.target.value)}
                placeholder="site-sul"
                className={inputClass}
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-foreground-600">
                {t("connectors.reg.unit")}
              </label>
              <input
                value={unitName}
                onChange={(e) => setUnitName(e.target.value)}
                placeholder={t("connectors.reg.unitPlaceholder")}
                className={inputClass}
              />
            </div>
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-foreground-600">
              {t("connectors.reg.version")}
            </label>
            <input value={version} onChange={(e) => setVersion(e.target.value)} className={inputClass} />
          </div>

          {error && <p className="text-sm text-rose-600">{error}</p>}

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={close}
              className="whitespace-nowrap rounded-md border border-background-200 bg-background-50 px-4 py-2 text-sm font-medium text-foreground-700 hover:bg-background-100"
            >
              {t("common.cancel")}
            </button>
            <button
              type="submit"
              disabled={busy}
              className="whitespace-nowrap rounded-md bg-primary-500 px-4 py-2 text-sm font-semibold text-background-50 hover:bg-primary-600 disabled:opacity-60"
            >
              {busy ? t("connectors.reg.registering") : t("connectors.reg.submit")}
            </button>
          </div>
        </form>
      )}
    </Modal>
  );
}