import { AppShell } from "@/components/app-shell";
import { query } from "@/lib/db";
import { DEMO_CAREGIVER_ID } from "@/lib/patients";
import { countPatientsNeedingAttention } from "@/lib/queries";

export const dynamic = "force-dynamic";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const [caregiver] = await query<{ name: string }>(
    "select name from caregivers where id = $1",
    [DEMO_CAREGIVER_ID],
  );
  const needsAttention = await countPatientsNeedingAttention();

  return (
    <AppShell caregiverName={caregiver?.name ?? "Caregiver"} needsAttention={needsAttention}>
      {children}
    </AppShell>
  );
}
