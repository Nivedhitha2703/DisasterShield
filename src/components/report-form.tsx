"use client";

import { useEffect, useRef, useState } from "react";
import { useActionState } from "react";
import { Crosshair, Loader2, MapPin, Navigation, Siren } from "lucide-react";
import { createIncident, type ReportState } from "@/app/actions/incidents";
import { PhotoInput, SubmitButton } from "@/components/form";
import { ASSISTANCE_OPTIONS, CATEGORY_OPTIONS, DISTRICTS, SEVERITY_OPTIONS, cn } from "@/lib/utils";

const initial: ReportState = {};

function LocationPicker({
  lat,
  lng,
  onChange,
}: {
  lat: number;
  lng: number;
  onChange: (lat: number, lng: number) => void;
}) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<{ remove: () => void; setView: (center: [number, number], zoom: number) => void } | null>(null);
  const markerRef = useRef<{ setLatLng: (point: [number, number]) => void } | null>(null);
  const [locating, setLocating] = useState(false);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const leaflet = (await import("leaflet")).default;
      if (cancelled || !containerRef.current) return;
      const map = leaflet.map(containerRef.current, { scrollWheelZoom: true }).setView([lat, lng], 12);
      leaflet.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", { maxZoom: 19, attribution: "&copy; OpenStreetMap contributors" }).addTo(map);
      const marker = leaflet
        .marker([lat, lng], {
          draggable: true,
          icon: leaflet.divIcon({ className: "", html: '<div class="ds-marker" style="background:#E5484D">!</div>', iconSize: [26, 26], iconAnchor: [13, 13] }),
        })
        .addTo(map);
      marker.on("dragend", () => {
        const point = marker.getLatLng();
        onChange(Number(point.lat.toFixed(6)), Number(point.lng.toFixed(6)));
      });
      map.on("click", (event: { latlng: { lat: number; lng: number } }) => {
        marker.setLatLng([event.latlng.lat, event.latlng.lng]);
        onChange(Number(event.latlng.lat.toFixed(6)), Number(event.latlng.lng.toFixed(6)));
      });
      mapRef.current = map;
      markerRef.current = marker;
      setReady(true);
    })();
    return () => {
      cancelled = true;
      mapRef.current?.remove();
      mapRef.current = null;
      markerRef.current = null;
      setReady(false);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const locate = () => {
    if (!navigator.geolocation) return;
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (position) => {
        const { latitude, longitude } = position.coords;
        onChange(Number(latitude.toFixed(6)), Number(longitude.toFixed(6)));
        markerRef.current?.setLatLng([latitude, longitude]);
        mapRef.current?.setView([latitude, longitude], 13);
        setLocating(false);
      },
      () => setLocating(false),
      { enableHighAccuracy: true, timeout: 8000 },
    );
  };

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="flex items-center gap-1.5 text-[0.72rem] font-semibold text-slateblue">
          <MapPin className="h-3.5 w-3.5 text-critical" /> Pin the exact location on the map
        </p>
        <button type="button" onClick={locate} disabled={locating} className="btn btn-ghost !py-1 !text-[0.68rem]">
          {locating ? <Loader2 className="h-3 w-3 animate-spin" /> : <Crosshair className="h-3 w-3" />}
          Use my location
        </button>
      </div>
      <div className="relative overflow-hidden rounded-xl border border-line">
        <div ref={containerRef} className="h-60 w-full" aria-label="Pick the incident location" />
        {!ready ? <div className="absolute inset-0 grid place-items-center bg-canvas text-[0.7rem] font-medium text-slateblue/60">Loading map…</div> : null}
      </div>
      <div className="grid grid-cols-2 gap-2">
        <div className="rounded-lg border border-line bg-canvas/60 px-2.5 py-1.5">
          <p className="text-[0.58rem] font-semibold uppercase tracking-wider text-slateblue/50">Latitude</p>
          <p className="font-mono text-[0.72rem] text-navy">{lat.toFixed(6)}</p>
        </div>
        <div className="rounded-lg border border-line bg-canvas/60 px-2.5 py-1.5">
          <p className="text-[0.58rem] font-semibold uppercase tracking-wider text-slateblue/50">Longitude</p>
          <p className="font-mono text-[0.72rem] text-navy">{lng.toFixed(6)}</p>
        </div>
      </div>
      <p className="text-[0.62rem] leading-relaxed text-slateblue/55">
        Tap the map or drag the marker. Coordinates are stored with the incident so responders can navigate to the exact spot. Browser location is requested only when you press the button.
      </p>
    </div>
  );
}

export function ReportForm({
  defaultContactName,
  defaultContactPhone,
  defaultLocation,
}: {
  defaultContactName: string;
  defaultContactPhone: string;
  defaultLocation: string;
}) {
  const [state, action] = useActionState(createIncident, initial);
  const [lat, setLat] = useState(11.748);
  const [lng, setLng] = useState(79.7714);
  const errors = state.fieldErrors ?? {};

  return (
    <form action={action} className="space-y-5">
      {state.error ? (
        <div role="alert" className="rounded-lg border border-critical/25 bg-critical/5 px-3 py-2 text-[0.78rem] font-medium text-critical">
          {state.error}
        </div>
      ) : null}

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <label htmlFor="category" className="block text-xs font-semibold text-slateblue">
            Disaster category <span className="text-critical">*</span>
          </label>
          <select id="category" name="category" required defaultValue="" className={cn("field", errors.category && "field-error")}>
            <option value="" disabled>
              Select category
            </option>
            {CATEGORY_OPTIONS.map((category) => (
              <option key={category} value={category}>
                {category}
              </option>
            ))}
          </select>
          {errors.category ? <p className="text-[0.7rem] font-medium text-critical">{errors.category}</p> : null}
        </div>
        <div className="space-y-1.5">
          <label htmlFor="severity" className="block text-xs font-semibold text-slateblue">
            Severity assessment <span className="text-critical">*</span>
          </label>
          <select id="severity" name="severity" defaultValue="HIGH" className="field">
            {SEVERITY_OPTIONS.map((severity) => (
              <option key={severity} value={severity}>
                {severity}
              </option>
            ))}
          </select>
          <p className="text-[0.65rem] text-slateblue/55">Your assessment informs the suggested priority; a district authority approves the final priority.</p>
        </div>
      </div>

      <div className="space-y-1.5">
        <label htmlFor="description" className="block text-xs font-semibold text-slateblue">
          What is happening? <span className="text-critical">*</span>
        </label>
        <textarea
          id="description"
          name="description"
          required
          rows={4}
          placeholder="Describe the situation: water level, number of people trapped, injuries, access problems…"
          className={cn("field", errors.description && "field-error")}
        />
        {errors.description ? <p className="text-[0.7rem] font-medium text-critical">{errors.description}</p> : null}
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <label htmlFor="locationName" className="block text-xs font-semibold text-slateblue">
            Location description <span className="text-critical">*</span>
          </label>
          <input id="locationName" name="locationName" required defaultValue={defaultLocation} className={cn("field", errors.locationName && "field-error")} />
          {errors.locationName ? <p className="text-[0.7rem] font-medium text-critical">{errors.locationName}</p> : null}
        </div>
        <div className="space-y-1.5">
          <label htmlFor="district" className="block text-xs font-semibold text-slateblue">
            District
          </label>
          <select id="district" name="district" defaultValue="Cuddalore" className="field">
            {DISTRICTS.map((district) => (
              <option key={district} value={district}>
                {district}
              </option>
            ))}
          </select>
        </div>
        <div className="space-y-1.5">
          <label htmlFor="affectedPeople" className="block text-xs font-semibold text-slateblue">
            Number of affected people
          </label>
          <input id="affectedPeople" name="affectedPeople" type="number" min={0} max={100000} defaultValue={1} className={cn("field", errors.affectedPeople && "field-error")} />
          {errors.affectedPeople ? <p className="text-[0.7rem] font-medium text-critical">{errors.affectedPeople}</p> : null}
        </div>
        <div className="space-y-1.5">
          <label htmlFor="assistance" className="block text-xs font-semibold text-slateblue">
            Assistance required <span className="text-critical">*</span>
          </label>
          <select id="assistance" name="assistance" required defaultValue="Rescue" className={cn("field", errors.assistance && "field-error")}>
            {ASSISTANCE_OPTIONS.map((option) => (
              <option key={option} value={option}>
                {option}
              </option>
            ))}
          </select>
        </div>
        <div className="space-y-1.5">
          <label htmlFor="vulnerability" className="block text-xs font-semibold text-slateblue">
            Vulnerability indicators (optional)
          </label>
          <select id="vulnerability" name="vulnerability" defaultValue="" className="field">
            <option value="">None reported</option>
            <option value="children present">Children present</option>
            <option value="elderly or disabled residents">Elderly or disabled residents</option>
            <option value="pregnant women">Pregnant women</option>
            <option value="injured persons">Injured persons</option>
            <option value="medical dependency">Medical dependency (oxygen, dialysis)</option>
          </select>
        </div>
        <div className="space-y-1.5">
          <label htmlFor="contactName" className="block text-xs font-semibold text-slateblue">
            Contact person
          </label>
          <input id="contactName" name="contactName" defaultValue={defaultContactName} className="field" />
        </div>
        <div className="space-y-1.5">
          <label htmlFor="contactPhone" className="block text-xs font-semibold text-slateblue">
            Contact number
          </label>
          <input id="contactPhone" name="contactPhone" defaultValue={defaultContactPhone} inputMode="numeric" className="field" />
        </div>
      </div>

      <LocationPicker lat={lat} lng={lng} onChange={(nextLat, nextLng) => { setLat(nextLat); setLng(nextLng); }} />
      <input type="hidden" name="latitude" value={lat} />
      <input type="hidden" name="longitude" value={lng} />

      <div className="rounded-xl border border-line bg-canvas/60 p-4">
        <PhotoInput name="photoData" />
        {errors.photoData ? <p className="mt-1 text-[0.7rem] font-medium text-critical">{errors.photoData}</p> : null}
      </div>

      <div className="rounded-xl border border-critical/20 bg-critical/5 p-3 text-[0.72rem] leading-relaxed text-critical">
        <p className="flex items-center gap-1.5 font-semibold">
          <Siren className="h-3.5 w-3.5" /> Life-threatening emergency?
        </p>
        Call <strong>112</strong> (all emergencies) or <strong>1078</strong> (district control room) immediately. Submitting this report does not replace an emergency call.
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <SubmitButton pendingLabel="Submitting report…" className="btn btn-emergency !px-5 !py-2.5">
          Submit emergency report
        </SubmitButton>
        <p className="text-[0.68rem] text-slateblue/60">A unique incident ID is generated on submission and shared with every portal.</p>
      </div>
    </form>
  );
}
