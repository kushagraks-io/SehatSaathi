"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  BellRing,
  ChevronRight,
  LayoutGrid,
  LogOut,
  Menu,
  Mic,
  PhoneCall,
  Pill,
  Search,
  Settings,
  ShieldCheck,
  Users,
  X,
} from "lucide-react";
import { AddPatientButton, AddPatientProvider } from "@/components/add-patient";
import { VoicePanel, type VoiceAction } from "@/components/voice-panel";
import { signOutAction } from "@/app/login/actions";
import { initials } from "@/lib/format";

const NAV = [
  { href: "/dashboard", label: "Overview", icon: LayoutGrid },
  { href: "/patients", label: "Patients", icon: Users },
  { href: "/medication", label: "Medication schedule", icon: Pill },
  { href: "/calls", label: "Voice calls", icon: PhoneCall },
  { href: "/alerts", label: "Alerts", icon: BellRing },
  { href: "/settings", label: "Settings", icon: Settings },
];

function Brand() {
  return (
    <Link href="/" className="flex items-center gap-2.5 rounded-[12px] p-1 focus-visible:outline-offset-4">
      <span className="relative grid size-9 place-items-center rounded-[10px] bg-forest text-white">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <path
            d="M4 9v6M8 6.5v11M12 4v16M16 7v10M20 10v4"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
          />
        </svg>
      </span>
      <span className="leading-tight">
        <span className="block text-[0.9375rem] font-semibold tracking-tight text-ink">SehatSaathi</span>
        <span className="block text-xs text-faint">Voice-first home care</span>
      </span>
    </Link>
  );
}

function NavList({ needsAttention, onNavigate }: { needsAttention: number; onNavigate: () => void }) {
  const pathname = usePathname();

  return (
    <nav aria-label="Main" className="flex flex-col gap-1">
      {NAV.map((item) => {
        const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
        const Icon = item.icon;
        return (
          <Link
            key={item.href}
            href={item.href}
            onClick={onNavigate}
            aria-current={active ? "page" : undefined}
            className={`group flex min-h-[44px] items-center gap-3 rounded-[12px] px-3 text-sm transition-colors ${
              active
                ? "bg-mint font-medium text-forest"
                : "text-muted hover:bg-bg hover:text-ink"
            }`}
          >
            <Icon size={17} strokeWidth={1.8} aria-hidden />
            <span className="flex-1">{item.label}</span>
            {item.href === "/patients" && needsAttention > 0 && (
              <span className="tnum grid min-w-[20px] place-items-center rounded-full bg-amber-soft px-1.5 text-xs font-semibold text-amber">
                {needsAttention}
              </span>
            )}
          </Link>
        );
      })}
    </nav>
  );
}

function Sidebar({
  caregiverName,
  needsAttention,
  mobile,
  onClose,
}: {
  caregiverName: string;
  needsAttention: number;
  mobile?: boolean;
  onClose?: () => void;
}) {
  return (
    <aside
      className={
        mobile
          ? "flex h-full w-[280px] flex-col border-r border-border bg-surface p-4"
          : "sticky top-0 hidden h-screen w-[248px] flex-col border-r border-border bg-surface p-4 lg:col-start-1 lg:row-start-1 lg:flex"
      }
    >
      <div className="flex items-center justify-between">
        <Brand />
        {mobile && (
          <button
            type="button"
            onClick={onClose}
            className="grid size-9 place-items-center rounded-full text-muted hover:bg-bg hover:text-ink"
            aria-label="Close menu"
          >
            <X size={18} aria-hidden />
          </button>
        )}
      </div>

      <div className="mt-7 flex-1">
        <NavList needsAttention={needsAttention} onNavigate={() => onClose?.()} />
      </div>

      <div className="rounded-[12px] border border-mint-deep bg-mint/50 p-3">
        <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.12em] text-forest">
          <ShieldCheck size={13} aria-hidden />
          Demo workspace
        </p>
        <p className="mt-1 text-xs leading-relaxed text-muted">
          Calls and transcripts are seeded sample data. No real dialling yet.
        </p>
      </div>

      <Link
        href="/settings"
        className="mt-3 flex items-center gap-2.5 rounded-[12px] px-1 py-2 transition-colors hover:bg-bg"
        aria-label="Caregiver and assistant settings"
      >
        <span className="grid size-8 shrink-0 place-items-center rounded-full bg-forest text-xs font-semibold text-white">
          {initials(caregiverName)}
        </span>
        <span className="min-w-0 flex-1 leading-tight">
          <span className="block truncate text-[0.8125rem] font-medium text-ink">{caregiverName}</span>
          <span className="block truncate text-xs text-faint">Community health worker</span>
        </span>
        <Settings size={16} className="text-faint" aria-hidden />
      </Link>

      <form action={signOutAction}>
        <button
          type="submit"
          className="mt-1 flex w-full min-h-[36px] items-center gap-2 rounded-[12px] px-1 text-xs text-muted transition-colors hover:text-ink"
        >
          <LogOut size={14} className="text-faint" aria-hidden />
          Sign out
        </button>
      </form>
    </aside>
  );
}

function pageTitle(pathname: string): string {
  if (pathname === "/dashboard") return "Overview";
  if (pathname === "/patients") return "Patients";
  if (pathname.startsWith("/patients/")) return "Patient profile";
  if (pathname === "/medication") return "Medication schedule";
  if (pathname === "/calls") return "Voice calls";
  if (pathname === "/alerts") return "Alerts";
  if (pathname === "/settings") return "Settings";
  return "SehatSaathi";
}

function Header({
  onOpenNav,
  onOpenVoice,
}: {
  onOpenNav: () => void;
  onOpenVoice: () => void;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const [query, setQuery] = useState("");

  return (
    <header className="sticky top-0 z-30 border-b border-border bg-bg/85 backdrop-blur-md">
      <div className="mx-auto flex w-full max-w-[1180px] items-center gap-2 px-4 py-3 sm:px-6 lg:px-8">
        <button
          type="button"
          onClick={onOpenNav}
          className="grid size-10 shrink-0 place-items-center rounded-[10px] text-ink hover:bg-surface lg:hidden"
          aria-label="Open menu"
        >
          <Menu size={19} aria-hidden />
        </button>

        <h1 className="min-w-0 flex-1 truncate text-[0.9375rem] font-semibold tracking-tight text-ink sm:text-base">
          {pageTitle(pathname)}
        </h1>

        <form
          className="ml-auto hidden items-center md:flex"
          onSubmit={(event) => {
            event.preventDefault();
            router.push(query.trim() ? `/patients?q=${encodeURIComponent(query.trim())}` : "/patients");
          }}
          role="search"
        >
          <label htmlFor="global-search" className="sr-only">
            Search patients
          </label>
          <div className="relative">
            <Search size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-faint" aria-hidden />
            <input
              id="global-search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search patients"
              className="h-10 w-56 rounded-[12px] border border-border bg-surface pl-9 pr-3 text-sm text-ink placeholder:text-faint focus:border-emerald focus:outline-none"
            />
          </div>
        </form>

        <div className="ml-auto flex shrink-0 items-center gap-1.5 md:ml-2">
          <button
            type="button"
            onClick={onOpenVoice}
            className="group flex h-10 items-center gap-2 rounded-[12px] border border-border bg-surface px-2.5 text-sm font-medium text-forest transition-colors hover:border-mint-deep hover:bg-mint"
            aria-label="Open voice assistant"
          >
            <span className="relative grid size-6 place-items-center rounded-full bg-forest text-white">
              <Mic size={13} aria-hidden />
              <span className="absolute inset-0 animate-ping rounded-full bg-emerald/30 [animation-duration:3s]" aria-hidden />
            </span>
            <span className="hidden sm:inline">Ask</span>
            <ChevronRight size={14} className="hidden text-faint sm:inline" aria-hidden />
          </button>

          <AddPatientButton className="btn btn-primary h-10 min-h-10 px-3 sm:px-4">
            <span className="text-[0.9375rem]">
              <span className="sm:hidden">New</span>
              <span className="hidden sm:inline">Add patient</span>
            </span>
          </AddPatientButton>
        </div>
      </div>
    </header>
  );
}

function VoiceSheet({ onClose }: { onClose: () => void }) {
  const router = useRouter();

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [onClose]);

  const handleAction = (action: VoiceAction) => {
    if (action.type === "navigate") {
      router.push(action.href);
      onClose();
    } else {
      router.push("/patients?new=1");
      onClose();
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center">
      <button
        type="button"
        aria-label="Close the voice assistant"
        onClick={onClose}
        className="absolute inset-0 bg-forest-deep/40 backdrop-blur-[2px]"
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="voice-sheet-title"
        className="animate-rise relative max-h-[92vh] w-full overflow-y-auto rounded-t-[20px] border border-border bg-surface p-5 shadow-md sm:max-w-[440px] sm:rounded-[16px] sm:p-6"
      >
        <div className="mb-4 flex items-start justify-between">
          <div>
            <p className="eyebrow">Voice assistant</p>
            <h2 id="voice-sheet-title" className="mt-1 text-lg font-semibold tracking-tight text-ink">
              Ask SehatSaathi
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="grid size-9 place-items-center rounded-full text-muted hover:bg-bg hover:text-ink"
            aria-label="Close"
          >
            <X size={18} aria-hidden />
          </button>
        </div>
        <VoicePanel variant="sheet" onAction={handleAction} />
      </div>
    </div>
  );
}

export function AppShell({
  children,
  caregiverName,
  needsAttention,
}: {
  children: React.ReactNode;
  caregiverName: string;
  needsAttention: number;
}) {
  const [navOpen, setNavOpen] = useState(false);
  const [voiceOpen, setVoiceOpen] = useState(false);
  const pathname = usePathname();
  const closeNav = useCallback(() => setNavOpen(false), []);

  useEffect(() => {
    setNavOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (window.scrollY > 0) window.scrollTo(0, 0);
  }, [pathname]);

  return (
    <AddPatientProvider>
      {navOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <button
            type="button"
            aria-label="Close menu"
            onClick={closeNav}
            className="absolute inset-0 bg-forest-deep/40"
          />
          <div className="animate-rise absolute inset-y-0 left-0">
            <Sidebar
              caregiverName={caregiverName}
              needsAttention={needsAttention}
              mobile
              onClose={closeNav}
            />
          </div>
        </div>
      )}

      <div
        className={`min-h-screen lg:grid lg:grid-cols-[248px_minmax(0,1fr)] ${
          voiceOpen || navOpen ? "invisible" : ""
        }`}
      >
        <div className="flex min-w-0 flex-col lg:col-start-2 lg:row-start-1">
          <Header onOpenNav={() => setNavOpen(true)} onOpenVoice={() => setVoiceOpen(true)} />
          <main id="main" className="mx-auto w-full max-w-[1180px] flex-1 px-4 pb-16 pt-5 sm:px-6 lg:px-8 lg:pt-7">
            {children}
          </main>
        </div>

        <Sidebar caregiverName={caregiverName} needsAttention={needsAttention} />
      </div>

      {voiceOpen && <VoiceSheet onClose={() => setVoiceOpen(false)} />}
    </AddPatientProvider>
  );
}
