import { useCallback, useEffect, useMemo, useState } from "react";
import Card, { CardHeader } from "@/components/base/Card";
import { useDemoSession } from "@/config/demoSession";
import { formatDate } from "@/lib/i18nFormat";
import { isoDia } from "@/lib/agendaEngine";
import {
  EASYDOCTOR_CAMPOS,
  EASYDOCTOR_PAGINAS,
  ESPECIALIDADES_META,
  PAGINAS_RAPIDAS_DEFAULT,
  buildNormalShortcutValues,
  buildPageSections,
  getCamposPagina,
  getPaginaMeta,
  linearizarRegistro,
  parseOpcoesCampo,
  valorExibivel,
  type CampoProntuarioMeta,
  type EspecialidadeProntuario,
  type ValorCampo,
} from "@/lib/easydoctorEngine";
import {
  finalizeEhrRecord,
  saveEhrDraft,
  useClinicalWorkspaceStore,
} from "@/mocks/synthetic/clinicalWorkspaceStore";

interface OphthalmicEhrTabProps {
  patientId: string;
  patientName: string;
  onOpenDocuments: () => void;
}

const EVOLUCAO_MACROS = [
  "Retorno de rotina. Sem novas queixas visuais. Mantida conduta atual e acompanhamento ambulatorial.",
  "Acuidade visual estável AO. Biomicroscopia sem sinais inflamatórios. PIO controlada. Retorno programado.",
  "Discutido resultado de OCT e campimetria com o paciente. Orientado quanto à adesão medicamentosa e sinais de alarme.",
];

function FieldControl({
  field,
  value,
  previousValue,
  confirmedFromPrev,
  disabled,
  onChange,
  onConfirmPrevious,
}: {
  field: CampoProntuarioMeta;
  value: ValorCampo | undefined;
  previousValue?: ValorCampo;
  confirmedFromPrev: boolean;
  disabled: boolean;
  onChange: (val: ValorCampo | null) => void;
  onConfirmPrevious: () => void;
}) {
  const parsed = useMemo(() => parseOpcoesCampo(field.opcoes), [field.opcoes]);
  const textVal = valorExibivel(value);
  const prevText = valorExibivel(previousValue);

  const selectedTokens = useMemo(
    () =>
      textVal
        .split(";")
        .map((s) => s.trim())
        .filter(Boolean),
    [textVal]
  );

  const toggleMultiOption = (opt: string) => {
    const exists = selectedTokens.some((t) => t.toLowerCase() === opt.toLowerCase());
    const next = exists
      ? selectedTokens.filter((t) => t.toLowerCase() !== opt.toLowerCase())
      : [...selectedTokens, opt];
    onChange(next.length ? { t: next.join(";") } : null);
  };

  return (
    <div className="space-y-1">
      {parsed.modo === "single" && parsed.itens.length > 0 ? (
        parsed.itens.length <= 4 ? (
          <div className="flex flex-wrap gap-1">
            {parsed.itens.map((opt) => {
              const active = textVal.toLowerCase() === opt.toLowerCase();
              return (
                <button
                  key={opt}
                  type="button"
                  disabled={disabled}
                  onClick={() => onChange(active ? null : { t: opt })}
                  className={`rounded border px-2 py-1 text-[11px] font-medium transition-colors ${
                    active
                      ? "border-primary-500 bg-primary-50 text-primary-800"
                      : "border-background-200 bg-background-50 text-foreground-600 hover:bg-background-100"
                  } disabled:opacity-60`}
                >
                  {opt}
                </button>
              );
            })}
          </div>
        ) : (
          <select
            disabled={disabled}
            value={textVal}
            onChange={(e) => onChange(e.target.value ? { t: e.target.value } : null)}
            className="w-full rounded-md border border-background-200 bg-background-50 px-2.5 py-1.5 text-xs text-foreground-900 focus:border-primary-400 focus:outline-none disabled:bg-background-100"
          >
            <option value="">— Selecionar —</option>
            {parsed.itens.map((opt) => (
              <option key={opt} value={opt}>
                {opt}
              </option>
            ))}
          </select>
        )
      ) : parsed.modo === "multi" && parsed.itens.length > 0 ? (
        <div className="space-y-1.5">
          <div className="flex max-h-24 flex-wrap gap-1 overflow-y-auto rounded-md border border-background-200 bg-background-50 p-1.5">
            {parsed.itens.slice(0, 18).map((opt) => {
              const active = selectedTokens.some((t) => t.toLowerCase() === opt.toLowerCase());
              return (
                <button
                  key={opt}
                  type="button"
                  disabled={disabled}
                  onClick={() => toggleMultiOption(opt)}
                  className={`rounded px-1.5 py-0.5 text-[11px] transition-colors ${
                    active
                      ? "bg-primary-500 font-semibold text-white"
                      : "bg-background-100 text-foreground-600 hover:bg-background-200"
                  } disabled:opacity-60`}
                >
                  {opt}
                </button>
              );
            })}
            {parsed.itens.length > 18 && (
              <span className="px-1.5 py-0.5 text-[10px] text-foreground-400">
                +{parsed.itens.length - 18} opções (digite abaixo)
              </span>
            )}
          </div>
          <input
            type="text"
            disabled={disabled}
            value={textVal}
            onChange={(e) => onChange(e.target.value ? { t: e.target.value } : null)}
            placeholder="Valor selecionado ou texto livre…"
            className="w-full rounded-md border border-background-200 bg-background-50 px-2.5 py-1 text-xs text-foreground-900 placeholder:text-foreground-400 focus:border-primary-400 focus:outline-none disabled:bg-background-100"
          />
        </div>
      ) : (
        <input
          type="text"
          disabled={disabled}
          value={textVal}
          onChange={(e) => {
            const raw = e.target.value;
            if (!raw) {
              onChange(null);
              return;
            }
            const numeric = Number(raw.replace(",", "."));
            if (/^-?\d+([.,]\d+)?$/.test(raw.trim()) && Number.isFinite(numeric)) {
              onChange({ n: numeric, t: raw });
            } else {
              onChange({ t: raw });
            }
          }}
          placeholder="Registrar achado / valor…"
          className="w-full rounded-md border border-background-200 bg-background-50 px-2.5 py-1.5 text-xs text-foreground-900 placeholder:text-foreground-400 focus:border-primary-400 focus:outline-none disabled:bg-background-100"
        />
      )}

      {/* Sugestão do valor anterior mediante confirmação médica explícita */}
      {!disabled && prevText && prevText !== textVal && (
        <div className="flex items-center justify-between gap-2 rounded bg-amber-50/70 px-2 py-0.5 text-[10px] text-amber-900 dark:bg-amber-950/30 dark:text-amber-200">
          <span className="truncate">
            Anterior: <strong className="font-semibold">{prevText}</strong>
          </span>
          <button
            type="button"
            onClick={onConfirmPrevious}
            className="shrink-0 font-bold text-primary-700 hover:underline"
          >
            Confirmar
          </button>
        </div>
      )}
      {confirmedFromPrev && prevText && prevText === textVal && (
        <p className="text-[10px] font-medium text-emerald-700 dark:text-emerald-300">
          <i className="ri-check-line mr-0.5" />
          Confirmado a partir da consulta anterior
        </p>
      )}
    </div>
  );
}

export default function OphthalmicEhrTab({
  patientId,
  patientName,
  onOpenDocuments,
}: OphthalmicEhrTabProps) {
  const store = useClinicalWorkspaceStore();
  const demo = useDemoSession();
  const hoje = isoDia(new Date());

  const [selectedSpecialty, setSelectedSpecialty] = useState<EspecialidadeProntuario | "todas">("consulta");
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedPageCode, setSelectedPageCode] = useState<string>("oft60");
  const [consultDate, setConsultDate] = useState<string>(hoje);
  const [draftValues, setDraftValues] = useState<Record<string, ValorCampo>>({});
  const [draftText, setDraftText] = useState<string>("");
  const [confirmedFields, setConfirmedFields] = useState<string[]>([]);
  const [toast, setToast] = useState<string | null>(null);

  const pageMeta = useMemo(() => getPaginaMeta(selectedPageCode) ?? EASYDOCTOR_PAGINAS[0], [selectedPageCode]);
  const pageSections = useMemo(() => buildPageSections(pageMeta.codigo), [pageMeta.codigo]);
  const pageFields = useMemo(() => getCamposPagina(pageMeta.codigo), [pageMeta.codigo]);

  const patientRecords = useMemo(
    () =>
      store.registros
        .filter((r) => r.pacienteId === patientId)
        .sort((a, b) => b.data.localeCompare(a.data) || b.atualizadoEm.localeCompare(a.atualizadoEm)),
    [store.registros, patientId]
  );

  // Registro atual da página na data selecionada (rascunho ou assinado)
  const currentRecord = useMemo(
    () =>
      patientRecords.find((r) => r.pagina === pageMeta.codigo && r.data === consultDate) ?? null,
    [patientRecords, pageMeta.codigo, consultDate]
  );

  // Registro anterior mais recente da mesma página (para sugestões mediante confirmação médica)
  const previousRecord = useMemo(
    () =>
      patientRecords.find((r) => r.pagina === pageMeta.codigo && r.data < consultDate) ?? null,
    [patientRecords, pageMeta.codigo, consultDate]
  );

  const pageHistory = useMemo(
    () => patientRecords.filter((r) => r.pagina === pageMeta.codigo),
    [patientRecords, pageMeta.codigo]
  );

  // Sincroniza estado local ao trocar de página / data / paciente
  useEffect(() => {
    if (currentRecord) {
      setDraftValues(currentRecord.valores ?? {});
      setDraftText(currentRecord.texto ?? "");
      setConfirmedFields(currentRecord.confirmadosDeAnterior ?? []);
    } else {
      setDraftValues({});
      setDraftText("");
      setConfirmedFields([]);
    }
  }, [currentRecord, pageMeta.codigo, consultDate, patientId]);

  // Filtro das 62 páginas por especialidade + busca (inclui busca dentro dos 877 campos!)
  const filteredPages = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return EASYDOCTOR_PAGINAS.filter((p) => {
      if (!q && selectedSpecialty !== "todas" && p.especialidade !== selectedSpecialty) {
        return false;
      }
      if (!q) return true;
      if (p.descricao.toLowerCase().includes(q) || p.codigo.toLowerCase().includes(q)) return true;
      return EASYDOCTOR_CAMPOS.some(
        (c) => c.pagina === p.codigo && c.descricao.toLowerCase().includes(q)
      );
    });
  }, [selectedSpecialty, searchTerm]);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast(null), 2600);
  }, []);

  const isLocked = Boolean(currentRecord?.imutavel);

  const handleSaveDraft = useCallback(() => {
    if (isLocked) return;
    saveEhrDraft({
      pacienteId: patientId,
      pagina: pageMeta.codigo,
      data: consultDate,
      valores: pageMeta.tipo === "estruturada" ? draftValues : null,
      texto: pageMeta.tipo === "texto" ? draftText : null,
      confirmadosDeAnterior: confirmedFields,
    });
    showToast(`Rascunho salvo · ${pageMeta.descricao}`);
  }, [isLocked, patientId, pageMeta, consultDate, draftValues, draftText, confirmedFields, showToast]);

  const handleFinalize = useCallback(() => {
    if (isLocked) return;
    finalizeEhrRecord({
      pacienteId: patientId,
      pagina: pageMeta.codigo,
      data: consultDate,
      valores: pageMeta.tipo === "estruturada" ? draftValues : null,
      texto: pageMeta.tipo === "texto" ? draftText : null,
      confirmadosDeAnterior: confirmedFields,
    });
    showToast(`Registro assinado e bloqueado · ${pageMeta.descricao} (${demo.physicianName})`);
  }, [isLocked, patientId, pageMeta, consultDate, draftValues, draftText, confirmedFields, demo.physicianName, showToast]);

  // Atalhos de teclado: Alt+1..9 para páginas rápidas, Ctrl+S rascunho, Ctrl+Enter finalizar
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "s") {
        e.preventDefault();
        handleSaveDraft();
      } else if ((e.ctrlKey || e.metaKey) && e.key === "Enter") {
        e.preventDefault();
        handleFinalize();
      } else if (e.altKey && /^[1-9]$/.test(e.key)) {
        const idx = Number(e.key) - 1;
        const code = PAGINAS_RAPIDAS_DEFAULT[idx];
        if (code) {
          e.preventDefault();
          setSelectedPageCode(code);
        }
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [handleSaveDraft, handleFinalize]);

  const updateFieldValue = (code: string, val: ValorCampo | null) => {
    setDraftValues((prev) => {
      const next = { ...prev };
      if (!val) delete next[code];
      else next[code] = val;
      return next;
    });
  };

  const handleConfirmFieldFromPrevious = (code: string) => {
    if (!previousRecord?.valores?.[code]) return;
    updateFieldValue(code, previousRecord.valores[code]);
    setConfirmedFields((prev) => (prev.includes(code) ? prev : [...prev, code]));
  };

  const handleConfirmAllSuggestions = () => {
    if (!previousRecord || isLocked) return;
    if (pageMeta.tipo === "texto" && previousRecord.texto) {
      setDraftText(previousRecord.texto);
      showToast(`Texto anterior (${formatDate(previousRecord.data)}) aplicado para revisão.`);
      return;
    }
    if (!previousRecord.valores) return;
    const nextValues = { ...draftValues };
    const newlyConfirmed = [...confirmedFields];
    let count = 0;
    for (const [k, v] of Object.entries(previousRecord.valores)) {
      if (!nextValues[k] || valorExibivel(nextValues[k]) === "") {
        nextValues[k] = v;
        if (!newlyConfirmed.includes(k)) newlyConfirmed.push(k);
        count++;
      }
    }
    setDraftValues(nextValues);
    setConfirmedFields(newlyConfirmed);
    showToast(`${count} sugestão(ões) da consulta de ${formatDate(previousRecord.data)} confirmadas.`);
  };

  const handleCopyOdToOe = () => {
    if (isLocked) return;
    const next = { ...draftValues };
    let copied = 0;
    for (const sec of pageSections) {
      if (!sec.isEyeSplit) continue;
      for (const row of sec.pairedRows) {
        if (row.od && row.oe && next[row.od.codigo]) {
          next[row.oe.codigo] = { ...next[row.od.codigo] };
          copied++;
        }
      }
    }
    setDraftValues(next);
    showToast(`${copied} campo(s) espelhados de OD → OE.`);
  };

  const handleApplyNormal = () => {
    if (isLocked) return;
    const defaults = buildNormalShortcutValues(pageMeta.codigo);
    const merged = { ...defaults, ...draftValues };
    setDraftValues(merged);
    showToast(`Padrão normal (NDN/Aplicada) aplicado aos campos vazios.`);
  };

  const hasPrevious = Boolean(previousRecord);
  const hasBilateralSection = pageSections.some((s) => s.isEyeSplit && s.pairedRows.length > 0);

  return (
    <div className="space-y-3">
      {/* Barra superior: Especialidades + Páginas Rápidas + Busca nas 62 páginas / 877 campos */}
      <div className="rounded-lg border border-background-200 bg-background-50 p-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1">
            <button
              type="button"
              onClick={() => setSelectedSpecialty("todas")}
              className={`rounded-md px-2.5 py-1 text-xs font-semibold transition-colors ${
                selectedSpecialty === "todas"
                  ? "bg-primary-500 text-white"
                  : "bg-background-100 text-foreground-600 hover:bg-background-200"
              }`}
            >
              Todas ({EASYDOCTOR_PAGINAS.length})
            </button>
            {ESPECIALIDADES_META.map((esp) => (
              <button
                key={esp.id}
                type="button"
                onClick={() => setSelectedSpecialty(esp.id)}
                title={esp.descricao}
                className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-xs font-semibold transition-colors ${
                  selectedSpecialty === esp.id
                    ? "bg-primary-500 text-white"
                    : "bg-background-100 text-foreground-600 hover:bg-background-200"
                }`}
              >
                <i className={`${esp.icone} text-xs`} />
                {esp.curto}
              </button>
            ))}
          </div>

          <div className="relative w-full sm:w-64">
            <i className="ri-search-line absolute left-2.5 top-1/2 -translate-y-1/2 text-xs text-foreground-400" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Buscar nas 62 páginas / 877 campos…"
              className="w-full rounded-md border border-background-200 bg-background-50 py-1.5 pl-8 pr-2.5 text-xs text-foreground-900 placeholder:text-foreground-400 focus:border-primary-400 focus:outline-none"
            />
          </div>
        </div>

        {/* Atalhos rápidos das páginas mais usadas (Alt+1..9) */}
        <div className="mt-2.5 flex flex-wrap items-center gap-1.5 border-t border-background-100 pt-2.5">
          <span className="text-[10px] font-semibold uppercase tracking-wider text-foreground-400">
            Atalhos (Alt+1..9):
          </span>
          {PAGINAS_RAPIDAS_DEFAULT.map((code, idx) => {
            const p = getPaginaMeta(code);
            if (!p) return null;
            const active = pageMeta.codigo === code;
            const hasToday = patientRecords.some((r) => r.pagina === code && r.data === consultDate);
            return (
              <button
                key={code}
                type="button"
                onClick={() => setSelectedPageCode(code)}
                className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-medium transition-colors ${
                  active
                    ? "border-primary-500 bg-primary-50 text-primary-800"
                    : "border-background-200 bg-background-50 text-foreground-600 hover:bg-background-100"
                }`}
              >
                <span className="font-mono text-[9px] text-foreground-400">{idx + 1}</span>
                {p.descricao}
                {hasToday && <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />}
              </button>
            );
          })}
        </div>
      </div>

      {toast && (
        <div className="flex items-center gap-2 rounded-md border border-emerald-200 bg-emerald-50 px-3.5 py-2 text-xs font-medium text-emerald-800">
          <i className="ri-checkbox-circle-line text-base" />
          {toast}
        </div>
      )}

      {/* Grade Principal: Navegador de Páginas (Esquerda) + Editor Estruturado OD/OE + Histórico (Direita) */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        {/* Navegador lateral de páginas */}
        <div className="lg:col-span-3">
          <Card className="overflow-hidden">
            <div className="border-b border-background-200 bg-background-100/50 px-3.5 py-2.5">
              <p className="text-xs font-bold text-foreground-900">
                Páginas ({filteredPages.length})
              </p>
              <p className="text-[10px] text-foreground-400">
                Catálogo estrutural EasyDoctor · {EASYDOCTOR_CAMPOS.length} campos
              </p>
            </div>
            <div className="max-h-[620px] divide-y divide-background-100 overflow-y-auto">
              {filteredPages.map((p) => {
                const count = EASYDOCTOR_CAMPOS.filter((c) => c.pagina === p.codigo).length;
                const todayRec = patientRecords.find((r) => r.pagina === p.codigo && r.data === consultDate);
                const anyHist = patientRecords.some((r) => r.pagina === p.codigo);
                const active = p.codigo === pageMeta.codigo;
                return (
                  <button
                    key={p.codigo}
                    type="button"
                    onClick={() => setSelectedPageCode(p.codigo)}
                    className={`flex w-full items-center justify-between gap-2 px-3.5 py-2.5 text-left transition-colors ${
                      active
                        ? "bg-primary-50 text-primary-800"
                        : "hover:bg-background-100/70"
                    }`}
                  >
                    <div className="min-w-0">
                      <p className={`truncate text-xs ${active ? "font-bold" : "font-medium text-foreground-800"}`}>
                        {p.descricao}
                      </p>
                      <p className="font-mono text-[10px] text-foreground-400">
                        {p.codigo} · {p.tipo === "texto" ? "texto livre" : `${count} campos`}
                        {p.visivelSecretaria ? " · Sec." : ""}
                      </p>
                    </div>
                    <span className="shrink-0">
                      {todayRec ? (
                        <span
                          title={todayRec.imutavel ? "Assinado hoje" : "Rascunho salvo hoje"}
                          className={`inline-block h-2 w-2 rounded-full ${
                            todayRec.imutavel ? "bg-emerald-500" : "bg-amber-500"
                          }`}
                        />
                      ) : anyHist ? (
                        <span title="Possui histórico anterior" className="inline-block h-2 w-2 rounded-full bg-foreground-300" />
                      ) : null}
                    </span>
                  </button>
                );
              })}
            </div>
          </Card>
        </div>

        {/* Editor Estruturado + Histórico da Página */}
        <div className="space-y-4 lg:col-span-9">
          <Card>
            <div className="flex flex-col gap-3 border-b border-background-200 px-5 py-3.5 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="font-heading text-base font-bold text-foreground-950">
                    {pageMeta.descricao}
                  </h2>
                  <span className="rounded bg-background-200 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-foreground-600">
                    {pageMeta.codigo}
                  </span>
                  {currentRecord ? (
                    <span
                      className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                        currentRecord.imutavel
                          ? "bg-emerald-100 text-emerald-800"
                          : "bg-amber-100 text-amber-800"
                      }`}
                    >
                      {currentRecord.imutavel ? "Assinado · Imutável" : "Rascunho salvo"}
                    </span>
                  ) : (
                    <span className="rounded-full bg-background-100 px-2 py-0.5 text-[10px] font-semibold text-foreground-500">
                      Novo registro
                    </span>
                  )}
                </div>
                <p className="mt-0.5 text-xs text-foreground-500">
                  Paciente: <strong>{patientName}</strong> · Autor: {currentRecord?.autorNome ?? demo.physicianName} (
                  {currentRecord?.autorCrm ?? demo.physicianCrm})
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <input
                  type="date"
                  aria-label="Data do atendimento"
                  value={consultDate}
                  onChange={(e) => setConsultDate(e.target.value)}
                  className="rounded-md border border-background-200 bg-background-50 px-2.5 py-1.5 text-xs font-medium text-foreground-800"
                />
                {!isLocked && (
                  <>
                    <button
                      type="button"
                      onClick={handleSaveDraft}
                      title="Ctrl+S"
                      className="rounded-md border border-background-200 bg-background-50 px-3 py-1.5 text-xs font-semibold text-foreground-700 hover:bg-background-100"
                    >
                      <i className="ri-draft-line mr-1" /> Salvar Rascunho
                    </button>
                    <button
                      type="button"
                      onClick={handleFinalize}
                      title="Ctrl+Enter"
                      className="rounded-md bg-primary-500 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-primary-600"
                    >
                      <i className="ri-shield-check-line mr-1" /> Finalizar & Assinar
                    </button>
                  </>
                )}
              </div>
            </div>

            {/* Barra de produtividade clínica (Sugestão anterior, Copiar OD->OE, Normal NDN, Documentos) */}
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-background-100 bg-background-100/40 px-5 py-2">
              <div className="flex flex-wrap items-center gap-2">
                {hasPrevious && !isLocked && (
                  <button
                    type="button"
                    onClick={handleConfirmAllSuggestions}
                    className="inline-flex items-center gap-1 rounded-md border border-amber-300 bg-amber-50 px-2.5 py-1 text-xs font-semibold text-amber-900 hover:bg-amber-100"
                  >
                    <i className="ri-history-line" />
                    Confirmar sugestões de {formatDate(previousRecord!.data)}
                  </button>
                )}
                {!isLocked && pageMeta.tipo === "estruturada" && (
                  <button
                    type="button"
                    onClick={handleApplyNormal}
                    className="inline-flex items-center gap-1 rounded-md border border-background-200 bg-background-50 px-2.5 py-1 text-xs font-medium text-foreground-700 hover:bg-background-100"
                  >
                    <i className="ri-sparkling-line text-primary-600" /> Preencher Normal (NDN)
                  </button>
                )}
                {!isLocked && hasBilateralSection && (
                  <button
                    type="button"
                    onClick={handleCopyOdToOe}
                    className="inline-flex items-center gap-1 rounded-md border border-background-200 bg-background-50 px-2.5 py-1 text-xs font-medium text-foreground-700 hover:bg-background-100"
                  >
                    <i className="ri-arrow-left-right-line text-primary-600" /> Espelhar OD → OE
                  </button>
                )}
              </div>

              <button
                type="button"
                onClick={onOpenDocuments}
                className="inline-flex items-center gap-1 text-xs font-semibold text-primary-600 hover:text-primary-700"
              >
                <i className="ri-file-text-line" /> Emitir Receita / Atestado / Guia
              </button>
            </div>

            {/* Corpo do formulário */}
            <div className="p-5">
              {isLocked && (
                <div className="mb-4 flex items-center justify-between rounded-md border border-emerald-200 bg-emerald-50/70 px-3.5 py-2 text-xs text-emerald-900">
                  <span>
                    <i className="ri-lock-line mr-1.5" />
                    Registro assinado em {currentRecord?.finalizadoEm ? new Date(currentRecord.finalizadoEm).toLocaleString("pt-BR") : formatDate(consultDate)} por{" "}
                    <strong>{currentRecord?.autorNome}</strong>. Documento imutável para integridade clínica.
                  </span>
                  <span className="font-mono text-[10px] uppercase">{currentRecord?.origem}</span>
                </div>
              )}

              {(pageMeta.codigo === "oft200" || pageMeta.codigo === "oft202") && (
                <div className="mb-4 rounded-md border border-amber-200 bg-amber-50 px-3.5 py-2 text-xs text-amber-900">
                  <i className="ri-information-line mr-1" />
                  Observação de migração EasyDoctor: na base legada, a página <strong>{pageMeta.descricao}</strong> ({pageMeta.codigo}) contém textos longos cujo uso clínico aguarda confirmação com a clínica.
                </div>
              )}

              {pageMeta.tipo === "texto" ? (
                <div className="space-y-3">
                  {!isLocked && (
                    <div className="flex flex-wrap gap-1.5">
                      <span className="text-[11px] font-semibold text-foreground-500">Macros rápidas:</span>
                      {EVOLUCAO_MACROS.map((macro, idx) => (
                        <button
                          key={idx}
                          type="button"
                          onClick={() => setDraftText((prev) => (prev ? `${prev}\n${macro}` : macro))}
                          className="rounded border border-background-200 bg-background-100 px-2 py-0.5 text-[11px] text-foreground-700 hover:bg-background-200"
                        >
                          + Modelo {idx + 1}
                        </button>
                      ))}
                    </div>
                  )}
                  <textarea
                    disabled={isLocked}
                    value={draftText}
                    onChange={(e) => setDraftText(e.target.value)}
                    rows={8}
                    placeholder={`Registrar ${pageMeta.descricao.toLowerCase()} do atendimento…`}
                    className="w-full rounded-lg border border-background-200 bg-background-50 p-3 text-sm leading-relaxed text-foreground-900 placeholder:text-foreground-400 focus:border-primary-400 focus:outline-none disabled:bg-background-100"
                  />
                  {previousRecord?.texto && !isLocked && (
                    <div className="rounded-md border border-background-200 bg-background-100/50 p-3 text-xs">
                      <div className="flex items-center justify-between">
                        <span className="font-semibold text-foreground-700">
                          Registro anterior ({formatDate(previousRecord.data)})
                        </span>
                        <button
                          type="button"
                          onClick={handleConfirmAllSuggestions}
                          className="font-semibold text-primary-600 hover:underline"
                        >
                          Reutilizar texto como base
                        </button>
                      </div>
                      <p className="mt-1.5 whitespace-pre-wrap text-foreground-600">{previousRecord.texto}</p>
                    </div>
                  )}
                </div>
              ) : pageFields.length === 0 ? (
                <p className="text-sm text-foreground-500">
                  Esta página não possui subcampos estruturados cadastrados no catálogo EasyDoctor.
                </p>
              ) : (
                <div className="space-y-6">
                  {pageSections.map((sec) => (
                    <div key={sec.title} className="space-y-3">
                      <div className="flex items-center justify-between border-b border-background-200 pb-1.5">
                        <h3 className="text-xs font-bold uppercase tracking-wider text-foreground-500">
                          {sec.title}
                        </h3>
                      </div>

                      {sec.isEyeSplit ? (
                        <div className="overflow-x-auto">
                          <table className="w-full border-collapse text-left">
                            <thead>
                              <tr className="border-b border-background-200 text-[11px] font-bold uppercase tracking-wider">
                                <th className="w-48 py-2 pr-3 text-foreground-500">Parâmetro</th>
                                <th className="w-1/2 px-2 py-2 text-primary-700">
                                  <span className="inline-flex items-center gap-1.5">
                                    <span className="h-2 w-2 rounded-full bg-primary-500" />
                                    OD · Olho Direito
                                  </span>
                                </th>
                                <th className="w-1/2 pl-2 py-2 text-indigo-700 dark:text-indigo-300">
                                  <span className="inline-flex items-center gap-1.5">
                                    <span className="h-2 w-2 rounded-full bg-indigo-500" />
                                    OE · Olho Esquerdo
                                  </span>
                                </th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-background-100">
                              {sec.pairedRows.map((row, idx) => (
                                <tr key={`${row.label}-${idx}`} className="align-top">
                                  <td className="py-2.5 pr-3 text-xs font-semibold text-foreground-800">
                                    {row.label}
                                  </td>
                                  <td className="px-2 py-2">
                                    {row.od ? (
                                      <FieldControl
                                        field={row.od}
                                        value={draftValues[row.od.codigo]}
                                        previousValue={previousRecord?.valores?.[row.od.codigo]}
                                        confirmedFromPrev={confirmedFields.includes(row.od.codigo)}
                                        disabled={isLocked}
                                        onChange={(v) => updateFieldValue(row.od!.codigo, v)}
                                        onConfirmPrevious={() => handleConfirmFieldFromPrevious(row.od!.codigo)}
                                      />
                                    ) : (
                                      <span className="text-[11px] text-foreground-300">—</span>
                                    )}
                                  </td>
                                  <td className="py-2 pl-2">
                                    {row.oe ? (
                                      <FieldControl
                                        field={row.oe}
                                        value={draftValues[row.oe.codigo]}
                                        previousValue={previousRecord?.valores?.[row.oe.codigo]}
                                        confirmedFromPrev={confirmedFields.includes(row.oe.codigo)}
                                        disabled={isLocked}
                                        onChange={(v) => updateFieldValue(row.oe!.codigo, v)}
                                        onConfirmPrevious={() => handleConfirmFieldFromPrevious(row.oe!.codigo)}
                                      />
                                    ) : (
                                      <span className="text-[11px] text-foreground-300">—</span>
                                    )}
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      ) : (
                        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                          {sec.generalFields.map((f) => (
                            <div key={f.codigo} className={f.nivel === 0 && !f.opcoes ? "md:col-span-2" : ""}>
                              <label className="mb-1 block text-xs font-semibold text-foreground-800">
                                {f.descricao}
                                <span className="ml-1.5 font-mono text-[10px] font-normal text-foreground-400">
                                  {f.codigo}
                                </span>
                              </label>
                              <FieldControl
                                field={f}
                                value={draftValues[f.codigo]}
                                previousValue={previousRecord?.valores?.[f.codigo]}
                                confirmedFromPrev={confirmedFields.includes(f.codigo)}
                                disabled={isLocked}
                                onChange={(v) => updateFieldValue(f.codigo, v)}
                                onConfirmPrevious={() => handleConfirmFieldFromPrevious(f.codigo)}
                              />
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </Card>

          {/* Histórico Longitudinal da Página (Imutável / Rastreabilidade) */}
          <Card>
            <CardHeader
              title={`Histórico Longitudinal — ${pageMeta.descricao}`}
              subtitle={`${pageHistory.length} registro(s) · Origem EasyDoctor e Ocular ERP preservadas com autoria`}
            />
            <div className="divide-y divide-background-100">
              {pageHistory.length === 0 ? (
                <p className="p-5 text-xs text-foreground-500">
                  Sem registros anteriores nesta página para {patientName}.
                </p>
              ) : (
                pageHistory.map((reg) => {
                  const linhas = linearizarRegistro(reg, pageFields);
                  return (
                    <div key={reg.id} className="p-4">
                      <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span className="font-heading text-xs font-bold text-foreground-950">
                            {formatDate(reg.data)}
                          </span>
                          <span
                            className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                              reg.origem === "easydoctor"
                                ? "bg-background-200 text-foreground-700"
                                : reg.imutavel
                                  ? "bg-emerald-100 text-emerald-800"
                                  : "bg-amber-100 text-amber-800"
                            }`}
                          >
                            {reg.origem === "easydoctor"
                              ? "EasyDoctor · Somente leitura"
                              : reg.imutavel
                                ? "Ocular ERP · Assinado"
                                : "Rascunho"}
                          </span>
                        </div>
                        <span className="text-[11px] text-foreground-500">
                          {reg.autorNome}
                          {reg.autorCrm ? ` · ${reg.autorCrm}` : ""}
                        </span>
                      </div>
                      {reg.texto ? (
                        <p className="whitespace-pre-wrap text-xs leading-relaxed text-foreground-700">
                          {reg.texto}
                        </p>
                      ) : linhas.length === 0 ? (
                        <p className="text-xs italic text-foreground-400">Sem campos preenchidos.</p>
                      ) : (
                        <div className="grid grid-cols-1 gap-x-6 gap-y-1 sm:grid-cols-2">
                          {linhas.map((ln) => (
                            <div
                              key={ln.codigo}
                              className="flex items-baseline justify-between gap-2 border-b border-background-100 py-1 text-xs"
                              style={{ paddingLeft: ln.nivel * 6 }}
                            >
                              <span className={`text-foreground-500 ${ln.negrito ? "font-bold" : ""}`}>
                                {ln.rotulo}
                              </span>
                              <span className="font-semibold text-foreground-900">{ln.valor}</span>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}
