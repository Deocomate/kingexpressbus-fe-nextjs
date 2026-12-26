import { useQuery } from "@tanstack/react-query";
import { adminGet } from "@/services/admin-api";

export const AI_PROMPT_PATH = "/admin/ai-prompt";
export const AI_PROMPT_KEY = ["admin-ai-prompt"];

/** Prices, seats and closed dates are inside the prompt, so keep it fresh. */
export function useAiPrompt() {
  return useQuery({
    queryKey: AI_PROMPT_KEY,
    queryFn: () => adminGet(AI_PROMPT_PATH),
    staleTime: 0,
    refetchInterval: 5 * 60_000,
    refetchOnWindowFocus: true,
  });
}
