import { useMemo, useState } from "react";
import { DEMO_PHYSICIANS } from "@/config/demoSession";
import { detectarConflitos, type AgendamentoClinico } from "@/lib/agendaEngine";
import {
  CONVENIOS_SINTETICOS,
  EQUIPAMENTOS_AGENDA,
  PROCEDIMENTOS_SINTETICOS,
  SALAS_CLINICAS,
  createAppointment,
  getAllSyntheticPatients,
  quickCreatePatient,
  rescheduleAppointment,
  useClinicalWorkspaceStore,
} from "@/mocks/synthetic/clinicalWorkspaceStore";

interface BookingModalProps {
  open: boolean;
  editing?: AgendamentoClinico | null;
  defaults?: {
    data?: string;
    hora?: string;
    medicoNome?: string;
    salaNome?: string;
    equipamentoNome?: string | null;
    encaixe?: boolean;
  };
  onClose: () => void;
  onSaved: (msg: string) => void;
}

export default function BookingModal({
  open,
  editing,
  defaults,
  onClose,
  onSaved,
}: BookingModalProps) {
  const store = useClinicalWorkspaceStore();
  const extraCount = store.extraPatients.length;
  const allPatients = useMemo(() => {
    void extraCount;
    return getAllSyntheticPatients();
  }, [extraCount]);

  const [patientQuery, setPatientQuery] = useState(editing?.pacienteNome ?? "");
  const [selectedPatientId, setSelectedPatientId] = useState(editing?.pacienteId ?? "");
  const [showQuickCreate, setShowQuickCreate] = useState(false);
  const [quickName, setQuickName] = useState("");
  const [quickPhone, setQuickPhone] = useState("");
  const [quickDob, setQuickDob] = useState("");
  const [quickSex, setQuickSex] = useState<"M" | "F">("F");

  const [data, setData] = useState(editing?.data ?? defaults?.data ?? "");
  const [hora, setHora] = useState(editing?.hora ?? defaults?.hora ?? "09:00");
  const [duracaoMin, setDuracaoMin] = useState(editing?.duracaoMin ?? 20);
  const [medicoNome, setMedicoNome] = useState(
    editing?.medicoNome ?? defaults?.medicoNome ?? DEMO_PHYSICIANS[0].name
  );
  const [salaNome, setSalaNome] = useState(
    editing?.salaNome ?? defaults?.salaNome ?? SALAS_CLINICAS[0].nome
  );
  const [equipamentoNome, setEquipamentoNome] = useState(
    editing?.equipamentoNome ?? defaults?.equipamentoNome ?? ""
  );
  const [procedimento, setProcedimento] = useState(
    editing?.procedimento ?? PROCEDIMENTOS_SINTETICOS[0].nome
  );
  const [convenio, setConvenio] = useState(editing?.convenio ?? CONVENIOS_SINTETICOS[1]);
  const [observacao, setObservacao] = useState(editing?.observacao ?? "");
  const [encaixe, setEncaixe] = useState(Boolean(editing?.encaixe ?? defaults?.encaixe));

  const matchingPatients = useMemo(() => {
    const q = patientQuery.trim().toLowerCase();
    if (!q) return allPatients.slice(0, 6);
    return allPatients
      .filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          (p.medical_record_number ?? "").toLowerCase().includes(q) ||
          (p.phone ?? "").toLowerCase().includes(q)
      )
      .slice(0, 8);
  }, [allPatients, patientQuery]);

  if (!open) return null;

  const selectedPatient = allPatients.find((p) => p.id === selectedPatientId) ?? null;

  const conflitos = detectarConflitos(
    {
      id: editing?.id,
      data,
      hora,
      duracaoMin,
      medicoNome,
      salaNome,
      equipamentoNome: equipamentoNome || null,
      pacienteId: selectedPatientId || "NONE",
    },
    store.agendamentos,
    store.bloqueios
  );

  const hasHardBlock = conflitos.some((c) => c.tipo === "bloqueio");
  const canSubmit =
    Boolean(selectedPatientId) &&
    Boolean(data) &&
    Boolean(hora) &&
    (conflitos.length === 0 || (encaixe && !hasHardBlock));

  const handleQuickCreatePatient = () => {
    if (!quickName.trim()) return;
    const p = quickCreatePatient({
      name: quickName.trim(),
      phone: quickPhone.trim() || undefined,
      dob: quickDob || undefined,
      sex: quickSex,
    });
    setSelectedPatientId(p.id);
    setPatientQuery(p.name);
    setShowQuickCreate(false);
    setQuickName("");
    setQuickPhone("");
    setQuickDob("");
  };

  const handleProcedureChange = (procName: string) => {
    setProcedimento(procName);
    const meta = PROCEDIMENTOS_SINTETICOS.find((p) => p.nome === procName);
    if (meta) {
      setDuracaoMin(meta.duracao);
      if (meta.eq) setEquipamentoNome(meta.eq);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!canSubmit || !selectedPatient) return;

    const salaObj = SALAS_CLINICAS.find((s) => s.nome === salaNome) ?? SALAS_CLINICAS[0];
    const eqObj = EQUIPAMENTOS_AGENDA.find((eq) => eq.nome === equipamentoNome) ?? null;

    if (editing) {
      rescheduleAppointment(editing.id, {
        data,
        hora,
        duracaoMin,
        medicoNome,
        salaId: salaObj.id,
        salaNome: salaObj.nome,
        equipamentoId: eqObj?.id ?? null,
        equipamentoNome: eqObj?.nome ?? null,
        observacao: observacao.trim() || null,
      });
      onSaved(`Consulta de ${selectedPatient.name} remarcada para ${data.split("-").reverse().join("/")} às ${hora}.`);
    } else {
      createAppointment({
        data,
        hora,
        duracaoMin,
        pacienteId: selectedPatient.id,
        pacienteNome: selectedPatient.name,
        pacienteMrn: selectedPatient.medical_record_number ?? selectedPatient.id,
        pacienteTelefone: selectedPatient.phone ?? undefined,
        medicoNome,
        salaId: salaObj.id,
        salaNome: salaObj.nome,
        equipamentoId: eqObj?.id ?? null,
        equipamentoNome: eqObj?.nome ?? null,
        procedimento,
        convenio,
        encaixe,
        observacao: observacao.trim() || null,
        status: "agendado",
      });
      onSaved(
        `${encaixe ? "Encaixe" : "Agendamento"} registrado para ${selectedPatient.name} às ${hora} (${medicoNome}).`
      );
    }
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-foreground-950/45 p-4"
      onClick={onClose}
    >
      <div
        className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-xl border border-background-200 bg-background-50 p-5 shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between border-b border-background-200 pb-3">
          <div>
            <h3 className="font-heading text-lg font-bold text-foreground-950">
              {editing ? "Remarcar Consulta / Procedimento" : encaixe ? "Novo Encaixe" : "Novo Agendamento"}
            </h3>
            <p className="text-xs text-foreground-500">
              Validação automática de conflitos por médico, sala, equipamento, paciente e bloqueios
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded p-1 text-foreground-400 hover:bg-background-100"
          >
            <i className="ri-close-line text-lg" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          {/* Seleção ou Cadastro Rápido de Paciente */}
          {!editing && (
            <div className="rounded-lg border border-background-200 bg-background-100/40 p-3">
              <div className="flex items-center justify-between gap-2">
                <label className="text-xs font-bold uppercase tracking-wider text-foreground-500">
                  Paciente
                </label>
                <button
                  type="button"
                  onClick={() => setShowQuickCreate((v) => !v)}
                  className="text-xs font-semibold text-primary-600 hover:underline"
                >
                  {showQuickCreate ? "Voltar à busca" : "+ Cadastro rápido"}
                </button>
              </div>

              {showQuickCreate ? (
                <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-2">
                  <input
                    type="text"
                    placeholder="Nome completo *"
                    value={quickName}
                    onChange={(e) => setQuickName(e.target.value)}
                    className="rounded-md border border-background-200 bg-background-50 px-2.5 py-1.5 text-xs sm:col-span-2"
                  />
                  <input
                    type="text"
                    placeholder="Telefone / WhatsApp"
                    value={quickPhone}
                    onChange={(e) => setQuickPhone(e.target.value)}
                    className="rounded-md border border-background-200 bg-background-50 px-2.5 py-1.5 text-xs"
                  />
                  <div className="flex gap-1.5">
                    <input
                      type="date"
                      value={quickDob}
                      onChange={(e) => setQuickDob(e.target.value)}
                      className="flex-1 rounded-md border border-background-200 bg-background-50 px-2 py-1.5 text-xs"
                    />
                    <select
                      value={quickSex}
                      onChange={(e) => setQuickSex(e.target.value as "M" | "F")}
                      className="rounded-md border border-background-200 bg-background-50 px-2 py-1.5 text-xs"
                    >
                      <option value="F">Fem</option>
                      <option value="M">Masc</option>
                    </select>
                  </div>
                  <div className="sm:col-span-2 flex justify-end">
                    <button
                      type="button"
                      disabled={!quickName.trim()}
                      onClick={handleQuickCreatePatient}
                      className="rounded-md bg-primary-500 px-3 py-1.5 text-xs font-semibold text-white hover:bg-primary-600 disabled:opacity-40"
                    >
                      Cadastrar e selecionar
                    </button>
                  </div>
                </div>
              ) : (
                <div className="mt-2 space-y-2">
                  <input
                    type="text"
                    value={patientQuery}
                    onChange={(e) => {
                      setPatientQuery(e.target.value);
                      if (selectedPatientId) setSelectedPatientId("");
                    }}
                    placeholder="Buscar paciente por nome, MRN ou telefone…"
                    className="w-full rounded-md border border-background-200 bg-background-50 px-3 py-1.5 text-xs"
                  />
                  {selectedPatient ? (
                    <div className="flex items-center justify-between rounded-md border border-primary-300 bg-primary-50 px-3 py-2 text-xs">
                      <div>
                        <span className="font-bold text-foreground-950">{selectedPatient.name}</span>
                        <span className="ml-2 font-mono text-foreground-500">
                          MRN {selectedPatient.medical_record_number ?? selectedPatient.id}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedPatientId("");
                          setPatientQuery("");
                        }}
                        className="font-semibold text-primary-700 hover:underline"
                      >
                        Trocar
                      </button>
                    </div>
                  ) : (
                    <div className="max-h-32 divide-y divide-background-100 overflow-y-auto rounded-md border border-background-200 bg-background-50">
                      {matchingPatients.map((p) => (
                        <button
                          key={p.id}
                          type="button"
                          onClick={() => {
                            setSelectedPatientId(p.id);
                            setPatientQuery(p.name);
                          }}
                          className="flex w-full items-center justify-between px-3 py-1.5 text-left text-xs hover:bg-background-100"
                        >
                          <span className="font-medium text-foreground-900">{p.name}</span>
                          <span className="font-mono text-[11px] text-foreground-400">
                            {p.medical_record_number ?? p.id}
                          </span>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <label className="block text-xs">
              <span className="mb-1 block font-semibold text-foreground-700">Data *</span>
              <input
                type="date"
                required
                value={data}
                onChange={(e) => setData(e.target.value)}
                className="w-full rounded-md border border-background-200 bg-background-50 px-2.5 py-1.5 text-xs"
              />
            </label>
            <label className="block text-xs">
              <span className="mb-1 block font-semibold text-foreground-700">Horário *</span>
              <input
                type="time"
                required
                value={hora}
                onChange={(e) => setHora(e.target.value)}
                className="w-full rounded-md border border-background-200 bg-background-50 px-2.5 py-1.5 text-xs"
              />
            </label>
            <label className="block text-xs">
              <span className="mb-1 block font-semibold text-foreground-700">Duração (min)</span>
              <select
                value={duracaoMin}
                onChange={(e) => setDuracaoMin(Number(e.target.value))}
                className="w-full rounded-md border border-background-200 bg-background-50 px-2.5 py-1.5 text-xs"
              >
                {[15, 20, 25, 30, 45, 60].map((m) => (
                  <option key={m} value={m}>
                    {m} min
                  </option>
                ))}
              </select>
            </label>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <label className="block text-xs">
              <span className="mb-1 block font-semibold text-foreground-700">Médico</span>
              <select
                value={medicoNome}
                onChange={(e) => setMedicoNome(e.target.value)}
                className="w-full rounded-md border border-background-200 bg-background-50 px-2.5 py-1.5 text-xs"
              >
                {DEMO_PHYSICIANS.map((m) => (
                  <option key={m.name} value={m.name}>
                    {m.name}
                  </option>
                ))}
              </select>
            </label>
            <label className="block text-xs">
              <span className="mb-1 block font-semibold text-foreground-700">Sala / Consultório</span>
              <select
                value={salaNome}
                onChange={(e) => setSalaNome(e.target.value)}
                className="w-full rounded-md border border-background-200 bg-background-50 px-2.5 py-1.5 text-xs"
              >
                {SALAS_CLINICAS.map((s) => (
                  <option key={s.id} value={s.nome}>
                    {s.nome} ({s.tipo})
                  </option>
                ))}
              </select>
            </label>
            <label className="block text-xs">
              <span className="mb-1 block font-semibold text-foreground-700">Equipamento (opcional)</span>
              <select
                value={equipamentoNome}
                onChange={(e) => setEquipamentoNome(e.target.value)}
                className="w-full rounded-md border border-background-200 bg-background-50 px-2.5 py-1.5 text-xs"
              >
                <option value="">Nenhum</option>
                {EQUIPAMENTOS_AGENDA.map((eq) => (
                  <option key={eq.id} value={eq.nome}>
                    {eq.nome}
                  </option>
                ))}
              </select>
            </label>
          </div>

          {!editing && (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <label className="block text-xs">
                <span className="mb-1 block font-semibold text-foreground-700">Procedimento</span>
                <select
                  value={procedimento}
                  onChange={(e) => handleProcedureChange(e.target.value)}
                  className="w-full rounded-md border border-background-200 bg-background-50 px-2.5 py-1.5 text-xs"
                >
                  {PROCEDIMENTOS_SINTETICOS.map((p) => (
                    <option key={p.nome} value={p.nome}>
                      {p.nome} ({p.duracao} min)
                    </option>
                  ))}
                </select>
              </label>
              <label className="block text-xs">
                <span className="mb-1 block font-semibold text-foreground-700">Convênio</span>
                <select
                  value={convenio}
                  onChange={(e) => setConvenio(e.target.value)}
                  className="w-full rounded-md border border-background-200 bg-background-50 px-2.5 py-1.5 text-xs"
                >
                  {CONVENIOS_SINTETICOS.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </label>
            </div>
          )}

          <label className="block text-xs">
            <span className="mb-1 block font-semibold text-foreground-700">Observação para o médico / recepção</span>
            <input
              type="text"
              value={observacao}
              onChange={(e) => setObservacao(e.target.value)}
              placeholder="Ex.: Trazer receita anterior, urgência de visão turva…"
              className="w-full rounded-md border border-background-200 bg-background-50 px-2.5 py-1.5 text-xs"
            />
          </label>

          {/* Alerta de conflitos */}
          {conflitos.length > 0 && (
            <div className="rounded-lg border border-rose-300 bg-rose-50 p-3 text-xs text-rose-900">
              <p className="font-bold">
                <i className="ri-error-warning-line mr-1" />
                {conflitos.length} conflito(s) detectado(s) neste horário:
              </p>
              <ul className="mt-1 list-disc pl-5 space-y-0.5">
                {conflitos.map((c, idx) => (
                  <li key={idx}>{c.mensagem}</li>
                ))}
              </ul>
            </div>
          )}

          {!editing && (
            <label className="flex cursor-pointer items-center gap-2 text-xs font-medium text-foreground-700">
              <input
                type="checkbox"
                checked={encaixe}
                onChange={(e) => setEncaixe(e.target.checked)}
              />
              Autorizar como <strong>Encaixe</strong> (permite sobreposição de horário de médico/sala)
            </label>
          )}

          <div className="flex justify-end gap-2 border-t border-background-200 pt-3">
            <button
              type="button"
              onClick={onClose}
              className="rounded-md border border-background-200 px-3.5 py-1.5 text-xs font-semibold text-foreground-700"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={!canSubmit}
              className="rounded-md bg-primary-500 px-4 py-1.5 text-xs font-semibold text-white hover:bg-primary-600 disabled:opacity-40"
            >
              {editing ? "Salvar remarcação" : encaixe ? "Confirmar Encaixe" : "Confirmar Agendamento"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
