"use client";

import {
  Download,
  Image as ImageIcon,
  MessageCircle,
  MessageSquareText,
  Share2,
} from "lucide-react";
import { cn } from "@/utils/cn";
import { TicketSheet } from "@/views/admin/bookings/ticket-sheet";

const ITEM =
  "flex min-h-14 flex-1 flex-col items-center justify-center gap-1 rounded-admin-md px-1 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-admin-ring disabled:opacity-50 [&_svg]:size-5";
const PRIMARY =
  "bg-admin-accent text-admin-accent-fg hover:bg-admin-accent-hover";
const SECONDARY =
  "border border-admin-border-strong bg-admin-surface text-admin-ink hover:bg-admin-surface-hover";

function Action({ icon: Icon, label, primary, ...props }) {
  return (
    <button
      type="button"
      className={cn(ITEM, primary ? PRIMARY : SECONDARY)}
      {...props}
    >
      <Icon aria-hidden="true" />
      {label}
    </button>
  );
}

/** The four ways to send a ticket, in thumb-size buttons. `ticket`: useTicket() */
export function TicketSendBar({ ticket, className }) {
  const waiting = !ticket.image;
  return (
    <div className={cn("flex gap-2", className)}>
      {ticket.canShare ? (
        <Action
          primary
          icon={Share2}
          label="Gửi ảnh vé"
          onClick={ticket.share}
        />
      ) : (
        <Action
          primary
          icon={Download}
          label="Tải ảnh"
          disabled={waiting}
          onClick={ticket.download}
        />
      )}
      <Action
        icon={ImageIcon}
        label="Copy ảnh"
        disabled={waiting}
        onClick={() => ticket.copyImage()}
      />
      <Action
        icon={MessageSquareText}
        label="Copy tin"
        disabled={!ticket.profile.data}
        onClick={ticket.copyMessage}
      />
      {ticket.whatsappUrl ? (
        <a
          href={ticket.whatsappUrl}
          target="_blank"
          rel="noreferrer"
          title="Mở chat WhatsApp của khách, lời nhắn điền sẵn, ảnh vé đã copy để dán"
          className={cn(ITEM, SECONDARY)}
          onClick={() => {
            if (ticket.image) ticket.copyImage("Đã copy ảnh vé, dán vào chat");
          }}
        >
          <MessageCircle aria-hidden="true" />
          WhatsApp
        </a>
      ) : null}
    </div>
  );
}

/** Source of the exported image: laid out in full size, never seen. */
export function HiddenTicketSheet({ ticket }) {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed -left-[9999px] top-0"
    >
      <TicketSheet {...ticket.sheet} />
    </div>
  );
}
