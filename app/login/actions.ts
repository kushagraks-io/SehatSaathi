"use server";

import { redirect } from "next/navigation";
import { query } from "@/lib/db";
import { isSessionId, signInCaregiver, signOutCaregiver } from "@/lib/session";

export async function signInAction(formData: FormData) {
  const candidate = formData.get("caregiverId");
  if (!isSessionId(candidate)) redirect("/login?error=pick");

  const [caregiver] = await query<{ id: string }>(
    "select id from caregivers where id = $1",
    [candidate],
  );
  if (!caregiver) redirect("/login?error=pick");

  await signInCaregiver(caregiver.id);
  redirect("/dashboard");
}

export async function signOutAction() {
  await signOutCaregiver();
  redirect("/login");
}
