"use client";

import Link from "next/link";
import { useNotifications } from "@/components/NotificationProvider";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { PageHeader } from "@/components/ui/PageHeader";
import { formatDateTime } from "@/lib/format";
import { NotificationType } from "@/types/notification";

const typeStyles: Record<NotificationType, string> = {
  success: "bg-emerald-50 text-emerald-700",
  info: "bg-indigo-50 text-indigo-700",
  error: "bg-red-50 text-red-700",
};

export default function NotificationsPage() {
  const {
    history,
    unreadCount,
    markAsRead,
    markAllAsRead,
    clearHistory,
  } = useNotifications();

  return (
    <div className="space-y-6">
      <PageHeader
        title="Notifications"
        subtitle="Catch up on orders you may have missed"
        action={
          <div className="flex gap-2">
            <Button
              variant="secondary"
              onClick={markAllAsRead}
              disabled={unreadCount === 0}
            >
              Mark all read
            </Button>
            <Button
              variant="danger"
              onClick={clearHistory}
              disabled={history.length === 0}
            >
              Clear all
            </Button>
          </div>
        }
      />

      <Card padding="lg">
        {history.length === 0 ? (
          <div className="py-12 text-center">
            <p className="text-4xl">🔔</p>
            <p className="mt-2 font-medium text-slate-700">No notifications yet</p>
            <p className="text-sm text-slate-500">
              New orders and status updates will appear here.
            </p>
          </div>
        ) : (
          <div className="space-y-2">
            {history.map((item) => (
              <div
                key={item.id}
                className={`rounded-xl border px-4 py-3 transition ${
                  item.read
                    ? "border-slate-100 bg-white"
                    : "border-indigo-100 bg-indigo-50/40"
                }`}
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`rounded-full px-2 py-0.5 text-[11px] font-semibold uppercase ${typeStyles[item.type]}`}
                      >
                        {item.type}
                      </span>
                      {!item.read && (
                        <span className="h-2 w-2 rounded-full bg-indigo-600" />
                      )}
                      <p className="font-semibold text-slate-800">{item.title}</p>
                    </div>
                    <p className="mt-1 text-sm text-slate-600">{item.message}</p>
                    <p className="mt-1 text-xs text-slate-400">
                      {formatDateTime(item.createdAt)}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    {item.href && (
                      <Link
                        href={item.href}
                        onClick={() => markAsRead(item.id)}
                        className="text-sm font-semibold text-indigo-600 hover:underline"
                      >
                        Open
                      </Link>
                    )}
                    {!item.read && (
                      <Button
                        variant="ghost"
                        className="!px-3 !py-1 text-xs"
                        onClick={() => markAsRead(item.id)}
                      >
                        Mark read
                      </Button>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
}
