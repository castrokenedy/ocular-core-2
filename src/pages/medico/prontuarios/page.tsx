import { useEffect, useRef, useState, type FormEvent } from "react";
import { Navigate } from "react-router-dom";
import Card, { CardHeader } from "@/components/base/Card";
import PageHeader from "@/components/feature/PageHeader";
import { useAuth } from "@/hooks/useAuth";
import { buscarPacientes, carregarProntuario, carregarResumo, prontuarioErpHabilitado,
  type Paciente, type Prontuario, type ResumoPaciente } from "./erp";

const botao = "rounded-md border border-background-200 px-3 py-2 text-sm font-medium hover:bg-background-100 disabled:opacity-50";

function dataBr(data: string | null | undefined) {
  return data ? data.slice(0, 10).split("-").reverse().join("/") : "Sem registro";
}

function mensagem(erro: unknown) {
  return erro instanceof Error && !(erro instanceof TypeError) ? erro.message : "Não foi possível conectar ao ERP.";
}

function Resumo({ resumo }: { resumo: ResumoPaciente }) {
  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <Card>
        <CardHeader title="Consultas registradas" subtitle={`Dados até ${dataBr(resumo.dados_ate)}`} />
        <dl className="grid grid-cols-2 gap-3 p-5 text-sm">
          <div><dt>Última consulta</dt><dd className="font-semibold">{dataBr(resumo.consultas.ultima?.data)}</dd></div>
          <div><dt>Próxima consulta</dt><dd className="font-semibold">{dataBr(resumo.consultas.proxima?.data)}</dd></div>
        </dl>
      </Card>
      <Card>
        <CardHeader title="Diagnósticos registrados" />
        <ul className="space-y-2 p-5 text-sm">
          {resumo.diagnosticos.map((item) => <li key={item.referencia.id}>{item.cid} · {item.descricao}</li>)}
          {resumo.diagnosticos.length === 0 && <li>Sem diagnóstico no resumo.</li>}
        </ul>
      </Card>
      <Card>
        <CardHeader title="Medições mais recentes" />
        <div className="overflow-x-auto p-5 text-sm">
          {resumo.medicoes.length === 0 ? <p>Sem medições no resumo.</p> : (
            <table className="w-full text-left">
              <thead><tr><th scope="col">Medida</th><th scope="col">OD</th><th scope="col">OE</th></tr></thead>
              <tbody>{resumo.medicoes.map((medida) => (
                <tr key={medida.chave} className="border-t border-background-200">
                  <th scope="row" className="py-2 pr-3">{medida.rotulo} ({medida.unidade})</th>
                  {["od", "oe"].map((olho) => {
                    const ponto = medida.recente[olho as "od" | "oe"];
                    return <td key={olho} className="p-2">{ponto ? `${ponto.valor.toLocaleString("pt-BR")} · ${dataBr(ponto.data)}` : "—"}</td>;
                  })}
                </tr>
              ))}</tbody>
            </table>
          )}
        </div>
      </Card>
      {resumo.lacunas.length > 0 && (
        <Card>
          <CardHeader title="Limites dos dados disponíveis" />
          <ul className="space-y-2 p-5 text-sm">
            {resumo.lacunas.map((lacuna) => <li key={lacuna.codigo}>{lacuna.descricao}</li>)}
          </ul>
        </Card>
      )}
    </div>
  );
}

function Registros({ pagina, navegar }: { pagina: Prontuario; navegar: (offset: number) => void }) {
  const fim = pagina.offset + pagina.itens.length;
  return (
    <Card>
      <CardHeader title="Registros do prontuário" subtitle={`${pagina.total} registros no ERP`} />
      <div className="divide-y divide-background-200 px-5 text-sm">
        {pagina.itens.map((item) => (
          <article key={item.id} className="space-y-2 py-4">
            <h3 className="font-semibold">{dataBr(item.data)} · {item.pagina} · {item.origem === "erp" ? "ERP" : "EasyDoctor"}</h3>
            {item.texto && <p className="whitespace-pre-wrap break-words">{item.texto}</p>}
            {item.valores && <dl className="grid gap-2 sm:grid-cols-2">{Object.entries(item.valores).map(([campo, valor]) => (
              <div key={campo} className="flex flex-wrap gap-x-2"><dt className="font-medium">{campo}</dt><dd>{valor?.t ?? valor?.v ?? valor?.n ?? "—"}</dd></div>
            ))}</dl>}
          </article>
        ))}
        {pagina.itens.length === 0 && <p className="py-4">Sem registros nesta página.</p>}
      </div>
      {(pagina.offset > 0 || fim < pagina.total) && (
        <div className="flex gap-2 border-t border-background-200 p-4">
          <button className={botao} disabled={!pagina.offset} onClick={() => navegar(Math.max(0, pagina.offset - pagina.limite))}>Anterior</button>
          <button className={botao} disabled={fim >= pagina.total || !pagina.itens.length} onClick={() => navegar(pagina.offset + pagina.limite)}>Próxima</button>
        </div>
      )}
    </Card>
  );
}

function Ficha({ paciente, token, voltar }: { paciente: Paciente; token: string; voltar: () => void }) {
  const [aba, setAba] = useState<"resumo" | "prontuario">("resumo");
  const [offset, setOffset] = useState(0);
  const [resumo, setResumo] = useState<ResumoPaciente | null>(null);
  const [prontuario, setProntuario] = useState<Prontuario | null>(null);
  const [erro, setErro] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    setResumo(null);
    setProntuario(null);
    setErro("");
    const leitura = aba === "resumo"
      ? carregarResumo(paciente.paciente_id, token, signal).then((dados) => { if (!signal.aborted) setResumo(dados); })
      : carregarProntuario(paciente.paciente_id, offset, token, signal).then((dados) => { if (!signal.aborted) setProntuario(dados); });
    void leitura.catch((e: unknown) => { if (!signal.aborted) setErro(mensagem(e)); });
    return () => controller.abort();
  }, [aba, offset, paciente.paciente_id, token]);

  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div><h2 className="text-xl font-semibold">{paciente.nome}</h2><p className="text-sm">Nascimento {dataBr(paciente.data_nascimento)}</p></div>
        <button className={botao} onClick={voltar}>Voltar à busca</button>
      </div>
      <div className="flex gap-2" aria-label="Dados do paciente">
        <button className={botao} aria-pressed={aba === "resumo"} onClick={() => setAba("resumo")}>Resumo clínico</button>
        <button className={botao} aria-pressed={aba === "prontuario"} onClick={() => setAba("prontuario")}>Prontuário</button>
      </div>
      {erro && <p role="alert">{erro}</p>}
      {!erro && !(aba === "resumo" ? resumo : prontuario) && <p role="status">Consultando o ERP…</p>}
      {aba === "resumo" && resumo && <Resumo resumo={resumo} />}
      {aba === "prontuario" && prontuario && <Registros pagina={prontuario} navegar={setOffset} />}
    </section>
  );
}

function Busca({ token }: { token: string }) {
  const [texto, setTexto] = useState("");
  const [itens, setItens] = useState<Paciente[] | null>(null);
  const [paciente, setPaciente] = useState<Paciente | null>(null);
  const [erro, setErro] = useState("");
  const [buscando, setBuscando] = useState(false);
  const requisicao = useRef<AbortController | null>(null);
  useEffect(() => () => requisicao.current?.abort(), []);

  async function buscar(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (buscando) return;
    setItens(null);
    setErro("");
    const termo = texto.trim();
    if ((termo.match(/\p{L}/gu) ?? []).length < 3) {
      setErro("Digitar pelo menos três letras do nome.");
      return;
    }
    const controller = new AbortController();
    requisicao.current = controller;
    setBuscando(true);
    try {
      const resultado = await buscarPacientes(termo, token, controller.signal);
      if (!controller.signal.aborted) setItens(resultado);
    } catch (e: unknown) {
      if (!controller.signal.aborted) setErro(mensagem(e));
    } finally {
      if (!controller.signal.aborted) setBuscando(false);
    }
  }

  if (paciente) return <Ficha key={paciente.paciente_id} paciente={paciente} token={token} voltar={() => setPaciente(null)} />;

  return (
    <Card>
      <CardHeader title="Buscar paciente" />
      <div className="space-y-4 p-5">
        <form className="flex flex-wrap items-end gap-2" onSubmit={buscar}>
          <label className="flex min-w-56 flex-1 flex-col gap-1 text-sm font-medium">
            Nome do paciente
            <input value={texto} onChange={(e) => setTexto(e.target.value)} maxLength={80} autoComplete="off"
              className="rounded-md border border-background-200 bg-background-50 px-3 py-2 text-foreground-950" />
          </label>
          <button type="submit" className={botao} disabled={buscando}>Buscar</button>
        </form>
        {buscando && <p role="status">Buscando pacientes…</p>}
        {erro && <p role="alert">{erro}</p>}
        {itens?.length === 0 && <p>Não há pacientes vinculados que correspondam à busca.</p>}
        {itens && itens.length > 0 && (
          <ul className="space-y-2">{itens.map((item) => (
            <li key={item.paciente_id}><button className={`${botao} w-full text-left`} onClick={() => setPaciente(item)}>
              {item.nome} <span className="ml-2 text-foreground-500">{dataBr(item.data_nascimento)}</span>
            </button></li>
          ))}</ul>
        )}
      </div>
    </Card>
  );
}

export default function ProntuariosErpPage() {
  const { session, loading } = useAuth();
  if (!prontuarioErpHabilitado) return <Navigate to="/medico" replace />;
  return (
    <>
      <PageHeader crumbs={[{ label: "Portal Médico", to: "/medico" }]} title="Prontuários do ERP" />
      {loading && <p role="status">Verificando a sessão…</p>}
      {!loading && session && <Busca key={session.user.id} token={session.access_token} />}
    </>
  );
}
