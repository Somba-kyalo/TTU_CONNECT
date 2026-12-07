import ttuLogo from "../assets/ttu-logo.png";

interface BrandLogoProps {
  size?: "sm" | "md" | "lg";
  showSubtitle?: boolean;
}

export function BrandLogo({ size = "md", showSubtitle = true }: BrandLogoProps) {
  const imgSize = size === "sm" ? "h-8 w-8" : size === "lg" ? "h-14 w-14" : "h-10 w-10";
  const titleSize = size === "sm" ? "text-base" : size === "lg" ? "text-xl" : "text-lg";

  return (
    <div className="flex items-center gap-3">
      <img
        src={ttuLogo}
        alt="Taita Taveta University Crest"
        className={`${imgSize} shrink-0 rounded-full bg-white object-contain p-0.5 ring-1 ring-ttu-border`}
      />
      <div className="leading-tight">
        <div className={`${titleSize} font-bold tracking-tight text-ttu-ink`}>
          TTU <span className="text-ttu-green">CONNECT</span>
        </div>
        {showSubtitle && (
          <div className="text-[11px] font-medium text-ttu-muted">
            Taita Taveta University
          </div>
        )}
      </div>
    </div>
  );
}
