import { getAlerts } from "@/lib/queries";
import { requireCaregiver } from "@/lib/session";
import { AlertsView } from "@/components/alerts-view";

export const dynamic = "force-dynamic";

export default async function AlertsPage() {
  const caregiver = await requireCaregiver();
  const alerts = await getAlerts(caregiver.id);
  return <AlertsView initialAlerts={alerts} />;
}
