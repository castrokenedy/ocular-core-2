import QuickAccess from "./QuickAccess";
import ClinicalSummary from "./ClinicalSummary";
import PatientSummaryStats from "./PatientSummaryStats";
import ProgressionChart from "./ProgressionChart";
import Timeline from "./Timeline";
import type { Exam, Patient, TimelineEvent } from "@/types/clinical";

interface OverviewTabProps {
  patient: Patient;
  events: TimelineEvent[];
  eventsLoading: boolean;
  eventsError: string | null;
  examsCount: number;
  exams: Exam[];
}

export default function OverviewTab({
  patient,
  events,
  eventsLoading,
  eventsError,
  examsCount,
  exams,
}: OverviewTabProps) {
  return (
    <div className="space-y-4">
      <PatientSummaryStats exams={exams} />
      <ClinicalSummary patient={patient} examsCount={examsCount} />
      <QuickAccess />
      <ProgressionChart />
      <Timeline events={events} loading={eventsLoading} error={eventsError} />
    </div>
  );
}