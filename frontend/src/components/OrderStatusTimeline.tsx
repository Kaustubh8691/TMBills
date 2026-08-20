import { OrderStatus } from "@/types/order";

const steps: OrderStatus[] = ["PLACED", "PREPARING", "COMPLETED"];

export function OrderStatusTimeline({ status }: { status: OrderStatus }) {
  const currentIndex = steps.indexOf(status);

  return (
    <div className="flex items-center">
      {steps.map((step, index) => {
        const done = index <= currentIndex;
        const isLast = index === steps.length - 1;

        return (
          <div key={step} className="flex items-center">
            <div className="flex flex-col items-center gap-1.5">
              <span
                className={`inline-flex h-9 w-9 items-center justify-center rounded-full text-xs font-bold transition-all ${
                  done
                    ? "bg-gradient-to-br from-indigo-600 to-violet-600 text-white shadow-md shadow-indigo-500/30"
                    : "border-2 border-slate-200 bg-white text-slate-400"
                }`}
              >
                {done ? "✓" : index + 1}
              </span>
              <span
                className={`text-xs font-medium ${
                  done ? "text-slate-800" : "text-slate-400"
                }`}
              >
                {step}
              </span>
            </div>
            {!isLast && (
              <div
                className={`mx-3 mb-5 h-0.5 w-12 sm:w-20 transition-colors ${
                  index < currentIndex
                    ? "bg-gradient-to-r from-indigo-500 to-violet-500"
                    : "bg-slate-200"
                }`}
              />
            )}
          </div>
        );
      })}
    </div>
  );
}
