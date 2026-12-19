"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { MapPin, Tent, Users, Radar, Layers } from "lucide-react";
import { cn } from "@/lib/utils";

export type MapMarker = {
  id: string;
  kind: "incident" | "shelter" | "team" | "risk";
  lat: number;
  lng: number;
  label: string;
  sub?: string;
  tone?: string;
  href?: string;
  severity?: string;
};

const KIND_META = {
  incident: { label: "Verified incidents", color: "#E5484D", icon: MapPin },
  shelter: { label: "Shelters", color: "#16A394", icon: Tent },
  team: { label: "Rescue teams", color: "#263B59", icon: Users },
  risk: { label: "Risk assessments", color: "#FF8A34", icon: Radar },
} as const;

export function DisasterMap({
  markers,
  center = [11.748, 79.7714],
  zoom = 10,
  height = 420,
  initialKinds = ["incident", "shelter", "team", "risk"],
}: {
  markers: MapMarker[];
  center?: [number, number];
  zoom?: number;
  height?: number;
  initialKinds?: ("incident" | "shelter" | "team" | "risk")[];
}) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<{ remove: () => void } | null>(null);
  const [active, setActive] = useState<string[]>(initialKinds);
  const [ready, setReady] = useState(false);

  const visible = useMemo(() => markers.filter((marker) => active.includes(marker.kind)), [markers, active]);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const leaflet = (await import("leaflet")).default;
      if (cancelled || !containerRef.current) return;
      const map = leaflet.map(containerRef.current, { scrollWheelZoom: false, zoomControl: true }).setView(center, zoom);
      leaflet
        .tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
          maxZoom: 19,
          attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
        })
        .addTo(map);
      mapRef.current = map;
      setReady(true);
    })();
    return () => {
      cancelled = true;
      mapRef.current?.remove();
      mapRef.current = null;
      setReady(false);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!ready || !mapRef.current) return;
    let cancelled = false;
    (async () => {
      const leaflet = (await import("leaflet")).default;
      if (cancelled || !mapRef.current) return;
      const map = mapRef.current as ReturnType<typeof leaflet.map>;
      map.eachLayer((layer: unknown) => {
        const candidate = layer as { _url?: string };
        if (!candidate._url) map.removeLayer(layer as never);
      });
      for (const marker of visible) {
        const meta = KIND_META[marker.kind];
        const badge = leaflet
          .divIcon({
            className: "",
            html: `<div class="ds-marker" style="background:${marker.tone ?? meta.color}">${marker.kind === "incident" ? "!" : marker.kind === "shelter" ? "S" : marker.kind === "team" ? "T" : "R"}</div>`,
            iconSize: [26, 26],
            iconAnchor: [13, 13],
          })
          .toString();
        const point = leaflet
          .marker([marker.lat, marker.lng], { icon: leaflet.divIcon({ className: "", html: badge, iconSize: [26, 26], iconAnchor: [13, 13] }) })
          .bindPopup(
            `<div style="font-family:Inter,system-ui,sans-serif;min-width:170px">
              <p style="font-weight:600;color:#101D35;font-size:12px;margin:0">${escapeHtml(marker.label)}</p>
              ${marker.sub ? `<p style="color:#5b6b82;font-size:11px;margin:3px 0 0">${escapeHtml(marker.sub)}</p>` : ""}
              ${marker.href ? `<a href="${marker.href}" style="display:inline-block;margin-top:6px;color:#16A394;font-size:11px;font-weight:600">Open record →</a>` : ""}
            </div>`,
          );
        point.addTo(map);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [visible, ready]);

  const toggle = (kind: string) => {
    setActive((current) => (current.includes(kind) ? current.filter((k) => k !== kind) : [...current, kind]));
  };

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center gap-1.5">
        <span className="inline-flex items-center gap-1 text-[0.62rem] font-semibold uppercase tracking-wider text-slateblue/60">
          <Layers className="h-3 w-3" /> Layers
        </span>
        {(Object.keys(KIND_META) as (keyof typeof KIND_META)[]).map((kind) => {
          const meta = KIND_META[kind];
          const isActive = active.includes(kind);
          return (
            <button
              key={kind}
              type="button"
              onClick={() => toggle(kind)}
              aria-pressed={isActive}
              className={cn(
                "inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 text-[0.65rem] font-medium transition",
                isActive ? "border-slateblue/20 bg-white text-navy shadow-sm" : "border-line bg-canvas text-slateblue/50",
              )}
            >
              <span className="h-2 w-2 rounded-full" style={{ background: isActive ? meta.color : "#c3ccda" }} />
              {meta.label}
              <span className="text-[0.58rem] text-slateblue/45">{markers.filter((m) => m.kind === kind).length}</span>
            </button>
          );
        })}
      </div>
      <div className="relative overflow-hidden rounded-xl border border-line">
        <div ref={containerRef} style={{ height }} className="w-full" aria-label="Interactive disaster operations map" />
        {!ready ? (
          <div className="absolute inset-0 grid place-items-center bg-canvas">
            <div className="flex items-center gap-2 text-xs font-medium text-slateblue/60">
              <span className="skeleton h-3 w-3 rounded-full" /> Loading map tiles…
            </div>
          </div>
        ) : null}
      </div>
      <p className="text-[0.62rem] text-slateblue/50">
        Base map © OpenStreetMap contributors. Positions shown are registered incident, shelter and team base locations — not live GPS tracking.
      </p>
    </div>
  );
}

function escapeHtml(value: string) {
  return value.replace(/[&<>"']/g, (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[char] ?? char);
}
