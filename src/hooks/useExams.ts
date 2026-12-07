import { useMemo } from "react";
import { useAsyncData } from "@/hooks/useAsyncData";
import { DEMO_MODE } from "@/config/demo";
import {
  getExamFilterOptions,
  getExamKpis,
  getExamRecord,
  getExamSeries,
  getPreviousExam,
  listExamRecords,
  type ExamFilterOptions,
} from "@/services/examRecords.service";
import { buildSeries, getDemoPatientExams } from "@/mocks/synthetic/dataset";
import type {
  ExamKpis,
  ExamListParams,
  ExamRecord,
  ExamSeriesRecord,
} from "@/types/examRecord";

export function useExamList(params: ExamListParams) {
  const { search = "", page = 0, pageSize = 25, sortBy = "performedAt", sortDir = "desc" } = params;
  const key = JSON.stringify({
    search,
    page,
    pageSize,
    sortBy,
    sortDir,
    dateFrom: params.dateFrom ?? null,
    dateTo: params.dateTo ?? null,
    modality: params.modality ?? null,
    eye: params.eye ?? null,
    device: params.device ?? null,
    physician: params.physician ?? null,
    status: params.status ?? null,
    aiStatus: params.aiStatus ?? null,
    reportStatus: params.reportStatus ?? null,
  });

  return useAsyncData(
    () => listExamRecords(params),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [key]
  );
}

export function useExamKpis() {
  return useAsyncData<ExamKpis>(() => getExamKpis(), []);
}

export function useExamFilterOptions() {
  return useAsyncData<ExamFilterOptions>(() => getExamFilterOptions(), []);
}

export interface ExamDetailState {
  exam: ExamRecord | null;
  series: ExamSeriesRecord[];
  previous: ExamRecord | null;
  loading: boolean;
  error: string | null;
  reload: () => void;
}

export function useExam(id?: string): ExamDetailState {
  const state = useAsyncData(
    async () => {
      const exam = await getExamRecord(id);
      if (!exam) return { exam: null, series: [] as ExamSeriesRecord[], previous: null as ExamRecord | null };
      const [previous] = await Promise.all([getPreviousExam(exam)]);
      return { exam, series: getExamSeries(exam), previous };
    },
    [id]
  );

  return {
    exam: state.data?.exam ?? null,
    series: state.data?.series ?? [],
    previous: state.data?.previous ?? null,
    loading: state.loading,
    error: state.error,
    reload: state.reload,
  };
}

/** Sibling exams of the same patient (demo-aware). Used for RetiSync / Compare lists. */
export function usePatientExamSiblings(patientId?: string): ExamRecord[] {
  return useMemo(() => {
    if (!DEMO_MODE || !patientId) return [];
    return getDemoPatientExams(patientId);
  }, [patientId]);
}

export { buildSeries };