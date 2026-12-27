"use client";

import { createContext, useContext, useEffect, useRef, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { adminGet, adminStream, getErrorMessage } from "@/services/admin-api";
import {
  ASSISTANT_PATH,
  CHAT_KEY,
  refreshPages,
} from "@/views/admin/assistant/use-assistant";

const AssistantContext = createContext(null);
const POLL_MS = 1000;

function withEvent(run, event) {
  switch (event.type) {
    case "start":
      return { ...run, questionId: event.question_id };
    case "step": {
      const known = run.steps.some((s) => s.id === event.step.id);
      return {
        ...run,
        steps: known
          ? run.steps.map((s) => (s.id === event.step.id ? event.step : s))
          : [...run.steps, event.step],
        // Text before another step was only a remark, not the answer.
        text: known ? run.text : "",
      };
    }
    case "thinking":
      return {
        ...run,
        steps: run.steps.map((s) =>
          s.id === event.id ? { ...s, thinking: s.thinking + event.text } : s,
        ),
      };
    case "text":
      return { ...run, text: run.text + event.text };
    default:
      return run;
  }
}

/**
 * One conversation for the side panel and the full page. It lives above both,
 * so moving between pages does not lose a request that is still running.
 */
export function AssistantProvider({ active, children }) {
  const queryClient = useQueryClient();
  const [draft, setDraft] = useState("");
  const [fresh, setFresh] = useState(false);
  // The request being streamed: { message, startedAt, questionId, steps, text }
  const [run, setRun] = useState(null);
  const chat = useQuery({
    queryKey: CHAT_KEY,
    queryFn: () => adminGet(`${ASSISTANT_PATH}/chat`),
    enabled: active,
    staleTime: 0,
    // Reloaded page or dropped connection: the server is still at it.
    refetchInterval: (query) =>
      query.state.data?.messages.at(-1)?.running ? POLL_MS : false,
  });

  const followed = Boolean(chat.data?.messages.at(-1)?.running);
  const wasFollowed = useRef(false);
  useEffect(() => {
    if (wasFollowed.current && !followed) {
      refreshPages(queryClient, { chatToo: false });
    }
    wasFollowed.current = followed;
  }, [followed, queryClient]);

  async function send() {
    const message = draft.trim();
    if (!message || run || followed) return;
    let started = false;
    let result = null;
    setDraft("");
    setRun({
      message,
      startedAt: Date.now(),
      questionId: null,
      steps: [],
      text: "",
    });
    try {
      await adminStream(
        `${ASSISTANT_PATH}/chat/stream`,
        { message, new_session: fresh },
        (event) => {
          started = true;
          if (event.type === "done") result = event.chat;
          else setRun((current) => withEvent(current, event));
        },
      );
    } catch (err) {
      if (!started) {
        toast.error(getErrorMessage(err, "Không gửi được. Vui lòng thử lại."));
        setDraft((current) => current || message);
        setRun(null);
        return;
      }
    }
    if (result) {
      await queryClient.cancelQueries({ queryKey: CHAT_KEY });
      queryClient.setQueryData(CHAT_KEY, result);
    } else {
      await queryClient.refetchQueries({ queryKey: CHAT_KEY });
    }
    setFresh(false);
    setRun(null);
    refreshPages(queryClient, { chatToo: false });
  }

  const stored = fresh ? [] : (chat.data?.messages ?? []);
  const value = {
    chat,
    draft,
    setDraft,
    run,
    busy: Boolean(run) || followed,
    send,
    startFresh: () => setFresh(true),
    // While streaming, a refetch may already contain the same question.
    messages: run?.questionId
      ? stored.filter((m) => m.id < run.questionId)
      : stored,
  };
  return (
    <AssistantContext.Provider value={value}>
      {children}
    </AssistantContext.Provider>
  );
}

export function useAssistant() {
  const value = useContext(AssistantContext);
  if (!value) {
    throw new Error("useAssistant must be used within AssistantProvider");
  }
  return value;
}
