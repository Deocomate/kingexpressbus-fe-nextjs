import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { adminCreate, getErrorMessage } from "@/services/admin-api";

export const ASSISTANT_PATH = "/admin/assistant";
export const CHAT_KEY = ["admin-assistant-chat"];
export const SETTINGS_KEY = ["admin-assistant-settings"];

/** The open page may list the prices or closed dates that were just changed. */
export function refreshPages(queryClient, { chatToo }) {
  return queryClient.invalidateQueries({
    predicate: ({ queryKey }) => chatToo || queryKey[0] !== CHAT_KEY[0],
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
