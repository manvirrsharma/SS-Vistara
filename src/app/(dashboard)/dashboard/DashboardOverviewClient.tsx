"use client";

import Link from "next/link";
import { formatCurrency, formatDate } from "@/lib/utils";
import { StatusBadge } from "@/components/StatusBadge";
import { useLanguage } from "@/lib/LanguageContext";
import { LanguageSwitcher } from "@/components/LanguageSwitcher";
import {
  Plus,
  Users,
  Building2,
  Briefcase,
  Wallet,
  TrendingUp,
  Clock,
  ArrowUpRight,
  ShieldCheck,
} from "lucide-react";

interface FollowUpItem {
  id: string;
  description: string;
  dueDate: Date | string;
  actionType: string;
  assignedTo?: { name: string } | null;
  lead?: {
    id: string;
    contact: { id: string; name: string; phone: string };
  } | null;
}

interface SiteVisitItem {
  id: string;
  scheduledDate: Date | string;
  property: { id: string; name: string; locality: string | null };
  lead: {
    contact: { name: string; phone: string };
  };
  staff: { name: string };
}

interface DealItem {
  id: string;
  status: string;
  agreedPrice: number | string | null;
  property: { name: string };
  buyer: { name: string; phone: string };
}

interface ActivityItem {
  id: string;
  createdAt: Date | string;
  description: string;
  user?: { name: string } | null;
}

interface DashboardOverviewClientProps {
  userName: string;
  isOwner: boolean;
  availablePropertiesCount: number;
  openLeadsCount: number;
  activeDealsCount: number;
  outstandingRent: number;
  pendingFollowUps: FollowUpItem[];
  upcomingSiteVisits: SiteVisitItem[];
  activeDeals: DealItem[];
  recentActivities: ActivityItem[];
}

export function DashboardOverviewClient({
  userName,
  isOwner,
  availablePropertiesCount,
  openLeadsCount,
  activeDealsCount,
  outstandingRent,
  pendingFollowUps,
  upcomingSiteVisits,
  activeDeals,
  recentActivities,
}: DashboardOverviewClientProps) {
  const { t } = useLanguage();
  const now = new Date();

  return (
    <div className="space-y-7">
      {/* Vibrant Header matching reference */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-2">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
              Admin Dashboard
            </h1>
          </div>
          <p className="text-xs sm:text-sm text-slate-500 mt-1 flex items-center gap-1.5 font-medium">
            <ShieldCheck className="w-4 h-4 text-blue-600 inline" />
            Platform Overview & Analytics &bull; {formatDate(now)} &bull; {userName} ({isOwner ? t.agencyOwner : t.staffMember})
          </p>
        </div>

        <div className="flex items-center gap-2.5 w-full sm:w-auto">
          {/* Top Header Language Switcher */}
          <LanguageSwitcher compact={false} className="hidden sm:flex" />

          <Link
            href="/leads/new"
            className="flex-1 sm:flex-initial justify-center inline-flex items-center px-4 py-2 text-xs font-semibold text-slate-700 bg-white rounded-xl shadow-sm hover:bg-slate-50 border border-slate-200 transition-all hover:-translate-y-0.5"
          >
            <Plus className="w-4 h-4 mr-1 text-slate-500" />
            {t.captureLead}
          </Link>
          <Link
            href="/properties/new"
            className="flex-1 sm:flex-initial justify-center inline-flex items-center px-4 py-2 text-xs font-semibold text-white rounded-xl transition-all shadow-md shadow-blue-600/30 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 hover:-translate-y-0.5"
          >
            <Plus className="w-4 h-4 mr-1" />
            {t.addProperty}
          </Link>
        </div>
      </div>

      {/* Primary Vibrant Operational Metric Cards (Matching reference screenshot colors) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
        {/* Card 1: Vibrant Electric Blue (Active Units / Users) */}
        <Link
          href="/properties?status=AVAILABLE"
          className="relative overflow-hidden rounded-2xl p-5 text-white transition-all duration-200 hover:-translate-y-1 hover:shadow-xl shadow-lg bg-gradient-to-br from-[#2563EB] to-[#1D4ED8]"
        >
          <div className="flex items-center justify-between mb-4">
            <div className="w-10 h-10 rounded-xl bg-white/20 backdrop-blur-sm flex items-center justify-center text-white">
              <Building2 className="w-5 h-5" />
            </div>
            <span className="text-xs font-medium text-blue-100 bg-white/15 px-2.5 py-0.5 rounded-full">
              Active
            </span>
          </div>
          <div className="text-3xl font-extrabold tracking-tight tabular-nums">
            {availablePropertiesCount}
          </div>
          <div className="text-xs font-medium text-blue-100 mt-1 flex items-center justify-between">
            <span>{t.availableUnits}</span>
            <ArrowUpRight className="w-4 h-4 opacity-75" />
          </div>
        </Link>

        {/* Card 2: Vibrant Purple / Violet (Active Leads) */}
        <Link
          href="/leads"
          className="relative overflow-hidden rounded-2xl p-5 text-white transition-all duration-200 hover:-translate-y-1 hover:shadow-xl shadow-lg bg-gradient-to-br from-[#8B5CF6] to-[#7C3AED]"
        >
          <div className="flex items-center justify-between mb-4">
            <div className="w-10 h-10 rounded-xl bg-white/20 backdrop-blur-sm flex items-center justify-center text-white">
              <Users className="w-5 h-5" />
            </div>
            <span className="text-xs font-medium text-purple-100 bg-white/15 px-2.5 py-0.5 rounded-full">
              Pipeline
            </span>
          </div>
          <div className="text-3xl font-extrabold tracking-tight tabular-nums">
            {openLeadsCount}
          </div>
          <div className="text-xs font-medium text-purple-100 mt-1 flex items-center justify-between">
            <span>{t.activeLeads}</span>
            <ArrowUpRight className="w-4 h-4 opacity-75" />
          </div>
        </Link>

        {/* Card 3: Vibrant Emerald Green (Live Deals / Published) */}
        <Link
          href="/deals"
          className="relative overflow-hidden rounded-2xl p-5 text-white transition-all duration-200 hover:-translate-y-1 hover:shadow-xl shadow-lg bg-gradient-to-br from-[#10B981] to-[#059669]"
        >
          <div className="flex items-center justify-between mb-4">
            <div className="w-10 h-10 rounded-xl bg-white/20 backdrop-blur-sm flex items-center justify-center text-white">
              <Briefcase className="w-5 h-5" />
            </div>
            <span className="text-xs font-medium text-emerald-100 bg-white/15 px-2.5 py-0.5 rounded-full">
              Active
            </span>
          </div>
          <div className="text-3xl font-extrabold tracking-tight tabular-nums">
            {activeDealsCount}
          </div>
          <div className="text-xs font-medium text-emerald-100 mt-1 flex items-center justify-between">
            <span>{t.activeDeals}</span>
            <ArrowUpRight className="w-4 h-4 opacity-75" />
          </div>
        </Link>

        {/* Card 4: Vibrant Tangerine Orange (Outstanding Rent / Pending) */}
        <Link
          href="/rentals"
          className="relative overflow-hidden rounded-2xl p-5 text-white transition-all duration-200 hover:-translate-y-1 hover:shadow-xl shadow-lg bg-gradient-to-br from-[#F97316] to-[#EA580C]"
        >
          <div className="flex items-center justify-between mb-4">
            <div className="w-10 h-10 rounded-xl bg-white/20 backdrop-blur-sm flex items-center justify-center text-white">
              <Wallet className="w-5 h-5" />
            </div>
            <span className="text-xs font-medium text-orange-100 bg-white/15 px-2.5 py-0.5 rounded-full">
              Pending
            </span>
          </div>
          <div className="text-2xl sm:text-3xl font-extrabold tracking-tight tabular-nums truncate">
            {formatCurrency(outstandingRent)}
          </div>
          <div className="text-xs font-medium text-orange-100 mt-1 flex items-center justify-between">
            <span>{t.outstandingRent}</span>
            <ArrowUpRight className="w-4 h-4 opacity-75" />
          </div>
        </Link>
      </div>

      {/* Main Dual Operational Column Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column: Follow-ups Due (7 Cols) */}
        <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200/90 shadow-sm overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/60">
            <h2 className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-blue-600" />
              <Link
                href="/tasks"
                className="text-sm font-bold text-slate-800 hover:text-blue-600 transition-colors flex items-center gap-1 group"
              >
                <span>{t.followUpsDue}</span>
                <span className="text-xs opacity-0 group-hover:opacity-100 transition-opacity">&rarr;</span>
              </Link>
            </h2>
            <Link
              href="/tasks"
              className="text-xs text-blue-600 hover:text-blue-700 font-semibold"
            >
              {t.allTasks} &rarr;
            </Link>
          </div>

          {pendingFollowUps.length === 0 ? (
            <div className="p-8 text-center text-xs text-slate-400">
              {t.noFollowUpsDue}
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {pendingFollowUps.map((task) => (
                <div
                  key={task.id}
                  className="px-5 py-3.5 hover:bg-slate-50/80 transition-colors flex items-start justify-between gap-3"
                >
                  <div className="space-y-1 min-w-0">
                    <div className="text-[13px] font-semibold text-slate-800 truncate">
                      {task.description}
                    </div>
                    <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                      <span className="text-amber-600 font-semibold whitespace-nowrap bg-amber-50 px-2 py-0.5 rounded-md border border-amber-200/60">
                        {formatDate(task.dueDate)}
                      </span>
                      <span>&bull;</span>
                      <span className="truncate">{t.assigned}: <strong className="text-slate-700 font-medium">{task.assignedTo?.name}</strong></span>
                      {task.lead && (
                        <>
                          <span>&bull;</span>
                          <Link
                            href={`/leads/${task.lead.id}`}
                            className="text-blue-600 font-medium hover:underline truncate"
                          >
                            {task.lead.contact.name}
                          </Link>
                        </>
                      )}
                    </div>
                  </div>
                  <span className="text-[11px] px-2.5 py-1 bg-slate-100 border border-slate-200/80 rounded-lg text-slate-600 font-medium whitespace-nowrap flex-shrink-0">
                    {task.actionType}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Right Column: Upcoming Site Visits (5 Cols) */}
        <div className="lg:col-span-5 bg-white rounded-2xl border border-slate-200/90 shadow-sm overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/60">
            <h2 className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-emerald-500" />
              <Link
                href="/site-visits"
                className="text-sm font-bold text-slate-800 hover:text-emerald-600 transition-colors flex items-center gap-1 group"
              >
                <span>{t.upcomingSiteVisits}</span>
                <span className="text-xs opacity-0 group-hover:opacity-100 transition-opacity">&rarr;</span>
              </Link>
            </h2>
            <Link
              href="/leads"
              className="text-xs text-blue-600 hover:text-blue-700 font-semibold"
            >
              {t.pipeline} &rarr;
            </Link>
          </div>

          {upcomingSiteVisits.length === 0 ? (
            <div className="p-8 text-center text-xs text-slate-400">
              {t.noUpcomingVisits}
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {upcomingSiteVisits.map((visit) => (
                <div key={visit.id} className="px-5 py-3.5 hover:bg-slate-50/80 text-xs space-y-1.5 transition-colors">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-slate-800 truncate">
                      {visit.property.name}
                    </span>
                    <span className="text-[11px] text-emerald-700 font-semibold bg-emerald-50 px-2 py-0.5 rounded-md border border-emerald-200 whitespace-nowrap flex-shrink-0">
                      {formatDate(visit.scheduledDate)}
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-slate-500 text-[11px]">
                    <span className="truncate pr-1">{t.buyer}: <strong className="text-slate-700 font-medium">{visit.lead.contact.name}</strong></span>
                    <span className="truncate pl-1 flex-shrink-0">{t.staffRole}: {visit.staff.name}</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Operational Pipeline & Recent Activity Stream */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Active Deals Progress */}
        <div className="lg:col-span-6 bg-white rounded-2xl border border-slate-200/90 shadow-sm overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/60">
            <h2 className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-indigo-500" />
              <Link
                href="/deals"
                className="text-sm font-bold text-slate-800 hover:text-indigo-600 transition-colors flex items-center gap-1 group"
              >
                <span>{t.dealsInProgress}</span>
                <span className="text-xs opacity-0 group-hover:opacity-100 transition-opacity">&rarr;</span>
              </Link>
            </h2>
            <Link
              href="/deals"
              className="text-xs text-blue-600 hover:text-blue-700 font-semibold"
            >
              {t.allDeals} &rarr;
            </Link>
          </div>

          {activeDeals.length === 0 ? (
            <div className="p-8 text-center text-xs text-slate-400">
              {t.noActiveDeals}
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {activeDeals.map((deal) => (
                <Link
                  key={deal.id}
                  href={`/deals/${deal.id}`}
                  className="block px-5 py-3.5 hover:bg-slate-50/80 transition-all group"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[13px] font-semibold text-slate-800 truncate group-hover:text-blue-600 transition-colors">
                      {deal.property.name}
                    </span>
                    <StatusBadge status={deal.status} className="flex-shrink-0" />
                  </div>
                  <div className="flex items-center justify-between text-xs text-slate-500 mt-1 gap-2">
                    <span className="truncate">{t.buyer}: <strong className="text-slate-700 font-medium">{deal.buyer.name}</strong></span>
                    <span className="tabular-nums font-bold text-slate-900 whitespace-nowrap flex-shrink-0">
                      {deal.agreedPrice
                        ? formatCurrency(Number(deal.agreedPrice))
                        : t.inNegotiation}
                    </span>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>

        {/* Real Activity Stream */}
        <div className="lg:col-span-6 bg-white rounded-2xl border border-slate-200/90 shadow-sm overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-100 bg-slate-50/60">
            <h2 className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-violet-500" />
              <Link
                href="/calling"
                className="text-sm font-bold text-slate-800 hover:text-violet-600 transition-colors flex items-center gap-1 group"
              >
                <span>{t.recentActivityStream}</span>
                <span className="text-xs opacity-0 group-hover:opacity-100 transition-opacity">&rarr;</span>
              </Link>
            </h2>
          </div>

          <div className="divide-y divide-slate-100">
            {recentActivities.map((act) => (
              <div
                key={act.id}
                className="px-5 py-3 text-xs flex items-center justify-between hover:bg-slate-50/80 transition-colors gap-2"
              >
                <div className="flex items-center space-x-2 text-slate-800 truncate min-w-0 pr-1">
                  <span className="font-semibold text-blue-600 flex-shrink-0">
                    {act.user?.name || t.system}
                  </span>
                  <span className="text-slate-400 flex-shrink-0">&mdash;</span>
                  <span className="truncate text-slate-600 font-medium">{act.description}</span>
                </div>
                <span className="text-[11px] text-slate-400 whitespace-nowrap ml-1 flex-shrink-0">
                  {formatDate(act.createdAt)}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
