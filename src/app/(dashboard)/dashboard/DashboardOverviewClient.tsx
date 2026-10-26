"use client";

import Link from "next/link";
import { formatCurrency, formatDate } from "@/lib/utils";
import { StatusBadge } from "@/components/StatusBadge";
import { useLanguage } from "@/lib/LanguageContext";
import { LanguageSwitcher } from "@/components/LanguageSwitcher";
import { Plus } from "lucide-react";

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
      {/* Editorial Header */}
      <div className="flex flex-col sm:flex-row sm:items-baseline sm:justify-between gap-3 pb-4 border-b border-[#E7E5DE]">
        <div>
          <h1 className="text-xl sm:text-2xl font-normal text-[#111210] tracking-tight">
            {t.dailyOperationsOverview}
          </h1>
          <p className="text-xs text-[#4B4D46] mt-0.5">
            {formatDate(now)} &bull; {userName} ({isOwner ? t.agencyOwner : t.staffMember})
          </p>
        </div>

        <div className="flex items-center gap-2 w-full sm:w-auto">
          {/* Top Header Language Switcher */}
          <LanguageSwitcher compact={false} className="hidden sm:flex" />

          <Link
            href="/leads/new"
            className="flex-1 sm:flex-initial justify-center inline-flex items-center px-3 py-2 sm:py-1.5 text-xs font-medium text-[#111210] rounded transition-all btn-3d-secondary border border-[#E7E5DE]"
          >
            <Plus className="w-3.5 h-3.5 mr-1 text-[#4B4D46]" />
            {t.captureLead}
          </Link>
          <Link
            href="/properties/new"
            className="flex-1 sm:flex-initial justify-center inline-flex items-center px-3 py-2 sm:py-1.5 text-xs font-medium text-white rounded transition-all btn-3d-primary"
          >
            <Plus className="w-3.5 h-3.5 mr-1" />
            {t.addProperty}
          </Link>
        </div>
      </div>

      {/* 3D Elevated Section: 4 Core Operational Metrics */}
      <div className="depth-card rounded-lg border border-[#E7E5DE] divide-y sm:divide-y-0 sm:divide-x divide-[#E7E5DE] grid grid-cols-2 lg:grid-cols-4 overflow-hidden">
        {/* Metric 1 */}
        <Link
          href="/properties?status=AVAILABLE"
          className="p-3.5 sm:p-5 depth-stat-tile group transition-all block hover:bg-white"
        >
          <div className="text-[11px] sm:text-[12px] text-[#4B4D46] font-normal group-hover:text-[#405B48] flex items-center justify-between">
            <span>{t.availableUnits}</span>
            <span className="text-[11px] opacity-0 group-hover:opacity-100 transition-opacity">&rarr;</span>
          </div>
          <div className="text-xl sm:text-2xl font-semibold text-[#111210] mt-0.5 sm:mt-1 tabular-nums group-hover:translate-x-0.5 transition-transform">
            {availablePropertiesCount}
          </div>
          <div className="text-[10px] sm:text-[11px] text-[#63655D] mt-0.5">{t.readyForBooking}</div>
        </Link>

        {/* Metric 2 */}
        <Link
          href="/leads"
          className="p-3.5 sm:p-5 depth-stat-tile group transition-all block hover:bg-white"
        >
          <div className="text-[11px] sm:text-[12px] text-[#4B4D46] font-normal group-hover:text-[#405B48] flex items-center justify-between">
            <span>{t.activeLeads}</span>
            <span className="text-[11px] opacity-0 group-hover:opacity-100 transition-opacity">&rarr;</span>
          </div>
          <div className="text-xl sm:text-2xl font-semibold text-[#111210] mt-0.5 sm:mt-1 tabular-nums group-hover:translate-x-0.5 transition-transform">
            {openLeadsCount}
          </div>
          <div className="text-[10px] sm:text-[11px] text-[#63655D] mt-0.5">{t.inSalesPipeline}</div>
        </Link>

        {/* Metric 3 */}
        <Link
          href="/deals"
          className="p-3.5 sm:p-5 depth-stat-tile group transition-all block hover:bg-white"
        >
          <div className="text-[11px] sm:text-[12px] text-[#4B4D46] font-normal group-hover:text-[#405B48] flex items-center justify-between">
            <span>{t.activeDeals}</span>
            <span className="text-[11px] opacity-0 group-hover:opacity-100 transition-opacity">&rarr;</span>
          </div>
          <div className="text-xl sm:text-2xl font-semibold text-[#111210] mt-0.5 sm:mt-1 tabular-nums group-hover:translate-x-0.5 transition-transform">
            {activeDealsCount}
          </div>
          <div className="text-[10px] sm:text-[11px] text-[#63655D] mt-0.5">{t.dealsAndNegotiations}</div>
        </Link>

        {/* Metric 4 */}
        <Link
          href="/rentals"
          className="p-3.5 sm:p-5 depth-stat-tile group transition-all block hover:bg-white"
        >
          <div className="text-[11px] sm:text-[12px] text-[#4B4D46] font-normal group-hover:text-[#405B48] flex items-center justify-between">
            <span>{t.outstandingRent}</span>
            <span className="text-[11px] opacity-0 group-hover:opacity-100 transition-opacity">&rarr;</span>
          </div>
          <div className="text-xl sm:text-2xl font-semibold text-[#111210] mt-0.5 sm:mt-1 tabular-nums truncate group-hover:translate-x-0.5 transition-transform">
            {formatCurrency(outstandingRent)}
          </div>
          <div className="text-[10px] sm:text-[11px] text-[#63655D] mt-0.5">{t.dueForCurrentMonth}</div>
        </Link>
      </div>

      {/* Main Dual Operational Column Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column: Follow-ups Due (7 Cols) */}
        <div className="lg:col-span-7 depth-card rounded-lg border border-[#E7E5DE] overflow-hidden">
          <div className="px-5 py-3.5 border-b border-[#E7E5DE] flex items-center justify-between bg-gradient-to-b from-white to-[#FAF9F5]/40 shadow-[inset_0_1px_0_rgba(255,255,255,1)]">
            <h2>
              <Link
                href="/tasks"
                className="text-sm font-medium text-[#111210] hover:text-[#405B48] transition-colors flex items-center gap-1 group"
              >
                <span>{t.followUpsDue}</span>
                <span className="text-xs opacity-0 group-hover:opacity-100 transition-opacity">&rarr;</span>
              </Link>
            </h2>
            <Link
              href="/tasks"
              className="text-xs text-[#405B48] hover:text-[#344A3A] font-medium"
            >
              {t.allTasks} &rarr;
            </Link>
          </div>

          {pendingFollowUps.length === 0 ? (
            <div className="p-8 text-center text-xs text-[#4B4D46]">
              {t.noFollowUpsDue}
            </div>
          ) : (
            <div className="divide-y divide-[#E7E5DE]">
              {pendingFollowUps.map((task) => (
                <div
                  key={task.id}
                  className="px-4 sm:px-5 py-3 hover:bg-[#FAF9F5] transition-colors flex items-start justify-between gap-3"
                >
                  <div className="space-y-1 min-w-0">
                    <div className="text-[13px] font-medium text-[#111210] truncate">
                      {task.description}
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5 sm:gap-2 text-xs text-[#4B4D46]">
                      <span className="text-[#986C2D] font-medium whitespace-nowrap">{formatDate(task.dueDate)}</span>
                      <span>&bull;</span>
                      <span className="truncate">{t.assigned}: {task.assignedTo?.name}</span>
                      {task.lead && (
                        <>
                          <span>&bull;</span>
                          <Link
                            href={`/leads/${task.lead.id}`}
                            className="text-[#111210] font-medium hover:text-[#405B48] truncate"
                          >
                            {task.lead.contact.name}
                          </Link>
                        </>
                      )}
                    </div>
                  </div>
                  <span className="text-[10px] sm:text-[11px] px-1.5 sm:px-2 py-0.5 bg-[#FAF9F5] border border-[#E7E5DE] rounded text-[#4B4D46] whitespace-nowrap flex-shrink-0">
                    {task.actionType}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Right Column: Upcoming Site Visits (5 Cols) */}
        <div className="lg:col-span-5 depth-card rounded-lg border border-[#E7E5DE] overflow-hidden">
          <div className="px-4 sm:px-5 py-3.5 border-b border-[#E7E5DE] flex items-center justify-between bg-gradient-to-b from-white to-[#FAF9F5]/40 shadow-[inset_0_1px_0_rgba(255,255,255,1)]">
            <h2>
              <Link
                href="/site-visits"
                className="text-sm font-medium text-[#111210] hover:text-[#405B48] transition-colors flex items-center gap-1 group"
              >
                <span>{t.upcomingSiteVisits}</span>
                <span className="text-xs opacity-0 group-hover:opacity-100 transition-opacity">&rarr;</span>
              </Link>
            </h2>
            <Link
              href="/leads"
              className="text-xs text-[#405B48] hover:text-[#344A3A] font-medium"
            >
              {t.pipeline} &rarr;
            </Link>
          </div>

          {upcomingSiteVisits.length === 0 ? (
            <div className="p-8 text-center text-xs text-[#4B4D46]">
              {t.noUpcomingVisits}
            </div>
          ) : (
            <div className="divide-y divide-[#E7E5DE]">
              {upcomingSiteVisits.map((visit) => (
                <div key={visit.id} className="px-4 sm:px-5 py-3 hover:bg-[#FAF9F5] text-xs space-y-1 transition-colors">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-medium text-[#111210] truncate">
                      {visit.property.name}
                    </span>
                    <span className="text-[11px] text-[#405B48] font-medium whitespace-nowrap flex-shrink-0">
                      {formatDate(visit.scheduledDate)}
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-[#4B4D46] text-[11px]">
                    <span className="truncate pr-1">{t.buyer}: {visit.lead.contact.name}</span>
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
        <div className="lg:col-span-6 depth-card rounded-lg border border-[#E7E5DE] overflow-hidden">
          <div className="px-4 sm:px-5 py-3.5 border-b border-[#E7E5DE] flex items-center justify-between bg-gradient-to-b from-white to-[#FAF9F5]/40 shadow-[inset_0_1px_0_rgba(255,255,255,1)]">
            <h2>
              <Link
                href="/deals"
                className="text-sm font-medium text-[#111210] hover:text-[#405B48] transition-colors flex items-center gap-1 group"
              >
                <span>{t.dealsInProgress}</span>
                <span className="text-xs opacity-0 group-hover:opacity-100 transition-opacity">&rarr;</span>
              </Link>
            </h2>
            <Link
              href="/deals"
              className="text-xs text-[#405B48] hover:text-[#344A3A] font-medium"
            >
              {t.allDeals} &rarr;
            </Link>
          </div>

          {activeDeals.length === 0 ? (
            <div className="p-8 text-center text-xs text-[#4B4D46]">
              {t.noActiveDeals}
            </div>
          ) : (
            <div className="divide-y divide-[#E7E5DE]">
              {activeDeals.map((deal) => (
                <Link
                  key={deal.id}
                  href={`/deals/${deal.id}`}
                  className="block px-4 sm:px-5 py-3 hover:bg-[#FAF9F5] transition-all group"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[13px] font-medium text-[#111210] truncate group-hover:text-[#405B48] transition-colors">
                      {deal.property.name}
                    </span>
                    <StatusBadge status={deal.status} className="flex-shrink-0" />
                  </div>
                  <div className="flex items-center justify-between text-xs text-[#4B4D46] mt-1 gap-2">
                    <span className="truncate">{t.buyer}: {deal.buyer.name}</span>
                    <span className="tabular-nums font-medium text-[#111210] whitespace-nowrap flex-shrink-0">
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
        <div className="lg:col-span-6 depth-card rounded-lg border border-[#E7E5DE] overflow-hidden">
          <div className="px-4 sm:px-5 py-3.5 border-b border-[#E7E5DE] bg-gradient-to-b from-white to-[#FAF9F5]/40 shadow-[inset_0_1px_0_rgba(255,255,255,1)]">
            <h2>
              <Link
                href="/calling"
                className="text-sm font-medium text-[#111210] hover:text-[#405B48] transition-colors flex items-center gap-1 group"
              >
                <span>{t.recentActivityStream}</span>
                <span className="text-xs opacity-0 group-hover:opacity-100 transition-opacity">&rarr;</span>
              </Link>
            </h2>
          </div>

          <div className="divide-y divide-[#E7E5DE]">
            {recentActivities.map((act) => (
              <div
                key={act.id}
                className="px-4 sm:px-5 py-2.5 text-xs flex items-center justify-between hover:bg-[#FAF9F5] transition-colors gap-2"
              >
                <div className="flex items-center space-x-1.5 sm:space-x-2 text-[#111210] truncate min-w-0 pr-1">
                  <span className="font-medium text-[#405B48] flex-shrink-0">
                    {act.user?.name || t.system}
                  </span>
                  <span className="text-[#4B4D46] flex-shrink-0">&mdash;</span>
                  <span className="truncate">{act.description}</span>
                </div>
                <span className="text-[10px] sm:text-[11px] text-[#63655D] whitespace-nowrap ml-1 flex-shrink-0">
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
