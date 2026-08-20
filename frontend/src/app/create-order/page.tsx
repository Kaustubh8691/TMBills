"use client";

import { useMemo } from "react";
import Link from "next/link";
import { Formik, Form, Field, FieldArray, FormikHelpers } from "formik";
import { useCreateOrder } from "@/hooks/useCreateOrder";
import { useCatalog } from "@/hooks/useCatalog";
import { useNotifications } from "@/components/NotificationProvider";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { PageHeader } from "@/components/ui/PageHeader";
import { formatCurrency, formatOrderId } from "@/lib/format";
import { Product } from "@/types/catalog";

type LineItem = { productId: string; qty: number };

type CreateOrderFormValues = {
  store_id: string;
  items: LineItem[];
};

function mergeLineItems(items: LineItem[]): LineItem[] {
  const merged = new Map<string, number>();
  const order: string[] = [];
  for (const line of items) {
    if (!merged.has(line.productId)) order.push(line.productId);
    merged.set(line.productId, (merged.get(line.productId) ?? 0) + line.qty);
  }
  return order.map((productId) => ({
    productId,
    qty: merged.get(productId) as number,
  }));
}

function addOrIncrementItem(items: LineItem[], productId: string): LineItem[] {
  const existing = items.find((item) => item.productId === productId);
  if (existing) {
    return items.map((item) =>
      item.productId === productId ? { ...item, qty: item.qty + 1 } : item
    );
  }
  return [...items, { productId, qty: 1 }];
}

function selectProductOnRow(
  items: LineItem[],
  index: number,
  productId: string
): LineItem[] {
  const existingIndex = items.findIndex(
    (item, i) => i !== index && item.productId === productId
  );

  if (existingIndex === -1) {
    return items.map((item, i) =>
      i === index ? { ...item, productId } : item
    );
  }

  return items
    .map((item, i) =>
      i === existingIndex
        ? { ...item, qty: item.qty + items[index].qty }
        : item
    )
    .filter((_, i) => i !== index);
}

function getNextProductToAdd(products: Product[], items: LineItem[]) {
  const usedIds = new Set(items.map((line) => line.productId));
  return products.find((product) => !usedIds.has(product.id));
}

function calculateTotal(items: LineItem[], productMap: Map<string, Product>) {
  return items.reduce((sum, line) => {
    const product = productMap.get(line.productId);
    return sum + (product ? product.price * line.qty : 0);
  }, 0);
}

export default function CreateOrderPage() {
  const { stores, products, isLoading } = useCatalog();
  const createOrder = useCreateOrder();
  const { pushNotification } = useNotifications();

  const productMap = useMemo(
    () => new Map(products.map((p) => [p.id, p])),
    [products]
  );

  const initialValues: CreateOrderFormValues = {
    store_id: stores[0]?.id ?? "store1",
    items: [{ productId: products[0]?.id ?? "P001", qty: 1 }],
  };

  const onSubmit = async (
    values: CreateOrderFormValues,
    helpers: FormikHelpers<CreateOrderFormValues>
  ) => {
    const mergedItems = mergeLineItems(values.items);
    const items = mergedItems.map((line) => ({
      item_id: line.productId,
      qty: line.qty,
    }));

    try {
      const order = await createOrder.mutateAsync({
        store_id: values.store_id,
        items,
      });
      const successMessage = `${formatOrderId(order.id)} created successfully.`;
      pushNotification({
        type: "success",
        title: "Order created",
        message: `${successMessage} Total ${formatCurrency(order.total_amount)}.`,
        href: `/orders/${order.id}`,
      });
      helpers.resetForm({
        values: {
          store_id: values.store_id,
          items: [{ productId: products[0]?.id ?? "P001", qty: 1 }],
        },
        status: {
          type: "success",
          message: successMessage,
          href: `/orders/${order.id}`,
        },
      });
    } catch (error) {
      helpers.setStatus({
        type: "error",
        message:
          error instanceof Error ? error.message : "Failed to create order",
      });
    }
  };

  if (isLoading) {
    return (
      <p className="loading-pulse py-12 text-center text-slate-500">
        Loading catalog...
      </p>
    );
  }

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <PageHeader
        title="Create New Order"
        subtitle="Select a store, add items, and submit"
      />

      <Card elevated padding="lg">
        <Formik
          enableReinitialize
          initialValues={initialValues}
          validate={(values) => {
            const errors: Partial<Record<"store_id" | "items", string>> = {};
            if (!values.store_id) errors.store_id = "Store is required";
            if (!values.items.length)
              errors.items = "At least one item is required";
            return errors;
          }}
          onSubmit={onSubmit}
        >
          {({ values, setFieldValue, errors, status, isSubmitting }) => {
            const totalAmount = calculateTotal(values.items, productMap);

            return (
              <Form className="space-y-6">
                <div>
                  <label className="label">Store</label>
                  <Field as="select" name="store_id" className="select">
                    {stores.map((store) => (
                      <option key={store.id} value={store.id}>
                        {store.name}
                      </option>
                    ))}
                  </Field>
                  {errors.store_id && (
                    <p className="mt-1 text-sm text-red-600">
                      {errors.store_id}
                    </p>
                  )}
                </div>

                <div>
                  <label className="label">Items</label>
                  <FieldArray name="items">
                    {({ remove }) => {
                      const nextProduct = getNextProductToAdd(
                        products,
                        values.items
                      );
                      const canAddItem = Boolean(nextProduct);

                      return (
                        <div className="space-y-3">
                          {values.items.map((line, index) => {
                            const product = productMap.get(line.productId);
                            const lineTotal = product
                              ? product.price * line.qty
                              : 0;

                            return (
                              <div
                                key={`${line.productId}-${index}`}
                                className="rounded-xl border border-slate-200 bg-slate-50/50 p-4"
                              >
                                <div className="flex flex-wrap items-center gap-3 sm:flex-nowrap">
                                  <select
                                    className="select min-w-0 flex-1 !bg-white"
                                    value={line.productId}
                                    onChange={(e) =>
                                      setFieldValue(
                                        "items",
                                        selectProductOnRow(
                                          values.items,
                                          index,
                                          e.target.value
                                        )
                                      )
                                    }
                                  >
                                    {products.map((productOption) => (
                                      <option
                                        key={productOption.id}
                                        value={productOption.id}
                                      >
                                        {productOption.name}
                                      </option>
                                    ))}
                                  </select>

                                  <div className="flex items-center gap-1 rounded-lg border border-slate-200 bg-white p-1">
                                    <button
                                      type="button"
                                      className="flex h-8 w-8 items-center justify-center rounded-md text-slate-600 transition hover:bg-slate-100"
                                      onClick={() =>
                                        setFieldValue(
                                          `items.${index}.qty`,
                                          Math.max(1, line.qty - 1)
                                        )
                                      }
                                    >
                                      −
                                    </button>
                                    <span className="min-w-[2rem] text-center text-sm font-bold text-slate-800">
                                      {line.qty}
                                    </span>
                                    <button
                                      type="button"
                                      className="flex h-8 w-8 items-center justify-center rounded-md text-slate-600 transition hover:bg-slate-100"
                                      onClick={() =>
                                        setFieldValue(
                                          `items.${index}.qty`,
                                          line.qty + 1
                                        )
                                      }
                                    >
                                      +
                                    </button>
                                  </div>

                                  <div className="min-w-[5.5rem] text-right">
                                    <p className="text-xs text-slate-500">
                                      {product
                                        ? `${formatCurrency(product.price)} × ${line.qty}`
                                        : "-"}
                                    </p>
                                    <p className="font-bold text-slate-800">
                                      {formatCurrency(lineTotal)}
                                    </p>
                                  </div>

                                  {values.items.length > 1 && (
                                    <Button
                                      type="button"
                                      variant="danger"
                                      className="!px-3 !py-1.5 text-xs"
                                      onClick={() => remove(index)}
                                    >
                                      Remove
                                    </Button>
                                  )}
                                </div>
                              </div>
                            );
                          })}

                          <Button
                            type="button"
                            variant="secondary"
                            disabled={!canAddItem}
                            onClick={() => {
                              const productId =
                                nextProduct?.id ?? products[0]?.id;
                              if (!productId) return;
                              setFieldValue(
                                "items",
                                addOrIncrementItem(values.items, productId)
                              );
                            }}
                          >
                            + Add another item
                          </Button>

                          {!canAddItem && products.length > 1 && (
                            <p className="text-xs text-slate-500">
                              All products are in this order. Selecting a product
                              already in the list merges its quantity.
                            </p>
                          )}
                        </div>
                      );
                    }}
                  </FieldArray>
                  {typeof errors.items === "string" && (
                    <p className="mt-1 text-sm text-red-600">{errors.items}</p>
                  )}
                </div>

                <div className="rounded-xl bg-gradient-to-br from-indigo-50 to-violet-50 p-4">
                  <div className="flex justify-between text-sm text-slate-600">
                    <span>Subtotal</span>
                    <span>{formatCurrency(totalAmount)}</span>
                  </div>
                  <div className="mt-2 flex justify-between text-xl font-bold text-slate-900">
                    <span>Total</span>
                    <span className="text-indigo-700">
                      {formatCurrency(totalAmount)}
                    </span>
                  </div>
                </div>

                <Button
                  type="submit"
                  className="w-full !py-3"
                  disabled={isSubmitting || createOrder.isPending}
                >
                  {isSubmitting || createOrder.isPending
                    ? "Creating..."
                    : "Create Order"}
                </Button>

                {status && (
                  <div
                    className={`rounded-lg px-4 py-3 text-sm font-medium ${
                      status.type === "success"
                        ? "bg-emerald-50 text-emerald-700"
                        : "bg-red-50 text-red-700"
                    }`}
                  >
                    <p>{status.message}</p>
                    {status.type === "success" && status.href && (
                      <Link
                        href={status.href}
                        className="mt-1 inline-block font-semibold underline"
                      >
                        View order
                      </Link>
                    )}
                  </div>
                )}
              </Form>
            );
          }}
        </Formik>
      </Card>
    </div>
  );
}
