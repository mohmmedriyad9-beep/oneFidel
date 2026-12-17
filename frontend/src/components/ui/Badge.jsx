export function Badge({ children, variant = "neutral", className = "" }) {
  const variants = {
    purple: "bg-[#5B3DF5]/10 text-[#5B3DF5]",
    green: "bg-[#19C37D]/15 text-[#19C37D]",
    yellow: "bg-amber-100 text-amber-800",
    neutral: "bg-[#F7F7FA] text-[#171717]/80 border border-[#171717]/10",
  };

  return (
    <span
      className={`inline-flex items-center rounded-full px-3 py-1 text-xs font-semibold ${variants[variant] || variants.neutral} ${className}`}
    >
      {children}
    </span>
  );
}
