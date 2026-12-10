import { useAsyncData } from "@/hooks/useAsyncData";
import { listPatients, type PatientListParams } from "@/services/patients.service";
import { DEMO_MODE } from "@/config/demo";
import { listDemoPatients } from "@/mocks/synthetic/dataset";
import { useClinicalWorkspaceStore } from "@/mocks/synthetic/clinicalWorkspaceStore";

export function usePatients(params: PatientListParams = {}) {
  const { search = "", status = "Todas", page = 0, pageSize = 20 } = params;
  const store = useClinicalWorkspaceStore();

  return useAsyncData(
    () => {
      if (!DEMO_MODE) return listPatients({ search, status, page, pageSize });
      const base = listDemoPatients({ search, status, page: 0, pageSize: 500 });
      const q = search.trim().toLowerCase();
      const extraFiltered = store.extraPatients.filter((p) => {
        if (status && status !== "Todas" && p.status !== status) return false;
        if (!q) return true;
        return (
          p.name.toLowerCase().includes(q) ||
          (p.medical_record_number ?? "").toLowerCase().includes(q) ||
          p.id.toLowerCase().includes(q)
        );
      });
      const combined = [...extraFiltered, ...base.items];
      const start = page * pageSize;
      return Promise.resolve({
        items: combined.slice(start, start + pageSize),
        count: combined.length,
      });
    },
    [search, status, page, pageSize, store.extraPatients.length]
  );
}
