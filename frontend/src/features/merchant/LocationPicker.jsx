import { useEffect, useRef, useState } from "react";
import L from "leaflet";
import {
  MapContainer,
  Marker,
  TileLayer,
  useMap,
  useMapEvents,
} from "react-leaflet";
import markerIconUrl from "leaflet/dist/images/marker-icon.png";
import markerIconRetinaUrl from "leaflet/dist/images/marker-icon-2x.png";
import markerShadowUrl from "leaflet/dist/images/marker-shadow.png";
import "leaflet/dist/leaflet.css";
import { Button } from "../../components/ui/Button";
import { Input } from "../../components/ui/Input";
import { api } from "../../lib/api";

const MOROCCO_CENTER = [31.7917, -7.0926];
const TILE_URL =
  import.meta.env.VITE_MAP_TILE_URL || "https://tile.openstreetmap.org/{z}/{x}/{y}.png";
const TILE_ATTRIBUTION =
  import.meta.env.VITE_MAP_ATTRIBUTION ||
  '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap contributors</a>';

const shopMarkerIcon = L.icon({
  iconUrl: markerIconUrl,
  iconRetinaUrl: markerIconRetinaUrl,
  shadowUrl: markerShadowUrl,
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [1, -34],
  shadowSize: [41, 41],
});

function MapViewport({ center, zoom }) {
  const map = useMap();

  useEffect(() => {
    map.setView(center, zoom);
  }, [map, center[0], center[1], zoom]);

  return null;
}

function MapClickHandler({ onSelect }) {
  useMapEvents({
    click(event) {
      onSelect(event.latlng);
    },
  });

  return null;
}

export function LocationPicker({ value, onChange }) {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState([]);
  const [searching, setSearching] = useState(false);
  const [searchError, setSearchError] = useState("");
  const lastSearchAt = useRef(0);

  const latitude = value.latitude === "" || value.latitude == null ? null : Number(value.latitude);
  const longitude = value.longitude === "" || value.longitude == null ? null : Number(value.longitude);
  const hasLocation = Number.isFinite(latitude) && Number.isFinite(longitude);
  const center = hasLocation ? [latitude, longitude] : MOROCCO_CENTER;
  const zoom = hasLocation ? 16 : 6;

  function updateCoordinates(point) {
    onChange({
      latitude: Number(Number(point.lat).toFixed(7)),
      longitude: Number(Number(point.lng).toFixed(7)),
    });
  }

  async function handleSearch(e) {
    e?.preventDefault();
    setSearchError("");
    setResults([]);

    const cleanQuery = query.trim();
    if (cleanQuery.length < 3) {
      setSearchError("Saisissez au moins 3 caractères pour rechercher.");
      return;
    }

    const now = Date.now();
    if (now - lastSearchAt.current < 1000) {
      setSearchError("Veuillez patienter une seconde avant une nouvelle recherche.");
      return;
    }
    lastSearchAt.current = now;
    setSearching(true);

    try {
      const res = await api.get("/merchant/notifications/location-search", {
        params: { q: cleanQuery },
      });
      const places = res.data.data || [];
      setResults(places);
      if (places.length === 0) {
        setSearchError("Aucun résultat au Maroc. Essayez une adresse ou une ville, ou cliquez directement sur la carte pour placer le repère.");
      }
    } catch (err) {
      setSearchError(
        err.response?.data?.message || "La recherche de lieu est indisponible pour le moment."
      );
    } finally {
      setSearching(false);
    }
  }

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-col gap-2 sm:flex-row">
        <div className="flex-1">
          <Input
            label="Chercher le magasin sur la carte"
            placeholder="Nom du magasin, adresse ou ville"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") handleSearch(e);
            }}
          />
        </div>
        <Button
          type="button"
          variant="outline"
          loading={searching}
          onClick={handleSearch}
          className="self-end sm:mb-0.5"
        >
          Rechercher
        </Button>
      </div>

      {searchError && (
        <p className="rounded-lg bg-[#F7F7FA] px-3 py-2 text-sm text-[#171717]/75">
          {searchError}
        </p>
      )}

      {results.length > 0 && (
        <div className="max-h-48 overflow-y-auto rounded-xl border border-[#171717]/10 bg-white">
          {results.map((place, index) => (
            <button
              type="button"
              key={place.latitude + "-" + place.longitude + "-" + index}
              onClick={() => {
                onChange({
                  latitude: place.latitude,
                  longitude: place.longitude,
                });
                setQuery(place.display_name);
                setResults([]);
                setSearchError("");
              }}
              className="block w-full cursor-pointer border-b border-[#171717]/5 px-3 py-2.5 text-left text-sm text-[#171717] last:border-b-0 hover:bg-[#F7F7FA]"
            >
              {place.display_name}
            </button>
          ))}
        </div>
      )}

      <p className="text-xs text-[#171717]/60">
        Choisissez un résultat ou cliquez sur la carte pour placer le marqueur. Vous pouvez aussi le déplacer.
      </p>

      <MapContainer
        center={center}
        zoom={zoom}
        scrollWheelZoom
        className="h-[360px] w-full rounded-xl border border-[#171717]/10"
      >
        <TileLayer url={TILE_URL} attribution={TILE_ATTRIBUTION} />
        <MapViewport center={center} zoom={zoom} />
        <MapClickHandler onSelect={updateCoordinates} />
        {hasLocation && (
          <Marker
            position={center}
            icon={shopMarkerIcon}
            draggable
            eventHandlers={{
              dragend(event) {
                updateCoordinates(event.target.getLatLng());
              },
            }}
          />
        )}
      </MapContainer>
    </div>
  );
}
