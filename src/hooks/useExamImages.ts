import { useAsyncData } from "@/hooks/useAsyncData";
import { listImagesByExam, listImagesByPatient, withSignedUrls } from "@/services/images.service";
import { DEMO_MODE } from "@/config/demo";
import { getDemoExam, getDemoPatientExams } from "@/mocks/synthetic/dataset";
import { buildDemoExamImages } from "@/mocks/synthetic/demoImaging";
import type { ExamImage } from "@/types/clinical";

export function useExamImages(examId?: string) {
  return useAsyncData<ExamImage[]>(
    () => {
      if (!examId) return Promise.resolve([]);
      if (DEMO_MODE) {
        const exam = getDemoExam(examId);
        return Promise.resolve(exam ? buildDemoExamImages([exam]) : []);
      }
      return listImagesByExam(examId).then(withSignedUrls);
    },
    [examId]
  );
}

export function usePatientImages(patientId?: string) {
  return useAsyncData<ExamImage[]>(
    () => {
      if (!patientId) return Promise.resolve([]);
      // Demo Mode: aggregate the curated synthetic imaging of this patient's exams
      // (same source as the Viewer/RetiSync) so the Patient Images gallery is never
      // empty for hero patients like Michael Thompson.
      if (DEMO_MODE) return Promise.resolve(buildDemoExamImages(getDemoPatientExams(patientId)));
      return listImagesByPatient(patientId).then(withSignedUrls);
    },
    [patientId]
  );
}