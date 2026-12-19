import { PageHeader, SimulatedTag } from "@/components/ui";
import { AssistantChat } from "@/components/assistant";
import { requireUser } from "@/lib/auth";

export const dynamic = "force-dynamic";

export default async function CitizenAssistantPage() {
  await requireUser(["citizen"]);
  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="AI assistant"
        title="Disaster safety assistant"
        description="Curated preparedness guidance in English and Tamil, grounded in the records you are authorised to see. Advisory only — never a substitute for official instructions."
        actions={<SimulatedTag>Curated knowledge base</SimulatedTag>}
      />
      <AssistantChat />
    </div>
  );
}
