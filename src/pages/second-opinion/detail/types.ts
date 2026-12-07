import type { UnifiedExamVm } from "@/pages/patients/detail/components/unified/examWorkspaceModel";
import type { ClinicalMediaObject } from "@/pages/patients/detail/components/unified/clinicalMediaModel";
import type {
  SecondOpinionConsent,
  SecondOpinionPriority,
} from "@/mocks/secondOpinions";

/** Grupo Date → Study → Objects exibido no detalhe (mesma forma do browser). */
export interface DetailGroup {
  date: string;
  studies: { examId: string; vm: UnifiedExamVm; objects: ClinicalMediaObject[] }[];
  count: number;
}

/**
 * Solicitação recém-criada no workspace (ainda sem backend). Viaja por route
 * state até o detalhe para que a tela funcione sem persistência server-side.
 */
export interface CreatedRequestState {
  id: string;
  patientId: string;
  patientName: string;
  specialistName: string;
  specialty: string;
  specialtyInstitution: string;
  requestingPhysician: string;
  priority: SecondOpinionPriority;
  reason: string;
  history: string;
  clinicalQuestion: string;
  consent: SecondOpinionConsent;
  objectIds: string[];
  value: number;
  createdAt: string;
}

export interface DetailRouteState {
  created?: CreatedRequestState;
}