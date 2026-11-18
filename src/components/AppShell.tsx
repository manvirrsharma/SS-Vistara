"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import { hasPermission } from "@/lib/permissions";
import { useLanguage } from "@/lib/LanguageContext";
import { LanguageSwitcher } from "@/components/LanguageSwitcher";
import {
  LayoutDashboard,
  FolderKanban,
  Building2,
  Users,
  Briefcase,
  CheckSquare,
  KeyRound,
  Receipt,
  BarChart2,
  UserCheck,
  Clock,
  ShieldCheck,
  ChevronDown,
  ChevronRight,
  Settings,
  PhoneCall,
  Calendar,
  LogOut,
  Menu,
  X,
  FileSpreadsheet,
  MessageSquare,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { DialpadModal } from "@/components/DialpadModal";
import { NativeCallModal, NativeCallSession } from "@/components/NativeCallModal";
import { LiveKitCallModal } from "@/components/LiveKitCallModal";

import { Role } from "@prisma/client";

interface AppShellProps {
  children: React.ReactNode;
  user: {
    id: string;
    name: string;
    email: string;
    role: Role | string;
    jobTitle?: string | null;
  };
}

export function AppShell({ children, user }: AppShellProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const [dialpadOpen, setDialpadOpen] = useState(false);
  const [staffMenuOpen, setStaffMenuOpen] = useState(true);
  const [activeCallSession, setActiveCallSession] = useState<NativeCallSession | null>(null);
  const [activeCallOpen, setActiveCallOpen] = useState(false);
  const [liveKitCallSession, setLiveKitCallSession] = useState<{ name: string; phone: string } | null>(null);
  const [liveKitCallOpen, setLiveKitCallOpen] = useState(false);
  const { t } = useLanguage();

  const isItemActive = (href: string) => {
    if (href === "/dashboard") {
      return pathname === "/dashboard";
    }
    if (href === "/leads") {
      // Exclude /leads/import so Data & Contacts has its own exclusive active state
      return pathname.startsWith("/leads") && !pathname.startsWith("/leads/import");
    }
    return pathname.startsWith(href);
  };

  const isStaffActive =
    pathname.startsWith("/staff") ||
    pathname.startsWith("/attendance") ||
    pathname.startsWith("/chat");

  const staffSubItems = [
    { name: "Team Chat", href: "/chat", icon: MessageSquare },
    ...(hasPermission(user.role, "staff", "view")
      ? [
          { name: "Team Directory", href: "/staff", icon: UserCheck },
          { name: "Add Employee", href: "/staff/new", icon: UserCheck },
          { name: "Roles & Permissions", href: "/staff/roles", icon: ShieldCheck },
        ]
      : []),
    { name: "Staff Attendance", href: "/attendance", icon: Clock },
  ];

  const navigation = [
    { name: t.dashboard, href: "/dashboard", icon: LayoutDashboard },
    { name: t.propertiesAndUnits, href: "/properties", icon: Building2 },
    { name: t.salesFunnel, href: "/leads", icon: Users },
    { name: t.callingWorkspace, href: "/calling", icon: PhoneCall },
    { name: "Team Chat", href: "/chat", icon: MessageSquare },
    { name: t.siteVisits, href: "/site-visits", icon: Calendar },
    { name: t.contacts, href: "/contacts", icon: Users },
    { name: "Data & Contacts", href: "/leads/import", icon: FileSpreadsheet },
    { name: t.dealsAndBookings, href: "/deals", icon: Briefcase },
    { name: t.followUpsAndTasks, href: "/tasks", icon: CheckSquare },
    { name: t.rentals, href: "/rentals", icon: KeyRound },
    { name: t.expenses, href: "/expenses", icon: Receipt },
    ...(hasPermission(user.role, "financial_reports", "view") || hasPermission(user.role, "operational_reports", "view")
      ? [{ name: t.reports, href: "/reports", icon: BarChart2 }]
      : []),
    { name: t.settings, href: "/settings", icon: Settings },
  ];

  const handleLogout = async () => {
    setLoggingOut(true);
    try {
      await fetch("/api/auth/logout", { method: "POST" });
      router.push("/login");
      router.refresh();
    } catch (err) {
      console.error(err);
      setLoggingOut(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F4F6F9] text-[#0F172A] flex flex-col md:flex-row antialiased font-sans">
      {/* Mobile Top Header */}
      <div className="md:hidden flex items-center justify-between px-4 py-3 bg-[#0F172A] text-white border-b border-slate-800 sticky top-0 z-40">
        <div className="flex items-center space-x-2">
          <div className="w-7 h-7 rounded-lg bg-gradient-to-tr from-blue-600 via-indigo-500 to-fuchsia-500 flex items-center justify-center text-white shadow-md">
            <span className="font-bold text-xs tracking-tighter">EC</span>
          </div>
          <div>
            <span className="font-semibold text-sm tracking-tight text-white block leading-tight">
              EstateCore
            </span>
            <span className="text-[10px] text-slate-400 block leading-none">
              Agency CRM
            </span>
          </div>
        </div>
        <div className="flex items-center gap-1.5">
          <LanguageSwitcher compact={true} />
          <button
            type="button"
            onClick={() => setDialpadOpen(true)}
            className="p-1.5 text-white hover:bg-emerald-700 rounded-lg border border-emerald-500/40 bg-emerald-600 transition text-xs flex items-center shadow-xs"
            title="Open Dialpad"
          >
            <PhoneCall className="w-4 h-4" />
          </button>
          <Link
            href="/leads/new"
            className="p-1.5 text-white hover:bg-slate-800 rounded border border-slate-700 bg-slate-850 transition text-xs flex items-center"
            title={t.quickCaptureLead}
          >
            <Users className="w-4 h-4" />
          </Link>
          <button
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            aria-label="Toggle mobile navigation menu"
            className="p-1.5 text-slate-300 hover:text-white rounded border border-slate-700 bg-slate-800 active:scale-95 transition"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer Backdrop & Menu */}
      {mobileMenuOpen && (
        <div
          className="md:hidden fixed inset-0 top-[49px] z-50 bg-black/60 backdrop-blur-[2px] flex flex-col justify-end"
          onClick={(e) => {
            if (e.target === e.currentTarget) {
              setMobileMenuOpen(false);
            }
          }}
        >
          <div className="bg-[#0B1329] text-white flex flex-col max-h-[calc(100vh-49px)] w-full border-t border-slate-800">
            {/* Scrollable Nav Grid */}
            <div className="p-4 overflow-y-auto flex-1">
              <div className="flex items-center justify-between mb-3 px-1">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                  {t.navigationHeader}
                </span>
                <LanguageSwitcher compact={true} />
              </div>

              {/* Mobile Dialpad Quick Button in drawer */}
              <div className="mb-3">
                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    setDialpadOpen(true);
                  }}
                  className="w-full py-2.5 px-3 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 text-white font-bold text-xs flex items-center justify-center gap-2 shadow-md shadow-emerald-950/40"
                >
                  <PhoneCall className="w-4 h-4" />
                  <span>Open Quick Dialpad</span>
                </button>
              </div>

              <nav className="grid grid-cols-2 gap-1.5">
                {/* Dashboard */}
                <Link
                  href="/dashboard"
                  onClick={() => setMobileMenuOpen(false)}
                  className={cn(
                    "flex items-center px-3 py-2.5 text-xs font-medium rounded-lg transition-colors",
                    isItemActive("/dashboard")
                      ? "bg-gradient-to-r from-blue-600 to-indigo-600 text-white font-semibold shadow-md"
                      : "text-slate-300 hover:text-white hover:bg-slate-800/80 bg-slate-900/60 border border-slate-800/80"
                  )}
                >
                  <LayoutDashboard className="w-4 h-4 mr-2 opacity-80 flex-shrink-0" />
                  <span className="truncate">{t.dashboard}</span>
                </Link>

                {/* Staff Sub-items directly available on mobile */}
                {staffSubItems.map((item) => {
                  const active = pathname === item.href;
                  const Icon = item.icon;
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      onClick={() => setMobileMenuOpen(false)}
                      className={cn(
                        "flex items-center px-3 py-2.5 text-xs font-medium rounded-lg transition-colors",
                        active
                          ? "bg-gradient-to-r from-blue-600 to-indigo-600 text-white font-semibold shadow-md"
                          : "text-slate-300 hover:text-white hover:bg-slate-800/80 bg-slate-900/60 border border-slate-800/80"
                      )}
                    >
                      <Icon className="w-4 h-4 mr-2 opacity-80 flex-shrink-0" />
                      <span className="truncate">{item.name}</span>
                    </Link>
                  );
                })}

                {navigation.slice(1).map((item) => {
                  const active = isItemActive(item.href);
                  const Icon = item.icon;
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      onClick={() => setMobileMenuOpen(false)}
                      className={cn(
                        "flex items-center px-3 py-2.5 text-xs font-medium rounded-lg transition-colors",
                        active
                          ? "bg-gradient-to-r from-blue-600 to-indigo-600 text-white font-semibold shadow-md"
                          : "text-slate-300 hover:text-white hover:bg-slate-800/80 bg-slate-900/60 border border-slate-800/80"
                      )}
                    >
                      <Icon className="w-4 h-4 mr-2 opacity-80 flex-shrink-0" />
                      <span className="truncate">{item.name}</span>
                    </Link>
                  );
                })}
              </nav>
            </div>

            {/* User profile & actions */}
            <div className="p-4 border-t border-slate-800 bg-[#070D1E] flex items-center justify-between">
              <div className="flex items-center space-x-2.5 min-w-0 pr-2">
                <div className="w-8 h-8 rounded-full bg-indigo-500/20 text-indigo-400 font-semibold text-xs flex items-center justify-center border border-indigo-500/30">
                  {user.name.charAt(0).toUpperCase()}
                </div>
                <div className="min-w-0">
                  <div className="text-xs font-medium text-white truncate">{user.name}</div>
                  <div className="text-[11px] text-slate-400 truncate">{user.email}</div>
                </div>
              </div>
              <button
                onClick={handleLogout}
                disabled={loggingOut}
                className="inline-flex items-center px-3 py-1.5 text-xs text-rose-300 bg-rose-500/10 border border-rose-500/20 rounded-md hover:bg-rose-500/20 transition flex-shrink-0 font-medium cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5 mr-1" />
                {loggingOut ? t.exiting : t.signOut}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Desktop Left Sidebar (Modern Dark Navy Theme matching screenshot) */}
      <aside className="hidden md:flex flex-col w-[240px] bg-[#0B1329] text-white flex-shrink-0 min-h-screen sticky top-0 h-screen shadow-2xl z-20 border-r border-slate-800/80">
        {/* Brand Header with vibrant gradient accent (matches purple-cyan glow in reference) */}
        <div className="p-4 bg-gradient-to-r from-[#1E1B4B] via-[#0F172A] to-[#0284C7]/20 border-b border-slate-800/80 flex items-center justify-between relative overflow-hidden">
          <div className="absolute top-0 right-0 w-24 h-24 bg-fuchsia-500/10 rounded-full blur-xl pointer-events-none" />
          <div className="flex items-center space-x-2.5 z-10">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-tr from-blue-600 via-indigo-500 to-fuchsia-500 flex items-center justify-center text-white shadow-lg shadow-indigo-500/30 ring-1 ring-white/20">
              <span className="font-bold text-xs tracking-tighter">EC</span>
            </div>
            <div>
              <div className="text-sm font-bold tracking-tight text-white font-sans flex items-center gap-1.5">
                EstateCore
              </div>
              <div className="text-[10px] text-slate-400 font-normal">
                Property ERP & CRM
              </div>
            </div>
          </div>
          <span className="text-[9px] uppercase tracking-wider font-semibold text-cyan-300 bg-cyan-950/80 px-2 py-0.5 rounded-full border border-cyan-500/30 z-10">
            {user.role === "OWNER" ? t.owner : t.staffRole}
          </span>
        </div>

        {/* Language Selector in Sidebar */}
        <div className="px-3 py-2 border-b border-slate-800/60 bg-slate-900/40">
          <LanguageSwitcher compact={true} className="w-full justify-between text-slate-300" />
        </div>

        {/* Quick Call Action (Dialpad trigger) */}
        <div className="px-3 pt-3">
          <button
            type="button"
            onClick={() => setDialpadOpen(true)}
            className="w-full py-2 px-3 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white font-bold text-xs flex items-center justify-center gap-2 shadow-lg shadow-emerald-900/30 transition active:scale-98 cursor-pointer group"
          >
            <PhoneCall className="w-3.5 h-3.5 transition-transform group-hover:scale-110" />
            <span>Open Dialpad</span>
          </button>
        </div>

        {/* Navigation links */}
        <div className="flex-1 px-3 py-3 space-y-1 overflow-y-auto">
          {/* 1. Dashboard */}
          <Link
            href="/dashboard"
            className={cn(
              "flex items-center px-3 py-2.5 text-[13px] rounded-lg transition-all duration-150 group font-medium",
              isItemActive("/dashboard")
                ? "bg-gradient-to-r from-blue-600 to-blue-500 text-white shadow-lg shadow-blue-600/30"
                : "text-slate-400 hover:text-white hover:bg-slate-800/70"
            )}
          >
            <LayoutDashboard
              className={cn(
                "w-4 h-4 mr-3 flex-shrink-0 transition-transform group-hover:scale-110",
                isItemActive("/dashboard") ? "text-white" : "text-slate-400 group-hover:text-slate-200"
              )}
            />
            <span className="truncate">{t.dashboard}</span>
          </Link>

          {/* 2. Staff Main Menu with Expandable Sub-Menu */}
          <div className="pt-0.5">
            <button
              type="button"
              onClick={() => setStaffMenuOpen(!staffMenuOpen)}
              className={cn(
                "w-full flex items-center justify-between px-3 py-2.5 text-[13px] rounded-lg transition-all duration-150 group font-medium cursor-pointer",
                isStaffActive
                  ? "bg-slate-800/90 text-white border border-slate-700/60"
                  : "text-slate-400 hover:text-white hover:bg-slate-800/70"
              )}
            >
              <div className="flex items-center min-w-0">
                <Users
                  className={cn(
                    "w-4 h-4 mr-3 flex-shrink-0 transition-transform group-hover:scale-110",
                    isStaffActive ? "text-blue-400" : "text-slate-400 group-hover:text-slate-200"
                  )}
                />
                <span className="truncate font-semibold">{t.staff}</span>
              </div>
              <ChevronDown
                className={cn(
                  "w-3.5 h-3.5 text-slate-400 transition-transform duration-200",
                  staffMenuOpen ? "rotate-0" : "-rotate-90"
                )}
              />
            </button>

            {/* Sub-menu items */}
            {staffMenuOpen && (
              <div className="pl-6 pr-1 py-1 space-y-0.5 border-l border-slate-800/80 ml-5 my-1">
                {staffSubItems.map((sub) => {
                  const subActive = pathname === sub.href;
                  const SubIcon = sub.icon;
                  return (
                    <Link
                      key={sub.href}
                      href={sub.href}
                      className={cn(
                        "flex items-center px-2.5 py-1.5 text-xs rounded-md transition-all group font-medium",
                        subActive
                          ? "bg-blue-600 text-white font-semibold shadow-xs"
                          : "text-slate-400 hover:text-slate-100 hover:bg-slate-800/60"
                      )}
                    >
                      <SubIcon
                        className={cn(
                          "w-3.5 h-3.5 mr-2 flex-shrink-0",
                          subActive ? "text-white" : "text-slate-500 group-hover:text-slate-300"
                        )}
                      />
                      <span className="truncate">{sub.name}</span>
                    </Link>
                  );
                })}
              </div>
            )}
          </div>

          {/* 3. Other Core Nav Items */}
          {navigation.slice(1).map((item) => {
            const active = isItemActive(item.href);
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "flex items-center px-3 py-2.5 text-[13px] rounded-lg transition-all duration-150 group font-medium",
                  active
                    ? "bg-gradient-to-r from-blue-600 to-blue-500 text-white shadow-lg shadow-blue-600/30"
                    : "text-slate-400 hover:text-white hover:bg-slate-800/70"
                )}
              >
                <Icon
                  className={cn(
                    "w-4 h-4 mr-3 flex-shrink-0 transition-transform group-hover:scale-110",
                    active ? "text-white" : "text-slate-400 group-hover:text-slate-200"
                  )}
                />
                <span className="truncate">{item.name}</span>
              </Link>
            );
          })}
        </div>

        {/* Staff / Owner Profile Area */}
        <div className="p-3 border-t border-slate-800/80 bg-[#070D1E]">
          <div className="flex items-center space-x-2.5 px-2 py-1.5">
            <div className="w-8 h-8 rounded-full bg-gradient-to-br from-indigo-500 to-purple-600 text-white font-bold text-xs flex items-center justify-center flex-shrink-0 shadow-md">
              {user.name.charAt(0).toUpperCase()}
            </div>
            <div className="min-w-0 flex-1">
              <div className="text-xs font-semibold text-white truncate">{user.name}</div>
              <div className="text-[11px] text-slate-400 truncate">
                {user.jobTitle || user.email}
              </div>
            </div>
          </div>
          <div className="mt-2 pt-2 border-t border-slate-800/60 flex items-center justify-between px-2">
            <span className="text-[10px] text-emerald-400 font-medium flex items-center gap-1">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
              Online
            </span>
            <button
              onClick={handleLogout}
              disabled={loggingOut}
              className="text-[11px] text-slate-400 hover:text-rose-400 transition flex items-center gap-1 cursor-pointer"
            >
              <LogOut className="w-3 h-3" />
              {loggingOut ? t.exiting : t.logOut}
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content Workspace */}
      <main
        className={cn(
          "flex-1 flex flex-col bg-[#F4F6F9] overflow-x-hidden",
          pathname === "/chat"
            ? "h-[calc(100vh-60px)] md:h-screen overflow-hidden pb-14 md:pb-0"
            : "min-h-screen pb-16 md:pb-0"
        )}
      >
        <div
          className={cn(
            "w-full mx-auto flex-1 flex flex-col",
            pathname === "/chat"
              ? "p-0 max-w-full h-full overflow-hidden"
              : "p-4 sm:p-7 lg:p-9 max-w-[1400px]"
          )}
        >
          {children}
        </div>
      </main>

      {/* Mobile Bottom Quick-Action Bar */}
      <nav className="md:hidden fixed bottom-0 inset-x-0 z-40 bg-[#0B1329] border-t border-slate-800 grid grid-cols-5 text-center py-1.5 px-1 shadow-lg text-slate-400">
        <Link
          href="/dashboard"
          className={cn(
            "flex flex-col items-center justify-center py-1 rounded transition-colors text-[10px]",
            pathname === "/dashboard"
              ? "text-blue-400 font-semibold"
              : "hover:text-white"
          )}
        >
          <LayoutDashboard className="w-4 h-4 mb-0.5" />
          <span className="truncate">{t.dashboard}</span>
        </Link>
        <Link
          href="/leads"
          className={cn(
            "flex flex-col items-center justify-center py-1 rounded transition-colors text-[10px]",
            isItemActive("/leads")
              ? "text-blue-400 font-semibold"
              : "hover:text-white"
          )}
        >
          <Users className="w-4 h-4 mb-0.5" />
          <span className="truncate">{t.salesFunnel}</span>
        </Link>

        {/* Center Floating-Style Dialpad Button */}
        <button
          type="button"
          onClick={() => setDialpadOpen(true)}
          className="flex flex-col items-center justify-center -mt-3.5 group cursor-pointer"
        >
          <div className="w-10 h-10 rounded-full bg-gradient-to-tr from-emerald-600 to-teal-500 text-white flex items-center justify-center shadow-lg shadow-emerald-950/60 ring-2 ring-[#0B1329] group-active:scale-95 transition">
            <PhoneCall className="w-4 h-4" />
          </div>
          <span className="text-[10px] font-bold text-emerald-400 mt-0.5">Dialpad</span>
        </button>

        <Link
          href="/tasks"
          className={cn(
            "flex flex-col items-center justify-center py-1 rounded transition-colors text-[10px]",
            pathname.startsWith("/tasks")
              ? "text-blue-400 font-semibold"
              : "hover:text-white"
          )}
        >
          <CheckSquare className="w-4 h-4 mb-0.5" />
          <span className="truncate">{t.followUpsAndTasks}</span>
        </Link>
        <button
          onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
          className={cn(
            "flex flex-col items-center justify-center py-1 rounded transition-colors text-[10px] cursor-pointer",
            mobileMenuOpen
              ? "text-blue-400 font-semibold"
              : "hover:text-white"
          )}
        >
          <Menu className="w-4 h-4 mb-0.5" />
          <span>{t.navigationHeader}</span>
        </button>
      </nav>

      {/* Global Quick Dialpad Modal */}
      <DialpadModal
        isOpen={dialpadOpen}
        onClose={() => setDialpadOpen(false)}
        onStartCall={({ name, phone, mode }) => {
          if (mode === "INTERNET_LIVEKIT") {
            setLiveKitCallSession({ name, phone });
            setLiveKitCallOpen(true);
          } else {
            setActiveCallSession({
              name,
              phone,
            });
            setActiveCallOpen(true);
          }
        }}
      />

      {/* In-Dashboard LiveKit Voice Call with Recording */}
      {liveKitCallOpen && liveKitCallSession && (
        <LiveKitCallModal
          isOpen={liveKitCallOpen}
          leadId=""
          leadName={liveKitCallSession.name}
          leadPhone={liveKitCallSession.phone}
          agentName={user.name || "EstateCore Agent"}
          onClose={() => {
            setLiveKitCallOpen(false);
            setLiveKitCallSession(null);
          }}
          onCallEnded={(_dur, recUrl) => {
            if (recUrl) {
              console.log("Recorded call URL:", recUrl);
            }
          }}
        />
      )}

      {/* Global Call & Outcome Logger Modal */}
      <NativeCallModal
        session={activeCallSession}
        isOpen={activeCallOpen}
        onClose={() => {
          setActiveCallOpen(false);
          setActiveCallSession(null);
        }}
        onCallLogged={() => {
          router.refresh();
        }}
      />
    </div>
  );
}
