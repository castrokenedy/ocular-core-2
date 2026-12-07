/**
 * Exam Records service — single data boundary for the Exams experience.
 *
 * When Demo Mode is active it serves the deterministic synthetic dataset.
 * Otherwise it reads from the real backend (Readdy Backend) via `exams.service`.
 * Real records are always tagged `provenance: "real"`; synthetic ones "synthetic".
 */
import { supabase } from "@/lib/supabase";
import { DEMO_MODE } from "@/config/demo";
import { examToRecord } from "@/lib/examRecordMapper";
import { listExams, getExam, type ExamListResult } from "@/services/exams.service";
import {
  DEMO_DEVICE_NAMES,
  DEMO_PHYSICIANS,
  buildSeries,
  demoExamKpis,
  getDemoComparisonExam,
  getDemoExam,
  getDemoPatientExams,
  getRawDemoPatient,
  queryDemoExams,
  syntheticExams,
  toClinicalPatient,
} from "@/mocks/synthetic/dataset";
import { demoSeriesToExamSeries, hasDemoImaging } from "@/mocks/synthetic/demoImaging";
import type {
  ExamKpis,
  ExamListParams,
  ExamRecord,
  ExamSeriesRecord,
} from "@/types/examRecord";

export interface ExamListResponse {
  items: ExamRecord[];
  total: number;
  demo: boolean;
}

export const isDemoDataset = DEMO_MODE;

export async function listExamRecords(params: ExamListParams): Promise<ExamListResponse> {
  if (DEMO_MODE) {
    const { items, total } = queryDemoExams(params);
    return { items, total, demo: true };
  }
  const res: ExamListResult = await listExams({
    search: params.search,
    status: params.status ?? undefined,
    page: params.page,
    pageSize: params.pageSize,
  });
  const items = res.items.map((e) => examToRecord(e, e.patient_id ? res.patientNames[e.patient_id] : undefined));
  return { items, total: res.count, demo: false };
}

export async function getExamRecord(id: string | undefined | null): Promise<ExamRecord | null> {
  if (!id) return null;
  if (DEMO_MODE) return getDemoExam(id);

  const exam = await getExam(id);
  if (!exam) return null;
  let patient: { name: string; mrn: string | null } | undefined;
  if (exam.patient_id) {
    const { data } = await supabase
      .from("patients")
      .select("name, medical_record_number")
      .eq("id", exam.patient_id)
      .maybeSingle();
    if (data) patient = { name: (data as { name: string }).name, mrn: (data as { medical_record_number: string | null }).medical_record_number };
  }
  return examToRecord(exam, patient);
}

export function getExamSeries(record: ExamRecord | null): ExamSeriesRecord[] {
  if (!record) return [];
  // Hero demo patients use the curated series (one per eye) so the list is
  // coherent with the Viewer and RetiSync — no duplicated "OD / OS / OD" rows.
  if (DEMO_MODE && hasDemoImaging(record)) return demoSeriesToExamSeries(record);
  return buildSeries(record);
}

export async function getPreviousExam(record: ExamRecord | null): Promise<ExamRecord | null> {
  if (!record) return null;
  if (DEMO_MODE) return getDemoComparisonExam(record);

  if (!record.patientId) return null;
  const { data } = await supabase
    .from("exams")
    .select("*")
    .eq("patient_id", record.patientId)
    .eq("modality", record.modalityCode)
    .lt("performed_at", record.performedAt)
    .order("performed_at", { ascending: false })
    .limit(1)
    .maybeSingle();
  if (!data) return null;
  return examToRecord(data as never, { name: record.patientName, mrn: record.mrn });
}

export async function getExamKpis(): Promise<ExamKpis> {
  if (DEMO_MODE) return demoExamKpis();

  const todayKey = new Date().toISOString().slice(0, 10);
  const countOf = async (apply?: (q: ReturnType<typeof supabase.from>) => unknown): Promise<number> => {
    let q = supabase.from("exams").select("id", { count: "exact", head: true });
    if (apply) q = apply(q) as typeof q;
    const { count } = await q;
    return count ?? 0;
  };
  const [total, today, pendingReports, processing] = await Promise.all([
    countOf(),
    supabase
      .from("exams")
      .select("id", { count: "exact", head: true })
      .gte("performed_at", `${todayKey}T00:00:00.000Z`)
      .then((r) => r.count ?? 0),
    supabase
      .from("exams")
      .select("id", { count: "exact", head: true })
      .in("report_status", ["draft", "review"])
      .then((r) => r.count ?? 0),
    supabase
      .from("exams")
      .select("id", { count: "exact", head: true })
      .eq("status", "processing")
      .then((r) => r.count ?? 0),
  ]);
  const aiAnalyzed = await supabase
    .from("exams")
    .select("id", { count: "exact", head: true })
    .not("ai_status", "is", null)
    .then((r) => r.count ?? 0);

  return { total, today, pendingReports, aiAnalyzed, processing };
}

export interface ExamFilterOptions {
  devices: string[];
  physicians: string[];
}

export async function getExamFilterOptions(): Promise<ExamFilterOptions> {
  if (DEMO_MODE) {
    return { devices: DEMO_DEVICE_NAMES, physicians: DEMO_PHYSICIANS };
  }
  const [devRes, phyRes] = await Promise.all([
    supabase.from("exams").select("device").not("device", "is", null).limit(1000),
    supabase.from("exams").select("partner_doctor").not("partner_doctor", "is", null).limit(1000),
  ]);
  const devices = Array.from(new Set((devRes.data ?? []).map((r: { device: string }) => r.device).filter(Boolean))).sort();
  const physicians = Array.from(
    new Set((phyRes.data ?? []).map((r: { partner_doctor: string }) => r.partner_doctor).filter(Boolean))
  ).sort();
  return { devices, physicians };
}

/** Exposed for the Patient Workspace demo path (links from exams → patient). */
export { getDemoPatientExams, getDemoExam, toClinicalPatient, syntheticExams, getRawDemoPatient };