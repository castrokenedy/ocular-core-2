import SyntheticScan from "@/components/feature/SyntheticScan";
import { getExamAsset } from "@/mocks/synthetic/demoImaging";
import type { ExamRecord, ExamEye } from "@/types/examRecord";

interface ExamVisualProps {
  exam: ExamRecord;
  /** Requested laterality for the visual (defaults to the exam's own eye). */
  eye?: ExamEye | null;
  /** How the bitmap fills its container. Defaults to cover. */
  fit?: "cover" | "contain";
  className?: string;
  alt?: string;
}

/**
 * ExamVisual — renders the curated synthetic demo image for an exam when one is
 * available (hero demo patients), otherwise falls back to the lightweight local
 * SyntheticScan placeholder. This is the SINGLE place that decides how an exam
 * image is drawn, so every surface stays consistent.
 */
export default function ExamVisual({
  exam,
  eye,
  fit = "cover",
  className = "",
  alt,
}: ExamVisualProps) {
  const url = getExamAsset(exam, eye);

  if (!url) {
    return <SyntheticScan kind={exam.scanKind} seed={exam.scanSeed} className={className} />;
  }

  return (
    <img
      src={url}
      alt={alt ?? `${exam.examType} ${eye ?? exam.eye}`}
      title={`${exam.examType} · ${exam.device}`}
      draggable={false}
      className={`h-full w-full ${fit === "contain" ? "object-contain" : "object-cover object-top"} ${className}`}
    />
  );
}