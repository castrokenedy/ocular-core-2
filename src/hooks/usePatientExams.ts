import { useAsyncData } from "@/hooks/useAsyncData";
import { listExamsByPatient } from "@/services/exams.service";
import { DEMO_MODE } from "@/config/demo";
import { getSerializableDemoExams } from "@/mocks/synthetic/dataset";
import type { Exam } from "@/types/clinical";

export function usePatientExams(patientId?: string) {
  return useAsyncData<Exam[]>(
    () =>
      !patientId
        ? Promise.resolve([])
        : DEMO_MODE
          ? Promise.resolve(getSerializableDemoExams(patientId))
          : listExamsByPatient(patientId),
    [patientId]
  );
}