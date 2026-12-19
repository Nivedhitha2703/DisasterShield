"use client";

import { useActionState, useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import { requestResources, type RequestState } from "@/app/actions/official";
import { SubmitButton } from "@/components/form";

type ResourceOption = { id: number; name: string; unit: string; quantity: number; allocated: number };
type Line = { resourceId: number; quantity: number };

const initial: RequestState = {};

export function ResourceRequestForm({
  resources,
  incidents,
}: {
  resources: ResourceOption[];
  incidents: { id: number; incidentId: string; locationName: string }[];
}) {
  const [state, action] = useActionState(requestResources, initial);
  const [lines, setLines] = useState<Line[]>([{ resourceId: resources[0]?.id ?? 0, quantity: 10 }]);

  const available = (resourceId: number) => {
    const resource = resources.find((item) => item.id === resourceId);
    return resource ? resource.quantity - resource.allocated : 0;
  };

  return (
    <form action={action} className="space-y-3">
      {state.error ? (
        <div role="alert" className="rounded-lg border border-critical/25 bg-critical/5 px-3 py-2 text-[0.74rem] font-medium text-critical">
          {state.error}
        </div>
      ) : null}
      {state.success ? (
        <div className="rounded-lg border border-teal/25 bg-teal/5 px-3 py-2 text-[0.74rem] font-medium text-teal">{state.success}</div>
      ) : null}

      <div className="space-y-1.5">
        <label htmlFor="incidentId" className="block text-xs font-semibold text-slateblue">
          Supporting incident
        </label>
        <select id="incidentId" name="incidentId" required className="field" defaultValue={incidents[0]?.id ?? ""}>
          {incidents.length === 0 ? <option value="">No assigned incidents</option> : null}
          {incidents.map((incident) => (
            <option key={incident.id} value={incident.id}>
              {incident.incidentId} · {incident.locationName}
            </option>
          ))}
        </select>
      </div>

      <div className="space-y-2">
        {lines.map((line, index) => (
          <div key={index} className="flex flex-wrap items-end gap-2 rounded-lg border border-line bg-canvas/40 p-2">
            <div className="min-w-[160px] flex-1 space-y-1">
              <label className="block text-[0.65rem] font-semibold uppercase tracking-wider text-slateblue/60">Resource</label>
              <select
                value={line.resourceId}
                onChange={(event) => setLines((current) => current.map((item, i) => (i === index ? { ...item, resourceId: Number(event.target.value) } : item)))}
                className="field !py-1.5 !text-xs"
              >
                {resources.map((resource) => (
                  <option key={resource.id} value={resource.id}>
                    {resource.name} ({resource.quantity - resource.allocated} {resource.unit} available)
                  </option>
                ))}
              </select>
            </div>
            <div className="w-24 space-y-1">
              <label className="block text-[0.65rem] font-semibold uppercase tracking-wider text-slateblue/60">Qty</label>
              <input
                type="number"
                min={1}
                value={line.quantity}
                onChange={(event) => setLines((current) => current.map((item, i) => (i === index ? { ...item, quantity: Number(event.target.value) } : item)))}
                className="field !py-1.5 !text-xs"
              />
            </div>
            <button
              type="button"
              onClick={() => setLines((current) => current.filter((_, i) => i !== index))}
              className="grid h-8 w-8 place-items-center rounded-md border border-line bg-white text-critical hover:bg-critical/5"
              aria-label="Remove resource line"
            >
              <Trash2 className="h-3.5 w-3.5" />
            </button>
            <p className="w-full text-[0.62rem] text-slateblue/50">
              Available now: {available(line.resourceId)} · requests above stock are rejected by the server
            </p>
          </div>
        ))}
      </div>

      <button
        type="button"
        onClick={() => setLines((current) => [...current, { resourceId: resources[0]?.id ?? 0, quantity: 10 }])}
        className="btn btn-ghost !py-1.5 !text-[0.7rem]"
      >
        <Plus className="h-3 w-3" /> Add resource
      </button>

      <div className="space-y-1.5">
        <label htmlFor="note" className="block text-xs font-semibold text-slateblue">
          Operational justification
        </label>
        <textarea id="note" name="note" rows={2} placeholder="Why these supplies are needed on the ground…" className="field !text-xs" />
      </div>

      <input type="hidden" name="items" value={JSON.stringify(lines)} />
      <SubmitButton pendingLabel="Submitting request…" className="btn btn-primary w-full !py-2 !text-xs">
        Submit request to authority
      </SubmitButton>
    </form>
  );
}
