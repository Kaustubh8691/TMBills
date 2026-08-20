"use client";

import type { CSSProperties } from "react";
import { OrderStats } from "@/types/order";

const cardConfig = [
  {
    label: "Total Orders",
    key: "total" as const,
    accent: "#4f46e5",
    icon: "📦",
  },
  {
    label: "PLACED",
    key: "placed" as const,
    accent: "#d97706",
    icon: "🕐",
  },
  {
    label: "PREPARING",
    key: "preparing" as const,
    accent: "#2563eb",
    icon: "👨‍🍳",
  },
  {
    label: "COMPLETED",
    key: "completed" as const,
    accent: "#059669",
    icon: "✅",
  },
];

export function SummaryCards({ stats }: { stats: OrderStats }) {
  return (
    <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
      {cardConfig.map((card) => (
        <div
          key={card.label}
          className="stat-card"
          style={{ "--stat-accent": card.accent } as CSSProperties}
        >
          <div className="flex items-start justify-between">
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
              {card.label}
            </p>
            <span className="text-lg opacity-80">{card.icon}</span>
          </div>
          <p className="mt-2 text-3xl font-bold tracking-tight text-slate-900">
            {stats[card.key]}
          </p>
        </div>
      ))}
    </div>
  );
}
