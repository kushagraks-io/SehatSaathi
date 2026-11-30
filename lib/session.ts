import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { query } from "@/lib/db";

/**
 * Demo session. The cookie holds nothing but a caregiver id, and anyone can
 * forge it — there is no password and no signature. It only exists so the app
 * has a name to show and so the caregiver that creates a patient is recorded.
 */
export const SESSION_COOKIE = "sehatsaathi.caregiver";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export type SessionCaregiver = { id: string; name: string };

export function isSessionId(value: unknown): value is string {
  return typeof value === "string" && UUID.test(value);
}

/** The signed-in caregiver, or null when nobody is signed in. */
export async function currentCaregiver(): Promise<SessionCaregiver | null> {
  const id = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!isSessionId(id)) return null;

  try {
    const [row] = await query<SessionCaregiver>(
      "select id, name from caregivers where id = $1",
      [id],
    );
    return row ?? null;
  } catch {
    return null;
  }
}

/** For pages and layouts: sends a signed-out visitor to /login. */
export async function requireCaregiver(): Promise<SessionCaregiver> {
  const caregiver = await currentCaregiver();
  if (!caregiver) redirect("/login");
  return caregiver;
}

/** Only callable from a server action or route handler. */
export async function signInCaregiver(id: string) {
  (await cookies()).set(SESSION_COOKIE, id, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 30,
  });
}

/** Only callable from a server action or route handler. */
export async function signOutCaregiver() {
  (await cookies()).delete(SESSION_COOKIE);
}
