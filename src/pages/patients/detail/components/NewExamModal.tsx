import { useState } from "react";
import type { FormEvent } from "react";
import { useTranslation } from "react-i18next";
import { createExam } from "@/services/exams.service";
import { toUserMessage } from "@/lib/errors";
import { EXAM_TYPES, MODALITIES, EYES } from "@/lib/clinicalStatus";
import type { Eye } from "@/types/clinical";

interface NewExamModalProps {
  open: boolean;
  patientId: string;
  patientName: string;
  onClose: () => void;
  onCreated: () => void;
}

const EXAM_TYPE_LABEL: Record<string, string> = {
  OCT: "examType.OCT",
  Retinografia: "examType.Retinografia",
  "Campo Visual": "examType.CampoVisual",
  Angiografia: "examType.Angiografia",
  Biometria: "examType.Biometria",
  Topografia: "examType.Topografia",
  Paquimetria: "examType.Paquimetria",
  Outro: "examType.Outro",
};

function nowLocalInput(): string {
  const d = new Date();
  const local = new Date(d.getTime() - d.getTimezoneOffset() * 60000);
  return local.toISOString().slice(0, 16);
}

export default function NewExamModal({
  open,
  patientId,
  patientName,
  onClose,
  onCreated,
}: NewExamModalProps) {
  const { t } = useTranslation();
  const [type, setType] = useState<string>("OCT");
  const [modality, setModality] = useState<string>("OCT");
  const [eye, setEye] = useState<Eye>("OD");
  const [performedAt, setPerformedAt] = useState(nowLocalInput());
  const [device, setDevice] = useState("");
  const [observations, setObservations] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!open) return null;

  const label = (value: string) => t(EXAM_TYPE_LABEL[value] ?? value);

  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);
    setSaving(true);
    try {
      await createExam({
        patientId,
        type,
        modality,
        eye,
        performedAt: new Date(performedAt).toISOString(),
        device: device || null,
        observations: observations || null,
        source: "manual",
      });
      onCreated();
      onClose();
    } catch (err) {
      setError(toUserMessage(err, t("patient.newExam.error")));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
      <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-lg border border-background-200 bg-background-50 p-6">
        <div className="mb-5 flex items-start justify-between">
          <div>
            <h2 className="text-lg font-bold text-foreground-950">{t("patient.newExam.title")}</h2>
            <p className="mt-1 text-sm text-foreground-500">{t("patient.newExam.for", { name: patientName })}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-8 w-8 items-center justify-center rounded-md text-foreground-500 hover:bg-background-100"
            aria-label={t("common.close")}
          >
            <i className="ri-close-line text-lg" aria-hidden="true" />
          </button>
        </div>

        <form onSubmit={submit} className="space-y-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-sm font-medium text-foreground-700">{t("patient.newExam.examType")}</label>
              <select
                value={type}
                onChange={(e) => {
                  setType(e.target.value);
                  if ((MODALITIES as readonly string[]).includes(e.target.value)) {
                    setModality(e.target.value);
                  }
                }}
                className="w-full rounded-md border border-background-200 bg-background-50 px-3 py-2 text-sm text-foreground-900 focus:border-primary-400 focus:outline-none"
              >
                {EXAM_TYPES.map((tp) => (
                  <option key={tp} value={tp}>{label(tp)}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium text-foreground-700">{t("patient.newExam.modality")}</label>
              <select
                value={modality}
                onChange={(e) => setModality(e.target.value)}
                className="w-full rounded-md border border-background-200 bg-background-50 px-3 py-2 text-sm text-foreground-900 focus:border-primary-400 focus:outline-none"
              >
                {MODALITIES.map((m) => (
                  <option key={m} value={m}>{label(m)}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-sm font-medium text-foreground-700">{t("patient.newExam.eye")}</label>
              <div className="flex items-center gap-1 rounded-full border border-background-200 bg-background-50 p-1">
                {EYES.map((e) => (
                  <button
                    key={e}
                    type="button"
                    onClick={() => setEye(e)}
                    className={`flex-1 whitespace-nowrap rounded-full px-3 py-1.5 text-xs font-semibold transition-colors ${
                      eye === e ? "bg-primary-500 text-background-50" : "text-foreground-600 hover:bg-background-100"
                    }`}
                  >
                    {e}
                  </button>
                ))}
              </div>
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium text-foreground-700">{t("patient.newExam.dateTime")}</label>
              <input
                type="datetime-local"
                value={performedAt}
                onChange={(e) => setPerformedAt(e.target.value)}
                className="w-full rounded-md border border-background-200 bg-background-50 px-3 py-2 text-sm text-foreground-900 focus:border-primary-400 focus:outline-none"
                required
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-sm font-medium text-foreground-700">{t("patient.newExam.device")}</label>
            <input
              type="text"
              value={device}
              onChange={(e) => setDevice(e.target.value)}
              placeholder={t("patient.newExam.devicePlaceholder")}
              className="w-full rounded-md border border-background-200 bg-background-50 px-3 py-2 text-sm text-foreground-900 placeholder:text-foreground-400 focus:border-primary-400 focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1 block text-sm font-medium text-foreground-700">{t("patient.newExam.observations")}</label>
            <textarea
              value={observations}
              onChange={(e) => setObservations(e.target.value)}
              rows={2}
              maxLength={500}
              className="w-full resize-none rounded-md border border-background-200 bg-background-50 px-3 py-2 text-sm text-foreground-900 focus:border-primary-400 focus:outline-none"
            />
          </div>

          {error && <p className="rounded-md bg-rose-100 px-3 py-2 text-sm text-rose-700">{error}</p>}

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              disabled={saving}
              className="whitespace-nowrap rounded-md border border-background-200 px-4 py-2 text-sm font-medium text-foreground-600 hover:bg-background-100 disabled:opacity-50"
            >
              {t("common.cancel")}
            </button>
            <button
              type="submit"
              disabled={saving}
              className="whitespace-nowrap rounded-md bg-primary-500 px-4 py-2 text-sm font-semibold text-background-50 hover:bg-primary-600 disabled:opacity-60"
            >
              {saving ? t("patient.newExam.creating") : t("patient.newExam.create")}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}