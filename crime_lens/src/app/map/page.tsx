"use client";
// @ts-nocheck
import dynamic from "next/dynamic";
import React, { useEffect, useState } from "react";

interface Incident {
  id: string;
  latitude: number | null;
  longitude: number | null;
  location?: string;
}

// Specific-type filter options (derived from backend categories)
const SPECIFIC_TYPES = [
  "ALL",
  "report crime",
  "Fire Outbreak",
  "Medical Emergency",
  "Natural Disaster",
  "Violence",
  "locality issue",
  "Other",
] as const;

type SpecificFilter = typeof SPECIFIC_TYPES[number];


const CrimeMap = dynamic(() => import("../../../components/map/CrimeMap"), { ssr: false });

// Utility to force map remount when incidents update to avoid leaflet reuse error
const useMapKey = (deps: any[]) => deps.join("-");

export default function MapPage() {
  const [incidents, setIncidents] = useState<Incident[]>([]);
  const [loading, setLoading] = useState(true);
  const [specificType, setSpecificType] = useState<SpecificFilter>("ALL");

  useEffect(() => {
    const fetchIncidents = async () => {
      setLoading(true);
      try {
        const params = new URLSearchParams();
        // Public, read‑only access to reports for the hotspot map
        params.append("public", "true");
        if (specificType !== "ALL") params.append("specificType", specificType);
        const query = params.toString() ? `?${params.toString()}` : "";

        const res = await fetch(`/api/reports${query}`, {
          headers: { "Content-Type": "application/json" },
          cache: "no-store",
        });
        const data = await res.json();
        if (Array.isArray(data)) {
          setIncidents(data.filter((d: any) => d.latitude && d.longitude));
        } else {
          setIncidents([]);
        }
      } catch (e) {
        setIncidents([]);
      } finally {
        setLoading(false);
      }
    };
    fetchIncidents();
  }, [specificType]);

  return (
    <div className="relative min-h-screen bg-background selection:bg-primary/10 overflow-hidden text-foreground">
      <div className="fixed inset-0 -z-10 min-h-screen">
        <div className="absolute inset-0 h-full bg-[radial-gradient(900px_500px_at_20%_10%,rgba(99,102,241,0.10),transparent_60%)]" />
        <div className="absolute inset-0 h-full bg-[radial-gradient(700px_400px_at_80%_20%,rgba(56,189,248,0.08),transparent_65%)]" />
      </div>
      <main className="relative px-6">
        <div className="mx-auto max-w-3xl ">
          <div className="flex flex-col items-center text-center">

            <h1 className="mt-8 bg-gradient-to-b from-foreground to-foreground/70 bg-clip-text text-5xl font-bold tracking-tight text-transparent ">
              Crime Hotspot Map
            </h1>
            <p className="mt-6 max-w-2xl text-lg leading-relaxed text-muted-foreground">
              Explore incident-prone areas. Higher incident regions are
              highlighted, but specific details are private.
            </p>

            {/* Specific-type Filter */}
            <div className="mt-8 flex flex-wrap gap-4 justify-center">
              <select
                value={specificType}
                onChange={(e) => setSpecificType(e.target.value as SpecificFilter)}
                className="bg-neutral-900 border border-neutral-800 text-neutral-300 rounded-lg px-4 py-2 focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500/20"
              >
                {SPECIFIC_TYPES.map((type) => (
                  <option key={type} value={type}>
                    {type === "ALL" ? "All Categories" : type}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div className="mt-16 rounded-2xl overflow-hidden border border-border shadow-xl">
            {/* Map Section */}
            <div className="h-[500px] w-full">
              {loading ? (
                <span className="text-muted-foreground">Loading Map...</span>
              ) : (
                <div className="w-full h-96 rounded-xl overflow-hidden">
                  <CrimeMap
                    key={useMapKey([specificType, incidents.length])}
                    incidents={incidents}
                  />
                </div>
              )}
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
