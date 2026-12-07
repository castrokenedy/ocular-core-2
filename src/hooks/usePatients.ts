import { useAsyncData } from "@/hooks/useAsyncData";
import { listPatients, type PatientListParams } from "@/services/patients.service";
import { DEMO_MODE } from "@/config/demo";
import { listDemoPatients } from "@/mocks/synthetic/dataset";

export function usePatients(params: PatientListParams = {}) {
  const { search = "", status = "Todas", page = 0, pageSize = 20 } = params;
  return useAsyncData(
    () =>
      DEMO_MODE
        ? Promise.resolve(listDemoPatients({ search, status, page, pageSize }))
        : listPatients({ search, status, page, pageSize }),
    [search, status, page, pageSize]
  );
}