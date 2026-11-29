"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { useRouter } from "next/navigation";
import { Check, Loader2, Plus, X } from "lucide-react";
import { LANGUAGES } from "@/lib/patients";

type AddPatientApi = { open: () => void; close: () => void; isOpen: boolean };

const AddPatientContext = createContext<AddPatientApi | null>(null);

export function useAddPatient(): AddPatientApi {
  const context = useContext(AddPatientContext);
  if (!context) throw new Error("useAddPatient must be used inside AddPatientProvider");
  return context;
}

const EMPTY = {
  fullName: "",
  age: "",
  gender: "female",
  village: "",
  phone: "+91 ",
  language: "Malayalam",
  relationship: "Daughter",
  caregiverPhone: "",
  conditions: "",
  notes: "",
};

export function AddPatientProvider({ children }: { children: ReactNode }) {
  const [isOpen, setIsOpen] = useState(false);
  const value = useMemo<AddPatientApi>(
    () => ({
      isOpen,
      open: () => setIsOpen(true),
      close: () => setIsOpen(false),
    }),
    [isOpen],
  );

  return (
    <AddPatientContext.Provider value={value}>
      {children}
      <AddPatientDialog open={isOpen} onClose={() => setIsOpen(false)} />
    </AddPatientContext.Provider>
  );
}

export function AddPatientButton({
  className = "btn btn-primary",
  children,
}: {
  className?: string;
  children?: ReactNode;
}) {
  const { open } = useAddPatient();
  return (
    <button type="button" onClick={open} className={className}>
      {children ?? (
        <>
          <Plus size={16} aria-hidden />
          Add patient
        </>
      )}
    </button>
  );
}

/** Opens the dialog when the page is loaded with ?new=1 (used by the voice assistant). */
export function AutoOpenAdd() {
  const { open } = useAddPatient();
  useEffect(() => {
    if (typeof window === "undefined") return;
    const params = new URLSearchParams(window.location.search);
    if (params.get("new") === "1") open();
  }, [open]);
  return null;
}

function Field({
  id,
  label,
  error,
  children,
  hint,
}: {
  id: string;
  label: string;
  error?: boolean;
  hint?: string;
  children: ReactNode;
}) {
  return (
    <div>
      <label className="label" htmlFor={id}>
        {label}
      </label>
      {children}
      {hint && <p className="mt-1 text-xs text-faint">{hint}</p>}
      {error && <p className="sr-only">This field has an error.</p>}
    </div>
  );
}

function AddPatientDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const router = useRouter();
  const [form, setForm] = useState(EMPTY);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [savedName, setSavedName] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [open, onClose]);

  useEffect(() => {
    if (!open) {
      setForm(EMPTY);
      setError(null);
      setSaving(false);
    }
  }, [open]);

  const update = useCallback((key: keyof typeof EMPTY) => {
    return (event: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
      setForm((current) => ({ ...current, [key]: event.target.value }));
      setError(null);
    };
  }, []);

  async function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    setError(null);

    if (form.fullName.trim().length < 2) return setError("Enter the patient's full name.");
    const age = Number(form.age);
    if (!Number.isInteger(age) || age < 0 || age > 120) return setError("Age must be a whole number between 0 and 120.");
    if (form.village.trim().length < 2) return setError("Enter the village or town.");
    if (form.phone.trim().length < 8) return setError("Enter a phone number the assistant can dial.");

    setSaving(true);
    try {
      const response = await fetch("/api/patients", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fullName: form.fullName,
          age,
          gender: form.gender,
          village: form.village,
          phone: form.phone,
          language: form.language,
          relationship: form.relationship,
          caregiverPhone: form.caregiverPhone,
          conditions: form.conditions,
          notes: form.notes,
        }),
      });
      const data = await response.json();
      if (!response.ok) {
        setError(typeof data?.error === "string" ? data.error : "The patient could not be saved.");
        setSaving(false);
        return;
      }
      setSavedName(data.patient?.full_name ?? form.fullName);
      router.refresh();
      setTimeout(() => {
        onClose();
        setSavedName(null);
      }, 900);
    } catch {
      setError("The server did not answer. Check the connection and try again.");
      setSaving(false);
    }
  }

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center">
      <button
        type="button"
        aria-label="Close the form"
        onClick={onClose}
        className="absolute inset-0 bg-forest-deep/35 backdrop-blur-[2px]"
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="add-patient-title"
        className="animate-rise relative flex max-h-[92vh] w-full max-w-xl flex-col overflow-hidden rounded-t-[20px] border border-border bg-surface shadow-md sm:rounded-[16px]"
      >
        <header className="flex items-start justify-between gap-4 border-b border-border px-5 py-4">
          <div>
            <h2 id="add-patient-title" className="text-lg font-semibold tracking-tight text-ink">
              Add a patient
            </h2>
            <p className="mt-0.5 text-sm text-muted">
              No medication or treatment is set here — a clinician confirms that separately.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="grid size-9 shrink-0 place-items-center rounded-full text-muted transition-colors hover:bg-bg hover:text-ink"
            aria-label="Close"
          >
            <X size={18} aria-hidden />
          </button>
        </header>

        {savedName ? (
          <div className="flex flex-col items-center gap-3 px-6 py-14 text-center" aria-live="polite">
            <span className="grid size-12 place-items-center rounded-full bg-mint text-forest">
              <Check size={22} aria-hidden />
            </span>
            <p className="text-base font-medium text-ink">{savedName} is now in your list.</p>
            <p className="max-w-xs text-sm text-muted">
              The next check-in call can be scheduled for them. Medication stays empty until a clinician
              confirms it.
            </p>
          </div>
        ) : (
          <form onSubmit={onSubmit} className="flex-1 overflow-y-auto px-5 py-4" noValidate>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label className="label" htmlFor="fullName">
                  Full name
                </label>
                <input
                  id="fullName"
                  className="field"
                  value={form.fullName}
                  onChange={update("fullName")}
                  placeholder="Ramesh Kumar"
                  autoComplete="off"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-3 sm:col-span-2">
                <Field id="age" label="Age">
                  <input
                    id="age"
                    className="field tnum"
                    value={form.age}
                    onChange={update("age")}
                    inputMode="numeric"
                    placeholder="72"
                    required
                  />
                </Field>
                <Field id="gender" label="Gender">
                  <select id="gender" className="field" value={form.gender} onChange={update("gender")}>
                    <option value="female">Female</option>
                    <option value="male">Male</option>
                    <option value="other">Other</option>
                  </select>
                </Field>
              </div>

              <Field id="village" label="Village or town">
                <input
                  id="village"
                  className="field"
                  value={form.village}
                  onChange={update("village")}
                  placeholder="Vengola, Ernakulam"
                  required
                />
              </Field>

              <Field id="language" label="Call language">
                <select id="language" className="field" value={form.language} onChange={update("language")}>
                  {LANGUAGES.map((language) => (
                    <option key={language} value={language}>
                      {language}
                    </option>
                  ))}
                </select>
              </Field>

              <Field id="phone" label="Patient's phone" hint="The number the assistant dials.">
                <input
                  id="phone"
                  className="field tnum"
                  value={form.phone}
                  onChange={update("phone")}
                  placeholder="+91 90480 11223"
                  inputMode="tel"
                  required
                />
              </Field>

              <Field id="caregiverPhone" label="Family contact" hint="Optional second number.">
                <input
                  id="caregiverPhone"
                  className="field tnum"
                  value={form.caregiverPhone}
                  onChange={update("caregiverPhone")}
                  placeholder="+91 90480 99311"
                  inputMode="tel"
                />
              </Field>

              <Field id="relationship" label="Family contact is their…">
                <select id="relationship" className="field" value={form.relationship} onChange={update("relationship")}>
                  {["Daughter", "Son", "Wife", "Husband", "Grandson", "Granddaughter", "Brother", "Sister", "Neighbour"].map(
                    (relation) => (
                      <option key={relation} value={relation}>
                        {relation}
                      </option>
                    ),
                  )}
                </select>
              </Field>

              <Field id="conditions" label="Known conditions" hint="Comma separated, recorded not diagnosed.">
                <input
                  id="conditions"
                  className="field"
                  value={form.conditions}
                  onChange={update("conditions")}
                  placeholder="Type 2 diabetes, Hypertension"
                />
              </Field>

              <div className="sm:col-span-2">
                <label className="label" htmlFor="notes">
                  Anything the caller should know
                </label>
                <textarea
                  id="notes"
                  className="field min-h-[84px] py-2.5"
                  value={form.notes}
                  onChange={update("notes")}
                  placeholder="Lives with her daughter. Prefers calls before her morning walk."
                  maxLength={500}
                />
              </div>
            </div>

            {error && (
              <p role="alert" className="mt-4 rounded-[12px] border border-critical-line bg-critical-soft px-3.5 py-2.5 text-sm text-critical">
                {error}
              </p>
            )}

            <div className="mt-5 flex flex-col-reverse gap-2 border-t border-border pt-4 sm:flex-row sm:justify-end">
              <button type="button" onClick={onClose} className="btn btn-ghost">
                Cancel
              </button>
              <button type="submit" className="btn btn-primary" disabled={saving}>
                {saving ? <Loader2 size={16} className="animate-spin" aria-hidden /> : <Plus size={16} aria-hidden />}
                {saving ? "Saving…" : "Save patient"}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
