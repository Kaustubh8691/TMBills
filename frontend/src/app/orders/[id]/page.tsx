"use client";

import Link from "next/link";
import { useMemo } from "react";
import { useParams } from "next/navigation";
import { Formik, Form, Field, FormikHelpers } from "formik";
import { useOrder } from "@/hooks/useOrder";
import { useCatalog } from "@/hooks/useCatalog";
import { useUpdateOrderStatus } from "@/hooks/useUpdateOrderStatus";
import { useOrderSocket } from "@/hooks/useOrderSocket";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { OrderStatusTimeline } from "@/components/OrderStatusTimeline";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { OrderStatus } from "@/types/order";
import { formatCurrency, formatDateTime, formatOrderId } from "@/lib/format";

function nextStatus(status: OrderStatus): OrderStatus | null {
  if (status === "PLACED") return "PREPARING";
  if (status === "PREPARING") return "COMPLETED";
  return null;
}

type StatusFormValues = {
  status: OrderStatus;
};

export default function OrderDetailPage() {
  const params = useParams<{ id: string }>();
  const orderId = params.id;

  const { data: order, isLoading, isError, error } = useOrder(orderId);
  const { stores, products } = useCatalog();
  const updateStatus = useUpdateOrderStatus(order?.store_id);

  useOrderSocket(order?.store_id);

  const storeName = useMemo(() => {
    if (!order) return "";
    return stores.find((s) => s.id === order.store_id)?.name ?? order.store_id;
  }, [order, stores]);

  const productMap = useMemo(
    () => new Map(products.map((p) => [p.id, p])),
    [products]
  );

  const allowedNext = order ? nextStatus(order.status) : null;

  const displayItems = useMemo(() => {
    if (!order) return [];
    const merged = new Map<string, (typeof order.items)[number]>();
    for (const item of order.items) {
      const existing = merged.get(item.item_id);
      if (!existing) {
        merged.set(item.item_id, { ...item });
        continue;
      }
      merged.set(item.item_id, {
        ...existing,
        qty: existing.qty + item.qty,
        line_total: (existing.line_total ?? 0) + (item.line_total ?? 0),
      });
    }
    return Array.from(merged.values());
  }, [order]);

  const onSubmitStatus = async (
    values: StatusFormValues,
    helpers: FormikHelpers<StatusFormValues>
  ) => {
    if (!order) return;

    try {
      await updateStatus.mutateAsync({
        orderId: order.id,
        status: values.status,
      });
      helpers.setStatus({
        type: "success",
        message: `Status updated to ${values.status}.`,
      });
    } catch (err) {
      helpers.setStatus({
        type: "error",
        message: err instanceof Error ? err.message : "Update failed",
      });
    }
  };

  if (isLoading) {
    return (
      <p className="loading-pulse py-12 text-center text-slate-500">
        Loading order...
      </p>
    );
  }
  if (isError || !order) {
    return (
      <p className="rounded-lg bg-red-50 px-4 py-3 text-red-600">
        {error instanceof Error ? error.message : "Order not found"}
      </p>
    );
  }

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <Link
        href="/orders"
        className="inline-flex items-center gap-1 text-sm font-medium text-indigo-600 transition hover:text-indigo-800"
      >
        ← Back to Orders
      </Link>

      <div className="rounded-2xl bg-gradient-to-br from-indigo-600 to-violet-600 p-6 text-white shadow-lg shadow-indigo-500/25">
        <h1 className="text-2xl font-bold tracking-tight">
          {formatOrderId(order.id)}
        </h1>
        <p className="mt-1 text-indigo-100">{storeName}</p>
        <div className="mt-4">
          <StatusBadge status={order.status} />
        </div>
      </div>

      <Card padding="lg">
        <p className="mb-4 text-sm font-bold uppercase tracking-wide text-slate-500">
          Order Progress
        </p>
        <OrderStatusTimeline status={order.status} />
      </Card>

      <Card padding="lg">
        <h2 className="mb-4 text-base font-bold text-slate-800">Order Items</h2>
        <div className="space-y-1">
          {displayItems.map((item) => {
            const product = productMap.get(item.item_id);
            const unitPrice = item.unit_price ?? product?.price ?? 0;
            const lineTotal = item.line_total ?? unitPrice * item.qty;
            return (
              <div
                key={item.item_id}
                className="flex items-center justify-between rounded-lg px-3 py-3 transition hover:bg-slate-50"
              >
                <div>
                  <p className="font-medium text-slate-800">
                    {item.name ?? product?.name ?? item.item_id}
                  </p>
                  <p className="text-sm text-slate-500">
                    {item.qty} × {formatCurrency(unitPrice)}
                  </p>
                </div>
                <span className="font-bold text-slate-800">
                  {formatCurrency(lineTotal)}
                </span>
              </div>
            );
          })}
        </div>
        <div className="mt-4 flex justify-between rounded-xl bg-slate-50 px-4 py-3 text-lg font-bold">
          <span className="text-slate-700">Total</span>
          <span className="text-indigo-700">
            {formatCurrency(order.total_amount)}
          </span>
        </div>
      </Card>

      <Card padding="lg">
        <h2 className="mb-4 text-base font-bold text-slate-800">
          Order Information
        </h2>
        <dl className="grid gap-4 text-sm sm:grid-cols-2">
          <div className="rounded-lg bg-slate-50 px-4 py-3">
            <dt className="text-xs font-semibold uppercase tracking-wide text-slate-500">
              Order ID
            </dt>
            <dd className="mt-1 font-mono text-xs text-slate-700">{order.id}</dd>
          </div>
          <div className="rounded-lg bg-slate-50 px-4 py-3">
            <dt className="text-xs font-semibold uppercase tracking-wide text-slate-500">
              Store
            </dt>
            <dd className="mt-1 font-medium text-slate-800">{storeName}</dd>
          </div>
          <div className="rounded-lg bg-slate-50 px-4 py-3">
            <dt className="text-xs font-semibold uppercase tracking-wide text-slate-500">
              Created
            </dt>
            <dd className="mt-1 font-medium text-slate-800">
              {formatDateTime(order.created_at)}
            </dd>
          </div>
          <div className="rounded-lg bg-slate-50 px-4 py-3">
            <dt className="text-xs font-semibold uppercase tracking-wide text-slate-500">
              Updated
            </dt>
            <dd className="mt-1 font-medium text-slate-800">
              {formatDateTime(order.updated_at)}
            </dd>
          </div>
        </dl>
      </Card>

      {allowedNext && (
        <Card padding="lg" className="border-indigo-100">
          <h2 className="mb-4 text-base font-bold text-slate-800">
            Update Status
          </h2>
          <Formik
            enableReinitialize
            initialValues={{ status: allowedNext }}
            onSubmit={onSubmitStatus}
          >
            {({ isSubmitting, status: formStatus }) => (
              <Form className="flex flex-wrap items-center gap-3">
                <Field
                  as="select"
                  name="status"
                  className="select !w-auto"
                  disabled
                >
                  <option value={allowedNext}>{allowedNext}</option>
                </Field>
                <Button
                  type="submit"
                  disabled={isSubmitting || updateStatus.isPending}
                >
                  {isSubmitting || updateStatus.isPending
                    ? "Updating..."
                    : "Update Status"}
                </Button>
                {formStatus && (
                  <p
                    className={`text-sm font-medium ${
                      formStatus.type === "success"
                        ? "text-emerald-600"
                        : "text-red-600"
                    }`}
                  >
                    {formStatus.message}
                  </p>
                )}
              </Form>
            )}
          </Formik>
        </Card>
      )}
    </div>
  );
}
