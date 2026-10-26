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
  Settings,
  PhoneCall,
  Calendar,
  LogOut,
  Menu,
  X,
} from "lucide-react";
import { cn } from "@/lib/utils";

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
  const { t } = useLanguage();

  const navigation = [
    { name: t.dashboard, href: "/dashboard", icon: LayoutDashboard },
    { name: t.projects, href: "/projects", icon: FolderKanban },
    { name: t.propertiesAndUnits, href: "/properties", icon: Building2 },
    { name: t.salesFunnel, href: "/leads", icon: Users },
    { name: t.callingWorkspace, href: "/calling", icon: PhoneCall },
    { name: t.siteVisits, href: "/site-visits", icon: Calendar },
    { name: t.contacts, href: "/contacts", icon: Users },
    { name: t.dealsAndBookings, href: "/deals", icon: Briefcase },
    { name: t.followUpsAndTasks, href: "/tasks", icon: CheckSquare },
    { name: t.rentals, href: "/rentals", icon: KeyRound },
    { name: t.expenses, href: "/expenses", icon: Receipt },
    ...(hasPermission(user.role, "financial_reports", "view") || hasPermission(user.role, "operational_reports", "view")
      ? [{ name: t.reports, href: "/reports", icon: BarChart2 }]
      : []),
    ...(hasPermission(user.role, "staff", "view")
      ? [{ name: t.staff, href: "/staff", icon: UserCheck }]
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
    <div className="min-h-screen bg-[#F7F6F2] text-[#111210] flex flex-col md:flex-row antialiased font-sans">
      {/* Mobile Top Header */}
      <div className="md:hidden flex items-center justify-between px-4 py-3 bg-white/95 backdrop-blur border-b border-[#E7E5DE] sticky top-0 z-40">
        <div className="flex items-center space-x-2">
          <span className="font-serif text-base font-semibold tracking-tight text-[#111210]">
            EstateCore
          </span>
          <span className="text-[10px] text-[#405B48] font-medium bg-[#EDF2EC] px-1.5 py-0.5 rounded border border-[#D0DEC4]">
            {user.role === "OWNER" ? t.owner : t.staffRole}
          </span>
        </div>
        <div className="flex items-center gap-1.5">
          {/* Mobile Language Switcher */}
          <LanguageSwitcher compact={true} />

          <Link
            href="/leads/new"
            className="p-1.5 text-[#405B48] hover:bg-[#EDF2EC] rounded border border-[#D0DEC4] bg-white transition text-xs flex items-center"
            title={t.quickCaptureLead}
          >
            <PhoneCall className="w-4 h-4" />
          </Link>
          <button
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            aria-label="Toggle mobile navigation menu"
            className="p-1.5 text-[#4B4D46] hover:text-[#111210] rounded border border-[#E7E5DE] bg-[#FAF9F5] active:scale-95 transition"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer Backdrop & Menu */}
      {mobileMenuOpen && (
        <div className="md:hidden fixed inset-0 top-[49px] z-50 bg-black/30 backdrop-blur-[2px] flex flex-col justify-end">
          <div className="bg-white flex flex-col max-h-[calc(100vh-49px)] w-full overflow-hidden shadow-2xl border-t border-[#E7E5DE]">
            {/* Scrollable Nav Grid */}
            <div className="p-4 overflow-y-auto flex-1">
              <div className="flex items-center justify-between mb-2 px-1">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-[#63655D]">
                  {t.navigationHeader}
                </span>
                <LanguageSwitcher compact={true} />
              </div>
              <nav className="grid grid-cols-2 gap-1.5">
                {navigation.map((item) => {
                  const active =
                    item.href === "/dashboard"
                      ? pathname === "/dashboard"
                      : pathname.startsWith(item.href);
                  const Icon = item.icon;
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      onClick={() => setMobileMenuOpen(false)}
                      className={cn(
                        "flex items-center px-3 py-2.5 text-xs font-medium rounded border transition-colors",
                        active
                          ? "bg-[#EDF2EC] text-[#2C4233] border-[#D0DEC4] font-semibold"
                          : "text-[#4B4D46] hover:text-[#111210] bg-[#FAF9F5] border-[#E7E5DE]"
                      )}
                    >
                      <Icon className="w-4 h-4 mr-2 opacity-70 flex-shrink-0" />
                      <span className="truncate">{item.name}</span>
                    </Link>
                  );
                })}
              </nav>
            </div>

            {/* User profile & actions */}
            <div className="p-4 border-t border-[#E7E5DE] bg-[#FAF9F5] flex items-center justify-between">
              <div className="min-w-0 pr-2">
                <div className="text-xs font-medium text-[#111210] truncate">{user.name}</div>
                <div className="text-[11px] text-[#63655D] truncate">{user.email}</div>
              </div>
              <button
                onClick={handleLogout}
                disabled={loggingOut}
                className="inline-flex items-center px-3 py-1.5 text-xs text-[#A5423B] bg-white border border-[#EFC5C2] rounded hover:bg-[#FBF1F0] transition flex-shrink-0 font-medium cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5 mr-1" />
                {loggingOut ? t.exiting : t.signOut}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Desktop Left Sidebar (Compact, 230px, restrained with 3D elevation) */}
      <aside className="hidden md:flex flex-col w-[230px] bg-white border-r border-[#E7E5DE] flex-shrink-0 min-h-screen sticky top-0 h-screen depth-sidebar z-20">
        {/* Wordmark Agency Identity with subtle 3D highlight */}
        <div className="px-5 py-3.5 border-b border-[#E7E5DE] flex items-center justify-between bg-gradient-to-b from-white to-[#FAF9F5]/60 shadow-[inset_0_1px_0_rgba(255,255,255,1)]">
          <div>
            <div className="text-sm font-semibold tracking-tight text-[#111210] font-sans">
              EstateCore
            </div>
            <div className="text-[11px] text-[#4B4D46] font-normal tracking-normal">
              {t.agencyManagement}
            </div>
          </div>
          <span className="text-[10px] uppercase font-medium text-[#4B4D46] bg-[#F2F0EB] px-1.5 py-0.5 rounded border border-[#E7E5DE] depth-badge">
            {t.internal}
          </span>
        </div>

        {/* Language Selector Bar in Sidebar */}
        <div className="px-3 py-2 border-b border-[#E7E5DE] bg-[#FAF9F5]/70">
          <LanguageSwitcher compact={true} className="w-full justify-between" />
        </div>

        {/* Navigation links */}
        <div className="flex-1 px-3 py-2.5 space-y-0.5 overflow-y-auto">
          {navigation.map((item) => {
            const active =
              item.href === "/dashboard"
                ? pathname === "/dashboard"
                : pathname.startsWith(item.href);
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "flex items-center px-2.5 py-2 text-[13px] rounded transition-all duration-150 group",
                  active
                    ? "bg-[#EDF2EC] text-[#2C4233] font-medium shadow-[inset_0_1px_0_rgba(255,255,255,0.7),0_1px_3px_rgba(44,66,51,0.08)] border border-[#D0DEC4]/70 translate-x-0.5"
                    : "text-[#4B4D46] hover:text-[#111210] hover:bg-[#FAF9F5] hover:translate-x-0.5"
                )}
              >
                <Icon
                  className={cn(
                    "w-4 h-4 mr-2.5 flex-shrink-0 transition-opacity",
                    active ? "text-[#2C4233] opacity-100" : "text-[#4B4D46] opacity-70 group-hover:opacity-100"
                  )}
                />
                <span className="truncate">{item.name}</span>
              </Link>
            );
          })}
        </div>

        {/* Staff / Owner Profile Area */}
        <div className="p-3 border-t border-[#E7E5DE] bg-gradient-to-b from-[#FAF9F5] to-[#F5F3ED] shadow-[inset_0_1px_0_rgba(255,255,255,0.9)]">
          <div className="px-2 py-1.5">
            <div className="text-xs font-medium text-[#111210] truncate">{user.name}</div>
            <div className="text-[11px] text-[#4B4D46] truncate">
              {user.jobTitle || user.email}
            </div>
            <div className="mt-1.5 flex items-center justify-between">
              <span className="text-[10px] text-[#405B48] font-medium bg-[#EDF2EC] px-1.5 py-0.5 rounded border border-[#D0DEC4] depth-badge">
                {user.role === "OWNER" ? t.owner : t.staffRole}
              </span>
              <button
                onClick={handleLogout}
                disabled={loggingOut}
                className="text-[11px] text-[#4B4D46] hover:text-[#A5423B] transition cursor-pointer active:scale-95"
              >
                {loggingOut ? t.exiting : t.logOut}
              </button>
            </div>
          </div>
        </div>
      </aside>

      {/* Main Content Workspace */}
      <main className="flex-1 flex flex-col min-h-screen bg-[#F7F6F2] overflow-x-hidden pb-16 md:pb-0">
        <div className="p-3.5 sm:p-6 lg:p-8 max-w-[1300px] w-full mx-auto flex-1">
          {children}
        </div>
      </main>

      {/* Mobile Bottom Quick-Action Bar */}
      <nav className="md:hidden fixed bottom-0 inset-x-0 z-40 bg-white/95 backdrop-blur border-t border-[#E7E5DE] grid grid-cols-5 text-center py-1.5 px-1 shadow-sm">
        <Link
          href="/dashboard"
          className={cn(
            "flex flex-col items-center justify-center py-1 rounded transition-colors text-[10px]",
            pathname === "/dashboard"
              ? "text-[#405B48] font-semibold"
              : "text-[#63655D] hover:text-[#111210]"
          )}
        >
          <LayoutDashboard className="w-4 h-4 mb-0.5" />
          <span className="truncate">{t.dashboard}</span>
        </Link>
        <Link
          href="/leads"
          className={cn(
            "flex flex-col items-center justify-center py-1 rounded transition-colors text-[10px]",
            pathname.startsWith("/leads")
              ? "text-[#405B48] font-semibold"
              : "text-[#63655D] hover:text-[#111210]"
          )}
        >
          <Users className="w-4 h-4 mb-0.5" />
          <span className="truncate">{t.salesFunnel}</span>
        </Link>
        <Link
          href="/calling"
          className={cn(
            "flex flex-col items-center justify-center py-1 rounded transition-colors text-[10px]",
            pathname.startsWith("/calling")
              ? "text-[#405B48] font-semibold"
              : "text-[#63655D] hover:text-[#111210]"
          )}
        >
          <PhoneCall className="w-4 h-4 mb-0.5" />
          <span className="truncate">{t.callingWorkspace}</span>
        </Link>
        <Link
          href="/tasks"
          className={cn(
            "flex flex-col items-center justify-center py-1 rounded transition-colors text-[10px]",
            pathname.startsWith("/tasks")
              ? "text-[#405B48] font-semibold"
              : "text-[#63655D] hover:text-[#111210]"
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
              ? "text-[#405B48] font-semibold"
              : "text-[#63655D] hover:text-[#111210]"
          )}
        >
          <Menu className="w-4 h-4 mb-0.5" />
          <span>{t.navigationHeader}</span>
        </button>
      </nav>
    </div>
  );
}
