import SyntheticScan from "@/components/feature/SyntheticScan";
import type { ClinicalMediaObject } from "@/pages/patients/detail/components/unified/clinicalMediaModel";

/** Representação elegante de documento/laudo quando não há preview visual real. */
export function DocumentSurface({ className = "" }: { className?: string }) {
  return (
    <div className={`flex items-center justify-center bg-background-100 ${className}`}>
      <div className="w-1/2 max-w-[180px] rounded-md border border-background-300 bg-background-50 px-2.5 py-3">
        <div className="mb-2 flex items-center gap-1.5">
          <i className="ri-file-text-line text-primary-600" aria-hidden="true" />
          <span className="h-1.5 w-8 rounded-full bg-background-200" />
        </div>
        <div className="space-y-1.5">
          <span className="block h-1 w-full rounded-full bg-background-200" />
          <span className="block h-1 w-5/6 rounded-full bg-background-200" />
          <span className="block h-1 w-4/6 rounded-full bg-background-200" />
          <span className="block h-1 w-full rounded-full bg-background-200" />
          <span className="block h-1 w-3/6 rounded-full bg-background-200" />
        </div>
      </div>
    </div>
  );
}

interface Props {
  object: ClinicalMediaObject;
  className?: string;
}

/**
 * Superfície visual de um Clinical Media Object — mesma regra do ClinicalMediaCard:
 * documento/laudo → representação de documento; thumbnail real quando existe;
 * caso contrário, o placeholder clínico local (SyntheticScan) com a variante
 * correta (Cube / B-Scan / Mapa / En Face).
 */
export default function MediaSurface({ object, className = "" }: Props) {
  if (object.isReport || object.kind === "document") {
    return <DocumentSurface className={className} />;
  }
  if (object.thumbnailUrl) {
    return (
      <img
        src={object.thumbnailUrl}
        alt=""
        title={object.laterality ?? ""}
        loading="lazy"
        decoding="async"
        className={`object-cover ${className}`}
      />
    );
  }
  return <SyntheticScan kind={object.scanKind} seed={object.scanSeed} variant={object.mediaVariant} className={className} />;
}