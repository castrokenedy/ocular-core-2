/**
 * Data provenance — distinguishes genuine clinical data from synthetic/demo data.
 *
 * This is intentionally minimal for INVESTOR DEMO 01: it establishes the contract
 * so that INVESTOR DEMO 02 (Synthetic Clinical Dataset) can tag records without a
 * later refactor. Synthetic records must NEVER be silently mixed with real clinical
 * data — consumers can branch on `provenance` whenever the distinction matters.
 */
export type DataProvenance = "real" | "synthetic";

export function isSynthetic(provenance: DataProvenance | undefined | null): boolean {
  return provenance === "synthetic";
}

export function isReal(provenance: DataProvenance | undefined | null): boolean {
  return provenance !== "synthetic";
}

interface Provenanced {
  provenance?: DataProvenance;
}

/** Splits a mixed collection into real vs synthetic without dropping anything. */
export function partitionByProvenance<T extends Provenanced>(items: T[]) {
  return {
    real: items.filter((i) => isReal(i.provenance)),
    synthetic: items.filter((i) => isSynthetic(i.provenance)),
  };
}