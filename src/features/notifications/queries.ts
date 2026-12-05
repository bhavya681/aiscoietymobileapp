import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { getNotifications, markNotificationRead, markAllNotificationsRead } from "@/api/notifications";

export const notificationKeys = {
  all: ["notifications"] as const,
  list: (params?: { unreadOnly?: boolean; limit?: number }) => ["notifications", "list", params] as const,
};

export function useNotifications(params?: { unreadOnly?: boolean; limit?: number }) {
  return useQuery({
    queryKey: notificationKeys.list(params),
    queryFn: () => getNotifications(params),
    staleTime: 60 * 1000,
  });
}

export function useUnreadNotificationCount() {
  const query = useNotifications({ unreadOnly: true, limit: 100 });
  return {
    ...query,
    count: query.data?.length ?? 0,
  };
}

export function useMarkNotificationRead() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: markNotificationRead,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: notificationKeys.all });
    },
  });
}

export function useMarkAllNotificationsRead() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: markAllNotificationsRead,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: notificationKeys.all });
    },
  });
}