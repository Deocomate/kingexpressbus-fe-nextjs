"use client";

/** One booking on a phone: everything of a table row, with thumb-size buttons. */
import {
  ClipboardCopy,
  Eye,
  MoreHorizontal,
  Pencil,
  Ticket,
  Trash2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  CopyableText,
  bookingSummaryText,
} from "@/views/admin/bookings/booking-table-cells";
import { copyText } from "@/views/admin/bookings/use-ticket";

const MENU_ITEM = "min-h-11 gap-3 px-3 text-base";

export function BookingCard({
  booking,
  bookedAt,
  contact,
  trip,
  price,
  status,
  onTicket,
  onView,
  onEdit,
  onTrash,
}) {
  return (
    <li className="space-y-3 px-4 py-4">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="break-words text-base font-bold text-admin-ink">
            {booking.customer_name}
          </p>
          <div className="-ml-1.5 text-base">
            <CopyableText value={booking.customer_phone} />
          </div>
        </div>
        <div className="flex shrink-0 flex-col items-end gap-1">
          <span className="font-mono text-sm font-semibold tracking-wider text-admin-ink">
            {booking.booking_code}
          </span>
          {bookedAt}
        </div>
      </div>

      {trip}

      <div className="flex items-start justify-between gap-3">
        {price}
        {status}
      </div>

      {contact}

      <div className="flex gap-2">
        {onTicket ? (
          <Button type="button" className="flex-1" onClick={onTicket}>
            <Ticket />
            Mở vé
          </Button>
        ) : null}
        <Button
          type="button"
          variant="outline"
          className="flex-1 px-2"
          onClick={() =>
            copyText(bookingSummaryText(booking), "Đã copy thông tin vé")
          }
        >
          <ClipboardCopy />
          Copy thông tin
        </Button>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button
              type="button"
              variant="outline"
              size="icon"
              aria-label="Thao tác khác"
            >
              <MoreHorizontal />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem className={MENU_ITEM} onSelect={onView}>
              <Eye className="size-4" aria-hidden="true" />
              Xem chi tiết
            </DropdownMenuItem>
            {onEdit ? (
              <DropdownMenuItem className={MENU_ITEM} onSelect={onEdit}>
                <Pencil className="size-4" aria-hidden="true" />
                Sửa vé
              </DropdownMenuItem>
            ) : null}
            {onTrash ? (
              <DropdownMenuItem
                destructive
                className={MENU_ITEM}
                onSelect={onTrash}
              >
                <Trash2 className="size-4" aria-hidden="true" />
                Chuyển vào thùng rác
              </DropdownMenuItem>
            ) : null}
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </li>
  );
}
