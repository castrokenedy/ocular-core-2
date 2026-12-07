/**
 * OCULAR — Synthetic Clinical Dataset (INVESTOR DEMO 02)
 *
 * Deterministic, seeded demo dataset used ONLY when Demo Mode is active
 * (`src/config/demo.ts`). It never replaces real backend calls when Demo Mode is
 * off, and every record is tagged `provenance: "synthetic"` so synthetic data can
 * never be silently mixed with real clinical data.
 *
 * Design goals:
 *  - deterministic  → same output after every reload (fixed seed);
 *  - lightweight    → ~250 patients / ~1.300 exams generated at runtime, not shipped
 *                     as giant literal arrays;
 *  - local visuals  → thumbnails are rendered on the fly (no external assets, no PHI);
 *  - demo-ready     → 3 curated hero patients with rich longitudinal history.
 */
import type { DataProvenance } from "@/lib/dataProvenance";
import type { ClinicalModality } from "@/types/imaging";
import type { Patient, Exam, TimelineEvent } from "@/types/clinical";
import type {
  AiUiStatus,
  ExamEye,
  ExamKpis,
  ExamListParams,
  ExamRecord,
  ExamSeriesRecord,
  ExamUiStatus,
  ReportUiStatus,
  ScanKind,
} from "@/types/examRecord";

export const DEMO_SEED = "ocular-investor-demo-2026";
export const DEMO_PROVENANCE: DataProvenance = "synthetic";

/** Fixed "now" so the dataset is stable across reloads. */
const ANCHOR = new Date("2026-10-05T12:00:00Z");
const ANCHOR_MS = ANCHOR.getTime();
const DAY_MS = 86_400_000;

// ─────────────────────────────────────────────────────────────
// Deterministic PRNG (mulberry32 seeded from a string)
// ─────────────────────────────────────────────────────────────
function seedFromString(str: string): number {
  let h = 1779033703 ^ str.length;
  for (let i = 0; i < str.length; i += 1) {
    h = Math.imul(h ^ str.charCodeAt(i), 3432918353);
    h = (h << 13) | (h >>> 19);
  }
  return h >>> 0;
}

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const rand = mulberry32(seedFromString(DEMO_SEED));
const rndInt = (min: number, max: number) => Math.floor(rand() * (max - min + 1)) + min;
const pick = <T,>(arr: readonly T[]): T => arr[rndInt(0, arr.length - 1)];
const chance = (p: number) => rand() < p;

function pickWeighted<T extends { w: number }>(items: readonly T[]): T {
  const total = items.reduce((a, i) => a + i.w, 0);
  let r = rand() * total;
  for (const it of items) {
    r -= it.w;
    if (r <= 0) return it;
  }
  return items[items.length - 1];
}

// ─────────────────────────────────────────────────────────────
// Reference data
// ─────────────────────────────────────────────────────────────
const FIRST_NAMES_M = [
  "Michael", "Robert", "James", "David", "William", "Richard", "Joseph", "Thomas",
  "Charles", "Daniel", "Matthew", "Anthony", "Mark", "Donald", "Steven", "Paul",
  "Andrew", "Joshua", "Kevin", "Brian", "George", "Edward", "Ronald", "Timothy",
];
const FIRST_NAMES_F = [
  "Sarah", "Jennifer", "Linda", "Patricia", "Elizabeth", "Barbara", "Susan", "Jessica",
  "Karen", "Nancy", "Lisa", "Margaret", "Betty", "Sandra", "Ashley", "Emily",
  "Donna", "Michelle", "Carol", "Amanda", "Melissa", "Deborah", "Stephanie", "Dorothy",
];
const LAST_NAMES = [
  "Thompson", "Williams", "Miller", "Johnson", "Anderson", "Taylor", "Moore", "Jackson",
  "Martin", "Lee", "Perez", "White", "Harris", "Sanchez", "Clark", "Ramirez",
  "Lewis", "Robinson", "Walker", "Young", "Allen", "King", "Wright", "Scott",
  "Torres", "Nguyen", "Hill", "Flores", "Green", "Adams", "Nelson", "Baker",
];

const PHYSICIANS = [
  "Dr. Robert Chen",
  "Dr. Emily Carter",
  "Dr. David Williams",
  "Dr. Sophia Bennett",
  "Dr. Michael Ross",
  "Dr. Laura Kim",
];

interface DeviceDef {
  name: string;
  manufacturer: string;
}

const DEVICES: Record<string, DeviceDef> = {
  CIRRUS: { name: "ZEISS CIRRUS 6000", manufacturer: "ZEISS" },
  CLARUS: { name: "ZEISS CLARUS 700", manufacturer: "ZEISS" },
  SPECTRALIS: { name: "Heidelberg SPECTRALIS", manufacturer: "Heidelberg Engineering" },
  OPTOS: { name: "Optos California", manufacturer: "Optos" },
  TRITON: { name: "Topcon Triton", manufacturer: "Topcon" },
  HFA3: { name: "ZEISS HFA3", manufacturer: "ZEISS" },
  PENTACAM: { name: "Oculus Pentacam", manufacturer: "Oculus" },
  BQ900: { name: "Haag-Streit BQ 900", manufacturer: "Haag-Streit" },
};

interface ExamTemplate {
  key: string;
  examType: string;
  clinicalModality: ClinicalModality;
  modalityCode: string;
  scanKind: ScanKind;
  devices: (typeof DEVICES)[string][];
  w: number;
}

const TEMPLATES: ExamTemplate[] = [
  { key: "OCT_MACULA", examType: "Macular OCT", clinicalModality: "OCT", modalityCode: "OCT", scanKind: "oct", devices: [DEVICES.CIRRUS, DEVICES.SPECTRALIS, DEVICES.TRITON], w: 26 },
  { key: "FUNDUS", examType: "Fundus Photography", clinicalModality: "FUNDUS", modalityCode: "FUNDUS", scanKind: "fundus", devices: [DEVICES.CLARUS, DEVICES.TRITON], w: 20 },
  { key: "VF", examType: "Visual Field", clinicalModality: "VISUAL_FIELD", modalityCode: "VF", scanKind: "visual_field", devices: [DEVICES.HFA3], w: 14 },
  { key: "OCT_ONP", examType: "Optic Nerve OCT", clinicalModality: "OCT", modalityCode: "OCT", scanKind: "oct", devices: [DEVICES.CIRRUS, DEVICES.SPECTRALIS], w: 10 },
  { key: "UWF", examType: "Ultra-Widefield Imaging", clinicalModality: "FUNDUS", modalityCode: "UWF", scanKind: "fundus", devices: [DEVICES.OPTOS], w: 8 },
  { key: "TOPO", examType: "Corneal Topography", clinicalModality: "TOPOGRAPHY", modalityCode: "TOPO", scanKind: "topography", devices: [DEVICES.PENTACAM], w: 8 },
  { key: "ANTERIOR", examType: "Anterior Segment", clinicalModality: "DOCUMENT", modalityCode: "ANT", scanKind: "anterior", devices: [DEVICES.BQ900], w: 7 },
  { key: "PACHY", examType: "Pachymetry", clinicalModality: "TOMOGRAPHY", modalityCode: "PACHY", scanKind: "oct", devices: [DEVICES.PENTACAM], w: 7 },
];

const EYE_WEIGHTS: { v: ExamEye; w: number }[] = [
  { v: "OU", w: 42 },
  { v: "OD", w: 30 },
  { v: "OS", w: 28 },
];

const STATUS_WEIGHTS: { v: ExamUiStatus; w: number }[] = [
  { v: "completed", w: 50 },
  { v: "signed", w: 20 },
  { v: "pending", w: 10 },
  { v: "processing", w: 9 },
  { v: "draft", w: 5 },
  { v: "attention", w: 6 },
];

// ─────────────────────────────────────────────────────────────
// Date helpers
// ─────────────────────────────────────────────────────────────
function isoDaysAgo(days: number, hour: number, minute: number): string {
  const d = new Date(ANCHOR_MS - days * DAY_MS);
  d.setUTCHours(hour, minute, 0, 0);
  return d.toISOString();
}

function mrnFromIndex(i: number): string {
  return String(293821 + i * 137).padStart(8, "0").slice(-8);
}

// ─────────────────────────────────────────────────────────────
// Patients
// ─────────────────────────────────────────────────────────────
export interface DemoPatient {
  id: string;
  mrn: string;
  firstName: string;
  lastName: string;
  name: string;
  dob: string;
  sex: "M" | "F";
  age: number;
  phone: string;
  email: string;
  physician: string;
  status: "Ativo" | "Retorno" | "Novo";
  nextAppointment: string | null;
  notes: string | null;
  provenance: DataProvenance;
}

function ageFromDobIso(dob: string): number {
  const d = new Date(dob);
  return Math.floor((ANCHOR_MS - d.getTime()) / (365.25 * DAY_MS));
}

function makeDob(): string {
  const age = rndInt(22, 88);
  const year = 2026 - age;
  const month = rndInt(1, 12);
  const day = rndInt(1, 28);
  return `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}

function slugEmail(first: string, last: string, i: number): string {
  return `${first.toLowerCase()}.${last.toLowerCase()}${i}@example-demo.com`;
}

function makePatient(i: number, overrides?: Partial<DemoPatient>): DemoPatient {
  const sex: "M" | "F" = chance(0.5) ? "M" : "F";
  const firstName = (sex === "M" ? pick(FIRST_NAMES_M) : pick(FIRST_NAMES_F));
  const lastName = pick(LAST_NAMES);
  const dob = makeDob();
  const status = pickWeighted([
    { v: "Ativo" as const, w: 62 },
    { v: "Retorno" as const, w: 26 },
    { v: "Novo" as const, w: 12 },
  ]).v;
  return {
    id: `SYN-${String(i).padStart(6, "0")}`,
    mrn: mrnFromIndex(i),
    firstName,
    lastName,
    name: `${firstName} ${lastName}`,
    dob,
    sex,
    age: ageFromDobIso(dob),
    phone: `+1 (415) ${rndInt(200, 989)}-${rndInt(1000, 9999)}`,
    email: slugEmail(firstName, lastName, i),
    physician: pick(PHYSICIANS),
    status,
    nextAppointment: chance(0.4) ? isoDaysAgo(-rndInt(3, 60), rndInt(8, 15), 0) : null,
    notes: null,
    provenance: DEMO_PROVENANCE,
    ...overrides,
  };
}

// ─────────────────────────────────────────────────────────────
// Exams
// ─────────────────────────────────────────────────────────────
let examCounter = 0;

interface BuildExamOpts {
  device?: DeviceDef;
  seriesCount?: number;
  imageCount?: number;
  quality?: string;
  /** Explicit report lifecycle override (keeps the hero narrative deterministic). */
  reportStatus?: ReportUiStatus;
}

function correlate(status: ExamUiStatus): { aiStatus: AiUiStatus; aiScore: number | null; reportStatus: ReportUiStatus } {
  switch (status) {
    case "processing":
      return { aiStatus: "processing", aiScore: null, reportStatus: "pending" };
    case "pending":
      return { aiStatus: chance(0.5) ? "processing" : "none", aiScore: null, reportStatus: "pending" };
    case "draft":
      return { aiStatus: "available", aiScore: null, reportStatus: "draft" };
    case "attention":
      return { aiStatus: chance(0.5) ? "analyzed" : "none", aiScore: chance(0.5) ? rndInt(74, 88) : null, reportStatus: "pending" };
    case "signed":
      return { aiStatus: "analyzed", aiScore: rndInt(90, 99), reportStatus: "signed" };
    case "completed":
    default: {
      const rep = pickWeighted([
        { v: "signed" as const, w: 40 },
        { v: "draft" as const, w: 25 },
        { v: "review" as const, w: 15 },
        { v: "pending" as const, w: 20 },
      ]).v;
      return { aiStatus: chance(0.72) ? "analyzed" : "available", aiScore: chance(0.8) ? rndInt(88, 99) : null, reportStatus: rep };
    }
  }
}

function buildExam(
  patient: DemoPatient,
  template: ExamTemplate,
  performedAt: string,
  statusOverride?: ExamUiStatus,
  eyeOverride?: ExamEye,
  opts?: BuildExamOpts
): ExamRecord {
  examCounter += 1;
  const device = opts?.device ?? pick(template.devices);
  const status = statusOverride ?? pickWeighted(STATUS_WEIGHTS).v;
  const corr = correlate(status);
  const eye = eyeOverride ?? pickWeighted(EYE_WEIGHTS).v;
  const scanSeed = (examCounter * 2654435761) % 100000;
  return {
    id: `EX-SYN-${String(examCounter).padStart(6, "0")}`,
    patientId: patient.id,
    patientName: patient.name,
    mrn: patient.mrn,
    examType: template.examType,
    clinicalModality: template.clinicalModality,
    modalityCode: template.modalityCode,
    eye,
    device: device.name,
    manufacturer: device.manufacturer,
    physician: patient.physician,
    performedAt,
    status,
    aiStatus: corr.aiStatus,
    aiScore: corr.aiScore,
    reportStatus: opts?.reportStatus ?? corr.reportStatus,
    seriesCount: opts?.seriesCount ?? rndInt(2, 8),
    imageCount: opts?.imageCount ?? rndInt(12, 248),
    quality: opts?.quality ?? pick(["Excellent", "Good", "Good", "Fair"]),
    scanKind: template.scanKind,
    scanSeed,
    studyInstanceUid: `1.2.826.0.1.3680043.8.498.${1000000 + examCounter}`,
    accessionNumber: `ACC-${String(500000 + examCounter)}`,
    provenance: DEMO_PROVENANCE,
  };
}

// ─────────────────────────────────────────────────────────────
// Build: hero patients (curated) + generic population
// ─────────────────────────────────────────────────────────────
const patients: DemoPatient[] = [];
const exams: ExamRecord[] = [];

// --- Hero patient 1: Michael Thompson (primary demo story) ---
const michael = makePatient(1, {
  id: "SYN-000001",
  mrn: "00293821",
  firstName: "Michael",
  lastName: "Thompson",
  name: "Michael Thompson",
  dob: "1964-03-18",
  sex: "M",
  age: ageFromDobIso("1964-03-18"),
  email: "michael.thompson@example-demo.com",
  phone: "+1 (415) 552-9918",
  physician: "Dr. Robert Chen",
  status: "Ativo",
  notes: "Longitudinal follow-up. Imaging comparison available across visits.",
});
patients.push(michael);

const T = (key: string) => TEMPLATES.find((t) => t.key === key)!;
// Michael's story — CANONICAL demonstration dates (fixed, never relative to "now"):
//   2024 baseline → 2025 previous (22 Nov 2025) → 2026 current (05 Oct 2026).
// Devices are pinned per modality so the equipment never changes between visits:
//   OCT → ZEISS CIRRUS 6000 · Fundus → Topcon Triton.
const MICHAEL_OCT_DEVICE = DEVICES.CIRRUS;
const MICHAEL_FUNDUS_DEVICE = DEVICES.TRITON;
const michaelOct: BuildExamOpts = { device: MICHAEL_OCT_DEVICE, seriesCount: 2, imageCount: 256, quality: "Excellent" };
const michaelFundus: BuildExamOpts = { device: MICHAEL_FUNDUS_DEVICE, seriesCount: 2, imageCount: 2, quality: "Excellent" };
// Stable report lifecycle for the pitch: history is signed, the CURRENT visit is an
// active draft (so the reporting workflow can be shown live on the golden path).
const michaelOctSigned: BuildExamOpts = { ...michaelOct, reportStatus: "signed" };
const michaelOctCurrent: BuildExamOpts = { ...michaelOct, reportStatus: "draft" };
const michaelFundusSigned: BuildExamOpts = { ...michaelFundus, reportStatus: "signed" };
[
  buildExam(michael, T("FUNDUS"), "2024-11-20T09:15:00.000Z", "completed", "OU", michaelFundusSigned),
  buildExam(michael, T("OCT_MACULA"), "2024-11-20T09:42:00.000Z", "completed", "OU", michaelOctSigned),
  buildExam(michael, T("OCT_MACULA"), "2025-11-22T10:05:00.000Z", "completed", "OU", michaelOctSigned),
  buildExam(michael, T("FUNDUS"), "2025-11-22T10:35:00.000Z", "signed", "OU", michaelFundusSigned),
  buildExam(michael, T("VF"), "2026-03-07T11:20:00.000Z", "completed", "OU", { reportStatus: "signed" }),
  buildExam(michael, T("OCT_MACULA"), "2026-10-05T09:42:00.000Z", "completed", "OU", michaelOctCurrent),
  buildExam(michael, T("FUNDUS"), "2026-10-05T10:05:00.000Z", "signed", "OU", michaelFundusSigned),
].forEach((e) => exams.push(e));

// --- Hero patient 2: Sarah Williams (OCT + Fundus, some in-processing) ---
const sarah = makePatient(2, {
  id: "SYN-000002",
  mrn: "00310457",
  firstName: "Sarah",
  lastName: "Williams",
  name: "Sarah Williams",
  dob: "1978-09-02",
  sex: "F",
  age: ageFromDobIso("1978-09-02"),
  email: "sarah.williams@example-demo.com",
  phone: "+1 (415) 771-3042",
  physician: "Dr. Emily Carter",
  status: "Retorno",
  notes: "Follow-up series in progress.",
});
patients.push(sarah);

[
  buildExam(sarah, T("FUNDUS"), isoDaysAgo(540, 8, 50), "completed", "OD"),
  buildExam(sarah, T("OCT_MACULA"), isoDaysAgo(535, 9, 10), "completed", "OD"),
  buildExam(sarah, T("OCT_MACULA"), isoDaysAgo(180, 9, 30), "signed", "OD"),
  buildExam(sarah, T("FUNDUS"), isoDaysAgo(180, 10, 2), "completed", "OS"),
  // Operational story: a recent OCT whose report is awaiting medical review, plus a
  // study still being processed — both surface in the Work Queue and Reports.
  buildExam(sarah, T("OCT_MACULA"), isoDaysAgo(2, 9, 12), "completed", "OD", { reportStatus: "review" }),
  buildExam(sarah, T("FUNDUS"), isoDaysAgo(2, 9, 40), "processing", "OS"),
].forEach((e) => exams.push(e));

// --- Hero patient 3: Robert Miller (multiple, signed reports, longitudinal) ---
const robert = makePatient(3, {
  id: "SYN-000003",
  mrn: "00372210",
  firstName: "Robert",
  lastName: "Miller",
  name: "Robert Miller",
  dob: "1952-11-27",
  sex: "M",
  age: ageFromDobIso("1952-11-27"),
  email: "robert.miller@example-demo.com",
  phone: "+1 (415) 668-2210",
  physician: "Dr. David Williams",
  status: "Ativo",
  notes: "Multiple signed reports across a two-year follow-up.",
});
patients.push(robert);

[
  buildExam(robert, T("OCT_MACULA"), isoDaysAgo(700, 10, 0), "signed", "OU"),
  buildExam(robert, T("FUNDUS"), isoDaysAgo(690, 10, 20), "signed", "OU"),
  buildExam(robert, T("VF"), isoDaysAgo(400, 11, 0), "completed", "OU"),
  buildExam(robert, T("OCT_ONP"), isoDaysAgo(395, 11, 25), "signed", "OU"),
  buildExam(robert, T("OCT_MACULA"), isoDaysAgo(120, 9, 55), "signed", "OU"),
  buildExam(robert, T("FUNDUS"), isoDaysAgo(118, 10, 15), "completed", "OU"),
  buildExam(robert, T("TOPO"), isoDaysAgo(30, 14, 5), "completed", "OD"),
  buildExam(robert, T("PACHY"), isoDaysAgo(30, 14, 40), "completed", "OS"),
].forEach((e) => exams.push(e));

// --- Generic population (SYN-000004 … SYN-000251) ---
const GENERIC_COUNT = 248;
for (let i = 4; i <= GENERIC_COUNT + 3; i += 1) {
  const patient = makePatient(i);
  patients.push(patient);

  // Number of exams per patient — a few are highly longitudinal.
  const examCount = pickWeighted([
    { v: 1, w: 18 },
    { v: 2, w: 22 },
    { v: 3, w: 20 },
    { v: 5, w: 18 },
    { v: 7, w: 12 },
    { v: 10, w: 7 },
    { v: 14, w: 3 },
  ]).v;

  // Spread across ~24 months; some recent (today/yesterday).
  for (let k = 0; k < examCount; k += 1) {
    const daysAgo = (k === 0 && chance(0.12)) ? rndInt(0, 6) : Math.round(rand() * 720);
    const template = pickWeighted(TEMPLATES);
    const hour = rndInt(8, 17);
    const minute = rndInt(0, 59);
    exams.push(buildExam(patient, template, isoDaysAgo(daysAgo, hour, minute)));
  }
}

// --- Patient aggregates (exam_count / last_exam) ---
const examCountByPatient = new Map<string, number>();
const lastExamByPatient = new Map<string, string>();
for (const e of exams) {
  examCountByPatient.set(e.patientId, (examCountByPatient.get(e.patientId) ?? 0) + 1);
  const prev = lastExamByPatient.get(e.patientId);
  if (!prev || new Date(e.performedAt) > new Date(prev)) lastExamByPatient.set(e.patientId, e.performedAt);
}

// ─────────────────────────────────────────────────────────────
// Public datasets (frozen)
// ─────────────────────────────────────────────────────────────
export const syntheticPatients: DemoPatient[] = patients;
export const syntheticExams: ExamRecord[] = exams.slice().sort(
  (a, b) => new Date(b.performedAt).getTime() - new Date(a.performedAt).getTime()
);

// ─────────────────────────────────────────────────────────────
// Mapping helpers
// ─────────────────────────────────────────────────────────────
export function toClinicalPatient(p: DemoPatient): Patient {
  const lastIso = lastExamByPatient.get(p.id) ?? null;
  return {
    id: p.id,
    organization_id: null,
    name: p.name,
    medical_record_number: p.mrn,
    dob: p.dob,
    sex: p.sex,
    email: p.email,
    phone: p.phone,
    notes: p.notes,
    last_exam: lastIso ? new Date(lastIso).toISOString().slice(0, 10) : null,
    exam_count: examCountByPatient.get(p.id) ?? 0,
    status: p.status,
    created_at: p.dob,
    updated_at: null,
    provenance: DEMO_PROVENANCE,
  };
}

export function getDemoPatient(id: string | undefined | null): Patient | null {
  if (!id) return null;
  const p = syntheticPatients.find((x) => x.id === id);
  return p ? toClinicalPatient(p) : null;
}

export function getRawDemoPatient(id: string | undefined | null): DemoPatient | null {
  if (!id) return null;
  return syntheticPatients.find((x) => x.id === id) ?? null;
}

export function getDemoPatientExams(patientId: string | undefined | null): ExamRecord[] {
  if (!patientId) return [];
  return syntheticExams.filter((e) => e.patientId === patientId);
}

export function getDemoExam(id: string | undefined | null): ExamRecord | null {
  if (!id) return null;
  return syntheticExams.find((e) => e.id === id) ?? null;
}

/** Maps an ExamRecord to the shared clinical `Exam` domain (Patient Workspace). */
export function toClinicalExam(r: ExamRecord): Exam {
  return {
    id: r.id,
    organization_id: null,
    patient_id: r.patientId,
    type: r.examType,
    modality: r.modalityCode,
    eye: r.eye,
    status: r.status === "signed" || r.status === "completed" ? "ready" : r.status === "processing" ? "processing" : "received",
    performed_at: r.performedAt,
    device: r.device,
    study_instance_uid: r.studyInstanceUid,
    accession_number: r.accessionNumber,
    source: "dicom",
    thumbnail: null,
    full_image: null,
    report_status: r.reportStatus === "review" ? "review" : r.reportStatus === "signed" ? "signed" : "draft",
    ai_status: r.aiStatus,
    ai_confidence: r.aiScore,
    session_id: `SESS-${r.performedAt.slice(0, 10).replace(/-/g, "")}`,
    provenance: DEMO_PROVENANCE,
  };
}

export function getSerializableDemoExams(patientId: string): Exam[] {
  return getDemoPatientExams(patientId).map(toClinicalExam);
}

/** Deterministic acquisition series for an exam (Images tab). */
export function buildSeries(exam: ExamRecord): ExamSeriesRecord[] {
  const n = Math.max(2, Math.min(8, exam.seriesCount));
  const baseLabels: Record<ScanKind, string> = {
    oct: "Macular Cube 512×128",
    fundus: "Fundus Reference",
    visual_field: "24-2 SITA Standard",
    anterior: "Anterior Segment",
    topography: "Corneal Map",
  };
  const eyes: ExamEye[] = exam.eye === "OU" ? ["OD", "OS"] : [exam.eye];
  const out: ExamSeriesRecord[] = [];
  for (let i = 0; i < n; i += 1) {
    const eye = eyes[i % eyes.length];
    out.push({
      id: `${exam.id}-S${i + 1}`,
      examId: exam.id,
      label: `${baseLabels[exam.scanKind]} — ${eye}`,
      eye,
      modalityCode: exam.modalityCode,
      imageCount: Math.max(1, Math.round(exam.imageCount / n)),
      scanKind: exam.scanKind,
      scanSeed: exam.scanSeed + i * 17,
    });
  }
  return out;
}

/** Timeline events derived from exams + synthetic report milestones. */
export function buildTimeline(patientId: string): TimelineEvent[] {
  const p = getRawDemoPatient(patientId);
  if (!p) return [];
  const events: TimelineEvent[] = [];

  events.push({
    id: `${p.id}-created`,
    patient_id: p.id,
    event_type: "patient.created",
    entity_type: "patient",
    entity_id: p.id,
    title: "Patient registered",
    description: `${p.name} added to the clinical record.`,
    occurred_at: new Date(new Date(p.dob).getTime() + 30 * 365.25 * DAY_MS).toISOString(),
    metadata: null,
    provenance: DEMO_PROVENANCE,
  });

  for (const e of getDemoPatientExams(patientId)) {
    events.push({
      id: `${e.id}-exam`,
      patient_id: patientId,
      event_type: "exam.created",
      entity_type: "exam",
      entity_id: e.id,
      title: `${e.examType} — ${e.eye}`,
      description: `${e.device} · ${e.physician}`,
      eye: e.eye,
      physician: e.physician,
      occurred_at: e.performedAt,
      metadata: { aiStatus: e.aiStatus, reportStatus: e.reportStatus, status: e.status },
      provenance: DEMO_PROVENANCE,
    });
    if (e.reportStatus === "signed") {
      events.push({
        id: `${e.id}-report`,
        patient_id: patientId,
        event_type: "report.signed",
        entity_type: "report",
        entity_id: `${e.id}-report`,
        title: `Report signed — ${e.examType}`,
        description: e.physician,
        eye: e.eye,
        physician: e.physician,
        occurred_at: new Date(new Date(e.performedAt).getTime() + 2 * 3600 * 1000).toISOString(),
        metadata: null,
        provenance: DEMO_PROVENANCE,
      });
    }
    if (e.aiStatus === "analyzed") {
      events.push({
        id: `${e.id}-ai`,
        patient_id: patientId,
        event_type: "ai",
        entity_type: "exam",
        entity_id: e.id,
        title: `AI analysis — ${e.examType}`,
        description: e.aiScore ? `Quality ${e.aiScore}%` : "Analysis available",
        eye: e.eye,
        physician: null,
        occurred_at: new Date(new Date(e.performedAt).getTime() + 15 * 60 * 1000).toISOString(),
        metadata: null,
        provenance: DEMO_PROVENANCE,
      });
    }
  }

  return events.sort((a, b) => new Date(b.occurred_at).getTime() - new Date(a.occurred_at).getTime());
}

/** Previous comparable exam (same patient + same clinical modality, earlier). */
export function findPreviousComparableExam(exam: ExamRecord): ExamRecord | null {
  const candidates = getDemoPatientExams(exam.patientId)
    .filter(
      (e) =>
        e.id !== exam.id &&
        e.clinicalModality === exam.clinicalModality &&
        new Date(e.performedAt).getTime() < new Date(exam.performedAt).getTime()
    )
    .sort((a, b) => new Date(b.performedAt).getTime() - new Date(a.performedAt).getTime());
  return candidates[0] ?? null;
}

/**
 * Canonical comparison target used by the Exams experience (Compare / RetiSync).
 *
 * For the golden-path hero (Michael Thompson) a 2026 exam is ALWAYS compared
 * against the 2025 baseline period — never an intermediate exam from the same
 * year. This explicit relationship is what keeps the demonstration narrative
 * stable ("Previous Nov 22 2025 → Current Oct 05 2026") regardless of how many
 * exams exist in between. Every other patient falls back to the most recent
 * earlier exam of the same modality.
 */
export function getDemoComparisonExam(exam: ExamRecord): ExamRecord | null {
  if (!exam.patientId) return null;
  const sameModality = getDemoPatientExams(exam.patientId)
    .filter((e) => e.id !== exam.id && e.clinicalModality === exam.clinicalModality)
    .sort((a, b) => new Date(b.performedAt).getTime() - new Date(a.performedAt).getTime());
  const year = new Date(exam.performedAt).getUTCFullYear();

  if (exam.patientId === "SYN-000001" && year >= 2026) {
    const baseline = sameModality.find(
      (e) => new Date(e.performedAt).getUTCFullYear() === 2025
    );
    if (baseline) return baseline;
  }

  return (
    sameModality.find(
      (e) => new Date(e.performedAt).getTime() < new Date(exam.performedAt).getTime()
    ) ?? null
  );
}

// ─────────────────────────────────────────────────────────────
// Query (search / filter / sort / paginate) — pure functions over ExamRecord
// ─────────────────────────────────────────────────────────────
function matchesSearch(r: ExamRecord, term: string): boolean {
  const t = term.trim().toLowerCase();
  if (!t) return true;
  return (
    r.patientName.toLowerCase().includes(t) ||
    r.mrn.toLowerCase().includes(t) ||
    r.examType.toLowerCase().includes(t) ||
    r.modalityCode.toLowerCase().includes(t) ||
    r.device.toLowerCase().includes(t) ||
    r.physician.toLowerCase().includes(t) ||
    r.id.toLowerCase().includes(t)
  );
}

export function queryDemoExams(params: ExamListParams): { items: ExamRecord[]; total: number } {
  const {
    search = "",
    dateFrom = null,
    dateTo = null,
    modality = null,
    eye = null,
    device = null,
    physician = null,
    status = null,
    aiStatus = null,
    reportStatus = null,
    sortBy = "performedAt",
    sortDir = "desc",
    page = 0,
    pageSize = 25,
  } = params;

  let items = syntheticExams.filter((r) => matchesSearch(r, search));
  if (dateFrom) items = items.filter((r) => r.performedAt.slice(0, 10) >= dateFrom);
  if (dateTo) items = items.filter((r) => r.performedAt.slice(0, 10) <= dateTo);
  if (modality) items = items.filter((r) => r.clinicalModality === modality);
  if (eye) items = items.filter((r) => r.eye === eye);
  if (device) items = items.filter((r) => r.device === device);
  if (physician) items = items.filter((r) => r.physician === physician);
  if (status) items = items.filter((r) => r.status === status);
  if (aiStatus) items = items.filter((r) => r.aiStatus === aiStatus);
  if (reportStatus) items = items.filter((r) => r.reportStatus === reportStatus);

  const dir = sortDir === "asc" ? 1 : -1;
  items = items.slice().sort((a, b) => {
    if (sortBy === "patientName") return a.patientName.localeCompare(b.patientName) * dir;
    if (sortBy === "status") return a.status.localeCompare(b.status) * dir;
    return (new Date(a.performedAt).getTime() - new Date(b.performedAt).getTime()) * dir;
  });

  const total = items.length;
  const from = page * pageSize;
  return { items: items.slice(from, from + pageSize), total };
}

export function demoExamKpis(): ExamKpis {
  const todayKey = ANCHOR.toISOString().slice(0, 10);
  let today = 0;
  let pendingReports = 0;
  let aiAnalyzed = 0;
  let processing = 0;
  for (const e of syntheticExams) {
    if (e.performedAt.slice(0, 10) === todayKey) today += 1;
    if (e.reportStatus === "pending" || e.reportStatus === "review") pendingReports += 1;
    if (e.aiStatus === "analyzed") aiAnalyzed += 1;
    if (e.status === "processing") processing += 1;
  }
  return { total: syntheticExams.length, today, pendingReports, aiAnalyzed, processing };
}

/** Demo-aware patient list (search / status / pagination) mapped to the clinical domain. */
export function listDemoPatients(params: {
  search?: string;
  status?: string;
  page?: number;
  pageSize?: number;
}): { items: Patient[]; count: number } {
  const { search = "", status = "Todas", page = 0, pageSize = 20 } = params;
  const term = search.trim().toLowerCase();
  let rows = syntheticPatients;
  if (term) {
    rows = rows.filter(
      (p) =>
        p.name.toLowerCase().includes(term) ||
        p.mrn.toLowerCase().includes(term) ||
        p.id.toLowerCase().includes(term)
    );
  }
  if (status && status !== "Todas") rows = rows.filter((p) => p.status === status);
  const sorted = rows.slice().sort((a, b) => a.name.localeCompare(b.name));
  const count = sorted.length;
  const from = page * pageSize;
  return { items: sorted.slice(from, from + pageSize).map(toClinicalPatient), count };
}

// ─────────────────────────────────────────────────────────────
// Filter option sources
// ─────────────────────────────────────────────────────────────
export const DEMO_DEVICE_NAMES: string[] = Array.from(
  new Set(syntheticExams.map((e) => e.device))
).sort();

export const DEMO_PHYSICIANS: string[] = Array.from(
  new Set(syntheticExams.map((e) => e.physician))
).sort();

export const DEMO_YEARS: number[] = Array.from(
  new Set(syntheticExams.map((e) => new Date(e.performedAt).getUTCFullYear()))
).sort((a, b) => b - a);

export const DEMO_PATIENT_COUNT = syntheticPatients.length;
export const DEMO_EXAM_COUNT = syntheticExams.length;