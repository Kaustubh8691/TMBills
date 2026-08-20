"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { useOrders } from "@/hooks/useOrders";
import { useOrderSocket } from "@/hooks/useOrderSocket";
import { useOrderStats } from "@/hooks/useOrderStats";
import { useCatalog } from "@/hooks/useCatalog";
import { SummaryCards } from "@/components/SummaryCards";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { PageHeader } from "@/components/ui/PageHeader";
import { OrderStatus } from "@/types/order";
import { formatCurrency, formatDateTime, formatOrderId } from "@/lib/format";

const PAGE_SIZE = 10;

export default function OrdersPage() {
  const { stores } = useCatalog();
  const [storeId, setStoreId] = useState("store1");
  const [status, setStatus] = useState<OrderStatus | "">("");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);

  const storeMap = useMemo(
    () => new Map(stores.map((s) => [s.id, s.name])),
    [stores]
  );

  const { data, isLoading, isError, error, refetch } = useOrders({
    storeId: storeId || undefined,
    status: status || undefined,
    search: search || undefined,
    page,
    limit: PAGE_SIZE,
  });

  const statsQuery = useOrderStats(storeId || undefined);

  useOrderSocket(
    storeId || undefined,
    page,
    PAGE_SIZE,
    status || undefined,
    search || undefined
  );

  return (
    <div className="space-y-6">
      <PageHeader
        title="Orders"
        subtitle="Manage and track orders across all stores"
        action={
          <Button variant="secondary" onClick={() => refetch()}>
            ↻ Refresh
          </Button>
        }
      />

      {statsQuery.data && <SummaryCards stats={statsQuery.data} />}

      <Card padding="lg">
        <div className="mb-5 grid gap-3 sm:grid-cols-3">
          <div>
            <label className="label">Store</label>
            <select
              className="select"
              value={storeId}
              onChange={(e) => {
                setStoreId(e.target.value);
                setPage(1);
              }}
            >
              <option value="">All Stores</option>
              {stores.map((store) => (
                <option key={store.id} value={store.id}>
                  {store.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="label">Status</label>
            <select
              className="select"
              value={status}
              onChange={(e) => {
                setStatus(e.target.value as OrderStatus | "");
                setPage(1);
              }}
            >
              <option value="">All Statuses</option>
              <option value="PLACED">PLACED</option>
              <option value="PREPARING">PREPARING</option>
              <option value="COMPLETED">COMPLETED</option>
            </select>
          </div>

          <div>
            <label className="label">Search</label>
            <input
              className="input"
              placeholder="Search order ID..."
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
            />
          </div>
        </div>

        {isLoading && (
          <p className="loading-pulse py-8 text-center text-slate-500">
            Loading orders...
          </p>
        )}
        {isError && (
          <p className="rounded-lg bg-red-50 px-4 py-3 text-red-600">
            {error instanceof Error ? error.message : "Failed to load orders"}
          </p>
        )}

        {!isLoading && data && data.data.length === 0 && (
          <div className="py-12 text-center">
            <p className="text-4xl">📭</p>
            <p className="mt-2 font-medium text-slate-700">No orders found</p>
            <p className="text-sm text-slate-500">
              Try adjusting your filters or create a new order.
            </p>
          </div>
        )}

        {!isLoading && data && data.data.length > 0 && (
          <div className="overflow-x-auto rounded-xl border border-slate-100">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Order</th>
                  <th>Store</th>
                  <th>Items</th>
                  <th>Amount</th>
                  <th>Status</th>
                  <th>Created</th>
                </tr>
              </thead>
              <tbody>
                {data.data.map((order) => (
                  <tr key={order.id}>
                    <td>
                      <Link
                        href={`/orders/${order.id}`}
                        className="font-semibold text-indigo-600 hover:text-indigo-800 hover:underline"
                      >
                        {formatOrderId(order.id)}
                      </Link>
                    </td>
                    <td className="text-slate-600">
                      {storeMap.get(order.store_id) ?? order.store_id}
                    </td>
                    <td>
                      <span className="rounded-md bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-600">
                        {order.items.length} items
                      </span>
                    </td>
                    <td className="font-semibold text-slate-800">
                      {formatCurrency(order.total_amount)}
                    </td>
                    <td>
                      <StatusBadge status={order.status} />
                    </td>
                    <td className="text-slate-500">
                      {formatDateTime(order.created_at)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {data && (
          <div className="mt-5 flex items-center justify-between border-t border-slate-100 pt-4">
            <Button
              variant="secondary"
              disabled={page <= 1}
              onClick={() => setPage((p) => p - 1)}
            >
              ← Previous
            </Button>
            <p className="text-sm font-medium text-slate-600">
              Page {data.pagination.page} of {data.pagination.totalPages}
            </p>
            <Button
              variant="secondary"
              disabled={page >= data.pagination.totalPages}
              onClick={() => setPage((p) => p + 1)}
            >
              Next →
            </Button>
          </div>
        )}
      </Card>
    </div>
  );
}
