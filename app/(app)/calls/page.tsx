import { getCallFeed } from "@/lib/queries";
import { requireCaregiver } from "@/lib/session";
import { CallsView } from "@/components/calls-view";

export const dynamic = "force-dynamic";

export default async function CallsPage() {
  const caregiver = await requireCaregiver();
  const calls = await getCallFeed(caregiver.id);
  return <CallsView calls={calls} />;
}
