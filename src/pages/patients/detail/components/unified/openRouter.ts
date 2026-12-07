/**
 * Sprint — Smart Clinical Viewer Launch.
 *
 * Camada de FRONTEND que decide o destino de um "Clinical Media Object" a partir
 * do seu tipo/modalidade. É apenas ROTEAMENTO e UX: não cria um novo motor de
 * imagem, não simula ferramentas clínicas inexistentes e não toca no backend.
 *
 * Regras (ver sprint):
 *  - Imagem (Fundus / fotografia / angiografia / segmento anterior) → Visualizador existente.
 *  - OCT (B-Scan / mapa de espessura / en-face) → Visualizador existente compatível.
 *  - OCT volume (Cube 3D) → fallback elegante (não existe renderizador de volume).
 *  - Laudo / documento → preview de documento (laudo abre no editor de laudos existente).
 *  - Campo Visual → preview dedicado somente leitura (análise de CV não integrada).
 *  - Desconhecido → fallback com metadados + exportação quando disponível.
 */
import type { ClinicalMediaObject } from "./clinicalMediaModel";

/** Destino de alto nível para abrir um objeto clínico. */
export type ClinicalLaunchTarget = "viewer" | "report" | "preview";

/** Variante de pré-visualização somente leitura (quando não há Viewer adequado). */
export type ClinicalPreviewKind = "visualField" | "volume" | "document" | "unknown" | null;

export interface ClinicalObjectRoute {
  /** Destino apropriado. */
  target: ClinicalLaunchTarget;
  /** true quando existe um destino integrado (Viewer/editor de laudos). */
  supported: boolean;
  /** Tipo de preview quando não há integração dedicada. */
  previewKind: ClinicalPreviewKind;
  /** Chave i18n que explica a decisão (usada sobretudo no fallback). */
  reasonKey: string;
  /** Ícone Remix do destino. */
  icon: string;
  /** Permite exportação quando não há visualização integrada. */
  exportable: boolean;
}

const VIEWER_IMAGE: Omit<ClinicalObjectRoute, "reasonKey"> = {
  target: "viewer",
  supported: true,
  previewKind: null,
  icon: "ri-focus-3-line",
  exportable: false,
};

const VIEWER_OCT: Omit<ClinicalObjectRoute, "reasonKey"> = {
  target: "viewer",
  supported: true,
  previewKind: null,
  icon: "ri-scan-2-line",
  exportable: false,
};

/**
 * Resolve o destino de um Clinical Media Object sem assumir recursos que não
 * existem. A decisão é determinística e baseada apenas no tipo/modalidade.
 */
export function resolveClinicalObjectRoute(object: ClinicalMediaObject): ClinicalObjectRoute {
  // Laudo — conteúdo textual/documento do estudo.
  if (object.isReport) {
    if (object.reportId) {
      return {
        target: "report",
        supported: true,
        previewKind: null,
        reasonKey: "patient.viewerLaunch.route.report",
        icon: "ri-file-text-line",
        exportable: false,
      };
    }
    return {
      target: "preview",
      supported: false,
      previewKind: "document",
      reasonKey: "patient.viewerLaunch.route.reportNoDoc",
      icon: "ri-file-text-line",
      exportable: true,
    };
  }

  // Documento (ex.: exame do segmento anterior sem imagem renderizável).
  if (object.kind === "document" || object.sourceType === "DOCUMENT") {
    return {
      target: "preview",
      supported: false,
      previewKind: "document",
      reasonKey: "patient.viewerLaunch.route.document",
      icon: "ri-file-text-line",
      exportable: true,
    };
  }

  switch (object.kind) {
    // Imagens fotográficas — Visualizador existente.
    case "fundus":
    case "angiography":
    case "image":
    case "anterior":
      return { ...VIEWER_IMAGE, reasonKey: "patient.viewerLaunch.route.image" };

    // OCT: cortes e mapas derivados do volume — Visualizador existente.
    case "bscan":
    case "thicknessMap":
    case "enface":
      return { ...VIEWER_OCT, reasonKey: "patient.viewerLaunch.route.oct" };

    // Mapas de superfície (topografia / biometria) — Visualizador de imagem.
    case "topography":
    case "biometry":
      return { ...VIEWER_IMAGE, reasonKey: "patient.viewerLaunch.route.image" };

    // Volume OCT (Cube 3D) — sem renderizador de volume integrado.
    case "cube":
      return {
        target: "preview",
        supported: false,
        previewKind: "volume",
        reasonKey: "patient.viewerLaunch.route.volume",
        icon: "ri-box-3-line",
        exportable: false,
      };

    // Campo Visual — análise dedicada não integrada ao Visualizador.
    case "visualField":
      return {
        target: "preview",
        supported: false,
        previewKind: "visualField",
        reasonKey: "patient.viewerLaunch.route.visualField",
        icon: "ri-focus-3-line",
        exportable: true,
      };

    default:
      return {
        target: "preview",
        supported: false,
        previewKind: "unknown",
        reasonKey: "patient.viewerLaunch.route.unknown",
        icon: "ri-file-unknow-line",
        exportable: true,
      };
  }
}