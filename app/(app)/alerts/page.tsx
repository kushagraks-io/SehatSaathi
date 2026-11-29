import { getAlerts } from "@/lib/queries";
import { AlertsView } from "@/components/alerts-view";

export const dynamic = "force-dynamic";

export default async function AlertsPage() {
  const alerts = await getAlerts();
  return <AlertsView initialAlerts={alerts} />;
}
