import { useState } from "react";
import { ChevronDown } from "lucide-react";
import { MERCHANT_CATEGORIES } from "../../data/merchantCategories";

export function MerchantCategoryCombobox({ value, onChange, label = "Catégorie", id = "merchant-category" }) {
  const [isOpen, setIsOpen] = useState(false);
  const selected = MERCHANT_CATEGORIES.find(([categoryValue]) => categoryValue === value) ?? MERCHANT_CATEGORIES[0];

  return (
    <div
      className="relative flex min-w-0 flex-col gap-1.5"
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) setIsOpen(false);
      }}
    >
      <label htmlFor={id} className="text-sm font-semibold text-[#171717]">{label}</label>
      <button
        id={id}
        type="button"
        aria-haspopup="listbox"
        aria-expanded={isOpen}
        aria-controls={`${id}-options`}
        onClick={() => setIsOpen((open) => !open)}
        className="flex w-full items-center justify-between gap-3 rounded-xl border border-[#171717]/15 bg-white px-3.5 py-2.5 text-left text-sm font-normal text-[#171717] focus:border-[#5B3DF5] focus:outline-none"
      >
        <span>{selected[1]}</span>
        <span className="flex min-w-0 items-center gap-2">
          <span lang="ar" dir="rtl" className="truncate text-xs text-[#171717]/60">{selected[2]}</span>
          <ChevronDown className="h-4 w-4 shrink-0 text-[#171717]/50" aria-hidden="true" />
        </span>
      </button>
      {isOpen && (
        <div className="absolute left-0 right-0 top-full z-30 mt-1 max-h-64 overflow-y-auto rounded-xl border border-[#171717]/10 bg-white p-1 shadow-xl">
          <ul id={`${id}-options`} role="listbox" aria-label="Catégories de commerce">
            {MERCHANT_CATEGORIES.map(([categoryValue, nameFr, nameAr]) => (
              <li key={categoryValue}>
                <button
                  type="button"
                  role="option"
                  aria-selected={value === categoryValue}
                  onMouseDown={(event) => event.preventDefault()}
                  onClick={() => {
                    onChange(categoryValue);
                    setIsOpen(false);
                  }}
                  className={`flex w-full items-center justify-between gap-3 rounded-lg px-3 py-2 text-left text-sm hover:bg-[#F7F7FA] ${value === categoryValue ? "bg-[#F7F7FA]" : ""}`}
                >
                  <span>{nameFr}</span>
                  <span lang="ar" dir="rtl" className="text-xs text-[#171717]/55">{nameAr}</span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
