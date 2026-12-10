import { useMemo, useState } from "react";
import Card, { CardHeader } from "@/components/base/Card";
import { useDemoSession } from "@/config/demoSession";
import { ageFromDob } from "@/lib/clinicalIds";
import { formatDate } from "@/lib/i18nFormat";
import { EASYDOCTOR_MODELOS, valorExibivel } from "@/lib/easydoctorEngine";
import {
  finalizarDoc,
  parseModelo,
  perguntasDoc,
  printClinicalDocument,
  renderizarDoc,
  variaveisDeData,
  type ContextoDoc,
  type RespostasDoc,
} from "@/lib/docTemplateEngine";
import {
  emitClinicalDocument,
  useClinicalWorkspaceStore,
  type DocumentoClinicoEmitido,
} from "@/mocks/synthetic/clinicalWorkspaceStore";
import type { Patient } from "@/types/clinical";

const QUICK_MODELS: {
  codigo: string;
  titulo: string;
  categoria: DocumentoClinicoEmitido["categoria"];
  icone: string;
}[] = [
  { codigo: "OFT041", titulo: "Receita de Óculos", categoria: "Óculos", icone: "ri-glasses-line" },
  { codigo: "OFT02", titulo: "Medicação Tópica", categoria: "Receita", icone: "ri-drop-line" },
  { codigo: "GER01", titulo: "Atestado Médico", categoria: "Atestado", icone: "ri-file-shield-2-line" },
  { codigo: "GER04", titulo: "Solicitação de Exames", categoria: "Exames", icone: "ri-microscope-line" },
  { codigo: "OFT07", titulo: "Encaminhamento", categoria: "Encaminhamento", icone: "ri-share-forward-line" },
  { codigo: "OFT10", titulo: "Relatório Médico", categoria: "Relatório", icone: "ri-file-text-line" },
  { codigo: "POSOP", titulo: "Orientações Pós-Op", categoria: "Orientações", icone: "ri-heart-pulse-line" },
];

export default function ClinicalDocumentsTab({ patient }: { patient: Patient }) {
  const store = useClinicalWorkspaceStore();
  const demo = useDemoSession();

  const [selectedCodigo, setSelectedCodigo] = useState<string>("OFT041");
  const [respostas, setRespostas] = useState<RespostasDoc>({ "q.1": true });
  const [manualText, setManualText] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [viewingDoc, setViewingDoc] = useState<DocumentoClinicoEmitido | null>(null);

  const patientDocs = useMemo(
    () =>
      store.documentos
        .filter((d) => d.pacienteId === patient.id)
        .sort((a, b) => b.emitidoEm.localeCompare(a.emitidoEm)),
    [store.documentos, patient.id]
  );

  // Coleta últimos valores do prontuário (refração, conduta, CIDs) para preencher automaticamente variáveis como $o6018$
  const latestFields = useMemo(() => {
    const map: Record<string, string> = {};
    const regs = store.registros
      .filter((r) => r.pacienteId === patient.id && r.valores)
      .sort((a, b) => a.data.localeCompare(b.data));
    for (const r of regs) {
      if (!r.valores) continue;
      for (const [k, v] of Object.entries(r.valores)) {
        const s = valorExibivel(v);
        if (s) map[k] = s;
      }
    }
    // Se há refração dinâmica (o6007..o6012) mas não estática (o6018..o6023), preenche fallback
    if (!map.o6018 && map.o6007) map.o6018 = map.o6007;
    if (!map.o6019 && map.o6008) map.o6019 = map.o6008;
    if (!map.o6020 && map.o6009) map.o6020 = map.o6009;
    if (!map.o6021 && map.o6010) map.o6021 = map.o6010;
    if (!map.o6022 && map.o6011) map.o6022 = map.o6011;
    if (!map.o6023 && map.o6012) map.o6023 = map.o6012;
    return map;
  }, [store.registros, patient.id]);

  const patientCid = useMemo(
    () => store.cids.find((c) => c.pacienteId === patient.id)?.cid ?? "",
    [store.cids, patient.id]
  );

  const modelo = useMemo(
    () => EASYDOCTOR_MODELOS.find((m) => m.codigo === selectedCodigo) ?? EASYDOCTOR_MODELOS[0],
    [selectedCodigo]
  );

  const nodes = useMemo(() => (modelo ? parseModelo(modelo.texto) : []), [modelo]);

  const ctx: ContextoDoc = useMemo(() => {
    const anos = patient.dob ? ageFromDob(patient.dob) : null;
    return {
      vars: {
        NOME: patient.name,
        SEXO: patient.sex ?? undefined,
        IDDE: anos != null ? String(anos) : undefined,
        DNSC: patient.dob ? patient.dob.split("-").reverse().join("/") : undefined,
        MDCO: demo.physicianName,
        CCRM: demo.physicianCrm,
        TELF: patient.phone ?? undefined,
        CID: patientCid || undefined,
        ...variaveisDeData(new Date()),
      },
      campos: latestFields,
    };
  }, [patient, demo.physicianName, demo.physicianCrm, patientCid, latestFields]);

  const questions = useMemo(() => perguntasDoc(nodes, ctx, respostas), [nodes, ctx, respostas]);
  const previewText = useMemo(() => finalizarDoc(renderizarDoc(nodes, ctx, respostas)), [nodes, ctx, respostas]);
  const finalText = manualText ?? previewText;

  const selectTemplate = (codigo: string) => {
    setSelectedCodigo(codigo);
    const tpl = EASYDOCTOR_MODELOS.find((m) => m.codigo === codigo);
    const parsed = tpl ? parseModelo(tpl.texto) : [];
    const firstOpc = parsed.find((n) => n.t === "opc");
    setRespostas(firstOpc ? { [firstOpc.id]: true } : {});
    setManualText(null);
  };

  const handleEmit = (andPrint: boolean) => {
    if (!modelo || !finalText.trim()) return;
    const quick = QUICK_MODELS.find((q) => q.codigo === modelo.codigo);
    const created = emitClinicalDocument({
      pacienteId: patient.id,
      pacienteNome: patient.name,
      modeloCodigo: modelo.codigo,
      descricao: modelo.descricao,
      categoria: quick?.categoria ?? "Relatório",
      texto: finalText,
    });
    if (andPrint) {
      printClinicalDocument({
        titulo: modelo.descricao,
        pacienteNome: patient.name,
        texto: finalText,
        medicoNome: demo.physicianName,
        medicoCrm: demo.physicianCrm,
        emitidoEm: created.emitidoEm,
      });
    }
    setManualText(null);
    setToast(`Documento "${modelo.descricao}" emitido e arquivado (imutável).`);
    window.setTimeout(() => setToast(null), 3000);
  };

  return (
    <div className="space-y-4">
      {/* Atalhos dos principais documentos clínicos */}
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 lg:grid-cols-7">
        {QUICK_MODELS.map((qm) => {
          const active = selectedCodigo === qm.codigo;
          return (
            <button
              key={qm.codigo}
              type="button"
              onClick={() => selectTemplate(qm.codigo)}
              className={`flex flex-col items-start gap-1.5 rounded-lg border p-3 text-left transition-colors ${
                active
                  ? "border-primary-500 bg-primary-50 text-primary-900"
                  : "border-background-200 bg-background-50 text-foreground-700 hover:bg-background-100"
              }`}
            >
              <i className={`${qm.icone} text-lg text-primary-600`} />
              <span className="text-xs font-semibold leading-tight">{qm.titulo}</span>
              <span className="font-mono text-[10px] text-foreground-400">{qm.codigo}</span>
            </button>
          );
        })}
      </div>

      {toast && (
        <div className="flex items-center gap-2 rounded-md border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-medium text-emerald-800">
          <i className="ri-checkbox-circle-line text-base" />
          {toast}
        </div>
      )}

      {/* Emissor integrado + Histórico */}
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
        <Card className="xl:col-span-8">
          <CardHeader
            title="Emissão Integrada ao Atendimento"
            subtitle={`46 modelos do catálogo EasyDoctor · Dados de refração e CID vinculados automaticamente`}
            action={
              <select
                aria-label="Todos os modelos de documento"
                value={selectedCodigo}
                onChange={(e) => selectTemplate(e.target.value)}
                className="max-w-[240px] rounded-md border border-background-200 bg-background-50 px-2.5 py-1.5 text-xs font-medium text-foreground-800"
              >
                {EASYDOCTOR_MODELOS.map((m) => (
                  <option key={m.codigo} value={m.codigo}>
                    {m.descricao} ({m.codigo})
                  </option>
                ))}
              </select>
            }
          />
          <div className="grid gap-4 p-5 md:grid-cols-2">
            {/* Perguntas / Variáveis do modelo */}
            <div className="max-h-[430px] space-y-3 overflow-y-auto pr-1">
              <p className="text-[11px] font-bold uppercase tracking-wider text-foreground-400">
                Campos do modelo ({modelo?.codigo})
              </p>
              {questions.length === 0 ? (
                <p className="text-xs text-foreground-500">
                  Variáveis preenchidas automaticamente com o cadastro do paciente. Ajuste o texto ao lado se necessário.
                </p>
              ) : (
                questions.map((q) => (
                  <div key={q.id} className={q.dentroDe ? "border-l-2 border-primary-200 pl-3" : ""}>
                    {q.tipo === "opcional" ? (
                      <label className="flex cursor-pointer items-center gap-2 text-xs font-medium text-foreground-800">
                        <input
                          type="checkbox"
                          checked={Boolean(respostas[q.id])}
                          onChange={(e) => {
                            setRespostas((prev) => ({ ...prev, [q.id]: e.target.checked }));
                            setManualText(null);
                          }}
                        />
                        {q.rotulo}
                      </label>
                    ) : (
                      <label className="block text-xs">
                        <span className="mb-1 block font-medium text-foreground-700">{q.rotulo}</span>
                        {q.tipo === "lista" ? (
                          <select
                            value={String(respostas[q.id] ?? "")}
                            onChange={(e) => {
                              setRespostas((prev) => ({ ...prev, [q.id]: e.target.value }));
                              setManualText(null);
                            }}
                            className="w-full rounded-md border border-background-200 bg-background-50 px-2 py-1.5 text-xs"
                          >
                            <option value="">Selecionar…</option>
                            {q.opcoes?.map((o) => (
                              <option key={o} value={o}>
                                {o}
                              </option>
                            ))}
                          </select>
                        ) : q.tipo === "repeticao" ? (
                          <input
                            type="number"
                            min={0}
                            max={10}
                            value={Number(respostas[q.id] ?? 0)}
                            onChange={(e) => {
                              setRespostas((prev) => ({ ...prev, [q.id]: Number(e.target.value) }));
                              setManualText(null);
                            }}
                            className="w-24 rounded-md border border-background-200 bg-background-50 px-2 py-1 text-xs"
                          />
                        ) : (
                          <input
                            type="text"
                            value={String(respostas[q.id] ?? "")}
                            onChange={(e) => {
                              setRespostas((prev) => ({ ...prev, [q.id]: e.target.value }));
                              setManualText(null);
                            }}
                            className="w-full rounded-md border border-background-200 bg-background-50 px-2.5 py-1.5 text-xs"
                          />
                        )}
                      </label>
                    )}
                  </div>
                ))
              )}
            </div>

            {/* Prévia editável */}
            <div className="flex flex-col">
              <div className="mb-1 flex items-center justify-between">
                <label htmlFor="doc-preview-editor" className="text-[11px] font-bold uppercase tracking-wider text-foreground-400">
                  Prévia do documento (editável)
                </label>
                {manualText !== null && (
                  <button
                    type="button"
                    onClick={() => setManualText(null)}
                    className="text-[11px] font-semibold text-primary-600 hover:underline"
                  >
                    Restaurar modelo
                  </button>
                )}
              </div>
              <textarea
                id="doc-preview-editor"
                value={finalText}
                onChange={(e) => setManualText(e.target.value)}
                rows={16}
                className="flex-1 rounded-lg border border-background-200 bg-background-50 p-3 font-sans text-xs leading-relaxed text-foreground-900 focus:border-primary-400 focus:outline-none"
              />
              <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                <span className="text-[11px] text-foreground-400">
                  Autor: {demo.physicianName} · {demo.physicianCrm}
                </span>
                <div className="flex gap-2">
                  <button
                    type="button"
                    disabled={!finalText.trim()}
                    onClick={() => handleEmit(false)}
                    className="rounded-md border border-background-200 bg-background-50 px-3 py-1.5 text-xs font-semibold text-foreground-700 hover:bg-background-100 disabled:opacity-40"
                  >
                    Salvar no Prontuário
                  </button>
                  <button
                    type="button"
                    disabled={!finalText.trim()}
                    onClick={() => handleEmit(true)}
                    className="rounded-md bg-primary-500 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-primary-600 disabled:opacity-40"
                  >
                    <i className="ri-printer-line mr-1" /> Emitir & Imprimir
                  </button>
                </div>
              </div>
            </div>
          </div>
        </Card>

        {/* Histórico de Documentos Emitidos */}
        <Card className="xl:col-span-4">
          <CardHeader
            title="Documentos Emitidos"
            subtitle={`${patientDocs.length} registro(s) imutável(is)`}
          />
          <div className="max-h-[480px] divide-y divide-background-100 overflow-y-auto">
            {patientDocs.length === 0 ? (
              <p className="p-5 text-xs text-foreground-500">Nenhum documento emitido para este paciente.</p>
            ) : (
              patientDocs.map((doc) => (
                <div key={doc.id} className="p-4">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="truncate text-xs font-bold text-foreground-950">{doc.descricao}</p>
                      <p className="mt-0.5 text-[11px] text-foreground-500">
                        {formatDate(doc.emitidoEm)} · {doc.autorNome}
                      </p>
                    </div>
                    <span className="shrink-0 rounded bg-background-200 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-foreground-600">
                      {doc.origem === "easydoctor" ? "EasyDoctor" : "ERP"}
                    </span>
                  </div>
                  <p className="mt-2 line-clamp-2 whitespace-pre-wrap text-[11px] text-foreground-600">
                    {doc.texto}
                  </p>
                  <div className="mt-2 flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setViewingDoc(doc)}
                      className="text-[11px] font-semibold text-primary-600 hover:underline"
                    >
                      Visualizar completo
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        printClinicalDocument({
                          titulo: doc.descricao,
                          pacienteNome: doc.pacienteNome,
                          texto: doc.texto,
                          medicoNome: doc.autorNome,
                          medicoCrm: doc.autorCrm,
                          emitidoEm: doc.emitidoEm,
                        })
                      }
                      className="text-[11px] font-medium text-foreground-500 hover:text-foreground-800"
                    >
                      Imprimir
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </Card>
      </div>

      {/* Modal de visualização de documento imutável */}
      {viewingDoc && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-foreground-950/40 p-4"
          onClick={() => setViewingDoc(null)}
        >
          <div
            className="w-full max-w-xl rounded-xl border border-background-200 bg-background-50 p-5 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3 border-b border-background-200 pb-3">
              <div>
                <h3 className="font-heading text-base font-bold text-foreground-950">{viewingDoc.descricao}</h3>
                <p className="text-xs text-foreground-500">
                  {viewingDoc.autorNome} {viewingDoc.autorCrm ? `(${viewingDoc.autorCrm})` : ""} ·{" "}
                  {new Date(viewingDoc.emitidoEm).toLocaleString("pt-BR")} · Imutável
                </p>
              </div>
              <button
                type="button"
                onClick={() => setViewingDoc(null)}
                className="rounded p-1 text-foreground-400 hover:bg-background-100"
              >
                <i className="ri-close-line text-lg" />
              </button>
            </div>
            <pre className="mt-4 max-h-[60vh] overflow-y-auto whitespace-pre-wrap rounded-md border border-background-200 bg-background-100/40 p-4 font-sans text-xs leading-relaxed text-foreground-900">
              {viewingDoc.texto}
            </pre>
            <div className="mt-4 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setViewingDoc(null)}
                className="rounded-md border border-background-200 px-3 py-1.5 text-xs font-semibold text-foreground-700"
              >
                Fechar
              </button>
              <button
                type="button"
                onClick={() =>
                  printClinicalDocument({
                    titulo: viewingDoc.descricao,
                    pacienteNome: viewingDoc.pacienteNome,
                    texto: viewingDoc.texto,
                    medicoNome: viewingDoc.autorNome,
                    medicoCrm: viewingDoc.autorCrm,
                    emitidoEm: viewingDoc.emitidoEm,
                  })
                }
                className="rounded-md bg-primary-500 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-primary-600"
              >
                <i className="ri-printer-line mr-1" /> Imprimir
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
