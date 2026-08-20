"use client";

import type { CSSProperties } from "react";
import { useMemo } from "react";
import { useAnalytics } from "@/hooks/useAnalytics";
import { useCatalog } from "@/hooks/useCatalog";
import { Card } from "@/components/ui/Card";
import { PageHeader } from "@/components/ui/PageHeader";
import { formatCurrency } from "@/lib/format";

const metricConfig = [
  {
    label: "Orders Today",
    key: "orders",
    accent: "#4f46e5",
    icon: "📊",
  },
  {
    label: "Revenue",
    key: "revenue",
    accent: "#059669",
    icon: "💰",
  },
  {
    label: "Top Item",
    key: "topItem",
    accent: "#7c3aed",
    icon: "⭐",
  },
] as const;

export default function AnalyticsPage() {
  const { ordersPerDay, revenuePerStore, topItems } = useAnalytics();
  const { products, stores } = useCatalog();

  const productMap = useMemo(
    () => new Map(products.map((p) => [p.id, p.name])),
    [products]
  );
  const storeMap = useMemo(
    () => new Map(stores.map((s) => [s.id, s.name])),
    [stores]
  );

  const ordersToday = useMemo(() => {
    const today = new Date().toISOString().slice(0, 10);
    const row = ordersPerDay.data?.find((d) => d.date === today);
    return row?.orderCount ?? 0;
  }, [ordersPerDay.data]);

  const totalRevenue = useMemo(
    () => revenuePerStore.data?.reduce((sum, row) => sum + row.revenue, 0) ?? 0,
    [revenuePerStore.data]
  );

  const topItemName = useMemo(() => {
    const top = topItems.data?.[0];
    if (!top) return "N/A";
    return productMap.get(top.item_id) ?? top.item_id;
  }, [topItems.data, productMap]);

  const maxOrdersPerDay = useMemo(
    () =>
      Math.max(...(ordersPerDay.data?.map((d) => d.orderCount) ?? [1]), 1),
    [ordersPerDay.data]
  );

  const maxRevenue = useMemo(
    () =>
      Math.max(...(revenuePerStore.data?.map((r) => r.revenue) ?? [1]), 1),
    [revenuePerStore.data]
  );

  const metricValues = {
    orders: String(ordersToday),
    revenue: formatCurrency(totalRevenue),
    topItem: topItemName,
  };

  const isLoading =
    ordersPerDay.isLoading || revenuePerStore.isLoading || topItems.isLoading;

  if (isLoading) {
    return (
      <p className="loading-pulse py-12 text-center text-slate-500">
        Loading analytics...
      </p>
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Analytics"
        subtitle="Insights across stores, revenue, and top-selling items"
      />

      <div className="grid gap-4 sm:grid-cols-3">
        {metricConfig.map((metric) => (
          <div
            key={metric.key}
            className="stat-card"
            style={{ "--stat-accent": metric.accent } as CSSProperties}
          >
            <div className="flex items-start justify-between">
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                {metric.label}
              </p>
              <span className="text-lg">{metric.icon}</span>
            </div>
            <p className="mt-2 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
              {metricValues[metric.key]}
            </p>
          </div>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card padding="lg">
          <h2 className="mb-5 text-base font-bold text-slate-800">
            Orders Per Day
          </h2>
          <div className="space-y-4">
            {ordersPerDay.data?.map((row) => (
              <div key={row.date} className="space-y-1.5">
                <div className="flex items-center justify-between text-sm">
                  <span className="font-medium text-slate-600">{row.date}</span>
                  <span className="font-bold text-slate-800">
                    {row.orderCount}
                  </span>
                </div>
                <div className="progress-bar">
                  <div
                    className="progress-bar-fill"
                    style={{
                      width: `${(row.orderCount / maxOrdersPerDay) * 100}%`,
                    }}
                  />
                </div>
              </div>
            ))}
            {!ordersPerDay.data?.length && (
              <p className="text-sm text-slate-500">No data yet.</p>
            )}
          </div>
        </Card>

        <Card padding="lg">
          <h2 className="mb-5 text-base font-bold text-slate-800">
            Revenue by Store
          </h2>
          <div className="space-y-4">
            {revenuePerStore.data?.map((row) => (
              <div key={row.store_id} className="space-y-1.5">
                <div className="flex items-center justify-between text-sm">
                  <span className="font-medium text-slate-700">
                    {storeMap.get(row.store_id) ?? row.store_id}
                  </span>
                  <span className="font-bold text-slate-800">
                    {formatCurrency(row.revenue)}
                  </span>
                </div>
                <div className="progress-bar">
                  <div
                    className="progress-bar-fill"
                    style={{
                      width: `${(row.revenue / maxRevenue) * 100}%`,
                    }}
                  />
                </div>
              </div>
            ))}
            {!revenuePerStore.data?.length && (
              <p className="text-sm text-slate-500">No data yet.</p>
            )}
          </div>
        </Card>
      </div>

      <Card padding="lg">
        <h2 className="mb-5 text-base font-bold text-slate-800">
          Top Items (by quantity sold)
        </h2>
        <div className="space-y-2">
          {topItems.data?.map((row, index) => (
            <div
              key={row.item_id}
              className="flex items-center justify-between rounded-lg px-3 py-3 transition hover:bg-slate-50"
            >
              <div className="flex items-center gap-3">
                <span
                  className={`flex h-7 w-7 items-center justify-center rounded-lg text-xs font-bold ${
                    index === 0
                      ? "bg-gradient-to-br from-indigo-500 to-violet-500 text-white"
                      : "bg-slate-100 text-slate-600"
                  }`}
                >
                  {index + 1}
                </span>
                <span className="font-medium text-slate-700">
                  {productMap.get(row.item_id) ?? row.item_id}
                </span>
              </div>
              <span className="rounded-full bg-indigo-50 px-3 py-1 text-sm font-semibold text-indigo-700">
                {row.totalQty} sold
              </span>
            </div>
          ))}
          {!topItems.data?.length && (
            <p className="text-sm text-slate-500">No data yet.</p>
          )}
        </div>
      </Card>
    </div>
  );
}
