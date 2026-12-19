"use client";

import { useActionState, useState } from "react";
import { Radar, Plus, BellRing, Boxes } from "lucide-react";
import { addResource, publishAlert, runRiskAssessment, type AuthorityState } from "@/app/actions/authority";
import { SubmitButton } from "@/components/form";
import { DISTRICTS } from "@/lib/utils";

const initial: AuthorityState = {};

function Feedback({ state }: { state: AuthorityState }) {
  if (state.error) {
    return (
      <div role="alert" className="rounded-lg border border-critical/25 bg-critical/5 px-3 py-2 text-[0.74rem] font-medium text-critical">
        {state.error}
      </div>
    );
  }
  if (state.success) {
    return <div className="rounded-lg border border-teal/25 bg-teal/5 px-3 py-2 text-[0.74rem] font-medium text-teal">{state.success}</div>;
  }
  return null;
}

type FieldDef = { name: string; label: string; defaultValue: number; step?: number };

const FLOOD_FIELDS: FieldDef[] = [
  { name: "rainfallMm", label: "24-hour rainfall (mm)", defaultValue: 186 },
  { name: "riverLevelM", label: "River level above danger mark (m)", defaultValue: 2.1, step: 0.1 },
  { name: "elevationM", label: "Ground elevation (m)", defaultValue: 4, step: 0.5 },
  { name: "distanceToRiverKm", label: "Distance to river/drain (km)", defaultValue: 0.4, step: 0.1 },
  { name: "populationDensity", label: "Population density (per sq km)", defaultValue: 6800 },
];

const LANDSLIDE_FIELDS: FieldDef[] = [
  { name: "rainfallMm", label: "24-hour rainfall (mm)", defaultValue: 128 },
  { name: "slopeDeg", label: "Slope gradient (degrees)", defaultValue: 42 },
  { name: "soilSaturation", label: "Soil saturation (%)", defaultValue: 78 },
  { name: "vegetationLossPct", label: "Vegetation loss on slope (%)", defaultValue: 22 },
];

const CYCLONE_FIELDS: FieldDef[] = [
  { name: "windSpeedKph", label: "Sustained wind speed (km/h)", defaultValue: 72 },
  { name: "distanceToCoastKm", label: "Distance to coastline (km)", defaultValue: 1.2, step: 0.1 },
  { name: "stormSurgeM", label: "Forecast storm surge (m)", defaultValue: 0.6, step: 0.1 },
  { name: "shelterReadinessPct", label: "Shelter readiness (%)", defaultValue: 80 },
];

export function RiskAssessmentForm() {
  const [state, action] = useActionState(runRiskAssessment, initial);
  const [hazard, setHazard] = useState("Flood");
  const fields = hazard === "Landslide" ? LANDSLIDE_FIELDS : hazard === "Cyclone" ? CYCLONE_FIELDS : FLOOD_FIELDS;

  return (
    <form action={action} className="space-y-3">
      <Feedback state={state} />
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="space-y-1.5">
          <label htmlFor="hazard" className="block text-xs font-semibold text-slateblue">
            Hazard
          </label>
          <select id="hazard" name="hazard" value={hazard} onChange={(event) => setHazard(event.target.value)} className="field">
            <option value="Flood">Flood</option>
            <option value="Landslide">Landslide</option>
            <option value="Cyclone">Cyclone</option>
          </select>
        </div>
        <div className="space-y-1.5">
          <label htmlFor="risk-district" className="block text-xs font-semibold text-slateblue">
            District
          </label>
          <select id="risk-district" name="district" className="field" defaultValue="Cuddalore">
            {DISTRICTS.map((district) => (
              <option key={district} value={district}>
                {district}
              </option>
            ))}
          </select>
        </div>
        <div className="space-y-1.5 sm:col-span-2">
          <label htmlFor="risk-location" className="block text-xs font-semibold text-slateblue">
            Assessment location
          </label>
          <input id="risk-location" name="location" required placeholder="Annamalai Nagar & Pennaiyar basin low-lying wards" className="field" />
        </div>
        <div className="space-y-1.5">
          <label htmlFor="risk-lat" className="block text-xs font-semibold text-slateblue">
            Latitude
          </label>
          <input id="risk-lat" name="latitude" type="number" step="0.0001" defaultValue={11.748} className="field" />
        </div>
        <div className="space-y-1.5">
          <label htmlFor="risk-lng" className="block text-xs font-semibold text-slateblue">
            Longitude
          </label>
          <input id="risk-lng" name="longitude" type="number" step="0.0001" defaultValue={79.7714} className="field" />
        </div>
        {fields.map((field) => (
          <div key={field.name} className="space-y-1.5">
            <label htmlFor={field.name} className="block text-xs font-semibold text-slateblue">
              {field.label}
            </label>
            <input id={field.name} name={field.name} type="number" step={field.step ?? 1} defaultValue={field.defaultValue} className="field" />
          </div>
        ))}
      </div>
      <p className="rounded-lg border border-dashed border-slateblue/25 bg-canvas/60 px-3 py-2 text-[0.68rem] leading-relaxed text-slateblue/65">
        Rule-based screening using documented thresholds. Results are advisory and are never presented as official warnings.
      </p>
      <SubmitButton pendingLabel="Running screening model…" className="btn btn-primary w-full !py-2 !text-xs">
        <Radar className="h-3.5 w-3.5" /> Run {hazard.toLowerCase()} screening
      </SubmitButton>
    </form>
  );
}

export function AlertForm() {
  const [state, action] = useActionState(publishAlert, initial);
  return (
    <form action={action} className="space-y-3">
      <Feedback state={state} />
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="space-y-1.5">
          <label htmlFor="alert-title" className="block text-xs font-semibold text-slateblue">
            Headline
          </label>
          <input id="alert-title" name="title" required placeholder="Heavy Rainfall Alert — Cuddalore" className="field" />
        </div>
        <div className="space-y-1.5">
          <label htmlFor="alert-severity" className="block text-xs font-semibold text-slateblue">
            Severity
          </label>
          <select id="alert-severity" name="severity" className="field" defaultValue="WATCH">
            <option value="ADVISORY">Advisory</option>
            <option value="WATCH">Watch</option>
            <option value="WARNING">Warning</option>
            <option value="EMERGENCY">Emergency</option>
          </select>
        </div>
        <div className="space-y-1.5">
          <label htmlFor="alert-category" className="block text-xs font-semibold text-slateblue">
            Category
          </label>
          <input id="alert-category" name="category" defaultValue="Weather" className="field" />
        </div>
        <div className="space-y-1.5">
          <label htmlFor="alert-district" className="block text-xs font-semibold text-slateblue">
            District
          </label>
          <select id="alert-district" name="district" className="field" defaultValue="Cuddalore">
            {DISTRICTS.map((district) => (
              <option key={district} value={district}>
                {district}
              </option>
            ))}
          </select>
        </div>
        <div className="space-y-1.5 sm:col-span-2">
          <label htmlFor="alert-summary" className="block text-xs font-semibold text-slateblue">
            Public guidance
          </label>
          <textarea id="alert-summary" name="summary" required rows={3} placeholder="What should the public do? Be specific and actionable." className="field" />
        </div>
      </div>
      <SubmitButton pendingLabel="Publishing…" className="btn btn-primary w-full !py-2 !text-xs">
        <BellRing className="h-3.5 w-3.5" /> Publish to all citizens and officials
      </SubmitButton>
    </form>
  );
}

export function AddResourceForm() {
  const [state, action] = useActionState(addResource, initial);
  return (
    <form action={action} className="space-y-3">
      <Feedback state={state} />
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="space-y-1.5">
          <label htmlFor="resource-name" className="block text-xs font-semibold text-slateblue">
            Resource name
          </label>
          <input id="resource-name" name="name" required placeholder="Drinking water" className="field" />
        </div>
        <div className="space-y-1.5">
          <label htmlFor="resource-category" className="block text-xs font-semibold text-slateblue">
            Category
          </label>
          <select id="resource-category" name="category" className="field" defaultValue="Water">
            {["Water", "Food", "Medical", "Equipment", "Shelter"].map((category) => (
              <option key={category} value={category}>
                {category}
              </option>
            ))}
          </select>
        </div>
        <div className="space-y-1.5">
          <label htmlFor="resource-unit" className="block text-xs font-semibold text-slateblue">
            Unit
          </label>
          <input id="resource-unit" name="unit" defaultValue="units" className="field" />
        </div>
        <div className="space-y-1.5">
          <label htmlFor="resource-quantity" className="block text-xs font-semibold text-slateblue">
            Opening stock
          </label>
          <input id="resource-quantity" name="quantity" type="number" min={0} defaultValue={100} className="field" />
        </div>
        <div className="space-y-1.5 sm:col-span-2">
          <label htmlFor="resource-location" className="block text-xs font-semibold text-slateblue">
            Storage location
          </label>
          <input id="resource-location" name="location" required placeholder="DDMA central godown, Cuddalore" className="field" />
        </div>
      </div>
      <SubmitButton pendingLabel="Adding…" className="btn btn-ghost w-full !py-2 !text-xs">
        <Plus className="h-3.5 w-3.5" /> Add to inventory
      </SubmitButton>
    </form>
  );
}

export function CreateTeamForm() {
  return (
    <form action="/authority/teams" method="post" className="hidden" aria-hidden>
      <Boxes />
    </form>
  );
}
