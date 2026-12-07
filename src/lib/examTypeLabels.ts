import i18n from "@/i18n";

/**
 * Semantic label for a clinical exam type.
 *
 * The dataset stores exam types as technical/English strings (e.g. "Macular OCT",
 * "Fundus Photography") alongside legacy Portuguese strings ("OCT Mácula").
 * The UI must render a clinically coherent, localized label without ever
 * mutating the underlying data value. Unknown types fall back to the raw value
 * so nothing is ever invented.
 */
const PATTERNS: Array<{ match: RegExp; key: string }> = [
  { match: /optic\s*nerve\s*oct|oct\s*cfnr|cfnr|rnfl/i, key: "examTypeLabel.opticNerveOct" },
  { match: /macular\s*oct|oct\s*(de\s*)?m[aá]cula|oct\s*macula/i, key: "examTypeLabel.macularOct" },
  { match: /ultra.?wide|\buwf\b/i, key: "examTypeLabel.ultraWidefield" },
  { match: /fundus|retinograf/i, key: "examTypeLabel.fundusPhotography" },
  { match: /visual\s*field|campo\s*visual|campimetr|perimetr/i, key: "examTypeLabel.visualField" },
  { match: /pachymetr|paquimetr/i, key: "examTypeLabel.pachymetry" },
  { match: /topograf|topography/i, key: "examTypeLabel.cornealTopography" },
  { match: /anterior\s*segment|segmento\s*anterior/i, key: "examTypeLabel.anteriorSegment" },
  { match: /tomograf|tomography/i, key: "examTypeLabel.tomography" },
  { match: /angio/i, key: "examTypeLabel.angiography" },
  { match: /biometr/i, key: "examTypeLabel.biometry" },
];

/** Resolves the i18n key for a raw exam type, or null when unmapped. */
export function examTypeKey(raw: string | null | undefined): string | null {
  const value = (raw ?? "").trim();
  if (!value) return null;
  const found = PATTERNS.find((p) => p.match.test(value));
  return found?.key ?? null;
}

/** Localized exam type label. Falls back to the raw value when unmapped. */
export function examTypeLabel(raw: string | null | undefined): string {
  const value = (raw ?? "").trim();
  if (!value) return "—";
  const key = examTypeKey(value);
  if (!key) return value;
  const translated = i18n.t(key);
  return translated === key ? value : translated;
}