import React from "react";
import { cn } from "@/lib/utils";

interface BadgeProps {
  status: string;
  className?: string;
}

export function StatusBadge({ status, className }: BadgeProps) {
  const normalized = status.toUpperCase().replace(/\s+/g, "_");

  let styles = "bg-slate-100 text-slate-700 border-slate-200";

  switch (normalized) {
    case "AVAILABLE":
    case "CLOSED":
    case "CLOSED_WON":
    case "ACTIVE":
    case "COMPLETED":
    case "CONVERTED":
    case "QUALIFIED":
    case "SALES_READY":
    case "POSSESSION_CLOSED":
      styles = "bg-emerald-50 text-emerald-700 border-emerald-200/80 font-medium";
      break;

    case "NEGOTIATION":
    case "FOLLOW_UP_NEGOTIATION":
    case "SITE_VISIT":
    case "SITE_VISIT_SCHEDULED":
    case "SITE_VISIT_COMPLETED":
    case "VISIT_SCHEDULED":
    case "VISIT_COMPLETED":
    case "BOOKING_IN_PROGRESS":
    case "QUALIFICATION":
    case "IN_PROGRESS":
    case "PENDING":
    case "ON_HOLD":
      styles = "bg-amber-50 text-amber-700 border-amber-200/80 font-medium";
      break;

    case "BOOKED":
    case "NEW":
    case "NEW_LEAD":
    case "ATTEMPTING_CONTACT":
    case "CONTACTED":
    case "AGREEMENT_COLLECTIONS":
      styles = "bg-blue-50 text-blue-700 border-blue-200/80 font-medium";
      break;

    case "SOLD":
      styles = "bg-purple-50 text-purple-700 border-purple-200/80 font-semibold";
      break;

    case "OVERDUE":
    case "HIGH":
    case "CANCELLED":
    case "INACTIVE":
    case "TERMINATED":
    case "LOST":
    case "CLOSED_LOST":
    case "NO_SHOW":
      styles = "bg-rose-50 text-rose-700 border-rose-200/80 font-medium";
      break;

    default:
      styles = "bg-slate-100 text-slate-600 border-slate-200 font-medium";
  }

  const label = status.replace(/_/g, " ").toLowerCase();
  const formattedLabel = label.charAt(0).toUpperCase() + label.slice(1);

  return (
    <span
      className={cn(
        "inline-flex items-center px-2 py-0.5 rounded text-[11px] font-medium border tracking-normal select-none depth-badge transition-transform active:scale-95",
        styles,
        className
      )}
    >
      {formattedLabel}
    </span>
  );
}

export function PageHeader({
  title,
  subtitle,
  actions,
}: {
  title: string;
  subtitle?: string;
  actions?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pb-5 border-b border-[#E7E5DE]">
      <div>
        <h1 className="text-2xl font-medium tracking-tight text-[#111210]">
          {title}
        </h1>
        {subtitle && (
          <p className="text-xs text-[#4B4D46] mt-0.5 leading-normal">
            {subtitle}
          </p>
        )}
      </div>
      {actions && (
        <div className="flex items-center gap-2 self-start sm:self-auto">
          {actions}
        </div>
      )}
    </div>
  );
}
