import React from "react";

type BadgeVariant = "green" | "blue" | "gold" | "red" | "neutral";

const STYLES: Record<BadgeVariant, string> = {
  green: "bg-ttu-greenSoft text-ttu-greenDark border-ttu-green/25",
  blue: "bg-ttu-blueSoft text-ttu-blueDark border-ttu-blue/25",
  gold: "bg-ttu-goldSoft text-ttu-gold border-ttu-gold/25",
  red: "bg-red-50 text-ttu-red border-red-200",
  neutral: "bg-ttu-canvas text-ttu-muted border-ttu-border",
};

export function StatusBadge({
  variant = "neutral",
  children,
}: {
  variant?: BadgeVariant;
  children: React.ReactNode;
}) {
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-xs font-medium ${STYLES[variant]}`}
    >
      {children}
    </span>
  );
}
