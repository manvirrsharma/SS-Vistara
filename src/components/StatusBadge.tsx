import React from "react";
import { cn } from "@/lib/utils";

interface BadgeProps {
  status: string;
  className?: string;
}

export function StatusBadge({ status, className }: BadgeProps) {
  const normalized = status.toUpperCase().replace(/\s+/g, "_");

  let styles = "bg-[#F2F0EB] text-[#4B4D46] border-[#E7E5DE]";

  switch (normalized) {
    case "AVAILABLE":
    case "CLOSED":
    case "CLOSED_WON":
    case "ACTIVE":
    case "COMPLETED":
    case "CONVERTED":
    case "QUALIFIED":
      styles = "bg-[#EDF2EC] text-[#2C4233] border-[#D0DEC4]";
      break;

    case "NEGOTIATION":
    case "FOLLOW_UP_NEGOTIATION":
    case "SITE_VISIT":
    case "SITE_VISIT_SCHEDULED":
    case "SITE_VISIT_COMPLETED":
    case "QUALIFICATION":
    case "IN_PROGRESS":
    case "PENDING":
    case "ON_HOLD":
      styles = "bg-[#F9F4EB] text-[#86591C] border-[#E8D9BD]";
      break;

    case "BOOKED":
    case "NEW":
    case "NEW_LEAD":
    case "CONTACTED":
      styles = "bg-[#EDF3F8] text-[#36516F] border-[#C8D9E8]";
      break;

    case "SOLD":
      styles = "bg-[#F4F3F0] text-[#111210] border-[#DDD9CE] font-semibold";
      break;

    case "OVERDUE":
    case "HIGH":
    case "CANCELLED":
    case "INACTIVE":
    case "TERMINATED":
    case "LOST":
    case "CLOSED_LOST":
    case "NO_SHOW":
      styles = "bg-[#FBF1F0] text-[#933730] border-[#EFC5C2]";
      break;

    default:
      styles = "bg-[#F4F3F0] text-[#3A3C36] border-[#E4E2DA]";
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
