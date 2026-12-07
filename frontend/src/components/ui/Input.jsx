export function Input({
  label,
  error,
  id,
  className = "",
  ...props
}) {
  return (
    <div className="flex flex-col gap-1.5">
      {label && (
        <label
          htmlFor={id}
          className="text-sm font-semibold text-[#171717]"
        >
          {label}
        </label>
      )}
      <input
        id={id}
        className={`w-full rounded-xl border border-[#171717]/15 bg-[#FFFFFF] px-3.5 py-2.5 text-sm text-[#171717] placeholder:text-[#171717]/40 focus:border-[#5B3DF5] focus:outline-none ${className}`}
        {...props}
      />
      {error && (
        <p className="text-xs font-semibold text-[#171717]">{error}</p>
      )}
    </div>
  );
}
