"use client";

import { MapContainer, TileLayer, Circle, Tooltip } from "react-leaflet";
import "leaflet/dist/leaflet.css";

interface Incident {
  id: string;
  latitude: number | null;
  longitude: number | null;
  location?: string;
}

const getSeverity = (count: number) => {
  if (count >= 5) return "High Alert"; // 5 or more reports in the area
  if (count >= 3) return "Elevated";
  if (count >= 1) return "Low";
  return "None";
};

const getColor = (count: number) => {
  if (count >= 5) return "red";
  if (count >= 3) return "orange";
  if (count >= 1) return "yellow";
  return "green";
};

export default function CrimeMap({ incidents }: { incidents: Incident[] }) {
  const regionMap: Record<string, Incident[]> = {};

  incidents.forEach((inc) => {
    const key =
      inc.latitude && inc.longitude
        ? `${inc.latitude.toFixed(2)},${inc.longitude.toFixed(2)}`
        : "unknown";
    if (!regionMap[key]) regionMap[key] = [];
    regionMap[key].push(inc);
  });

  return (
    <MapContainer
      center={[29.359822, 79.548191]}
      zoom={12}
      style={{ height: "100%", width: "100%" }}
    >
      <TileLayer
        attribution='&copy; OpenStreetMap contributors'
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
      />
      {Object.entries(regionMap).map(([key, arr]) => {
        if (key === "unknown") return null;
        const [lat, lng] = key.split(",").map(Number);
        return (
          <Circle
            key={key}
            center={[lat, lng]}
            radius={800 + arr.length * 250}
            pathOptions={{
              color: getColor(arr.length),
              fillColor: getColor(arr.length),
              fillOpacity: 0.4,
            }}
          >
            <Tooltip direction="top" offset={[0, -10]}>
              {`${getSeverity(arr.length)} (${arr.length})`}
            </Tooltip>
          </Circle>
        );
      })}
    </MapContainer>
  );
}
