"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, Bot, Send, UserRound } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useAdminList } from "@/hooks/use-admin-list";
import { adminCreate, adminGet, adminUpdate, getErrorMessage } from "@/services/admin-api";
import { ADMIN_ROUTES } from "@/services/admin-routes";
import { cn } from "@/utils/cn";

const LIST_PATH = "/admin/whatsapp/conversations";
const POLL_MS = 8000;
const FILTERS = [
  { value: "", label: "Tất cả" },
  { value: "human", label: "Cần nhân viên" },
  { value: "bot", label: "Bot đang trả lời" },
];
const TYPE_LABELS = {
  image: "Ảnh",
  audio: "Ghi âm",
  video: "Video",
  document: "Tệp",
  location: "Vị trí",
  contacts: "Danh bạ",
  sticker: "Nhãn dán",
  reaction: "Cảm xúc",
};
const SENT_LABELS = {
  sending: "Đang gửi",
  sent: "Đã gửi",
  delivered: "Đã nhận",
  read: "Đã xem",
  failed: "Không gửi được",
};

function formatTime(value) {
  return value
    ? new Date(value).toLocaleString("vi-VN", {
        hour: "2-digit",
        minute: "2-digit",
        day: "2-digit",
        month: "2-digit",
      })
    : "";
}

function displayName(conv) {
  return conv.profile_name || (conv.wa_id ? `+${conv.wa_id}` : "Khách ẩn số");
}

function StatusBadge({ status }) {
  return status === "human" ? (
    <Badge variant="warning">Nhân viên</Badge>
  ) : (
    <Badge variant="success">Bot</Badge>
  );
}

export function ChatInbox() {
  const router = useRouter();
  const selected = useSearchParams().get("c");
  const [status, setStatus] = useState("");
  const list = useAdminList(LIST_PATH, 25, { status });
  const { refetch } = list.query;

  useEffect(() => {
    const timer = setInterval(() => refetch(), POLL_MS);
    return () => clearInterval(timer);
  }, [refetch]);

  const items = list.query.data?.items ?? [];
  const total = list.query.data?.total ?? 0;
  const pages = Math.max(1, Math.ceil(total / list.pageSize));

  function open(id) {
    router.replace(id ? `${ADMIN_ROUTES.whatsapp}?c=${id}` : ADMIN_ROUTES.whatsapp, {
      scroll: false,
    });
  }

  return (
    <div className="grid h-[calc(100dvh-10rem)] min-h-[30rem] overflow-hidden rounded-admin-lg border border-admin-border bg-admin-surface shadow-xs lg:grid-cols-[20rem_1fr]">
      <div
        className={cn(
          "flex min-h-0 flex-col border-admin-border lg:border-r",
          selected && "hidden lg:flex",
        )}
      >
        <div className="space-y-2 border-b border-admin-border p-3">
          <Input
            type="search"
            aria-label="Tìm hội thoại"
            placeholder="Tìm tên hoặc số điện thoại"
            value={list.q}
            onChange={(e) => list.search(e.target.value)}
          />
          <div className="flex flex-wrap gap-1">
            {FILTERS.map((f) => (
              <Button
                key={f.value}
                type="button"
                size="sm"
                variant={f.value === status ? "secondary" : "ghost"}
                aria-pressed={f.value === status}
                className="px-2"
                onClick={() => setStatus(f.value)}
              >
                {f.label}
              </Button>
            ))}
          </div>
        </div>
        <ul className="min-h-0 flex-1 divide-y divide-admin-border overflow-y-auto">
          {items.map((conv) => (
            <li key={conv.id}>
              <button
                type="button"
                onClick={() => open(conv.id)}
                aria-current={String(conv.id) === selected ? "true" : undefined}
                className={cn(
                  "block w-full px-4 py-3 text-left hover:bg-admin-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-admin-ring",
                  String(conv.id) === selected && "bg-admin-surface-hover",
                )}
              >
                <span className="flex items-center justify-between gap-2">
                  <span className="truncate text-sm font-semibold text-admin-ink">
                    {displayName(conv)}
                  </span>
                  <StatusBadge status={conv.status} />
                </span>
                <span className="mt-1 flex items-center justify-between gap-2">
                  <span className="truncate text-xs text-admin-muted">{conv.preview}</span>
                  {conv.unread_count ? (
                    <Badge variant="destructive" aria-label="tin chưa đọc">
                      {conv.unread_count}
                    </Badge>
                  ) : null}
                </span>
                <span className="mt-1 block text-xs tabular-nums text-admin-muted">
                  {formatTime(conv.last_message_at)}
                </span>
              </button>
            </li>
          ))}
          {!items.length ? (
            <li className="p-6 text-center text-sm text-admin-muted">
              {list.query.isError
                ? "Không tải được hội thoại."
                : list.query.isLoading
                  ? "Đang tải…"
                  : "Chưa có hội thoại nào."}
            </li>
          ) : null}
        </ul>
        {pages > 1 ? (
          <div className="flex items-center justify-between border-t border-admin-border p-2 text-xs text-admin-muted">
            <Button
              size="sm"
              variant="ghost"
              disabled={list.page <= 1}
              onClick={() => list.setPage(list.page - 1)}
            >
              Trước
            </Button>
            Trang {list.page}/{pages}
            <Button
              size="sm"
              variant="ghost"
              disabled={list.page >= pages}
              onClick={() => list.setPage(list.page + 1)}
            >
              Sau
            </Button>
          </div>
        ) : null}
      </div>
      {selected ? (
        <ChatThread
          key={selected}
          id={selected}
          onBack={() => open(null)}
          onChanged={list.invalidate}
        />
      ) : (
        <p className="hidden place-self-center text-sm text-admin-muted lg:block">
          Chọn một hội thoại để xem.
        </p>
      )}
    </div>
  );
}

function ChatThread({ id, onBack, onChanged }) {
  const path = `${LIST_PATH}/${id}`;
  const key = ["admin-whatsapp-chat", id];
  const queryClient = useQueryClient();
  const [draft, setDraft] = useState("");
  const endRef = useRef(null);
  const { data, isError } = useQuery({
    queryKey: key,
    queryFn: () => adminGet(path),
    refetchInterval: POLL_MS,
  });
  const lastId = data?.messages.at(-1)?.id;

  useEffect(() => {
    endRef.current?.scrollIntoView({ block: "nearest" });
  }, [lastId]);

  function refresh() {
    queryClient.invalidateQueries({ queryKey: key });
    onChanged();
  }

  const reply = useMutation({
    mutationFn: (body) => adminCreate(`${path}/reply`, { body }),
    onSuccess: (message) => {
      if (message.status === "failed") toast.error(message.error || "Không gửi được.");
      else setDraft("");
      refresh();
    },
    onError: (err) => toast.error(getErrorMessage(err, "Không gửi được.")),
  });
  const setStatus = useMutation({
    mutationFn: (status) => adminUpdate(`${path}/status`, { status }),
    onSuccess: refresh,
    onError: (err) => toast.error(getErrorMessage(err, "Không lưu được.")),
  });

  if (!data) {
    return (
      <p className="place-self-center p-6 text-sm text-admin-muted">
        {isError ? "Không tải được hội thoại." : "Đang tải…"}
      </p>
    );
  }

  const human = data.status === "human";
  function submit(event) {
    event.preventDefault();
    const body = draft.trim();
    if (body && !reply.isPending) reply.mutate(body);
  }

  return (
    <section className="flex min-h-0 min-w-0 flex-col" aria-label={displayName(data)}>
      <header className="flex flex-wrap items-center gap-3 border-b border-admin-border p-3">
        <Button
          type="button"
          size="icon"
          variant="ghost"
          className="lg:hidden"
          aria-label="Về danh sách"
          onClick={onBack}
        >
          <ArrowLeft />
        </Button>
        <div className="min-w-0 flex-1">
          <p className="flex flex-wrap items-center gap-x-2 text-sm font-bold text-admin-ink">
            <span className="min-w-0 break-words">{displayName(data)}</span>
            <span className="shrink-0">
              <StatusBadge status={data.status} />
            </span>
          </p>
          <p className="text-xs text-admin-muted">
            {data.wa_id ? `+${data.wa_id}` : "Khách ẩn số điện thoại"}
            {data.handoff_reason ? ` · ${data.handoff_reason}` : ""}
          </p>
        </div>
        <Button
          type="button"
          size="sm"
          variant="outline"
          disabled={setStatus.isPending}
          onClick={() => setStatus.mutate(human ? "bot" : "human")}
        >
          {human ? <Bot /> : <UserRound />}
          {human ? "Giao lại cho bot" : "Tôi trả lời"}
        </Button>
      </header>
      <div className="min-h-0 flex-1 space-y-3 overflow-y-auto bg-admin-surface-hover/50 p-4">
        {data.messages.map((m) => (
          <Message key={m.id} message={m} />
        ))}
        <div ref={endRef} />
      </div>
      <form onSubmit={submit} className="border-t border-admin-border p-3">
        {data.can_reply ? (
          <div className="flex items-end gap-2">
            <Textarea
              aria-label="Tin nhắn trả lời"
              rows={2}
              maxLength={4000}
              className="min-h-0 flex-1 resize-none"
              placeholder={human ? "Nhập tin nhắn…" : "Gửi tin sẽ dừng bot ở hội thoại này"}
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) submit(e);
              }}
            />
            <Button type="submit" disabled={!draft.trim() || reply.isPending}>
              <Send />
              Gửi
            </Button>
          </div>
        ) : (
          <p className="text-sm text-admin-muted">
            Khách nhắn lần cuối đã quá 24 giờ nên WhatsApp không cho gửi tin từ đây.
          </p>
        )}
      </form>
    </section>
  );
}

function Message({ message }) {
  const incoming = message.sender === "customer";
  const failed = message.status === "failed";
  const kind = TYPE_LABELS[message.type];
  return (
    <div className={cn("flex", incoming ? "justify-start" : "justify-end")}>
      <div
        className={cn(
          "max-w-[85%] rounded-admin-md px-3 py-2 text-sm sm:max-w-[70%]",
          incoming
            ? "border border-admin-border bg-admin-surface text-admin-ink"
            : "bg-admin-primary-soft text-admin-ink",
          failed && "border border-admin-danger",
        )}
      >
        {kind ? <p className="text-xs font-semibold text-admin-muted">[{kind}]</p> : null}
        <p className="whitespace-pre-line break-words">
          {message.body || (kind ? "" : `[${message.type}]`)}
        </p>
        <p
          className={cn(
            "mt-1 text-xs tabular-nums text-admin-muted",
            failed && "text-admin-danger",
          )}
          title={message.error || undefined}
        >
          {incoming ? "" : `${message.sender === "bot" ? "Bot" : "Nhân viên"} · `}
          {formatTime(message.created_at)}
          {incoming ? "" : ` · ${SENT_LABELS[message.status] ?? message.status}`}
        </p>
      </div>
    </div>
  );
}
