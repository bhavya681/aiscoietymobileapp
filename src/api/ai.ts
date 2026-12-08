import { api } from "@/api/client";
import type {
  ApiEnvelope,
  ChatHistoryMessage,
  ChatResponse,
} from "@/types/api";

export async function sendChatMessage(input: {
  message: string;
  history?: ChatHistoryMessage[];
  confirmActionId?: string;
  adminMode?: "resident" | "society" | "platform";
}): Promise<ChatResponse> {
  const response = await api.post<ApiEnvelope<ChatResponse>>("/ai/chat", {
    message: input.message,
    history: input.history ?? [],
    confirmActionId: input.confirmActionId,
    adminMode: input.adminMode,
  });

  return {
    message: response.data.message ?? "",
    ui: response.data.ui ?? null,
    toolCalls: response.data.toolCalls ?? [],
    source: response.data.source ?? "none",
    confirmation: response.data.confirmation ?? null,
    report: response.data.report ?? null,
    payment: response.data.payment,
  };
}
