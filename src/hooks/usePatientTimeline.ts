import { useAsyncData } from "@/hooks/useAsyncData";
import { listTimelineByPatient } from "@/services/timeline.service";
import { DEMO_MODE } from "@/config/demo";
import { buildTimeline } from "@/mocks/synthetic/dataset";
import type { TimelineEvent } from "@/types/clinical";

export function usePatientTimeline(patientId?: string) {
  return useAsyncData<TimelineEvent[]>(
    () =>
      !patientId
        ? Promise.resolve([])
        : DEMO_MODE
          ? Promise.resolve(buildTimeline(patientId))
          : listTimelineByPatient(patientId),
    [patientId]
  );
}