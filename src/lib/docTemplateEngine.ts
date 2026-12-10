export type No =
  | { t: "txt"; v: string }
  | { t: "var"; nome: string }
  | { t: "campo"; cod: string }
  | { t: "lista"; id: string; rotulo: string; opcoes: string[] }
  | { t: "livre"; id: string; rotulo: string; bulario?: boolean }
  | { t: "opc"; id: string; rotulo: string; filhos: No[] }
  | { t: "cond"; nome: string; op: string; valor: string; filhos: No[] }
  | { t: "rep"; id: string; rotulo: string; filhos: No[] };

export const VARIAVEIS = [
  "NOME", "SEXO", "ECIV", "IDDE", "DNSC", "NDIA", "NMES", "SMES", "NANO",
  "MDCO", "CCRM", "CPF", "FPAG", "CID", "TELF", "RESP", "PROF", "ELOG", "EBRO", "ECID",
] as const;

const ROTULO_VAR: Record<string, string> = {
  SEXO: "Sexo (M/F)",
  ECIV: "Estado civil (S/C/V/D)",
  CPF: "CPF",
  FPAG: "Convênio",
  CID: "CID-10",
  TELF: "Telefone",
  RESP: "Responsável",
  PROF: "Profissão",
  ELOG: "Endereço",
  EBRO: "Bairro",
  ECID: "Cidade",
  IDDE: "Idade",
  DNSC: "Data de nascimento",
  NOME: "Nome do paciente",
  MDCO: "Médico",
  CCRM: "CRM",
};

function dividir(s: string): [string, string] {
  let d = 0;
  for (let i = 0; i < s.length; i++) {
    const two = s.slice(i, i + 2);
    if (two === "<<" || two === "[[") { d++; i++; continue; }
    if (two === ">>" || two === "]]") { d--; i++; continue; }
    if (s[i] === "\\" && d === 0) return [s.slice(0, i), s.slice(i + 1)];
  }
  return [s, ""];
}

function fechamento(s: string, ini: number, _abre: string, fecha: string): number {
  let d = 0;
  for (let i = ini; i < s.length - 1; i++) {
    const two = s.slice(i, i + 2);
    if (two === "<<" || two === "[[") { d++; i++; continue; }
    if (two === ">>" || two === "]]") { d--; if (d === 0 && two === fecha) return i; i++; }
  }
  return -1;
}

export function parseModelo(texto: string, prefixo = "q"): No[] {
  const nos: No[] = [];
  let buf = "";
  let n = 0;
  const flush = () => { if (buf) { nos.push({ t: "txt", v: buf }); buf = ""; } };
  for (let i = 0; i < texto.length; i++) {
    const two = texto.slice(i, i + 2);
    if (two === "<<" || two === "[[") {
      const fim = fechamento(texto, i, two, two === "<<" ? ">>" : "]]");
      if (fim < 0) { buf += texto.slice(i); break; }
      flush();
      const [cab, corpo] = dividir(texto.slice(i + 2, fim));
      const id = `${prefixo}.${n++}`;
      const c = /^\s*\$([A-Za-z]{3,5})\$\s*(<>|>=|<=|=|>|<)\s*([^\\]*?)\s*$/.exec(cab);
      if (two === "[[") nos.push({ t: "rep", id, rotulo: cab.trim(), filhos: parseModelo(corpo, id) });
      else if (c) nos.push({ t: "cond", nome: c[1].toUpperCase(), op: c[2], valor: c[3], filhos: parseModelo(corpo, id) });
      else nos.push({ t: "opc", id, rotulo: cab.trim(), filhos: parseModelo(corpo, id) });
      i = fim + 1;
      continue;
    }
    if (texto[i] === "$") {
      const fim = texto.indexOf("$", i + 1);
      const tok = fim > i ? texto.slice(i + 1, fim) : "";
      if (fim < 0 || !tok || tok.includes("\n") || tok.length > 120) { buf += texto[i]; continue; }
      flush();
      const id = `${prefixo}.${n++}`;
      const partes = tok.split(";");
      const chave = partes[0].trim().toUpperCase();
      if ((VARIAVEIS as readonly string[]).includes(tok.trim().toUpperCase())) nos.push({ t: "var", nome: tok.trim().toUpperCase() });
      else if (/^o\w+$/i.test(tok.trim())) nos.push({ t: "campo", cod: tok.trim() });
      else if (chave === "LISTA" && partes.length >= 3) {
        nos.push({ t: "lista", id, rotulo: partes[1].trim(), opcoes: partes.slice(2).map((o) => o.trim()).filter(Boolean) });
      } else if (chave === "BULARIO") {
        nos.push({ t: "livre", id, rotulo: (partes[1] ?? "Medicamento").trim(), bulario: true });
      } else {
        nos.push({ t: "livre", id, rotulo: tok.trim() });
      }
      i = fim;
      continue;
    }
    buf += texto[i];
  }
  flush();
  return nos;
}

export interface ContextoDoc {
  vars: Partial<Record<string, string>>;
  campos: Record<string, string>;
}
export type RespostasDoc = Record<string, string | boolean | number | undefined>;
export interface PerguntaDoc {
  id: string;
  tipo: "opcional" | "lista" | "texto" | "repeticao" | "variavel";
  rotulo: string;
  opcoes?: string[];
  dentroDe?: string;
}

const rot = (r: string, suf: string) => (suf ? r.replace(/#/g, suf.split("#").pop() ?? "") : r);

function valorVar(nome: string, ctx: ContextoDoc, resp: RespostasDoc): string {
  return (ctx.vars[nome] ?? (resp[`var.${nome}`] as string | undefined) ?? "").toString();
}

export function condicaoDoc(no: Extract<No, { t: "cond" }>, ctx: ContextoDoc, resp: RespostasDoc): boolean {
  const v = valorVar(no.nome, ctx, resp).trim();
  if (!v) return false;
  const alvo = no.valor.replace(/\*$/, "");
  const prefixo = no.valor.endsWith("*");
  const num = (x: string) => Number(x.replace(",", "."));
  switch (no.op) {
    case "=": return prefixo ? v.toUpperCase().startsWith(alvo.toUpperCase()) : v.toUpperCase() === alvo.toUpperCase();
    case "<>": return prefixo ? !v.toUpperCase().startsWith(alvo.toUpperCase()) : v.toUpperCase() !== alvo.toUpperCase();
    case ">": return num(v) > num(alvo);
    case "<": return num(v) < num(alvo);
    case ">=": return num(v) >= num(alvo);
    case "<=": return num(v) <= num(alvo);
    default: return false;
  }
}

export function perguntasDoc(
  nos: No[],
  ctx: ContextoDoc,
  resp: RespostasDoc,
  sufixo = "",
  dentroDe?: string,
  acc: PerguntaDoc[] = [],
  vistos = new Set<string>()
): PerguntaDoc[] {
  const add = (p: PerguntaDoc) => { if (!vistos.has(p.id)) { vistos.add(p.id); acc.push(p); } };
  for (const no of nos) {
    if (no.t === "var" && !ctx.vars[no.nome]) {
      add({ id: `var.${no.nome}`, tipo: "variavel", rotulo: ROTULO_VAR[no.nome] ?? no.nome });
    } else if (no.t === "cond") {
      if (!ctx.vars[no.nome]) add({ id: `var.${no.nome}`, tipo: "variavel", rotulo: ROTULO_VAR[no.nome] ?? no.nome });
      if (condicaoDoc(no, ctx, resp)) perguntasDoc(no.filhos, ctx, resp, sufixo, dentroDe, acc, vistos);
    } else if (no.t === "lista") {
      add({ id: no.id + sufixo, tipo: "lista", rotulo: rot(no.rotulo, sufixo), opcoes: no.opcoes, dentroDe });
    } else if (no.t === "livre") {
      add({ id: no.id + sufixo, tipo: "texto", rotulo: rot(no.rotulo, sufixo), dentroDe });
    } else if (no.t === "opc") {
      add({ id: no.id + sufixo, tipo: "opcional", rotulo: rot(no.rotulo, sufixo), dentroDe });
      if (resp[no.id + sufixo]) perguntasDoc(no.filhos, ctx, resp, sufixo, no.id + sufixo, acc, vistos);
    } else if (no.t === "rep") {
      add({ id: no.id, tipo: "repeticao", rotulo: no.rotulo, dentroDe });
      const n = Math.max(0, Math.min(20, Number(resp[no.id] ?? 0) || 0));
      for (let k = 1; k <= n; k++) perguntasDoc(no.filhos, ctx, resp, `${sufixo}#${k}`, no.id, acc, vistos);
    }
  }
  return acc;
}

export function renderizarDoc(nos: No[], ctx: ContextoDoc, resp: RespostasDoc, sufixo = ""): string {
  let out = "";
  const idx = sufixo.split("#").pop() ?? "";
  for (const no of nos) {
    if (no.t === "txt") out += sufixo ? no.v.replace(/#/g, idx) : no.v;
    else if (no.t === "var") out += valorVar(no.nome, ctx, resp);
    else if (no.t === "campo") out += ctx.campos[no.cod] ?? "";
    else if (no.t === "lista" || no.t === "livre") out += (resp[no.id + sufixo] ?? "").toString();
    else if (no.t === "cond") { if (condicaoDoc(no, ctx, resp)) out += renderizarDoc(no.filhos, ctx, resp, sufixo); }
    else if (no.t === "opc") { if (resp[no.id + sufixo]) out += renderizarDoc(no.filhos, ctx, resp, sufixo); }
    else if (no.t === "rep") {
      const n = Math.max(0, Math.min(20, Number(resp[no.id] ?? 0) || 0));
      for (let k = 1; k <= n; k++) out += renderizarDoc(no.filhos, ctx, resp, `${sufixo}#${k}`);
    }
  }
  return out;
}

export function finalizarDoc(texto: string): string {
  return texto.replace(/[ \t]+\n/g, "\n").replace(/\n{3,}/g, "\n\n").trim();
}

const MESES = [
  "janeiro", "fevereiro", "março", "abril", "maio", "junho",
  "julho", "agosto", "setembro", "outubro", "novembro", "dezembro",
];

export function variaveisDeData(d: Date): Record<string, string> {
  return {
    NDIA: String(d.getDate()).padStart(2, "0"),
    NMES: String(d.getMonth() + 1).padStart(2, "0"),
    SMES: MESES[d.getMonth()],
    NANO: String(d.getFullYear()),
  };
}

export function printClinicalDocument(opts: {
  titulo: string;
  pacienteNome: string;
  texto: string;
  medicoNome: string;
  medicoCrm?: string | null;
  emitidoEm: string;
}) {
  const win = window.open("", "_blank", "width=820,height=960");
  if (!win) return;
  const esc = (s: string) =>
    s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  win.document.write(`<!doctype html>
<html lang="pt-BR">
<head>
<meta charset="utf-8" />
<title>${esc(opts.titulo)} — ${esc(opts.pacienteNome)}</title>
<style>
  body { font-family: 'Manrope', system-ui, sans-serif; color: #1e293b; margin: 48px; line-height: 1.55; }
  header { border-bottom: 2px solid #0d9488; padding-bottom: 12px; margin-bottom: 24px; display: flex; justify-content: space-between; align-items: flex-end; }
  .brand { font-weight: 700; font-size: 16px; color: #0f766e; letter-spacing: 0.04em; }
  .meta { font-size: 12px; color: #64748b; text-align: right; }
  h1 { font-size: 18px; margin: 0 0 16px; }
  pre { font-family: inherit; white-space: pre-wrap; font-size: 14px; margin: 0; }
  footer { margin-top: 48px; border-top: 1px solid #cbd5e1; padding-top: 16px; text-align: center; font-size: 13px; }
  @media print { body { margin: 24px; } }
</style>
</head>
<body>
  <header>
    <div>
      <div class="brand">OCULAR CLINICAL WORKSPACE</div>
      <div style="font-size:12px;color:#475569;">Documento Clínico · Ambiente de Homologação (Dados Sintéticos)</div>
    </div>
    <div class="meta">
      <div>Paciente: <strong>${esc(opts.pacienteNome)}</strong></div>
      <div>Emitido em: ${esc(new Date(opts.emitidoEm).toLocaleString("pt-BR"))}</div>
    </div>
  </header>
  <h1>${esc(opts.titulo)}</h1>
  <pre>${esc(opts.texto)}</pre>
  <footer>
    <strong>${esc(opts.medicoNome)}</strong>${opts.medicoCrm ? ` · ${esc(opts.medicoCrm)}` : ""}
  </footer>
  <script>window.onload = () => setTimeout(() => window.print(), 200);</script>
</body>
</html>`);
  win.document.close();
}
