/**
 * OCULAR — Demo Imaging Dataset (INVESTOR DEMO 03.5)
 *
 * Curated, *synthetic* ophthalmic images used ONLY when Demo Mode is active.
 * There are NO real patients, NO PHI and NO external live queries — the assets
 * are deterministic clinical-style renderings served from the Readdy asset CDN,
 * so the pitch never depends on a clinic network or an external PACS.
 *
 * Design goals (quality > quantity):
 *  - Michael Thompson: a coherent longitudinal set (2024 → 2025 → 2026) across
 *    Macular OCT and Fundus Photography, OD and OS.
 *  - Sarah Williams / Robert Miller: a small generic set so their flow still looks
 *    clinical instead of abstract.
 *  - Everyone else keeps the lightweight local SyntheticScan placeholder.
 *
 * Period resolution is done by YEAR, never by hardcoded exam id — so the dataset
 * stays correct even when exams are re-dated or re-ordered.
 *
 * The asset URLs below are centralized here on purpose. If local binary storage
 * becomes available, only this block needs to be swapped for local paths.
 */
import type { ExamRecord, ExamEye, ExamSeriesRecord, ScanKind } from "@/types/examRecord";
import type { ExamImage } from "@/types/clinical";
import type {
  ClinicalModality,
  ExamImaging,
  ImagingSeries,
  ImagingStudy,
  ImagingTimeline,
  ImagingTimelineEntry,
  Laterality,
  StudyWithSeries,
  ViewerImage,
} from "@/types/imaging";

type EyeKey = "OD" | "OS";
type EyeAssets = Partial<Record<EyeKey, string[]>>;
type YearAssets = Partial<Record<number, EyeAssets>>;

interface DemoLibrary {
  /** Period-aware assets resolved by acquisition year (hero patients). */
  byYear?: Partial<Record<string, YearAssets>>;
  /** Year-independent assets (generic hero fallback). */
  generic?: Partial<Record<string, EyeAssets>>;
}

// ─────────────────────────────────────────────────────────────
// Asset catalogue — Michael Thompson (longitudinal)
// Realistic retinal fundus photography + OCT B-scans (synthetic).
// ─────────────────────────────────────────────────────────────

// Fundus Photography — 2024 baseline
const FUNDUS_2024_OD = "https://readdy.ai/api/search-image?query=Realistic%20color%20fundus%20photograph%20of%20a%20human%20retina%20right%20eye%20OD%20whole%20retinal%20field%20with%20a%20bright%20pale%20optic%20disc%20on%20the%20left%20nasal%20side%20and%20branching%20retinal%20arteries%20and%20veins%20radiating%20outward%20across%20the%20retina%2C%20the%20darker%20red%20macula%20region%20on%20the%20right%20temporal%20side%2C%20warm%20orange%20and%20red%20retinal%20tissue%20with%20fine%20capillary%20texture%2C%20even%20illumination%20and%20dark%20circular%20vignette%20framing%2C%20professional%20ophthalmic%20diagnostic%20photography%2C%20high%20detail%2C%20no%20text%20no%20logo&width=1200&height=900&seq=mth-fundus-2024-od-v2&orientation=landscape&nocache=true";
const FUNDUS_2024_OS = "https://readdy.ai/api/search-image?query=Realistic%20color%20fundus%20photograph%20of%20a%20human%20retina%20left%20eye%20OS%20whole%20retinal%20field%20mirrored%20orientation%20with%20a%20bright%20pale%20optic%20disc%20on%20the%20right%20nasal%20side%20and%20branching%20retinal%20arteries%20and%20veins%20radiating%20outward%2C%20the%20darker%20red%20macula%20region%20on%20the%20left%20temporal%20side%2C%20warm%20orange%20and%20red%20retinal%20tissue%20with%20fine%20capillary%20texture%2C%20even%20illumination%20and%20dark%20circular%20vignette%2C%20professional%20ophthalmic%20diagnostic%20photography%2C%20no%20text%20no%20logo&width=1200&height=900&seq=mth-fundus-2024-os-v2&orientation=landscape&nocache=true";

// Fundus Photography — 2025 previous (22/11/2025)
const FUNDUS_2025_OD = "https://readdy.ai/api/search-image?query=Realistic%20color%20fundus%20photograph%20of%20a%20human%20retina%20right%20eye%20OD%20showing%20a%20clear%20optic%20disc%20with%20visible%20cup%20on%20the%20left%20nasal%20side%2C%20branching%20retinal%20arteries%20and%20veins%20with%20arteriovenous%20crossings%2C%20the%20darker%20macula%20on%20the%20temporal%20side%2C%20warm%20orange%20and%20red%20retinal%20tissue%20with%20fine%20texture%2C%20slightly%20different%20acquisition%20angle%20and%20illumination%2C%20dark%20circular%20vignette%2C%20professional%20ophthalmic%20diagnostic%20photography%2C%20no%20text%20no%20logo&width=1200&height=900&seq=mth-fundus-2025-od-v2&orientation=landscape&nocache=true";
const FUNDUS_2025_OS = "https://readdy.ai/api/search-image?query=Realistic%20color%20fundus%20photograph%20of%20a%20human%20retina%20left%20eye%20OS%20mirrored%20orientation%20with%20a%20clear%20optic%20disc%20on%20the%20right%20nasal%20side%2C%20branching%20retinal%20vasculature%20across%20the%20retina%2C%20darker%20macula%20temporal%20to%20the%20disc%2C%20warm%20red%20orange%20retinal%20tissue%20texture%2C%20even%20illumination%20and%20dark%20circular%20vignette%20framing%2C%20professional%20ophthalmic%20diagnostic%20photography%2C%20no%20text%20no%20logo&width=1200&height=900&seq=mth-fundus-2025-os-v2&orientation=landscape&nocache=true";

// Fundus Photography — 2026 current (05/10/2026)
const FUNDUS_2026_OD = "https://readdy.ai/api/search-image?query=Realistic%20color%20fundus%20photograph%20of%20a%20human%20retina%20right%20eye%20OD%20with%20a%20well%20defined%20bright%20optic%20disc%20on%20the%20left%20nasal%20side%2C%20crisp%20branching%20retinal%20arteries%20and%20veins%20radiating%20from%20the%20disc%20across%20the%20retina%2C%20the%20darker%20red%20macula%20region%20on%20the%20right%20temporal%20side%2C%20warm%20orange%20and%20red%20retinal%20tissue%20with%20fine%20capillary%20texture%2C%20bright%20even%20illumination%20and%20dark%20circular%20vignette%20framing%2C%20professional%20ophthalmic%20diagnostic%20photography%2C%20high%20detail%2C%20no%20text%20no%20logo&width=1200&height=900&seq=mth-fundus-2026-od-v2&orientation=landscape&nocache=true";
const FUNDUS_2026_OS = "https://readdy.ai/api/search-image?query=Realistic%20color%20fundus%20photograph%20of%20a%20human%20retina%20left%20eye%20OS%20mirrored%20orientation%20with%20a%20well%20defined%20optic%20disc%20on%20the%20right%20nasal%20side%2C%20crisp%20branching%20retinal%20vasculature%20radiating%20across%20the%20retina%2C%20darker%20macula%20region%20temporal%20to%20the%20disc%2C%20warm%20orange%20and%20red%20retinal%20tissue%20with%20fine%20capillary%20texture%2C%20bright%20even%20illumination%20and%20dark%20circular%20vignette%2C%20professional%20ophthalmic%20diagnostic%20photography%2C%20high%20detail%2C%20no%20text%20no%20logo&width=1200&height=900&seq=mth-fundus-2026-os-v2&orientation=landscape&nocache=true";

// Macular OCT B-scans — 2024 baseline
const OCT_2024_OD = "https://readdy.ai/api/search-image?query=Grayscale%20optical%20coherence%20tomography%20OCT%20B-scan%20of%20the%20human%20macula%20horizontal%20cross%20section%20through%20the%20retina%2C%20deep%20black%20background%2C%20distinct%20hyperreflective%20inner%20retinal%20layers%20and%20hyporeflective%20bands%2C%20a%20clear%20foveal%20depression%20dip%20in%20the%20center%2C%20bright%20retinal%20pigment%20epithelium%20line%20with%20choroidal%20texture%20beneath%2C%20fine%20speckle%20noise%20and%20soft%20teal%20tint%2C%20clinical%20ophthalmic%20diagnostic%20imaging%2C%20no%20text%20no%20logo&width=1600&height=900&seq=mth-oct-2024-od-v2&orientation=landscape&nocache=true";
const OCT_2024_OS = "https://readdy.ai/api/search-image?query=Grayscale%20optical%20coherence%20tomography%20OCT%20B-scan%20of%20the%20human%20macula%20horizontal%20cross%20section%20mirrored%20orientation%2C%20deep%20black%20background%2C%20layered%20retinal%20tissue%20with%20hyperreflective%20and%20hyporeflective%20bands%2C%20preserved%20foveal%20depression%2C%20bright%20retinal%20pigment%20epithelium%20line%20and%20choroidal%20texture%20below%2C%20fine%20speckle%20noise%20and%20soft%20amber%20false%20colour%2C%20clinical%20ophthalmic%20diagnostic%20imaging%2C%20no%20text%20no%20logo&width=1600&height=900&seq=mth-oct-2024-os-v2&orientation=landscape&nocache=true";

// Macular OCT B-scans — 2025 previous (22/11/2025)
const OCT_2025_OD_A = "https://readdy.ai/api/search-image?query=Grayscale%20optical%20coherence%20tomography%20OCT%20B-scan%20of%20the%20human%20macula%20horizontal%20cross%20section%2C%20deep%20black%20background%2C%20distinct%20retinal%20layer%20bands%20with%20the%20retinal%20nerve%20fibre%20ganglion%20layers%20clearly%20visible%2C%20a%20shallow%20foveal%20depression%20in%20the%20centre%2C%20bright%20retinal%20pigment%20epithelium%20line%20and%20choroidal%20texture%20beneath%2C%20fine%20speckle%20noise%20with%20a%20subtle%20teal%20false%20colour%2C%20clinical%20ophthalmic%20diagnostic%20imaging%2C%20no%20text%20no%20logo&width=1600&height=900&seq=mth-oct-2025-od-a-v2&orientation=landscape&nocache=true";
const OCT_2025_OD_B = "https://readdy.ai/api/search-image?query=Grayscale%20optical%20coherence%20tomography%20OCT%20parafoveal%20B-scan%20of%20the%20human%20retina%20slightly%20nasal%20to%20the%20macula%2C%20deep%20black%20background%2C%20ordered%20retinal%20layer%20bands%20and%20bright%20retinal%20pigment%20epithelium%20line%2C%20choroidal%20vascular%20texture%20below%2C%20fine%20speckle%20noise%20and%20a%20faint%20amber%20hue%2C%20clinical%20ophthalmic%20diagnostic%20imaging%2C%20professional%20medical%20quality%2C%20no%20text%20no%20logo&width=1600&height=900&seq=mth-oct-2025-od-b-v2&orientation=landscape&nocache=true";
const OCT_2025_OS_A = "https://readdy.ai/api/search-image?query=Grayscale%20optical%20coherence%20tomography%20OCT%20B-scan%20of%20the%20human%20macula%20mirrored%20orientation%2C%20deep%20black%20background%2C%20well%20separated%20retinal%20layer%20bands%20with%20a%20preserved%20foveal%20depression%2C%20bright%20retinal%20pigment%20epithelium%20line%20and%20choroidal%20detail%2C%20fine%20speckle%20noise%20with%20a%20soft%20teal%20tint%2C%20clinical%20ophthalmic%20diagnostic%20imaging%2C%20no%20text%20no%20logo&width=1600&height=900&seq=mth-oct-2025-os-a-v2&orientation=landscape&nocache=true";
const OCT_2025_OS_B = "https://readdy.ai/api/search-image?query=Grayscale%20optical%20coherence%20tomography%20OCT%20parafoveal%20B-scan%20of%20the%20human%20retina%20temporal%20offset%2C%20deep%20black%20background%2C%20ordered%20retinal%20layer%20bands%20and%20choroidal%20texture%2C%20fine%20speckle%20noise%20with%20a%20faint%20amber%20false%20colour%2C%20clinical%20ophthalmic%20diagnostic%20imaging%2C%20professional%20medical%20quality%2C%20no%20text%20no%20logo&width=1600&height=900&seq=mth-oct-2025-os-b-v2&orientation=landscape&nocache=true";

// Macular OCT B-scans — 2026 current (05/10/2026)
const OCT_2026_OD_A = "https://readdy.ai/api/search-image?query=Grayscale%20optical%20coherence%20tomography%20OCT%20B-scan%20of%20the%20human%20macula%20horizontal%20cross%20section%2C%20deep%20black%20background%2C%20clearly%20resolved%20retinal%20layer%20bands%2C%20a%20pronounced%20foveal%20depression%20dip%20in%20the%20centre%2C%20bright%20retinal%20pigment%20epithelium%20line%20with%20choroidal%20texture%20below%2C%20fine%20speckle%20noise%20with%20subtle%20teal%20and%20amber%20false%20colour%2C%20high%20resolution%20clinical%20ophthalmic%20diagnostic%20imaging%2C%20no%20text%20no%20logo&width=1600&height=900&seq=mth-oct-2026-od-a-v2&orientation=landscape&nocache=true";
const OCT_2026_OD_B = "https://readdy.ai/api/search-image?query=Grayscale%20optical%20coherence%20tomography%20OCT%20parafoveal%20B-scan%20of%20the%20human%20retina%20nasal%20offset%2C%20deep%20black%20background%2C%20luminous%20inner%20retinal%20layers%20with%20fine%20reflectivity%20detail%20and%20choroidal%20vascular%20texture%2C%20fine%20speckle%20noise%20with%20a%20faint%20warm%20tint%2C%20clinical%20ophthalmic%20diagnostic%20imaging%2C%20professional%20medical%20quality%2C%20no%20text%20no%20logo&width=1600&height=900&seq=mth-oct-2026-od-b-v2&orientation=landscape&nocache=true";
const OCT_2026_OS_A = "https://readdy.ai/api/search-image?query=Grayscale%20optical%20coherence%20tomography%20OCT%20B-scan%20of%20the%20human%20macula%20mirrored%20orientation%2C%20deep%20black%20background%2C%20sharp%20retinal%20layer%20bands%20with%20a%20clear%20foveal%20depression%20and%20choroidal%20detail%2C%20fine%20speckle%20noise%20with%20a%20soft%20teal%20false%20colour%2C%20high%20resolution%20clinical%20ophthalmic%20diagnostic%20imaging%2C%20no%20text%20no%20logo&width=1600&height=900&seq=mth-oct-2026-os-a-v2&orientation=landscape&nocache=true";
const OCT_2026_OS_B = "https://readdy.ai/api/search-image?query=Grayscale%20optical%20coherence%20tomography%20OCT%20parafoveal%20B-scan%20of%20the%20human%20retina%20temporal%20offset%2C%20deep%20black%20background%2C%20ordered%20retinal%20layer%20bands%20and%20choroidal%20texture%2C%20fine%20speckle%20noise%20with%20a%20very%20soft%20amber%20tone%2C%20clinical%20ophthalmic%20diagnostic%20imaging%2C%20professional%20medical%20quality%2C%20no%20text%20no%20logo&width=1600&height=900&seq=mth-oct-2026-os-b-v2&orientation=landscape&nocache=true";

// ─────────────────────────────────────────────────────────────
// Macular OCT — DERIVED MEDIA OBJECTS (distinct visual products)
// A single OCT cube produces several visually different objects: the volume
// render, multiple B-scan cuts, the thickness map and the en-face/IR view.
// These assets make each object of the SAME exam look like a different product
// (never three copies of the same B-scan).
// ─────────────────────────────────────────────────────────────

// OCT Cube / Volume render — OD / OS
const OCT_CUBE_OD = "https://readdy.ai/api/search-image?query=Three%20dimensional%20rendered%20optical%20coherence%20tomography%20OCT%20cube%20volume%20of%20the%20human%20macula%20right%20eye%20showing%20stacked%20horizontal%20raster%20scan%20slabs%20in%20grayscale%20with%20a%20subtle%20teal%20depth%20gradient%2C%20deep%20navy%20black%20background%2C%20semi%20transparent%20layered%20retinal%20volume%20with%20a%20highlighted%20central%20foveal%20depression%2C%20volumetric%20clinical%20ophthalmic%20rendering%2C%20cinematic%20depth%2C%20no%20text%20no%20logo&width=1200&height=900&seq=oct-cube-od-v1&orientation=landscape&nocache=true";
const OCT_CUBE_OS = "https://readdy.ai/api/search-image?query=Three%20dimensional%20rendered%20optical%20coherence%20tomography%20OCT%20cube%20volume%20of%20the%20human%20macula%20left%20eye%20mirrored%20orientation%20showing%20stacked%20horizontal%20scan%20slabs%20in%20grayscale%20with%20a%20soft%20amber%20depth%20gradient%2C%20deep%20navy%20black%20background%2C%20translucent%20layered%20retinal%20volume%20with%20a%20highlighted%20foveal%20depression%2C%20volumetric%20clinical%20ophthalmic%20rendering%2C%20no%20text%20no%20logo&width=1200&height=900&seq=oct-cube-os-v1&orientation=landscape&nocache=true";

// OCT radial B-scan — OD / OS
const OCT_RADIAL_OD = "https://readdy.ai/api/search-image?query=Grayscale%20optical%20coherence%20tomography%20OCT%20radial%20B-scan%20montage%20of%20the%20human%20macula%20right%20eye%2C%20multiple%20linear%20retinal%20cross%20sections%20arranged%20at%20different%20angles%20like%20spokes%20crossing%20at%20the%20centre%2C%20deep%20black%20background%2C%20bright%20retinal%20pigment%20epithelium%20line%20and%20layered%20retinal%20bands%2C%20fine%20speckle%20noise%20with%20subtle%20teal%20false%20colour%2C%20clinical%20ophthalmic%20diagnostic%20imaging%2C%20no%20text%20no%20logo&width=1200&height=900&seq=oct-radial-od-v1&orientation=landscape&nocache=true";
const OCT_RADIAL_OS = "https://readdy.ai/api/search-image?query=Grayscale%20optical%20coherence%20tomography%20OCT%20radial%20B-scan%20montage%20of%20the%20human%20macula%20left%20eye%20mirrored%20orientation%2C%20several%20radial%20linear%20cross%20sections%20crossing%20at%20the%20central%20macula%2C%20deep%20black%20background%2C%20ordered%20retinal%20layer%20bands%20and%20bright%20retinal%20pigment%20epithelium%2C%20fine%20speckle%20noise%20with%20faint%20amber%20false%20colour%2C%20clinical%20ophthalmic%20diagnostic%20imaging%2C%20no%20text%20no%20logo&width=1200&height=900&seq=oct-radial-os-v1&orientation=landscape&nocache=true";

// OCT thickness map (color-coded) — OD / OS
const OCT_MAP_OD = "https://readdy.ai/api/search-image?query=Color%20coded%20optical%20coherence%20tomography%20OCT%20macular%20thickness%20map%20of%20the%20human%20retina%20right%20eye%2C%20circular%20en%20face%20map%20with%20a%20warm%20amber%20to%20yellow%20to%20deep%20red%20color%20scale%20representing%20retinal%20thickness%2C%20smooth%20concentric%20contour%20bands%20around%20the%20central%20foveal%20minimum%2C%20dark%20background%2C%20clinical%20ophthalmic%20thickness%20mapping%2C%20high%20detail%2C%20no%20text%20no%20logo&width=1200&height=900&seq=oct-map-od-v1&orientation=landscape&nocache=true";
const OCT_MAP_OS = "https://readdy.ai/api/search-image?query=Color%20coded%20optical%20coherence%20tomography%20OCT%20macular%20thickness%20map%20of%20the%20human%20retina%20left%20eye%20mirrored%20orientation%2C%20circular%20thickness%20map%20with%20an%20amber%20yellow%20to%20red%20color%20scale%2C%20smooth%20concentric%20thickness%20contour%20rings%20around%20a%20central%20foveal%20minimum%2C%20dark%20background%2C%20clinical%20ophthalmic%20thickness%20mapping%2C%20no%20text%20no%20logo&width=1200&height=900&seq=oct-map-os-v1&orientation=landscape&nocache=true";

// OCT en-face / infrared reflectance — OD / OS
const OCT_ENFACE_OD = "https://readdy.ai/api/search-image?query=Grayscale%20en%20face%20infrared%20reflectance%20OCT%20image%20of%20the%20human%20macula%20right%20eye%2C%20near%20infrared%20fundus%20style%20circular%20field%20with%20a%20bright%20optic%20disc%20on%20the%20left%20nasal%20side%20and%20delicate%20retinal%20capillary%20texture%2C%20uniform%20granular%20speckle%20pattern%2C%20dark%20circular%20vignette%20framing%2C%20clinical%20ophthalmic%20imaging%2C%20no%20text%20no%20logo&width=1200&height=900&seq=oct-enface-od-v1&orientation=landscape&nocache=true";
const OCT_ENFACE_OS = "https://readdy.ai/api/search-image?query=Grayscale%20en%20face%20infrared%20reflectance%20OCT%20image%20of%20the%20human%20macula%20left%20eye%20mirrored%20orientation%2C%20near%20infrared%20circular%20field%20with%20a%20bright%20optic%20disc%20on%20the%20right%20nasal%20side%20and%20fine%20retinal%20vasculature%20texture%2C%20uniform%20granular%20speckle%2C%20dark%20vignette%20framing%2C%20clinical%20ophthalmic%20imaging%2C%20no%20text%20no%20logo&width=1200&height=900&seq=oct-enface-os-v1&orientation=landscape&nocache=true";

// ─────────────────────────────────────────────────────────────
// Generic hero assets (Sarah Williams / Robert Miller)
// ─────────────────────────────────────────────────────────────
const GENERIC_OCT_OD = "https://readdy.ai/api/search-image?query=Grayscale%20optical%20coherence%20tomography%20OCT%20B-scan%20of%20the%20human%20macula%20horizontal%20cross%20section%20with%20a%20clear%20foveal%20depression%2C%20layered%20retinal%20tissue%2C%20bright%20retinal%20pigment%20epithelium%20line%20and%20choroidal%20texture%2C%20deep%20black%20background%2C%20fine%20speckle%20noise%20with%20subtle%20teal%20false%20colour%2C%20clinical%20ophthalmic%20diagnostic%20imaging%2C%20no%20text%20no%20logo&width=1600&height=900&seq=generic-oct-od-v2&orientation=landscape&nocache=true";
const GENERIC_OCT_OS = "https://readdy.ai/api/search-image?query=Grayscale%20optical%20coherence%20tomography%20OCT%20B-scan%20of%20the%20human%20macula%20mirrored%20orientation%20with%20a%20clear%20foveal%20depression%2C%20layered%20retinal%20tissue%20and%20choroidal%20detail%2C%20deep%20black%20background%2C%20fine%20speckle%20noise%20with%20soft%20amber%20false%20colour%2C%20clinical%20ophthalmic%20diagnostic%20imaging%2C%20no%20text%20no%20logo&width=1600&height=900&seq=generic-oct-os-v2&orientation=landscape&nocache=true";
const GENERIC_FUNDUS_OD = "https://readdy.ai/api/search-image?query=Realistic%20color%20fundus%20photograph%20of%20a%20human%20retina%20right%20eye%20OD%20with%20a%20bright%20optic%20disc%20on%20the%20left%20nasal%20side%2C%20branching%20retinal%20blood%20vessels%20radiating%20across%20the%20retina%2C%20darker%20macula%20region%20temporal%20to%20the%20disc%2C%20warm%20orange%20and%20red%20retinal%20tissue%20texture%2C%20even%20illumination%20and%20dark%20circular%20vignette%20framing%2C%20professional%20ophthalmic%20diagnostic%20photography%2C%20no%20text%20no%20logo&width=1200&height=900&seq=generic-fundus-od-v2&orientation=landscape&nocache=true";
const GENERIC_FUNDUS_OS = "https://readdy.ai/api/search-image?query=Realistic%20color%20fundus%20photograph%20of%20a%20human%20retina%20left%20eye%20OS%20mirrored%20orientation%20with%20a%20bright%20optic%20disc%20on%20the%20right%20nasal%20side%2C%20branching%20retinal%20vasculature%20across%20the%20retina%2C%20darker%20macula%20temporal%20to%20the%20disc%2C%20warm%20orange%20and%20red%20retinal%20tissue%20texture%2C%20dark%20circular%20vignette%2C%20professional%20ophthalmic%20diagnostic%20photography%2C%20no%20text%20no%20logo&width=1200&height=900&seq=generic-fundus-os-v2&orientation=landscape&nocache=true";

export const MICHAEL_THOMPSON_ID = "SYN-000001";
export const SARAH_WILLIAMS_ID = "SYN-000002";
export const ROBERT_MILLER_ID = "SYN-000003";

/** Canonical demonstration periods for the golden path (Michael Thompson). */
export const DEMO_CURRENT_YEAR = 2026;
export const DEMO_PREVIOUS_YEAR = 2025;
export const DEMO_BASELINE_YEAR = 2024;

const GENERIC_LIBRARY: DemoLibrary["generic"] = {
  OCT: { OD: [GENERIC_OCT_OD], OS: [GENERIC_OCT_OS] },
  FUNDUS: { OD: [GENERIC_FUNDUS_OD], OS: [GENERIC_FUNDUS_OS] },
};

const LIBRARIES: Record<string, DemoLibrary> = {
  [MICHAEL_THOMPSON_ID]: {
    byYear: {
      OCT: {
        2024: { OD: [OCT_2024_OD], OS: [OCT_2024_OS] },
        2025: { OD: [OCT_2025_OD_A, OCT_2025_OD_B], OS: [OCT_2025_OS_A, OCT_2025_OS_B] },
        2026: { OD: [OCT_2026_OD_A, OCT_2026_OD_B], OS: [OCT_2026_OS_A, OCT_2026_OS_B] },
      },
      FUNDUS: {
        2024: { OD: [FUNDUS_2024_OD], OS: [FUNDUS_2024_OS] },
        2025: { OD: [FUNDUS_2025_OD], OS: [FUNDUS_2025_OS] },
        2026: { OD: [FUNDUS_2026_OD], OS: [FUNDUS_2026_OS] },
      },
    },
  },
  [SARAH_WILLIAMS_ID]: { generic: GENERIC_LIBRARY },
  [ROBERT_MILLER_ID]: { generic: GENERIC_LIBRARY },
};

/** Exam id → acquisition year (UTC, deterministic). */
export function examYear(exam: ExamRecord): number {
  return new Date(exam.performedAt).getUTCFullYear();
}

function pickNearestYear(assets: YearAssets, year: number): EyeAssets | undefined {
  if (assets[year]) return assets[year];
  const years = Object.keys(assets)
    .map((k) => Number(k))
    .filter((n) => !Number.isNaN(n));
  if (years.length === 0) return undefined;
  const nearest = years.reduce((a, b) => (Math.abs(b - year) < Math.abs(a - year) ? b : a));
  return assets[nearest];
}

/**
 * Resolves the asset list for a given (patient, modality, eye, year).
 * Returns null when the patient has no curated demo imaging (→ SyntheticScan fallback).
 */
export function getDemoAssets(
  patientId: string | null | undefined,
  modalityCode: string,
  eye: EyeKey,
  year: number
): string[] | null {
  if (!patientId) return null;
  const lib = LIBRARIES[patientId];
  if (!lib) return null;

  const byModality = lib.byYear?.[modalityCode];
  if (byModality) {
    const period = pickNearestYear(byModality, year);
    if (period?.[eye]?.length) return period[eye] as string[];
  }
  const generic = lib.generic?.[modalityCode];
  if (generic?.[eye]?.length) return generic[eye] as string[];
  return null;
}

/** Single representative asset for an exam (thumbnails, headers). */
export function getExamAsset(exam: ExamRecord, eye?: ExamEye | null): string | null {
  const targetEye: EyeKey = eye === "OS" ? "OS" : "OD";
  const assets = getDemoAssets(exam.patientId, exam.modalityCode, targetEye, examYear(exam));
  return assets?.[0] ?? null;
}

/** True when the exam has curated demo imaging (so components can branch safely). */
export function hasDemoImaging(exam: ExamRecord): boolean {
  return buildDemoSeriesForExam(exam).length > 0;
}

// ─────────────────────────────────────────────────────────────
// Derived OCT media objects — distinct thumbnails per object kind
// ─────────────────────────────────────────────────────────────

/**
 * Tipo de objeto clínico derivado de um estudo OCT. Cada tipo aponta para um
 * asset visualmente DIFERENTE, para que os objetos do MESMO exame nunca
 * pareçam cópias uns dos outros.
 */
export type DemoMediaThumbKind =
  | "cube"
  | "bscan"
  | "bscanOffset"
  | "bscanRadial"
  | "thicknessMap"
  | "enface";

/** Assets derivados (não periódicos) por olho — Cube, radial, mapa e en-face. */
const OCT_DERIVED_POOL: Record<EyeKey, Partial<Record<DemoMediaThumbKind, string>>> = {
  OD: { cube: OCT_CUBE_OD, bscanRadial: OCT_RADIAL_OD, thicknessMap: OCT_MAP_OD, enface: OCT_ENFACE_OD },
  OS: { cube: OCT_CUBE_OS, bscanRadial: OCT_RADIAL_OS, thicknessMap: OCT_MAP_OS, enface: OCT_ENFACE_OS },
};

/**
 * Resolves a visually distinct thumbnail for a derived clinical media object.
 *  - OCT cubes/maps/en-face use dedicated type-specific assets (per eye).
 *  - B-scan cuts reuse the year-specific acquisition assets (central + offset).
 * Returns null when the patient has no curated demo imaging (→ local placeholder).
 */
export function getDemoMediaThumb(
  patientId: string | null | undefined,
  modalityCode: string,
  eye: EyeKey,
  kind: DemoMediaThumbKind,
  year: number
): string | null {
  if (!patientId || !LIBRARIES[patientId]) return null;

  if (modalityCode === "OCT") {
    if (kind === "bscan" || kind === "bscanOffset") {
      const yearAssets = getDemoAssets(patientId, modalityCode, eye, year);
      if (!yearAssets || yearAssets.length === 0) return OCT_DERIVED_POOL[eye][kind === "bscan" ? "cube" : "thicknessMap"] ?? null;
      if (kind === "bscan") return yearAssets[0];
      return yearAssets[1] ?? yearAssets[0];
    }
    return OCT_DERIVED_POOL[eye][kind] ?? null;
  }

  if (modalityCode === "FUNDUS" || modalityCode === "UWF") {
    const assets = getDemoAssets(patientId, modalityCode, eye, year);
    return assets?.[0] ?? null;
  }

  return null;
}

// ─────────────────────────────────────────────────────────────
// Series/study/instance builders (reuse the existing Viewer model)
// ─────────────────────────────────────────────────────────────

interface DemoSeriesDef {
  id: string;
  eye: EyeKey;
  label: string;
  images: string[];
  modality: string;
  scanKind: ScanKind;
}

function seriesLabel(exam: ExamRecord, eye: EyeKey): string {
  if (exam.scanKind === "oct") return `Macular Cube 512×128 — ${eye}`;
  if (exam.scanKind === "fundus") return `Color Fundus — ${eye}`;
  return `${exam.examType} — ${eye}`;
}

/** Deterministic series for a single exam (one per eye), matching the demo library. */
export function buildDemoSeriesForExam(exam: ExamRecord): DemoSeriesDef[] {
  const year = examYear(exam);
  const eyes: EyeKey[] = exam.eye === "OU" ? ["OD", "OS"] : [exam.eye === "OS" ? "OS" : "OD"];
  const out: DemoSeriesDef[] = [];
  eyes.forEach((eye) => {
    const images = getDemoAssets(exam.patientId, exam.modalityCode, eye, year);
    if (!images || images.length === 0) return;
    out.push({
      id: `${exam.id}-${eye}`,
      eye,
      label: seriesLabel(exam, eye),
      images,
      modality: exam.modalityCode,
      scanKind: exam.scanKind,
    });
  });
  return out;
}

/**
 * Maps the curated demo series to the Images-tab view model. One series per eye,
 * so the list is never duplicated ("Fundus Reference — OD / OS / OD / OS …").
 */
export function demoSeriesToExamSeries(exam: ExamRecord): ExamSeriesRecord[] {
  return buildDemoSeriesForExam(exam).map((def) => ({
    id: def.id,
    examId: exam.id,
    label: def.label,
    eye: def.eye,
    modalityCode: def.modality,
    imageCount: instanceCountFor(def.scanKind),
    scanKind: def.scanKind,
    scanSeed: exam.scanSeed,
  }));
}

/**
 * Builds the Patient Images gallery rows from the SAME demo source as the Viewer
 * and RetiSync (one image per series/eye), so there is a single source of truth.
 */
export function buildDemoExamImages(exams: ExamRecord[]): ExamImage[] {
  const out: ExamImage[] = [];
  for (const exam of exams) {
    for (const def of buildDemoSeriesForExam(exam)) {
      const url = def.images[0] ?? null;
      out.push({
        id: `${def.id}-img`,
        organization_id: "demo",
        patient_id: exam.patientId,
        exam_id: exam.id,
        storage_path: def.id,
        filename: `${def.eye}.jpg`,
        mime_type: "image/jpeg",
        size: null,
        modality: exam.modalityCode,
        eye: def.eye,
        is_primary: true,
        source: "demo",
        created_at: exam.performedAt,
        url,
      });
    }
  }
  return out;
}

const OCT_STACK = 128;
const FUNDUS_STACK = 1;

function instanceCountFor(scanKind: ScanKind): number {
  return scanKind === "oct" ? OCT_STACK : FUNDUS_STACK;
}

function buildStudy(exam: ExamRecord): ImagingStudy {
  return {
    id: `DMO-${exam.id}`,
    organization_id: "demo",
    patient_id: exam.patientId,
    exam_id: exam.id,
    device_id: null,
    study_instance_uid: exam.studyInstanceUid,
    accession_number: exam.accessionNumber,
    study_date: exam.performedAt,
    study_time: null,
    study_description: exam.examType,
    modality: exam.modalityCode,
    source: "dicom",
    status: "ready",
    match_result: "MATCHED",
    match_confidence: 100,
    patient_name_raw: exam.patientName,
    patient_id_raw: exam.mrn,
    patient_birth_date_raw: null,
    patient_sex_raw: null,
    metadata: null,
    received_at: exam.performedAt,
    created_at: exam.performedAt,
    updated_at: null,
    laterality: exam.eye,
    source_api: "readdy",
    devices: [{ manufacturer: exam.manufacturer, model: exam.device }],
  };
}

function buildSeries(exam: ExamRecord, studyId: string, def: DemoSeriesDef, index: number): ImagingSeries {
  const count = instanceCountFor(def.scanKind);
  return {
    id: `DMS-${exam.id}-${def.eye}`,
    organization_id: "demo",
    study_id: studyId,
    series_instance_uid: null,
    series_number: index + 1,
    series_description: def.label,
    modality: def.modality,
    body_part: "Eye",
    laterality: def.eye,
    instance_count: count,
    metadata: null,
    created_at: exam.performedAt,
    updated_at: null,
  };
}

function buildInstances(
  exam: ExamRecord,
  studyId: string,
  series: ImagingSeries,
  def: DemoSeriesDef
): ViewerImage[] {
  const count = instanceCountFor(def.scanKind);
  return Array.from({ length: count }, (_, i) => {
    const url = def.images[i % def.images.length];
    const id = `DMI-${exam.id}-${def.eye}-${i + 1}`;
    return {
      id,
      patientId: exam.patientId,
      examId: exam.id,
      studyId,
      seriesId: series.id,
      instanceId: id,
      filename: `${def.eye}-${String(i + 1).padStart(3, "0")}`,
      modality: def.modality,
      eye: def.eye,
      thumbnailUrl: url,
      previewUrl: url,
      originalUrl: url,
      seriesDescription: def.label,
      instanceNumber: i + 1,
      numberOfFrames: def.scanKind === "oct" ? 128 : 1,
      createdAt: exam.performedAt,
      origin: "imaging",
    };
  });
}

/** Builds the Viewer imaging model for a set of demo exams (reuses StudyWithSeries). */
export function buildExamImaging(exams: ExamRecord[]): ExamImaging {
  const studies: StudyWithSeries[] = [];
  for (const exam of exams) {
    const defs = buildDemoSeriesForExam(exam);
    if (defs.length === 0) continue;
    const study = buildStudy(exam);
    const series = defs.map((def, idx) => {
      const s = buildSeries(exam, study.id, def, idx);
      const instances = buildInstances(exam, study.id, s, def);
      return { series: s, instances };
    });
    studies.push({ study, series });
  }
  return { studies, legacy: [] };
}

// ─────────────────────────────────────────────────────────────
// Fundus pair for RetiSync (previous ↔ current, same modality)
// ─────────────────────────────────────────────────────────────

export interface DemoComparisonSide {
  exam: ExamRecord;
  eye: EyeKey;
  images: string[];
  label: string;
}

export interface DemoFundusPair {
  previous: DemoComparisonSide;
  current: DemoComparisonSide;
}

function sideFor(exam: ExamRecord, eye: EyeKey): DemoComparisonSide {
  return {
    exam,
    eye,
    images: getDemoAssets(exam.patientId, exam.modalityCode, eye, examYear(exam)) ?? [],
    label: exam.examType,
  };
}

/**
 * Selects the canonical Fundus pair by YEAR (never by raw chronology): the latest
 * Fundus exam is "current" and the Fundus exam from the previous demonstration
 * period is "previous". Intermediate exams remain in the timeline but can never
 * become the primary comparison target of the golden path.
 */
export function pairFundusExams(exams: ExamRecord[]): { current: ExamRecord; previous: ExamRecord } | null {
  const fundus = exams
    .filter((e) => e.scanKind === "fundus")
    .slice()
    .sort((a, b) => new Date(b.performedAt).getTime() - new Date(a.performedAt).getTime());
  if (fundus.length < 2) return null;
  const current = fundus[0];
  const currentYear = examYear(current);
  const previous = fundus.find((e) => examYear(e) < currentYear) ?? fundus[1];
  return { current, previous };
}

/** Fundus Previous ↔ Current pair (used to drive RetiSync for the golden path). */
export function findFundusPair(exams: ExamRecord[], preferredEye?: EyeKey): DemoFundusPair | null {
  const pair = pairFundusExams(exams);
  if (!pair) return null;
  const eye: EyeKey =
    preferredEye ?? (pair.current.eye === "OS" ? "OS" : pair.current.eye === "OD" ? "OD" : "OD");
  return {
    current: sideFor(pair.current, eye),
    previous: sideFor(pair.previous, eye),
  };
}

/** Whether a patient has any curated demo imaging at all. */
export function hasDemoLibrary(patientId: string | null | undefined): boolean {
  return Boolean(patientId && LIBRARIES[patientId]);
}

// ─────────────────────────────────────────────────────────────
// Imaging Workspace timeline (derived from the same demo exams)
// ─────────────────────────────────────────────────────────────

/** Builds the longitudinal timeline so the Imaging Workspace matrix is coherent. */
export function buildDemoTimeline(patientId: string, exams: ExamRecord[]): ImagingTimeline {
  const map = new Map<string, ImagingTimelineEntry>();
  exams
    .filter((e) => buildDemoSeriesForExam(e).length > 0)
    .forEach((exam) => {
      const date = exam.performedAt.slice(0, 10);
      const modality = exam.clinicalModality;
      const key = `${date}|${modality}`;
      const defs = buildDemoSeriesForExam(exam);
      const instances = defs.reduce((acc, d) => acc + instanceCountFor(d.scanKind), 0);
      const existing = map.get(key);
      if (existing) {
        existing.studyIds.push(`DMO-${exam.id}`);
        existing.examIds.push(exam.id);
        existing.seriesCount = (existing.seriesCount ?? 0) + defs.length;
        existing.instanceCount = (existing.instanceCount ?? 0) + instances;
      } else {
        map.set(key, {
          id: key,
          date,
          occurredAt: exam.performedAt,
          modality,
          laterality: exam.eye as Laterality,
          status: "available",
          deviceId: null,
          studyIds: [`DMO-${exam.id}`],
          examIds: [exam.id],
          devices: [{ manufacturer: exam.manufacturer, model: exam.device }],
          seriesCount: defs.length,
          instanceCount: instances,
          processingStatus: "READY",
          source: "readdy",
        });
      }
    });

  const entries = Array.from(map.values()).sort((a, b) => a.date.localeCompare(b.date));
  const modalities = Array.from(
    new Set(entries.map((e) => e.modality).filter((m): m is ClinicalModality => Boolean(m)))
  );
  const dates = Array.from(new Set(entries.map((e) => e.date))).sort();
  return { entries, modalities, dates, hasMore: false, source: "readdy" };
}