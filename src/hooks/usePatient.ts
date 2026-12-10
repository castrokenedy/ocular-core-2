import { useAsyncData } from "@/hooks/useAsyncData";
import { getPatient } from "@/services/patients.service";
import { DEMO_MODE } from "@/config/demo";
import { findSyntheticPatient, useClinicalWorkspaceStore } from "@/mocks/synthetic/clinicalWorkspaceStore";
import type { Patient } from "@/types/clinical";

export function usePatient(id?: string) {
  const store = useClinicalWorkspaceStore();
  return useAsyncData<Patient | null>(
    () =>
      !id
        ? Promise.resolve(null)
        : DEMO_MODE
          ? Promise.resolve(findSyntheticPatient(id))
          : getPatient(id),
    [id, store.extraPatients.length]
  );
}
