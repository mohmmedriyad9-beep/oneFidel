import { useState } from "react";
import moroccoCommunes from "../../data/morocco-communes.json";

const normalizeForSearch = (value) => String(value ?? "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLocaleLowerCase("fr").trim();

const FEATURED_CITY_NAMES = [
  "Casablanca", "Rabat", "Marrakech", "Tanger", "Fès", "Agadir", "Meknès", "Oujda",
  "Tétouan", "Kénitra", "Safi", "Mohammedia",
];

function CityCombobox({ value, onChange, label = "Ville", required = false, id = "merchant-city" }) {
  const [isOpen, setIsOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);
  const normalizedQuery = normalizeForSearch(value);
  const matchingPlaces = normalizedQuery
    ? moroccoCommunes.filter((place) =>
        normalizeForSearch(`${place.name} ${place.nameAr}`).includes(normalizedQuery),
      )
    : FEATURED_CITY_NAMES
        .map((name) => moroccoCommunes.find((place) => normalizeForSearch(place.name) === normalizeForSearch(name)))
        .filter(Boolean);
  const places = matchingPlaces.slice(0, 8);
  const exactMatch = moroccoCommunes.some(
    (place) => normalizeForSearch(place.name) === normalizedQuery || normalizeForSearch(place.nameAr) === normalizedQuery,
  );
  const showCustomValue = Boolean(value.trim()) && !exactMatch;

  const selectPlace = (name) => {
    onChange(name);
    setIsOpen(false);
    setActiveIndex(0);
  };

  const handleKeyDown = (event) => {
    if (event.key === "ArrowDown") {
      event.preventDefault();
      setIsOpen(true);
      setActiveIndex((index) => Math.min(index + 1, places.length + (showCustomValue ? 1 : 0) - 1));
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      setIsOpen(true);
      setActiveIndex((index) => Math.max(0, index - 1));
    } else if (event.key === "Enter" && isOpen) {
      event.preventDefault();
      if (activeIndex < places.length) {
        selectPlace(places[activeIndex].name);
      } else if (showCustomValue) {
        selectPlace(value.trim());
      }
    } else if (event.key === "Escape") {
      setIsOpen(false);
    }
  };

  return (
    <div className="relative flex min-w-0 flex-col gap-1.5">
      <label htmlFor={id} className="text-sm font-semibold text-[#171717]">{label}</label>
      <input
        id={id}
        role="combobox"
        aria-autocomplete="list"
        aria-expanded={isOpen}
        aria-controls={`${id}-options`}
        aria-activedescendant={isOpen ? `${id}-option-${activeIndex}` : undefined}
        autoComplete="off"
        value={value}
        onFocus={() => setIsOpen(true)}
        onChange={(event) => {
          onChange(event.target.value);
          setIsOpen(true);
          setActiveIndex(0);
        }}
        onKeyDown={handleKeyDown}
        onBlur={(event) => {
          if (!event.currentTarget.parentElement?.contains(event.relatedTarget)) setIsOpen(false);
        }}
        placeholder="Rechercher une ville ou une commune"
        required={required}
        className="w-full rounded-xl border border-[#171717]/15 bg-[#FFFFFF] px-3.5 py-2.5 text-sm text-[#171717] placeholder:text-[#171717]/40 focus:border-[#5B3DF5] focus:outline-none"
      />
      {isOpen && (
        <div className="absolute left-0 right-0 top-full z-30 mt-1 max-h-64 overflow-y-auto rounded-xl border border-[#171717]/10 bg-white p-1 shadow-xl">
          <ul id={`${id}-options`} role="listbox" aria-label="Villes et communes du Maroc">
            {places.map((place, index) => (
              <li key={`${place.name}-${place.nameAr}`}>
                <button
                  id={`${id}-option-${index}`}
                  type="button"
                  role="option"
                  aria-selected={normalizeForSearch(value) === normalizeForSearch(place.name)}
                  onMouseDown={(event) => event.preventDefault()}
                  onMouseEnter={() => setActiveIndex(index)}
                  onClick={() => selectPlace(place.name)}
                  className={`flex w-full items-center justify-between gap-3 rounded-lg px-3 py-2 text-left text-sm hover:bg-[#F7F7FA] ${activeIndex === index ? "bg-[#F7F7FA]" : ""}`}
                >
                  <span>{place.name}</span>
                  <span lang="ar" dir="rtl" className="text-xs text-[#171717]/55">{place.nameAr}</span>
                </button>
              </li>
            ))}
            {showCustomValue && (
              <li>
                <button
                  id={`${id}-option-${places.length}`}
                  type="button"
                  role="option"
                  aria-selected={activeIndex === places.length}
                  onMouseDown={(event) => event.preventDefault()}
                  onMouseEnter={() => setActiveIndex(places.length)}
                  onClick={() => selectPlace(value.trim())}
                  className={`w-full rounded-lg px-3 py-2 text-left text-sm text-[#5B3DF5] hover:bg-[#F7F7FA] ${activeIndex === places.length ? "bg-[#F7F7FA]" : ""}`}
                >
                  Utiliser « {value.trim()} »
                </button>
              </li>
            )}
            {places.length === 0 && !showCustomValue && (
              <li className="px-3 py-2 text-sm text-[#171717]/55">Aucune ville trouvée.</li>
            )}
          </ul>
        </div>
      )}
    </div>
  );
}

export { CityCombobox };
