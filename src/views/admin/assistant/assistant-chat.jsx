"use client";

import { useEffect, useRef } from "react";
import Link from "next/link";
import { Send } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { ADMIN_ROUTES } from "@/services/admin-routes";
import { cn } from "@/utils/cn";
import { ActionCard, InfoRows } from "@/views/admin/assistant/action-card";
import { useAssistant } from "@/views/admin/assistant/assistant-provider";
import { RunLog } from "@/views/admin/assistant/run-log";
import { TicketsReady } from "@/views/admin/assistant/tickets-ready";

const EXAMPLES = [
  "Xuất vé cho John Smith, WhatsApp +44 7911 123456, 22h Hà Nội - Sapa ngày mai, 1 cabin đôi, đã chuyển khoản",
  "Hết vé chuyến 22:00 Hà Nội - Sapa ngày mai",
  "Phụ thu 50k tất cả chuyến từ 31/12 đến 2/1",
  "Mai còn chỗ chuyến nào từ Ninh Bình về Hà Nội?",
  "Đang khoá những chuyến nào?",
];
// This close to the end counts as being there.
const END_PX = 40;

/** Messages and the input box; fills its parent, which must be a flex column. */
export function AssistantChat({ columnClassName, onLeave }) {
  const { chat, messages, run, busy, draft, setDraft, send } = useAssistant();
  const inputRef = useRef(null);
  const listRef = useRef(null);
  // Stay at the end while the answer grows, until the staff scroll up.
  const follow = useRef(true);
  const lastId = messages.at(-1)?.id;
  const sending = run?.message;

  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  useEffect(() => {
    follow.current = true;
  }, [lastId, sending]);

  useEffect(() => {
    const list = listRef.current;
    if (list && follow.current) list.scrollTop = list.scrollHeight;
  }, [lastId, sending, run, chat.data]);

  function onScroll({ currentTarget: list }) {
    follow.current =
      list.scrollHeight - list.scrollTop - list.clientHeight < END_PX;
  }

  function submit(event) {
    event.preventDefault();
    send();
  }

  return (
    <>
      <div
        ref={listRef}
        onScroll={onScroll}
        role="log"
        aria-label="Hội thoại"
        className="min-h-0 flex-1 overflow-y-auto"
      >
        <div className={cn("space-y-4 p-4", columnClassName)}>
          {!messages.length && !run ? (
            <Welcome
              chat={chat}
              onLeave={onLeave}
              onPick={(text) => {
                setDraft(text);
                inputRef.current?.focus();
              }}
            />
          ) : null}
          {messages.map((m) =>
            m.role === "user" ? (
              <UserBubble key={m.id} text={m.body} />
            ) : (
              <Answer key={m.id} message={m} latest={!run && m.id === lastId} />
            ),
          )}
          {run ? (
            <>
              <UserBubble text={run.message} />
              <div className="space-y-2">
                <RunLog
                  steps={run.steps}
                  startedAt={run.startedAt}
                  running
                  latest
                />
                <AnswerText text={run.text} />
              </div>
            </>
          ) : null}
        </div>
      </div>

      <form onSubmit={submit} className="shrink-0 border-t border-admin-border">
        <div className={cn("px-4 py-3", columnClassName)}>
          <div className="flex items-end gap-2">
            <Textarea
              ref={inputRef}
              aria-label="Tin nhắn cho trợ lý"
              rows={2}
              maxLength={1000}
              className="min-h-0 flex-1 resize-none max-md:text-base"
              placeholder="VD: xuất vé cho khách, khoá chuyến 22h mai"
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
              disabled={!draft.trim() || busy}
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
        </div>
      </form>
    </>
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
        <button
          type="button"
          className="underline"
          onClick={() => chat.refetch()}
        >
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
        Nhắn như nói với đồng nghiệp để xuất vé, khoá, mở chuyến, đổi giá hoặc
        thêm phụ thu. Đổi giá và khoá diện rộng sẽ hỏi bạn trước khi làm.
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

function AnswerText({ text, isError }) {
  if (!text) return null;
  return (
    <p
      className={cn(
        "whitespace-pre-line break-words text-sm text-admin-ink",
        isError && "text-admin-danger",
      )}
    >
      {text}
    </p>
  );
}

function Answer({ message, latest }) {
  const { actions, tables, steps, running } = message;
  const interrupted = !running && !message.body && !actions.length;
  const tickets = actions.map((a) => a.booking_id).filter(Boolean);
  return (
    <div className="space-y-2">
      <RunLog
        steps={steps}
        running={running}
        startedAt={new Date(message.created_at).getTime()}
        durationMs={message.duration_ms}
        latest={latest && !tickets.length}
      />
      {tables.map((table) => (
        <section
          key={table.title}
          className="rounded-admin-md border border-admin-border bg-admin-surface p-3"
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
      {tickets.length ? <TicketsReady ids={tickets} latest={latest} /> : null}
      <AnswerText
        isError={message.is_error}
        text={
          interrupted
            ? "Bị gián đoạn, chưa có câu trả lời. Hãy nhắn lại."
            : message.body
        }
      />
    </div>
  );
}
