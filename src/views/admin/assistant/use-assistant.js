import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { adminCreate, adminGet, getErrorMessage } from "@/services/admin-api";

export const ASSISTANT_PATH = "/admin/assistant";
export const CHAT_KEY = ["admin-assistant-chat"];
export const SETTINGS_KEY = ["admin-assistant-settings"];

export function useAssistantChat(enabled) {
  return useQuery({
    queryKey: CHAT_KEY,
    queryFn: () => adminGet(`${ASSISTANT_PATH}/chat`),
    enabled,
    staleTime: 0,
  });
}

/** The open page may list the prices or closed dates that were just changed. */
function refreshPages(queryClient, { chatToo }) {
  return queryClient.invalidateQueries({
    predicate: ({ queryKey }) => chatToo || queryKey[0] !== CHAT_KEY[0],
  });
}

export function useSendMessage({ onError }) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (body) => adminCreate(`${ASSISTANT_PATH}/chat`, body),
    onSuccess: async (chat) => {
      await queryClient.cancelQueries({ queryKey: CHAT_KEY });
      queryClient.setQueryData(CHAT_KEY, chat);
      refreshPages(queryClient, { chatToo: false });
    },
    onError: (err, body) => {
      toast.error(getErrorMessage(err, "Không gửi được. Vui lòng thử lại."));
      onError(body);
      // A dropped connection: the server may have finished the work.
      queryClient.invalidateQueries({ queryKey: CHAT_KEY });
    },
  });
}

const DONE_TEXT = {
  confirm: "Đã thực hiện",
  cancel: "Đã huỷ",
  undo: "Đã hoàn tác",
};

/** mutate({ id, step }) with step confirm | cancel | undo */
export function useActionStep() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, step }) =>
      adminCreate(`${ASSISTANT_PATH}/actions/${id}/${step}`, {}),
    onSuccess: (_, { step }) => toast.success(DONE_TEXT[step]),
    onError: (err) =>
      toast.error(getErrorMessage(err, "Không thực hiện được.")),
    onSettled: () => refreshPages(queryClient, { chatToo: true }),
  });
}
