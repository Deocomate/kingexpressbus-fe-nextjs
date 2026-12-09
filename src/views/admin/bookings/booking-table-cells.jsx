"use client";

import { useState } from "react";
import { Check, Copy, Eye } from "lucide-react";
import { toast } from "sonner";
import {
  adminCompleteBooking,
  adminConfirmBooking,
} from "@/services/admin-bookings";
import { getErrorMessage } from "@/services/admin-api";
import { Button } from "@/components/ui/button";
import { HoverPopover } from "@/components/admin/hover-popover";
import { cn } from "@/utils/cn";

const STATUS_META = {
  pending: {
    label: "Chờ xác nhận",
    pill: "bg-admin-warn-soft text-admin-warn",
    dot: "bg-admin-warn",
  },
  confirmed: {
    label: "Đã xác nhận",
    pill: "bg-admin-primary-soft text-admin-primary",
    dot: "bg-admin-primary",
  },
  completed: {
    label: "Hoàn thành",
    pill: "bg-admin-success-soft text-admin-success",
    dot: "bg-admin-success",
  },
  cancelled: {
    label: "Đã hủy",
    pill: "bg-admin-danger-soft text-admin-danger",
    dot: "bg-admin-danger",
  },
};

const CODE_PREVIEW_LENGTH = 4;

function useCopy(text) {
  const [copied, setCopied] = useState(false);
  async function copy() {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      toast.error("Không thể sao chép.");
    }
  }
  return { copied, copy };
}

/** Text that copies to the clipboard on click (e.g. phone numbers). */
export function CopyableText({ value }) {
  const { copied, copy } = useCopy(value ?? "");
  if (!value) return <span className="text-admin-muted-fg">—</span>;
  return (
    <button
      type="button"
      onClick={copy}
      title="Bấm để sao chép"
      className="group inline-flex items-center gap-1.5 whitespace-nowrap rounded-admin-sm px-1.5 py-0.5 text-left tabular-nums hover:bg-admin-surface-hover"
    >
      {value}
      {copied ? (
        <Check className="size-3.5 text-admin-success" />
      ) : (
        <Copy className="size-3.5 text-admin-muted-fg opacity-0 transition-opacity group-hover:opacity-100" />
      )}
    </button>
  );
}

/** Short booking code; hover shows the full code with a copy button. */
export function BookingCodeCell({ code }) {
  const { copied, copy } = useCopy(code ?? "");
  if (!code) return <span className="text-admin-muted-fg">—</span>;

  return (
    <HoverPopover
      trigger={
        <span className="whitespace-nowrap rounded-admin-sm bg-admin-bg px-2 py-1 font-mono text-sm font-semibold tracking-wider text-admin-ink">
          {code.slice(0, CODE_PREVIEW_LENGTH)}
          <span className="text-admin-muted-fg">…</span>
        </span>
      }
    >
      <div className="flex items-center gap-3">
        <div>
          <p className="text-xs text-admin-muted">Mã vé</p>
          <p className="font-mono text-sm font-semibold tracking-wider text-admin-ink">
            {code}
          </p>
        </div>
        <Button
          type="button"
          variant="outline"
          size="icon"
          className="size-8"
          aria-label="Sao chép mã vé"
          onClick={copy}
        >
          {copied ? (
            <Check className="size-3.5" />
          ) : (
            <Copy className="size-3.5" />
          )}
        </Button>
      </div>
    </HoverPopover>
  );
}

/** Status pill; hover on pending/confirmed offers a one-click next step. */
export function BookingStatusCell({ booking, onChanged, onView }) {
  const [busy, setBusy] = useState(false);
  const meta = STATUS_META[booking.status] ?? {
    label: booking.status,
    pill: "bg-admin-surface-hover text-admin-muted",
    dot: "bg-admin-muted",
  };

  const nextAction =
    booking.status === "pending"
      ? {
          label: "Xác nhận đặt vé",
          prompt: "Xác nhận nhanh vé này?",
          run: () => adminConfirmBooking(booking.id),
        }
      : booking.status === "confirmed"
        ? {
            label: "Hoàn thành chuyến",
            prompt: "Đánh dấu chuyến đã hoàn thành?",
            run: () => adminCompleteBooking(booking.id),
          }
        : null;

  const pill = (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-3 py-1 text-xs font-semibold",
        meta.pill,
      )}
    >
      <span className={cn("size-1.5 rounded-full", meta.dot)} />
      {meta.label}
    </span>
  );

  if (!nextAction) return pill;

  async function handleRun() {
    setBusy(true);
    try {
      await nextAction.run();
      toast.success("Đã cập nhật");
      onChanged();
    } catch (err) {
      toast.error(getErrorMessage(err, "Không thể cập nhật."));
    } finally {
      setBusy(false);
    }
  }

  return (
    <HoverPopover trigger={pill} className="w-56 space-y-2">
      <p className="text-sm font-medium text-admin-ink">{nextAction.prompt}</p>
      <p className="text-xs text-admin-muted">
        {booking.customer_name} · {booking.quantity} vé
      </p>
      <div className="flex gap-2">
        <Button
          type="button"
          size="sm"
          className="flex-1"
          disabled={busy}
          onClick={handleRun}
        >
          {nextAction.label}
        </Button>
        <Button
          type="button"
          variant="outline"
          size="icon"
          className="size-8"
          aria-label="Xem chi tiết"
          onClick={onView}
        >
          <Eye className="size-3.5" />
        </Button>
      </div>
    </HoverPopover>
  );
}
