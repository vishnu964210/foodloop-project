import { useState } from "react";
import { MapContainer, TileLayer, Marker, Popup, Circle, useMapEvents } from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { MapPin, WifiOff } from "lucide-react";
import { Link } from "react-router-dom";
import { formatQty, unitLabel } from "../utils/formatters";

// Fix Vite default marker icon bundling
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png",
  iconUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png",
  shadowUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png",
});

const greenIcon = new L.Icon({
  iconUrl: "https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-green.png",
  shadowUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png",
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [1, -34],
  shadowSize: [41, 41],
});

function LocationClickHandler({ onPick }) {
  useMapEvents({
    click(e) {
      if (onPick) onPick(e.latlng.lat, e.latlng.lng);
    },
  });
  return null;
}

export default function DonationMap({
  center = [12.9716, 77.5946],
  zoom = 12,
  donations = [],
  radiusKm = null,
  height = "380px",
  selectable = false,
  selectedPos = null,
  onSelectLocation = null,
  showCenterMarker = false,
  centerLabel = "Your Location",
}) {
  const [tileError, setTileError] = useState(false);

  const safeCenter = [
    Number.isFinite(Number(center[0])) ? Number(center[0]) : 12.9716,
    Number.isFinite(Number(center[1])) ? Number(center[1]) : 77.5946,
  ];

  return (
    <div className="relative overflow-hidden rounded-2xl border border-slate-200 bg-slate-100" style={{ height }}>
      {tileError && (
        <div className="absolute right-3 top-3 z-[400] flex items-center gap-2 rounded-xl border border-amber-200 bg-amber-50/95 px-3 py-1.5 text-xs font-medium text-amber-800 shadow-sm">
          <WifiOff className="h-3.5 w-3.5" />
          Map tiles unavailable offline — coordinates & list remain active
        </div>
      )}

      <MapContainer
        key={`${safeCenter[0].toFixed(3)}-${safeCenter[1].toFixed(3)}-${zoom}`}
        center={safeCenter}
        zoom={zoom}
        style={{ height: "100%", width: "100%" }}
        scrollWheelZoom={true}
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          eventHandlers={{
            tileerror: () => setTileError(true),
          }}
        />

        {selectable && <LocationClickHandler onPick={onSelectLocation} />}

        {radiusKm && (
          <Circle
            center={safeCenter}
            radius={radiusKm * 1000}
            pathOptions={{ color: "#059669", fillColor: "#10b981", fillOpacity: 0.08, weight: 2 }}
          />
        )}

        {showCenterMarker && (
          <Marker position={safeCenter}>
            <Popup>
              <div className="text-xs font-semibold text-slate-800">{centerLabel}</div>
            </Popup>
          </Marker>
        )}

        {selectable && selectedPos && (
          <Marker position={[Number(selectedPos.lat), Number(selectedPos.lng)]} icon={greenIcon}>
            <Popup>Selected pickup / organization location</Popup>
          </Marker>
        )}

        {donations.map((d) => (
          <Marker
            key={d.id}
            position={[Number(d.latitude), Number(d.longitude)]}
            icon={greenIcon}
          >
            <Popup>
              <div className="min-w-[180px] space-y-1.5 p-0.5">
                <p className="text-sm font-bold text-slate-900">{d.food_name}</p>
                <p className="text-xs text-slate-600">{d.restaurant_name}</p>
                <p className="text-xs font-medium text-brand-700">
                  {formatQty(d.available_quantity)} {unitLabel(d.unit)} available
                  {d.distance_km != null ? ` • ${d.distance_km} km away` : ""}
                </p>
                <div className="flex items-center gap-1 text-[11px] text-slate-500">
                  <MapPin className="h-3 w-3 shrink-0" />
                  <span className="truncate">{d.pickup_address}</span>
                </div>
                <Link
                  to={`/ngo/donations/${d.id}`}
                  className="mt-1 inline-block text-xs font-semibold text-brand-600 hover:underline"
                >
                  View Details & Request →
                </Link>
              </div>
            </Popup>
          </Marker>
        ))}
      </MapContainer>
    </div>
  );
}
