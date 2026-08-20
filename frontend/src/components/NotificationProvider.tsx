"use client";

import Link from "next/link";
import {
  createContext,
  ReactNode,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { Order } from "@/types/order";
import { AppNotification, NotificationType } from "@/types/notification";
import { formatCurrency, formatOrderId } from "@/lib/format";

const STORAGE_KEY = "orderflow.notifications";
const MAX_HISTORY = 100;

type NewNotification = {
  title: string;
  message: string;
  type?: NotificationType;
  href?: string;
};

type NotificationContextValue = {
  history: AppNotification[];
  toasts: AppNotification[];
  unreadCount: number;
  pushNotification: (notification: NewNotification) => void;
  notifyOrderCreated: (order: Order) => void;
  notifyOrderUpdated: (order: Order, previousStatus?: string) => void;
  markAsRead: (id: string) => void;
  markAllAsRead: () => void;
  clearHistory: () => void;
  dismissToast: (id: string) => void;
};

const NotificationContext = createContext<NotificationContextValue | null>(
  null
);

function loadHistory(): AppNotification[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as AppNotification[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveHistory(history: AppNotification[]) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(history.slice(0, MAX_HISTORY)));
}

export function NotificationProvider({ children }: { children: ReactNode }) {
  const [history, setHistory] = useState<AppNotification[]>([]);
  const [toasts, setToasts] = useState<AppNotification[]>([]);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    setHistory(loadHistory());
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (hydrated) saveHistory(history);
  }, [history, hydrated]);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((n) => n.id !== id));
  }, []);

  const pushNotification = useCallback(
    (notification: NewNotification) => {
      const item: AppNotification = {
        id: `${Date.now()}-${Math.random().toString(16).slice(2)}`,
        title: notification.title,
        message: notification.message,
        type: notification.type ?? "info",
        href: notification.href,
        createdAt: new Date().toISOString(),
        read: false,
      };

      setHistory((prev) => [item, ...prev].slice(0, MAX_HISTORY));
      setToasts((prev) => [...prev, item]);
      setTimeout(() => dismissToast(item.id), 5000);
    },
    [dismissToast]
  );

  const notifyOrderCreated = useCallback(
    (order: Order) => {
      pushNotification({
        type: "success",
        title: "New order received",
        message: `${formatOrderId(order.id)} · ${order.store_id} · ${formatCurrency(order.total_amount)}`,
        href: `/orders/${order.id}`,
      });
    },
    [pushNotification]
  );

  const notifyOrderUpdated = useCallback(
    (order: Order, previousStatus?: string) => {
      pushNotification({
        type: "info",
        title: `Order ${formatOrderId(order.id)} updated`,
        message: previousStatus
          ? `${previousStatus} → ${order.status}`
          : `Status updated to ${order.status}`,
        href: `/orders/${order.id}`,
      });
    },
    [pushNotification]
  );

  const markAsRead = useCallback((id: string) => {
    setHistory((prev) =>
      prev.map((item) => (item.id === id ? { ...item, read: true } : item))
    );
  }, []);

  const markAllAsRead = useCallback(() => {
    setHistory((prev) => prev.map((item) => ({ ...item, read: true })));
  }, []);

  const clearHistory = useCallback(() => {
    setHistory([]);
    setToasts([]);
  }, []);

  const unreadCount = useMemo(
    () => history.filter((item) => !item.read).length,
    [history]
  );

  const value = useMemo(
    () => ({
      history,
      toasts,
      unreadCount,
      pushNotification,
      notifyOrderCreated,
      notifyOrderUpdated,
      markAsRead,
      markAllAsRead,
      clearHistory,
      dismissToast,
    }),
    [
      history,
      toasts,
      unreadCount,
      pushNotification,
      notifyOrderCreated,
      notifyOrderUpdated,
      markAsRead,
      markAllAsRead,
      clearHistory,
      dismissToast,
    ]
  );

  const toastStyles: Record<NotificationType, string> = {
    success: "border-emerald-200 bg-white",
    info: "border-indigo-100 bg-white",
    error: "border-red-200 bg-white",
  };

  return (
    <NotificationContext.Provider value={value}>
      {children}
      <div className="fixed right-4 top-20 z-50 flex w-full max-w-sm flex-col gap-2">
        {toasts.map((n) => (
          <div
            key={n.id}
            className={`animate-slide-in rounded-xl border p-4 shadow-xl shadow-indigo-500/10 ${toastStyles[n.type]}`}
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-sm font-bold text-slate-800">
                  {n.type === "success" ? "✅" : n.type === "error" ? "⚠️" : "🔔"}{" "}
                  {n.title}
                </p>
                <p className="mt-0.5 text-sm text-slate-600">{n.message}</p>
                {n.href && (
                  <Link
                    href={n.href}
                    className="mt-2 inline-block text-xs font-semibold text-indigo-600 hover:underline"
                  >
                    View details
                  </Link>
                )}
              </div>
              <button
                type="button"
                className="text-slate-400 hover:text-slate-700"
                onClick={() => dismissToast(n.id)}
                aria-label="Dismiss notification"
              >
                ×
              </button>
            </div>
          </div>
        ))}
      </div>
    </NotificationContext.Provider>
  );
}

export function useNotifications() {
  const ctx = useContext(NotificationContext);
  if (!ctx) {
    throw new Error("useNotifications must be used within NotificationProvider");
  }
  return ctx;
}
