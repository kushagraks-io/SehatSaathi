import { AppShell } from "@/components/app-shell";
import { countPatientsNeedingAttention } from "@/lib/queries";
import { requireCaregiver } from "@/lib/session";

export const dynamic = "force-dynamic";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const caregiver = await requireCaregiver();
  const needsAttention = await countPatientsNeedingAttention(caregiver.id);

  return (
    <AppShell caregiverName={caregiver.name} needsAttention={needsAttention}>
      {children}
    </AppShell>
  );
}
