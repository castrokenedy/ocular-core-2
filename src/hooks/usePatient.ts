import { useAsyncData } from "@/hooks/useAsyncData";
import { getPatient } from "@/services/patients.service";
import { DEMO_MODE } from "@/config/demo";
import { getDemoPatient } from "@/mocks/synthetic/dataset";
import type { Patient } from "@/types/clinical";

export function usePatient(id?: string) {
  return useAsyncData<Patient | null>(
    () =>
      !id
        ? Promise.resolve(null)
        : DEMO_MODE
          ? Promise.resolve(getDemoPatient(id))
          : getPatient(id),
    [id]
  );
}