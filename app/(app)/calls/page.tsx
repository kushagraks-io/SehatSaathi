import { getCallFeed } from "@/lib/queries";
import { CallsView } from "@/components/calls-view";

export const dynamic = "force-dynamic";

export default async function CallsPage() {
  const calls = await getCallFeed();
  return <CallsView calls={calls} />;
}
