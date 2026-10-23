"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import { hasPermission } from "@/lib/permissions";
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

  const navigation = [
    { name: "Dashboard", href: "/dashboard", icon: LayoutDashboard },
    { name: "Projects", href: "/projects", icon: FolderKanban },
    { name: "Properties & Units", href: "/properties", icon: Building2 },
    { name: "Sales Funnel", href: "/leads", icon: Users },
    { name: "Calling Workspace", href: "/calling", icon: PhoneCall },
    { name: "Site Visits", href: "/site-visits", icon: Calendar },
    { name: "Contacts", href: "/contacts", icon: Users },
    { name: "Deals & Bookings", href: "/deals", icon: Briefcase },
    { name: "Follow-ups & Tasks", href: "/tasks", icon: CheckSquare },
    { name: "Rentals", href: "/rentals", icon: KeyRound },
    { name: "Expenses", href: "/expenses", icon: Receipt },
    ...(hasPermission(user.role, "financial_reports", "view") || hasPermission(user.role, "operational_reports", "view")
      ? [{ name: "Reports", href: "/reports", icon: BarChart2 }]
      : []),
    ...(hasPermission(user.role, "staff", "view")
      ? [{ name: "Staff", href: "/staff", icon: UserCheck }]
      : []),
    { name: "Settings", href: "/settings", icon: Settings },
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
            {user.role === "OWNER" ? "Owner" : "Staff"}
          </span>
        </div>
        <div className="flex items-center gap-2">
          <Link
            href="/leads/new"
            className="p-1.5 text-[#405B48] hover:bg-[#EDF2EC] rounded border border-[#D0DEC4] bg-white transition text-xs flex items-center"
            title="Quick Capture Lead"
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
              <div className="text-[11px] font-semibold uppercase tracking-wider text-[#63655D] mb-2 px-1">
                Navigation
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
                      key={item.name}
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
                {loggingOut ? "Exiting..." : "Sign Out"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Desktop Left Sidebar (Compact, 230px, restrained) */}
      <aside className="hidden md:flex flex-col w-[230px] bg-white border-r border-[#E7E5DE] flex-shrink-0 min-h-screen sticky top-0 h-screen">
        {/* Wordmark Agency Identity */}
        <div className="px-5 py-4 border-b border-[#E7E5DE] flex items-center justify-between">
          <div>
            <div className="text-sm font-semibold tracking-tight text-[#111210] font-sans">
              EstateCore
            </div>
            <div className="text-[11px] text-[#4B4D46] font-normal tracking-normal">
              Agency Management
            </div>
          </div>
          <span className="text-[10px] uppercase font-medium text-[#4B4D46] bg-[#F2F0EB] px-1.5 py-0.5 rounded border border-[#E7E5DE]">
            Internal
          </span>
        </div>

        {/* Navigation links */}
        <div className="flex-1 px-3 py-3 space-y-0.5 overflow-y-auto">
          {navigation.map((item) => {
            const active =
              item.href === "/dashboard"
                ? pathname === "/dashboard"
                : pathname.startsWith(item.href);
            const Icon = item.icon;
            return (
              <Link
                key={item.name}
                href={item.href}
                className={cn(
                  "flex items-center px-2.5 py-2 text-[13px] rounded transition-colors group",
                  active
                    ? "bg-[#EDF2EC] text-[#2C4233] font-medium"
                    : "text-[#4B4D46] hover:text-[#111210] hover:bg-[#FAF9F5]"
                )}
              >
                <Icon
                  className={cn(
                    "w-4 h-4 mr-2.5 flex-shrink-0 transition-opacity",
                    active ? "text-[#2C4233] opacity-100" : "text-[#4B4D46] opacity-70 group-hover:opacity-100"
                  )}
                />
                <span>{item.name}</span>
              </Link>
            );
          })}
        </div>

        {/* Staff / Owner Profile Area */}
        <div className="p-3 border-t border-[#E7E5DE] bg-[#FAF9F5]">
          <div className="px-2 py-1.5">
            <div className="text-xs font-medium text-[#111210] truncate">{user.name}</div>
            <div className="text-[11px] text-[#4B4D46] truncate">
              {user.jobTitle || user.email}
            </div>
            <div className="mt-1 flex items-center justify-between">
              <span className="text-[10px] text-[#405B48] font-medium bg-[#EDF2EC] px-1.5 py-0.2 rounded border border-[#D0DEC4]">
                {user.role === "OWNER" ? "Owner" : "Staff"}
              </span>
              <button
                onClick={handleLogout}
                disabled={loggingOut}
                className="text-[11px] text-[#4B4D46] hover:text-[#A5423B] transition cursor-pointer"
              >
                {loggingOut ? "Exiting..." : "Log out"}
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
          <span>Home</span>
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
          <span>Leads</span>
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
          <span>Calling</span>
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
          <span>Tasks</span>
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
          <span>Menu</span>
        </button>
      </nav>
    </div>
  );
}
