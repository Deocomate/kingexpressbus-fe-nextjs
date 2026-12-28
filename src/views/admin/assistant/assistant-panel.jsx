"use client";

import Link from "next/link";
import { Maximize2, SquarePen, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ADMIN_ROUTES } from "@/services/admin-routes";
import { AssistantChat } from "@/views/admin/assistant/assistant-chat";
import { useAssistant } from "@/views/admin/assistant/assistant-provider";

export function NewSessionButton({ variant = "ghost" }) {
  const { messages, busy, startFresh } = useAssistant();
  return (
    <Button
      type="button"
      size="sm"
      variant={variant}
      disabled={!messages.length || busy}
      onClick={startFresh}
    >
      <SquarePen />
      Phiên mới
    </Button>
  );
}

/**
 * Chat beside the page on wide screens, over it on small ones. Not a modal:
 * staff read the trip list while they type.
 */
export function AssistantPanel({ onClose }) {
  /** On a phone the panel covers the page that the link opens. */
  function leave() {
    if (!window.matchMedia("(min-width: 1024px)").matches) onClose();
  }

  return (
    <aside
      aria-label="Trợ lý vận hành"
      onKeyDown={(e) => {
        // Prevented: a dialog opened from the chat has just closed itself.
        if (e.key === "Escape" && !e.defaultPrevented) onClose();
      }}
      className="fixed inset-0 z-drawer flex flex-col bg-admin-surface lg:static lg:z-auto lg:w-[25rem] lg:shrink-0 lg:border-l lg:border-admin-border"
    >
      <header className="flex h-16 shrink-0 items-center gap-1 border-b border-admin-border pl-4 pr-2">
        <h2 className="flex-1 text-sm font-bold text-admin-ink">
          Trợ lý vận hành
        </h2>
        <NewSessionButton />
        <Button asChild size="icon" variant="ghost">
          <Link
            href={ADMIN_ROUTES.assistant}
            aria-label="Mở toàn trang"
            title="Mở toàn trang"
            onClick={leave}
          >
            <Maximize2 />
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
      <AssistantChat onLeave={leave} />
    </aside>
  );
}
