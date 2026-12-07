import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { specialists } from "@/mocks/secondOpinions";

export type ConsentState = "unknown" | "obtained" | "pending";

export interface SecondOpinionFormState {
  specialty: string;
  specialistId: string;
  priority: "routine" | "urgent";
  reason: string;
  history: string;
  question: string;
  consent: ConsentState;
}

export const EMPTY_FORM: SecondOpinionFormState = {
  specialty: "",
  specialistId: "",
  priority: "routine",
  reason: "",
  history: "",
  question: "",
  consent: "unknown",
};

export interface RequestFieldErrors {
  specialist?: boolean;
  reason?: boolean;
  question?: boolean;
  consent?: boolean;
}

interface Props {
  form: SecondOpinionFormState;
  onChange: (patch: Partial<SecondOpinionFormState>) => void;
  errors?: RequestFieldErrors;
}

const MAX = 500;

/** Coluna direita — dados da solicitação, especialista e consentimento. */
export default function RequestDetailsPanel({ form, onChange, errors = {} }: Props) {
  const { t } = useTranslation();

  const specialties = useMemo(
    () => Array.from(new Set(specialists.map((s) => s.specialty))),
    []
  );
  const filtered = useMemo(
    () => (form.specialty ? specialists.filter((s) => s.specialty === form.specialty) : specialists),
    [form.specialty]
  );

  const ring = (invalid?: boolean) => (invalid ? "border-rose-400 ring-1 ring-rose-200" : "border-background-200");

  return (
    <div className="space-y-4">
      {/* Especialidade + Especialista */}
      <section className={`rounded-lg border bg-background-50 p-4 ${ring(errors.specialist)}`}>
        <h2 className="mb-3 text-xs font-bold uppercase tracking-wide text-foreground-700">
          {t("secondOpinion.workspace.requestDetails")}
        </h2>

        <label className="mb-1 block text-[11px] font-semibold text-foreground-600">
          {t("secondOpinion.workspace.specialty")}
        </label>
        <select
          value={form.specialty}
          onChange={(e) => onChange({ specialty: e.target.value, specialistId: "" })}
          className="w-full rounded-md border border-background-200 bg-background-50 px-3 py-2 text-sm text-foreground-900 focus:border-primary-400 focus:outline-none"
        >
          <option value="">{t("secondOpinion.workspace.allSpecialties")}</option>
          {specialties.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>

        <label className="mb-1.5 mt-4 block text-[11px] font-semibold text-foreground-600">
          {t("secondOpinion.workspace.specialist")}
        </label>
        <div className="space-y-2">
          {filtered.map((sp) => {
            const active = form.specialistId === sp.id;
            return (
              <button
                key={sp.id}
                type="button"
                onClick={() => onChange({ specialistId: sp.id })}
                className={`flex w-full cursor-pointer items-center gap-3 rounded-md border p-2.5 text-left transition-colors ${
                  active ? "border-primary-400 bg-primary-50/60" : "border-background-200 hover:bg-background-100"
                }`}
              >
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary-100 text-xs font-bold text-primary-700">
                  {sp.name.replace("Dr. ", "").replace("Dra. ", "").split(" ").map((n) => n[0]).slice(0, 2).join("")}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-xs font-semibold text-foreground-900">{sp.name}</span>
                  <span className="block truncate text-[11px] text-foreground-500">{sp.specialty}</span>
                  <span className="mt-0.5 flex items-center gap-2 text-[10px] text-foreground-400">
                    <span className="flex items-center gap-1 truncate">
                      <i className="ri-building-2-line" aria-hidden="true" />
                      {sp.institution}
                    </span>
                    <span className="flex shrink-0 items-center gap-1">
                      <i className="ri-time-line" aria-hidden="true" />
                      {sp.avgResponseTime}
                    </span>
                  </span>
                </span>
                <i className={`${active ? "ri-radio-button-line text-primary-600" : "ri-checkbox-blank-circle-line text-foreground-300"} shrink-0 text-base`} aria-hidden="true" />
              </button>
            );
          })}
        </div>
        {errors.specialist && (
          <p className="mt-2 flex items-center gap-1 text-[11px] font-medium text-rose-600">
            <i className="ri-error-warning-line" aria-hidden="true" />
            {t("secondOpinion.workspace.validation.specialist")}
          </p>
        )}

        {/* Prioridade */}
        <label className="mb-1.5 mt-4 block text-[11px] font-semibold text-foreground-600">
          {t("secondOpinion.workspace.priority")}
        </label>
        <div className="flex items-center gap-1 rounded-md border border-background-200 p-1">
          {(["routine", "urgent"] as const).map((p) => (
            <button
              key={p}
              type="button"
              onClick={() => onChange({ priority: p })}
              className={`flex flex-1 cursor-pointer items-center justify-center gap-1.5 whitespace-nowrap rounded-md px-3 py-1.5 text-xs font-semibold transition-colors ${
                form.priority === p
                  ? p === "urgent"
                    ? "bg-accent-500 text-background-50"
                    : "bg-primary-500 text-background-50"
                  : "text-foreground-500 hover:bg-background-100"
              }`}
            >
              <i className={p === "urgent" ? "ri-flashlight-line" : "ri-calendar-check-line"} aria-hidden="true" />
              {t(`secondOpinion.workspace.priority.${p}`)}
            </button>
          ))}
        </div>
      </section>

      {/* Texto clínico */}
      <section className="rounded-lg border border-background-200 bg-background-50 p-4">
        <Field
          label={t("secondOpinion.workspace.reason")}
          value={form.reason}
          onChange={(v) => onChange({ reason: v })}
          placeholder={t("secondOpinion.workspace.reasonPlaceholder")}
          invalid={errors.reason}
          errorText={t("secondOpinion.workspace.validation.reason")}
        />
        <div className="mt-3.5">
          <Field
            label={t("secondOpinion.workspace.history")}
            value={form.history}
            onChange={(v) => onChange({ history: v })}
            placeholder={t("secondOpinion.workspace.historyPlaceholder")}
          />
        </div>
        <div className="mt-3.5">
          <Field
            label={t("secondOpinion.workspace.clinicalQuestion")}
            value={form.question}
            onChange={(v) => onChange({ question: v })}
            placeholder={t("secondOpinion.workspace.clinicalQuestionPlaceholder")}
            invalid={errors.question}
            errorText={t("secondOpinion.workspace.validation.question")}
          />
        </div>
      </section>

      {/* Consentimento */}
      <section className={`rounded-lg border bg-background-50 p-4 ${ring(errors.consent)}`}>
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-xs font-bold uppercase tracking-wide text-foreground-700">
            {t("secondOpinion.workspace.consent.title")}
          </h3>
          <span
            className={`flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold ${
              form.consent === "obtained"
                ? "bg-primary-100 text-primary-800"
                : form.consent === "pending"
                  ? "bg-amber-100 text-amber-800"
                  : "bg-background-100 text-foreground-500"
            }`}
          >
            <i className={form.consent === "obtained" ? "ri-shield-check-line" : "ri-shield-line"} aria-hidden="true" />
            {form.consent === "obtained"
              ? t("secondOpinion.workspace.consent.obtained")
              : form.consent === "pending"
                ? t("secondOpinion.workspace.consent.pending")
                : t("secondOpinion.workspace.consent.unknown")}
          </span>
        </div>

        <div className="mt-3 flex items-center gap-1 rounded-md border border-background-200 p-1">
          {(["obtained", "pending"] as const).map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => onChange({ consent: c })}
              className={`flex flex-1 cursor-pointer items-center justify-center gap-1.5 whitespace-nowrap rounded-md px-3 py-1.5 text-xs font-semibold transition-colors ${
                form.consent === c
                  ? c === "obtained"
                    ? "bg-primary-500 text-background-50"
                    : "bg-accent-500 text-background-50"
                  : "text-foreground-500 hover:bg-background-100"
              }`}
            >
              <i className={c === "obtained" ? "ri-shield-check-line" : "ri-time-line"} aria-hidden="true" />
              {c === "obtained"
                ? t("secondOpinion.workspace.consent.obtained")
                : t("secondOpinion.workspace.consent.pending")}
            </button>
          ))}
        </div>

        <p className="mt-2 text-[10px] text-foreground-400">{t("secondOpinion.workspace.consent.note")}</p>
        {errors.consent && (
          <p className="mt-2 flex items-center gap-1 text-[11px] font-medium text-rose-600">
            <i className="ri-error-warning-line" aria-hidden="true" />
            {t("secondOpinion.workspace.validation.consent")}
          </p>
        )}
      </section>
    </div>
  );
}

function Field({
  label,
  value,
  onChange,
  placeholder,
  invalid,
  errorText,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  placeholder: string;
  invalid?: boolean;
  errorText?: string;
}) {
  return (
    <div>
      <label className="mb-1 block text-[11px] font-semibold text-foreground-600">{label}</label>
      <textarea
        value={value}
        onChange={(e) => onChange(e.target.value.slice(0, MAX))}
        rows={3}
        maxLength={MAX}
        placeholder={placeholder}
        className={`w-full resize-none rounded-md border bg-background-50 p-2.5 text-sm leading-relaxed text-foreground-900 placeholder:text-foreground-400 focus:outline-none ${
          invalid ? "border-rose-400 ring-1 ring-rose-200 focus:border-rose-400" : "border-background-200 focus:border-primary-400"
        }`}
      />
      <div className="flex items-center justify-between">
        {invalid && errorText ? (
          <p className="mt-0.5 flex items-center gap-1 text-[11px] font-medium text-rose-600">
            <i className="ri-error-warning-line" aria-hidden="true" />
            {errorText}
          </p>
        ) : (
          <span />
        )}
        <p className="mt-0.5 text-right text-[10px] text-foreground-400">
          {value.length}/{MAX}
        </p>
      </div>
    </div>
  );
}