export type NotificationType = "success" | "info" | "error";

export type AppNotification = {
  id: string;
  title: string;
  message: string;
  type: NotificationType;
  createdAt: string;
  read: boolean;
  href?: string;
};
