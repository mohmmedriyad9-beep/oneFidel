export function Card({ children, className = "" }) {
  return (
    <div
      className={`rounded-2xl border border-[#171717]/10 bg-[#FFFFFF] p-6 ${className}`}
    >
      {children}
    </div>
  );
}
