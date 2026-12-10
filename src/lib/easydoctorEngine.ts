import rawCatalog from "@/data/easydoctorCatalog.json";

export type EspecialidadeProntuario =
  | "consulta"
  | "glaucoma"
  | "retina"
  | "cornea"
  | "catarata"
  | "especialidades"
  | "cirurgia_laser"
  | "complementares";

export interface PaginaProntuarioMeta {
  codigo: string;
  descricao: string;
  tipo: "estruturada" | "texto";
  temporal: boolean;
  ordem: number;
  visivelSecretaria: boolean;
  especialidade: EspecialidadeProntuario;
}

export interface CampoProntuarioMeta {
  pagina: string;
  codigo: string;
  descricao: string;
  ordem: number;
  nivel: number;
  negrito: boolean;
  opcoes: string | null;
}

export interface ModeloDocumentoMeta {
  codigo: string;
  descricao: string;
  visivelSecretaria: boolean;
  texto: string;
}

export interface ValorCampo {
  t?: string | null;
  n?: number | null;
  v?: string | null;
}

export interface RegistroProntuario {
  id: string;
  pacienteId: string;
  pagina: string;
  data: string; // YYYY-MM-DD
  valores: Record<string, ValorCampo> | null;
  texto: string | null;
  origem: "easydoctor" | "ocular-erp";
  status: "assinado" | "rascunho";
  autorNome: string;
  autorCrm: string | null;
  criadoEm: string;
  atualizadoEm: string;
  finalizadoEm?: string | null;
  imutavel: boolean;
  /** Campos explicitamente confirmados pelo médico a partir de sugestão anterior. */
  confirmadosDeAnterior?: string[];
}

interface CatalogShape {
  paginas: PaginaProntuarioMeta[];
  campos: CampoProntuarioMeta[];
  modelos: ModeloDocumentoMeta[];
}

const catalog = rawCatalog as CatalogShape;

export const EASYDOCTOR_PAGINAS: PaginaProntuarioMeta[] = catalog.paginas;
export const EASYDOCTOR_CAMPOS: CampoProntuarioMeta[] = catalog.campos;
export const EASYDOCTOR_MODELOS: ModeloDocumentoMeta[] = catalog.modelos;

export const ESPECIALIDADES_META: {
  id: EspecialidadeProntuario;
  rotulo: string;
  curto: string;
  icone: string;
  descricao: string;
}[] = [
  {
    id: "consulta",
    rotulo: "Consulta Geral",
    curto: "Geral",
    icone: "ri-stethoscope-line",
    descricao: "Q.P./H.D.A., Pré-exame, Refração, Biomicroscopia, Fundoscopia, Conduta e Evolução",
  },
  {
    id: "glaucoma",
    rotulo: "Glaucoma",
    curto: "Glaucoma",
    icone: "ri-focus-3-line",
    descricao: "Glaucoma, Campimetria Visual, Paquimetria corneana e Tonografia",
  },
  {
    id: "retina",
    rotulo: "Retina & Vítreo",
    curto: "Retina",
    icone: "ri-eye-2-line",
    descricao: "Retina-DM, OCT, Spectralis, Microperimetria MP3 e Ecografia",
  },
  {
    id: "cornea",
    rotulo: "Córnea & LC",
    curto: "Córnea",
    icone: "ri-contrast-drop-2-line",
    descricao: "Topografia Corneana, Microscopia Especular, Lentes de Contato e Excimer Laser",
  },
  {
    id: "catarata",
    rotulo: "Catarata & Biometria",
    curto: "Catarata",
    icone: "ri-lens-line",
    descricao: "Biometria, Catarata, Follow-up, PAM e Pré-internação cirúrgica",
  },
  {
    id: "especialidades",
    rotulo: "Uveíte, Lacrimal & Estrabismo",
    curto: "Subespec.",
    icone: "ri-drop-line",
    descricao: "Filme e vias lacrimais, Uveíte, Ortóptica e Estrabológico",
  },
  {
    id: "cirurgia_laser",
    rotulo: "Cirurgias & Laser",
    curto: "Cirurgias",
    icone: "ri-flashlight-line",
    descricao: "Vitrectomia, Retinopexia, YAG, SLT, PDT, Laser verde, TTT e follow-ups",
  },
  {
    id: "complementares",
    rotulo: "Laboratório & Outros",
    curto: "Lab/Outros",
    icone: "ri-flask-line",
    descricao: "Exames complementares, Sangue, Coagulação, Diabetes, HLA e registros legados",
  },
];

export const PAGINAS_RAPIDAS_DEFAULT = ["oft30", "oft95", "oft60", "oft40", "oft50", "oft70", "oct01", "oft90", "oft97"];

export function getPaginaMeta(codigo: string): PaginaProntuarioMeta | undefined {
  return EASYDOCTOR_PAGINAS.find((p) => p.codigo === codigo);
}

export function getCamposPagina(codigo: string): CampoProntuarioMeta[] {
  return EASYDOCTOR_CAMPOS.filter((c) => c.pagina === codigo).sort(
    (a, b) => a.ordem - b.ordem || a.codigo.localeCompare(b.codigo)
  );
}

export interface ParsedOpcoes {
  modo: "single" | "multi" | "text";
  itens: string[];
}

export function parseOpcoesCampo(raw: string | null): ParsedOpcoes {
  if (!raw) return { modo: "text", itens: [] };
  const idx = raw.indexOf(":");
  if (idx < 0) return { modo: "text", itens: [] };
  const prefix = raw.slice(0, idx).trim().toUpperCase();
  const body = raw.slice(idx + 1);
  if (prefix === "SQL") {
    return {
      modo: "single",
      itens: [
        "Dr. Robert Chen",
        "Dra. Helena Vasconcelos",
        "Dr. David Williams",
        "Dra. Emily Carter",
        "Próprio / Encaminhamento externo",
      ],
    };
  }
  const itens = body
    .split(";")
    .map((s) => s.trim())
    .filter(Boolean);
  if (prefix === "LST") return { modo: "single", itens };
  if (prefix === "LSE") return { modo: "multi", itens };
  return { modo: "text", itens: [] };
}

export function valorExibivel(v: ValorCampo | undefined): string {
  if (!v) return "";
  if (v.t != null && v.t !== "") return v.t;
  if (v.n != null) return String(v.n).replace(".", ",");
  return v.v ?? "";
}

export function linearizarRegistro(
  reg: RegistroProntuario,
  campos: CampoProntuarioMeta[]
): { codigo: string; rotulo: string; valor: string; nivel: number; negrito: boolean }[] {
  if (!reg.valores) return [];
  const doCatalogo = campos
    .filter((c) => c.pagina === reg.pagina)
    .sort((a, b) => a.ordem - b.ordem || a.codigo.localeCompare(b.codigo));
  const linhas: { codigo: string; rotulo: string; valor: string; nivel: number; negrito: boolean }[] = [];
  for (const c of doCatalogo) {
    const val = valorExibivel(reg.valores[c.codigo]);
    if (val !== "") {
      linhas.push({
        codigo: c.codigo,
        rotulo: c.descricao,
        valor: val,
        nivel: c.nivel,
        negrito: c.negrito,
      });
    }
  }
  for (const k of Object.keys(reg.valores).sort()) {
    if (!doCatalogo.some((c) => c.codigo === k)) {
      const val = valorExibivel(reg.valores[k]);
      if (val !== "") {
        linhas.push({ codigo: k, rotulo: k, valor: val, nivel: 0, negrito: false });
      }
    }
  }
  return linhas;
}

export type EyeSide = "OD" | "OE" | "GERAL";

export interface StructuredSection {
  title: string;
  isEyeSplit: boolean;
  /** Quando isEyeSplit = true, campos pareados OD / OE lado a lado; caso contrário em generalFields. */
  pairedRows: { label: string; od?: CampoProntuarioMeta; oe?: CampoProntuarioMeta }[];
  generalFields: CampoProntuarioMeta[];
}

function isOdHeader(desc: string): boolean {
  const d = desc.trim().toUpperCase();
  return (
    d === "OLHO DIREITO" ||
    d === "OLHO DIREITO (R)" ||
    d.startsWith("OD - ") ||
    d.startsWith("OD —") ||
    d === "OD - ESPESSURA EM MICRA"
  );
}

function isOeHeader(desc: string): boolean {
  const d = desc.trim().toUpperCase();
  return (
    d === "OLHO ESQUERDO" ||
    d === "OLHO ESQUERDO (L)" ||
    d.startsWith("OE - ") ||
    d.startsWith("OE —") ||
    d === "OE - ESPESSURA EM MICRA"
  );
}

function stripEyeSuffix(desc: string): string {
  return desc
    .replace(/\s*[-–—]?\s*\((OD|OE)\)\s*$/i, "")
    .replace(/\s*[-–—]?\s*\b(OD|OE)\b\s*$/i, "")
    .replace(/\b(de|em)\s+(OD|OE)\b/gi, "")
    .replace(/\b(OD|OE)\b/g, "")
    .replace(/\s{2,}/g, " ")
    .trim();
}

function detectFieldEye(desc: string): EyeSide | null {
  const d = desc.trim();
  if (/\bOD\b|\(OD\)|Olho Direito/i.test(d)) return "OD";
  if (/\bOE\b|\(OE\)|Olho Esquerdo/i.test(d)) return "OE";
  return null;
}

/**
 * Organiza os campos de uma página EasyDoctor em seções clínicas limpas,
 * detectando automaticamente blocos OD / OE (seja por cabeçalho de seção
 * "OLHO DIREITO" / "OLHO ESQUERDO" ou por sufixos OD/OE nos campos)
 * para exibição lado a lado estilo ZEISS/Heidelberg.
 */
export function buildPageSections(paginaCodigo: string): StructuredSection[] {
  const campos = getCamposPagina(paginaCodigo);
  if (campos.length === 0) return [];

  // Estratégia 1: Detectar blocos explícitos de OLHO DIREITO / OLHO ESQUERDO
  const odList: CampoProntuarioMeta[] = [];
  const oeList: CampoProntuarioMeta[] = [];
  const preFields: CampoProntuarioMeta[] = [];
  const postFields: CampoProntuarioMeta[] = [];

  let currentBlock: "PRE" | "OD" | "OE" | "POST" = "PRE";
  let sawOdHeader = false;
  let sawOeHeader = false;

  for (const c of campos) {
    if (isOdHeader(c.descricao)) {
      currentBlock = "OD";
      sawOdHeader = true;
      continue;
    }
    if (isOeHeader(c.descricao)) {
      currentBlock = "OE";
      sawOeHeader = true;
      continue;
    }
    const inlineEye = detectFieldEye(c.descricao);
    if (currentBlock === "OE" && inlineEye === "OD") {
      // Campo pós-bloco (ex: PIO OD/OE no final da biomicroscopia)
      currentBlock = "POST";
    }
    if (currentBlock === "PRE") {
      if (inlineEye === "OD") odList.push(c);
      else if (inlineEye === "OE") oeList.push(c);
      else preFields.push(c);
    } else if (currentBlock === "OD") {
      if (inlineEye === "OE") oeList.push(c);
      else odList.push(c);
    } else if (currentBlock === "OE") {
      oeList.push(c);
    } else {
      if (inlineEye === "OD") odList.push(c);
      else if (inlineEye === "OE") oeList.push(c);
      else postFields.push(c);
    }
  }

  const sections: StructuredSection[] = [];
  if (preFields.length > 0) {
    sections.push({
      title: "Contexto e Parâmetros Gerais",
      isEyeSplit: false,
      pairedRows: [],
      generalFields: preFields,
    });
  }

  if ((sawOdHeader && sawOeHeader) || (odList.length > 0 && oeList.length > 0)) {
    const pairedRows: { label: string; od?: CampoProntuarioMeta; oe?: CampoProntuarioMeta }[] = [];
    const usedOe = new Set<string>();

    for (const odField of odList) {
      const normOd = stripEyeSuffix(odField.descricao).toLowerCase();
      let match = oeList.find(
        (oe) => !usedOe.has(oe.codigo) && stripEyeSuffix(oe.descricao).toLowerCase() === normOd
      );
      if (!match) {
        // fallback por similaridade de prefixo (ex: "Esférico p/ longe" vs "Esf. p/ longe")
        const prefix = normOd.slice(0, 8);
        match = oeList.find(
          (oe) => !usedOe.has(oe.codigo) && stripEyeSuffix(oe.descricao).toLowerCase().startsWith(prefix)
        );
      }
      if (match) usedOe.add(match.codigo);
      pairedRows.push({
        label: stripEyeSuffix(odField.descricao) || odField.descricao,
        od: odField,
        oe: match,
      });
    }

    for (const oeField of oeList) {
      if (!usedOe.has(oeField.codigo)) {
        pairedRows.push({
          label: stripEyeSuffix(oeField.descricao) || oeField.descricao,
          oe: oeField,
        });
      }
    }

    sections.push({
      title: "Avaliação Bilateral (OD / OE)",
      isEyeSplit: true,
      pairedRows,
      generalFields: [],
    });
  } else if (odList.length > 0 || oeList.length > 0) {
    sections.push({
      title: "Campos do Exame",
      isEyeSplit: false,
      pairedRows: [],
      generalFields: [...odList, ...oeList],
    });
  }

  if (postFields.length > 0) {
    sections.push({
      title: "Complemento e Observações",
      isEyeSplit: false,
      pairedRows: [],
      generalFields: postFields,
    });
  }

  if (sections.length === 0) {
    sections.push({
      title: "Campos",
      isEyeSplit: false,
      pairedRows: [],
      generalFields: campos,
    });
  }

  return sections;
}

/** Atalho "Normal / NDN": preenche apenas campos que possuem opção explícita "NDN", "Sem alterações", "Aplicada", "Boa", "Aberto", etc. */
export function buildNormalShortcutValues(paginaCodigo: string): Record<string, ValorCampo> {
  const campos = getCamposPagina(paginaCodigo);
  const out: Record<string, ValorCampo> = {};
  const normalCandidates = ["NDN", "NDN.", "Sem alterações", "Aplicada", "Boa", "Translúcidos", "Aberto", "Normal"];
  for (const c of campos) {
    const parsed = parseOpcoesCampo(c.opcoes);
    if (parsed.itens.length === 0) continue;
    const hit = parsed.itens.find((item) =>
      normalCandidates.some((cand) => item.toLowerCase() === cand.toLowerCase())
    );
    if (hit) out[c.codigo] = { t: hit };
  }
  return out;
}
