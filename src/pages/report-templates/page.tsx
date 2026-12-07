import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import PageHeader from "@/components/feature/PageHeader";
import Card from "@/components/base/Card";
import Badge from "@/components/base/Badge";
import {
  reportTemplates,
  examOptions,
  diagnosisOptions,
  type ReportTemplate,
} from "@/mocks/reportTemplates";

interface TemplateForm {
  exam: string;
  diagnosis: string;
  findings: string;
  impression: string;
  conduct: string;
  active: boolean;
}

const emptyForm: TemplateForm = {
  exam: examOptions[0],
  diagnosis: "",
  findings: "",
  impression: "",
  conduct: "",
  active: true,
};

export default function ReportTemplates() {
  const { t } = useTranslation();
  const [examFilter, setExamFilter] = useState("Todos");
  const [diagnosisFilter, setDiagnosisFilter] = useState("Todos");
  const [query, setQuery] = useState("");

  const [editing, setEditing] = useState<ReportTemplate | null>(null);
  const [creating, setCreating] = useState(false);
  const [form, setForm] = useState<TemplateForm>(emptyForm);
  const [saved, setSaved] = useState(false);

  const filtered = useMemo(
    () =>
      reportTemplates.filter(
        (tpl) =>
          (examFilter === "Todos" || tpl.exam === examFilter) &&
          (diagnosisFilter === "Todos" || tpl.diagnosis === diagnosisFilter) &&
          (!query ||
            tpl.diagnosis.toLowerCase().includes(query.toLowerCase()) ||
            tpl.findings.toLowerCase().includes(query.toLowerCase()))
      ),
    [examFilter, diagnosisFilter, query]
  );

  function openEdit(tpl: ReportTemplate) {
    setEditing(tpl);
    setCreating(false);
    setSaved(false);
    setForm({
      exam: tpl.exam,
      diagnosis: tpl.diagnosis,
      findings: tpl.findings,
      impression: tpl.impression,
      conduct: tpl.conduct,
      active: tpl.active,
    });
  }

  function openCreate() {
    setEditing(null);
    setCreating(true);
    setSaved(false);
    setForm(emptyForm);
  }

  function closePanel() {
    setEditing(null);
    setCreating(false);
  }

  function handleSave() {
    setSaved(true);
    setTimeout(() => {
      closePanel();
      setSaved(false);
    }, 1200);
  }

  const panelOpen = editing !== null || creating;

  return (
    <div className="mx-auto max-w-[1400px]">
      <PageHeader
        crumbs={[{ label: t("reportTemplates.crumb.admin") }, { label: t("reportTemplates.crumb.breadcrumb") }]}
        title={t("reportTemplates.title")}
        subtitle={t("reportTemplates.subtitle")}
        actions={
          <button
            type="button"
            onClick={openCreate}
            className="whitespace-nowrap rounded-md bg-primary-500 px-4 py-2 text-sm font-semibold text-background-50 hover:bg-primary-600"
          >
            <i className="ri-add-line mr-1.5" /> {t("reportTemplates.new")}
          </button>
        }
      />

      {/* Filtros */}
      <div className="mb-4 flex flex-col gap-3 rounded-lg border border-background-200 bg-background-50 p-3 sm:flex-row sm:items-center">
        <div className="relative flex-1 max-w-xs">
          <i className="ri-search-line absolute left-3 top-1/2 -translate-y-1/2 text-sm text-foreground-400" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t("reportTemplates.searchPlaceholder")}
            className="w-full rounded-md border border-background-200 bg-background-50 py-2 pl-9 pr-3 text-sm text-foreground-900 placeholder:text-foreground-400 focus:border-primary-400 focus:outline-none"
          />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <select
            value={examFilter}
            onChange={(e) => setExamFilter(e.target.value)}
            className="rounded-md border border-background-200 bg-background-50 px-3 py-2 text-sm text-foreground-700 focus:outline-none"
          >
            {["Todos", ...examOptions].map((e) => (
              <option key={e}>{e === "Todos" ? t("reportTemplates.filter.all") : e}</option>
            ))}
          </select>
          <select
            value={diagnosisFilter}
            onChange={(e) => setDiagnosisFilter(e.target.value)}
            className="rounded-md border border-background-200 bg-background-50 px-3 py-2 text-sm text-foreground-700 focus:outline-none"
          >
            {["Todos", ...diagnosisOptions].map((d) => (
              <option key={d}>{d === "Todos" ? t("reportTemplates.filter.all") : d}</option>
            ))}
          </select>
        </div>
      </div>

      <Card>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[900px] text-sm">
            <thead>
              <tr className="border-b border-background-200 text-left text-xs font-semibold uppercase tracking-wider text-foreground-400">
                <th className="px-5 py-3">{t("reportTemplates.table.exam")}</th>
                <th className="px-5 py-3">{t("reportTemplates.table.diagnosis")}</th>
                <th className="px-5 py-3">{t("reportTemplates.table.findings")}</th>
                <th className="px-5 py-3">{t("reportTemplates.table.impression")}</th>
                <th className="px-5 py-3">{t("reportTemplates.table.active")}</th>
                <th className="px-5 py-3">{t("reportTemplates.table.updated")}</th>
                <th className="px-5 py-3 text-right">{t("reportTemplates.table.actions")}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-background-100">
              {filtered.map((tpl) => (
                <tr key={tpl.id} className="transition-colors hover:bg-background-50">
                  <td className="px-5 py-3.5">
                    <Badge tone="secondary">{tpl.exam}</Badge>
                  </td>
                  <td className="px-5 py-3.5 font-medium text-foreground-900">{tpl.diagnosis}</td>
                  <td className="px-5 py-3.5">
                    {tpl.findings ? (
                      <span className="flex items-center gap-1 text-emerald-600">
                        <i className="ri-checkbox-circle-fill text-sm" /> {t("reportTemplates.filled")}
                      </span>
                    ) : (
                      <span className="flex items-center gap-1 text-foreground-400">
                        <i className="ri-indeterminate-circle-line text-sm" /> {t("reportTemplates.emptyField")}
                      </span>
                    )}
                  </td>
                  <td className="px-5 py-3.5">
                    {tpl.impression ? (
                      <span className="flex items-center gap-1 text-emerald-600">
                        <i className="ri-checkbox-circle-fill text-sm" /> {t("reportTemplates.filled")}
                      </span>
                    ) : (
                      <span className="flex items-center gap-1 text-foreground-400">
                        <i className="ri-indeterminate-circle-line text-sm" /> {t("reportTemplates.emptyField")}
                      </span>
                    )}
                  </td>
                  <td className="px-5 py-3.5">
                    <Badge tone={tpl.active ? "success" : "neutral"} dot>
                      {tpl.active ? t("reportTemplates.active") : t("reportTemplates.inactive")}
                    </Badge>
                  </td>
                  <td className="px-5 py-3.5 text-foreground-600">{tpl.updatedAt}</td>
                  <td className="px-5 py-3.5">
                    <div className="flex items-center justify-end gap-1">
                      <button
                        type="button"
                        onClick={() => openEdit(tpl)}
                        className="flex h-8 w-8 items-center justify-center rounded-md text-foreground-500 hover:bg-background-100 hover:text-primary-600"
                        aria-label={t("reportTemplates.editAria")}
                      >
                        <i className="ri-edit-line text-lg" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {filtered.length === 0 && (
          <div className="py-12 text-center">
            <p className="text-sm text-foreground-500">{t("reportTemplates.empty")}</p>
          </div>
        )}
      </Card>

      {/* Painel lateral editar/criar */}
      {panelOpen && (
        <div className="fixed inset-0 z-50">
          <div className="absolute inset-0 bg-foreground-950/40" onClick={closePanel} />
          <div className="absolute right-0 top-0 flex h-full w-full max-w-lg flex-col bg-background-50 shadow-lg">
            <div className="flex items-center justify-between border-b border-background-200 px-5 py-4">
              <div>
                <h3 className="text-base font-bold text-foreground-950">
                  {editing ? t("reportTemplates.panel.editTitle") : t("reportTemplates.panel.newTitle")}
                </h3>
                <p className="mt-0.5 text-xs text-foreground-500">
                  {editing
                    ? t("reportTemplates.panel.editSubtitle", { id: editing.id })
                    : t("reportTemplates.panel.newSubtitle")}
                </p>
              </div>
              <button
                type="button"
                onClick={closePanel}
                className="flex h-8 w-8 items-center justify-center rounded-md text-foreground-500 hover:bg-background-100"
                aria-label={t("common.close")}
              >
                <i className="ri-close-line text-lg" />
              </button>
            </div>

            <div className="flex-1 space-y-4 overflow-y-auto p-5">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-foreground-600">{t("reportTemplates.panel.exam")}</label>
                  <select
                    value={form.exam}
                    onChange={(e) => setForm({ ...form, exam: e.target.value })}
                    className="w-full rounded-md border border-background-200 bg-background-50 px-3 py-2 text-sm text-foreground-900 focus:border-primary-400 focus:outline-none"
                  >
                    {examOptions.map((e) => (
                      <option key={e}>{e}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-foreground-600">{t("reportTemplates.panel.diagnosis")}</label>
                  <input
                    type="text"
                    value={form.diagnosis}
                    onChange={(e) => setForm({ ...form, diagnosis: e.target.value })}
                    list="diagnosis-list"
                    placeholder={t("reportTemplates.panel.diagnosisPlaceholder")}
                    className="w-full rounded-md border border-background-200 bg-background-50 px-3 py-2 text-sm text-foreground-900 focus:border-primary-400 focus:outline-none"
                  />
                  <datalist id="diagnosis-list">
                    {diagnosisOptions.map((d) => (
                      <option key={d} value={d} />
                    ))}
                  </datalist>
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-foreground-600">{t("reportTemplates.panel.findings")}</label>
                <textarea
                  value={form.findings}
                  onChange={(e) => setForm({ ...form, findings: e.target.value })}
                  rows={7}
                  placeholder={t("reportTemplates.panel.findingsPlaceholder")}
                  className="w-full resize-none rounded-md border border-background-200 bg-background-50 p-3 text-sm leading-relaxed text-foreground-900 focus:border-primary-400 focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-foreground-600">{t("reportTemplates.panel.impression")}</label>
                <textarea
                  value={form.impression}
                  onChange={(e) => setForm({ ...form, impression: e.target.value })}
                  rows={4}
                  placeholder={t("reportTemplates.panel.impressionPlaceholder")}
                  className="w-full resize-none rounded-md border border-background-200 bg-background-50 p-3 text-sm leading-relaxed text-foreground-900 focus:border-primary-400 focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-foreground-600">{t("reportTemplates.panel.conduct")}</label>
                <textarea
                  value={form.conduct}
                  onChange={(e) => setForm({ ...form, conduct: e.target.value })}
                  rows={3}
                  placeholder={t("reportTemplates.panel.conductPlaceholder")}
                  className="w-full resize-none rounded-md border border-background-200 bg-background-50 p-3 text-sm leading-relaxed text-foreground-900 focus:border-primary-400 focus:outline-none"
                />
              </div>

              <label className="flex items-center gap-2 text-sm text-foreground-700">
                <input
                  type="checkbox"
                  checked={form.active}
                  onChange={(e) => setForm({ ...form, active: e.target.checked })}
                  className="h-4 w-4 rounded border-background-300 text-primary-500 focus:ring-primary-400"
                />
                {t("reportTemplates.panel.activeLabel")}
              </label>
            </div>

            <div className="flex items-center justify-end gap-2 border-t border-background-200 px-5 py-4">
              {saved && (
                <span className="mr-auto flex items-center gap-1.5 text-sm text-emerald-600">
                  <i className="ri-checkbox-circle-line" /> {t("reportTemplates.panel.saved")}
                </span>
              )}
              <button
                type="button"
                onClick={closePanel}
                className="whitespace-nowrap rounded-md border border-background-200 px-4 py-2 text-sm font-medium text-foreground-700 hover:bg-background-100"
              >
                {t("reportTemplates.panel.cancel")}
              </button>
              <button
                type="button"
                onClick={handleSave}
                className="whitespace-nowrap rounded-md bg-primary-500 px-4 py-2 text-sm font-semibold text-background-50 hover:bg-primary-600"
              >
                <i className="ri-save-line mr-1.5" /> {t("reportTemplates.panel.save")}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}