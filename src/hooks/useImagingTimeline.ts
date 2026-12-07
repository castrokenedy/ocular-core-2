import { useAsyncData } from "@/hooks/useAsyncData";
import { DEMO_MODE } from "@/config/demo";
import { listPatientImagingTimeline } from "@/services/imagingTimeline.service";
import { getDemoPatientExams } from "@/mocks/synthetic/dataset";
import { buildDemoTimeline } from "@/mocks/synthetic/demoImaging";
import type { ImagingTimeline } from "@/types/imaging";

/** Timeline longitudinal de imagem de um paciente (Estudos + Exames reais). */
export function useImagingTimeline(patientId?: string) {
  return useAsyncData<ImagingTimeline>(() => {
    if (!patientId) return Promise.resolve({ entries: [], modalities: [], dates: [] });
    if (DEMO_MODE) return Promise.resolve(buildDemoTimeline(patientId, getDemoPatientExams(patientId)));
    return listPatientImagingTimeline(patientId);
  }, [patientId]);
}