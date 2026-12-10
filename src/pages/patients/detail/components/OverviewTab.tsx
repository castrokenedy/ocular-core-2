import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import Card, { CardHeader } from "@/components/base/Card";
import ProgressionChart from "./ProgressionChart";
import Timeline from "./Timeline";
import { ageFromDob } from "@/lib/clinicalIds";
import { formatDate } from "@/lib/i18nFormat";
import { valorExibivel } from "@/lib/easydoctorEngine";
import {
  CATALOGO_CID10,
  addPatientCid,
  useClinicalWorkspaceStore,
} from "@/mocks/synthetic/clinicalWorkspaceStore";
import type { Exam, Patient, TimelineEvent } from "@/types/clinical";

interface OverviewTabProps {
  patient: Patient;
  events: TimelineEvent[];
  eventsLoading: boolean;
  eventsError: string | null;
  examsCount: number;
  exams: Exam[];
  onOpenEhr: () => void;
  onOpenDocuments: () => void;
  onOpenExamsImages: () => void;
}

export default function OverviewTab({
  patient,
  events,
  eventsLoading,
  eventsError,
  examsCount,
  exams,
  onOpenEhr,
  onOpenDocuments,
  onOpenExamsImages,
}: OverviewTabProps) {
  const store = useClinicalWorkspaceStore();
  const [cidInput, setCidInput] = useState("");
  const [cidEye, setCidEye] = useState<"AO" | "OD" | "OE">("AO");

  const patientRegs = useMemo(
    () =>
      store.registros
        .filter((r) => r.pacienteId === patient.id)
        .sort((a, b) => b.data.localeCompare(a.data)),
    [store.registros, patient.id]
  );

  const patientCids = useMemo(
    () => store.cids.filter((c) => c.pacienteId === patient.id),
    [store.cids, patient.id]
  );

  const patientDocs = useMemo(
    () => store.documentos.filter((d) => d.pacienteId === patient.id),
    [store.documentos, patient.id]
  );

  // Extrai o último resumo clínico OD/OE para visualização rápida em 3 segundos
  const clinicalSnap = useMemo(() => {
    const latestOf = (pg: string) => patientRegs.find((r) => r.pagina === pg && r.valores);
    const rRef = latestOf("oft60");
    const rBio = latestOf("oft40");
    const rGlau = latestOf("oft70");
    const rOct = latestOf("oct01");
    const rCond = latestOf("oft90");
    const rEvol = patientRegs.find((r) => r.pagina === "oft97" && r.texto);

    const avOd = valorExibivel(rRef?.valores?.o6003) || "—";
    const avOe = valorExibivel(rRef?.valores?.o6004) || "—";
    const pioOd = valorExibivel(rBio?.valores?.o4100) || valorExibivel(rGlau?.valores?.o7001) || "—";
    const pioOe = valorExibivel(rBio?.valores?.o4110) || valorExibivel(rGlau?.valores?.o7012) || "—";
    const rnflOd = valorExibivel(rOct?.valores?.oct0550) || "—";
    const rnflOe = valorExibivel(rOct?.valores?.oct0650) || "—";

    return {
      av: `${avOd} / ${avOe}`,
      avDate: rRef?.data ?? null,
      pio: pioOd !== "—" || pioOe !== "—" ? `${pioOd} / ${pioOe} mmHg` : "—",
      pioDate: rBio?.data ?? rGlau?.data ?? null,
      rnfl: rnflOd !== "—" || rnflOe !== "—" ? `${rnflOd} / ${rnflOe} µm` : "—",
      rnflDate: rOct?.data ?? null,
      conduta: valorExibivel(rCond?.valores?.x0030) || null,
      condutaDate: rCond?.data ?? null,
      ultimaEvolucao: rEvol ? { data: rEvol.data, texto: rEvol.texto ?? "", autor: rEvol.autorNome } : null,
    };
  }, [patientRegs]);

  const age = patient.dob ? ageFromDob(patient.dob) : null;
  const signedReports = exams.filter((e) => e.report_status === "signed").length;

  const handleAddCid = () => {
    const found = CATALOGO_CID10.find((c) => c.cid === cidInput);
    if (!found) return;
    addPatientCid({
      pacienteId: patient.id,
      cid: found.cid,
      descricao: found.descricao,
      olho: cidEye,
    });
    setCidInput("");
  };

  return (
    <div className="space-y-4">
      {/* Faixa executiva clínica: apenas o que o oftalmologista precisa ao abrir o paciente */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <div className="rounded-lg border border-background-200 bg-background-50 px-4 py-3">
          <p className="text-[10px] font-semibold uppercase tracking-wider text-foreground-400">
            AV c/c (OD / OE)
          </p>
          <p className="mt-1 font-heading text-lg font-bold text-foreground-950">{clinicalSnap.av}</p>
          <p className="text-[11px] text-foreground-400">
            {clinicalSnap.avDate ? `Ref. ${formatDate(clinicalSnap.avDate)}` : "Sem refração registrada"}
          </p>
        </div>

        <div className="rounded-lg border border-background-200 bg-background-50 px-4 py-3">
          <p className="text-[10px] font-semibold uppercase tracking-wider text-foreground-400">
            PIO (OD / OE)
          </p>
          <p className="mt-1 font-heading text-lg font-bold text-foreground-950">{clinicalSnap.pio}</p>
          <p className="text-[11px] text-foreground-400">
            {clinicalSnap.pioDate ? `Ref. ${formatDate(clinicalSnap.pioDate)}` : "Sem tonometria"}
          </p>
        </div>

        <div className="rounded-lg border border-background-200 bg-background-50 px-4 py-3">
          <p className="text-[10px] font-semibold uppercase tracking-wider text-foreground-400">
            CFNR Média OCT (OD / OE)
          </p>
          <p className="mt-1 font-heading text-lg font-bold text-foreground-950">{clinicalSnap.rnfl}</p>
          <p className="text-[11px] text-foreground-400">
            {clinicalSnap.rnflDate ? `Ref. ${formatDate(clinicalSnap.rnflDate)}` : "Sem OCT seriado"}
          </p>
        </div>

        <div className="rounded-lg border border-background-200 bg-background-50 px-4 py-3">
          <p className="text-[10px] font-semibold uppercase tracking-wider text-foreground-400">
            Acervo & Documentos
          </p>
          <p className="mt-1 font-heading text-lg font-bold text-foreground-950">
            {examsCount} exames · {patientDocs.length} docs
          </p>
          <p className="text-[11px] text-foreground-400">
            {signedReports} laudos assinados · {patientRegs.length} reg. prontuário
          </p>
        </div>
      </div>

      {/* Centro Clínico: Progressão OD/OE (2/3) + Contexto Clínico, CIDs e Ações (1/3) */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <div className="space-y-4 lg:col-span-2">
          <ProgressionChart patientId={patient.id} />

          {/* Última Evolução & Conduta + Ponte direta para Prontuário */}
          <Card>
            <CardHeader
              title="Síntese Clínica & Última Conduta"
              subtitle={
                clinicalSnap.ultimaEvolucao
                  ? `Registrado em ${formatDate(clinicalSnap.ultimaEvolucao.data)} · ${clinicalSnap.ultimaEvolucao.autor}`
                  : "Histórico clínico resumido"
              }
              action={
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={onOpenDocuments}
                    className="rounded-md border border-background-200 px-3 py-1.5 text-xs font-semibold text-foreground-700 hover:bg-background-100"
                  >
                    <i className="ri-file-text-line mr-1" /> Receitas / Docs
                  </button>
                  <button
                    type="button"
                    onClick={onOpenEhr}
                    className="rounded-md bg-primary-500 px-3 py-1.5 text-xs font-semibold text-white hover:bg-primary-600"
                  >
                    <i className="ri-file-edit-line mr-1" /> Preencher Prontuário
                  </button>
                </div>
              }
            />
            <div className="space-y-3 p-5">
              {clinicalSnap.conduta && (
                <div className="rounded-md border border-primary-200/70 bg-primary-50/50 px-3.5 py-2.5">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-primary-700">
                    Conduta vigente ({clinicalSnap.condutaDate ? formatDate(clinicalSnap.condutaDate) : "—"})
                  </p>
                  <p className="mt-1 text-sm font-medium text-foreground-900">{clinicalSnap.conduta}</p>
                </div>
              )}
              {clinicalSnap.ultimaEvolucao ? (
                <p className="whitespace-pre-wrap text-sm leading-relaxed text-foreground-700">
                  {clinicalSnap.ultimaEvolucao.texto}
                </p>
              ) : patient.notes ? (
                <p className="text-sm leading-relaxed text-foreground-700">{patient.notes}</p>
              ) : (
                <p className="text-sm text-foreground-400">
                  Nenhuma evolução clínica registrada ainda para este paciente. Clique em &ldquo;Preencher Prontuário&rdquo; para iniciar o atendimento estruturado.
                </p>
              )}
            </div>
          </Card>
        </div>

        {/* Painel lateral direito: Diagnósticos (CID-10) + Dados essenciais + Atalhos de Imagem */}
        <div className="space-y-4">
          <Card>
            <CardHeader
              title="Diagnósticos (CID-10)"
              subtitle={`${patientCids.length} diagnóstico(s) ativo(s)`}
            />
            <div className="p-4">
              {patientCids.length === 0 ? (
                <p className="text-xs text-foreground-400">Nenhum CID-10 registrado.</p>
              ) : (
                <ul className="space-y-2">
                  {patientCids.map((c) => (
                    <li
                      key={c.id}
                      className="flex items-start gap-2 rounded-md border border-background-100 bg-background-100/40 px-2.5 py-2 text-xs"
                    >
                      <span className="shrink-0 rounded bg-rose-100 px-1.5 py-0.5 font-mono text-[11px] font-bold text-rose-800 dark:bg-rose-900/50 dark:text-rose-200">
                        {c.cid}
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="font-medium text-foreground-900">{c.descricao}</p>
                        <p className="text-[10px] text-foreground-400">
                          {c.olho ? `${c.olho} · ` : ""}
                          {formatDate(c.registradoEm)} · {c.origem === "easydoctor" ? "EasyDoctor" : c.autorNome}
                        </p>
                      </div>
                    </li>
                  ))}
                </ul>
              )}

              <div className="mt-3 border-t border-background-100 pt-3">
                <p className="mb-1.5 text-[10px] font-semibold uppercase tracking-wider text-foreground-400">
                  Vincular novo CID-10
                </p>
                <div className="flex gap-1.5">
                  <select
                    aria-label="Selecionar CID-10"
                    value={cidInput}
                    onChange={(e) => setCidInput(e.target.value)}
                    className="min-w-0 flex-1 rounded-md border border-background-200 bg-background-50 px-2 py-1.5 text-xs text-foreground-800"
                  >
                    <option value="">Selecionar CID…</option>
                    {CATALOGO_CID10.map((c) => (
                      <option key={c.cid} value={c.cid}>
                        {c.cid} — {c.descricao}
                      </option>
                    ))}
                  </select>
                  <select
                    aria-label="Olho"
                    value={cidEye}
                    onChange={(e) => setCidEye(e.target.value as "AO" | "OD" | "OE")}
                    className="rounded-md border border-background-200 bg-background-50 px-1.5 py-1.5 text-xs text-foreground-800"
                  >
                    <option value="AO">AO</option>
                    <option value="OD">OD</option>
                    <option value="OE">OE</option>
                  </select>
                  <button
                    type="button"
                    disabled={!cidInput}
                    onClick={handleAddCid}
                    className="rounded-md bg-primary-500 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-primary-600 disabled:opacity-40"
                  >
                    +
                  </button>
                </div>
              </div>
            </div>
          </Card>

          <Card>
            <CardHeader title="Identificação & Contato" subtitle="Dados essenciais" />
            <dl className="grid grid-cols-2 gap-x-4 gap-y-2.5 p-4 text-xs">
              <div>
                <dt className="text-foreground-400">Nascimento</dt>
                <dd className="font-medium text-foreground-900">
                  {patient.dob ? `${formatDate(patient.dob)} (${age ?? "—"}a)` : "—"}
                </dd>
              </div>
              <div>
                <dt className="text-foreground-400">Prontuário (MRN)</dt>
                <dd className="font-mono font-semibold text-foreground-900">
                  {patient.medical_record_number || patient.id}
                </dd>
              </div>
              <div>
                <dt className="text-foreground-400">Telefone</dt>
                <dd className="font-medium text-foreground-900">{patient.phone || "—"}</dd>
              </div>
              <div>
                <dt className="text-foreground-400">Médico ref.</dt>
                <dd className="truncate font-medium text-foreground-900">{patient.physician || "—"}</dd>
              </div>
            </dl>
            <div className="flex flex-wrap gap-2 border-t border-background-100 px-4 py-3">
              <button
                type="button"
                onClick={onOpenExamsImages}
                className="inline-flex flex-1 items-center justify-center gap-1 rounded-md border border-background-200 px-2.5 py-1.5 text-xs font-medium text-foreground-700 hover:bg-background-100"
              >
                <i className="ri-scan-2-line text-primary-600" /> Exames & Comparar
              </button>
              <Link
                to={`/patients/${patient.id}/imaging`}
                className="inline-flex flex-1 items-center justify-center gap-1 rounded-md border border-background-200 px-2.5 py-1.5 text-xs font-medium text-foreground-700 hover:bg-background-100"
              >
                <i className="ri-focus-3-line text-primary-600" /> HEYEX / Viewer
              </Link>
            </div>
          </Card>
        </div>
      </div>

      <Timeline events={events} loading={eventsLoading} error={eventsError} />
    </div>
  );
}
