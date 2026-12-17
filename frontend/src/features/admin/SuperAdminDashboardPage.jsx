import { useEffect, useState } from "react";
import { jsPDF } from "jspdf";
import QRCode from "qrcode";
import { Activity, CalendarDays, Check, ChevronLeft, ChevronRight, Clock, Copy, Download, Eye, Layers, LogOut, MapPin, Pencil, Plus, Power, PowerOff, QrCode, Search, Share2, Store, Trash2, Users, X } from "lucide-react";
import { Badge } from "../../components/ui/Badge";
import { Button } from "../../components/ui/Button";
import { Card } from "../../components/ui/Card";
import { Input } from "../../components/ui/Input";
import { CityCombobox } from "../../components/ui/CityCombobox";
import { MerchantCategoryCombobox } from "../../components/ui/MerchantCategoryCombobox";
import { api } from "../../lib/api";
import { useAuth } from "../authentication/AuthContext";

const TABS = [
  { id: "overview", label: "Vue Globale", icon: Layers },
  { id: "stands", label: "Stand Pool", icon: QrCode },
  { id: "commercials", label: "Équipe terrain", icon: Users },
  { id: "merchants", label: "Commerçants", icon: Store },
];

const EMPTY_MERCHANT_FORM = {
  name: "",
  category: "cafe",
  city: "",
  phone: "",
  google_review_url: "",
  owner_name: "",
  owner_phone: "",
  owner_password: "",
  mode: "TAMPONS",
  tampons_target: "8",
  tampon_reward_label: "Offert (Gratuit)",
  points_dh_unit: "10",
  points_per_unit: "1",
  referral_sponsor_reward: "1",
  referral_welcome_reward: "1",
  stand_action: "",
  stand_id: "",
};

const OVERVIEW_PERIODS = [
  { value: "today", label: "Aujourd’hui" },
  { value: "7d", label: "7 derniers jours" },
  { value: "30d", label: "30 derniers jours" },
  { value: "year", label: "Cette année" },
];

const overviewNumber = (value) => new Intl.NumberFormat("fr-FR").format(Number(value) || 0);

const normalizeForSearch = (value) =>
  String(value ?? "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLocaleLowerCase("fr")
    .trim();

function ListSearchControls({ searchValue, onSearchChange, placeholder, pageSize, onPageSizeChange, filterValue, onFilterChange, filterOptions, filterLabel = "Filtrer" }) {
  return (
    <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
      <label className="relative block min-w-0 flex-1">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#171717]/40" />
        <input
          type="search"
          value={searchValue}
          onChange={(event) => onSearchChange(event.target.value)}
          placeholder={placeholder}
          aria-label={placeholder}
          className="w-full rounded-xl border border-[#171717]/15 bg-white py-2.5 pl-9 pr-3 text-sm outline-none focus:border-[#5B3DF5]/50 focus:ring-2 focus:ring-[#5B3DF5]/10"
        />
      </label>
      <div className="flex flex-wrap items-center gap-2">
        {filterOptions && (
          <label className="flex shrink-0 items-center gap-2 text-xs font-semibold text-[#171717]/65">
            <span>{filterLabel}</span>
            <select
              value={filterValue}
              onChange={(event) => onFilterChange(event.target.value)}
              className="max-w-[190px] rounded-lg border border-[#171717]/15 bg-white px-2.5 py-2 text-sm text-[#171717]"
              aria-label={filterLabel}
            >
              {filterOptions.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
            </select>
          </label>
        )}
        <label className="flex shrink-0 items-center gap-2 text-xs font-semibold text-[#171717]/65">
          <span>Afficher</span>
          <select
            value={pageSize}
            onChange={(event) => onPageSizeChange(event.target.value)}
            className="rounded-lg border border-[#171717]/15 bg-white px-2.5 py-2 text-sm text-[#171717]"
            aria-label="Nombre d’éléments affichés par page"
          >
            <option value="10">10</option>
            <option value="25">25</option>
            <option value="50">50</option>
            <option value="100">100</option>
            <option value="all">Tout</option>
          </select>
          <span>éléments</span>
        </label>
      </div>
    </div>
  );
}
function StandMultiSelect({ stands, selectedIds, onChange }) {
  const [query, setQuery] = useState("");
  const [isOpen, setIsOpen] = useState(false);
  const normalizedQuery = normalizeForSearch(query);
  const selectedStands = selectedIds
    .map((id) => stands.find((stand) => stand.id === id))
    .filter(Boolean);
  const matches = normalizedQuery
    ? stands.filter((stand) => !selectedIds.includes(stand.id) && normalizeForSearch(stand.stand_code).includes(normalizedQuery))
    : [];

  function addStand(stand) {
    if (!selectedIds.includes(stand.id)) onChange([...selectedIds, stand.id]);
    setQuery("");
    setIsOpen(false);
  }

  return (
    <div className="flex flex-col gap-2">
      <label htmlFor="commercial-stand-search" className="text-xs font-bold text-[#171717]">Attribuer des stands existants</label>
      <div className="relative">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#171717]/40" />
        <input
          id="commercial-stand-search"
          type="search"
          role="combobox"
          aria-expanded={isOpen && Boolean(normalizedQuery)}
          aria-controls="commercial-stand-options"
          aria-autocomplete="list"
          autoComplete="off"
          placeholder="Rechercher un code, ex. OF-1028"
          value={query}
          onFocus={() => setIsOpen(true)}
          onChange={(event) => { setQuery(event.target.value); setIsOpen(true); }}
          onKeyDown={(event) => {
            if (event.key === "Escape") setIsOpen(false);
            if (event.key === "Enter" && isOpen && normalizedQuery) { event.preventDefault(); if (matches[0]) addStand(matches[0]); }
          }}
          onBlur={(event) => { if (!event.currentTarget.parentElement?.contains(event.relatedTarget)) setIsOpen(false); }}
          className="w-full rounded-xl border border-[#171717]/15 bg-white py-2.5 pl-9 pr-3 text-sm outline-none focus:border-[#5B3DF5]"
        />
        {isOpen && normalizedQuery && (
          <div className="absolute left-0 right-0 top-full z-20 mt-1 max-h-48 overflow-y-auto rounded-xl border border-[#171717]/10 bg-white p-1 shadow-xl">
            {matches.length ? (
              <ul id="commercial-stand-options" role="listbox" aria-label="Stands disponibles">
                {matches.slice(0, 8).map((stand) => (
                  <li key={stand.id}>
                    <button type="button" role="option" aria-selected={selectedIds.includes(stand.id)} onMouseDown={(event) => event.preventDefault()} onClick={() => addStand(stand)} className="flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-sm font-semibold hover:bg-[#F7F7FA]">
                      <span>{stand.stand_code}</span><span className="text-xs font-medium text-[#5B3DF5]">Ajouter</span>
                    </button>
                  </li>
                ))}
              </ul>
            ) : <p className="px-3 py-2 text-sm text-[#171717]/55">Aucun stand disponible trouvé.</p>}
          </div>
        )}
      </div>
      {selectedStands.length > 0 ? (
        <div className="flex flex-wrap items-center gap-1.5" aria-label={`${selectedStands.length} stand(s) sélectionné(s)`}>
          {selectedStands.map((stand) => (
            <span key={stand.id} className="inline-flex items-center gap-1 rounded-full bg-[#5B3DF5]/10 py-1 pl-2.5 pr-1 text-xs font-bold text-[#5B3DF5]">
              {stand.stand_code}
              <button type="button" aria-label={`Retirer le stand ${stand.stand_code}`} onClick={() => onChange(selectedIds.filter((id) => id !== stand.id))} className="inline-flex h-5 w-5 items-center justify-center rounded-full hover:bg-[#5B3DF5]/15"><X className="h-3 w-3"/></button>
            </span>
          ))}
          <span className="text-[11px] font-medium text-[#171717]/50">{selectedStands.length} sélectionné(s)</span>
        </div>
      ) : <p className="text-[11px] text-[#171717]/50">Aucun stand existant sélectionné.</p>}
    </div>
  );
}

function ListPagination({ total, page, pageSize, onPageChange }) {
  const rowsPerPage = pageSize === "all" ? Math.max(total, 1) : Number(pageSize);
  const pageCount = Math.max(1, Math.ceil(total / rowsPerPage));
  const firstItem = total === 0 ? 0 : (page - 1) * rowsPerPage + 1;
  const lastItem = pageSize === "all" ? total : Math.min(page * rowsPerPage, total);

  return (
    <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-[#171717]/10 pt-3">
      <p className="text-xs font-medium text-[#171717]/55">
        {total === 0 ? "Aucun résultat" : `Affichage ${firstItem}–${lastItem} sur ${total}`}
      </p>
      <div className="flex items-center gap-2">
        <button
          type="button"
          aria-label="Page précédente"
          disabled={page <= 1}
          onClick={() => onPageChange(Math.max(1, page - 1))}
          className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[#171717]/15 text-[#171717] transition hover:bg-[#F7F7FA] disabled:cursor-not-allowed disabled:opacity-40"
        >
          <ChevronLeft className="h-4 w-4" />
        </button>
        <span className="min-w-[76px] text-center text-xs font-semibold text-[#171717]/65">
          Page {page} / {pageCount}
        </span>
        <button
          type="button"
          aria-label="Page suivante"
          disabled={page >= pageCount}
          onClick={() => onPageChange(Math.min(pageCount, page + 1))}
          className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[#171717]/15 text-[#171717] transition hover:bg-[#F7F7FA] disabled:cursor-not-allowed disabled:opacity-40"
        >
          <ChevronRight className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}

function OverviewMetricCard({ icon: Icon, title, value, detail, tone = "purple" }) {
  const tones = {
    purple: "bg-[#5B3DF5]/10 text-[#5B3DF5]",
    green: "bg-[#19C37D]/10 text-[#19C37D]",
    dark: "bg-[#171717]/5 text-[#171717]",
  };

  return (
    <Card className="p-3 sm:p-4">
      <div className="flex min-h-[88px] items-start justify-between gap-2 sm:min-h-[104px] sm:gap-3">
        <div className="min-w-0">
          <p className="text-[10px] font-semibold leading-tight text-[#171717]/60 sm:text-xs">{title}</p>
          <p className="mt-1.5 text-xl font-bold leading-none text-[#171717] sm:mt-2 sm:text-2xl">{overviewNumber(value)}</p>
          <p className="mt-1.5 line-clamp-2 text-[10px] font-medium leading-snug text-[#171717]/55 sm:mt-2 sm:text-[11px]">{detail}</p>
        </div>
        <span className={`shrink-0 rounded-lg p-2 sm:rounded-xl sm:p-2.5 ${tones[tone]}`}>
          <Icon className="h-4 w-4 sm:h-5 sm:w-5" strokeWidth={2.2} />
        </span>
      </div>
    </Card>
  );
}

function ActivityTrendChart({ data }) {
  const width = 760;
  const height = 250;
  const padding = { top: 16, right: 14, bottom: 30, left: 38 };
  const plotWidth = width - padding.left - padding.right;
  const plotHeight = height - padding.top - padding.bottom;
  const series = [
    { key: "transactions", label: "Achats", color: "#5B3DF5" },
    { key: "new_customers", label: "Nouveaux clients", color: "#19C37D" },
  ];
  const maxValue = Math.max(1, ...data.flatMap((point) => series.map((item) => Number(point[item.key]) || 0)));
  const x = (index) => padding.left + (data.length <= 1 ? plotWidth / 2 : (index * plotWidth) / (data.length - 1));
  const y = (value) => padding.top + plotHeight - ((Number(value) || 0) / maxValue) * plotHeight;
  const labelStep = Math.max(1, Math.ceil(data.length / 6));

  return (
    <div>
      <div className="mb-2 flex flex-wrap gap-x-3 gap-y-1 sm:mb-3 sm:gap-x-4">
        {series.map((item) => (
          <span key={item.key} className="inline-flex items-center gap-1 text-[10px] font-semibold text-[#171717]/65 sm:gap-1.5 sm:text-[11px]">
            <span className="h-2 w-2 rounded-full sm:h-2.5 sm:w-2.5" style={{ backgroundColor: item.color }} />
            {item.label}
          </span>
        ))}
      </div>
      <svg className="h-auto w-full overflow-visible" viewBox={`0 0 ${width} ${height}`} role="img" aria-label="Évolution des achats et des nouveaux clients">
        {[0, 0.5, 1].map((ratio) => {
          const gridY = padding.top + plotHeight * ratio;
          return <line key={ratio} x1={padding.left} x2={width - padding.right} y1={gridY} y2={gridY} stroke="#171717" strokeOpacity="0.09" />;
        })}
        {series.map((item) => {
          const points = data.map((point, index) => `${x(index)},${y(point[item.key])}`).join(" ");
          return (
            <g key={item.key}>
              <polyline points={points} fill="none" stroke={item.color} strokeWidth="3" strokeLinejoin="round" strokeLinecap="round" />
              {data.map((point, index) => (
                <circle key={`${item.key}-${point.label}`} cx={x(index)} cy={y(point[item.key])} r={data.length > 14 ? 2.5 : 4} fill={item.color}>
                  <title>{`${point.label} · ${item.label}: ${overviewNumber(point[item.key])}`}</title>
                </circle>
              ))}
            </g>
          );
        })}
        {data.map((point, index) => index % labelStep === 0 || index === data.length - 1 ? (
          <text className="hidden sm:block" key={point.label} x={x(index)} y={height - 7} textAnchor="middle" fontSize="11" fill="#171717" fillOpacity="0.55">{point.label}</text>
        ) : null)}
      </svg>
    </div>
  );
}

function TeamDistributionChart({ rows, total }) {
  const colors = ["#5B3DF5", "#19C37D", "#F59E0B", "#0EA5E9", "#EC4899", "#8B5CF6"];
  const radius = 48;
  const circumference = 2 * Math.PI * radius;
  let offset = 0;
  const segments = rows.map((row) => {
    const length = total > 0 ? (row.createdInPeriod / total) * circumference : 0;
    const segment = { ...row, color: colors[Number(row.id) % colors.length], length, offset };
    offset += length;
    return segment;
  });

  return (
    <div className="grid items-center gap-3 sm:grid-cols-[160px_minmax(0,1fr)] sm:gap-5">
      <div className="mx-auto flex flex-col items-center">
        <svg className="h-36 w-36" viewBox="0 0 140 140" role="img" aria-label={`Répartition des ${overviewNumber(total)} commerces créés par l’équipe terrain`}>
          <circle cx="70" cy="70" r={radius} fill="none" stroke="#171717" strokeOpacity="0.07" strokeWidth="17" />
          {segments.map((segment) => segment.length > 0 && (
            <circle
              key={segment.id}
              cx="70"
              cy="70"
              r={radius}
              fill="none"
              stroke={segment.color}
              strokeWidth="17"
              strokeDasharray={`${segment.length} ${circumference - segment.length}`}
              strokeDashoffset={-segment.offset}
              transform="rotate(-90 70 70)"
            >
              <title>{`${segment.name} · ${overviewNumber(segment.createdInPeriod)} commerces`}</title>
            </circle>
          ))}
          <text x="70" y="67" textAnchor="middle" fontSize="23" fontWeight="800" fill="#171717">{overviewNumber(total)}</text>
          <text x="70" y="84" textAnchor="middle" fontSize="9" fontWeight="600" fill="#171717" fillOpacity="0.55">commerces</text>
        </svg>
      </div>
      <div className="divide-y divide-[#171717]/5">
        {rows.map((commercial) => {
          const percentage = total > 0 ? Math.round((commercial.createdInPeriod / total) * 100) : 0;
          return (
            <div key={commercial.id} className="flex items-center justify-between gap-3 py-2 first:pt-0 last:pb-0">
              <div className="flex min-w-0 items-start gap-2">
                <span className="mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full" style={{ backgroundColor: colors[Number(commercial.id) % colors.length] }} />
                <div className="min-w-0">
                  <p className="truncate text-xs font-bold text-[#171717]">{commercial.name}</p>
                  <p className="mt-0.5 text-[9px] leading-relaxed text-[#171717]/50 sm:text-[10px]">
                    {overviewNumber(commercial.usedStands)} utilisés · {overviewNumber(commercial.availableStands)} disponibles
                    {commercial.lastCreatedAt && <> · Dernier ajout {commercial.lastCreatedAt.toLocaleDateString("fr-FR")}</>}
                  </p>
                </div>
              </div>
              <div className="shrink-0 text-right">
                <p className="text-sm font-extrabold text-[#171717]">{overviewNumber(commercial.createdInPeriod)}</p>
                <p className="text-[9px] font-semibold text-[#171717]/45">{percentage}%</p>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function SuperAdminDashboardPage() {
  const { logout } = useAuth();
  const [activeTab, setActiveTab] = useState("overview");

  const [overview, setOverview] = useState(null);
  const [overviewPeriod, setOverviewPeriod] = useState("30d");
  const [overviewLoading, setOverviewLoading] = useState(false);
  const [stands, setStands] = useState([]);
  const [merchants, setMerchants] = useState([]);
  const [commercials, setCommercials] = useState([]);
  const [commercialForm, setCommercialForm] = useState({ name: "", stand_ids: [], new_stand_count: "0" });
  const [commercialSubmitting, setCommercialSubmitting] = useState(false);
  const [commercialModalOpen, setCommercialModalOpen] = useState(false);
  const [renewingCommercialId, setRenewingCommercialId] = useState(null);
  const [togglingCommercialId, setTogglingCommercialId] = useState(null);
  const [standSearch, setStandSearch] = useState("");
  const [standAvailabilityFilter, setStandAvailabilityFilter] = useState("all");
  const [standPage, setStandPage] = useState(1);
  const [standPageSize, setStandPageSize] = useState("10");
  const [merchantSearch, setMerchantSearch] = useState("");
  const [merchantStatusFilter, setMerchantStatusFilter] = useState("all");
  const [merchantPage, setMerchantPage] = useState(1);
  const [merchantPageSize, setMerchantPageSize] = useState("10");
  const [commercialSearch, setCommercialSearch] = useState("");
  const [commercialStatusFilter, setCommercialStatusFilter] = useState("all");
  const [commercialPage, setCommercialPage] = useState(1);
  const [commercialPageSize, setCommercialPageSize] = useState("10");

  const [assignMap, setAssignMap] = useState({});

  const [merchantForm, setMerchantForm] = useState(EMPTY_MERCHANT_FORM);
  const [logoFile, setLogoFile] = useState(null);
  const [editingMerchant, setEditingMerchant] = useState(null);
  const [merchantModalOpen, setMerchantModalOpen] = useState(false);
  const [copiedActivation, setCopiedActivation] = useState(false);
  const [pendingConfirmation, setPendingConfirmation] = useState(null);
  const [merchantDetails, setMerchantDetails] = useState(null);
  const [merchantDetailsLoading, setMerchantDetailsLoading] = useState(false);
  const [downloadingStandId, setDownloadingStandId] = useState(null);

  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    loadAll();
  }, []);

  async function handleOverviewPeriodChange(period) {
    setOverviewPeriod(period);
    setOverviewLoading(true);
    setError("");
    try {
      const response = await api.get("/admin/overview", { params: { period } });
      setOverview(response.data.data);
    } catch (err) {
      setError(err.response?.data?.message || "Impossible de charger les statistiques.");
    } finally {
      setOverviewLoading(false);
    }
  }

  async function fetchAllPages(endpoint) {
    const allItems = [];
    let page = 1;
    let lastPage = 1;

    do {
      const response = await api.get(endpoint, { params: { page } });
      allItems.push(...(response.data.data || []));
      lastPage = Number(response.data.meta?.last_page || 1);
      page += 1;
    } while (page <= lastPage);

    return allItems;
  }

  async function loadAll() {
    const [ovRes, allStands, allMerchants, allCommercials] = await Promise.all([
      api.get("/admin/overview", { params: { period: overviewPeriod } }),
      fetchAllPages("/admin/stands"),
      fetchAllPages("/admin/merchants"),
      api.get("/admin/commercials"),
    ]);
    setOverview(ovRes.data.data);
    setStands(allStands);
    setMerchants(allMerchants);
    setCommercials(allCommercials.data.data || []);
  }

  async function handleDownloadStandPdf(stand) {
    setError("");
    setNotice("");
    setDownloadingStandId(stand.id);

    try {
      const logoResponse = await fetch("/images/onefidel-icon.jpg");
      if (!logoResponse.ok) {
        throw new Error("Le logo OneFidel n’a pas pu être chargé.");
      }

      const logoBlob = await logoResponse.blob();
      const logoUrl = URL.createObjectURL(logoBlob);
      const logoImage = await new Promise((resolve, reject) => {
        const image = new Image();
        image.onload = () => resolve(image);
        image.onerror = () => reject(new Error("Impossible de lire le logo OneFidel."));
        image.src = logoUrl;
      });
      URL.revokeObjectURL(logoUrl);

      const iconCanvas = document.createElement("canvas");
      iconCanvas.width = logoImage.naturalWidth;
      iconCanvas.height = logoImage.naturalHeight;
      const iconContext = iconCanvas.getContext("2d");
      iconContext.drawImage(logoImage, 0, 0);
      const iconPixels = iconContext.getImageData(0, 0, iconCanvas.width, iconCanvas.height);
      let iconMinX = iconCanvas.width;
      let iconMinY = iconCanvas.height;
      let iconMaxX = 0;
      let iconMaxY = 0;
      for (let y = 0; y < iconCanvas.height; y += 1) {
        for (let x = 0; x < iconCanvas.width; x += 1) {
          const index = (y * iconCanvas.width + x) * 4;
          const red = iconPixels.data[index];
          const greenChannel = iconPixels.data[index + 1];
          const blue = iconPixels.data[index + 2];
          if (red > 238 && greenChannel > 238 && blue > 238 && Math.max(red, greenChannel, blue) - Math.min(red, greenChannel, blue) < 18) {
            iconPixels.data[index + 3] = 0;
          } else {
            iconMinX = Math.min(iconMinX, x);
            iconMinY = Math.min(iconMinY, y);
            iconMaxX = Math.max(iconMaxX, x);
            iconMaxY = Math.max(iconMaxY, y);
          }
        }
      }
      iconContext.putImageData(iconPixels, 0, 0);
      const croppedIconCanvas = document.createElement("canvas");
      croppedIconCanvas.width = Math.max(1, iconMaxX - iconMinX + 1);
      croppedIconCanvas.height = Math.max(1, iconMaxY - iconMinY + 1);
      croppedIconCanvas
        .getContext("2d")
        .drawImage(iconCanvas, iconMinX, iconMinY, croppedIconCanvas.width, croppedIconCanvas.height, 0, 0, croppedIconCanvas.width, croppedIconCanvas.height);

      await document.fonts.load('700 110px "Plus Jakarta Sans"');
      const logoCanvas = document.createElement("canvas");
      logoCanvas.width = 648;
      logoCanvas.height = 168;
      const logoContext = logoCanvas.getContext("2d");
      logoContext.imageSmoothingEnabled = true;
      logoContext.imageSmoothingQuality = "high";
      const iconDrawWidth = 150;
      const iconDrawHeight = iconDrawWidth * (croppedIconCanvas.height / croppedIconCanvas.width);
      logoContext.drawImage(
        croppedIconCanvas,
        3,
        (logoCanvas.height - iconDrawHeight) / 2,
        iconDrawWidth,
        iconDrawHeight
      );
      logoContext.fillStyle = "#171720";
      logoContext.textBaseline = "middle";
      const logoFontSize = 110;
      logoContext.font = `700 ${logoFontSize}px "Plus Jakarta Sans", Arial, sans-serif`;
      const wordmark = "OneFidel";
      const wordmarkX = 180;
      const wordmarkMaxWidth = logoCanvas.width - wordmarkX - 8;
      const measuredWordmarkWidth = logoContext.measureText(wordmark).width;
      const fittedFontSize = Math.min(logoFontSize, (wordmarkMaxWidth / measuredWordmarkWidth) * logoFontSize);
      logoContext.font = `700 ${fittedFontSize}px "Plus Jakarta Sans", Arial, sans-serif`;
      logoContext.fillText(wordmark, wordmarkX, 84);
      const logoDataUrl = logoCanvas.toDataURL("image/png");

      async function svgToPngDataUrl(svg, width, height) {
        const svgBlob = new Blob([svg], { type: "image/svg+xml;charset=utf-8" });
        const svgUrl = URL.createObjectURL(svgBlob);
        try {
          const svgImage = await new Promise((resolve, reject) => {
            const image = new Image();
            image.onload = () => resolve(image);
            image.onerror = () => reject(new Error("Impossible de préparer une illustration du stand."));
            image.src = svgUrl;
          });
          const canvas = document.createElement("canvas");
          canvas.width = width * 8;
          canvas.height = height * 8;
          canvas.getContext("2d").drawImage(svgImage, 0, 0, canvas.width, canvas.height);
          return canvas.toDataURL("image/png");
        } finally {
          URL.revokeObjectURL(svgUrl);
        }
      }

      const nfcIllustrationDataUrl = await svgToPngDataUrl(
        `<svg xmlns="http://www.w3.org/2000/svg" width="90" height="60" viewBox="0 0 90 60">
          <g transform="translate(75 0) scale(-2.5 2.5)" fill="none" stroke="#5B3DF5" stroke-width="1.1" stroke-linecap="round" stroke-linejoin="round">
            <rect width="7" height="12" x="2" y="6" rx="1" />
            <path d="M13 8.32a7.43 7.43 0 0 1 0 7.36" />
            <path d="M16.46 6.21a11.76 11.76 0 0 1 0 11.58" />
            <path d="M19.91 4.1a15.91 15.91 0 0 1 .01 15.8" />
          </g>
        </svg>`,
        28,
        17
      );
      const giftIconDataUrl = await svgToPngDataUrl(
        `<svg xmlns="http://www.w3.org/2000/svg" width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="#19C37D" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
          <rect x="3" y="8" width="18" height="4" rx="1" />
          <path d="M12 8v13" />
          <path d="M19 12v7a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2v-7" />
          <path d="M7.5 8a2.5 2.5 0 0 1 0-5A4.8 8 0 0 1 12 8a4.8 8 0 0 1 4.5-5 2.5 2.5 0 0 1 0 5" />
        </svg>`,
        5,
        5
      );

      const pageWidth = 100;
      const pageHeight = 159;
      const centerX = pageWidth / 2;
      const pdf = new jsPDF({ orientation: "portrait", unit: "mm", format: [pageWidth, pageHeight] });
      const purple = [91, 61, 245];
      const green = [25, 195, 125];
      const dark = [23, 23, 32];
      const standUrl =
        stand.qr_url ||
        (window.location.origin + "/s/" + encodeURIComponent(stand.stand_code));
      const qrDataUrl = await QRCode.toDataURL(standUrl, {
        errorCorrectionLevel: "H",
        margin: 1,
        width: 800,
        color: { dark: "#171717", light: "#FFFFFF" },
      });

      pdf.setFillColor(255, 255, 255);
      pdf.rect(0, 0, pageWidth, pageHeight, "F");

      // Purple corner rings and green accents, like the supplied artwork.
      pdf.setFillColor(...purple);
      pdf.circle(0, 0, 15, "F");
      pdf.setFillColor(255, 255, 255);
      pdf.circle(0, 0, 10, "F");
      pdf.setFillColor(...purple);
      pdf.circle(pageWidth, pageHeight, 15, "F");
      pdf.setFillColor(255, 255, 255);
      pdf.circle(pageWidth, pageHeight, 10, "F");

      function drawSparkle(centerX, centerY, size) {
        pdf.setFillColor(...green);
        pdf.triangle(centerX, centerY - size, centerX + 1, centerY, centerX, centerY + size, "F");
        pdf.triangle(centerX, centerY - size, centerX - 1, centerY, centerX, centerY + size, "F");
        pdf.triangle(centerX - size, centerY, centerX, centerY - 1, centerX + size, centerY, "F");
        pdf.triangle(centerX - size, centerY, centerX, centerY + 1, centerX + size, centerY, "F");
      }
      drawSparkle(90, 8, 3);
      drawSparkle(8, 149, 2.5);

      // Cropped transparent logo, then compact title and supporting copy.
      pdf.addImage(logoDataUrl, "PNG", 23, 9, 54, 14);
      pdf.setFont("helvetica", "bold");
      pdf.setFontSize(26);
      pdf.setTextColor(...dark);
      pdf.text("Votre fidélité", centerX, 38, { align: "center" });
      pdf.setTextColor(...purple);
      pdf.text("récompensée.", centerX, 47, { align: "center" });

      pdf.setFont("helvetica", "normal");
      pdf.setFontSize(10);
      pdf.setTextColor(80, 80, 94);
      pdf.text("Rejoignez notre programme", centerX, 57, { align: "center" });
      pdf.text("de fidélité", centerX, 62, { align: "center" });

      // Clean contactless icon with a phone and NFC waves.
      pdf.addImage(nfcIllustrationDataUrl, "PNG", 36, 68, 28, 17);
      pdf.setFont("helvetica", "bold");
      pdf.setFontSize(5.6);
      pdf.setTextColor(...purple);
      pdf.text("TAP NFC", centerX, 88.7, { align: "center" });

      // Fine OR divider with balanced side lengths.
      pdf.setDrawColor(185, 185, 195);
      pdf.setLineWidth(0.25);
      pdf.line(17, 93, 42, 93);
      pdf.line(58, 93, 83, 93);
      pdf.setFont("helvetica", "bold");
      pdf.setFontSize(8);
      pdf.setTextColor(100, 100, 112);
      pdf.text("OU", centerX, 94.3, { align: "center" });

      // Stand-specific QR, framed with the four blue corner brackets.
      const qrX = 39;
      const qrY = 103;
      const qrSize = 22;
      pdf.addImage(qrDataUrl, "PNG", qrX, qrY, qrSize, qrSize);
      pdf.setDrawColor(0, 105, 220);
      pdf.setLineWidth(1.1);
      const frameLeft = qrX - 3;
      const frameTop = qrY - 3;
      const frameRight = qrX + qrSize + 3;
      const frameBottom = qrY + qrSize + 3;
      const cornerLength = 7;
      pdf.line(frameLeft, frameTop + cornerLength, frameLeft, frameTop);
      pdf.line(frameLeft, frameTop, frameLeft + cornerLength, frameTop);
      pdf.line(frameRight - cornerLength, frameTop, frameRight, frameTop);
      pdf.line(frameRight, frameTop, frameRight, frameTop + cornerLength);
      pdf.line(frameLeft, frameBottom - cornerLength, frameLeft, frameBottom);
      pdf.line(frameLeft, frameBottom, frameLeft + cornerLength, frameBottom);
      pdf.line(frameRight - cornerLength, frameBottom, frameRight, frameBottom);
      pdf.line(frameRight, frameBottom - cornerLength, frameRight, frameBottom);

      pdf.setFont("helvetica", "bold");
      pdf.setFontSize(7.5);
      pdf.setTextColor(...purple);
      pdf.text("Scannez pour rejoindre", centerX, 134.5, { align: "center" });

      // Gift mark and benefits line, followed by the stand code alone at the bottom.
      pdf.addImage(giftIconDataUrl, "PNG", 16.5, 141, 5, 5);
      pdf.setFont("helvetica", "normal");
      pdf.setFontSize(7);
      pdf.setTextColor(65, 65, 78);
      pdf.text("Cumulez des tampons  ·  Profitez de récompenses", 27.5, 145.3);

      pdf.setFont("helvetica", "bold");
      pdf.setFontSize(7.5);
      pdf.setTextColor(...purple);
      pdf.text(String(stand.stand_code), centerX, 155.8, { align: "center" });

      pdf.save("OneFidel-stand-" + stand.stand_code + ".pdf");
      setNotice("PDF téléchargé pour le stand " + stand.stand_code + ".");
    } catch (err) {
      setError(err.response?.data?.message || err.message || "Impossible de créer le PDF du stand.");
    } finally {
      setDownloadingStandId(null);
    }
  }

  async function handleAssignStand(standId) {
    const merchantId = assignMap[standId];
    if (!merchantId) return;
    setNotice("");
    setError("");
    try {
      await api.patch(`/admin/stands/${standId}/assign`, { merchant_id: Number(merchantId) });
      setNotice("Stand attribué avec succès.");
      loadAll();
    } catch (err) {
      setError(err.response?.data?.message || "Impossible d'attribuer ce stand.");
    }
  }

  async function handleUnassignStand(standId) {
    setNotice("");
    setError("");
    try {
      await api.patch(`/admin/stands/${standId}/unassign`);
      setNotice("Stand libéré et remis dans le pool.");
      loadAll();
    } catch (err) {
      setError(err.response?.data?.message || "Impossible de libérer ce stand.");
    }
  }

  function requestUnassignConfirmation(stand) {
    setPendingConfirmation({
      action: "unassign-stand",
      standId: stand.id,
      title: "Libérer ce stand ?",
      message: `Le stand ${stand.stand_code} sera remis dans le pool et pourra être attribué à un autre commerçant.`,
      confirmLabel: "Oui, libérer",
    });
  }

  async function handleCreateCommercial(event) {
    event.preventDefault();
    setNotice("");
    setError("");
    setCommercialSubmitting(true);
    try {
      const response = await api.post("/admin/commercials", {
        ...commercialForm,
        new_stand_count: Number(commercialForm.new_stand_count || 0),
      });
      setNotice(`Compte commercial créé. ${response.data.data.stands.length} stand(s) attribués. Le lien d’activation est prêt à être partagé.`);
      setCommercialForm({ name: "", stand_ids: [], new_stand_count: "0" });
      setCommercialModalOpen(false);
      await loadAll();
    } catch (err) {
      const firstErr = err.response?.data?.errors ? Object.values(err.response.data.errors).flat()[0] : null;
      setError(firstErr || err.response?.data?.message || "Impossible de créer le compte commercial.");
    } finally {
      setCommercialSubmitting(false);
    }
  }

  async function handleToggleCommercialStatus(commercial) {
    const isActive = !commercial.is_active;
    setError("");
    setNotice("");
    setTogglingCommercialId(commercial.id);

    try {
      const response = await api.patch(`/admin/commercials/${commercial.id}/status`, { is_active: isActive });
      const updated = response.data.data;
      setCommercials((current) => current.map((item) => item.id === commercial.id ? { ...item, ...updated } : item));
      setNotice(isActive ? "Compte commercial activé." : "Compte commercial désactivé. Ses sessions ont été révoquées.");
    } catch (err) {
      setError(err.response?.data?.message || "Impossible de modifier le statut du commercial.");
    } finally {
      setTogglingCommercialId(null);
    }
  }
  async function renewCommercialActivation(commercial) {
    setError("");
    setNotice("");
    setRenewingCommercialId(commercial.id);
    try {
      const response = await api.post(`/admin/commercials/${commercial.id}/activation-link`);
      const updated = response.data.data;
      setCommercials((current) => current.map((item) => item.id === commercial.id ? { ...item, ...updated } : item));
      setNotice("Nouveau lien d’activation créé pour 7 jours.");
    } catch (err) {
      setError(err.response?.data?.message || "Impossible de renouveler le lien du commercial.");
    } finally {
      setRenewingCommercialId(null);
    }
  }



  async function handleSubmitMerchant(e) {
    e.preventDefault();
    setNotice("");
    setError("");
    try {
      if (editingMerchant) {
        const payload = {
          name: merchantForm.name,
          category: merchantForm.category,
          city: merchantForm.city || null,
          phone: merchantForm.phone || null,
          google_review_url: merchantForm.google_review_url || null,
          owner_name: merchantForm.owner_name,
          mode: merchantForm.mode,
          tampons_target: merchantForm.mode === "TAMPONS" ? Number(merchantForm.tampons_target) : null,
          tampon_reward_label:
            merchantForm.mode === "TAMPONS" ? merchantForm.tampon_reward_label : null,
          points_dh_unit: merchantForm.mode === "POINTS" ? Number(merchantForm.points_dh_unit) : null,
          points_per_unit: merchantForm.mode === "POINTS" ? Number(merchantForm.points_per_unit) : null,
          referral_sponsor_reward: Number(merchantForm.referral_sponsor_reward || 0),
          referral_welcome_reward: Number(merchantForm.referral_welcome_reward || 0),
        };
        if (merchantForm.owner_phone) {
          payload.owner_phone = merchantForm.owner_phone;
        }
        if (merchantForm.owner_password) {
          payload.owner_password = merchantForm.owner_password;
        }
        if (logoFile) {
          const formData = new FormData();
          formData.append("_method", "PUT");
          Object.entries(payload).forEach(([key, value]) => {
            formData.append(key, value == null ? "" : String(value));
          });
          formData.append("logo", logoFile);
          await api.post(`/admin/merchants/${editingMerchant.id}`, formData, {
            headers: { "Content-Type": "multipart/form-data" },
          });
        } else {
          await api.put(`/admin/merchants/${editingMerchant.id}`, payload);
        }
        setNotice("Commerçant mis à jour avec succès.");
        setEditingMerchant(null);
      } else {
        const formData = new FormData();
        formData.append("name", merchantForm.name);
        formData.append("category", merchantForm.category);
        if (merchantForm.city) formData.append("city", merchantForm.city);
        if (merchantForm.phone) formData.append("phone", merchantForm.phone);
        if (merchantForm.google_review_url) {
          formData.append("google_review_url", merchantForm.google_review_url);
        }
        if (logoFile) formData.append("logo", logoFile);
        formData.append("owner_name", merchantForm.owner_name);
        formData.append("mode", merchantForm.mode);
        if (merchantForm.mode === "TAMPONS") {
          formData.append("tampons_target", merchantForm.tampons_target);
          formData.append("tampon_reward_label", merchantForm.tampon_reward_label);
        } else {
          formData.append("points_dh_unit", merchantForm.points_dh_unit);
          formData.append("points_per_unit", merchantForm.points_per_unit);
        }
        formData.append("referral_sponsor_reward", merchantForm.referral_sponsor_reward || "0");
        formData.append("referral_welcome_reward", merchantForm.referral_welcome_reward || "0");
        formData.append("stand_action", merchantForm.stand_action);
        if (merchantForm.stand_action === "existing") {
          formData.append("stand_id", merchantForm.stand_id);
        }
        await api.post("/admin/merchants", formData, {
          headers: { "Content-Type": "multipart/form-data" },
        });
        setNotice(
          merchantForm.stand_action === "new"
            ? "Commerçant créé avec un nouveau stand."
            : "Commerçant créé avec le stand sélectionné."
        );
      }

      setMerchantForm(EMPTY_MERCHANT_FORM);
      setLogoFile(null);
      setEditingMerchant(null);
      setMerchantModalOpen(false);
      loadAll();
    } catch (err) {
      const firstErr = err.response?.data?.errors
        ? Object.values(err.response.data.errors).flat()[0]
        : null;
      setError(firstErr || err.response?.data?.message || "Erreur lors de l'enregistrement.");
    }
  }

  async function handleToggleMerchantStatus(merchant) {
    const nextStatus = merchant.status === "active" ? "inactive" : "active";
    await api.put(`/admin/merchants/${merchant.id}`, { status: nextStatus });
    setNotice(
      nextStatus === "inactive"
        ? "Commerçant désactivé et stands libérés."
        : "Commerçant réactivé."
    );
    loadAll();
  }

  async function handleDeleteMerchant(merchantId) {
    try {
      await api.delete(`/admin/merchants/${merchantId}`);
      if (editingMerchant?.id === merchantId) {
        cancelEditMerchant();
      }
      setNotice("Commerçant supprimé et stands libérés.");
      loadAll();
    } catch (err) {
      setError(err.response?.data?.message || "Impossible de supprimer ce commerçant.");
    }
  }

  function requestDeleteConfirmation(merchant) {
    setPendingConfirmation({
      action: "delete-merchant",
      merchantId: merchant.id,
      title: "Supprimer ce commerçant ?",
      message: `${merchant.name} sera supprimé et son stand sera remis dans le pool.`,
      confirmLabel: "Oui, supprimer",
    });
  }

  async function confirmPendingAction() {
    const confirmation = pendingConfirmation;
    setPendingConfirmation(null);

    if (confirmation?.action === "delete-merchant") {
      await handleDeleteMerchant(confirmation.merchantId);
    } else if (confirmation?.action === "unassign-stand") {
      await handleUnassignStand(confirmation.standId);
    }
  }

  function openEditMerchant(merchant) {
    setNotice("");
    setError("");
    setEditingMerchant(merchant);
    setLogoFile(null);
    setMerchantForm({
      name: merchant.name || "",
      category: merchant.category || "cafe",
      city: merchant.city || "",
      phone: merchant.phone || "",
      google_review_url: merchant.google_review_url || "",
      owner_name: merchant.owner?.name || "",
      owner_phone: merchant.owner?.phone || "",
      owner_password: "",
      mode: merchant.loyalty_program?.mode || "TAMPONS",
      tampons_target: String(merchant.loyalty_program?.tampons_target ?? 8),
      tampon_reward_label: merchant.loyalty_program?.tampon_reward_label || "Offert (Gratuit)",
      points_dh_unit: String(merchant.loyalty_program?.points_dh_unit ?? 10),
      points_per_unit: String(merchant.loyalty_program?.points_per_unit ?? 1),
      referral_sponsor_reward: String(merchant.loyalty_program?.referral_sponsor_reward ?? 1),
      referral_welcome_reward: String(merchant.loyalty_program?.referral_welcome_reward ?? 1),
    });
    setMerchantModalOpen(true);
  }

  async function openMerchantDetails(merchant) {
    setError("");
    setMerchantDetails(merchant);
    setMerchantDetailsLoading(true);

    try {
      const res = await api.get("/admin/merchants/" + merchant.id);
      setMerchantDetails(res.data.data);
    } catch (err) {
      setMerchantDetails(null);
      setError(err.response?.data?.message || "Impossible de charger les détails du commerçant.");
    } finally {
      setMerchantDetailsLoading(false);
    }
  }

  function openNewMerchant() {
    setNotice("");
    setError("");
    setEditingMerchant(null);
    setMerchantForm(EMPTY_MERCHANT_FORM);
    setLogoFile(null);
    setMerchantModalOpen(true);
  }

  function cancelEditMerchant() {
    setEditingMerchant(null);
    setMerchantForm(EMPTY_MERCHANT_FORM);
    setLogoFile(null);
    setError("");
    setMerchantModalOpen(false);
  }

  async function handleCopyActivation(url) {
    try {
      await navigator.clipboard.writeText(url);
      setCopiedActivation(true);
      setTimeout(() => setCopiedActivation(false), 2000);
    } catch {
      setError("Impossible de copier le lien d'activation.");
    }
  }

  async function handleCopyStandLink(standCode) {
    setError("");
    try {
      const link = window.location.origin + "/s/" + encodeURIComponent(standCode);
      await navigator.clipboard.writeText(link);
      setNotice("Lien du stand " + standCode + " copié.");
    } catch {
      setError("Impossible de copier le lien du stand.");
    }
  }

  async function handleShareActivation(url) {
    if (!navigator.share) {
      await handleCopyActivation(url);
      return;
    }

    try {
      await navigator.share({
        title: "Activation OneFidel",
        text: "Bonjour ! Voici votre lien pour activer votre espace OneFidel :",
        url,
      });
    } catch (error) {
      if (error.name !== "AbortError") {
        setError("Impossible de partager le lien d'activation.");
      }
    }
  }

  const isStandFree = (stand) =>
    stand.status === "available" && !stand.allocated_to_user_id && !stand.assigned_merchant_id;
  const availableStands = stands.filter(isStandFree);
  const activeMerchants = merchants.filter(
    (merchant) => merchant.status === "active" && !merchant.stands?.length
  );
  const normalizedStandSearch = normalizeForSearch(standSearch);
  const filteredStands = stands.filter((stand) => {
    const isFree = isStandFree(stand);
    if (standAvailabilityFilter === "free" && !isFree) return false;
    if (standAvailabilityFilter === "not_free" && isFree) return false;
    if (!normalizedStandSearch) return true;
    const statusLabel = isFree
      ? "libre disponible"
      : stand.allocated_to?.name
        ? `commercial reserve ${stand.allocated_to.name}`
        : stand.status === "assigned" || stand.assigned_merchant_id
          ? "attribue"
          : "inactif reserve";
    return [stand.stand_code, stand.status, statusLabel, stand.assigned_merchant?.name, stand.assigned_merchant?.city]
      .some((value) => normalizeForSearch(value).includes(normalizedStandSearch));
  });
  const standRowsPerPage = standPageSize === "all" ? Math.max(filteredStands.length, 1) : Number(standPageSize);
  const standPageCount = Math.max(1, Math.ceil(filteredStands.length / standRowsPerPage));
  const visibleStands = filteredStands.slice((standPage - 1) * standRowsPerPage, standPage * standRowsPerPage);
  const normalizedMerchantSearch = normalizeForSearch(merchantSearch);
  const filteredMerchants = merchants.filter((merchant) => {
    const isStatusMatch = merchantStatusFilter === "all"
      || merchant.status === merchantStatusFilter
      || (merchantStatusFilter === "inactive_suspended" && ["inactive", "suspended"].includes(merchant.status));
    if (!isStatusMatch) return false;
    if (!normalizedMerchantSearch) return true;
    const statusLabel = merchant.status === "active" ? "actif" : merchant.status === "pending_activation" ? "activation en attente" : merchant.status === "inactive" ? "inactif" : "suspendu";
    return [
      merchant.name, merchant.category, merchant.city, merchant.address, merchant.phone, merchant.email,
      merchant.owner?.name, merchant.owner?.email, merchant.owner?.phone, statusLabel,
      merchant.loyalty_program?.mode, ...(merchant.stands || []).map((stand) => stand.stand_code),
    ].some((value) => normalizeForSearch(value).includes(normalizedMerchantSearch));
  });
  const merchantRowsPerPage = merchantPageSize === "all" ? Math.max(filteredMerchants.length, 1) : Number(merchantPageSize);
  const merchantPageCount = Math.max(1, Math.ceil(filteredMerchants.length / merchantRowsPerPage));
  const visibleMerchants = filteredMerchants.slice((merchantPage - 1) * merchantRowsPerPage, merchantPage * merchantRowsPerPage);
  const periodEnd = new Date();
  const periodStart = new Date(periodEnd);
  if (overviewPeriod === "today") {
    periodStart.setHours(0, 0, 0, 0);
  } else if (overviewPeriod === "7d") {
    periodStart.setDate(periodStart.getDate() - 6);
    periodStart.setHours(0, 0, 0, 0);
  } else if (overviewPeriod === "year") {
    periodStart.setMonth(0, 1);
    periodStart.setHours(0, 0, 0, 0);
  } else {
    periodStart.setDate(periodStart.getDate() - 29);
    periodStart.setHours(0, 0, 0, 0);
  }
  const commercialRows = commercials.map((commercial) => {
    const createdMerchants = merchants.filter((merchant) => Number(merchant.onboarded_by?.id) === Number(commercial.id));
    const createdInPeriod = createdMerchants.filter((merchant) => {
      const createdAt = new Date(merchant.created_at);
      return createdAt >= periodStart && createdAt <= periodEnd;
    });
    const lastCreatedAt = createdMerchants.reduce((latest, merchant) => {
      const createdAt = new Date(merchant.created_at);
      return !latest || createdAt > latest ? createdAt : latest;
    }, null);
    return {
      ...commercial,
      createdInPeriod: createdInPeriod.length,
      usedStands: createdMerchants.reduce((total, merchant) => total + (merchant.stands?.length || 0), 0),
      availableStands: Number(commercial.stands_count ?? commercial.stands?.length ?? 0),
      lastCreatedAt,
    };
  }).sort((first, second) => second.createdInPeriod - first.createdInPeriod || first.name.localeCompare(second.name, "fr"));
  const normalizedCommercialSearch = normalizeForSearch(commercialSearch);
  const filteredCommercialRows = commercialRows.filter((commercial) => {
    const statusLabel = !commercial.is_active ? "inactif désactivé" : commercial.onboarding_pending ? "activation en attente" : "actif";
    const isStatusMatch = commercialStatusFilter === "all"
      || (commercialStatusFilter === "pending" && commercial.is_active && commercial.onboarding_pending)
      || (commercialStatusFilter === "active" && commercial.is_active && !commercial.onboarding_pending)
      || (commercialStatusFilter === "inactive" && !commercial.is_active);
    if (!isStatusMatch) return false;
    if (!normalizedCommercialSearch) return true;
    return [commercial.name, commercial.phone, statusLabel, ...(commercial.stands || []).map((stand) => stand.stand_code)]
      .some((value) => normalizeForSearch(value).includes(normalizedCommercialSearch));
  });
  const commercialRowsPerPage = commercialPageSize === "all" ? Math.max(filteredCommercialRows.length, 1) : Number(commercialPageSize);
  const commercialPageCount = Math.max(1, Math.ceil(filteredCommercialRows.length / commercialRowsPerPage));
  const visibleCommercialRows = filteredCommercialRows.slice((commercialPage - 1) * commercialRowsPerPage, commercialPage * commercialRowsPerPage);
  const commercialMerchantCountInPeriod = commercialRows.reduce((total, commercial) => total + commercial.createdInPeriod, 0);

  useEffect(() => {
    if (standPage > standPageCount) setStandPage(standPageCount);
  }, [standPage, standPageCount]);

  useEffect(() => {
    if (merchantPage > merchantPageCount) setMerchantPage(merchantPageCount);
  }, [merchantPage, merchantPageCount]);

  useEffect(() => {
    if (commercialPage > commercialPageCount) setCommercialPage(commercialPageCount);
  }, [commercialPage, commercialPageCount]);

  return (
    <main className="min-h-screen bg-[#F7F7FA] p-2 py-3 sm:p-4 sm:py-6">
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-3 sm:gap-5">
        {/* Header */}
        <Card className="flex flex-wrap items-center justify-between gap-2 p-3 sm:gap-4 sm:p-5">
          <div className="flex items-center gap-2">
            <svg className="h-8 w-8 shrink-0" viewBox="0 0 247 247" role="img" aria-label="OneFidel">
              <defs>
                <filter id="onefidel-logo-background-removal" colorInterpolationFilters="sRGB">
                  <feColorMatrix values="1 0 0 0 0 0 1 0 0 0 0 0 1 0 0 -1 -1 -1 0 2.9" />
                </filter>
              </defs>
              <image href="/images/onefidel-icon.jpg" width="247" height="247" filter="url(#onefidel-logo-background-removal)" />
            </svg>
            <span className="text-[18px] font-extrabold tracking-[-0.04em] text-[#171717]">OneFidel</span>
          </div>
          <div className="flex items-center gap-3">
            <button
              type="button"
              className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-[#EF4444] bg-[#F43F5E] text-white transition hover:bg-[#E11D48] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F43F5E]/40"
              title="Déconnexion"
              aria-label="Déconnexion"
              onClick={logout}
            >
              <LogOut className="h-[18px] w-[18px] shrink-0" color="#FFFFFF" strokeWidth={2.5} />
            </button>
          </div>
        </Card>

        {/* Tabs */}
        <div className="grid grid-cols-2 gap-1 sm:flex sm:flex-wrap sm:gap-2">
          {TABS.map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => {
                  setActiveTab(tab.id);
                  setNotice("");
                  setError("");
                }}
                className={`inline-flex min-w-0 items-center justify-center gap-1 rounded-lg px-1 py-2 text-[10px] font-semibold transition cursor-pointer sm:gap-2 sm:rounded-xl sm:px-4 sm:text-sm ${
                  active
                    ? "bg-[#5B3DF5] text-[#FFFFFF]"
                    : "bg-[#FFFFFF] text-[#171717]/75 border border-[#171717]/10"
                }`}
              >
                <Icon className="h-3.5 w-3.5 shrink-0 sm:h-4 sm:w-4 max-[360px]:hidden" />
                <span className="truncate">{tab.label}</span>
              </button>
            );
          })}
        </div>

        {notice && (
          <div className="rounded-xl bg-[#19C37D]/15 px-4 py-3 text-sm font-semibold text-[#19C37D]">
            {notice}
          </div>
        )}
        {error && !merchantModalOpen && !commercialModalOpen && (
          <div className="rounded-xl border border-[#171717]/15 bg-[#FFFFFF] px-4 py-3 text-sm font-semibold text-[#171717]">
            {error}
          </div>
        )}

        {/* TAB 1: OVERVIEW */}
        {activeTab === "overview" && (
          <div className="flex flex-col gap-3 sm:gap-4">
            <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
              <div>
                <h2 className="text-base font-bold text-[#171717] sm:text-lg">Vue Globale</h2>
                <p className="mt-1 text-xs text-[#171717]/55">Les indicateurs essentiels de OneFidel.</p>
              </div>
              <label className="flex w-full items-center justify-between gap-2 text-xs font-semibold text-[#171717]/60 sm:w-auto sm:justify-start">
                Période
                <select
                  value={overviewPeriod}
                  disabled={overviewLoading}
                  onChange={(event) => handleOverviewPeriodChange(event.target.value)}
                  className="min-w-0 flex-1 rounded-xl border border-[#171717]/15 bg-white px-3 py-2.5 text-sm font-semibold text-[#171717] outline-none focus:border-[#5B3DF5] disabled:opacity-60 sm:flex-none"
                >
                  {OVERVIEW_PERIODS.map((period) => <option key={period.value} value={period.value}>{period.label}</option>)}
                </select>
                {overviewLoading && <Activity className="h-4 w-4 animate-pulse text-[#5B3DF5]" />}
              </label>
            </div>

            {!overview ? (
              <Card><p className="text-sm font-semibold text-[#171717]/55">Chargement des statistiques...</p></Card>
            ) : (
              <>
                <div className="grid grid-cols-2 gap-2 sm:gap-3 xl:grid-cols-3 2xl:grid-cols-4">
                  <OverviewMetricCard
                    icon={Store}
                    title="Commerçants"
                    value={overview.merchants.total}
                    detail={`${overviewNumber(overview.merchants.active)} actifs · ${overviewNumber(overview.merchants.pending_activation || 0)} en attente · ${overviewNumber(overview.merchants.inactive + overview.merchants.suspended)} suspendus ou inactifs`}
                  />
                  <OverviewMetricCard
                    icon={Users}
                    title="Clients"
                    value={overview.clients.total}
                    detail={`${overviewNumber(overview.clients.new_this_month)} nouveaux ce mois · ${overviewNumber(overview.clients.active_last_30_days)} actifs sur 30 jours`}
                    tone="green"
                  />
                  <OverviewMetricCard
                    icon={Activity}
                    title="Transactions d’achat"
                    value={overview.transactions.period}
                    detail={`${overviewNumber(overview.transactions.today)} aujourd’hui · période sélectionnée`}
                  />
                  <OverviewMetricCard
                    icon={Check}
                    title="Récompenses utilisées"
                    value={overview.loyalty.rewards_redeemed}
                    detail={`${overviewNumber(overview.loyalty.points_earned)} points gagnés · ${overviewNumber(overview.loyalty.points_spent)} dépensés · ${overviewNumber(overview.loyalty.stamps_earned)} tampons`}
                    tone="green"
                  />
                </div>

                <div className="grid gap-2.5 sm:gap-4 xl:grid-cols-2">
                  <Card className="p-3 sm:p-6">
                    <div className="mb-3 sm:mb-4">
                      <h3 className="text-xs font-bold text-[#171717] sm:text-sm">Activité dans le temps</h3>
                      <p className="mt-1 text-[10px] text-[#171717]/50 sm:text-xs">Achats enregistrés et nouveaux clients</p>
                    </div>
                    <ActivityTrendChart data={overview.activity_trend || []} />
                  </Card>
                  <Card className="p-3 sm:p-6">
                    <div className="mb-3 sm:mb-4">
                      <h3 className="text-xs font-bold text-[#171717] sm:text-sm">Top 5 des commerçants</h3>
                      <p className="mt-1 text-[10px] text-[#171717]/50 sm:text-xs">Classés par achats sur la période choisie</p>
                    </div>
                    {!overview.top_merchants?.length ? (
                      <p className="py-8 text-center text-sm font-medium text-[#171717]/45">Aucune transaction sur cette période.</p>
                    ) : (
                      <div className="flex flex-col gap-1.5">
                        {overview.top_merchants.map((merchant, index) => {
                          const merchantDetails = merchants.find((item) => Number(item.id) === Number(merchant.id));
                          const initials = merchant.name.split(/\s+/).filter(Boolean).slice(0, 2).map((part) => part[0]).join("").toUpperCase();
                          const rankTone = index === 0
                            ? "bg-amber-100 text-amber-700"
                            : index === 1
                              ? "bg-slate-100 text-slate-600"
                              : index === 2
                                ? "bg-orange-100 text-orange-700"
                                : "bg-[#171717]/5 text-[#171717]/55";
                          return (
                            <article key={merchant.id} className={`${index >= 3 ? "hidden sm:flex " : "flex "}items-center gap-2.5 rounded-xl border border-[#171717]/8 bg-white p-2.5`}>
                              <span className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-[10px] font-extrabold ${rankTone}`}>{index + 1}</span>
                              <div className="relative flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-[#5B3DF5]/8 text-[10px] font-bold text-[#5B3DF5]">
                                {initials}
                                {merchantDetails?.logo_url && <img src={merchantDetails.logo_url} alt="" className="absolute inset-0 h-full w-full bg-white object-contain" onError={(event) => { event.currentTarget.style.display = "none"; }} />}
                              </div>
                              <div className="min-w-0 flex-1">
                                <p className="truncate text-xs font-bold text-[#171717]">{merchant.name}</p>
                                <p className="mt-0.5 truncate text-[10px] font-medium text-[#171717]/50">{merchant.city || "Maroc"} · {overviewNumber(merchant.new_passes)} cartes · {overviewNumber(merchant.rewards_redeemed)} récompenses</p>
                              </div>
                              <div className="shrink-0 text-right">
                                <p className="text-sm font-extrabold leading-none text-[#5B3DF5]">{overviewNumber(merchant.transactions)}</p>
                                <p className="mt-1 text-[9px] font-semibold uppercase tracking-wide text-[#171717]/45">achats</p>
                              </div>
                            </article>
                          );
                        })}
                      </div>
                    )}
                  </Card>
                </div>

                <Card className="p-3 sm:p-5">
                  <div className="mb-3 flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <h3 className="text-xs font-bold text-[#171717] sm:text-sm">Répartition des commerces par commercial</h3>
                      <p className="mt-1 text-[10px] text-[#171717]/50 sm:text-xs">Commerces créés sur la période sélectionnée</p>
                    </div>
                    <span className="rounded-full bg-[#5B3DF5]/10 px-2.5 py-1 text-[10px] font-bold text-[#5B3DF5] sm:text-xs">{overviewNumber(commercialMerchantCountInPeriod)} commerces</span>
                  </div>
                  {commercialRows.length === 0 ? (
                    <p className="rounded-lg bg-[#F7F7FA] px-3 py-4 text-center text-xs font-medium text-[#171717]/50">Aucun compte commercial enregistré.</p>
                  ) : (
                    <TeamDistributionChart rows={commercialRows} total={commercialMerchantCountInPeriod} />
                  )}
                </Card>
              </>
            )}
          </div>
        )}

        {/* TAB 2: STAND POOL */}
        {activeTab === "stands" && (
          <div className="flex flex-col gap-3 sm:gap-4">
            <Card className="p-3 sm:p-6">
              <div className="mb-3">
                <div className="flex items-center gap-2">
                  <h2 className="text-sm font-bold text-[#171717] sm:text-base">Pool des Stands</h2>
                  <span className="rounded-full bg-[#5B3DF5]/10 px-2 py-0.5 text-xs font-bold text-[#5B3DF5]">{filteredStands.length}</span>
                </div>
                <p className="mt-1 text-xs text-[#171717]/55">
                  Téléchargez la fiche PDF de chaque stand pour l’imprimer.
                </p>
              </div>
              <ListSearchControls
                searchValue={standSearch}
                onSearchChange={(value) => { setStandSearch(value); setStandPage(1); }}
                placeholder="Rechercher par code, statut ou commerçant..."
                pageSize={standPageSize}
                onPageSizeChange={(value) => { setStandPageSize(value); setStandPage(1); }}
                              filterLabel="Disponibilité"
                filterValue={standAvailabilityFilter}
                onFilterChange={(value) => { setStandAvailabilityFilter(value); setStandPage(1); }}
                filterOptions={[["all", "Tous les stands"], ["free", "Libres"], ["not_free", "Non libres"]]}/>
              <div className="hidden overflow-x-auto md:block">
                <table className="w-full text-left text-sm">
                  <thead>
                    <tr className="border-b border-[#171717]/10 text-xs text-[#171717]/60">
                      <th className="py-2 pr-4">Code</th>
                      <th className="py-2 pr-4">Statut</th>
                      <th className="py-2 pr-4">Commerçant</th>
                      <th className="py-2 pr-4">Lien QR</th>
                      <th className="py-2">Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {visibleStands.length === 0 ? (
                      <tr><td colSpan={5} className="py-8 text-center text-sm text-[#171717]/50">Aucun stand trouvé.</td></tr>
                    ) : visibleStands.map((stand) => (
                      <tr key={stand.id} className="border-b border-[#171717]/5">
                        <td className="py-3 pr-4 font-bold text-[#171717]">{stand.stand_code}</td>
                        <td className="py-3 pr-4">
                          <Badge variant={stand.status === "assigned" ? "purple" : stand.allocated_to_user_id ? "yellow" : "green"}>
                            {stand.allocated_to_user_id ? "commercial" : stand.status}
                          </Badge>
                        </td>
                        <td className="py-3 pr-4 text-xs font-semibold">
                          {stand.assigned_merchant?.name || (stand.allocated_to?.name ? `Commercial : ${stand.allocated_to.name}` : "—")}
                        </td>
                        <td className="py-3 pr-4">
                          <Button
                            type="button"
                            variant="outline"
                            className="h-11 w-11 p-0 border-[#5B3DF5]/25 bg-[#5B3DF5]/5 text-[#5B3DF5] hover:bg-[#5B3DF5]/10"
                            title="Copier le lien du stand"
                            aria-label={"Copier le lien du stand " + stand.stand_code}
                            onClick={() => handleCopyStandLink(stand.stand_code)}
                          >
                            <Copy className="h-6 w-6" strokeWidth={2.5} />
                          </Button>
                        </td>
                        <td className="py-3">
                          <div className="flex flex-wrap items-center gap-2">
                            <Button
                              variant="outline"
                              className="h-11 w-11 p-0 border-[#5B3DF5]/25 bg-[#5B3DF5]/5 text-[#5B3DF5] hover:bg-[#5B3DF5]/10"
                              title="Télécharger le PDF de ce stand"
                              aria-label={"Télécharger le PDF du stand " + stand.stand_code}
                              disabled={downloadingStandId === stand.id}
                              onClick={() => handleDownloadStandPdf(stand)}
                            >
                              <Download
                                className={
                                  downloadingStandId === stand.id
                                    ? "h-6 w-6 animate-pulse text-[#5B3DF5]"
                                    : "h-6 w-6 text-[#5B3DF5]"
                                }
                                strokeWidth={2.5}
                              />
                            </Button>
                            {stand.status === "assigned" ? (
                              <Button
                                variant="outline"
                                onClick={() => requestUnassignConfirmation(stand)}
                              >
                                Libérer
                              </Button>
                            ) : stand.allocated_to_user_id ? (
                              <span className="text-xs font-semibold text-amber-700">Attribué à {stand.allocated_to?.name || "un commercial"}</span>
                            ) : (
                              <div className="flex items-center gap-2">
                                <select
                                  className="rounded-xl border border-[#171717]/15 bg-[#FFFFFF] px-2.5 py-2 text-xs text-[#171717]"
                                  value={assignMap[stand.id] || ""}
                                  onChange={(e) =>
                                    setAssignMap({ ...assignMap, [stand.id]: e.target.value })
                                  }
                                >
                                  <option value="">Choisir commerçant...</option>
                                  {activeMerchants.map((m) => (
                                    <option key={m.id} value={m.id}>
                                      {m.name}
                                    </option>
                                  ))}
                                </select>
                                <Button
                                  variant="accent"
                                  disabled={!assignMap[stand.id]}
                                  onClick={() => handleAssignStand(stand.id)}
                                >
                                  Attribuer
                                </Button>
                              </div>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div className="flex flex-col gap-2 md:hidden">
                {visibleStands.length === 0 ? (
                  <p className="rounded-xl bg-[#F7F7FA] px-3 py-8 text-center text-sm text-[#171717]/50">Aucun stand trouvé.</p>
                ) : visibleStands.map((stand) => (
                  <article key={`mobile-${stand.id}`} className="rounded-xl border border-[#171717]/10 bg-[#F7F7FA] p-3">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="text-sm font-bold text-[#171717]">{stand.stand_code}</p>
                        <p className="mt-1 truncate text-xs font-medium text-[#171717]/60">{stand.assigned_merchant?.name || (stand.allocated_to?.name ? `Réservé à ${stand.allocated_to.name}` : "Aucun commerçant attribué")}</p>
                      </div>
                      <Badge
                        variant={stand.status === "assigned" ? "purple" : stand.allocated_to_user_id ? "yellow" : stand.status === "available" ? "green" : "neutral"}
                        className="shrink-0 px-2 py-0.5 text-[10px] sm:text-xs"
                      >
                        {stand.allocated_to_user_id ? "commercial" : stand.status}
                      </Badge>
                    </div>
                    <div className="mt-3 flex items-center gap-2">
                      <Button
                        variant="outline"
                        className="h-10 w-10 shrink-0 p-0 border-[#5B3DF5]/25 bg-[#5B3DF5]/5 text-[#5B3DF5] hover:bg-[#5B3DF5]/10"
                        title="Copier le lien du stand"
                        aria-label={`Copier le lien du stand ${stand.stand_code}`}
                        onClick={() => handleCopyStandLink(stand.stand_code)}
                      >
                        <Copy className="h-5 w-5" strokeWidth={2.5} />
                      </Button>
                      <Button
                        variant="outline"
                        className="h-10 w-10 shrink-0 p-0 border-[#5B3DF5]/25 bg-[#5B3DF5]/5 text-[#5B3DF5] hover:bg-[#5B3DF5]/10"
                        title="Télécharger le PDF de ce stand"
                        aria-label={`Télécharger le PDF du stand ${stand.stand_code}`}
                        disabled={downloadingStandId === stand.id}
                        onClick={() => handleDownloadStandPdf(stand)}
                      >
                        <Download className={downloadingStandId === stand.id ? "h-5 w-5 animate-pulse text-[#5B3DF5]" : "h-5 w-5 text-[#5B3DF5]"} />
                      </Button>
                      {stand.status === "assigned" && (
                        <Button variant="outline" className="h-10 flex-1 px-3 py-2 text-xs" onClick={() => requestUnassignConfirmation(stand)}>
                          Libérer
                        </Button>
                      )}
                    </div>
                    {stand.status !== "assigned" && !stand.allocated_to_user_id && (
                      <div className="mt-2 flex min-w-0 gap-2">
                        <select
                          className="min-w-0 flex-1 rounded-xl border border-[#171717]/15 bg-white px-2 py-2 text-xs text-[#171717]"
                          value={assignMap[stand.id] || ""}
                          onChange={(event) => setAssignMap({ ...assignMap, [stand.id]: event.target.value })}
                        >
                          <option value="">Choisir commerçant...</option>
                          {activeMerchants.map((merchant) => <option key={merchant.id} value={merchant.id}>{merchant.name}</option>)}
                        </select>
                        <Button
                          variant="accent"
                          className="h-10 shrink-0 px-3 py-2 text-xs"
                          disabled={!assignMap[stand.id]}
                          onClick={() => handleAssignStand(stand.id)}
                        >
                          Attribuer
                        </Button>
                      </div>
                    )}
                  </article>
                ))}
              </div>
              <ListPagination total={filteredStands.length} page={standPage} pageSize={standPageSize} onPageChange={setStandPage} />
            </Card>
          </div>
        )}

        {/* TAB: FIELD TEAM */}
        {activeTab === "commercials" && (
          <>
            {commercialModalOpen && (
              <div
                className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-[#171717]/50 p-4 sm:items-center"
                onMouseDown={(event) => {
                  if (event.target === event.currentTarget && !commercialSubmitting) {
                    setCommercialModalOpen(false);
                    setError("");
                  }
                }}
              >
                <div role="dialog" aria-modal="true" aria-labelledby="commercial-form-title" className="w-full max-w-xl">
                  <Card className="max-h-[calc(100vh-1.5rem)] overflow-y-auto p-4 sm:max-h-[calc(100vh-2rem)] sm:p-6">
                    {error && <div className="mb-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-semibold text-red-700">{error}</div>}
                    <div className="mb-4 flex items-center justify-between gap-3">
                      <div><h2 id="commercial-form-title" className="text-base font-bold text-[#171717]">Créer un compte commercial</h2><p className="mt-1 text-xs text-[#171717]/55">Après la création, partagez-lui son lien d’activation.</p></div>
                      <button type="button" title="Fermer" aria-label="Fermer" disabled={commercialSubmitting} onClick={() => { setCommercialModalOpen(false); setError(""); }} className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[#171717]/15 text-[#171717]/60 hover:bg-[#F7F7FA] disabled:opacity-50"><X className="h-4 w-4"/></button>
                    </div>
                    <form onSubmit={handleCreateCommercial} className="flex flex-col gap-3">
                      <Input label="Nom complet *" value={commercialForm.name} onChange={(event) => setCommercialForm({ ...commercialForm, name: event.target.value })} required maxLength={150} />
                      {availableStands.length === 0 ? (
                        <p className="rounded-xl bg-[#F7F7FA] p-3 text-xs text-[#171717]/55">Aucun stand libre dans le pool.</p>
                      ) : (
                        <StandMultiSelect
                          stands={availableStands}
                          selectedIds={commercialForm.stand_ids}
                          onChange={(standIds) => setCommercialForm({ ...commercialForm, stand_ids: standIds })}
                        />
                      )}
                      <Input type="number" min="0" max="100" label="Créer aussi des stands neufs" value={commercialForm.new_stand_count} onChange={(event) => setCommercialForm({ ...commercialForm, new_stand_count: event.target.value })} />
                      <p className="text-xs font-semibold text-[#5B3DF5]">Total attribué : {commercialForm.stand_ids.length + Number(commercialForm.new_stand_count || 0)} stand(s)</p>
                      <p className="text-xs leading-relaxed text-[#171717]/55">Chaque stand autorise la création d’un seul compte commerçant. Le commercial choisira son numéro et son mot de passe après réception du lien.</p>
                      <Button type="submit" variant="primary" loading={commercialSubmitting} disabled={commercialForm.stand_ids.length + Number(commercialForm.new_stand_count || 0) < 1}><Plus className="h-4 w-4"/>Créer le compte et attribuer les stands</Button>
                    </form>
                  </Card>
                </div>
              </div>
            )}
            <Card className="p-3 sm:p-5">
              <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2"><div><h2 className="text-sm font-bold text-[#171717] sm:text-base">Équipe terrain</h2><p className="mt-1 text-xs text-[#171717]/55">Comptes commerciaux et stands qui leur restent.</p></div><span className="rounded-full bg-[#5B3DF5]/10 px-2 py-0.5 text-xs font-bold text-[#5B3DF5]">{filteredCommercialRows.length}</span></div>
                <Button type="button" variant="primary" className="w-full sm:w-auto" onClick={() => { setCommercialForm({ name: "", stand_ids: [], new_stand_count: "0" }); setError(""); setCommercialModalOpen(true); }}><Plus className="h-4 w-4"/>Ajouter un commercial</Button>
              </div>
              <ListSearchControls
                searchValue={commercialSearch}
                onSearchChange={(value) => { setCommercialSearch(value); setCommercialPage(1); }}
                placeholder="Rechercher par nom, téléphone ou stand..."
                pageSize={commercialPageSize}
                onPageSizeChange={(value) => { setCommercialPageSize(value); setCommercialPage(1); }}
                filterLabel="Statut du compte"
                filterValue={commercialStatusFilter}
                onFilterChange={(value) => { setCommercialStatusFilter(value); setCommercialPage(1); }}
                filterOptions={[["all", "Tous les commerciaux"], ["active", "Actifs"], ["pending", "Activation en attente"], ["inactive", "Désactivés"]]}
              />
              {commercials.length === 0 ? (
                <p className="rounded-xl bg-[#F7F7FA] px-3 py-8 text-center text-sm text-[#171717]/50">Aucun commercial enregistré.</p>
              ) : filteredCommercialRows.length === 0 ? (
                <p className="rounded-xl bg-[#F7F7FA] px-3 py-8 text-center text-sm text-[#171717]/50">Aucun commercial ne correspond aux filtres.</p>
              ) : (
                <>
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                    {visibleCommercialRows.map((commercial) => <article key={commercial.id} className="rounded-xl border border-[#171717]/10 p-3">
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div>
                          <h3 className="text-sm font-bold text-[#171717]">{commercial.name}</h3>
                          <p className="mt-0.5 text-xs text-[#171717]/55">{!commercial.is_active ? "Compte désactivé" : commercial.onboarding_pending ? "Activation du compte en attente" : commercial.phone || "Compte activé"}</p>
                        </div>
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className={`rounded-full px-2.5 py-1 text-[10px] font-bold ${!commercial.is_active ? "bg-[#171717]/5 text-[#171717]/55" : commercial.onboarding_pending ? "bg-amber-100 text-amber-700" : "bg-[#19C37D]/10 text-[#15803D]"}`}>
                            {!commercial.is_active ? "Désactivé" : commercial.onboarding_pending ? "En attente" : "Actif"}
                          </span>
                          <span className="rounded-full bg-[#5B3DF5]/10 px-2.5 py-1 text-xs font-bold text-[#5B3DF5]">{commercial.stands_count} stand(s) restants</span>
                        </div>
                      </div>
                      <p className="mt-2 text-xs font-semibold text-[#171717]/60">{commercial.merchants_created_count || 0} commerce(s) enregistré(s)</p>
                      <div className="mt-2 flex flex-wrap gap-1.5">{commercial.stands.map((stand) => <span key={stand.id} className="rounded-lg bg-[#F7F7FA] px-2 py-1 text-xs font-semibold text-[#171717]/70">{stand.stand_code}</span>)}{commercial.stands.length === 0 && <span className="text-xs text-[#171717]/50">Plus aucun stand disponible</span>}</div>
                      {commercial.activation_url && <div className="mt-3 flex gap-2"><Button type="button" variant="outline" className="h-9 flex-1 px-2 text-xs" onClick={() => handleCopyActivation(commercial.activation_url)}><Copy className="h-3.5 w-3.5"/>Copier le lien</Button><Button type="button" variant="accent" className="h-9 flex-1 px-2 text-xs" onClick={() => handleShareActivation(commercial.activation_url)}><Share2 className="h-3.5 w-3.5"/>Partager</Button></div>}
                      {commercial.is_active && commercial.onboarding_pending && commercial.activation_expired && <Button type="button" variant="outline" className="mt-2 h-9 w-full px-2 text-xs" loading={renewingCommercialId === commercial.id} onClick={() => renewCommercialActivation(commercial)}>Régénérer le lien (7 jours)</Button>}
                    <Button
                      type="button"
                      variant="outline"
                      className={`mt-3 h-9 w-full px-2 text-xs ${commercial.is_active ? "border-red-200 text-red-600 hover:bg-red-50" : "border-[#19C37D]/25 text-[#15803D] hover:bg-[#19C37D]/5"}`}
                      loading={togglingCommercialId === commercial.id}

                      onClick={() => handleToggleCommercialStatus(commercial)}
                    >
                      {commercial.is_active ? <PowerOff className="h-3.5 w-3.5" /> : <Power className="h-3.5 w-3.5" />}
                      {commercial.is_active ? "Désactiver le compte" : "Activer le compte"}
                    </Button>
                    </article>)}

                  </div>
                  <ListPagination total={filteredCommercialRows.length} page={commercialPage} pageSize={commercialPageSize} onPageChange={setCommercialPage} />
                </>
              )}
            </Card>
          </>
        )}

        {/* TAB 3: MERCHANTS */}
        {activeTab === "merchants" && (
          <div className="grid grid-cols-1 gap-3 sm:gap-4 lg:grid-cols-5">
            {merchantModalOpen && (
              <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-[#171717]/50 p-4 sm:items-center">
                <div
                  role="dialog"
                  aria-modal="true"
                  aria-labelledby="merchant-form-title"
                  className="w-full max-w-2xl"
                >
                  <Card className="max-h-[calc(100vh-1.5rem)] overflow-y-auto p-4 sm:max-h-[calc(100vh-2rem)] sm:p-6">
                    {error && (
                      <div className="mb-4 rounded-xl border border-[#171717]/15 bg-[#F7F7FA] px-4 py-3 text-sm font-semibold text-[#171717]">
                        {error}
                      </div>
                    )}
                    <div className="mb-4 flex items-center justify-between gap-3">
                      <h2 id="merchant-form-title" className="text-base font-bold text-[#171717]">
                  {editingMerchant
                    ? `Modifier : ${editingMerchant.name}`
                    : "Onboarding Done-For-You"}
                </h2>
                      <button
                        type="button"
                        title="Fermer"
                        aria-label="Fermer"
                        onClick={cancelEditMerchant}
                        className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[#171717]/15 text-[#171717]/60 hover:bg-[#F7F7FA] cursor-pointer"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    </div>
                    <form onSubmit={handleSubmitMerchant} className="flex flex-col gap-3">
                <Input
                  label="Nom du commerce *"
                  value={merchantForm.name}
                  onChange={(e) => setMerchantForm({ ...merchantForm, name: e.target.value })}
                  required
                />
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  <MerchantCategoryCombobox
                    id="admin-merchant-category"
                    label="Catégorie *"
                    value={merchantForm.category}
                    onChange={(category) => setMerchantForm({ ...merchantForm, category })}
                  />
                  <CityCombobox
                    value={merchantForm.city}
                    onChange={(city) => setMerchantForm({ ...merchantForm, city })}
                  />
                </div>
                <Input
                  label="Lien Google Review (si disponible)"
                  placeholder="https://g.page/..."
                  value={merchantForm.google_review_url}
                  onChange={(e) =>
                    setMerchantForm({ ...merchantForm, google_review_url: e.target.value })
                  }
                />
                <div className="flex flex-col gap-1.5">
                  {editingMerchant && (
                    <div className="flex items-center gap-3 rounded-xl border border-[#171717]/10 bg-[#F7F7FA] p-3">
                      {editingMerchant.logo_url ? (
                        <img src={editingMerchant.logo_url} alt={`Logo actuel de ${editingMerchant.name}`} className="h-14 w-14 rounded-lg border border-[#171717]/10 bg-white object-contain p-1" onError={(event) => { event.currentTarget.style.display = "none"; }} />
                      ) : (
                        <div className="flex h-14 w-14 items-center justify-center rounded-lg bg-white text-[10px] text-[#171717]/45">Aucun logo</div>
                      )}
                      <p className="text-xs font-medium text-[#171717]/60">Logo actuel</p>
                    </div>
                  )}
                  <label className="text-sm font-semibold text-[#171717]">
                    {editingMerchant ? "Remplacer le logo (optionnel)" : "Logo du commerce (optionnel)"}
                  </label>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={(e) => setLogoFile(e.target.files?.[0] || null)}
                    className="rounded-xl border border-[#171717]/15 bg-[#FFFFFF] px-3 py-2 text-xs text-[#171717]"
                  />
                  {editingMerchant && <p className="text-xs text-[#171717]/50">Laissez vide pour garder le logo actuel.</p>}
                  {logoFile && <p className="truncate text-xs text-[#5B3DF5]">Nouveau fichier : {logoFile.name}</p>}
                </div>
                {!editingMerchant && (
                  <>
                    <fieldset className="flex flex-col gap-2">
                      <legend className="mb-1 text-sm font-semibold text-[#171717]">
                        Stand du commerçant *
                      </legend>
                      <label className="flex items-center gap-2 rounded-xl border border-[#171717]/15 px-3 py-2.5 text-sm">
                        <input
                          type="radio"
                          name="stand_action"
                          value="existing"
                          checked={merchantForm.stand_action === "existing"}
                          onChange={(e) =>
                            setMerchantForm({ ...merchantForm, stand_action: e.target.value })
                          }
                          disabled={availableStands.length === 0}
                          required
                        />
                        <span>Utiliser un stand disponible</span>
                      </label>
                      {merchantForm.stand_action === "existing" && (
                        <select
                          className="rounded-xl border border-[#171717]/15 bg-[#FFFFFF] px-3 py-2.5 text-sm"
                          value={merchantForm.stand_id}
                          onChange={(e) =>
                            setMerchantForm({ ...merchantForm, stand_id: e.target.value })
                          }
                          required
                        >
                          <option value="">Choisir un stand...</option>
                          {availableStands.map((stand) => (
                            <option key={stand.id} value={stand.id}>
                              {stand.stand_code}
                            </option>
                          ))}
                        </select>
                      )}
                      <label className="flex items-center gap-2 rounded-xl border border-[#171717]/15 px-3 py-2.5 text-sm">
                        <input
                          type="radio"
                          name="stand_action"
                          value="new"
                          checked={merchantForm.stand_action === "new"}
                          onChange={(e) =>
                            setMerchantForm({ ...merchantForm, stand_action: e.target.value })
                          }
                          required
                        />
                        <span>Créer un nouveau stand</span>
                      </label>
                    </fieldset>
                    <hr className="my-1 border-[#171717]/10" />
                  </>
                )}
                {editingMerchant && <hr className="my-1 border-[#171717]/10" />}
                <Input
                  label="Nom du Propriétaire *"
                  value={merchantForm.owner_name}
                  onChange={(e) =>
                    setMerchantForm({ ...merchantForm, owner_name: e.target.value })
                  }
                  required
                />
                {editingMerchant && !editingMerchant.owner?.onboarding_pending && (
                  <>
                    <Input
                      type="tel"
                      label="Téléphone Propriétaire *"
                      value={merchantForm.owner_phone}
                      onChange={(e) =>
                        setMerchantForm({ ...merchantForm, owner_phone: e.target.value })
                      }
                      required
                    />
                    <Input
                      type="password"
                      label="Nouveau mot de passe (optionnel)"
                      placeholder="Laisser vide pour ne pas changer"
                      value={merchantForm.owner_password}
                      onChange={(e) =>
                        setMerchantForm({ ...merchantForm, owner_password: e.target.value })
                      }
                    />
                  </>
                )}
                <hr className="my-1 border-[#171717]/10" />
                <div className="flex flex-col gap-1.5">
                  <label className="text-sm font-semibold text-[#171717]">Mode de fidélité</label>
                  <select
                    className="rounded-xl border border-[#171717]/15 bg-[#FFFFFF] px-3 py-2.5 text-sm"
                    value={merchantForm.mode}
                    onChange={(e) => setMerchantForm({ ...merchantForm, mode: e.target.value })}
                  >
                    <option value="TAMPONS">TAMPONS (5 à 10)</option>
                    <option value="POINTS">POINTS (DH → Points)</option>
                  </select>
                </div>

                {merchantForm.mode === "TAMPONS" ? (
                  <div className="grid grid-cols-2 gap-2">
                    <Input
                      type="number"
                      min={5}
                      max={10}
                      label="Tampons (5-10)"
                      value={merchantForm.tampons_target}
                      onChange={(e) =>
                        setMerchantForm({ ...merchantForm, tampons_target: e.target.value })
                      }
                    />
                    <div className="flex flex-col gap-1.5">
                      <label className="text-sm font-semibold text-[#171717]">Récompense</label>
                      <select
                        className="rounded-xl border border-[#171717]/15 bg-[#FFFFFF] px-3 py-2.5 text-sm text-[#171717]"
                        value={merchantForm.tampon_reward_label}
                        onChange={(e) =>
                          setMerchantForm({
                            ...merchantForm,
                            tampon_reward_label: e.target.value,
                          })
                        }
                      >
                        {merchantForm.tampon_reward_label &&
                          !["Offert (Gratuit)", "-50%"].includes(
                            merchantForm.tampon_reward_label
                          ) && (
                            <option value={merchantForm.tampon_reward_label}>
                              {merchantForm.tampon_reward_label}
                            </option>
                          )}
                        <option value="Offert (Gratuit)">Offert (Gratuit)</option>
                        <option value="-50%">-50%</option>
                      </select>
                    </div>
                  </div>
                ) : (
                  <div className="grid grid-cols-2 gap-2">
                    <Input
                      type="number"
                      min={1}
                      label="Tranche DH"
                      value={merchantForm.points_dh_unit}
                      onChange={(e) =>
                        setMerchantForm({ ...merchantForm, points_dh_unit: e.target.value })
                      }
                    />
                    <Input
                      type="number"
                      min={1}
                      label="Points / tranche"
                      value={merchantForm.points_per_unit}
                      onChange={(e) =>
                        setMerchantForm({ ...merchantForm, points_per_unit: e.target.value })
                      }
                    />
                  </div>
                )}

                <Button type="submit" variant="primary" className="mt-2">
                  {editingMerchant ? "Enregistrer les modifications" : "Créer le commerçant"}
                </Button>
                    </form>
                  </Card>
                </div>
              </div>
            )}

            <Card className="p-3 sm:p-6 lg:col-span-5">
              <div className="mb-3 flex flex-col items-stretch justify-between gap-2 sm:mb-4 sm:flex-row sm:items-center sm:gap-3">
                <div className="flex items-center gap-2">
                  <h2 className="text-sm font-bold text-[#171717] sm:text-base">Commerçants inscrits</h2>
                  <span className="rounded-full bg-[#5B3DF5]/10 px-2 py-0.5 text-xs font-bold text-[#5B3DF5]">{filteredMerchants.length}</span>
                </div>
                <Button variant="primary" className="w-full py-2 sm:w-auto sm:py-2.5" onClick={openNewMerchant}>
                  <Plus className="h-4 w-4" />
                  Ajouter commerçant
                </Button>
              </div>
              <ListSearchControls
                searchValue={merchantSearch}
                onSearchChange={(value) => { setMerchantSearch(value); setMerchantPage(1); }}
                placeholder="Rechercher par nom, ville, catégorie ou propriétaire..."
                pageSize={merchantPageSize}
                onPageSizeChange={(value) => { setMerchantPageSize(value); setMerchantPage(1); }}
                filterLabel="Statut"
                filterValue={merchantStatusFilter}
                onFilterChange={(value) => { setMerchantStatusFilter(value); setMerchantPage(1); }}
                filterOptions={[["all", "Tous les commerçants"], ["active", "Actifs"], ["pending_activation", "En attente"], ["inactive_suspended", "Inactifs"]]}
              />
              <div className="flex flex-col gap-2 sm:gap-3">
                {visibleMerchants.length === 0 ? (
                  <p className="rounded-xl bg-[#F7F7FA] px-3 py-8 text-center text-sm text-[#171717]/50">Aucun commerçant trouvé.</p>
                ) : visibleMerchants.map((m) => (
                  <div
                    key={m.id}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-[#F7F7FA] p-3 sm:gap-3 sm:p-4"
                  >
                    <div className="flex min-w-0 flex-1 items-center gap-2 sm:gap-3">
                      <div className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-transparent sm:h-16 sm:w-16 sm:rounded-xl">
                        {m.logo_url ? (
                          <img
                            src={m.logo_url}
                            alt={`Logo ${m.name}`}
                            className="h-full w-full object-contain mix-blend-multiply"
                          />
                        ) : (
                          <Store className="h-5 w-5 text-[#5B3DF5]/65" />
                        )}
                      </div>
                      <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="text-xs font-bold text-[#171717] sm:text-sm">{m.name}</h3>
                        <Badge variant={m.status === "active" ? "green" : m.status === "pending_activation" ? "yellow" : "neutral"} className="px-2 py-0.5 text-[10px] sm:px-3 sm:py-1 sm:text-xs">
                          {m.status === "pending_activation" ? "activation en attente" : m.status}
                        </Badge>
                        {m.loyalty_program && (
                          <Badge variant="purple" className="px-2 py-0.5 text-[10px] sm:px-3 sm:py-1 sm:text-xs">{m.loyalty_program.mode}</Badge>
                        )}
                      </div>
                      <p className="mt-1 break-words text-[10px] leading-4 text-[#171717]/65 sm:text-xs">
                        {m.category} {m.city ? `• ${m.city}` : ""} • Propriétaire:{" "}
                        {m.owner?.name || "—"}{m.onboarded_by?.role === "COMMERCIAL" ? ` • Commercial : ${m.onboarded_by.name}` : ""} • Stands:{" "}
                        {m.stands?.length > 0
                          ? m.stands.map((s) => s.stand_code).join(", ")
                          : "Aucun"}
                      </p>
                      <div className="mt-1.5 flex flex-wrap gap-x-2 gap-y-1 text-[10px] font-semibold text-[#171717]/65 sm:mt-2 sm:gap-x-4 sm:text-xs">
                        <span>{m.staff_count ?? 0} caissier(s)</span>
                        <span>{m.customers_count ?? 0} client(s)</span>
                        <span>{m.transactions_count ?? 0} opération(s)</span>
                      </div>
                      </div>
                    </div>
                    <div className="flex w-full flex-wrap items-center justify-end gap-1.5 sm:w-auto sm:gap-2">
                      <Button
                        variant="outline"
                        className="h-10 w-10 p-0 sm:h-11 sm:w-11"
                        title="Voir les détails"
                        aria-label={"Voir les détails de " + m.name}
                        onClick={() => openMerchantDetails(m)}
                      >
                        <Eye className="h-4 w-4 sm:h-5 sm:w-5" />
                      </Button>
                      {m.owner?.activation_url && (
                        <>
                          <Button
                            variant="outline"
                            className="h-10 w-10 p-0 sm:h-11 sm:w-11"
                            title={copiedActivation ? "Lien copié" : "Copier le lien d'activation"}
                            aria-label="Copier le lien d'activation"
                            onClick={() => handleCopyActivation(m.owner.activation_url)}
                          >
                            {copiedActivation ? (
                              <Check className="h-5 w-5 sm:h-6 sm:w-6 text-[#19C37D]" />
                            ) : (
                              <Copy className="h-5 w-5 sm:h-6 sm:w-6" />
                            )}
                          </Button>
                          <Button
                            variant="accent"
                            className="h-10 w-10 p-0 sm:h-11 sm:w-11"
                            title="Partager le lien d'activation"
                            aria-label="Partager le lien d'activation"
                            onClick={() => handleShareActivation(m.owner.activation_url)}
                          >
                            <Share2 className="h-5 w-5 sm:h-6 sm:w-6" />
                          </Button>
                        </>
                      )}
                      <Button
                        variant="secondary"
                        className="h-10 w-10 p-0 sm:h-11 sm:w-11"
                        title="Modifier le commerçant"
                        aria-label="Modifier le commerçant"
                        onClick={() => openEditMerchant(m)}
                      >
                        <Pencil className="h-5 w-5 sm:h-6 sm:w-6" />
                      </Button>
                      <Button
                        variant="outline"
                        className="h-11 w-11 p-0"
                        title={m.status === "pending_activation" ? "En attente de l’activation par le propriétaire" : m.status === "active" ? "Désactiver le commerçant" : "Activer le commerçant"}
                        aria-label={m.status === "pending_activation" ? "Activation en attente" : m.status === "active" ? "Désactiver le commerçant" : "Activer le commerçant"}
                        disabled={m.status === "pending_activation"}
                        onClick={() => handleToggleMerchantStatus(m)}
                      >
                        {m.status === "active" ? (
                          <PowerOff className="h-5 w-5 sm:h-6 sm:w-6" />
                        ) : (
                          <Power className="h-5 w-5 sm:h-6 sm:w-6" />
                        )}
                      </Button>
                      <button
                        onClick={() => requestDeleteConfirmation(m)}
                        className="cursor-pointer rounded-lg p-2 text-[#171717]/50 transition hover:bg-white hover:text-[#171717]"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
              <ListPagination total={filteredMerchants.length} page={merchantPage} pageSize={merchantPageSize} onPageChange={setMerchantPage} />
            </Card>
          </div>
        )}
      </div>
      {merchantDetails && (
        <div
          className="fixed inset-0 z-[55] flex items-start justify-center overflow-y-auto bg-[#171717]/50 p-4 sm:items-center"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget && !merchantDetailsLoading) {
              setMerchantDetails(null);
            }
          }}
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="merchant-details-title"
            className="my-4 w-full max-w-4xl"
          >
            <Card className="max-h-[calc(100vh-2rem)] overflow-y-auto p-5 sm:p-6">
              <div className="mb-5 flex items-start justify-between gap-4">
                <div className="flex items-center gap-3">
                  {merchantDetails.logo_url ? (
                    <img src={merchantDetails.logo_url} alt="" className="h-12 w-12 rounded-xl border border-[#171717]/10 bg-white object-contain p-1" />
                  ) : (
                    <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#F7F7FA]">
                      <Store className="h-5 w-5 text-[#5B3DF5]" />
                    </div>
                  )}
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 id="merchant-details-title" className="text-lg font-bold text-[#171717]">
                        {merchantDetails.name}
                      </h2>
                      <Badge variant={merchantDetails.status === "active" ? "green" : merchantDetails.status === "pending_activation" ? "yellow" : "neutral"}>
                        {merchantDetails.status === "pending_activation" ? "activation en attente" : merchantDetails.status}
                      </Badge>
                    </div>
                    <p className="mt-1 text-xs text-[#171717]/60">
                      {merchantDetails.category}
                      {merchantDetails.city ? " · " + merchantDetails.city : ""}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  title="Fermer"
                  aria-label="Fermer les détails"
                  onClick={() => !merchantDetailsLoading && setMerchantDetails(null)}
                  className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[#171717]/15 text-[#171717]/60 hover:bg-[#F7F7FA] cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              {merchantDetailsLoading ? (
                <p className="py-10 text-center text-sm text-[#171717]/60">Chargement des détails...</p>
              ) : (
                <div className="flex flex-col gap-5">
                  <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                    <div className="rounded-xl bg-[#F7F7FA] p-4">
                      <div className="flex items-center gap-2 text-xs font-semibold text-[#171717]/60">
                        <Users className="h-4 w-4" /> Caissiers
                      </div>
                      <p className="mt-2 text-2xl font-bold text-[#171717]">{merchantDetails.staff_count ?? 0}</p>
                    </div>
                    <div className="rounded-xl bg-[#F7F7FA] p-4">
                      <div className="flex items-center gap-2 text-xs font-semibold text-[#171717]/60">
                        <Users className="h-4 w-4" /> Clients inscrits
                      </div>
                      <p className="mt-2 text-2xl font-bold text-[#5B3DF5]">{merchantDetails.customers_count ?? 0}</p>
                      <p className="mt-1 text-xs text-[#171717]/55">{merchantDetails.active_customers_count ?? 0} cartes actives</p>
                    </div>
                    <div className="rounded-xl bg-[#F7F7FA] p-4">
                      <div className="flex items-center gap-2 text-xs font-semibold text-[#171717]/60">
                        <Activity className="h-4 w-4" /> Opérations
                      </div>
                      <p className="mt-2 text-2xl font-bold text-[#171717]">{merchantDetails.transactions_count ?? 0}</p>
                    </div>
                    <div className="rounded-xl bg-[#F7F7FA] p-4">
                      <div className="flex items-center gap-2 text-xs font-semibold text-[#171717]/60">
                        <QrCode className="h-4 w-4" /> Stands
                      </div>
                      <p className="mt-2 text-2xl font-bold text-[#19C37D]">
                        {merchantDetails.stands_count ?? merchantDetails.stands?.length ?? 0}
                      </p>
                    </div>
                  </div>

                  <div className="grid gap-4 md:grid-cols-2">
                    <div className="rounded-xl border border-[#171717]/10 p-4">
                      <h3 className="mb-3 text-sm font-bold text-[#171717]">Commerçant et propriétaire</h3>
                      <div className="flex flex-col gap-2 text-sm">
                        <p><span className="text-[#171717]/55">Propriétaire · </span>{merchantDetails.owner?.name || "—"}</p>
                        <p><span className="text-[#171717]/55">Téléphone · </span>{merchantDetails.owner?.phone || merchantDetails.phone || "—"}</p>
                        <p><span className="text-[#171717]/55">E-mail · </span>{merchantDetails.owner?.email || merchantDetails.email || "—"}</p>
                        <p><span className="text-[#171717]/55">Adresse · </span>{merchantDetails.address || "—"}</p>
                        <p><span className="text-[#171717]/55">Ville · </span>{merchantDetails.city || "—"}</p>
                      </div>
                    </div>
                    <div className="rounded-xl border border-[#171717]/10 p-4">
                      <h3 className="mb-3 text-sm font-bold text-[#171717]">Activité et fidélité</h3>
                      <div className="flex flex-col gap-2 text-sm">
                        <p className="flex items-center gap-2">
                          <CalendarDays className="h-4 w-4 text-[#5B3DF5]" />
                          Inscrit le {merchantDetails.created_at
                            ? new Date(merchantDetails.created_at).toLocaleDateString("fr-MA")
                            : "—"}
                        </p>
                        <p className="flex items-center gap-2">
                          <Activity className="h-4 w-4 text-[#5B3DF5]" />
                          Dernière activité {merchantDetails.last_activity_at
                            ? new Date(merchantDetails.last_activity_at).toLocaleString("fr-MA")
                            : "Aucune opération enregistrée"}
                        </p>
                        <p>
                          Programme · {merchantDetails.loyalty_program?.mode || "—"}
                          {merchantDetails.loyalty_program?.mode === "POINTS"
                            ? " · " + (merchantDetails.loyalty_program.points_per_dh ?? 10) + " points/DH"
                            : merchantDetails.loyalty_program?.mode === "TAMPONS"
                              ? " · " + (merchantDetails.loyalty_program.tampons_target ?? 8) + " tampons"
                              : ""}
                        </p>
                        <p><span className="text-[#171717]/55">Google Review · </span>{merchantDetails.google_review_url || "—"}</p>
                      </div>
                    </div>
                  </div>

                  <div className="grid gap-4 md:grid-cols-2">
                    <div className="rounded-xl border border-[#171717]/10 p-4">
                      <h3 className="mb-3 flex items-center gap-2 text-sm font-bold text-[#171717]">
                        <MapPin className="h-4 w-4" /> Stands attribués
                      </h3>
                      {merchantDetails.stands?.length ? (
                        <div className="flex flex-wrap gap-2">
                          {merchantDetails.stands.map((stand) => (
                            <Badge key={stand.id} variant={stand.status === "assigned" ? "green" : "neutral"}>
                              {stand.stand_code} · {stand.status}
                            </Badge>
                          ))}
                        </div>
                      ) : (
                        <p className="text-sm text-[#171717]/55">Aucun stand attribué.</p>
                      )}
                    </div>
                    <div className="rounded-xl border border-[#171717]/10 p-4">
                      <h3 className="mb-3 flex items-center gap-2 text-sm font-bold text-[#171717]">
                        <Clock className="h-4 w-4" /> Équipe caissiers
                      </h3>
                      {merchantDetails.staff?.length ? (
                        <div className="flex flex-col gap-2">
                          {merchantDetails.staff.map((staff) => (
                            <div key={staff.id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-[#F7F7FA] px-3 py-2">
                              <div>
                                <p className="text-sm font-semibold text-[#171717]">{staff.name}</p>
                                <p className="text-xs text-[#171717]/55">
                                  {staff.onboarding_pending
                                    ? "En attente d’activation"
                                    : staff.is_active
                                      ? "Compte actif"
                                      : "Compte désactivé"}
                                  {" · "}
                                  {staff.work_start_time && staff.work_end_time
                                    ? staff.work_start_time + "–" + staff.work_end_time
                                    : "Accès 24h/24"}
                                </p>
                              </div>
                              <Badge variant={staff.is_active ? "green" : "neutral"}>
                                {staff.is_active ? "Actif" : "Désactivé"}
                              </Badge>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <p className="text-sm text-[#171717]/55">Aucun caissier enregistré.</p>
                      )}
                    </div>
                  </div>
                </div>
              )}
            </Card>
          </section>
        </div>
      )}

      {pendingConfirmation && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-[#171717]/50 p-4">
          <div
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="confirmation-title"
            aria-describedby="confirmation-message"
            className="w-full max-w-md"
          >
            <Card className="p-6">
              <h2 id="confirmation-title" className="text-base font-bold text-[#171717]">
                {pendingConfirmation.title}
              </h2>
              <p id="confirmation-message" className="mt-2 text-sm text-[#171717]/70">
                {pendingConfirmation.message}
              </p>
              <div className="mt-5 flex justify-end gap-2">
                <Button variant="secondary" onClick={() => setPendingConfirmation(null)}>
                  Non
                </Button>
                <Button variant="primary" onClick={confirmPendingAction}>
                  {pendingConfirmation.confirmLabel}
                </Button>
              </div>
            </Card>
          </div>
        </div>
      )}
    </main>
  );
}
