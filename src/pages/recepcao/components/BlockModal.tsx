import { useState } from "react";
import { DEMO_PHYSICIANS } from "@/config/demoSession";
import {
  EQUIPAMENTOS_AGENDA,
  SALAS_CLINICAS,
  createBlock,
} from "@/mocks/synthetic/clinicalWorkspaceStore";

interface BlockModalProps {
  open: boolean;
  defaultDate: string;
  onClose: () => void;
  onCreated: (msg: string) => void;
}

export default function BlockModal({ open, defaultDate, onClose, onCreated }: BlockModalProps) {
  const [escopo, setEscopo] = useState<"medico" | "sala" | "equipamento">("medico");
  const [recursoNome, setRecursoNome] = useState<string>(DEMO_PHYSICIANS[0].name);
  const [data, setData] = useState(defaultDate);
  const [horaInicio, setHoraInicio] = useState("12:00");
  const [horaFim, setHoraFim] = useState("13:30");
  const [motivo, setMotivo] = useState("Centro Cirúrgico / Procedimento Externo");

  if (!open) return null;

  const resourceOptions =
    escopo === "medico"
      ? DEMO_PHYSICIANS.map((m) => m.name)
      : escopo === "sala"
        ? SALAS_CLINICAS.map((s) => s.nome)
        : EQUIPAMENTOS_AGENDA.map((e) => e.nome);

  const handleScopeChange = (nextScope: "medico" | "sala" | "equipamento") => {
    setEscopo(nextScope);
    if (nextScope === "medico") setRecursoNome(DEMO_PHYSICIANS[0].name);
    else if (nextScope === "sala") setRecursoNome(SALAS_CLINICAS[0].nome);
    else setRecursoNome(EQUIPAMENTOS_AGENDA[0].nome);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!data || !horaInicio || !horaFim || horaFim <= horaInicio) return;
    createBlock({
      data,
      horaInicio,
      horaFim,
      escopo,
      recursoNome,
      motivo: motivo.trim() || "Bloqueio operacional",
    });
    onCreated(`Bloqueio registrado para ${recursoNome} (${horaInicio}–${horaFim}).`);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-foreground-950/45 p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md rounded-xl border border-background-200 bg-background-50 p-5 shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between border-b border-background-200 pb-3">
          <div>
            <h3 className="font-heading text-base font-bold text-foreground-950">Bloqueio de Horário</h3>
            <p className="text-xs text-foreground-500">
              Impede agendamentos regulares para médico, sala ou equipamento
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

        <form onSubmit={handleSubmit} className="mt-4 space-y-3">
          <div className="grid grid-cols-3 gap-1.5">
            {(
              [
                { k: "medico", label: "Médico" },
                { k: "sala", label: "Sala" },
                { k: "equipamento", label: "Equipamento" },
              ] as const
            ).map((opt) => (
              <button
                key={opt.k}
                type="button"
                onClick={() => handleScopeChange(opt.k)}
                className={`rounded-md border py-1.5 text-xs font-semibold ${
                  escopo === opt.k
                    ? "border-primary-500 bg-primary-50 text-primary-800"
                    : "border-background-200 text-foreground-600"
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <label className="block text-xs">
            <span className="mb-1 block font-semibold text-foreground-700">Recurso</span>
            <select
              value={recursoNome}
              onChange={(e) => setRecursoNome(e.target.value)}
              className="w-full rounded-md border border-background-200 bg-background-50 px-2.5 py-1.5 text-xs"
            >
              {resourceOptions.map((r) => (
                <option key={r} value={r}>
                  {r}
                </option>
              ))}
            </select>
          </label>

          <div className="grid grid-cols-3 gap-2">
            <label className="block text-xs">
              <span className="mb-1 block font-semibold text-foreground-700">Data</span>
              <input
                type="date"
                value={data}
                onChange={(e) => setData(e.target.value)}
                className="w-full rounded-md border border-background-200 bg-background-50 px-2 py-1.5 text-xs"
              />
            </label>
            <label className="block text-xs">
              <span className="mb-1 block font-semibold text-foreground-700">Início</span>
              <input
                type="time"
                value={horaInicio}
                onChange={(e) => setHoraInicio(e.target.value)}
                className="w-full rounded-md border border-background-200 bg-background-50 px-2 py-1.5 text-xs"
              />
            </label>
            <label className="block text-xs">
              <span className="mb-1 block font-semibold text-foreground-700">Fim</span>
              <input
                type="time"
                value={horaFim}
                onChange={(e) => setHoraFim(e.target.value)}
                className="w-full rounded-md border border-background-200 bg-background-50 px-2 py-1.5 text-xs"
              />
            </label>
          </div>

          <label className="block text-xs">
            <span className="mb-1 block font-semibold text-foreground-700">Motivo</span>
            <input
              type="text"
              value={motivo}
              onChange={(e) => setMotivo(e.target.value)}
              className="w-full rounded-md border border-background-200 bg-background-50 px-2.5 py-1.5 text-xs"
            />
          </label>

          <div className="flex justify-end gap-2 border-t border-background-200 pt-3">
            <button
              type="button"
              onClick={onClose}
              className="rounded-md border border-background-200 px-3 py-1.5 text-xs font-semibold text-foreground-700"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={horaFim <= horaInicio}
              className="rounded-md bg-primary-500 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-primary-600 disabled:opacity-40"
            >
              Registrar Bloqueio
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
