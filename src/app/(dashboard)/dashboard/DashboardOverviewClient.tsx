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
  UserCheck,
  PhoneCall,
  Calendar,
  CheckSquare,
  KeyRound,
  Receipt,
  BarChart2,
  Settings,
  Layers,
  ArrowRight,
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

interface FunnelStepItem {
  id: string;
  label: string;
  order: number;
  category: string;
  count: number;
}

interface ActivityItem {
  id: string;
  createdAt: Date | string;
  description: string;
  user?: { name: string } | null;
}

interface FeatureFigures {
  staffCount: number;
  propertiesCount: number;
  totalLeadsCount: number;
  callLogsCount: number;
  siteVisitsCount: number;
  contactsCount: number;
  totalDealsCount: number;
  tasksCount: number;
  rentalsCount: number;
  expensesCount: number;
  expensesTotal: number;
}

interface DashboardOverviewClientProps {
  userName: string;
  isOwner: boolean;
  availablePropertiesCount: number;
  openLeadsCount: number;
  activeDealsCount: number;
  outstandingRent: number;
  funnelSteps: FunnelStepItem[];
  featureFigures?: FeatureFigures;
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
  funnelSteps,
  featureFigures,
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

      {/* 12-Step Sales Funnel Progress Overview */}
      <div className="bg-white rounded-2xl border border-slate-200/90 shadow-sm overflow-hidden p-5 sm:p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
          <div>
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-violet-600" />
              <h2 className="text-base font-bold text-slate-900 tracking-tight">
                Sales Funnel Steps
              </h2>
              <span className="text-xs px-2.5 py-0.5 rounded-full bg-violet-50 text-violet-700 font-semibold border border-violet-200">
                12 Steps
              </span>
            </div>
            <p className="text-xs text-slate-500 mt-0.5">
              Live customer pipeline tracking from initial capture to final possession
            </p>
          </div>
          <Link
            href="/leads"
            className="inline-flex items-center gap-1 text-xs font-semibold text-blue-600 hover:text-blue-700 hover:underline"
          >
            <span>Open Leads Funnel</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        {/* 12 Funnel Steps Responsive Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-2.5 pt-1">
          {funnelSteps.map((step) => {
            const hasLeads = step.count > 0;
            return (
              <Link
                key={step.id}
                href={`/leads?stage=${step.id}`}
                className={`group relative p-3 rounded-xl border transition-all text-left flex flex-col justify-between min-h-[92px] ${
                  hasLeads
                    ? "bg-slate-50/70 border-slate-200/90 hover:border-violet-300 hover:bg-violet-50/40 hover:shadow-sm"
                    : "bg-white border-slate-100 hover:border-slate-200 opacity-80"
                }`}
              >
                <div className="flex items-start justify-between gap-1">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 group-hover:text-violet-600 transition-colors">
                    Step {step.order}
                  </span>
                  <span
                    className={`text-xs px-2 py-0.5 rounded-full font-bold tabular-nums transition-colors ${
                      hasLeads
                        ? "bg-violet-600 text-white shadow-xs"
                        : "bg-slate-100 text-slate-400"
                    }`}
                  >
                    {step.count}
                  </span>
                </div>
                <div className="mt-2">
                  <div className="text-xs font-semibold text-slate-800 line-clamp-2 group-hover:text-violet-900 transition-colors">
                    {step.label.replace(/^\d+\.\s*/, "")}
                  </div>
                  <div className="text-[10px] text-slate-400 capitalize mt-0.5">
                    {step.category.toLowerCase()}
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
      </div>

      {/* EstateCore All Features Overview */}
      <div className="bg-white rounded-2xl border border-slate-200/90 shadow-sm overflow-hidden p-5 sm:p-6 space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-blue-600" />
              <h2 className="text-base font-bold text-slate-900 tracking-tight">
                All Features Overview
              </h2>
            </div>
            <p className="text-xs text-slate-500 mt-0.5">
              Quick access and tools across your real estate agency system
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3.5 pt-1">
          {/* Staff */}
          <Link
            href="/staff"
            className="p-3.5 rounded-xl border border-slate-200/80 bg-white hover:bg-slate-50/80 hover:border-blue-300 hover:shadow-xs transition-all group block"
          >
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-indigo-50 text-indigo-600 flex items-center justify-center group-hover:scale-105 transition-transform flex-shrink-0">
                <UserCheck className="w-5 h-5" />
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-1">
                  <span className="text-xs font-bold text-slate-900 group-hover:text-blue-600 truncate">Staff Team</span>
                  {featureFigures && (
                    <span className="text-[11px] font-bold text-indigo-700 bg-indigo-50 px-2 py-0.5 rounded-full border border-indigo-200/60 tabular-nums flex-shrink-0">
                      {featureFigures.staffCount}
                    </span>
                  )}
                </div>
                <p className="text-[11px] text-slate-500 truncate mt-0.5">
                  Staff accounts & permissions
                </p>
              </div>
            </div>
          </Link>

          {/* Properties & Inventory */}
          <Link
            href="/properties"
            className="p-3.5 rounded-xl border border-slate-200/80 bg-white hover:bg-slate-50/80 hover:border-blue-300 hover:shadow-xs transition-all group block"
          >
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center group-hover:scale-105 transition-transform flex-shrink-0">
                <Building2 className="w-5 h-5" />
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-1">
                  <span className="text-xs font-bold text-slate-900 group-hover:text-blue-600 truncate">Properties & Flats</span>
                  {featureFigures && (
                    <span className="text-[11px] font-bold text-blue-700 bg-blue-50 px-2 py-0.5 rounded-full border border-blue-200/60 tabular-nums flex-shrink-0">
                      {featureFigures.propertiesCount}
                    </span>
                  )}
                </div>
                <p className="text-[11px] text-slate-500 truncate mt-0.5">
                  Multi-floor units & bulk editor
                </p>
              </div>
            </div>
          </Link>

          {/* Leads Funnel */}
          <Link
            href="/leads"
            className="p-3.5 rounded-xl border border-slate-200/80 bg-white hover:bg-slate-50/80 hover:border-blue-300 hover:shadow-xs transition-all group block"
          >
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-violet-50 text-violet-600 flex items-center justify-center group-hover:scale-105 transition-transform flex-shrink-0">
                <Users className="w-5 h-5" />
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-1">
                  <span className="text-xs font-bold text-slate-900 group-hover:text-blue-600 truncate">Leads Funnel</span>
                  {featureFigures && (
                    <span className="text-[11px] font-bold text-violet-700 bg-violet-50 px-2 py-0.5 rounded-full border border-violet-200/60 tabular-nums flex-shrink-0">
                      {featureFigures.totalLeadsCount}
                    </span>
                  )}
                </div>
                <p className="text-[11px] text-slate-500 truncate mt-0.5">
                  12 pipeline stages & full history
                </p>
              </div>
            </div>
          </Link>

          {/* Calling Workspace */}
          <Link
            href="/calling"
            className="p-3.5 rounded-xl border border-slate-200/80 bg-white hover:bg-slate-50/80 hover:border-blue-300 hover:shadow-xs transition-all group block"
          >
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center group-hover:scale-105 transition-transform flex-shrink-0">
                <PhoneCall className="w-5 h-5" />
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-1">
                  <span className="text-xs font-bold text-slate-900 group-hover:text-blue-600 truncate">Phone Calling</span>
                  {featureFigures && (
                    <span className="text-[11px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200/60 tabular-nums flex-shrink-0">
                      {featureFigures.callLogsCount}
                    </span>
                  )}
                </div>
                <p className="text-[11px] text-slate-500 truncate mt-0.5">
                  Live dialer & call logs
                </p>
              </div>
            </div>
          </Link>

          {/* Site Visits */}
          <Link
            href="/site-visits"
            className="p-3.5 rounded-xl border border-slate-200/80 bg-white hover:bg-slate-50/80 hover:border-blue-300 hover:shadow-xs transition-all group block"
          >
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-teal-50 text-teal-600 flex items-center justify-center group-hover:scale-105 transition-transform flex-shrink-0">
                <Calendar className="w-5 h-5" />
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-1">
                  <span className="text-xs font-bold text-slate-900 group-hover:text-blue-600 truncate">Site Visits</span>
                  {featureFigures && (
                    <span className="text-[11px] font-bold text-teal-700 bg-teal-50 px-2 py-0.5 rounded-full border border-teal-200/60 tabular-nums flex-shrink-0">
                      {featureFigures.siteVisitsCount}
                    </span>
                  )}
                </div>
                <p className="text-[11px] text-slate-500 truncate mt-0.5">
                  Walkthroughs & outcomes
                </p>
              </div>
            </div>
          </Link>

          {/* Contacts Directory */}
          <Link
            href="/contacts"
            className="p-3.5 rounded-xl border border-slate-200/80 bg-white hover:bg-slate-50/80 hover:border-blue-300 hover:shadow-xs transition-all group block"
          >
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-sky-50 text-sky-600 flex items-center justify-center group-hover:scale-105 transition-transform flex-shrink-0">
                <Users className="w-5 h-5" />
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-1">
                  <span className="text-xs font-bold text-slate-900 group-hover:text-blue-600 truncate">Contacts</span>
                  {featureFigures && (
                    <span className="text-[11px] font-bold text-sky-700 bg-sky-50 px-2 py-0.5 rounded-full border border-sky-200/60 tabular-nums flex-shrink-0">
                      {featureFigures.contactsCount}
                    </span>
                  )}
                </div>
                <p className="text-[11px] text-slate-500 truncate mt-0.5">
                  Buyers, sellers, owners & tenants
                </p>
              </div>
            </div>
          </Link>

          {/* Deals & Bookings */}
          <Link
            href="/deals"
            className="p-3.5 rounded-xl border border-slate-200/80 bg-white hover:bg-slate-50/80 hover:border-blue-300 hover:shadow-xs transition-all group block"
          >
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-amber-50 text-amber-600 flex items-center justify-center group-hover:scale-105 transition-transform flex-shrink-0">
                <Briefcase className="w-5 h-5" />
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-1">
                  <span className="text-xs font-bold text-slate-900 group-hover:text-blue-600 truncate">Deals & Bookings</span>
                  {featureFigures && (
                    <span className="text-[11px] font-bold text-amber-700 bg-amber-50 px-2 py-0.5 rounded-full border border-amber-200/60 tabular-nums flex-shrink-0">
                      {featureFigures.totalDealsCount}
                    </span>
                  )}
                </div>
                <p className="text-[11px] text-slate-500 truncate mt-0.5">
                  Agreed prices & commissions
                </p>
              </div>
            </div>
          </Link>

          {/* Follow-ups & Tasks */}
          <Link
            href="/tasks"
            className="p-3.5 rounded-xl border border-slate-200/80 bg-white hover:bg-slate-50/80 hover:border-blue-300 hover:shadow-xs transition-all group block"
          >
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-cyan-50 text-cyan-600 flex items-center justify-center group-hover:scale-105 transition-transform flex-shrink-0">
                <CheckSquare className="w-5 h-5" />
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-1">
                  <span className="text-xs font-bold text-slate-900 group-hover:text-blue-600 truncate">Tasks & Follow-ups</span>
                  {featureFigures && (
                    <span className="text-[11px] font-bold text-cyan-700 bg-cyan-50 px-2 py-0.5 rounded-full border border-cyan-200/60 tabular-nums flex-shrink-0">
                      {featureFigures.tasksCount}
                    </span>
                  )}
                </div>
                <p className="text-[11px] text-slate-500 truncate mt-0.5">
                  Daily action queues & staff tasks
                </p>
              </div>
            </div>
          </Link>

          {/* Rentals & Tenants */}
          <Link
            href="/rentals"
            className="p-3.5 rounded-xl border border-slate-200/80 bg-white hover:bg-slate-50/80 hover:border-blue-300 hover:shadow-xs transition-all group block"
          >
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-orange-50 text-orange-600 flex items-center justify-center group-hover:scale-105 transition-transform flex-shrink-0">
                <KeyRound className="w-5 h-5" />
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-1">
                  <span className="text-xs font-bold text-slate-900 group-hover:text-blue-600 truncate">Rentals & Leases</span>
                  {featureFigures && (
                    <span className="text-[11px] font-bold text-orange-700 bg-orange-50 px-2 py-0.5 rounded-full border border-orange-200/60 tabular-nums flex-shrink-0">
                      {featureFigures.rentalsCount}
                    </span>
                  )}
                </div>
                <p className="text-[11px] text-slate-500 truncate mt-0.5">
                  Rent collection & agreements
                </p>
              </div>
            </div>
          </Link>

          {/* Agency Expenses */}
          <Link
            href="/expenses"
            className="p-3.5 rounded-xl border border-slate-200/80 bg-white hover:bg-slate-50/80 hover:border-blue-300 hover:shadow-xs transition-all group block"
          >
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-rose-50 text-rose-600 flex items-center justify-center group-hover:scale-105 transition-transform flex-shrink-0">
                <Receipt className="w-5 h-5" />
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-1">
                  <span className="text-xs font-bold text-slate-900 group-hover:text-blue-600 truncate">Expenses</span>
                  {featureFigures && (
                    <span className="text-[11px] font-bold text-rose-700 bg-rose-50 px-2 py-0.5 rounded-full border border-rose-200/60 tabular-nums flex-shrink-0">
                      {featureFigures.expensesCount}
                    </span>
                  )}
                </div>
                <p className="text-[11px] text-slate-500 truncate mt-0.5">
                  Marketing, fuel & office costs
                </p>
              </div>
            </div>
          </Link>

          {/* Reports & Analytics */}
          <Link
            href="/reports"
            className="p-3.5 rounded-xl border border-slate-200/80 bg-white hover:bg-slate-50/80 hover:border-blue-300 hover:shadow-xs transition-all group block"
          >
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-purple-50 text-purple-600 flex items-center justify-center group-hover:scale-105 transition-transform flex-shrink-0">
                <BarChart2 className="w-5 h-5" />
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-1">
                  <span className="text-xs font-bold text-slate-900 group-hover:text-blue-600 truncate">Reports & Stats</span>
                  <span className="text-[11px] font-bold text-purple-700 bg-purple-50 px-2 py-0.5 rounded-full border border-purple-200/60 tabular-nums flex-shrink-0">
                    Live
                  </span>
                </div>
                <p className="text-[11px] text-slate-500 truncate mt-0.5">
                  Financial & operational analytics
                </p>
              </div>
            </div>
          </Link>

          {/* Agency Settings */}
          <Link
            href="/settings"
            className="p-3.5 rounded-xl border border-slate-200/80 bg-white hover:bg-slate-50/80 hover:border-blue-300 hover:shadow-xs transition-all group block"
          >
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-slate-100 text-slate-600 flex items-center justify-center group-hover:scale-105 transition-transform flex-shrink-0">
                <Settings className="w-5 h-5" />
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-1">
                  <span className="text-xs font-bold text-slate-900 group-hover:text-blue-600 truncate">Settings</span>
                  <span className="text-[11px] font-bold text-slate-600 bg-slate-100 px-2 py-0.5 rounded-full border border-slate-200/80 tabular-nums flex-shrink-0">
                    Admin
                  </span>
                </div>
                <p className="text-[11px] text-slate-500 truncate mt-0.5">
                  Agency profile & configurations
                </p>
              </div>
            </div>
          </Link>
        </div>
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
