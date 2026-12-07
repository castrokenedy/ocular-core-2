import { useState } from "react";
import { useTranslation } from "react-i18next";
import { formatDateTimePtBr } from "@/lib/clinicalIds";

interface SignatureModalProps {
  patient: string;
  reportId: string;
  physician: string;
  crm: string;
  onCancel: () => void;
  onConfirm: () => void;
}

export default function SignatureModal({ patient, reportId, physician, crm, onCancel, onConfirm }: SignatureModalProps) {
  const { t } = useTranslation();
  const [confirmPin, setConfirmPin] = useState("");
  const [error, setError] = useState("");

  const formatted = formatDateTimePtBr(new Date().toISOString());

  function handleConfirm() {
    if (confirmPin.trim().length < 4) {
      setError(t("reports.editor.modal.pin.error"));
      return;
    }
    setError("");
    onConfirm();
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-foreground-950/40" onClick={onCancel} />
      <div className="relative w-full max-w-md rounded-lg border border-background-200 bg-background-50">
        <div className="flex items-center justify-between border-b border-background-200 px-5 py-4">
          <div>
            <h3 className="text-base font-bold text-foreground-950">{t("reports.editor.modal.title")}</h3>
            <p className="text-xs text-foreground-500">{t("reports.editor.modal.subtitle")}</p>
          </div>
          <button
            type="button"
            onClick={onCancel}
            className="flex h-8 w-8 items-center justify-center rounded-md text-foreground-500 hover:bg-background-100"
            aria-label={t("common.close")}
          >
            <i className="ri-close-line text-lg" />
          </button>
        </div>

        <div className="space-y-4 p-5">
          <div className="space-y-2 rounded-md border border-background-200 bg-background-50 p-3">
            {[
              { label: t("reports.editor.modal.label.report"), value: reportId },
              { label: t("reports.editor.modal.label.patient"), value: patient },
              { label: t("reports.editor.modal.label.physician"), value: physician },
              { label: t("reports.editor.modal.label.crm"), value: crm },
              { label: t("reports.editor.modal.label.certificate"), value: "e-CPF · ICP-Brasil (AC SERPRO RFB v5)" },
              { label: t("reports.editor.modal.label.datetime"), value: formatted },
            ].map((r) => (
              <div key={r.label} className="flex items-start justify-between gap-4 text-sm">
                <span className="shrink-0 text-foreground-500">{r.label}</span>
                <span className="text-right font-medium text-foreground-900">{r.value}</span>
              </div>
            ))}
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-foreground-600">{t("reports.editor.modal.pin.label")}</label>
            <input
              type="password"
              value={confirmPin}
              onChange={(e) => setConfirmPin(e.target.value)}
              maxLength={6}
              inputMode="numeric"
              placeholder="••••"
              className="w-full rounded-md border border-background-200 bg-background-50 px-3 py-2 text-sm text-foreground-900 focus:border-primary-400 focus:outline-none"
            />
            {error && <p className="mt-1.5 text-xs text-rose-600">{error}</p>}
          </div>

          <p className="text-xs leading-relaxed text-foreground-500">{t("reports.editor.modal.legal")}</p>
        </div>

        <div className="flex items-center justify-end gap-2 border-t border-background-200 px-5 py-4">
          <button
            type="button"
            onClick={onCancel}
            className="whitespace-nowrap rounded-md border border-background-200 px-4 py-2 text-sm font-medium text-foreground-700 hover:bg-background-100"
          >
            {t("common.cancel")}
          </button>
          <button
            type="button"
            onClick={handleConfirm}
            className="whitespace-nowrap rounded-md bg-primary-500 px-4 py-2 text-sm font-semibold text-background-50 hover:bg-primary-600"
          >
            <i className="ri-pen-nib-line mr-1.5" /> {t("reports.editor.modal.confirm")}
          </button>
        </div>
      </div>
    </div>
  );
}