import React from "react";

interface KpiCardProps {
  icon: React.ReactNode;
  iconBg: string;
  badgeText: string;
  badgeColor?: "green" | "red" | "teal" | "amber" | "indigo";
  value: string | number;
  label: string;
}

const BADGE_CLASSES: Record<NonNullable<KpiCardProps["badgeColor"]>, string> = {
  green: "text-[#244C3A]",
  red: "text-[#C96B50]",
  teal: "text-[#003B3B]",
  amber: "text-[#244C3A]",
  indigo: "text-[#C96B50]",
};

export default function KpiCard({
  icon,
  iconBg,
  badgeText,
  badgeColor = "green",
  value,
  label,
}: KpiCardProps) {
  return (
    <div className="rounded-2xl border border-[#C9C4BA]/70 bg-[#FFFFFF] p-4 shadow-[0_2px_10px_rgba(0,59,59,0.03)] transition hover:border-[#244C3A]/50">
      <div className="flex items-start justify-between gap-2">
        <div
          className={`flex h-9 w-9 items-center justify-center rounded-xl ${iconBg}`}
        >
          {icon}
        </div>
        <span
          className={`text-[11px] font-semibold ${BADGE_CLASSES[badgeColor]}`}
        >
          {badgeText}
        </span>
      </div>
      <div className="mt-4 text-2xl font-bold tracking-tight text-[#003B3B]">
        {value}
      </div>
      <div className="mt-0.5 text-xs font-medium text-[#244C3A]/75">{label}</div>
    </div>
  );
}
