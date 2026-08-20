import { OrderStatus } from "@/types/order";

const styles: Record<OrderStatus, string> = {
  PLACED:
    "bg-amber-50 text-amber-700 border-amber-200/80 ring-amber-100",
  PREPARING:
    "bg-blue-50 text-blue-700 border-blue-200/80 ring-blue-100",
  COMPLETED:
    "bg-emerald-50 text-emerald-700 border-emerald-200/80 ring-emerald-100",
};

const dotStyles: Record<OrderStatus, string> = {
  PLACED: "bg-amber-500",
  PREPARING: "bg-blue-500",
  COMPLETED: "bg-emerald-500",
};

export function StatusBadge({ status }: { status: OrderStatus }) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-semibold ring-1 ring-inset ${styles[status]}`}
    >
      <span
        className={`h-1.5 w-1.5 rounded-full ${dotStyles[status]}`}
        aria-hidden
      />
      {status}
    </span>
  );
}
