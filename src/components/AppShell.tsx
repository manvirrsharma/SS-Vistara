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
      <div className="md:hidden flex items-center justify-between px-4 py-3 bg-white border-b border-[#E7E5DE] sticky top-0 z-40">
        <div className="flex items-center space-x-2">
          <span className="font-serif text-base font-medium tracking-tight text-[#111210]">
            EstateCore
          </span>
          <span className="text-[11px] text-[#4B4D46] font-sans">Agency Operations</span>
        </div>
        <button
          onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
          className="p-1.5 text-[#4B4D46] hover:text-[#111210] rounded border border-[#E7E5DE] bg-[#FAF9F5]"
        >
          {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>
      </div>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="md:hidden fixed inset-x-0 top-[49px] bottom-0 z-40 bg-white p-4 flex flex-col justify-between overflow-y-auto border-b border-[#E7E5DE]">
          <nav className="space-y-0.5">
            {navigation.map((item) => {
              const active = pathname.startsWith(item.href);
              const Icon = item.icon;
              return (
                <Link
                  key={item.name}
                  href={item.href}
                  onClick={() => setMobileMenuOpen(false)}
                  className={cn(
                    "flex items-center px-3 py-2 text-xs font-medium rounded transition-colors",
                    active
                      ? "bg-[#EDF2EC] text-[#2C4233] font-semibold"
                      : "text-[#4B4D46] hover:text-[#111210] hover:bg-[#FAF9F5]"
                  )}
                >
                  <Icon className="w-4 h-4 mr-2.5 opacity-70" />
                  {item.name}
                </Link>
              );
            })}
          </nav>

          <div className="pt-4 border-t border-[#E7E5DE] space-y-2">
            <div className="px-3">
              <div className="text-xs font-medium text-[#111210]">{user.name}</div>
              <div className="text-[11px] text-[#4B4D46]">{user.email}</div>
              <span className="inline-block mt-1 text-[10px] text-[#405B48] font-medium bg-[#EDF2EC] px-1.5 py-0.5 rounded">
                {user.role === "OWNER" ? "Agency Principal / Owner" : "Staff Member"}
              </span>
            </div>
            <button
              onClick={handleLogout}
              className="w-full flex items-center px-3 py-2 text-xs text-[#A5423B] hover:bg-[#FBF1F0] rounded transition"
            >
              <LogOut className="w-4 h-4 mr-2.5" />
              Sign Out
            </button>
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
      <main className="flex-1 flex flex-col min-h-screen bg-[#F7F6F2] overflow-x-hidden">
        <div className="p-5 sm:p-7 lg:p-8 max-w-[1300px] w-full mx-auto flex-1">
          {children}
        </div>
      </main>
    </div>
  );
}
