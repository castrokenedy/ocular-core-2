import type { ScanKind } from "@/types/examRecord";

interface SyntheticScanProps {
  kind: ScanKind;
  seed: number;
  className?: string;
  /**
   * Variante visual opcional — permite que objetos derivados do MESMO exame
   * (Cube, B-Scan central/offset/radial, Mapa de Espessura, En Face) sejam
   * renderizados de forma claramente diferente entre si. Sem isso, todos os
   * placeholders de uma mesma modalidade pareciam idênticos.
   */
  variant?: string;
}

/**
 * SyntheticScan — a fully local, deterministic visual placeholder for demo exams.
 *
 * It renders an abstract "technical visualization" using only CSS gradients: there
 * are NO external requests at runtime, NO real patient imagery, and NO PHI. This is
 * clearly decorative — it is never presented as a diagnostic rendering.
 */
export default function SyntheticScan({ kind, seed, className = "", variant }: SyntheticScanProps) {
  const h1 = seed % 30; // small deterministic variation
  const h2 = (seed * 7) % 25;

  if (variant === "cube") {
    // OCT Cube / Volume — stacked raster slabs with depth.
    const skew = 12 + (seed % 6);
    return (
      <div
        className={`relative h-full w-full overflow-hidden ${className}`}
        style={{ backgroundColor: "#070b12" }}
        role="img"
        aria-label="Rendered OCT cube volume (demo)"
      >
        {Array.from({ length: 9 }).map((_, i) => (
          <div
            key={i}
            className="absolute left-1/2"
            style={{
              top: `${16 + i * 7}%`,
              width: "62%",
              height: "7%",
              transform: `translateX(-50%) skewX(${-skew + i * 2}deg)`,
              background:
                "linear-gradient(90deg, rgba(30,60,100,0.55), rgba(120,200,230,0.55), rgba(30,60,100,0.55))",
              borderTop: "1px solid rgba(180,230,245,0.5)",
              opacity: 0.9 - i * 0.04,
            }}
          />
        ))}
        <div
          className="absolute inset-0"
          style={{
            background: "radial-gradient(ellipse 55% 40% at 50% 52%, rgba(45,212,191,0.22), transparent 70%)",
          }}
        />
      </div>
    );
  }

  if (variant === "map") {
    // Thickness Map — warm color-coded concentric map.
    return (
      <div
        className={`relative h-full w-full overflow-hidden ${className}`}
        style={{ backgroundColor: "#0c1420" }}
        role="img"
        aria-label="Synthetic OCT thickness map (demo)"
      >
        <div
          className="absolute inset-0"
          style={{
            background:
              "radial-gradient(circle at 50% 50%, #1f3a8a 0%, #2dd4bf 16%, #facc15 40%, #f97316 62%, #dc2626 82%, #0c1420 94%)",
            opacity: 0.92,
          }}
        />
        <div
          className="absolute inset-0 opacity-45"
          style={{
            backgroundImage:
              "repeating-radial-gradient(circle at 50% 50%, rgba(255,255,255,0.22) 0 1px, transparent 1px 14px)",
          }}
        />
      </div>
    );
  }

  if (variant === "enface") {
    // En Face / IR reflectance — grayscale circular field with speckle.
    const drift = seed % 5;
    return (
      <div
        className={`relative h-full w-full overflow-hidden ${className}`}
        style={{ backgroundColor: "#05070a" }}
        role="img"
        aria-label="Synthetic en-face IR OCT (demo)"
      >
        <div
          className="absolute left-1/2 top-1/2 h-[84%] w-[84%] -translate-x-1/2 -translate-y-1/2 rounded-full"
          style={{
            background: `radial-gradient(circle at ${44 + drift}% 50%, #d8dee6 0%, #9aa6b2 38%, #4a5560 70%, #12181f 92%)`,
          }}
        />
        <div
          className="absolute inset-0 opacity-60"
          style={{
            backgroundImage: "radial-gradient(rgba(255,255,255,0.5) 0.8px, transparent 1px)",
            backgroundSize: `${6 + (seed % 3)}px ${6 + (seed % 3)}px`,
            maskImage: "radial-gradient(circle at 50% 50%, #000 46%, transparent 58%)",
            WebkitMaskImage: "radial-gradient(circle at 50% 50%, #000 46%, transparent 58%)",
          }}
        />
        <div
          className="absolute inset-0"
          style={{ boxShadow: "inset 0 0 46px 14px rgba(0,0,0,0.65)" }}
        />
      </div>
    );
  }

  if (kind === "fundus") {
    const warm = `hsl(${18 + h1}, 78%, ${44 + (seed % 6)}%)`;
    const warmDark = `hsl(${8 + h2}, 70%, 22%)`;
    return (
      <div
        className={`relative h-full w-full overflow-hidden ${className}`}
        style={{ backgroundColor: warmDark }}
        role="img"
        aria-label="Synthetic retinal visualization (demo)"
      >
        <div
          className="absolute inset-0"
          style={{
            background: `radial-gradient(circle at 38% 44%, ${warm} 0%, hsl(${20 + h1}, 72%, 34%) 38%, ${warmDark} 78%)`,
          }}
        />
        <div
          className="absolute inset-0 opacity-70"
          style={{
            background:
              "radial-gradient(ellipse 30% 12% at 55% 55%, rgba(255,225,170,0.55), transparent 70%)," +
              "radial-gradient(ellipse 18% 46% at 62% 40%, rgba(90,20,10,0.35), transparent 70%)," +
              "radial-gradient(ellipse 60% 8% at 45% 62%, rgba(90,20,10,0.28), transparent 70%)",
          }}
        />
        <div
          className="absolute inset-0"
          style={{ boxShadow: "inset 0 0 42px 12px rgba(0,0,0,0.55)" }}
        />
      </div>
    );
  }

  if (kind === "visual_field") {
    return (
      <div
        className={`relative h-full w-full overflow-hidden bg-foreground-950 ${className}`}
        role="img"
        aria-label="Synthetic visual field grid (demo)"
        style={{ backgroundColor: "#0b1220" }}
      >
        <div
          className="absolute inset-0"
          style={{
            backgroundImage:
              "radial-gradient(rgba(120,220,190,0.85) 1.2px, transparent 1.4px)",
            backgroundSize: `${10 + (seed % 4)}px ${10 + (seed % 4)}px`,
            maskImage: "radial-gradient(circle at 50% 50%, #000 62%, transparent 78%)",
            WebkitMaskImage: "radial-gradient(circle at 50% 50%, #000 62%, transparent 78%)",
            opacity: 0.85,
          }}
        />
        <div
          className="absolute inset-0"
          style={{
            background:
              "radial-gradient(circle at 62% 46%, rgba(255,80,80,0.35) 0%, transparent 22%)",
          }}
        />
      </div>
    );
  }

  if (kind === "anterior") {
    const iris = `hsl(${200 + h1}, 42%, ${36 + (seed % 8)}%)`;
    return (
      <div
        className={`relative h-full w-full overflow-hidden ${className}`}
        style={{ backgroundColor: "#111a24" }}
        role="img"
        aria-label="Synthetic anterior segment visualization (demo)"
      >
        <div
          className="absolute left-1/2 top-1/2 h-[78%] w-[78%] -translate-x-1/2 -translate-y-1/2 rounded-full"
          style={{ background: `radial-gradient(circle, #f3e6cf 0%, ${iris} 34%, #0c1118 72%)` }}
        />
        <div
          className="absolute left-1/2 top-1/2 h-[26%] w-[26%] -translate-x-1/2 -translate-y-1/2 rounded-full"
          style={{ background: "radial-gradient(circle, #0a0f14 0%, #1b2632 70%, transparent 100%)" }}
        />
      </div>
    );
  }

  if (kind === "topography") {
    return (
      <div
        className={`relative h-full w-full overflow-hidden ${className}`}
        style={{ backgroundColor: "#0c1420" }}
        role="img"
        aria-label="Synthetic corneal topography map (demo)"
      >
        <div
          className="absolute inset-0"
          style={{
            background:
              "radial-gradient(circle at 50% 50%, #2dd4bf 0%, #22d3ee 18%, #3b82f6 34%, #a855f7 50%, #f59e0b 66%, #ef4444 82%, #0c1420 92%)",
            opacity: 0.9,
          }}
        />
        <div
          className="absolute inset-0 opacity-40"
          style={{
            backgroundImage:
              "repeating-radial-gradient(circle at 50% 50%, rgba(255,255,255,0.25) 0 1px, transparent 1px 12px)",
          }}
        />
      </div>
    );
  }

  // OCT / default — layered cross-section bands with a central foveal dip.
  // As variantes deslocam a depressão (offset) ou inclinam as bandas (radial)
  // para que cortes diferentes do mesmo exame pareçam realmente diferentes.
  const isOffset = variant === "octOffset";
  const isRadial = variant === "octRadial";
  const bandTop = 30 + (seed % 18);
  const dipLeft = isOffset ? 68 : 50;
  return (
    <div
      className={`relative h-full w-full overflow-hidden ${className}`}
      style={{ backgroundColor: "#0a0f16" }}
      role="img"
      aria-label="Synthetic OCT cross-section (demo)"
    >
      <div
        className="absolute inset-x-0 top-[18%] h-[64%]"
        style={{
          background:
            "repeating-linear-gradient(180deg, rgba(220,235,255,0.16) 0 2px, rgba(10,15,22,0) 2px 6px)," +
            "linear-gradient(180deg, rgba(70,120,190,0.35), rgba(20,40,80,0.6))",
          transform: isRadial ? "rotate(-8deg) scaleX(1.25)" : undefined,
        }}
      />
      {isRadial && (
        <div
          className="absolute inset-x-0"
          style={{
            top: `${bandTop - 2}%`,
            height: "30%",
            background:
              "repeating-linear-gradient(115deg, rgba(180,220,255,0.35) 0 2px, transparent 2px 9px)",
          }}
        />
      )}
      <div
        className="absolute inset-x-0"
        style={{
          top: `${bandTop}%`,
          height: "26%",
          background: isRadial
            ? "radial-gradient(ellipse 30% 120% at 40% 0%, rgba(255,235,150,0.7), rgba(120,190,255,0.26) 60%, transparent 82%)"
            : `radial-gradient(ellipse 42% 120% at ${dipLeft}% 0%, rgba(255,235,150,0.75), rgba(120,190,255,0.28) 60%, transparent 82%)`,
        }}
      />
      <div
        className="absolute inset-x-0"
        style={{
          top: `${bandTop + 22}%`,
          height: "4%",
          background: `radial-gradient(ellipse 26% 140% at ${dipLeft}% 50%, rgba(255,255,255,0.85), transparent 70%)`,
        }}
      />
    </div>
  );
}