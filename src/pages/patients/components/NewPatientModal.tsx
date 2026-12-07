import { useState } from "react";
import type { FormEvent } from "react";
import { useTranslation } from "react-i18next";
import { createPatient } from "@/services/patients.service";
import { toUserMessage } from "@/lib/errors";
import type { Patient } from "@/types/clinical";

interface NewPatientModalProps {
  open: boolean;
  onClose: () => void;
  onCreated: (patient: Patient) => void;
  onOpenPatient: (id: string) => void;
}

const STATUS_OPTIONS: { value: "Novo" | "Ativo" | "Retorno"; labelKey: string }[] = [
  { value: "Novo", labelKey: "status.new" },
  { value: "Ativo", labelKey: "status.active" },
  { value: "Retorno", labelKey: "status.return" },
];

export default function NewPatientModal({
  open,
  onClose,
  onCreated,
  onOpenPatient,
}: NewPatientModalProps) {
  const { t } = useTranslation();
  const [name, setName] = useState("");
  const [dob, setDob] = useState("");
  const [sex, setSex] = useState<"F" | "M">("F");
  const [status, setStatus] = useState<"Novo" | "Ativo" | "Retorno">("Novo");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [notes, setNotes] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!open) return null;

  const reset = () => {
    setName("");
    setDob("");
    setSex("F");
    setStatus("Novo");
    setEmail("");
    setPhone("");
    setNotes("");
    setError(null);
  };

  const persist = async (openAfter: boolean) => {
    setError(null);
    if (!name.trim()) {
      setError(t("patient.new.required"));
      return;
    }
    setSaving(true);
    try {
      const patient = await createPatient({
        name: name.trim(),
        dob: dob || null,
        sex,
        status,
        email: email || null,
        phone: phone || null,
        notes: notes || null,
      });
      reset();
      onClose();
      if (openAfter) onOpenPatient(patient.id);
      else onCreated(patient);
    } catch (err) {
      setError(toUserMessage(err, t("patient.new.error")));
    } finally {
      setSaving(false);
    }
  };

  const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    void persist(false);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
      <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-lg border border-background-200 bg-background-50 p-6">
        <div className="mb-5 flex items-start justify-between">
          <div>
            <h2 className="text-lg font-bold text-foreground-950">{t("patient.new.title")}</h2>
            <p className="mt-1 text-sm text-foreground-500">{t("patient.new.subtitle")}</p>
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

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="mb-1 block text-sm font-medium text-foreground-700">{t("patient.clinical.name")}</label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder={t("patient.new.namePlaceholder")}
              className="w-full rounded-md border border-background-200 bg-background-50 px-3 py-2 text-sm text-foreground-900 placeholder:text-foreground-400 focus:border-primary-400 focus:outline-none"
              required
            />
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-sm font-medium text-foreground-700">{t("patient.clinical.dob")}</label>
              <input
                type="date"
                value={dob}
                onChange={(e) => setDob(e.target.value)}
                className="w-full rounded-md border border-background-200 bg-background-50 px-3 py-2 text-sm text-foreground-900 focus:border-primary-400 focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium text-foreground-700">{t("patient.clinical.sex")}</label>
              <select
                value={sex}
                onChange={(e) => setSex(e.target.value as "F" | "M")}
                className="w-full rounded-md border border-background-200 bg-background-50 px-3 py-2 text-sm text-foreground-900 focus:border-primary-400 focus:outline-none"
              >
                <option value="F">{t("patient.meta.sex.female")}</option>
                <option value="M">{t("patient.meta.sex.male")}</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-sm font-medium text-foreground-700">{t("patient.clinical.email")}</label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full rounded-md border border-background-200 bg-background-50 px-3 py-2 text-sm text-foreground-900 focus:border-primary-400 focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium text-foreground-700">{t("patient.new.phone")}</label>
              <input
                type="text"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="w-full rounded-md border border-background-200 bg-background-50 px-3 py-2 text-sm text-foreground-900 focus:border-primary-400 focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-sm font-medium text-foreground-700">{t("patients.table.status")}</label>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value as "Novo" | "Ativo" | "Retorno")}
              className="w-full rounded-md border border-background-200 bg-background-50 px-3 py-2 text-sm text-foreground-900 focus:border-primary-400 focus:outline-none"
            >
              {STATUS_OPTIONS.map((s) => (
                <option key={s.value} value={s.value}>{t(s.labelKey)}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1 block text-sm font-medium text-foreground-700">{t("patient.newExam.observations")}</label>
            <textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              rows={2}
              maxLength={500}
              className="w-full resize-none rounded-md border border-background-200 bg-background-50 px-3 py-2 text-sm text-foreground-900 focus:border-primary-400 focus:outline-none"
            />
          </div>

          {error && (
            <p className="rounded-md bg-rose-100 px-3 py-2 text-sm text-rose-700">{error}</p>
          )}

          <div className="flex flex-col justify-end gap-2 pt-2 sm:flex-row">
            <button
              type="button"
              onClick={onClose}
              disabled={saving}
              className="whitespace-nowrap rounded-md border border-background-200 px-4 py-2 text-sm font-medium text-foreground-600 hover:bg-background-100 disabled:opacity-50"
            >
              {t("common.cancel")}
            </button>
            <button
              type="button"
              disabled={saving}
              onClick={() => void persist(true)}
              className="whitespace-nowrap rounded-md border border-background-300 px-4 py-2 text-sm font-semibold text-foreground-700 hover:bg-background-100 disabled:opacity-60"
            >
              {saving ? t("patient.new.saving") : t("patient.new.saveAndOpen")}
            </button>
            <button
              type="submit"
              disabled={saving}
              className="whitespace-nowrap rounded-md bg-primary-500 px-4 py-2 text-sm font-semibold text-background-50 hover:bg-primary-600 disabled:opacity-60"
            >
              {saving ? t("patient.new.saving") : t("common.save")}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}