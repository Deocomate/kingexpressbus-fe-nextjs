"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Send, Settings, SquarePen, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { ADMIN_ROUTES } from "@/services/admin-routes";
import { cn } from "@/utils/cn";
import {
  ActionCard,
  InfoRows,
} from "@/views/admin/assistant/action-card";
import {
  useAssistantChat,
  useSendMessage,
} from "@/views/admin/assistant/use-assistant";

const EXAMPLES = [
  "Hết vé chuyến 22:00 Hà Nội - Sapa ngày mai",
  "Phụ thu 50k tất cả chuyến từ 31/12 đến 2/1",
  "Mai còn chỗ chuyến nào từ Ninh Bình về Hà Nội?",
  "Đang khoá những chuyến nào?",
];

/**
 * Chat beside the page on wide screens, over it on small ones. Not a modal:
 * staff read the trip list while they type.
 */
export function AssistantPanel({ open, onClose }) {
  const chat = useAssistantChat(open);
  const [draft, setDraft] = useState("");
  const [fresh, setFresh] = useState(false);
  const inputRef = useRef(null);
  const endRef = useRef(null);

  const send = useSendMessage({
    onError: (body) => setDraft((current) => current || body.message),
  });
  const messages = fresh ? [] : (chat.data?.messages ?? []);
  const waiting = send.isPending ? send.variables.message : null;
  const lastId = messages.at(-1)?.id;

  useEffect(() => {
    if (open) inputRef.current?.focus();
  }, [open]);

  useEffect(() => {
    if (open) endRef.current?.scrollIntoView({ block: "end" });
  }, [open, lastId, waiting]);

  function submit(event) {
    event?.preventDefault();
    const message = draft.trim();
    if (!message || send.isPending) return;
    setDraft("");
    send.mutate(
      { message, new_session: fresh },
      { onSuccess: () => setFresh(false) },
    );
  }

  function use(text) {
    setDraft(text);
    inputRef.current?.focus();
  }

  /** On a phone the panel covers the page that the link opens. */
  function leave() {
    if (!window.matchMedia("(min-width: 1024px)").matches) onClose();
  }

  if (!open) return null;

  return (
    <aside
      aria-label="Trợ lý vận hành"
      onKeyDown={(e) => {
        if (e.key === "Escape") onClose();
      }}
      className="fixed inset-0 z-drawer flex flex-col bg-admin-surface lg:static lg:z-auto lg:w-[25rem] lg:shrink-0 lg:border-l lg:border-admin-border"
    >
      <header className="flex h-16 shrink-0 items-center gap-1 border-b border-admin-border pl-4 pr-2">
        <h2 className="flex-1 text-sm font-bold text-admin-ink">
          Trợ lý vận hành
        </h2>
        <Button
          type="button"
          size="sm"
          variant="ghost"
          disabled={!messages.length || send.isPending}
          onClick={() => {
            setFresh(true);
            inputRef.current?.focus();
          }}
        >
          <SquarePen />
          Phiên mới
        </Button>
        <Button asChild size="icon" variant="ghost">
          <Link
            href={ADMIN_ROUTES.assistantSettings}
            onClick={leave}
            aria-label="Cài đặt trợ lý"
            title="Cài đặt trợ lý"
          >
            <Settings />
          </Link>
        </Button>
        <Button
          type="button"
          size="icon"
          variant="ghost"
          aria-label="Đóng trợ lý"
          onClick={onClose}
        >
          <X />
        </Button>
      </header>

      <div
        role="log"
        aria-label="Hội thoại"
        className="min-h-0 flex-1 space-y-4 overflow-y-auto p-4"
      >
        {!messages.length && !waiting ? (
          <Welcome chat={chat} onPick={use} onLeave={leave} />
        ) : null}
        {messages.map((m) => (
          <Message key={m.id} message={m} />
        ))}
        {waiting ? (
          <>
            <UserBubble text={waiting} />
            <p role="status" className="animate-pulse text-sm text-admin-muted">
              Đang xử lý…
            </p>
          </>
        ) : null}
        <div ref={endRef} />
      </div>

      <form
        onSubmit={submit}
        className="shrink-0 border-t border-admin-border p-3"
      >
        <div className="flex items-end gap-2">
          <Textarea
            ref={inputRef}
            aria-label="Tin nhắn cho trợ lý"
            rows={2}
            maxLength={1000}
            className="min-h-0 flex-1 resize-none max-md:text-base"
            placeholder="VD: khoá chuyến 22h Hà Nội Sapa ngày mai"
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={(e) => {
              if (
                e.key === "Enter" &&
                !e.shiftKey &&
                !e.nativeEvent.isComposing
              ) {
                submit(e);
              }
            }}
          />
          <Button
            type="submit"
            size="icon"
            aria-label="Gửi"
            disabled={!draft.trim() || send.isPending}
          >
            <Send />
          </Button>
        </div>
        {messages.length ? (
          <p className="mt-2 text-xs tabular-nums text-admin-muted">
            Phiên này: {chat.data.tokens.toLocaleString("vi-VN")} token, $
            {chat.data.cost_usd.toFixed(4)}, còn {chat.data.turns_left} lượt
          </p>
        ) : null}
      </form>
    </aside>
  );
}

function Welcome({ chat, onPick, onLeave }) {
  if (chat.isLoading) {
    return <p className="text-sm text-admin-muted">Đang tải…</p>;
  }
  if (chat.isError) {
    return (
      <p className="text-sm text-admin-danger">
        Không tải được trợ lý.{" "}
        <button type="button" className="underline" onClick={() => chat.refetch()}>
          Thử lại
        </button>
      </p>
    );
  }
  if (!chat.data?.ready) {
    return (
      <div className="space-y-3 text-sm text-admin-ink">
        <p>Trợ lý cần khóa OpenRouter để hoạt động.</p>
        <Button asChild size="sm">
          <Link href={ADMIN_ROUTES.assistantSettings} onClick={onLeave}>
            Nhập khóa OpenRouter
          </Link>
        </Button>
      </div>
    );
  }
  return (
    <div className="space-y-3">
      <p className="text-sm text-admin-ink">
        Nhắn như nói với đồng nghiệp để khoá, mở chuyến, đổi giá hoặc thêm phụ
        thu. Đổi giá và khoá diện rộng sẽ hỏi bạn trước khi làm.
      </p>
      <ul className="space-y-2">
        {EXAMPLES.map((text) => (
          <li key={text}>
            <button
              type="button"
              onClick={() => onPick(text)}
              className="w-full rounded-admin-md border border-admin-border px-3 py-2 text-left text-sm text-admin-ink transition-colors hover:bg-admin-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-admin-ring"
            >
              {text}
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}

function UserBubble({ text }) {
  return (
    <p className="ml-auto w-fit max-w-[85%] whitespace-pre-line break-words rounded-admin-md bg-admin-primary-soft px-3 py-2 text-sm text-admin-ink">
      {text}
    </p>
  );
}

function Message({ message }) {
  if (message.role === "user") return <UserBubble text={message.body} />;
  const { actions, tables } = message;
  const text =
    message.body ||
    (actions.length
      ? ""
      : "Bị gián đoạn, chưa có câu trả lời. Hãy nhắn lại.");
  return (
    <div className="space-y-2">
      {tables.map((table) => (
        <section
          key={table.title}
          className="rounded-admin-md border border-admin-border p-3"
        >
          <h4 className="mb-1 text-sm font-bold text-admin-ink">
            {table.title}
          </h4>
          {table.rows.length ? (
            <div className="max-h-72 overflow-y-auto">
              <InfoRows
                rows={table.rows}
                more={table.more}
                moreLabel="dòng khác"
              />
            </div>
          ) : (
            <p className="text-sm text-admin-muted">Không có.</p>
          )}
        </section>
      ))}
      {actions.map((action) => (
        <ActionCard key={action.id} action={action} />
      ))}
      {text ? (
        <p
          className={cn(
            "whitespace-pre-line break-words text-sm text-admin-ink",
            message.is_error && "text-admin-danger",
          )}
        >
          {text}
        </p>
      ) : null}
    </div>
  );
}
