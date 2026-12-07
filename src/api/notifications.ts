import { api } from "@/api/client";
import type { ApiEnvelope, Notification, NotificationsResponse } from "@/types/api";

export async function getNotifications(params?: {
  unreadOnly?: boolean;
  limit?: number;
}): Promise<Notification[]> {
  const response = await api.get<ApiEnvelope<NotificationsResponse>>(
    "/notifications",
    { params }
  );

  return response.data.notifications ?? [];
}

export async function markNotificationRead(notificationId: string): Promise<boolean> {
  const response = await api.patch<ApiEnvelope<{ success: boolean }>>(
    `/notifications/${notificationId}`
  );

  return response.data.success ?? false;
}

export async function markAllNotificationsRead(
  notificationIds: string[]
): Promise<boolean> {
  if (notificationIds.length === 0) {
    return true;
  }

  await Promise.all(
    notificationIds.map((id) => markNotificationRead(id))
  );

  return true;
}