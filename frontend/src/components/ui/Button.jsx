export function Button({
  children,
  variant = "primary",
  type = "button",
  disabled = false,
  loading = false,
  className = "",
  ...props
}) {
  const variants = {
    primary: "bg-[#5B3DF5] text-[#FFFFFF] hover:bg-[#5B3DF5]/90",
    accent: "bg-[#19C37D] text-[#FFFFFF] hover:bg-[#19C37D]/90",
    secondary: "bg-[#F7F7FA] text-[#171717] border border-[#171717]/10 hover:bg-[#171717]/5",
    outline: "bg-[#FFFFFF] text-[#171717] border border-[#171717]/15 hover:bg-[#F7F7FA]",
  };

  return (
    <button
      type={type}
      disabled={disabled || loading}
      className={`inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition cursor-pointer disabled:cursor-not-allowed disabled:opacity-50 ${variants[variant] || variants.primary} ${className}`}
      {...props}
    >
      {loading ? "Chargement..." : children}
    </button>
  );
}
