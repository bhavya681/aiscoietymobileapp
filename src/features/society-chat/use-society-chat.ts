import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import {
  getSocietyChatMessages,
  sendSocietyChatMessage,
} from "@/api/societies";
import { SOCIETY_CHAT_POLL_INTERVAL_MS } from "@/constants/config";
import { useAuthStore } from "@/store/auth-store";
import type { SocietyChatMessage } from "@/types/api";
import { errorMessage } from "@/utils/errors";

export const societyChatKeys = {
  all: ["society-chat"] as const,
  messages: (societyId: string | null) =>
    ["society-chat", "messages", societyId] as const,
};

function dedupeById(messages: SocietyChatMessage[]): SocietyChatMessage[] {
  const seen = new Set<string>();

  return messages.filter((message) => {
    if (seen.has(message._id)) {
      return false;
    }

    seen.add(message._id);
    return true;
  });
}

function sortByCreatedAt(messages: SocietyChatMessage[]): SocietyChatMessage[] {
  return [...messages].sort(
    (left, right) =>
      new Date(left.createdAt).getTime() - new Date(right.createdAt).getTime()
  );
}

function mergeMessages(
  current: SocietyChatMessage[],
  incoming: SocietyChatMessage[]
): SocietyChatMessage[] {
  const currentIds = new Set(current.map((message) => message._id));
  const additions = incoming.filter((message) => !currentIds.has(message._id));

  return sortByCreatedAt(dedupeById([...current, ...additions]));
}

export function useSocietyChat(enabled = true) {
  const queryClient = useQueryClient();
  const activeSocietyId = useAuthStore(
    (state) => state.user?.activeSocietyId ?? state.user?.activeSociety?._id ?? null
  );
  const myUserId = useAuthStore((state) => state.user?._id ?? null);
  const refreshProfile = useAuthStore((state) => state.refreshProfile);
  const [sending, setSending] = useState(false);
  const [sendState, setSendState] = useState<{
    societyId: string | null;
    message: string | null;
  }>({ societyId: activeSocietyId, message: null });
  const cursorsRef = useRef<Record<string, string | null>>({});

  const messagesKey = societyChatKeys.messages(activeSocietyId);

  const query = useQuery({
    queryKey: messagesKey,
    queryFn: async () => {
      const societyId = activeSocietyId;

      if (!societyId) {
        return [];
      }

      const result = await getSocietyChatMessages({
        since: cursorsRef.current[societyId] ?? null,
      });

      if (result.messages.length > 0) {
        const latest = result.messages[result.messages.length - 1];
        if (latest?.createdAt) {
          cursorsRef.current[societyId] = latest.createdAt;
        }
      }

      const existing =
        queryClient.getQueryData<SocietyChatMessage[]>(messagesKey) ?? [];

      return mergeMessages(existing, result.messages);
    },
    enabled: enabled && Boolean(activeSocietyId),
    refetchInterval:
      enabled && activeSocietyId ? SOCIETY_CHAT_POLL_INTERVAL_MS : false,
    refetchIntervalInBackground: false,
    refetchOnWindowFocus: true,
    staleTime: 0,
    retry: false,
  });

  const messages = useMemo(
    () => sortByCreatedAt(dedupeById(query.data ?? [])),
    [query.data]
  );

  const pollError = query.isError ? errorMessage(query.error) : null;

  useEffect(() => {
    if (!query.isError) {
      return;
    }

    const message = errorMessage(query.error);

    if (
      message.toLowerCase().includes("session") ||
      message.toLowerCase().includes("log in")
    ) {
      void refreshProfile();
    }
  }, [query.isError, query.error, refreshProfile]);

  const send = useCallback(
    async (text: string) => {
      const trimmed = text.trim();
      const societyId = activeSocietyId;

      if (!trimmed || !societyId || sending) {
        return false;
      }

      setSending(true);
      setSendState({ societyId, message: null });

      try {
        const message = await sendSocietyChatMessage(trimmed);

        queryClient.setQueryData<SocietyChatMessage[]>(messagesKey, (previous) =>
          mergeMessages(previous ?? [], [message])
        );

        if (message.createdAt) {
          cursorsRef.current[societyId] = message.createdAt;
        }

        void queryClient.invalidateQueries({ queryKey: messagesKey });
        return true;
      } catch (error) {
        setSendState({ societyId, message: errorMessage(error) });
        return false;
      } finally {
        setSending(false);
      }
    },
    [activeSocietyId, messagesKey, queryClient, sending]
  );

  const clearSendError = useCallback(() => {
    setSendState({ societyId: activeSocietyId, message: null });
  }, [activeSocietyId]);

  return {
    messages,
    myUserId,
    activeSocietyId,
    loading:
      enabled && Boolean(activeSocietyId) && query.isLoading && !query.data,
    refreshing: query.isRefetching,
    error: pollError,
    sendError:
      sendState.societyId === activeSocietyId ? sendState.message : null,
    sending,
    send,
    clearSendError,
    refetch: query.refetch,
  };
}